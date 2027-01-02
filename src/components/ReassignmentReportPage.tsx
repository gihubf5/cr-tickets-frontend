import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { useStore } from '../store';
import { StatusBadge } from './Dashboard';

interface Reassignment {
  id: number;
  ChangeType: 'Developer' | 'Release' | 'Tester';
  FromValue: string | null;
  ToValue: string | null;
  Remark: string;
  ChangedAt: string;
  ChangedBy: string | null;
  ChangedByRole: string | null;
  TicketNo: string;
  Client: string | null;
  CurrentStatus: string;
  CurrentRelease: string | null;
}

const TYPE_STYLES: Record<string, string> = {
  Developer: 'bg-blue-50 text-blue-700',
  Release: 'bg-amber-50 text-amber-700',
  Tester: 'bg-violet-50 text-violet-700',
};

const inputCls = 'px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500';

// Every developer / release / tester change made from "Manage Ticket", with the
// remark given for it. Admin, Team Lead and Delivery Manager.
export function ReassignmentReportPage() {
  const { callApi, viewTicket } = useStore();
  const [type, setType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [q, setQ] = useState('');
  const [rows, setRows] = useState<Reassignment[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    const r = await callApi('getReassignments', { type, from, to, q });
    setLoading(false);
    if (r.success) setRows(r.reassignments || []);
  };

  // Reload whenever a dropdown/date filter changes; text search runs on Enter/button.
  useEffect(() => { load(); }, [type, from, to]);

  const counts = { Developer: 0, Release: 0, Tester: 0 } as Record<string, number>;
  rows.forEach(r => { counts[r.ChangeType] = (counts[r.ChangeType] || 0) + 1; });

  return (
    <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
      <h2 className="text-lg font-bold mb-1">Reassignment Report</h2>
      <p className="text-sm text-gray-500 mb-4">
        Every change of developer, release or tester, with who made it and the remark given.
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        <select value={type} onChange={e => setType(e.target.value)} className={inputCls}>
          <option value="">All changes</option>
          <option value="Developer">Developer changes</option>
          <option value="Release">Release moves</option>
          <option value="Tester">Tester changes</option>
        </select>
        <label className="flex items-center gap-1 text-sm text-gray-500">
          From <input type="date" value={from} onChange={e => setFrom(e.target.value)} className={inputCls} />
        </label>
        <label className="flex items-center gap-1 text-sm text-gray-500">
          To <input type="date" value={to} onChange={e => setTo(e.target.value)} className={inputCls} />
        </label>
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
          <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === 'Enter' && load()}
            placeholder="Ticket no, client, person, remark..." className={`${inputCls} pl-9 w-full`} />
        </div>
        <button onClick={load} disabled={loading}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50">
          {loading ? 'Loading...' : 'Search'}
        </button>
      </div>

      <div className="flex flex-wrap gap-3 mb-4 text-sm">
        <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-700 font-medium">Total: {rows.length}</span>
        {(['Developer', 'Release', 'Tester'] as const).map(t => (
          <span key={t} className={`px-3 py-1 rounded-full font-medium ${TYPE_STYLES[t]}`}>{t}: {counts[t]}</span>
        ))}
      </div>

      <div className="overflow-x-auto -mx-4 md:mx-0">
        <table className="w-full min-w-[1000px]">
          <thead><tr className="border-b border-gray-100">
            {['Date', 'Ticket No', 'Client', 'Change', 'From', 'To', 'Remark', 'Changed By', 'Current Status'].map(h =>
              <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-gray-50">
            {rows.map(r => (
              <tr key={r.id} className="hover:bg-gray-50/50 align-top">
                <td className="px-4 py-3 text-sm whitespace-nowrap">{new Date(r.ChangedAt).toLocaleString()}</td>
                <td className="px-4 py-3 text-sm">
                  <button onClick={() => viewTicket(r.TicketNo)} className="font-semibold text-blue-600 hover:underline">{r.TicketNo}</button>
                </td>
                <td className="px-4 py-3 text-sm">{r.Client || '—'}</td>
                <td className="px-4 py-3 text-sm">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${TYPE_STYLES[r.ChangeType]}`}>{r.ChangeType}</span>
                </td>
                <td className="px-4 py-3 text-sm">{r.FromValue || '—'}</td>
                <td className="px-4 py-3 text-sm font-medium">{r.ToValue || '—'}</td>
                <td className="px-4 py-3 text-sm max-w-xs whitespace-pre-wrap">{r.Remark}</td>
                <td className="px-4 py-3 text-sm">
                  {r.ChangedBy || '—'}
                  {r.ChangedByRole && <div className="text-xs text-gray-400">{r.ChangedByRole}</div>}
                </td>
                <td className="px-4 py-3 text-sm"><StatusBadge status={r.CurrentStatus} /></td>
              </tr>
            ))}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={9} className="px-4 py-8 text-center text-sm text-gray-400">No reassignments found.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
