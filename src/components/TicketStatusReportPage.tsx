import { useEffect, useMemo } from 'react';
import { useStore } from '../store';
import { StatusBadge } from './Dashboard';

// Statuses that can appear once a ticket has a release (everything except
// Unassigned and Declined, which only ever exist release-less).
const RELEASE_STATUSES = [
  'Version Tagged', 'Not Estimated', 'Estimated', 'Scheduled', 'Under Development',
  'Hold', 'Code Review & Merge', 'Development Completed', 'Under Testing',
  'Development Testing In Progress', 'Testing Completed', 'Released',
] as const;

// For these stages, break the count down by who's holding the ticket.
const PERSON_BREAKDOWN: Record<string, 'Developer' | 'Tester'> = {
  'Not Estimated': 'Developer',
  Scheduled: 'Developer',
  'Under Development': 'Developer',
  'Under Testing': 'Tester',
};

function tally(items: string[]): { name: string; count: number }[] {
  const counts: Record<string, number> = {};
  for (const item of items) counts[item] = (counts[item] || 0) + 1;
  return Object.entries(counts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

export function TicketStatusReportPage() {
  const { allTickets, allReleases, loadReleases } = useStore();

  useEffect(() => { loadReleases(); }, [loadReleases]);

  const unassigned = useMemo(() => {
    const tickets = allTickets.filter(t => t.Status === 'Unassigned');
    return { total: tickets.length, byClient: tally(tickets.map(t => t.Client || 'Unknown')) };
  }, [allTickets]);

  const releaseRows = useMemo(() => allReleases
    .filter(r => allTickets.some(t => t.VersionReleaseNo === r.name))
    .map(r => {
      const tickets = allTickets.filter(t => t.VersionReleaseNo === r.name);
      const byStatus = RELEASE_STATUSES.map(status => {
        const statusTickets = tickets.filter(t => t.Status === status);
        const breakdownBy = PERSON_BREAKDOWN[status];
        const breakdown = breakdownBy
          ? tally(statusTickets.map(t => (breakdownBy === 'Tester' ? t.Tester : t.Developer) || 'Unassigned'))
          : [];
        return { status, count: statusTickets.length, breakdown };
      }).filter(row => row.count > 0);
      return { release: r, total: tickets.length, byStatus };
    }), [allReleases, allTickets]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
        <h3 className="text-base font-semibold mb-1">Ticket Status Report</h3>
        <p className="text-sm text-gray-500 mb-4">Live snapshot of every active ticket, grouped by release and status.</p>

        <div className="border border-gray-100 rounded-lg p-4 mb-4">
          <div className="flex items-center justify-between mb-2">
            <h4 className="font-semibold text-sm">Total Unassigned Tickets</h4>
            <span className="text-2xl font-bold">{unassigned.total}</span>
          </div>
          {unassigned.byClient.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 mt-2">
              {unassigned.byClient.map(c => (
                <div key={c.name} className="flex justify-between text-xs bg-gray-50 rounded px-2.5 py-1.5">
                  <span className="text-gray-600 truncate mr-2">{c.name}</span>
                  <span className="font-semibold">{c.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {releaseRows.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">No tickets tagged to an active release yet.</p>
        ) : (
          <div className="space-y-4">
            {releaseRows.map(({ release, total, byStatus }) => (
              <div key={release.id} className="border border-gray-100 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-sm">Version: {release.name}</h4>
                    <span className="text-[10px] bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full font-semibold">{release.releaseType}</span>
                    <StatusBadge status={release.status} />
                  </div>
                  <span className="text-sm font-semibold text-gray-500">Total Tickets: {total}</span>
                </div>
                <div className="space-y-1.5">
                  {byStatus.map(row => (
                    <div key={row.status} className="text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">{row.status}</span>
                        <span className="font-semibold">{row.count}</span>
                      </div>
                      {row.breakdown.length > 0 && (
                        <div className="ml-4 mt-0.5 space-y-0.5">
                          {row.breakdown.map(b => (
                            <div key={b.name} className="flex justify-between text-xs text-gray-400">
                              <span>{b.name}</span>
                              <span>{b.count}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
