// The two views: simple (the pages anyone needs) and the astrologer's (everything).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { HOME_SECTIONS, allHomeLinks } = require('./src/navigation/homeSections');
const { SIMPLE_ROUTES, isSimpleRoute, simpleSections } = require('./src/navigation/simplePages');
const { INTENTS } = require('./src/navigation/intents');
const { readAudience } = require('./src/ui/audience');

// every simple page is a page of the program, listed once
const all = new Set(allHomeLinks().map((l) => l.route));
assert.equal(new Set(SIMPLE_ROUTES).size, SIMPLE_ROUTES.length, 'a simple page is listed twice');
for (const r of SIMPLE_ROUTES) assert.ok(all.has(r), `${r} is not a page of the program`);
assert.ok(SIMPLE_ROUTES.length >= 12 && SIMPLE_ROUTES.length <= 24, 'the simple view is a short list, not the whole program');
assert.ok(isSimpleRoute('/worksheet?x=1') && !isSimpleRoute('/ashtakavarga'));

// the simple home map keeps only simple pages, drops empty sections, and never invents a page
const sections = simpleSections(HOME_SECTIONS);
assert.ok(sections.length > 0 && sections.length <= HOME_SECTIONS.length);
for (const s of sections) {
  assert.ok(s.links.length > 0);
  for (const l of s.links) assert.ok(isSimpleRoute(l.route));
}
assert.equal(sections.reduce((n, s) => n + s.links.length, 0), SIMPLE_ROUTES.length, 'every simple page shows up on the simple map');

// each of the six intents still has a way in for a simple visitor
for (const it of INTENTS) {
  assert.ok(it.featured.some(isSimpleRoute) || it.sections.some((k) => sections.some((s) => s.key === k)), `${it.key} has nothing for a simple visitor`);
}

// who gets which view first: a choice is kept; no choice → an existing user (saved settings) keeps the full view, a first visit gets simple
const store = (o) => ({ getItem: (k) => (k in o ? o[k] : null) });
assert.equal(readAudience(store({ 'kotravel-audience': 'simple', 'kotravel-settings': '{}' })), 'simple');
assert.equal(readAudience(store({ 'kotravel-audience': 'pro' })), 'pro');
assert.equal(readAudience(store({ 'kotravel-settings': '{}' })), 'pro');
assert.equal(readAudience(store({})), 'simple');
assert.equal(readAudience(store({ 'kotravel-audience': 'junk' })), 'simple');
assert.equal(readAudience(null), 'simple');
assert.equal(readAudience({ getItem() { throw new Error('blocked'); } }), 'pro', 'a blocked storage keeps the full view');

// the switch and the home page use it
const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
assert.match(read('src/ui/AudienceSwitch.tsx'), /role="radiogroup"/);
assert.match(read('app/HomeView.tsx'), /<AudienceSwitch/);
assert.match(read('app/HomeView.tsx'), /simpleSections\(HOME_SECTIONS\)/);
assert.match(read('src/navigation/MenuDrawer.tsx'), /data-testid="drawer-simple"/, 'the menu drawer follows the view');
assert.match(read('src/navigation/MenuDrawer.tsx'), /simpleSections\(HOME_SECTIONS\)/);
console.log('audience: ok');
