// The six intents (docs/REDESIGN-2027.md 3.1): every home-page section belongs to exactly one, every featured page exists and is listed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { INTENTS, LEARNING, intentOfSection } = require('./src/navigation/intents');
const { HOME_SECTIONS, allHomeLinks } = require('./src/navigation/homeSections');

assert.equal(INTENTS.length, 6);
assert.equal(new Set(INTENTS.map((i) => i.key)).size, 6, 'intent keys are distinct');
for (const i of INTENTS) {
  assert.match(i.ta, /[஀-௿]/, `${i.key} has a Tamil name`);
  assert.ok(i.en && i.icon && i.ask && i.askEn, `${i.key} has an English name, an icon and a question in both languages`);
  assert.ok(i.featured.length >= 2 && i.featured.length <= 4, `${i.key} starts with 2-4 pages`);
}

// each section under exactly one intent (or the learning group); none unknown
const seen = new Map();
for (const i of INTENTS) for (const s of i.sections) {
  assert.ok(HOME_SECTIONS.some((h) => h.key === s), `${i.key}: unknown section ${s}`);
  assert.ok(!seen.has(s), `section ${s} is under both ${seen.get(s)} and ${i.key}`);
  seen.set(s, i.key);
}
for (const s of HOME_SECTIONS) {
  assert.ok(seen.has(s.key) || LEARNING.includes(s.key), `section ${s.key} belongs to no intent`);
  assert.equal(intentOfSection(s.key)?.key ?? null, seen.get(s.key) ?? null);
}

// featured pages are real pages that the home page lists
const listed = new Set(allHomeLinks().map((l) => l.route));
for (const i of INTENTS) for (const r of i.featured) {
  assert.ok(fs.existsSync(path.join(__dirname, 'app', r, 'page.tsx')), `${i.key}: ${r} is not a page`);
  assert.ok(listed.has(r), `${i.key}: ${r} is not on the home page`);
}

// the intent pages exist for every intent, the drawer lists them, and the phone's tabs are intents or the chart's worksheet
const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');
assert.match(read('app/intent/[key]/page.tsx'), /generateStaticParams/);
assert.match(read('src/navigation/MenuDrawer.tsx'), /INTENTS\.map/);
const { BOTTOM_NAV, isActiveTab } = require('./src/navigation/bottomNavItems');
const intentKeys = new Set(INTENTS.map((i) => i.key));
for (const t of BOTTOM_NAV) {
  assert.ok(t.route === '/' || t.route === '/worksheet' || (t.route.startsWith('/intent/') && intentKeys.has(t.route.slice(8))), `${t.route}: a tab is home, the worksheet or an intent page`);
}
assert.ok(isActiveTab('/worksheet', '/intent/chart', ['/intent/chart']), "the chart tab is lit on the chart intent's page");
assert.ok(!isActiveTab('/worksheet', '/intent/chart'));
console.log('intents: ok');
