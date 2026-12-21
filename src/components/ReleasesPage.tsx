import { useState, useEffect, useCallback, useMemo } from 'react';
import { useStore, safeArr } from '../store';
import type { ReleaseOption } from '../types';
import { Plus, ChevronLeft, Printer, Rocket, AlertTriangle, Pencil } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  Planning: 'bg-gray-100 text-gray-700',
  Active: 'bg-blue-100 text-blue-700',
  Released: 'bg-emerald-100 text-emerald-700',
  Closed: 'bg-gray-200 text-gray-500',
};

function StatusPill({ status }: { status: string }) {
  return <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${STATUS_COLORS[status] || 'bg-gray-100 text-gray-700'}`}>{status}</span>;
}

const dateCls = "w-full px-2 py-1.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500";

/* ========== CREATE / EDIT RELEASE MODAL (wired into App.tsx's GlobalModals) ========== */
export function ReleaseModal({ release, onSaved }: { release?: ReleaseOption; onSaved?: () => void | Promise<void> }) {
  const { callApi, showToast, closeModal } = useStore();
  const [name, setName] = useState(release?.name || '');
  const [description, setDescription] = useState(release?.description || '');
  const [releaseType, setReleaseType] = useState<'Main' | 'Patch'>(release?.releaseType || 'Main');
  const [devFreeze, setDevFreeze] = useState(release?.plannedDevFreezeDate?.split('T')[0] || '');
  const [mergeReview, setMergeReview] = useState(release?.plannedMergeReviewStartDate?.split('T')[0] || '');
  const [testRelease, setTestRelease] = useState(release?.plannedTestReleaseDate?.split('T')[0] || '');
  const [finalRelease, setFinalRelease] = useState(release?.plannedFinalReleaseDate?.split('T')[0] || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const orderOk = useMemo(() => {
    const dates = [devFreeze, mergeReview, testRelease, finalRelease].filter(Boolean);
    for (let i = 1; i < dates.length; i++) if (dates[i] < dates[i - 1]) return false;
    return true;
  }, [devFreeze, mergeReview, testRelease, finalRelease]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!devFreeze) { showToast('Development Freeze Date is required', 'error'); return; }
    if (!orderOk) { showToast('Dates must be in order: Dev Freeze ≤ Merge/Review ≤ Test Release ≤ Final Release', 'error'); return; }
    setIsSubmitting(true);
    const payload = {
      name, description, releaseType,
      plannedDevFreezeDate: devFreeze || null,
      plannedMergeReviewStartDate: mergeReview || null,
      plannedTestReleaseDate: testRelease || null,
      plannedFinalReleaseDate: finalRelease || null,
    };
    const r = release
      ? await callApi('updateRelease', { id: release.id, ...payload })
      : await callApi('createRelease', payload);
    if (r.success) {
      showToast(release ? 'Release updated!' : 'Release created!');
      await onSaved?.();
      closeModal();
    } else {
      showToast(r.error || 'Failed to save release', 'error');
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 text-sm">
      <div>
        <label className="block font-medium text-gray-700 mb-1">Version No</label>
        <input type="text" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. v2.4.0"
          className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" required />
      </div>
      <div>
        <label className="block font-medium text-gray-700 mb-1">Release Type</label>
        <select value={releaseType} onChange={e => setReleaseType(e.target.value as 'Main' | 'Patch')}
          className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500 bg-white">
          <option value="Main">Main Release</option>
          <option value="Patch">Patch Release</option>
        </select>
      </div>
      <div>
        <label className="block font-medium text-gray-700 mb-1">Description</label>
        <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2}
          className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="block font-medium text-gray-700 mb-1">Development Freeze <span className="text-red-500">*</span></label>
          <input type="date" value={devFreeze} onChange={e => setDevFreeze(e.target.value)} className={dateCls} required /></div>
        <div><label className="block font-medium text-gray-700 mb-1">Code Merge & Review Start</label>
          <input type="date" value={mergeReview} onChange={e => setMergeReview(e.target.value)} className={dateCls} /></div>
        <div><label className="block font-medium text-gray-700 mb-1">Test Release Date</label>
          <input type="date" value={testRelease} onChange={e => setTestRelease(e.target.value)} className={dateCls} /></div>
        <div><label className="block font-medium text-gray-700 mb-1">Final Release Date</label>
          <input type="date" value={finalRelease} onChange={e => setFinalRelease(e.target.value)} className={dateCls} /></div>
      </div>
      {!devFreeze && <p className="text-xs text-red-500">Development Freeze Date is required - no ticket can be tagged or scheduled past it.</p>}
      {devFreeze && !orderOk && <p className="text-xs text-red-500">Dates must be in order: Dev Freeze ≤ Merge/Review ≤ Test Release ≤ Final Release.</p>}
      <div className="pt-2 mt-2 border-t border-gray-100">
        <button type="submit" disabled={isSubmitting}
          className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 font-medium transition-colors duration-200 disabled:opacity-50 flex items-center justify-center">
          {isSubmitting ? <span className="loader !w-4 !h-4 !border-2" /> : release ? 'Update Release' : 'Create Release'}
        </button>
      </div>
    </form>
  );
}

/* ========== SET EFFORT DAYS PANEL (Admin / Team Lead) ========== */
function EffortPanel({ releaseId, effort, onSaved }: { releaseId: number; effort: { Developer: string; AvailableDays: number }[]; onSaved: () => void }) {
  const { masterData, callApi, showToast } = useStore();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const next: Record<string, string> = {};
    safeArr(masterData?.developers).forEach(dev => {
      const row = effort.find(e => e.Developer === dev);
      next[dev] = String(row?.AvailableDays ?? 0);
    });
    setDrafts(next);
  }, [effort, masterData?.developers]);

  const save = async () => {
    setSaving(true);
    const entries = safeArr(masterData?.developers).map(dev => ({ developer: dev, availableDays: Number(drafts[dev]) || 0 }));
    const r = await callApi('updateReleaseEffort', { id: releaseId, entries });
    if (r.success) { showToast('Effort days saved.'); onSaved(); } else showToast(r.error || 'Failed to save effort days', 'error');
    setSaving(false);
  };

  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <h3 className="font-semibold text-sm mb-3">Available Effort Days (per developer, for this release)</h3>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
        {safeArr(masterData?.developers).map(dev => (
          <div key={dev}>
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1 truncate">{dev}</label>
            <input type="number" min={0} step={0.5} value={drafts[dev] ?? ''} onChange={e => setDrafts(prev => ({ ...prev, [dev]: e.target.value }))}
              className="w-full px-2 py-1.5 border rounded-lg text-sm bg-gray-50 outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
        ))}
      </div>
      <button onClick={save} disabled={saving} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition shadow-sm disabled:opacity-50">
        {saving ? 'Saving...' : 'Save Effort Days'}
      </button>
    </div>
  );
}

/* ========== RELEASE DETAIL (ticket list, tester assignment, finalize, release note) ========== */
function ReleaseDetail({ release, onBack, onChanged }: { release: ReleaseOption; onBack: () => void; onChanged: () => void }) {
  const { currentUser, masterData, callApi, showToast, openModal } = useStore();
  const [tickets, setTickets] = useState<any[]>([]);
  const [effort, setEffort] = useState<{ Developer: string; AvailableDays: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [actualDate, setActualDate] = useState(new Date().toISOString().split('T')[0]);
  const [finalizeWarning, setFinalizeWarning] = useState<number | null>(null);
  const isAdmin = currentUser?.UserType === 'Admin';
  const isDM = currentUser?.UserType === 'Delivery Manager';
  const isTeamLead = currentUser?.UserType === 'Team Lead';

  const load = useCallback(async () => {
    setLoading(true);
    const r = await callApi('getRelease', { id: release.id });
    if (r.success) { setTickets(r.tickets); setEffort(r.effort || []); }
    setLoading(false);
  }, [callApi, release.id]);

  useEffect(() => { load(); }, [load]);

  const doStatusChange = async (status: string, extra: Record<string, unknown> = {}) => {
    const r = await callApi('updateReleaseStatus', { id: release.id, status, ...extra });
    if (r.success) {
      setFinalizeWarning(null);
      showToast(`Release moved to ${status}` + (r.excludedCount ? ` (${r.excludedCount} ticket(s) excluded)` : ''));
      onChanged();
    } else if (typeof r.openCount === 'number') {
      setFinalizeWarning(r.openCount);
    } else {
      showToast(r.error || 'Failed to update release status', 'error');
    }
  };

  const assignTester = async (ticketNo: string, tester: string) => {
    if (!tester) return;
    const r = await callApi('assignTester', { ticketNo, tester });
    if (r.success) { showToast('Tester assigned'); await load(); }
    else showToast(r.error || 'Failed to assign tester', 'error');
  };

  const printReleaseNote = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) { alert('Please allow popups to print the release note'); return; }
    const html = `
      <!DOCTYPE html><html><head><title>Release Note - ${release.name}</title>
      <style>
        body { font-family: system-ui, -apple-system, sans-serif; padding: 20px; color: #333; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #ddd; padding: 10px; text-align: left; font-size: 12px; }
        th { background-color: #f4f4f5; }
        h2 { color: #1d4ed8; margin-bottom: 5px; }
        .meta { color: #666; font-size: 12px; margin-bottom: 20px; }
      </style></head><body>
        <h2>Release Note - ${release.name}</h2>
        <div class="meta">Released: ${release.actualReleaseDate || 'Not yet released'}</div>
        <table><thead><tr><th>Ticket No</th><th>Type</th><th>Description</th><th>Status</th></tr></thead>
        <tbody>${tickets.map(t => `<tr><td>${t.TicketNo}</td><td>${t.TicketType || ''}</td><td>${t.Description}</td><td>${t.Status}</td></tr>`).join('')}</tbody>
        </table>
        <script>window.onload = () => window.print();</script>
      </body></html>`;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  return (
    <div className="space-y-4">
      <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition">
        <ChevronLeft size={16} /> Back to Releases
      </button>

      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex flex-wrap justify-between items-start gap-3 mb-4">
          <div>
            <h2 className="text-xl font-bold">{release.name}</h2>
            <div className="mt-1 flex gap-2"><StatusPill status={release.status} /><span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-100 text-violet-700">{release.releaseType}</span></div>
          </div>
          <div className="flex gap-2 flex-wrap">
            {['Planning', 'Active'].includes(release.status) && (isAdmin || isDM) && (
              <button onClick={() => openModal('release', { release, onSaved: onChanged })}
                className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 flex items-center gap-1.5">
                <Pencil size={14} /> Edit Release
              </button>
            )}
            {release.status === 'Planning' && (isAdmin || isDM) && (
              <button onClick={() => doStatusChange('Active')} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Start Development</button>
            )}
            {release.status === 'Active' && (isAdmin || isDM) && (
              <div className="flex items-center gap-2">
                <input type="date" value={actualDate} onChange={e => setActualDate(e.target.value)} className={dateCls} />
                <button onClick={() => doStatusChange('Released', { actualReleaseDate: actualDate })}
                  className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 flex items-center gap-1.5 whitespace-nowrap">
                  <Rocket size={14} /> Finalize Release
                </button>
              </div>
            )}
            {release.status === 'Released' && (
              <button onClick={printReleaseNote} className="bg-gray-800 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-900 flex items-center gap-1.5">
                <Printer size={14} /> Release Note
              </button>
            )}
            {release.status === 'Released' && (isAdmin || isDM) && (
              <button onClick={() => doStatusChange('Closed')} className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-300">Close Release</button>
            )}
          </div>
        </div>

        {finalizeWarning !== null && (
          <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm text-amber-800 flex items-center gap-1.5"><AlertTriangle size={16} /> {finalizeWarning} ticket(s) haven't reached Testing Completed yet.</span>
            <div className="flex gap-2">
              <button onClick={() => setFinalizeWarning(null)} className="px-3 py-1.5 text-xs font-medium border border-amber-300 rounded-lg hover:bg-amber-100">Cancel</button>
              <button onClick={() => doStatusChange('Released', { actualReleaseDate: actualDate, force: true })}
                className="px-3 py-1.5 text-xs font-medium bg-amber-600 text-white rounded-lg hover:bg-amber-700">Force Finalize (exclude them)</button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs mb-6">
          {[
            ['Dev Freeze', release.plannedDevFreezeDate],
            ['Merge/Review', release.plannedMergeReviewStartDate], ['Test Release', release.plannedTestReleaseDate],
            ['Final Release', release.plannedFinalReleaseDate],
          ].map(([label, value]) => (
            <div key={label} className="bg-gray-50 p-3 rounded-lg">
              <p className="font-bold text-gray-400 uppercase">{label}</p>
              <p className="font-medium mt-0.5">{value ? String(value).split('T')[0] : '—'}</p>
            </div>
          ))}
        </div>

        <h3 className="font-semibold text-sm mb-3">Tickets in this Release</h3>
        {loading ? <p className="text-sm text-gray-400">Loading...</p> : tickets.length === 0 ? (
          <p className="text-sm text-gray-400 italic">No tickets tagged to this release yet.</p>
        ) : (
          <div className="overflow-x-auto -mx-4 md:mx-0">
            <table className="w-full min-w-[700px]">
              <thead><tr className="border-b border-gray-100">
                {['Ticket No', 'Description', 'Status', 'Developer', 'Tester', 'Test Result'].map(h =>
                  <th key={h} className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-gray-50">
                {tickets.map(t => (
                  <tr key={t.TicketNo} className="hover:bg-gray-50/50">
                    <td className="px-3 py-2 text-sm font-medium">{t.TicketNo}</td>
                    <td className="px-3 py-2 text-sm truncate max-w-[220px]">{t.Description}</td>
                    <td className="px-3 py-2 text-xs">{t.Status}</td>
                    <td className="px-3 py-2 text-xs">{t.Developer || '—'}</td>
                    <td className="px-3 py-2 text-xs">
                      {t.Status === 'Development Completed' && (isAdmin || isDM) ? (
                        <select value={t.Tester || ''} onChange={e => assignTester(t.TicketNo, e.target.value)}
                          className="border rounded px-1.5 py-1 text-xs bg-white outline-none">
                          <option value="">Assign tester...</option>
                          {safeArr(masterData?.supportStaff).map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      ) : (t.Tester || '—')}
                    </td>
                    <td className="px-3 py-2 text-xs">
                      {t.OverallTestResult ? <div>{t.OverallTestResult}</div> : '—'}
                      {t.TestingNotes && <div className="text-gray-400 truncate max-w-[140px]" title={t.TestingNotes}>{t.TestingNotes}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {(isAdmin || isTeamLead) && release.status !== 'Closed' && (
        <EffortPanel releaseId={release.id} effort={effort} onSaved={load} />
      )}
    </div>
  );
}

/* ========== RELEASES LIST (Admin + Delivery Manager) ========== */
export function ReleasesPage() {
  const { allReleases, loadReleases, openModal } = useStore();
  const [selected, setSelected] = useState<ReleaseOption | null>(null);

  useEffect(() => { loadReleases(); }, [loadReleases]);

  const current = useMemo(() => selected ? allReleases.find(r => r.id === selected.id) || selected : null, [allReleases, selected]);

  if (current) {
    return <ReleaseDetail release={current} onBack={() => setSelected(null)} onChanged={loadReleases} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => openModal('release', { onSaved: loadReleases })}
          className="flex items-center gap-1.5 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors duration-200">
          <Plus size={16} /> New Release
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {allReleases.map(r => (
          <button key={r.id} onClick={() => setSelected(r)}
            className="text-left bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition">
            <div className="flex justify-between items-start mb-3">
              <h3 className="font-bold text-lg">{r.name}</h3>
              <div className="flex gap-1.5"><StatusPill status={r.status} /></div>
            </div>
            <p className="text-sm text-gray-400 mb-3">{r.releaseType} · {r.plannedFinalReleaseDate ? `Target: ${String(r.plannedFinalReleaseDate).split('T')[0]}` : 'No final release date set'}</p>
            <div className="bg-gray-50 rounded-lg p-3 text-sm">
              <span className="font-semibold">{(r.totalTickets || 0) - (r.openTickets || 0)}</span> / {r.totalTickets || 0} tickets done
            </div>
          </button>
        ))}
        {allReleases.length === 0 && <p className="text-sm text-gray-400 col-span-full text-center py-10">No releases yet - create one to get started.</p>}
      </div>
    </div>
  );
}
