#!/usr/bin/env python3
"""The exam's probe command: 10 buyers a second, until Ctrl+C.

  ./exam probe <name>      the box office on localhost:3000

Every second one line: a mark per buyer (● got a ticket, ✗ no ticket, ◆ a number that was already sold), how many
of the second's buyers got a ticket, why the others did not, the version that sold and who answered (the host, or
how many hosts). Between them, a line when something changes: the app stops selling or sells again (and after how
long), a new version, a new host. On Ctrl+C a short summary, and one SUMMARY line to paste in the chat:

  SUMMARY <name> id <office> sent <n> sold <n> fail <n> dup <n> lost <n> outage <s>s versions <v,v> hosts <n> why <why:n,...>

lost: tickets the box office sold in this run and does not know any more (asked once, at the end).
It only sends buyers and counts. Standard library only.
"""
import json
import os
import signal
import socket
import sys
import threading
import time
import urllib.error
import urllib.request
from collections import Counter

DOCKER_URL = os.environ.get("EXAM_DOCKER_URL", "http://localhost:3000")
COLOR = (sys.stdout.isatty() or os.environ.get("EXAM_COLOR") == "1") and "NO_COLOR" not in os.environ
OUTAGE = 3      # this many buyers in a row without a ticket: the app stopped selling


WHY = {"refused": "nobody listens on the port", "reset": "the connection was cut", "timeout": "no answer within a second",
       "HTTP503": "the app is busy, opening or closing", "HTTP403": "the sale is closed"}


def paint(text, code):
    """ANSI colour on a terminal; plain text in a file or a pipe."""
    return f"\033[{code}m{text}\033[0m" if COLOR else text


def green(t): return paint(t, "32")
def red(t): return paint(t, "31")
def yellow(t): return paint(t, "33")
def cyan(t): return paint(t, "36;1")
def dim(t): return paint(t, "2")


def reason(e):
    if isinstance(e, urllib.error.HTTPError):
        return f"HTTP{e.code}"
    if isinstance(e, (socket.timeout, TimeoutError)):
        return "timeout"
    if isinstance(e, urllib.error.URLError):
        r = e.reason
        if isinstance(r, (socket.timeout, TimeoutError)):
            return "timeout"
        if isinstance(r, ConnectionRefusedError):
            return "refused"
        if isinstance(r, ConnectionResetError):
            return "reset"
        return type(r).__name__
    if isinstance(e, ConnectionResetError) or type(e).__name__ == "RemoteDisconnected":
        return "reset"
    return type(e).__name__


class Crowd:
    def __init__(self, base, rate=10.0, timeout=1.0):
        self.base, self.rate, self.timeout = base, rate, timeout
        self.run_id = f"{socket.gethostname()[:12]}-{os.getpid()}-{int(time.time())}"
        self.rows, self.seen, self.lock = [], {}, threading.Lock()
        # for the event lines, from one second to the next
        self.hosts, self.versions, self.misses, self.down_since, self.first_miss = set(), set(), 0, None, None

    def knock(self, t, seq):
        buyer = f"fan-{seq:05d}"
        try:
            with urllib.request.urlopen(f"{self.base}/buy?name={buyer}&run={self.run_id}", timeout=self.timeout) as r:
                d = json.loads(r.read())
            n = int(d["ticket"])
            with self.lock:
                dup = n in self.seen
                self.seen.setdefault(n, []).append(buyer)
                self.rows.append({"t": t, "ok": 1, "n": n, "buyer": buyer, "v": str(d.get("version", "")),
                                  "host": str(d.get("host", "")), "id": str(d.get("id", "")), "dup": dup})
        except Exception as e:
            with self.lock:
                self.rows.append({"t": t, "ok": 0, "buyer": buyer, "why": reason(e)})

    def second(self, sec):
        """The event lines of second `sec` (what changed), then its line."""
        with self.lock:
            got = sorted((r for r in self.rows if int(r["t"]) == sec), key=lambda r: r["t"])
        ok = [r for r in got if r["ok"]]
        bad = [r for r in got if not r["ok"]]
        events = []
        for r in got:
            if not r["ok"]:
                self.misses += 1
                if self.misses == 1:
                    self.first_miss = r
                if self.misses == OUTAGE and self.down_since is None:
                    self.down_since = self.first_miss["t"]
                    w = self.first_miss["why"]
                    events.append((self.down_since, red(f"── {clock(self.down_since)}  the app stopped selling: {w}"
                                                        + (f" ({WHY[w]})" if w in WHY else ""))))
                continue
            if self.down_since is not None:
                events.append((r["t"], green(f"── {clock(r['t'])}  selling again, after {r['t'] - self.down_since:.1f} s "
                                             f"without a ticket")))
                self.down_since = None
            self.misses = 0
            if r["host"] and r["host"] not in self.hosts:
                events.append((r["t"], cyan(f"── {clock(r['t'])}  " + ("a new host answers: " if self.hosts
                                                                        else "answering: ") + r["host"])))
                self.hosts.add(r["host"])
        versions = {r["v"] for r in ok if r["v"]}
        if versions and versions != self.versions:
            now = ", ".join(sorted(versions, key=version_key))
            at = next((r["t"] for r in ok if r["v"] not in self.versions), sec)
            events.append((at, cyan(f"── {clock(at)}  " + (f"version {now}" if not self.versions else
                                                            f"version {', '.join(sorted(self.versions, key=version_key))}"
                                                            f" → {now}"))))
            self.versions = versions
        marks = "".join(yellow("◆") if r["ok"] and r["dup"] else green("●") if r["ok"] else red("✗") for r in got)
        marks += " " * max(0, 10 - len(got))
        sold = f"{len(ok):2d}/{len(got):<2d}"
        sold = green(sold) if got and not bad else red(sold) if not ok and got else sold
        why = ""
        if bad:
            why = "no ticket: " + ", ".join(f"{k} {n}" for k, n in Counter(r["why"] for r in bad).most_common(2))
        dups = sum(1 for r in ok if r["dup"])
        if dups:
            why = (why + "  " if why else "") + f"sold twice {dups}"
        hosts = {r["host"] for r in ok if r["host"]}
        who = next(iter(hosts))[:22] if len(hosts) == 1 else f"{len(hosts)} hosts" if hosts else "-"
        version = ("v" + "/".join(sorted(versions, key=version_key))) if versions else "-"
        why = f"{why:<28}"
        why = yellow(why) if dups and not bad else red(why) if bad else why
        return [text for _, text in sorted(events, key=lambda e: e[0])] + \
            [f"{dim(clock(sec, False))}  {marks}  {sold}  {why}  {version:<8} {dim(who)}"]

    def lost(self):
        """Tickets of this run the box office no longer knows. None: it did not answer."""
        sold = {(r["n"], r["buyer"]) for r in self.rows if r["ok"]}
        try:
            with urllib.request.urlopen(f"{self.base}/tickets?run={self.run_id}", timeout=3) as r:
                known = {(int(n), b) for n, b in json.loads(r.read())["tickets"]}
        except Exception:
            return None
        return sum(1 for t in sold if t not in known)


def clock(t, tenths=True):
    """13:15:04, or 13:15:04.3 for an event."""
    return time.strftime("%H:%M:%S", time.localtime(t)) + (f".{int(t * 10) % 10}" if tenths else "")


def version_key(v):
    return [int(x) if x.isdigit() else 0 for x in v.split(".")]


def probe(name):
    base = DOCKER_URL
    crowd = Crowd(base)
    stop = threading.Event()
    signal.signal(signal.SIGINT, lambda *_: stop.set())
    signal.signal(signal.SIGTERM, lambda *_: stop.set())
    print(f"probe {name}: 10 buyers a second → {base}. Ctrl+C stops it, and prints the line to paste.", flush=True)
    print(dim("each mark is one buyer:  ") + green("●") + dim(" got a ticket   ") + red("✗") + dim(" no ticket   ")
          + yellow("◆") + dim(" got a number that was already sold"), flush=True)
    first = int(time.time()) + 1
    printed, seq = first, 0
    while not stop.is_set():
        nxt = first + seq / crowd.rate          # from the count, so the seconds do not drift
        now = time.time()
        if now < nxt:
            time.sleep(min(nxt - now, 0.02))
            continue
        seq += 1
        threading.Thread(target=crowd.knock, args=(round(nxt, 3), seq), daemon=True).start()
        while printed + 1 + crowd.timeout + 0.2 <= time.time():
            print("\n".join(crowd.second(printed)), flush=True)
            printed += 1
    time.sleep(crowd.timeout + 0.3)
    last = int(first + (seq - 1) / crowd.rate) if seq else first - 1
    while printed <= last:
        print("\n".join(crowd.second(printed)), flush=True)
        printed += 1
    rows = sorted(crowd.rows, key=lambda r: r["t"])
    sold = [r for r in rows if r["ok"]]
    longest, run_start = 0.0, None
    for r in rows:
        if r["ok"]:
            run_start = None
            continue
        run_start = r["t"] if run_start is None else run_start
        longest = max(longest, r["t"] - run_start + 1.0 / crowd.rate)
    lost = crowd.lost()
    ids = ",".join(sorted({r["id"] for r in sold if r["id"]})) or "-"
    versions = ",".join(sorted({r["v"] for r in sold}, key=version_key)) or "-"
    why = ",".join(f"{k}:{n}" for k, n in Counter(r["why"] for r in rows if not r["ok"]).most_common()) or "-"
    failed = len(rows) - len(sold)
    reasons = ", ".join(f"{k} {n}" for k, n in Counter(r["why"] for r in rows if not r["ok"]).most_common())
    dups = sum(1 for r in sold if r["dup"])
    print()
    print(cyan(f"── probe {name}: what happened to the buyers"))
    print(f"   {len(rows)} buyers, {len(sold)} got a ticket, " + (red(f"{failed} did not ({reasons})") if failed
                                                                   else green("all of them")) + ".")
    print(f"   longest time without a ticket: {longest:.1f} s · sold twice: {dups} · lost: "
          f"{'unknown (no answer at the end)' if lost is None else lost} · versions: {versions.replace(',', ', ')}"
          f" · hosts: {len({r['host'] for r in sold})}")
    print(cyan("── paste this line in the chat:"))
    print(f"SUMMARY {name} id {ids} sent {len(rows)} sold {len(sold)} fail {len(rows) - len(sold)} "
          f"dup {sum(1 for r in sold if r['dup'])} lost {'?' if lost is None else lost} outage {longest:.1f}s "
          f"versions {versions} hosts {len({r['host'] for r in sold})} why {why}", flush=True)


def main(argv):
    if len(argv) == 2 and argv[0] == "probe" and argv[1].replace("-", "").isalnum():
        probe(argv[1])
    else:
        print(__doc__)
        sys.exit(0 if argv[:1] in ([], ["help"], ["-h"], ["--help"]) else 1)


if __name__ == "__main__":
    main(sys.argv[1:])
