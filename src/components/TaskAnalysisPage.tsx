import { useMemo, useState } from 'react';
import { useStore, safeArr } from '../store';

const PENDING_STATUSES = ['Documentation Pending', 'Approved for Development', 'Under Development'];

export function TaskAnalysisPage() {
  const { currentUser, allTickets, developerLogs, masterData } = useStore();
  const isAdmin = currentUser?.UserType === 'Admin';
  const [devFilter, setDevFilter] = useState('');

  const scopedTickets = useMemo(() => {
    if (!isAdmin) return allTickets.filter(t => t.Developer === currentUser?.User);
    if (devFilter) return allTickets.filter(t => t.Developer === devFilter);
    return allTickets;
  }, [allTickets, isAdmin, devFilter, currentUser]);

  const hasSchedule = (t: { TicketNo: string; Developer: string }) =>
    developerLogs.some(l => l.TicketNo === t.TicketNo && l.Developer === t.Developer && l.TicketNo !== 'LEAVE' && l.ScheduledStart);

  const stats = useMemo(() => {
    const pending = scopedTickets.filter(t => PENDING_STATUSES.includes(t.Status));
    const estimated = pending.filter(t => Number(t.EstimatedHours) > 0);
    const estimatedUnscheduled = estimated.filter(t => !hasSchedule(t));
    const scheduled = pending.filter(t => hasSchedule(t));
    return { pending: pending.length, estimated: estimated.length, estimatedUnscheduled: estimatedUnscheduled.length, scheduled: scheduled.length };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopedTickets, developerLogs]);

  return (
    <div className="space-y-6">
      {isAdmin && (
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3">
          <label className="font-medium text-gray-600 text-sm">Developer:</label>
          <select value={devFilter} onChange={e => setDevFilter(e.target.value)}
            className="border rounded-lg px-3 py-2 text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Developers</option>
            {safeArr(masterData?.developers).map(d => <option key={d}>{d}</option>)}
          </select>
        </div>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Pending Tickets', value: stats.pending, sub: 'Documentation / Approved / In Dev', color: '' },
          { label: 'Estimated Tickets', value: stats.estimated, sub: 'Have estimated hours', color: 'border-blue-400' },
          { label: 'Estimated & Not Scheduled', value: stats.estimatedUnscheduled, sub: 'Needs a date on the calendar', color: 'border-amber-400' },
          { label: 'Scheduled Tickets', value: stats.scheduled, sub: 'On the calendar', color: 'border-emerald-400' },
        ].map((s, i) => (
          <div key={i} className={`bg-white rounded-xl p-4 shadow-sm border border-gray-100 ${s.color ? 'border-l-4 ' + s.color : ''}`}>
            <p className="text-xs font-bold text-gray-400 uppercase">{s.label}</p>
            <p className="text-2xl font-bold mt-1">{s.value}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">{s.sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
