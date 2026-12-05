/* Milwaukee wall handoff.
   Drop the milwaukee folder on a domain, then:
   1. Point shopOrigin at the product pages the "View on Milwaukee" links should open.
   2. Leave showCredit on while this is a Sensei Studios concept.

   Each tool's buy list is its own set of retailer links, stored on the item in catalog.js.
   There is no cart on this wall.
*/
window.MILWAUKEE_CONFIG = {
  brand: "Milwaukee",
  locale: "en-US",
  shopOrigin: "https://www.milwaukeetool.com",
  showCredit: true,
  creditHref: "https://senseistudios.com/web",
  creditLabel: "A Sensei Studios concept"
};
