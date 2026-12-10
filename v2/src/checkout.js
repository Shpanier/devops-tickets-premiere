'use strict';
// What a purchase costs, from the request's query: kind (regular or vip) and promo. See SPEC.md, rules R2 to R4.
const { PRICES, price } = require('./pricing');

class BadRequest extends Error {}

function checkout(query, event) {
  let kind = query.kind || 'regular';
  if (!Object.hasOwn(PRICES, kind)) throw new BadRequest(`unknown kind of ticket: ${kind}`);
  return { kind, price: price(kind, query.promo, event) };
}

module.exports = { checkout, BadRequest };
