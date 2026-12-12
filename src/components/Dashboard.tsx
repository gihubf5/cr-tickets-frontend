import React, { useMemo } from 'react';
import { useStore, safeArr } from '../store';
import { getStatusColor } from '../utils';
import {
  Ticket as TicketIcon, AlertCircle, Code, CheckCircle, Clock,
  Building2, GitBranch, Eye, Calendar, PlusCircle,
} from 'lucide-react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  ArcElement, Tooltip, Legend,
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const CHART_COLORS = ['#eab308', '#f97316', '#3b82f6', '#8b5cf6', '#06b6d4', '#ec4899', '#14b8a6', '#22c55e', '#ef4444', '#6b7280', '#0ea5e9', '#84cc16'];
const PENDING_STATUSES = ['Documentation Pending', 'Approved for Development', 'Under Development'];

function PendingTicketsCard({ rows }: { rows: { dev: string; pending: number; noEstimate: number }[] }) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <h3 className="text-base font-semibold mb-4">Pending Tickets</h3>
      {rows.length === 0 ? <p className="text-gray-400 text-sm text-center py-4">No pending tickets</p> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {rows.map(({ dev, pending, noEstimate }) => (
            <div key={dev} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 shrink-0 bg-gradient-to-br from-amber-500 to-orange-600 rounded-full flex items-center justify-center text-white text-sm font-bold">{dev.charAt(0)}</div>
                <p className="font-medium text-sm truncate">{dev}</p>
              </div>
              <span className="bg-amber-100 text-amber-800 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0">
                {pending} Pending Task{pending !== 1 ? 's' : ''} / {noEstimate} No Estimated
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${getStatusColor(status)}`}>{status}</span>;
}

/* ========== ADMIN DASHBOARD ========== */
function AdminDashboard() {
  const { allTickets, masterData, developerLogs, viewTicket } = useStore();

  const stats = useMemo(() => ({
    total: allTickets.length,
    newReq: allTickets.filter(t => t.Status === 'New Request').length,
    inDev: allTickets.filter(t => t.Status === 'Under Development').length,
    released: allTickets.filter(t => t.Status === 'Released').length,
  }), [allTickets]);

  const statusChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    allTickets.forEach(t => { counts[t.Status] = (counts[t.Status] || 0) + 1; });
    return {
      labels: Object.keys(counts),
      datasets: [{ data: Object.values(counts), backgroundColor: CHART_COLORS.slice(0, Object.keys(counts).length), borderWidth: 0 }],
    };
  }, [allTickets]);

  const clientChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    allTickets.forEach(t => { counts[t.Client] = (counts[t.Client] || 0) + 1; });
    return {
      labels: Object.keys(counts),
      datasets: [{ label: 'Tickets', data: Object.values(counts), backgroundColor: '#3b82f6', borderRadius: 6 }],
    };
  }, [allTickets]);

  const pendingByDeveloper = useMemo(() => {
    return safeArr(masterData?.developers).map(dev => {
      const pending = allTickets.filter(t => t.Developer === dev && PENDING_STATUSES.includes(t.Status));
      const noEstimate = pending.filter(t => !t.EstimatedHours || Number(t.EstimatedHours) <= 0);
      return { dev, pending: pending.length, noEstimate: noEstimate.length };
    }).filter(d => d.pending > 0);
  }, [allTickets, masterData]);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Tickets', value: stats.total, color: 'text-blue-600', bg: 'bg-blue-50', icon: <TicketIcon className="text-blue-600" size={20} /> },
          { label: 'New Requests', value: stats.newReq, color: 'text-yellow-600', bg: 'bg-yellow-50', icon: <AlertCircle className="text-yellow-600" size={20} /> },
          { label: 'In Development', value: stats.inDev, color: 'text-purple-600', bg: 'bg-purple-50', icon: <Code className="text-purple-600" size={20} /> },
          { label: 'Released', value: stats.released, color: 'text-emerald-600', bg: 'bg-emerald-50', icon: <CheckCircle className="text-emerald-600" size={20} /> },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{s.label}</p>
                <p className={`text-3xl font-bold mt-1 ${s.color}`}>{s.value}</p>
              </div>
              <div className={`w-12 h-12 ${s.bg} rounded-xl flex items-center justify-center`}>{s.icon}</div>
            </div>
          </div>
        ))}
      </div>

      <PendingTicketsCard rows={pendingByDeveloper} />

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-base font-semibold mb-4 flex items-center gap-2">
            <div className="w-2 h-2 bg-blue-500 rounded-full" /> Tickets by Status
          </h3>
          <div className="h-72"><Doughnut data={statusChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { boxWidth: 12, padding: 8, font: { size: 11 } } } } }} /></div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-base font-semibold mb-4 flex items-center gap-2">
            <div className="w-2 h-2 bg-indigo-500 rounded-full" /> Tickets by Client
          </h3>
          <div className="h-72"><Bar data={clientChartData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }} /></div>
        </div>
      </div>

      {/* Recent + Workload */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-base font-semibold mb-4">Recent Tickets</h3>
          <div className="space-y-2">
            {allTickets.slice(0, 5).map(t => (
              <div key={t.TicketNo} onClick={() => viewTicket(t.TicketNo)}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition">
                <div className="flex-1 min-w-0 mr-3">
                  <p className="font-semibold text-sm">{t.TicketNo}</p>
                  <div className="relative group/tooltip">
                    <p className="text-xs text-gray-500 truncate cursor-help">{t.Description}</p>
                    <div className="invisible opacity-0 group-hover/tooltip:visible group-hover/tooltip:opacity-100 transition-all absolute z-[60] left-0 bottom-full mb-2 w-max max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg p-3 bg-gray-900 text-gray-50 text-xs rounded-lg shadow-xl whitespace-normal pointer-events-none leading-relaxed">
                      {t.Description}
                      <div className="absolute top-full left-4 border-4 border-transparent border-t-gray-900"></div>
                    </div>
                  </div>
                </div>
                <StatusBadge status={t.Status} />
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-base font-semibold mb-4">Developer Workload</h3>
          <div className="space-y-3">
            {safeArr(masterData?.developers).map(dev => {
              const active = allTickets.filter(t => t.Developer === dev && t.Status === 'Under Development').length;
              const hrs = developerLogs.filter(l => l.Developer === dev).reduce((s, l) => s + (Number(l.ActualHours) || 0), 0);
              return (
                <div key={dev} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-gray-700 to-gray-900 rounded-full flex items-center justify-center text-white text-sm font-bold">{dev.charAt(0)}</div>
                    <div><p className="font-medium text-sm">{dev}</p><p className="text-xs text-gray-400">{hrs}h logged</p></div>
                  </div>
                  <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-semibold">{active} active</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ========== SUPPORT DASHBOARD ========== */
function SupportDashboard() {
  const { allTickets, currentUser, navigate, viewTicket } = useStore();
  const [filter, setFilter] = React.useState('All');

  const myTickets = useMemo(() =>
    allTickets.filter(t => t.User === currentUser?.User).sort((a, b) => new Date(b.DateTime).getTime() - new Date(a.DateTime).getTime()),
    [allTickets, currentUser]);

  const stats = useMemo(() => ({
    total: myTickets.length,
    newT: myTickets.filter(t => t.Status === 'New Request').length,
    inProg: myTickets.filter(t => ['Documentation Pending', 'Approved for Development', 'Under Development'].includes(t.Status)).length,
    pending: myTickets.filter(t => ['Internal Review Pending', 'Client Discussion Pending', 'Hold'].includes(t.Status)).length,
    completed: myTickets.filter(t => ['Under Testing', 'Released', 'Rejected'].includes(t.Status)).length,
  }), [myTickets]);

  const filtered = useMemo(() => {
    let list = myTickets;
    if (filter === 'New') list = myTickets.filter(t => t.Status === 'New Request');
    else if (filter === 'InProgress') list = myTickets.filter(t => ['Documentation Pending', 'Approved for Development', 'Under Development'].includes(t.Status));
    else if (filter === 'Pending') list = myTickets.filter(t => ['Internal Review Pending', 'Client Discussion Pending', 'Hold'].includes(t.Status));
    else if (filter === 'Completed') list = myTickets.filter(t => ['Under Testing', 'Released', 'Rejected'].includes(t.Status));
    return list.slice(0, 15);
  }, [myTickets, filter]);

  const statCards = [
    { key: 'All', label: 'My Tickets', value: stats.total, border: 'border-blue-500' },
    { key: 'New', label: 'New', value: stats.newT, border: 'border-yellow-500' },
    { key: 'InProgress', label: 'In Progress', value: stats.inProg, border: 'border-purple-500' },
    { key: 'Pending', label: 'Pending', value: stats.pending, border: 'border-orange-500' },
    { key: 'Completed', label: 'Completed', value: stats.completed, border: 'border-emerald-500' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {statCards.map(s => (
          <div key={s.key} onClick={() => setFilter(s.key)}
            className={`bg-white rounded-xl p-4 shadow-sm border-l-4 ${s.border} cursor-pointer hover:shadow-md transition`}>
            <p className="text-xs font-bold text-gray-400 uppercase">{s.label}</p>
            <p className="text-2xl font-bold mt-1">{s.value}</p>
          </div>
        ))}
      </div>
      <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-4 gap-3">
          <h3 className="text-base font-semibold">My Recent Tickets</h3>
          <button onClick={() => navigate('createTicket')}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium flex items-center gap-1.5">
            <PlusCircle size={16} /> New Ticket
          </button>
        </div>
        <div className="overflow-x-auto -mx-4 md:mx-0">
          <table className="w-full min-w-[640px]">
            <thead><tr className="border-b border-gray-100">
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Ticket</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Client</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase hidden md:table-cell">Description</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Version</th>
              <th className="px-4 py-3"></th>
            </tr></thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(t => (
                <tr key={t.TicketNo} className="hover:bg-gray-50/50">
                  <td className="px-4 py-3 font-semibold text-sm">{t.TicketNo}</td>
                  <td className="px-4 py-3 text-sm">{t.Client}</td>
                  <td className="px-4 py-3 text-sm text-gray-500 hidden md:table-cell max-w-[200px]">
                    <div className="relative group/tooltip">
                      <div className="truncate cursor-help">{t.Description}</div>
                      <div className="invisible opacity-0 group-hover/tooltip:visible group-hover/tooltip:opacity-100 transition-all absolute z-[60] left-0 bottom-full mb-2 w-max max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg p-3 bg-gray-900 text-gray-50 text-xs rounded-lg shadow-xl whitespace-normal pointer-events-none leading-relaxed">
                        {t.Description}
                        <div className="absolute top-full left-4 border-4 border-transparent border-t-gray-900"></div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={t.Status} /></td>
                  <td className="px-4 py-3 text-xs font-semibold">{t.VersionReleaseNo || '—'}</td>
                  <td className="px-4 py-3"><button onClick={() => viewTicket(t.TicketNo)} className="text-blue-600 hover:text-blue-800"><Eye size={16} /></button></td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">No tickets found</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ========== DEVELOPER DASHBOARD ========== */
function DeveloperDashboard() {
  const { allTickets, developerLogs, currentUser, viewTicket, openModal, showToast } = useStore();

  const myAssigned = useMemo(() => allTickets.filter(t => t.Developer === currentUser?.User), [allTickets, currentUser]);
  const myLogs = useMemo(() => developerLogs.filter(l => l.Developer === currentUser?.User), [developerLogs, currentUser]);

  const handleSchedClick = (t: any) => {
    const hasSchedule = myLogs.some(l => l.TicketNo === t.TicketNo && l.ScheduledStart);
    if (!hasSchedule && (!t.EstimatedHours || Number(t.EstimatedHours) <= 0)) {
      showToast('Set estimated hours before scheduling this ticket', 'error');
      return;
    }
    openModal('schedule', { ticketNo: t.TicketNo, description: t.Description });
  };

  const stats = useMemo(() => {
    const pending = myAssigned.filter(t => t.Status === 'Approved for Development' && !myLogs.some(l => l.TicketNo === t.TicketNo && l.ScheduledStart)).length;
    const inProg = myAssigned.filter(t => ['Approved for Development', 'Under Development'].includes(t.Status) && myLogs.some(l => l.TicketNo === t.TicketNo && l.ScheduledStart)).length;
    const completed = myAssigned.filter(t => ['Code Review / Merge Queue', 'Under Testing', 'Released'].includes(t.Status)).length;
    const todayH = myLogs.filter(l => l.Date === new Date().toISOString().split('T')[0]).reduce((s, l) => s + (Number(l.ActualHours) || 0), 0);
    const totalH = myLogs.reduce((s, l) => s + (Number(l.ActualHours) || 0), 0);
    const avg = completed > 0 ? (totalH / completed).toFixed(1) : '0';
    return { assigned: myAssigned.length, pending, inProg, completed, todayH, totalH, avg };
  }, [myAssigned, myLogs]);

  const pendingRows = useMemo(() => {
    const pending = myAssigned.filter(t => PENDING_STATUSES.includes(t.Status));
    const noEstimate = pending.filter(t => !t.EstimatedHours || Number(t.EstimatedHours) <= 0);
    if (pending.length === 0 || !currentUser?.User) return [];
    return [{ dev: currentUser.User, pending: pending.length, noEstimate: noEstimate.length }];
  }, [myAssigned, currentUser]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Assigned', value: stats.assigned, sub: 'All tickets', color: '' },
          { label: 'Pending', value: stats.pending, sub: 'No schedule', color: 'border-yellow-400' },
          { label: 'In Progress', value: stats.inProg, sub: 'Scheduled', color: 'border-blue-400' },
          { label: 'Completed', value: stats.completed, sub: 'Review/Testing', color: 'border-emerald-400' },
        ].map((s, i) => (
          <div key={i} className={`bg-white rounded-xl p-4 shadow-sm border border-gray-100 ${s.color ? 'border-l-4 ' + s.color : ''}`}>
            <p className="text-xs font-bold text-gray-400 uppercase">{s.label}</p>
            <p className="text-2xl font-bold mt-1">{s.value}</p>
            <p className="text-[11px] text-gray-400 mt-0.5">{s.sub}</p>
          </div>
        ))}
      </div>
      <PendingTicketsCard rows={pendingRows} />
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Hours Today', value: `${stats.todayH}h`, gradient: 'from-blue-500 to-blue-600' },
          { label: 'Total Logged', value: `${stats.totalH}h`, gradient: 'from-emerald-500 to-emerald-600' },
          { label: 'Avg Hrs/Ticket', value: `${stats.avg}h`, gradient: 'from-purple-500 to-purple-600' },
        ].map((c, i) => (
          <div key={i} className={`bg-gradient-to-br ${c.gradient} rounded-xl p-4 text-white shadow-sm`}>
            <p className="text-white/70 text-xs font-bold uppercase">{c.label}</p>
            <p className="text-2xl md:text-3xl font-bold mt-1">{c.value}</p>
          </div>
        ))}
      </div>
      <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
        <h3 className="text-base font-semibold mb-4">My Assigned Tickets</h3>
        <div className="space-y-3">
          {myAssigned.length === 0 && <p className="text-gray-400 text-center py-8">No tickets assigned</p>}
          {myAssigned.map(t => (
            <div key={t.TicketNo} className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-gray-50 rounded-xl gap-3 hover:bg-gray-100/70 transition">
              <div className="flex-1 min-w-0">
                <div className="flex items-center flex-wrap gap-2">
                  <span className="font-semibold">{t.TicketNo}</span>
                  <StatusBadge status={t.Status} />
                </div>
                <div className="relative group/tooltip">
                  <p className="text-sm text-gray-600 mt-1 truncate cursor-help">{t.Description}</p>
                  <div className="invisible opacity-0 group-hover/tooltip:visible group-hover/tooltip:opacity-100 transition-all absolute z-[60] left-0 bottom-full mb-2 w-max max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg p-3 bg-gray-900 text-gray-50 text-xs rounded-lg shadow-xl whitespace-normal pointer-events-none leading-relaxed">
                    {t.Description}
                    <div className="absolute top-full left-4 border-4 border-transparent border-t-gray-900"></div>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs text-gray-400 mt-1">
                  <span className="flex items-center gap-1"><Building2 size={12} />{t.Client}</span>
                  <span className="flex items-center gap-1"><GitBranch size={12} />{t.VersionReleaseNo || 'N/A'}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => openModal('logWork', { ticketNo: t.TicketNo, description: t.Description })}
                  className="bg-emerald-600 text-white px-3 py-2 rounded-lg hover:bg-emerald-700 text-sm flex items-center gap-1.5"><Clock size={14} />Log</button>
                <button onClick={() => handleSchedClick(t)}
                  className="bg-violet-600 text-white px-3 py-2 rounded-lg hover:bg-violet-700 text-sm flex items-center gap-1.5"><Calendar size={14} />Sched</button>
                <button onClick={() => viewTicket(t.TicketNo)}
                  className="bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 text-sm flex items-center gap-1.5"><Eye size={14} />View</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ========== HR DASHBOARD ========== */
function HRDashboard() {
  const { developerLogs } = useStore();
  
  const today = new Date().toISOString().split('T')[0];
  const leaves = developerLogs.filter(l => l.TicketNo === 'LEAVE' && l.Status === 'Approved');
  const leavesToday = leaves.filter(l => {
    const start = l.ScheduledStart?.split('T')[0] || '';
    const end = l.ScheduledEnd?.split('T')[0] || start;
    return start <= today && today <= end;
  });
  const upcomingLeaves = leaves.filter(l => (l.ScheduledStart?.split('T')[0] || '') > today).sort((a,b) => (a.ScheduledStart || '').localeCompare(b.ScheduledStart || '')).slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-xl font-bold mb-2">Welcome to HR Portal</h3>
        <p className="text-gray-500 mb-6">Manage employee leaves and view reports.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-orange-50 border border-orange-100 rounded-xl p-5">
            <h4 className="font-bold text-orange-800 mb-4 flex items-center gap-2">📅 On Leave Today ({leavesToday.length})</h4>
            {leavesToday.length === 0 ? <p className="text-sm text-orange-600/70">No one is on leave today.</p> : (
              <div className="space-y-2">
                {leavesToday.map((l, i) => {
                  const match = (l.Notes || '').match(/Type: (.*?) \| Category: (.*?)/);
                  return (
                    <div key={i} className="flex justify-between items-center bg-white/60 p-2 rounded-lg text-sm">
                      <span className="font-bold text-orange-900">{l.Developer}</span><span className="text-xs font-semibold text-orange-700 bg-orange-200/50 px-2 py-0.5 rounded">{match ? `${match[1]} - ${match[2]}` : 'Leave'}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-5">
            <h4 className="font-bold text-blue-800 mb-4 flex items-center gap-2">🗓️ Upcoming Leaves</h4>
            {upcomingLeaves.length === 0 ? <p className="text-sm text-blue-600/70">No upcoming leaves scheduled.</p> : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-2 scrollbar-thin">
                {upcomingLeaves.map((l, i) => {
                   const match = (l.Notes || '').match(/Type: (.*?) \| Category: (.*?)/);
                   const start = l.ScheduledStart?.split('T')[0] || '';
                   const end = l.ScheduledEnd?.split('T')[0] || start;
                   return (
                     <div key={i} className="flex justify-between items-center bg-white/60 p-2 rounded-lg text-sm">
                       <div><p className="font-bold text-blue-900">{l.Developer}</p><p className="text-xs text-blue-700">{end && end !== start ? `${start} to ${end}` : start}</p></div><span className="text-xs font-semibold text-blue-700 bg-blue-200/50 px-2 py-0.5 rounded">{match ? match[1] : 'Leave'}</span>
                     </div>
                   );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export { StatusBadge };
export function Dashboard() {
  const { currentUser } = useStore();
  if (currentUser?.UserType === 'Admin') return <AdminDashboard />;
  if (currentUser?.UserType === 'Support Staff') return <SupportDashboard />;
  if (currentUser?.UserType === 'HR') return <HRDashboard />;
  return <DeveloperDashboard />;
}
