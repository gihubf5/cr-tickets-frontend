import { useState, useEffect, useCallback, useMemo } from 'react';
import { useStore, safeArr } from '../store';
import type { ReleaseOption } from '../types';
import { Plus, ChevronLeft, Printer, CheckCircle, XCircle, Rocket } from 'lucide-react';

const STATUS_COLORS: Record<string, string> = {
  Planning: 'bg-gray-100 text-gray-700',
  Active: 'bg-blue-100 text-blue-700',
  'Test Release': 'bg-amber-100 text-amber-700',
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
  const [devStart, setDevStart] = useState(release?.plannedDevStartDate?.split('T')[0] || '');
  const [devFreeze, setDevFreeze] = useState(release?.plannedDevFreezeDate?.split('T')[0] || '');
  const [mergeReview, setMergeReview] = useState(release?.plannedMergeReviewStartDate?.split('T')[0] || '');
  const [testRelease, setTestRelease] = useState(release?.plannedTestReleaseDate?.split('T')[0] || '');
  const [finalRelease, setFinalRelease] = useState(release?.plannedFinalReleaseDate?.split('T')[0] || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const orderOk = useMemo(() => {
    const dates = [devStart, devFreeze, mergeReview, testRelease, finalRelease].filter(Boolean);
    for (let i = 1; i < dates.length; i++) if (dates[i] < dates[i - 1]) return false;
    return true;
  }, [devStart, devFreeze, mergeReview, testRelease, finalRelease]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderOk) { showToast('Dates must be in order: Dev Start ≤ Dev Freeze ≤ Merge/Review ≤ Test Release ≤ Final Release', 'error'); return; }
    setIsSubmitting(true);
    const payload = {
      name, description,
      plannedDevStartDate: devStart || null,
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
        <label className="block font-medium text-gray-700 mb-1">Description</label>
        <textarea value={description} onChange={e => setDescription(e.target.value)} rows={2}
          className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="block font-medium text-gray-700 mb-1">Development Start</label>
          <input type="date" value={devStart} onChange={e => setDevStart(e.target.value)} className={dateCls} /></div>
        <div><label className="block font-medium text-gray-700 mb-1">Development Freeze</label>
          <input type="date" value={devFreeze} onChange={e => setDevFreeze(e.target.value)} className={dateCls} /></div>
        <div><label className="block font-medium text-gray-700 mb-1">Code Merge & Review Start</label>
          <input type="date" value={mergeReview} onChange={e => setMergeReview(e.target.value)} className={dateCls} /></div>
        <div><label className="block font-medium text-gray-700 mb-1">Test Release Date</label>
          <input type="date" value={testRelease} onChange={e => setTestRelease(e.target.value)} className={dateCls} /></div>
        <div className="col-span-2"><label className="block font-medium text-gray-700 mb-1">Final Release Date</label>
          <input type="date" value={finalRelease} onChange={e => setFinalRelease(e.target.value)} className={dateCls} /></div>
      </div>
      {!orderOk && <p className="text-xs text-red-500">{'Dates must be in order: Dev Start ≤ Dev Freeze ≤ Merge/Review ≤ Test Release ≤ Final Release.'}</p>}
      <div className="pt-2 mt-2 border-t border-gray-100">
        <button type="submit" disabled={isSubmitting}
          className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 font-medium transition-colors duration-200 disabled:opacity-50 flex items-center justify-center">
          {isSubmitting ? <span className="loader !w-4 !h-4 !border-2" /> : release ? 'Update Release' : 'Create Release'}
        </button>
      </div>
    </form>
  );
}

/* ========== RELEASE DETAIL (ticket list, QA actions, finalize, release note) ========== */
function ReleaseDetail({ release, onBack, onChanged }: { release: ReleaseOption; onBack: () => void; onChanged: () => void }) {
  const { currentUser, masterData, callApi, showToast } = useStore();
  const [tickets, setTickets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actualDate, setActualDate] = useState(new Date().toISOString().split('T')[0]);
  const isAdmin = currentUser?.UserType === 'Admin';
  const isDM = currentUser?.UserType === 'Delivery Manager';

  const load = useCallback(async () => {
    setLoading(true);
    const r = await callApi('getRelease', { id: release.id });
    if (r.success) setTickets(r.tickets);
    setLoading(false);
  }, [callApi, release.id]);

  useEffect(() => { load(); }, [load]);

  const doStatusChange = async (status: string, extra: Record<string, unknown> = {}) => {
    const r = await callApi('updateReleaseStatus', { id: release.id, status, ...extra });
    if (r.success) { showToast(`Release moved to ${status}`); onChanged(); }
    else showToast(r.error || 'Failed to update release status', 'error');
  };

  const assignTester = async (ticketNo: string, tester: string) => {
    const r = await callApi('updateTicket', { ticketNo, tester: tester || null });
    if (r.success) { showToast('Tester assigned'); await load(); }
    else showToast(r.error || 'Failed to assign tester', 'error');
  };

  const approve = async (ticketNo: string) => {
    const r = await callApi('approveTicketRelease', { ticketNo });
    if (r.success) { showToast('Ticket approved for release!'); await load(); }
    else showToast(r.error || 'Failed to approve ticket', 'error');
  };

  const sendBack = async (t: any) => {
    const r = await callApi('sendTicketBack', { ticketNo: t.TicketNo });
    if (r.success) {
      showToast('Sent back to developer');
      await callApi('sendEmailNotification', { type: 'ticketSentBack', ticketNo: t.TicketNo, developer: t.Developer, testingNotes: t.TestingNotes });
      await load();
    } else showToast(r.error || 'Failed to send ticket back', 'error');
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
            <div className="mt-1"><StatusPill status={release.status} /></div>
          </div>
          <div className="flex gap-2 flex-wrap">
            {release.status === 'Planning' && (isAdmin || isDM) && (
              <button onClick={() => doStatusChange('Active')} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">Start Development</button>
            )}
            {release.status === 'Active' && (isAdmin || isDM) && (
              <div className="flex items-center gap-2">
                <input type="date" value={actualDate} onChange={e => setActualDate(e.target.value)} className={dateCls} />
                <button onClick={() => doStatusChange('Test Release', { actualTestReleaseDate: actualDate })}
                  className="bg-amber-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-600 whitespace-nowrap">Publish Test Release</button>
              </div>
            )}
            {release.status === 'Test Release' && (isAdmin || isDM) && (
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

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs mb-6">
          {[
            ['Dev Start', release.plannedDevStartDate], ['Dev Freeze', release.plannedDevFreezeDate],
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
                {['Ticket No', 'Description', 'Status', 'Developer', 'Tester', 'Testing', ''].map(h =>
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
                      {release.status === 'Active' || release.status === 'Test Release' ? (
                        <select value={t.Tester || ''} onChange={e => assignTester(t.TicketNo, e.target.value)}
                          className="border rounded px-1.5 py-1 text-xs bg-white outline-none">
                          <option value="">Unassigned</option>
                          {safeArr(masterData?.supportStaff).map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      ) : (t.Tester || '—')}
                    </td>
                    <td className="px-3 py-2 text-xs">
                      <div>{t.TestingStatus}</div>
                      {t.TestingNotes && <div className="text-gray-400 truncate max-w-[140px]" title={t.TestingNotes}>{t.TestingNotes}</div>}
                    </td>
                    <td className="px-3 py-2 text-xs">
                      {release.status === 'Test Release' && (isAdmin || isDM) && (
                        <div className="flex gap-1">
                          <button onClick={() => approve(t.TicketNo)} disabled={t.Status === 'Released'}
                            title="Approve & Release" className="text-emerald-600 hover:text-emerald-800 disabled:opacity-30 p-1">
                            <CheckCircle size={16} />
                          </button>
                          <button onClick={() => sendBack(t)} disabled={t.Status === 'Released' || t.Status === 'Rejected'}
                            title="Send Back to Developer" className="text-red-600 hover:text-red-800 disabled:opacity-30 p-1">
                            <XCircle size={16} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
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
              <StatusPill status={r.status} />
            </div>
            <p className="text-sm text-gray-400 mb-3">{r.plannedFinalReleaseDate ? `Target: ${String(r.plannedFinalReleaseDate).split('T')[0]}` : 'No final release date set'}</p>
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
