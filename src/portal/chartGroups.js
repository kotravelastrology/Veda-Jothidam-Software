/**
 * Groups in the chart library (PL9 File > Save To: a chart is saved into a chosen group, the way PL9 saves into a chosen chart file).
 * A group is a ChartLibraryManager collection: { id, name, chartIds }. A chart may sit in several groups; deleting a group keeps its charts.
 * Plain functions over the lists, so they are tested without a browser.
 */

/** A group name as kept: trimmed, inner spaces collapsed. */
function cleanGroupName(name) {
  return String(name ?? '').trim().replace(/\s+/g, ' ');
}

/** The group with this name (case and spacing do not matter), or null. */
function findGroupByName(groups, name) {
  const want = cleanGroupName(name).toLowerCase();
  if (!want) return null;
  return (groups || []).find((g) => cleanGroupName(g.name).toLowerCase() === want) || null;
}

/** Why a new group name cannot be used, or null when it can. */
function groupNameProblem(groups, name) {
  const n = cleanGroupName(name);
  if (!n) return 'empty';
  if (n.length > 60) return 'too-long';
  if (findGroupByName(groups, n)) return 'exists';
  return null;
}

/** The groups a chart is in, in the order given. */
function groupsOfChart(groups, chartId) {
  return (groups || []).filter((g) => (g.chartIds || []).includes(chartId));
}

/** The charts of one group, in the charts' own order; a group id of '' (or null) means every chart; ids of deleted charts are skipped. */
function chartsInGroup(charts, groups, groupId) {
  if (!groupId) return charts;
  const g = (groups || []).find((x) => x.id === groupId);
  if (!g) return [];
  const ids = new Set(g.chartIds || []);
  return charts.filter((c) => ids.has(c.id));
}

/** How many of the given charts each group holds (ids of deleted charts are not counted). @returns {Record<string, number>} */
function groupCounts(charts, groups) {
  const have = new Set(charts.map((c) => c.id));
  /** @type {Record<string, number>} */
  const out = {};
  for (const g of groups || []) out[g.id] = (g.chartIds || []).filter((id) => have.has(id)).length;
  return out;
}

/** Same person, same birth: the name and every birth field equal (a chart already in the library is not imported twice). */
function sameChart(a, b) {
  const x = a.birthData || {}, y = b.birthData || {};
  return (a.name || '') === (b.name || '')
    && ['name', 'dateOfBirth', 'timeOfBirth', 'place', 'latitude', 'longitude', 'utcOffset'].every((k) => String(x[k] ?? '') === String(y[k] ?? ''));
}

const BACKUP_KIND = 'kotravel-chart-library';

/** A backup file of the whole library: the charts and the groups, as File > File Manager writes it. */
function libraryBackup(charts, groups, now = new Date()) {
  return {
    kind: BACKUP_KIND, version: 1, exportedAt: now.toISOString(),
    charts, groups: (groups || []).map((g) => ({ name: g.name, chartIds: g.chartIds || [] })),
  };
}

/**
 * What restoring a backup would do, without doing it: which charts are new and which are already here (by sameChart), and for each
 * group of the backup, the group here with the same name (or a new one) and the charts to put in it, by the ids they will have here.
 * `newId` gives the id a new chart will get. A file that is not a backup, or the older export of one chart, is refused with a reason.
 * @returns {{ok: false, reason: string} | {ok: true, add: any[], duplicates: number, skipped: number, groups: {name: string, existingId: string|null, chartIds: string[]}[]}}
 */
function planLibraryRestore(data, existingCharts, existingGroups, newId) {
  if (!data || typeof data !== 'object') return { ok: false, reason: 'not-json' };
  const list = data.kind === BACKUP_KIND || Array.isArray(data.charts) ? data.charts : null;
  if (!Array.isArray(list)) return { ok: false, reason: 'not-backup' };
  const valid = list.filter((c) => c && typeof c.id === 'string' && c.birthData && typeof c.birthData.dateOfBirth === 'string');
  const idMap = {};
  const add = [];
  let duplicates = 0;
  for (const c of valid) {
    const here = existingCharts.find((e) => sameChart(e, c)) || add.find((e) => sameChart(e, c));
    if (here) { idMap[c.id] = here.id; duplicates += 1; continue; }
    const id = newId();
    idMap[c.id] = id;
    add.push({ ...c, id });
  }
  const groups = [];
  for (const g of Array.isArray(data.groups) ? data.groups : []) {
    const name = cleanGroupName(g && g.name);
    if (!name) continue;
    const ids = [...new Set((g.chartIds || []).map((id) => idMap[id]).filter(Boolean))];
    const same = findGroupByName(existingGroups, name) || null;
    const planned = groups.find((p) => p.name.toLowerCase() === name.toLowerCase());
    if (planned) { planned.chartIds = [...new Set([...planned.chartIds, ...ids])]; continue; }
    groups.push({ name: same ? same.name : name, existingId: same ? same.id : null, chartIds: ids });
  }
  return { ok: true, add, duplicates, skipped: list.length - valid.length, groups };
}

module.exports = {
  cleanGroupName, findGroupByName, groupNameProblem, groupsOfChart, chartsInGroup, groupCounts,
  sameChart, libraryBackup, planLibraryRestore, BACKUP_KIND,
};
