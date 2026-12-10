'use strict';
// The app's web page, in Hebrew: a theater marquee with the concert, the box-office window to buy at, and
// "backstage": what the running copy of the app is (version, where it runs, how many times it was launched on this
// ledger, where the ledger lives, its limits). It asks /stats every second; nothing is loaded from outside the app.

function page(event, version) {
  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>קופת הכרטיסים · ${event.name}</title>
<style>
:root{--stage:#0c0806;--ink:#f6ead7;--mute:#b9a58a;--gold:#e6b35a;--gold-d:#8a6326;--bulb:#ffd987;--red:#ef5a4c;
--green:#62d98f;--amber:#f0b84a;--panel:#16100c;--line:#3a2a1d;--paper:#f4e6c8}
*{box-sizing:border-box}
html,body{margin:0}
body{min-height:100vh;color:var(--ink);background:var(--stage);
font:16px/1.55 "Segoe UI","Noto Sans Hebrew","Arial Hebrew",Arial,system-ui,sans-serif}
body::before{content:"";position:fixed;inset:0;pointer-events:none;
background:radial-gradient(ellipse 55% 42% at 50% -4%,rgba(255,198,112,.26),transparent 72%),
radial-gradient(ellipse 80% 30% at 50% 108%,rgba(120,20,20,.35),transparent 70%)}
.curtain{position:fixed;top:0;bottom:0;width:7vw;max-width:90px;pointer-events:none;
background:repeating-linear-gradient(90deg,#5c0f16 0 10px,#3a080d 10px 18px,#6a131b 18px 26px)}
.curtain.l{left:0;box-shadow:inset -18px 0 24px rgba(0,0,0,.55)}
.curtain.r{right:0;box-shadow:inset 18px 0 24px rgba(0,0,0,.55)}
main{position:relative;width:min(680px,calc(100% - 15vw));margin:0 auto;padding:26px 0 40px}
code,.ltr{direction:ltr;unicode-bidi:isolate;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.9em}
.kicker{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 14px;color:var(--mute);font-size:14px}
.kicker b{color:var(--gold);font-weight:700;letter-spacing:.02em}
.marquee{position:relative;padding:20px;border-radius:16px;background:#2b1d12;
box-shadow:0 0 0 2px var(--gold-d),0 18px 50px rgba(0,0,0,.6),0 0 60px rgba(255,190,90,.12)}
.marquee::before,.marquee::after{content:"";position:absolute;inset:5px;border-radius:12px;
background:radial-gradient(circle,var(--bulb) 0 3px,rgba(255,217,135,.35) 4px,transparent 6.5px) 0 0/22px 22px round}
.marquee::before{opacity:.4}
.marquee::after{-webkit-mask:repeating-linear-gradient(90deg,#000 0 44px,transparent 44px 88px);
mask:repeating-linear-gradient(90deg,#000 0 44px,transparent 44px 88px);animation:chase 1.4s linear infinite}
@keyframes chase{to{-webkit-mask-position:88px 0;mask-position:88px 0}}
.board{position:relative;z-index:1;text-align:center;padding:18px 16px 20px;border-radius:9px;
background:linear-gradient(#1a120c,#120c08);border:1px solid #4a3522}
.tonight{margin:0;color:var(--gold);font-size:14px;letter-spacing:.12em}
h1{margin:6px 0 10px;direction:ltr;font:900 clamp(30px,6.2vw,50px)/1.05 "Arial Black","Helvetica Neue",Arial,sans-serif;
text-transform:uppercase;letter-spacing:.03em;color:#fff3da;text-shadow:0 0 18px rgba(255,200,110,.5)}
.sign{display:inline-block;margin:0;padding:3px 16px;border-radius:6px;font-weight:700;font-size:15px;
border:1.5px solid currentColor;box-shadow:0 0 14px currentColor inset}
.note{margin:10px 0 0;color:var(--mute);font-size:14px}
.marquee.open .sign{color:var(--green)}
.marquee.closed .sign,.marquee.down .sign{color:var(--red)}
.marquee.opening .sign{color:var(--amber)}
.marquee.closed::after,.marquee.opening::after{animation:none;opacity:.5}
.marquee.down::before,.marquee.down::after{animation:none;filter:grayscale(1) brightness(.35)}
.marquee.down h1{color:#7d7266;text-shadow:none}
.window{margin-top:30px;padding:14px 16px 0;border-radius:150px 150px 14px 14px/70px 70px 14px 14px;
background:linear-gradient(#5b3b22,#3a2415);box-shadow:0 18px 40px rgba(0,0,0,.55)}
.plate{width:max-content;margin:0 auto -14px;position:relative;z-index:1;padding:2px 22px;border-radius:6px;
background:linear-gradient(#f1cf86,#b98a3b);color:#2b1a06;font-weight:800;letter-spacing:.2em}
.glass{padding:30px 20px 20px;border-radius:120px 120px 8px 8px/56px 56px 8px 8px;border:2px solid var(--gold-d);
background:linear-gradient(155deg,rgba(255,255,255,.07),rgba(255,255,255,0) 38%),#110c09}
.ledge{height:18px;margin:0 -16px;border-radius:0 0 12px 12px;background:linear-gradient(#a37a3c,#5c3f1c)}
.counters{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:18px}
.counters div{background:#0b0806;border:1px solid var(--line);border-radius:10px;padding:10px 12px;text-align:center}
.counters b{display:block;font:800 28px/1.15 ui-monospace,Menlo,Consolas,monospace;color:var(--gold);direction:ltr;
font-variant-numeric:tabular-nums}
.counters span{color:var(--mute);font-size:13px}
.buy{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:end;justify-content:center}
.buy label{display:grid;gap:3px;color:var(--mute);font-size:13px}
select,input{font:inherit;color:var(--ink);background:#0b0806;border:1px solid var(--line);border-radius:8px;padding:8px 10px}
input{width:9.5em}
.ticket-btn{font-family:inherit;font-weight:800;font-size:18px;line-height:1;color:#2a1904;background:linear-gradient(#f4c56e,var(--gold));border:0;cursor:pointer;
padding:15px 34px;border-radius:6px;
-webkit-mask:radial-gradient(circle 9px at 0 50%,#0000 98%,#000) left/51% 100% no-repeat,
radial-gradient(circle 9px at 100% 50%,#0000 98%,#000) right/51% 100% no-repeat;
mask:radial-gradient(circle 9px at 0 50%,#0000 98%,#000) left/51% 100% no-repeat,
radial-gradient(circle 9px at 100% 50%,#0000 98%,#000) right/51% 100% no-repeat;transition:transform .12s,filter .12s}
.ticket-btn:hover{transform:translateY(-2px);filter:brightness(1.07)}
.ticket-btn:disabled{filter:grayscale(.6) brightness(.8);cursor:wait;transform:none}
.result{min-height:12px;margin-top:16px}
.stub{display:grid;grid-template-columns:auto 1fr;max-width:430px;margin:0 auto;color:#2b1d10;background:var(--paper);
border-radius:8px;box-shadow:0 8px 22px rgba(0,0,0,.45);animation:print .35s ease-out}
@keyframes print{from{transform:translateY(-10px);opacity:0}}
.stub .no{display:grid;place-items:center;padding:10px 16px;border-left:2px dashed #b9a27a;
font:900 26px/1 ui-monospace,Menlo,Consolas,monospace;color:#a3261c;direction:ltr}
.stub .what{padding:9px 14px;font-size:14px}
.stub .what b{display:block;direction:ltr;text-align:right;font-size:16px}
.stub small{color:#6d5a40}
.err{text-align:center;color:#ffd2cc;background:rgba(239,90,76,.12);border:1px solid rgba(239,90,76,.5);
border-radius:8px;padding:8px 12px;max-width:430px;margin:0 auto}
.backstage{margin-top:30px;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:18px 20px}
.backstage h2{margin:0 0 2px;font-size:18px;color:var(--gold)}
.backstage .lead{margin:0 0 12px;color:var(--mute);font-size:14px}
dl{margin:0;display:grid;gap:0}
dl>div{display:grid;grid-template-columns:8.5em 1fr;gap:12px;padding:9px 0;border-top:1px solid var(--line)}
dt{color:var(--mute);font-size:14px}
dd{margin:0}
dd small{display:block;color:var(--mute);font-size:13px}
.warn{color:var(--amber)}
.meter{height:8px;margin-top:6px;max-width:320px;background:#0b0806;border:1px solid var(--line);border-radius:6px;overflow:hidden}
.meter i{display:block;height:100%;width:0;background:var(--green)}
.meter i.hot{background:var(--red)}
[hidden]{display:none!important}
.faults{margin-top:30px;background:#1b100d;border:1px solid #4d2420;border-radius:14px;padding:18px 20px}
.faults h2{margin:0 0 2px;font-size:18px;color:#ff9384}
.faults .lead{margin:0 0 12px;color:var(--mute);font-size:14px}
.fault-row{display:flex;gap:16px;flex-wrap:wrap;padding-bottom:6px}
.fault{display:inline-flex;align-items:center;gap:12px;min-width:15em;padding:12px 20px 12px 16px;border:0;border-radius:12px;
cursor:pointer;font:inherit;color:#fff;text-align:start;
background:linear-gradient(180deg,#ec5b4d,#b72f27);
box-shadow:0 5px 0 #6c1813,0 10px 18px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.3);
transition:transform .08s,box-shadow .08s,filter .12s}
.fault.leak{background:linear-gradient(180deg,#f2a43a,#b8680c);
box-shadow:0 5px 0 #6b3a06,0 10px 18px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.3)}
.fault.free{background:linear-gradient(180deg,#4fbf7a,#23844a);
box-shadow:0 5px 0 #124a28,0 10px 18px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.3)}
.fault.cold{background:linear-gradient(180deg,#58a8e6,#2a69a6);
box-shadow:0 5px 0 #163a5c,0 10px 18px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.3)}
.fault:hover{filter:brightness(1.08)}
.fault:active{transform:translateY(4px);box-shadow:0 1px 0 #6c1813,0 4px 8px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.2)}
.fault.cold:active{box-shadow:0 1px 0 #163a5c,0 4px 8px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.2)}
.fault.leak:active{box-shadow:0 1px 0 #6b3a06,0 4px 8px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.2)}
.fault.free:active{box-shadow:0 1px 0 #124a28,0 4px 8px rgba(0,0,0,.45),inset 0 1px 0 rgba(255,255,255,.2)}
.fault:focus-visible{outline:3px solid var(--gold);outline-offset:4px}
.fault .ico{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;
background:rgba(0,0,0,.22);box-shadow:inset 0 2px 4px rgba(0,0,0,.35)}
.fault .ico svg{width:22px;height:22px}
.fault .txt{display:grid;gap:1px}
.fault .main{font-weight:800;font-size:17px;line-height:1.2}
.fault small{font-size:13px;opacity:.85}
.fault.armed{animation:armed .7s ease-in-out infinite alternate}
@keyframes armed{to{box-shadow:0 5px 0 #6c1813,0 0 0 4px #fff,0 0 24px 6px rgba(255,255,255,.45)}}
.fault.cold.armed{animation-name:armed-cold}
@keyframes armed-cold{to{box-shadow:0 5px 0 #163a5c,0 0 0 4px #fff,0 0 24px 6px rgba(255,255,255,.45)}}
#faultnote{margin:10px 0 0;color:var(--mute);font-size:14px;min-height:1.4em}
footer{margin-top:16px;color:var(--mute);font-size:13px;text-align:center}
.pulse{display:inline-block;width:8px;height:8px;margin-inline-end:6px;border-radius:50%;background:var(--green);
box-shadow:0 0 8px var(--green);vertical-align:1px}
.pulse.off{background:#6b6158;box-shadow:none}
@media (max-width:560px){dl>div{grid-template-columns:1fr;gap:2px}main{width:calc(100% - 28px)}.curtain{display:none}}
@media (prefers-reduced-motion:reduce){.marquee::before,.marquee::after,.stub,.fault.armed{animation:none}}
</style>
</head>
<body>
<div class="curtain l"></div><div class="curtain r"></div>
<main>
<p class="kicker"><span><b>קופת הכרטיסים</b> · האפליקציה של המבחן</span><span>גרסה <span class="ltr" id="ver">${version}</span> <span id="vernote" class="warn"></span></span></p>
<section class="marquee open" id="marquee" aria-live="polite">
<div class="board">
<p class="tonight">הערב על הבמה</p>
<h1>${event.name}</h1>
<p class="sign" id="sign">פתוחה למכירה</p>
<p class="note" id="note" hidden></p>
</div>
</section>
<section class="window">
<div class="plate">קופה</div>
<div class="glass">
<div class="counters">
<div><b id="sold">–</b><span>כרטיסים נמכרו</span></div>
<div><b id="last">–</b><span>הכרטיס האחרון</span></div>
<div><b id="revenue">–</b><span>הכנסות, ₪</span></div>
</div>
<div class="buy">
<label>סוג כרטיס<select id="kind"><option value="regular">רגיל</option><option value="vip">VIP</option></select></label>
<label>קוד הנחה<input id="promo" dir="ltr" autocomplete="off" spellcheck="false"></label>
<button id="go" class="ticket-btn" type="button">קנו כרטיס</button>
</div>
<div class="result" id="result" aria-live="polite"></div>
</div>
<div class="ledge"></div>
</section>
<section class="faults">
<h2>כפתורי תקלה</h2>
<p class="lead">לתרגול: הכפתורים פועלים על האפליקציה שעונה לכם עכשיו. בקריסה ובקיפאון לוחצים פעמיים, כדי שלא תלחצו בטעות. בדליפה כל לחיצה תופסת עוד 16 MiB, והכפתור הירוק משחרר את כל מה שהדליפה תפסה.</p>
<div class="fault-row">
<button class="fault" id="crash" type="button" data-go="/chaos/crash" data-ask="לחצו שוב כדי להפיל"><span class="ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2 4.5 13.5h6.5L9.5 22l9-11.5H12z" fill="currentColor"/></svg></span><span class="txt"><span class="main">הפילו את האפליקציה</span><small>קריסה: התהליך יוצא (crash)</small></span></button>
<button class="fault cold" id="freeze" type="button" data-go="/chaos/freeze" data-ask="לחצו שוב כדי להקפיא"><span class="ico"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9.5 3.5 12 6l2.5-2.5M9.5 20.5 12 18l2.5 2.5"/></svg></span><span class="txt"><span class="main">הקפיאו את האפליקציה</span><small>קיפאון: התהליך חי, אבל לא עונה (freeze)</small></span></button>
<button class="fault leak" id="leak" type="button" data-go="/chaos/leak" data-now="1"><span class="ico"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5C9 7 6 10.4 6 14a6 6 0 0 0 12 0c0-3.6-3-7-6-11.5z" fill="currentColor"/></svg></span><span class="txt"><span class="main">דליפת זיכרון</span><small>כל לחיצה תופסת עוד 16 MiB (leak)</small></span></button>
<button class="fault free" id="free" type="button" data-go="/chaos/leak/free" data-now="1"><span class="ico"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg></span><span class="txt"><span class="main">עצרו את הדליפה</span><small>משחרר את כל הזיכרון שהדליפה תפסה</small></span></button>
</div>
<p id="faultnote" aria-live="polite"></p>
</section>
<section class="backstage">
<h2>מאחורי הקלעים</h2>
<p class="lead">האפליקציה שעונה לכם עכשיו, כפי שהיא מדווחת על עצמה ב־<code>/stats</code>.</p>
<dl>
<div><dt>רצה על (host)</dt><dd><code id="host">–</code><small id="hostkind"></small></dd></div>
<div><dt>הפעלות</dt><dd><span id="boots">–</span><small id="uptime"></small></dd></div>
<div><dt>הנתונים</dt><dd><span id="ledger">–</span><small id="hosts"></small></dd></div>
<div><dt>CPU</dt><dd><span id="cpu">–</span><div class="meter" id="cpubar" hidden><i id="cpui"></i></div></dd></div>
<div><dt>זיכרון</dt><dd><span id="mem">–</span><div class="meter" id="membar" hidden><i id="memi"></i></div></dd></div>
<div><dt>cache</dt><dd id="cache">–</dd></div>
<div><dt>מזהה הקופה</dt><dd><code id="office">–</code></dd></div>
</dl>
</section>
<footer><i class="pulse" id="pulse"></i><span id="upd">מתעדכן כל שנייה</span></footer>
</main>
<script>
const $ = (id) => document.getElementById(id);
const PAGE_VERSION = '${version}';
const num = (n) => Number(n).toLocaleString('he-IL');
const KINDS = { regular: 'רגיל', vip: 'VIP' };
const ERRORS = { 'sale closed': 'המכירה סגורה', busy: 'האפליקציה עמוסה כרגע, נסו שוב', opening: 'האפליקציה עוד עולה' };
function ago(s) {
  if (s < 60) return s <= 1 ? 'לפני שנייה' : 'לפני ' + s + ' שניות';
  const m = Math.floor(s / 60);
  if (m < 60) return m === 1 ? 'לפני דקה' : 'לפני ' + m + ' דקות';
  const h = Math.floor(m / 60);
  return h === 1 ? 'לפני שעה' : 'לפני ' + h + ' שעות';
}
function hostKind(h) {
  if (/^codespaces-/.test(h)) return 'ה־Codespace שלכם, בלי Docker';
  if (/^[0-9a-f]{12}$/.test(h)) return 'container של Docker (המזהה הקצר שלו)';
  return 'המכונה שהאפליקציה רצה עליה';
}
function error(e) {
  if (!e) return 'אין חיבור לאפליקציה';
  if (ERRORS[e]) return ERRORS[e];
  if (/^unknown kind/.test(e)) return 'סוג כרטיס לא מוכר';
  return e;
}
function state(s, note) {
  $('marquee').className = 'marquee ' + s;
  $('sign').textContent = { open: 'פתוחה למכירה', closed: 'המכירה סגורה', opening: 'האפליקציה עולה…', down: 'אין חיבור לאפליקציה' }[s];
  $('note').hidden = !note;
  $('note').textContent = note || '';
  $('pulse').className = 'pulse' + (s === 'down' ? ' off' : '');
}
function meter(bar, fill, pct, hot) {
  $(bar).hidden = pct === null;
  if (pct !== null) { $(fill).style.width = Math.min(100, pct) + '%'; $(fill).className = hot ? 'hot' : ''; }
}
function show(d) {
  state(d.open ? 'open' : 'closed', d.open ? '' : 'אפשר לראות את הלוח, אבל לא לקנות.');
  $('sold').textContent = num(d.sold);
  $('last').textContent = d.last ? '#' + d.last : '–';
  $('revenue').textContent = d.revenue === undefined ? '–' : num(d.revenue);
  $('ver').textContent = d.version;
  $('vernote').textContent = d.version === PAGE_VERSION ? '' : '· הדף נטען מגרסה ' + PAGE_VERSION + ', רעננו';
  $('host').textContent = d.host;
  $('hostkind').textContent = hostKind(d.host);
  $('boots').textContent = 'האפליקציה הופעלה ' + (d.boot === 1 ? 'פעם אחת' : num(d.boot) + ' פעמים') + ' עם הנתונים האלה';
  $('uptime').textContent = d.uptime_s === undefined ? '' : 'ההפעלה הנוכחית עלתה ' + ago(d.uptime_s) + '.';
  const [kind, ...rest] = String(d.store).split(':');
  const where = rest.join(':');
  const ledger = $('ledger');
  ledger.className = kind === 'memory' ? 'warn' : '';
  ledger.textContent = kind === 'memory' ? 'בזיכרון של האפליקציה: נמחק כשהיא נעצרת.'
    : kind === 'sqlite' ? 'בקובץ SQLite, ונשמר גם כשהאפליקציה נעצרת: '
    : kind === 'postgres' ? 'במסד Postgres משותף לכל העותקים.' : d.store;
  if (kind === 'sqlite') { const c = document.createElement('code'); c.textContent = where; ledger.append(c); }
  $('hosts').textContent = d.hosts_seen === 1 ? 'רק ה־host הזה עבד עם הנתונים.' : num(d.hosts_seen) + ' hosts שונים עבדו עם הנתונים האלה.';
  $('cpu').textContent = d.cpu_limit === null ? 'בלי מגבלה: כל ה־CPU של המכונה' : 'מוגבל ל־' + num(d.cpu_limit) + ' ליבה';
  meter('cpubar', 'cpui', d.cpu_limit === null ? null : d.cpu_limit * 100, false);
  const used = d.memory_used_mib, lim = d.memory_limit_mib;
  const hot = lim && used / lim > 0.85;
  $('mem').textContent = lim === null
    ? 'בלי מגבלה. האפליקציה עצמה תופסת ' + (d.app_mib === undefined ? '?' : num(d.app_mib)) + ' MiB'
    : num(used) + ' מתוך ' + num(lim) + ' MiB' + (hot ? ', קרוב לגבול' : '');
  if (d.leak_mib) $('mem').textContent += '. הדליפה תופסת ' + num(d.leak_mib) + ' MiB';
  $('mem').className = hot ? 'warn' : '';
  meter('membar', 'memi', lim ? (100 * used) / lim : null, hot);
  $('cache').textContent = d.cache_mib ? 'דלוק: ' + num(d.cache_mib) + ' MiB בזיכרון' : 'כבוי';
  $('office').textContent = d.id;
  $('upd').textContent = 'מתעדכן כל שנייה · עודכן ב־' + new Date().toLocaleTimeString('he-IL');
}
let busy = false;
async function tick() {
  if (busy) return;               // a frozen app: one request at a time, not a pile
  busy = true;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 2500);
  let r, d;
  try {
    r = await fetch('/stats', { cache: 'no-store', signal: ctl.signal });
    d = await r.json();
  } catch (e) {
    state('down', e.name === 'AbortError'
      ? 'האפליקציה לא עונה תוך שתי שניות וחצי: אולי היא קפואה. הדף מנסה שוב כל שנייה.'
      : 'האפליקציה לא עונה: אולי היא נעצרה או קרסה. הדף מנסה שוב כל שנייה.');
    return;
  } finally {
    clearTimeout(timer);
    busy = false;
  }
  if (!r.ok) return state(d && d.error === 'opening' ? 'opening' : 'down', d && d.error === 'opening' ? 'עוד רגע אפשר לקנות.' : error(d && d.error));
  show(d);
}
for (const b of document.querySelectorAll('.fault')) {
  const main = b.querySelector('.main');
  const label = main.textContent;
  let armed = null;
  b.onclick = async () => {
    if (!armed && !b.dataset.now) {                 // first click: arm it for three seconds
      b.classList.add('armed');
      main.textContent = b.dataset.ask;
      armed = setTimeout(() => { b.classList.remove('armed'); main.textContent = label; armed = null; }, 3000);
      return;
    }
    clearTimeout(armed);
    armed = null;
    b.classList.remove('armed');
    main.textContent = label;
    try {
      const r = await fetch(b.dataset.go, { cache: 'no-store' });
      const d = await r.json();
      $('faultnote').textContent = d.freed_mib !== undefined
        ? 'נשלח: האפליקציה ב־' + d.host + ' שחררה ' + num(d.freed_mib) + ' MiB שהדליפה תפסה.'
        : d.held_mib !== undefined
          ? 'נשלח: הדליפה באפליקציה ב־' + d.host + ' תופסת עכשיו ' + num(d.held_mib) + ' MiB.'
          : (d.bye ? 'נשלח: האפליקציה ב־' + d.host + ' קרסה.' : 'נשלח: האפליקציה ב־' + d.host + ' קפאה.')
            + ' בדף ובטרמינל של פקודת המדידה רואים מה קורה עכשיו.';
    } catch {
      $('faultnote').textContent = 'לא נשלח: אין חיבור לאפליקציה.';
    }
    tick();
  };
}
function ticket(d) {
  const stub = document.createElement('div');
  stub.className = 'stub';
  const no = document.createElement('div');
  no.className = 'no';
  no.textContent = '#' + d.ticket;
  const what = document.createElement('div');
  what.className = 'what';
  const title = document.createElement('b');
  title.textContent = document.querySelector('h1').textContent;
  const line = document.createElement('div');
  line.textContent = 'כרטיס ' + (KINDS[d.kind] || 'רגיל') + (d.price !== undefined ? ' · ' + num(d.price) + ' ₪' : '');
  const by = document.createElement('small');
  by.textContent = 'נמכר על ידי ' + d.host;
  what.append(title, line, by);
  stub.append(no, what);
  return stub;
}
$('go').onclick = async () => {
  $('go').disabled = true;
  const q = new URLSearchParams({ name: 'web-' + Math.random().toString(36).slice(2, 7), kind: $('kind').value });
  if ($('promo').value.trim()) q.set('promo', $('promo').value.trim());
  let out;
  try {
    const r = await fetch('/buy?' + q, { cache: 'no-store' });
    const d = await r.json();
    out = r.ok ? ticket(d) : Object.assign(document.createElement('div'), { className: 'err', textContent: 'לא נמכר: ' + error(d.error) });
  } catch {
    out = Object.assign(document.createElement('div'), { className: 'err', textContent: 'לא נמכר: אין חיבור לאפליקציה' });
  }
  $('result').replaceChildren(out);
  $('go').disabled = false;
  tick();
};
tick();
setInterval(tick, 1000);
</script>
</body>
</html>
`;
}

module.exports = { page };
