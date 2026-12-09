/**
 * The tabs of the phone's bottom bar (BottomNav.tsx). Plain data, so a test can check that every tab is a page of the program.
 * The fifth place is the ☰ button, which opens the menu drawer with the six intents and every page.
 * The tabs are the intents a phone needs most; the others (matching, question, practice) are in the drawer and on the home page.
 */
const BOTTOM_NAV = Object.freeze([
  Object.freeze({ key: 'home', route: '/', icon: '🏠', ta: 'முகப்பு', en: 'Home' }),
  Object.freeze({ key: 'today', route: '/intent/today', icon: '🌅', ta: 'இன்று', en: 'Today' }),
  // the chart tab opens the worksheet itself (the page used most); the intent page of the chart is its sub-page for the highlight
  Object.freeze({ key: 'worksheet', route: '/worksheet', icon: '🪔', ta: 'ஜாதகம்', en: 'Chart', also: Object.freeze(['/intent/chart']) }),
  Object.freeze({ key: 'muhurta', route: '/intent/muhurta', icon: '🕉️', ta: 'முகூர்த்தம்', en: 'Muhurta' }),
]);

/** Whether `pathname` is the tab's page (the home tab only on `/` itself, the others also on their sub-pages and the `also` pages). */
function isActiveTab(route, pathname, also = []) {
  if (route === '/') return pathname === '/';
  return [route, ...also].some((r) => pathname === r || pathname.startsWith(`${r}/`));
}

module.exports = { BOTTOM_NAV, isActiveTab };
