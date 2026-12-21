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

// File Manager: the library to a file and back
{
  const A = { id: 'a1', name: 'Ravi', birthData: { name: 'Ravi', dateOfBirth: '1990-10-05', timeOfBirth: '04:30', place: 'Chennai', latitude: 13.08, longitude: 80.27, utcOffset: 5.5 } };
  const B = { id: 'b1', name: 'Uma', birthData: { name: 'Uma', dateOfBirth: '1985-03-12', timeOfBirth: '18:05', place: 'Madurai', latitude: 9.93, longitude: 78.12, utcOffset: 5.5 } };
  const backup = G.libraryBackup([A, B], [{ id: 'x', name: 'Family', chartIds: ['a1', 'b1'], isPublic: false }], new Date('2026-12-06T10:00:00Z'));
  assert.strictEqual(backup.kind, G.BACKUP_KIND);
  assert.strictEqual(backup.exportedAt, '2026-12-06T10:00:00.000Z');
  assert.deepStrictEqual(backup.groups, [{ name: 'Family', chartIds: ['a1', 'b1'] }]);
  const roundTrip = JSON.parse(JSON.stringify(backup));

  // into an empty library: both charts new, with new ids; the group made with the new ids
  let n = 0;
  const fresh = G.planLibraryRestore(roundTrip, [], [], () => `new${++n}`);
  assert.ok(fresh.ok);
  assert.deepStrictEqual(fresh.add.map((c) => [c.id, c.name]), [['new1', 'Ravi'], ['new2', 'Uma']]);
  assert.strictEqual(fresh.duplicates, 0);
  assert.deepStrictEqual(fresh.groups, [{ name: 'Family', existingId: null, chartIds: ['new1', 'new2'] }]);

  // into a library that already has Ravi (other id) and a group "family": Ravi is not doubled, the group is extended
  n = 0;
  const here = [{ ...A, id: 'mine' }];
  const merge = G.planLibraryRestore(roundTrip, here, [{ id: 'g9', name: 'family', chartIds: [] }], () => `new${++n}`);
  assert.deepStrictEqual(merge.add.map((c) => c.name), ['Uma']);
  assert.strictEqual(merge.duplicates, 1);
  assert.deepStrictEqual(merge.groups, [{ name: 'family', existingId: 'g9', chartIds: ['mine', 'new1'] }]);

  // a chart differing in one birth field is another chart
  assert.ok(!G.sameChart(A, { ...A, birthData: { ...A.birthData, timeOfBirth: '04:31' } }));
  // incomplete records are skipped and counted; a file that is not a backup is refused
  const partial = G.planLibraryRestore({ charts: [A, { id: 'z' }] }, [], [], () => 'n');
  assert.strictEqual(partial.skipped, 1);
  assert.strictEqual(partial.add.length, 1);
  assert.deepStrictEqual(G.planLibraryRestore({ birthData: A.birthData }, [], [], () => 'n'), { ok: false, reason: 'not-backup' });
  assert.deepStrictEqual(G.planLibraryRestore(null, [], [], () => 'n'), { ok: false, reason: 'not-json' });
}

console.log('test-chart-groups ok');
