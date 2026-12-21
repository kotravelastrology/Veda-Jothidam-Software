'use client';

import { getChartLibrary, type SavedChart } from '../portal/ChartLibraryManager';

export interface CurrentChart { birthData: any; selectedChartId?: string; notes?: string; events?: any[]; libraryId?: string }

/** The last chart calculated on /report, stashed by ReportBuilder for the menu bar. */
export function readCurrentChart(): CurrentChart | null {
  try {
    const raw = localStorage.getItem('kotravel_current_chart');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** Saves the open chart into the library as a new entry under this name, and links the open chart to it (later Notes/Events edits sync). */
export function saveCurrentChart(current: CurrentChart, chartName: string): SavedChart {
  const bd = current.birthData;
  const saved = getChartLibrary().saveChart({
    userId: 'local',
    name: chartName,
    birthData: {
      name: bd.name ?? '',
      dateOfBirth: bd.dateOfBirth ?? '',
      timeOfBirth: bd.timeOfBirth ?? '',
      place: bd.place ?? '',
      latitude: Number(bd.latitude) || 0,
      longitude: Number(bd.longitude) || 0,
      utcOffset: Number(bd.utcOffset) || 0,
    },
    chartTypes: current.selectedChartId ? [current.selectedChartId] : ['D1-rasi'],
    tags: [],
    isFavorite: false,
    isShared: false,
    notes: current.notes,
    events: current.events,
  });
  try {
    localStorage.setItem('kotravel_current_chart', JSON.stringify({ ...current, libraryId: saved.id }));
  } catch { /* non-fatal */ }
  return saved;
}

/**
 * Save To: the open chart into a group. A chart already in the library (the open chart came from it, or was saved before) is put in the
 * group as it is, not saved a second time; otherwise it is saved first under its name.
 */
export function saveCurrentChartTo(current: CurrentChart, groupId: string): SavedChart {
  const lib = getChartLibrary();
  const already = current.libraryId ? lib.getChart(current.libraryId) : null;
  const chart = already ?? saveCurrentChart(current, current.birthData?.name?.trim() || 'Untitled chart');
  if (!lib.addToCollection(groupId, chart.id)) throw new Error('the group was not found');
  return chart;
}
