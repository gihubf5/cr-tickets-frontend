import { useState } from 'react';
import { useStore } from '../store';
import { Plus, Trash2 } from 'lucide-react';

type Row = { description: string; result: 'Pass' | 'Fail' };

function TestingRow({ ticket, onSaved }: { ticket: any; onSaved: () => void }) {
  const { callApi, showToast } = useStore();
  const [rows, setRows] = useState<Row[]>([{ description: '', result: 'Pass' }]);
  const [overallResult, setOverallResult] = useState<'Success' | 'Need Improvement' | 'Failed'>('Success');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const addRow = () => setRows(prev => [...prev, { description: '', result: 'Pass' }]);
  const removeRow = (i: number) => setRows(prev => prev.filter((_, idx) => idx !== i));
  const updateRow = (i: number, patch: Partial<Row>) => setRows(prev => prev.map((r, idx) => idx === i ? { ...r, ...patch } : r));

  const submit = async () => {
    const testCases = rows.filter(r => r.description.trim());
    if (testCases.length === 0) { showToast('Add at least one test case', 'error'); return; }
    setSaving(true);
    const r = await callApi('submitTestResult', { ticketNo: ticket.TicketNo, testCases, overallResult, remarks });
    if (r.success) { showToast(`Test result recorded: ${overallResult}`); onSaved(); }
    else showToast(r.error || 'Failed to save testing result', 'error');
    setSaving(false);
  };

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 flex flex-col">
      <div className="flex justify-between items-start gap-3 mb-2">
        <div>
          <span className="font-bold text-sm text-blue-900">{ticket.TicketNo}</span>
          <span className="ml-2 text-xs text-gray-400">{ticket.VersionReleaseNo || 'No release'}</span>
        </div>
        <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-semibold">Round {ticket.TestingRound || 1}</span>
      </div>
      <p className="text-sm text-gray-600 mb-3">{ticket.Description}</p>

      <div className="space-y-2 mb-3">
        <label className="block text-xs font-bold text-gray-500 uppercase">Test Cases</label>
        {rows.map((row, i) => (
          <div key={i} className="flex gap-2 items-start">
            <input value={row.description} onChange={e => updateRow(i, { description: e.target.value })}
              placeholder="Test case description..." className="flex-1 px-2 py-1.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" />
            <select value={row.result} onChange={e => updateRow(i, { result: e.target.value as Row['result'] })}
              className="px-2 py-1.5 border rounded-lg text-sm outline-none bg-gray-50">
              <option value="Pass">Pass</option>
              <option value="Fail">Fail</option>
            </select>
            {rows.length > 1 && (
              <button onClick={() => removeRow(i)} className="text-red-500 hover:text-red-700 p-1.5" title="Remove"><Trash2 size={14} /></button>
            )}
          </div>
        ))}
        <button onClick={addRow} className="text-xs text-blue-600 hover:underline flex items-center gap-1"><Plus size={12} /> Add test case</button>
      </div>

      <div className="mb-3">
        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Overall Result</label>
        <select value={overallResult} onChange={e => setOverallResult(e.target.value as typeof overallResult)}
          className="w-full px-3 py-2 border rounded-lg text-sm outline-none bg-gray-50 focus:ring-2 focus:ring-blue-500">
          <option value="Success">Success</option>
          <option value="Need Improvement">Need Improvement</option>
          <option value="Failed">Failed</option>
        </select>
      </div>

      <textarea value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Remarks..."
        rows={2} className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 mb-3" />

      <button onClick={submit} disabled={saving}
        className="w-full bg-blue-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
        {saving ? 'Saving...' : 'Submit Test Result'}
      </button>
    </div>
  );
}

/* ========== TESTING QUEUE (Support Staff's Testing Management; also used by Manager/Admin) ========== */
export function TestingQueuePage() {
  const { currentUser, allTickets, refreshData } = useStore();
  const isTesterOnly = currentUser?.UserType === 'Support Staff';

  const base = allTickets.filter(t => t.Status === 'Under Testing');
  const queue = isTesterOnly ? base.filter(t => t.Tester === currentUser?.User) : base;

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">
        {isTesterOnly ? 'Tickets assigned to you for testing.' : 'All tickets currently under testing.'}
      </p>
      {queue.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-10">No tickets to test right now.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {queue.map(t => <TestingRow key={t.TicketNo} ticket={t} onSaved={refreshData} />)}
        </div>
      )}
    </div>
  );
}
