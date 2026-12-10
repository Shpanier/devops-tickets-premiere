# Box office 2.0: the rules

Version 2 adds two kinds of ticket, prices and a promo code. These are the rules it must keep.

| Rule | What must hold |
|---|---|
| R1 | Every purchase gets the next number: one more than the ticket sold before it. |
| R2 | A `regular` ticket costs 90 and a `vip` ticket costs 250. With no `kind`, the ticket is `regular`. |
| R3 | An unknown `kind` gets status 400, and no ticket is sold. |
| R4 | The concert's promo code takes 20% off the price. Any other code takes nothing off. |
| R5 | After the box office restarts on the same database: the same number of tickets sold, the same last ticket, the same revenue. |

How to buy: `GET /buy?name=<buyer>&kind=<regular|vip>&promo=<code>`. The answer: `{"ticket": 12, "kind": "vip", "price": 200, ...}`.

The concert and its promo code come from `OFFICE_ID`: `eventFor(id)` in `src/event.js` gives `{ name, promo }`.
