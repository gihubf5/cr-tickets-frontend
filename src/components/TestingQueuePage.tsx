import { useState } from 'react';
import { useStore } from '../store';

function TestingRow({ ticket, onSaved }: { ticket: any; onSaved: () => void }) {
  const { callApi, showToast } = useStore();
  const [notes, setNotes] = useState(ticket.TestingNotes || '');
  const [saving, setSaving] = useState<'Passed' | 'Failed' | null>(null);

  const submit = async (testingStatus: 'Passed' | 'Failed') => {
    setSaving(testingStatus);
    const r = await callApi('updateTesting', { ticketNo: ticket.TicketNo, testingStatus, testingNotes: notes });
    if (r.success) { showToast(`Marked ${testingStatus}`); onSaved(); }
    else showToast(r.error || 'Failed to save testing result', 'error');
    setSaving(null);
  };

  return (
    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
      <div className="flex justify-between items-start gap-3 mb-2">
        <div>
          <span className="font-bold text-sm text-blue-900">{ticket.TicketNo}</span>
          <span className="ml-2 text-xs text-gray-400">{ticket.VersionReleaseNo || 'No release'}</span>
        </div>
        <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-semibold">{ticket.TestingStatus}</span>
      </div>
      <p className="text-sm text-gray-600 mb-3">{ticket.Description}</p>
      <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Testing notes..."
        rows={2} className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500 mb-2" />
      <div className="flex gap-2">
        <button onClick={() => submit('Passed')} disabled={saving !== null}
          className="flex-1 bg-emerald-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 disabled:opacity-50">
          {saving === 'Passed' ? 'Saving...' : 'Mark Passed'}
        </button>
        <button onClick={() => submit('Failed')} disabled={saving !== null}
          className="flex-1 bg-red-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50">
          {saving === 'Failed' ? 'Saving...' : 'Mark Failed'}
        </button>
      </div>
    </div>
  );
}

/* ========== TESTING QUEUE (Support Staff's Testing Management; also used by Manager/Admin) ========== */
export function TestingQueuePage() {
  const { currentUser, allTickets, refreshData } = useStore();
  const isTesterOnly = currentUser?.UserType === 'Support Staff';

  const queue = isTesterOnly
    ? allTickets.filter(t => t.Tester === currentUser?.User)
    : allTickets.filter(t => !!t.Tester);

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-500">
        {isTesterOnly ? 'Tickets assigned to you for testing.' : 'All tickets currently assigned for testing.'}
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
