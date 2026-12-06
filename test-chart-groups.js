// PL9 File > Save To: charts are saved into groups of the chart library; File > Open shows one group at a time.
const assert = require('assert');
const fs = require('fs');
const G = require('./src/portal/chartGroups');
const { ITEM_BY_KEY } = require('./src/navigation/pl9Menus');

const charts = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
const groups = [
  { id: 'g1', name: 'Family', chartIds: ['a', 'c'] },
  { id: 'g2', name: '  Clients   2026 ', chartIds: ['b', 'gone'] },
  { id: 'g3', name: 'Empty', chartIds: [] },
];
const ids = (l) => l.map((x) => x.id);

// names: trimmed, spaces collapsed; a name is found whatever its case or spacing
assert.strictEqual(G.cleanGroupName('  Clients   2026 '), 'Clients 2026');
assert.strictEqual(G.findGroupByName(groups, 'clients 2026').id, 'g2');
assert.strictEqual(G.findGroupByName(groups, 'FAMILY').id, 'g1');
assert.strictEqual(G.findGroupByName(groups, ''), null);
assert.strictEqual(G.findGroupByName(groups, 'Friends'), null);

// a new name must be given, short, and not one already used
assert.strictEqual(G.groupNameProblem(groups, '   '), 'empty');
assert.strictEqual(G.groupNameProblem(groups, 'x'.repeat(61)), 'too-long');
assert.strictEqual(G.groupNameProblem(groups, ' family '), 'exists');
assert.strictEqual(G.groupNameProblem(groups, 'Friends'), null);
assert.strictEqual(G.groupNameProblem([], 'குடும்பம்'), null);

// a chart may be in several groups; the groups a chart is in
assert.deepStrictEqual(ids(G.groupsOfChart(groups, 'a')), ['g1']);
assert.deepStrictEqual(ids(G.groupsOfChart([...groups, { id: 'g4', name: 'Study', chartIds: ['a'] }], 'a')), ['g1', 'g4']);
assert.deepStrictEqual(G.groupsOfChart(groups, 'zz'), []);

// one group's charts keep the library's order; no group = every chart; a missing group = none; deleted charts are skipped
assert.deepStrictEqual(ids(G.chartsInGroup(charts, groups, 'g1')), ['a', 'c']);
assert.deepStrictEqual(ids(G.chartsInGroup(charts, groups, 'g2')), ['b']);
assert.strictEqual(G.chartsInGroup(charts, groups, ''), charts);
assert.deepStrictEqual(G.chartsInGroup(charts, groups, 'nope'), []);
assert.deepStrictEqual(G.groupCounts(charts, groups), { g1: 2, g2: 1, g3: 0 });

// deleting a group is kept (it was dropped only in memory before), and its charts stay
const lib = fs.readFileSync('./src/portal/ChartLibraryManager.ts', 'utf8');
assert.match(lib, /deleteCollection\(id: string\): boolean \{\s*const deleted = this\.collections\.delete\(id\);\s*if \(deleted\) this\.persistCollections\(\);/);

// the menu: Save To is built, and the menu bar opens the dialog
const item = ITEM_BY_KEY['file-saveto'];
assert.strictEqual(item.status, 'have');
assert.strictEqual(item.target.action, 'saveto');
const bar = fs.readFileSync('./src/navigation/TopMenuBar.tsx', 'utf8');
assert.ok(bar.includes("case 'saveto':") && bar.includes('<SaveToDialog'));
// a chart already in the library is put in the group as it is, not saved twice
const save = fs.readFileSync('./src/ui/saveCurrentChart.ts', 'utf8');
assert.match(save, /already \?\? saveCurrentChart\(/);

console.log('test-chart-groups ok');
