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

module.exports = { cleanGroupName, findGroupByName, groupNameProblem, groupsOfChart, chartsInGroup, groupCounts };
