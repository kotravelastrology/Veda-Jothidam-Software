'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getChartLibrary, SavedChart, type ChartCollection } from '../portal/ChartLibraryManager';
import { readPrefs } from './screenPrefsStore';
import { filterSavedCharts } from '../portal/chartSearch';
import { chartsInGroup, groupCounts, libraryBackup, planLibraryRestore } from '../portal/chartGroups';
import { useRememberParty, inputFromSaved } from './chartParty';

interface OpenChartDialogProps {
  isOpen: boolean;
  mode: 'all' | 'recent';
  onClose: () => void;
}

export function OpenChartDialog({ isOpen, mode, onClose }: OpenChartDialogProps) {
  const router = useRouter();
  const rememberParty = useRememberParty();
  const [allCharts, setAllCharts] = useState<SavedChart[]>([]);
  const [groups, setGroups] = useState<ChartCollection[]>([]);
  const [groupId, setGroupId] = useState(''); // '' = every chart; otherwise one group (File > Save To)
  const [query, setQuery] = useState('');
  const [note, setNote] = useState('');

  const refresh = useCallback(() => {
    const lib = getChartLibrary();
    const all = lib.getAllCharts(); // already sorted newest-first
    setAllCharts(mode === 'recent' ? all.slice(0, 5) : all);
    const gs = lib.getAllCollections().slice().sort((a, b) => a.name.localeCompare(b.name));
    setGroups(gs);
    setGroupId((id) => (gs.some((g) => g.id === id) ? id : ''));
  }, [mode]);
  const charts = mode === 'all' ? chartsInGroup(allCharts, groups, groupId) : allCharts;
  const group = groups.find((g) => g.id === groupId) ?? null;
  const counts: Record<string, number> = groupCounts(allCharts, groups);

  useEffect(() => {
    if (isOpen) { refresh(); setNote(''); }
  }, [isOpen, refresh]);

  if (!isOpen) return null;

  const openChart = (id: string) => {
    onClose();
    // The chart becomes the open chart on every page, then the worksheet shows it
    const saved = getChartLibrary().getChart(id);
    if (saved) rememberParty({ kind: 'form', input: inputFromSaved(saved.birthData), label: saved.name });
    router.push(readPrefs().homeRoute);
  };

  const removeChart = (id: string) => {
    if (!confirm('Delete this saved chart? This cannot be undone.')) return;
    getChartLibrary().deleteChart(id);
    refresh();
  };

  const takeOutOfGroup = (id: string) => {
    if (!group) return;
    getChartLibrary().removeFromCollection(group.id, id);
    refresh();
  };

  /** File Manager's Refresh: read the library again (another tab may have saved charts). */
  const reloadLibrary = () => {
    getChartLibrary().reload();
    refresh();
    setNote('நூலகம் மீண்டும் படிக்கப்பட்டது.');
  };

  /** The whole library (charts and groups) as one file, to keep or to move to another computer. */
  const backupLibrary = () => {
    const lib = getChartLibrary();
    const data = libraryBackup(lib.getAllCharts(), lib.getAllCollections());
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kotravel-library-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNote(`${data.charts.length} ஜாதகங்கள், ${data.groups.length} குழுக்கள் கோப்பாகச் சேமிக்கப்பட்டன.`);
  };

  /** Restores a backup file: new charts are added, charts already here are not doubled, groups are matched by name. */
  const restoreLibrary = async (file: File | undefined) => {
    if (!file) return;
    let data: unknown;
    try { data = JSON.parse(await file.text()); } catch { setNote('இது JSON கோப்பு அல்ல.'); return; }
    const lib = getChartLibrary();
    const plan = planLibraryRestore(data, lib.getAllCharts(), lib.getAllCollections(), () => lib.newChartId());
    if (!plan.ok) { setNote('இது Kotravel நூலகக் காப்புக் கோப்பு அல்ல.'); return; }
    if (!confirm(`புதிய ஜாதகங்கள்: ${plan.add.length}. ஏற்கனவே உள்ளவை (மீண்டும் சேர்க்கப்படாது): ${plan.duplicates}. குழுக்கள்: ${plan.groups.length}. மீட்டெடுக்கவா?`)) return;
    try {
      const r = lib.restoreLibrary(plan);
      refresh();
      setNote(`${r.charts} ஜாதகங்கள் சேர்க்கப்பட்டன, ${r.groups} புதிய குழுக்கள்${plan.skipped ? `; ${plan.skipped} பதிவுகள் முழுமையில்லாததால் விடப்பட்டன` : ''}.`);
    } catch (e) {
      setNote(`மீட்டெடுக்க முடியவில்லை: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const deleteGroup = () => {
    if (!group) return;
    if (!confirm(`"${group.name}" குழுவை நீக்கவா? அதிலுள்ள ஜாதகங்கள் நூலகத்தில் அப்படியே இருக்கும்.`)) return;
    getChartLibrary().deleteCollection(group.id);
    setGroupId('');
    refresh();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[80] flex items-center justify-center p-4">
      <div className="bg-surface border border-line rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex justify-between items-center p-4 border-b border-line">
          <h2 className="text-lg font-bold text-ink">
            {mode === 'recent' ? 'Recent Charts' : 'Open Chart'}
          </h2>
          <button onClick={onClose} className="text-ink-soft hover:text-ink text-xl font-bold" aria-label="Close">
            ✕
          </button>
        </div>

        <div className="p-4 overflow-y-auto overflow-x-hidden">
          {mode === 'all' && (
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, place, date or time"
              aria-label="Search for charts"
              className="w-full mb-3 px-3 py-2 border border-line rounded bg-surface text-ink"
            />
          )}
          {mode === 'all' && (
            <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
              <button type="button" onClick={reloadLibrary} className="px-2 py-1 rounded border border-line text-ink hover:border-saffron">⟳ புதுப்பி</button>
              <button type="button" onClick={backupLibrary} disabled={allCharts.length === 0} className="px-2 py-1 rounded border border-line text-ink hover:border-saffron disabled:opacity-50">⬇ நூலகத்தைக் கோப்பாகச் சேமி</button>
              <label className="px-2 py-1 rounded border border-line text-ink hover:border-saffron cursor-pointer">
                ⬆ கோப்பிலிருந்து மீட்டெடு
                <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { restoreLibrary(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
            </div>
          )}
          {note && <p className="text-xs text-ink mb-3" role="status">{note}</p>}
          {mode === 'all' && groups.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-3 text-sm">
              <label htmlFor="open-group" className="text-ink-soft">குழு</label>
              <select
                id="open-group"
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
                className="px-2 py-1.5 border border-line rounded bg-surface text-ink"
              >
                <option value="">எல்லா ஜாதகங்களும் ({allCharts.length})</option>
                {groups.map((g) => <option key={g.id} value={g.id}>📁 {g.name} ({counts[g.id] ?? 0})</option>)}
              </select>
              {group && (
                <button type="button" onClick={deleteGroup} className="text-xs text-rose hover:underline">குழுவை நீக்கு</button>
              )}
            </div>
          )}
          {group && charts.length === 0 ? (
            <p className="text-ink-soft text-center py-10">
              இந்தக் குழுவில் ஜாதகம் இல்லை. ஒரு ஜாதகத்தைத் திறந்து File → Save To மூலம் இதில் சேமிக்கலாம்.
            </p>
          ) : charts.length === 0 ? (
            <p className="text-ink-soft text-center py-10">
              No saved charts yet. Calculate a chart, then use File → Save.
            </p>
          ) : filterSavedCharts(charts, query).length === 0 ? (
            <p className="text-ink-soft text-center py-10">No saved chart matches &quot;{query.trim()}&quot;.</p>
          ) : (
            <ul className="divide-y divide-line">
              {filterSavedCharts(charts, mode === 'all' ? query : '').map((c: SavedChart) => (
                <li key={c.id} className="flex items-center gap-3 py-3">
                  <button
                    onClick={() => openChart(c.id)}
                    className="flex-1 min-w-0 text-left hover:bg-saffron/5 rounded px-2 py-1 -mx-2 transition-colors"
                  >
                    <div className="font-semibold text-ink">{c.name || 'Untitled chart'}</div>
                    <div className="text-sm text-ink-soft">
                      {c.birthData.dateOfBirth} {c.birthData.timeOfBirth}
                      {c.birthData.place ? ` · ${c.birthData.place}` : ''}
                    </div>
                    <div className="text-xs text-ink-soft/70">
                      Saved {new Date(c.updatedAt).toLocaleString()}
                    </div>
                  </button>
                  <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                    {group && (
                      <button
                        onClick={() => takeOutOfGroup(c.id)}
                        className="text-xs text-ink-soft hover:underline"
                      >
                        குழுவிலிருந்து எடு
                      </button>
                    )}
                    <button
                      onClick={() => removeChart(c.id)}
                      className="text-xs text-rose hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
