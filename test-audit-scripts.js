// The phase-0 audit scripts (scripts/audit): the contrast maths against known values, and the page audit reading every page.
const assert = require('node:assert/strict');
const { ratio, rows } = require('./scripts/audit/contrast');
const pages = require('./scripts/audit/pages');

assert.ok(Math.abs(ratio('#000000', '#ffffff') - 21) < 1e-9, 'black on white is 21:1');
assert.ok(Math.abs(ratio('#777777', '#ffffff') - 4.48) < 0.01, '#777 on white is 4.48:1');
assert.equal(ratio('#123456', '#123456'), 1);
assert.ok(rows.length > 40, 'both themes, every text colour on every background');
assert.ok(rows.some((r) => r.theme === 'dark' && r.kind === 'planet'), 'the planet colours are checked in the dark theme');
assert.ok(rows.filter((r) => r.theme === 'light' && r.kind === 'text' && r.fg.startsWith('ink')).every((r) => r.ok), 'the body text passes in the light theme');
// phase 2: every token pair and every planet colour keeps 4.5:1 in both themes (a new colour that fails breaks the build)
assert.deepEqual(rows.filter((r) => !r.ok).map((r) => `${r.theme} ${r.fg} on ${r.bg}`), []);

assert.ok(pages.rows.length >= 70, `every page is audited (${pages.rows.length})`);
for (const r of pages.rows) assert.ok(r.page && Number.isInteger(r.score) && r.lines > 0, r.page);
// phase 2: an error shown by a page is announced to a screen reader (role="alert"), a loading line is a status; a new page must do the same
const fs = require('node:fs');
const path = require('node:path');
const tsx = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  return e.isDirectory() ? tsx(p) : p.endsWith('.tsx') ? [p] : [];
});
for (const f of tsx(path.join(__dirname, 'app'))) {
  const text = fs.readFileSync(f, 'utf8');
  for (const m of text.matchAll(/\{error && (<(?:p|div)\b[^>]*>|\(\s*<div\b[^>]*>)/g)) {
    assert.match(m[0], /role="alert"/, `${path.relative(__dirname, f)}: an error line without role="alert"`);
  }
  for (const m of text.matchAll(/\{loading(?: && !(?:book|data))? && <p\b[^>]*>/g)) {
    assert.match(m[0], /role="status"/, `${path.relative(__dirname, f)}: a loading line without role="status"`);
  }
}
console.log('audit scripts: ok');
