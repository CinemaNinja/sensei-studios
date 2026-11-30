/* Festool shop handoff.
   This is the only file Festool needs to change to run the canvas on their site.

   Drop the festool folder on their domain, then:
   1. Point shopOrigin at the shop the product links should open.
   2. Leave checkout.mode as "concept" for a pitch, or switch it when they wire a cart.
   3. Turn showCredit off once it is theirs.

   Every product sku is the Festool article number (577991, 576708, …).
   checkout receives lines of { sku, qty, name, price, href }.

   concept   Show the list in the browser. Nothing is charged.
   redirect  Send the browser to checkout.url. {lines} becomes sku:qty,sku:qty.
   callback  Call onCheckout(lines) so their existing cart API can take the article numbers.
*/
window.FESTOOL_CONFIG = {
  brand: "Festool",
  locale: "en-US",
  currency: "USD",
  shopOrigin: "https://www.festoolusa.com",
  showCredit: true,
  creditHref: "https://senseistudios.com/web",
  creditLabel: "A Sensei Studios concept",
  checkout: {
    mode: "concept",
    url: "https://www.festoolusa.com/cart?lines={lines}",
    button: "Review this system"
  },
  onCheckout: null
};
