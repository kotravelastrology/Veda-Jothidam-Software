// Meeting mode: the chrome is marked, the stylesheet hides it, there is a way out, and it is never saved.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8');

const layout = read('src/navigation/MainLayout.tsx');
const marked = layout.match(/data-chrome/g) || [];
assert.equal(marked.length, 4, 'the top bar, toolbar, profile bar and the bottom bars are the chrome');
for (const c of ['TopMenuBar', 'WorksheetToolbar', 'ActiveProfileBar', 'StatusBar', 'BottomNav']) assert.match(layout, new RegExp(`<${c} />`));
assert.match(layout, /<MeetingExit \/>/);
assert.doesNotMatch(layout.replace(/<div data-chrome[\s\S]*?<\/div>\s*(?=\n)/g, ''), /<MeetingExit[^>]*data-chrome/, 'the exit button is not hidden with the chrome');

const css = read('app/globals.css');
assert.match(css, /:root\[data-meeting="1"\] \[data-chrome\] \{ display: none; \}/);
assert.match(css, /:root\[data-meeting="1"\] \{ font-size: 20px; \}/);

const hook = read('src/ui/useMeetingMode.ts');
assert.doesNotMatch(hook, /localStorage|sessionStorage/, 'meeting mode is never saved');
assert.match(read('src/ui/MeetingExit.tsx'), /Escape/, 'Esc ends it');
assert.match(read('app/HomeView.tsx'), /data-testid="start-meeting"/);
console.log('meeting mode: ok');
