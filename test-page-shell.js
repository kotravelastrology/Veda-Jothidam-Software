// The page frame: the error and loading lines carry the screen-reader roles, and the frame is used the same way everywhere.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const src = fs.readFileSync(path.join(__dirname, 'src/ui/PageShell.tsx'), 'utf8');
assert.match(src, /role="alert"/, 'an error is announced as an alert');
assert.match(src, /role="status"/, 'a loading line is announced as a status');
assert.match(src, /<PageEyebrow fallback=\{eyebrowFallback\}/, 'the eyebrow is the shared one');
assert.match(src, /<h1 /, 'the title is a real h1');
assert.doesNotMatch(src, /useState|useEffect|fetch\(/, 'the frame does not calculate or fetch');
console.log('page shell: ok');
