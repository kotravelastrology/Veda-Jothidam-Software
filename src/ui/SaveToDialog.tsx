'use client';

import { useCallback, useEffect, useState } from 'react';
import { getChartLibrary, type ChartCollection } from '../portal/ChartLibraryManager';
import { cleanGroupName, groupNameProblem, groupsOfChart } from '../portal/chartGroups';
import { readCurrentChart, saveCurrentChartTo } from './saveCurrentChart';

const PROBLEM: Record<string, string> = {
  empty: 'குழுவின் பெயரை எழுதுங்கள்.',
  'too-long': 'பெயர் 60 எழுத்துகளுக்குள் இருக்க வேண்டும்.',
  exists: 'இந்தப் பெயரில் ஒரு குழு ஏற்கனவே உள்ளது.',
};

/**
 * PL9 File > Save To: the open chart is saved into a chosen group of the chart library (family, clients, a study set...), or into a new
 * group made here. File > Open then shows one group at a time.
 */
export function SaveToDialog({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [groups, setGroups] = useState<ChartCollection[]>([]);
  const [inGroups, setInGroups] = useState<string[]>([]);
  const [newName, setNewName] = useState('');
  const [message, setMessage] = useState('');
  const [chartName, setChartName] = useState('');

  const refresh = useCallback(() => {
    const lib = getChartLibrary();
    const all = lib.getAllCollections();
    setGroups(all);
    const cur = readCurrentChart();
    setChartName(cur?.birthData?.name?.trim() || 'Untitled chart');
    setInGroups(cur?.libraryId ? groupsOfChart(all, cur.libraryId).map((g: ChartCollection) => g.id) : []);
  }, []);

  useEffect(() => {
    if (isOpen) { refresh(); setMessage(''); setNewName(''); }
  }, [isOpen, refresh]);

  if (!isOpen) return null;

  const saveInto = (group: ChartCollection) => {
    const cur = readCurrentChart();
    if (!cur?.birthData) { setMessage('திறந்த ஜாதகம் இல்லை.'); return; }
    try {
      saveCurrentChartTo(cur, group.id);
      setMessage(`"${chartName}" — "${group.name}" குழுவில் சேமிக்கப்பட்டது.`);
      refresh();
    } catch (e) {
      setMessage(`சேமிக்க முடியவில்லை: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const makeGroup = () => {
    const problem = groupNameProblem(groups, newName);
    if (problem) { setMessage(PROBLEM[problem]); return; }
    const g = getChartLibrary().createCollection({ userId: 'local', name: cleanGroupName(newName), chartIds: [], isPublic: false });
    setNewName('');
    saveInto(g);
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="saveto-title">
      <div className="bg-surface border border-line rounded-lg shadow-xl w-full max-w-md max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex justify-between items-center p-4 border-b border-line">
          <h2 id="saveto-title" className="text-lg font-bold text-ink">குழுவில் சேமி</h2>
          <button onClick={onClose} className="text-ink-soft hover:text-ink text-xl font-bold" aria-label="மூடு">✕</button>
        </div>
        <div className="p-4 overflow-y-auto overflow-x-hidden text-sm">
          <p className="text-ink-soft mb-3">
            திறந்த ஜாதகம்: <b className="text-ink">{chartName}</b>. ஒரு குழுவைத் தேர்ந்தால் அதில் சேமிக்கப்படும். ஒரு ஜாதகம் பல குழுக்களில் இருக்கலாம்.
          </p>
          {groups.length === 0 ? (
            <p className="text-ink-soft mb-3">இன்னும் குழு இல்லை. கீழே ஒரு புதிய குழுவை உருவாக்குங்கள்.</p>
          ) : (
            <ul className="divide-y divide-line mb-3 border border-line rounded">
              {groups.map((g) => {
                const has = inGroups.includes(g.id);
                return (
                  <li key={g.id} className="flex items-center gap-2 px-3 py-2">
                    <span className="flex-1 text-ink">📁 {g.name}</span>
                    {has ? (
                      <span className="text-xs text-ink-soft">✓ இதில் உள்ளது</span>
                    ) : (
                      <button type="button" onClick={() => saveInto(g)} className="text-xs px-2 py-1 rounded bg-saffron text-white hover:opacity-90">
                        இங்கே சேமி
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <form onSubmit={(e) => { e.preventDefault(); makeGroup(); }} className="flex flex-wrap gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="புதிய குழுவின் பெயர்"
              aria-label="புதிய குழுவின் பெயர்"
              maxLength={80}
              className="flex-1 min-w-0 basis-40 px-3 py-1.5 bg-bg border border-line rounded"
            />
            <button type="submit" className="px-3 py-1.5 rounded border border-saffron text-saffron hover:bg-saffron/10">புதிய குழுவில் சேமி</button>
          </form>
          {message && <p className="mt-3 text-ink" role="status">{message}</p>}
        </div>
      </div>
    </div>
  );
}
