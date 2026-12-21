// WCAG contrast of the design tokens (app/globals.css) in the light and dark themes, and of the planet colours on the surface.
// node scripts/audit/contrast.js [--json]   (docs/REDESIGN-2027.md, phase 0)
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '../../app/globals.css'), 'utf8');
const block = (re) => {
  const m = css.match(re);
  if (!m) throw new Error(`block not found: ${re}`);
  return Object.fromEntries([...m[1].matchAll(/--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g)].map((x) => [x[1], x[2]]));
};
const light = block(/:root\s*\{([^}]*)\}/);
const dark = block(/:root\[data-theme="dark"\]\s*\{([^}]*)\}/);

const lin = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// text colours on the backgrounds they are used on (4.5 for normal text)
const TEXT = ['ink', 'ink-soft', 'saffron', 'indigo', 'rose', 'teal'];
const BG = ['bg', 'surface', 'surface-2'];
const SOFT = { saffron: 'saffron-soft', indigo: 'indigo-soft', rose: 'rose-soft', teal: 'teal-soft' };

// the planet colours are theme variables (--pl-Su ...): the :root set for the light theme, the data-theme="dark" set for the dark one
const planetColours = (theme) => {
  const re = theme === 'dark' ? /:root\[data-theme="dark"\]\s*\{([^}]*--pl-[^}]*)\}/ : /(?:^|\n):root\s*\{([^}]*--pl-[^}]*)\}/;
  const m = css.match(re);
  if (!m) throw new Error(`planet colours not found for ${theme}`);
  return Object.fromEntries([...m[1].matchAll(/--pl-([A-Za-z]+):\s*(#[0-9a-fA-F]{6})/g)].map((x) => [x[1], x[2]]));
};

const rows = [];
for (const [theme, t] of [['light', light], ['dark', dark]]) {
  for (const fg of TEXT) for (const bg of BG) {
    if (!t[fg] || !t[bg]) continue;
    rows.push({ theme, kind: 'text', fg: `${fg} ${t[fg]}`, bg: `${bg} ${t[bg]}`, ratio: ratio(t[fg], t[bg]), need: 4.5 });
  }
  for (const [fg, soft] of Object.entries(SOFT)) if (t[fg] && t[soft]) rows.push({ theme, kind: 'chip', fg: `${fg} ${t[fg]}`, bg: `${soft} ${t[soft]}`, ratio: ratio(t[fg], t[soft]), need: 4.5 });
  for (const [k, c] of Object.entries(planetColours(theme))) rows.push({ theme, kind: 'planet', fg: `${k} ${c}`, bg: `surface ${t.surface}`, ratio: ratio(c, t.surface), need: 4.5 });
}
rows.forEach((r) => { r.ok = r.ratio >= r.need; });

if (require.main !== module) { /* required by a test: no printing */ } else if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 1));
else {
  for (const r of rows.filter((x) => !x.ok)) console.log(`FAIL ${r.theme} ${r.kind}: ${r.fg} on ${r.bg} = ${r.ratio.toFixed(2)} (needs ${r.need})`);
  console.log(`${rows.filter((x) => x.ok).length}/${rows.length} pairs pass`);
}
module.exports = { rows, ratio };
