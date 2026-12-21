// A consistency audit of every page of the program (docs/REDESIGN-2027.md, phase 0): which pages have a heading, an eyebrow, a person
// chooser, a loading state, an error state, a source/citation, a live region. Static: it reads the page's .tsx files, it renders nothing.
// node scripts/audit/pages.js [--json]
const fs = require('node:fs');
const path = require('node:path');

const appDir = path.join(__dirname, '../../app');
const pages = fs.readdirSync(appDir, { withFileTypes: true })
  .filter((e) => e.isDirectory() && fs.existsSync(path.join(appDir, e.name, 'page.tsx')))
  .map((e) => e.name).sort();

const filesOf = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) return e.name.startsWith('[') || e.name === 'node_modules' ? [] : filesOf(p);
  return /\.(tsx|ts)$/.test(e.name) && !/actions\.ts$/.test(e.name) ? [p] : [];
});

const CHECKS = {
  h1: /<h1[\s>]/,
  eyebrow: /PageEyebrow/,
  party: /PartyChooser|useActiveBirthInput/,
  loading: /loading|setLoading|aria-busy|கணக்கிடு|Skeleton|பதிவேற்று|ஏற்றுகிறது/i,
  error: /role="alert"|setError|error\b.*&&|rose/,
  source: /citeTa|ஆதாரம்|நூல்|Source|source/,
  live: /aria-live|role="status"|role="alert"/,
  empty: /இல்லை|காலி|empty|No\s/i,
};

const rows = pages.map((name) => {
  const text = filesOf(path.join(appDir, name)).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const r = { page: name, lines: text.split('\n').length };
  for (const [k, re] of Object.entries(CHECKS)) r[k] = re.test(text);
  r.score = Object.keys(CHECKS).filter((k) => r[k]).length;
  return r;
});

if (require.main !== module) { /* required by a test: no printing */ } else if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 1));
else {
  const keys = Object.keys(CHECKS);
  console.log(`${rows.length} pages`);
  for (const k of keys) console.log(`${k.padEnd(8)} ${rows.filter((r) => r[k]).length}/${rows.length}`);
  console.log('\nwithout a heading:', rows.filter((r) => !r.h1).map((r) => r.page).join(', ') || '-');
  console.log('without error handling:', rows.filter((r) => !r.error).map((r) => r.page).join(', ') || '-');
  console.log('without any source line:', rows.filter((r) => !r.source).map((r) => r.page).join(', ') || '-');
  console.log('without live region:', rows.filter((r) => !r.live).length);
  console.log('lowest scores:', rows.sort((a, b) => a.score - b.score).slice(0, 10).map((r) => `${r.page}(${r.score})`).join(', '));
}
module.exports = { rows };
