/**
 * The pages an ordinary person understands without knowing the technique: their chart, their dasha, the year, the day, matching,
 * a good time, a name, a stone. The astrologer's view shows every page; the simple view shows these and the way to the rest.
 * test-audience.js checks that each is a page of the program and that every home section a simple visitor sees still has a page.
 */
const SIMPLE_ROUTES = [
  '/worksheet', '/report', '/dasha-timeline', '/yoga-detection', '/planet-house',
  '/saturn-transit', '/varshaphala', '/porutham', '/mangala-dosha',
  '/muhurta', '/nallaneram', '/tamil-calendar',
  '/gemstones', '/baby-names', '/kelvi',
  '/consultation', '/print', '/settings',
];

/** @param {string} route */
const isSimpleRoute = (route) => SIMPLE_ROUTES.includes(route.split('?')[0]);

/**
 * The home sections as the simple view shows them: only the simple pages, and only the sections that keep at least one.
 * @template {{ links: { route: string }[] }} S
 * @param {S[]} sections
 * @returns {S[]}
 */
const simpleSections = (sections) =>
  sections.map((s) => ({ ...s, links: s.links.filter((l) => isSimpleRoute(l.route)) })).filter((s) => s.links.length > 0);

module.exports = { SIMPLE_ROUTES, isSimpleRoute, simpleSections };
