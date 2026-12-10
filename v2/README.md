# Box office 2.0.0

A box office that sells tickets to one concert. New in version 2: `regular` and `vip` tickets, prices, a promo code, and revenue on the page. The rules are in `SPEC.md`.

Run it from the repository's folder (not from `v2/`), so the database file goes to `data/`.

It reads its settings from environment variables: `STORE`, `HOST`, `PORT`, `OFFICE_ID` and others. See `src/config.js`.

| Address | What it does |
|---|---|
| `/` | The app's page, in Hebrew: the concert, buying a ticket, fault buttons (crash, freeze), and backstage: where it runs, how many times it was launched on this ledger, where the ledger lives, its limits |
| `/buy?name=<buyer>&kind=<kind>&promo=<code>` | Sells one ticket |
| `/stats` | Tickets sold, last ticket, revenue, host, version, launches on this ledger (`boot`), seconds since this launch (`uptime_s`), the app's own memory (`app_mib`), the memory the leak holds (`leak_mib`), limits |
| `/ticket/<n>` | One ticket |
| `/health` | 200 while the process answers |
| `/ready` | 200 when the box office is open for sale and its database answers |
| `/admin/close`, `/admin/open` | Closes and opens the sale |
| `/chaos/crash`, `/chaos/leak`, `/chaos/freeze`, `/chaos/leak/free` | Fault buttons: exit, hold 16 MiB more memory, stop answering, let go of all the leaked memory. All four are also buttons on the page |

Checks: `npm --prefix v2 test`.
