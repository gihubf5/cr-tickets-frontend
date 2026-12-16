import { useState, useMemo, useRef, useEffect } from 'react';
import { useStore, safeArr } from '../store';
import { toISODate } from '../utils';
import { TICKET_STATUSES, ACTIVE_DEV_STATUSES, PAST_DEV_STATUSES } from '../statusFlow';
import { StatusBadge } from './Dashboard';
import { CalendarView } from './DeveloperPages';
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  ArcElement, Tooltip, Legend,
} from 'chart.js';
import { Bar, Pie } from 'react-chartjs-2';
import {
  Users, CheckCircle, ChevronDown, ChevronUp, FileText, Download, Printer, Edit, X, BarChart3
} from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

/* ========== DEVELOPERS PAGE ========== */
export function DevelopersPage() {
  const { masterData, allTickets, developerLogs } = useStore();

  const devData = useMemo(() => safeArr(masterData?.developers).map(dev => {
    const devTickets = allTickets.filter(t => t.Developer === dev);
    const active = devTickets.filter(t => !['Released', 'Declined'].includes(t.Status)).length;
    const completed = devTickets.filter(t => t.Status === 'Released').length;
    const hrs = developerLogs.filter(l => l.Developer === dev).reduce((s, l) => s + (Number(l.ActualHours) || 0), 0);
    return { name: dev, active, completed, totalHours: hrs };
  }), [masterData?.developers, allTickets, developerLogs]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {devData.map(d => (
        <div key={d.name} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition">
          <div className="flex items-center mb-4">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white text-xl font-bold shadow-sm">{d.name.charAt(0)}</div>
            <div className="ml-4"><h3 className="font-semibold text-lg">{d.name}</h3><p className="text-sm text-gray-400">Developer</p></div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-gray-50 p-3 rounded-lg"><p className="text-xl font-bold text-purple-600">{d.active}</p><p className="text-[10px] text-gray-500 uppercase font-bold">Active</p></div>
            <div className="bg-gray-50 p-3 rounded-lg"><p className="text-xl font-bold text-emerald-600">{d.completed}</p><p className="text-[10px] text-gray-500 uppercase font-bold">Done</p></div>
            <div className="bg-gray-50 p-3 rounded-lg"><p className="text-xl font-bold text-blue-600">{d.totalHours}h</p><p className="text-[10px] text-gray-500 uppercase font-bold">Hours</p></div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ========== DEVELOPER ASSIGNMENTS ========== */
export function DeveloperAssignmentsPage() {
  const { masterData, allTickets, viewTicket } = useStore();
  const [devFilter, setDevFilter] = useState('');
  const developers = devFilter ? [devFilter] : safeArr(masterData?.developers);
  const currentStatuses = ACTIVE_DEV_STATUSES;
  const pastStatuses = PAST_DEV_STATUSES;

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3">
        <label className="font-medium text-gray-600 text-sm">Developer:</label>
        <select value={devFilter} onChange={e => setDevFilter(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm bg-white outline-none">
          <option value="">All Developers</option>
          {safeArr(masterData?.developers).map(d => <option key={d}>{d}</option>)}
        </select>
      </div>
      <div className="space-y-6">
        {developers.map(dev => {
          const devT = allTickets.filter(t => t.Developer === dev);
          const current = devT.filter(t => currentStatuses.includes(t.Status as any));
          const past = devT.filter(t => pastStatuses.includes(t.Status as any));
          return (
            <div key={dev} className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
              <div className="flex items-center mb-4 border-b border-gray-100 pb-4">
                <div className="w-12 h-12 bg-gray-900 text-white rounded-lg flex items-center justify-center font-bold text-lg">{dev.charAt(0)}</div>
                <div className="ml-4"><h3 className="font-bold text-lg">{dev}</h3><p className="text-sm text-gray-400">{current.length} Active / {past.length} Completed</p></div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold text-blue-600 mb-3 text-sm flex items-center gap-1.5"><div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" /> Current Tasks</h4>
                  {current.length === 0 ? <p className="text-gray-400 text-sm italic">No active tasks</p> :
                    <div className="space-y-2">
                      {current.map(t => (
                        <div key={t.TicketNo} onClick={() => viewTicket(t.TicketNo)}
                          className="bg-blue-50 p-3 rounded-lg border border-blue-100 cursor-pointer hover:bg-blue-100/70 transition">
                          <div className="flex justify-between items-start"><span className="font-medium text-blue-900 text-sm">{t.TicketNo}</span><StatusBadge status={t.Status} /></div>
                          <p className="text-sm text-gray-600 mt-1 truncate">{t.Description}</p>
                          <div className="mt-1.5 text-xs text-gray-400 flex justify-between">
                            <span>{t.Client}</span><span>{t.VersionReleaseNo || 'N/A'}</span>
                          </div>
                        </div>
                      ))}
                    </div>}
                </div>
                <div>
                  <h4 className="font-semibold text-emerald-600 mb-3 text-sm flex items-center gap-1.5"><CheckCircle size={14} /> Recent Past</h4>
                  {past.length === 0 ? <p className="text-gray-400 text-sm italic">No past tickets</p> :
                    <div className="space-y-2">
                      {past.slice(0, 5).map(t => (
                        <div key={t.TicketNo} onClick={() => viewTicket(t.TicketNo)}
                          className="bg-gray-50 p-3 rounded-lg border border-gray-100 cursor-pointer hover:bg-gray-100 transition">
                          <div className="flex justify-between items-start"><span className="font-medium text-sm">{t.TicketNo}</span><StatusBadge status={t.Status} /></div>
                          <p className="text-sm text-gray-600 mt-1 truncate">{t.Description}</p>
                        </div>
                      ))}
                      {past.length > 5 && <p className="text-xs text-center text-gray-400 mt-2">+{past.length - 5} more</p>}
                    </div>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ========== SCHEDULE PAGE (Admin) ========== */
export function SchedulePage() {
  const { masterData, allTickets } = useStore();
  const [devFilter, setDevFilter] = useState('');

  // A ticket is pending to schedule exactly when it's Estimated - the
  // system flips it to Scheduled on its first calendar entry.
  const pendingTickets = useMemo(() => {
    let list = allTickets.filter(t => t.Status === 'Estimated');
    if (devFilter) {
      list = list.filter(t => String(t.Developer || '').trim().toLowerCase() === devFilter.trim().toLowerCase());
    }
    return list;
  }, [allTickets, devFilter]);

  const handleDragStart = (e: React.DragEvent, t: any) => {
    e.dataTransfer.setData('application/json', JSON.stringify({ type: 'create', payload: t }));
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      <div className="lg:w-96 shrink-0">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 h-[calc(100vh-140px)] flex flex-col">
          <h3 className="font-bold text-gray-800 mb-2">Pending Tasks</h3>
          <p className="text-xs text-gray-500 mb-4">Estimated tickets ready to schedule. Drag to a day on the calendar.</p>
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
            {pendingTickets.map(t => (
              <div key={t.TicketNo} draggable onDragStart={(e) => handleDragStart(e, t)}
                className={`p-3 bg-gray-50 border border-gray-200 rounded-lg cursor-grab hover:bg-white hover:shadow-sm transition group border-l-4 ${t.CRType === 'Product Tuning' ? 'border-l-purple-400 hover:border-purple-300 hover:border-l-purple-500' : t.CRType === 'Customer Change' ? 'border-l-blue-400 hover:border-blue-300 hover:border-l-blue-500' : 'border-l-gray-300 hover:border-gray-300 hover:border-l-gray-400'}`}>
                <div className="flex justify-between items-start mb-1 gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-bold text-sm text-blue-900 group-hover:text-blue-600 shrink-0">{t.TicketNo}</span>
                    {t.CRType && (
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase shrink-0 ${t.CRType === 'Product Tuning' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`} title={t.CRType}>
                        {t.CRType === 'Product Tuning' ? 'PT' : 'CC'}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-bold truncate max-w-[110px]" title={t.Developer || 'Unassigned'}>{t.Developer || 'Unassigned'}</span>
                </div>
                <div className="text-xs text-gray-500 truncate">{t.Description}</div>
                <div className="flex items-center gap-1.5 mt-1.5">
                  <span className="text-[9px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-1.5 py-0.5 rounded font-semibold truncate max-w-[130px]" title={t.VersionReleaseNo || 'Unassigned'}>
                    {t.VersionReleaseNo || 'Unassigned'}
                  </span>
                  <span className="text-[9px] bg-emerald-50 text-emerald-700 border border-emerald-100 px-1.5 py-0.5 rounded font-semibold">Est: {t.EstimatedHours}h</span>
                </div>
              </div>
            ))}
            {pendingTickets.length === 0 && <p className="text-sm text-gray-400 text-center py-4">No active tasks</p>}
          </div>
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <div className="mb-4">
          <select value={devFilter} onChange={e => setDevFilter(e.target.value)}
            className="px-4 py-2 border border-gray-200 rounded-lg bg-white outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">All Developers</option>
            {safeArr(masterData?.developers).map(d => <option key={d}>{d}</option>)}
          </select>
        </div>
        <CalendarView developerFilter={devFilter === '' ? 'ALL_DEVELOPERS' : devFilter} />
      </div>
    </div>
  );
}


/* ========== REPORTS PAGE ========== */
export function ReportsPage() {
  const { allTickets, masterData, developerLogs, currentUser, callApi, refreshData, showToast } = useStore();
  const canTriage = currentUser?.UserType === 'Admin' || currentUser?.UserType === 'Team Lead';
  const versions = useMemo(() => {
    const raw = allTickets.map(t => String(t.VersionReleaseNo || '').trim()).filter(Boolean);
    return [...new Set(raw)].sort();
  }, [allTickets]);
  const [version, setVersion] = useState('');

  // Detailed Report State
  const [reportVersions, setReportVersions] = useState<string[]>([]);
  const [reportDevelopers, setReportDevelopers] = useState<string[]>([]);
  const [reportType, setReportType] = useState('');
  const [reportStatus, setReportStatus] = useState<string[]>([]);
  const [reportUsers, setReportUsers] = useState<string[]>([]);
  const [sortConfig, setSortConfig] = useState<{ field: string, direction: 'asc' | 'desc' }>({ field: 'TicketNo', direction: 'desc' });
  const [showVersionDropdown, setShowVersionDropdown] = useState(false);
  const [showDeveloperDropdown, setShowDeveloperDropdown] = useState(false);
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState({
    versions: [] as string[],
    developers: [] as string[],
    type: '',
    statuses: [] as string[],
    users: [] as string[],
    isApplied: false
  });

  const [selectedTickets, setSelectedTickets] = useState<string[]>([]);
  const [updateTargets, setUpdateTargets] = useState<any[]>([]);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  
  const [editDev, setEditDev] = useState('');
  const [editVer, setEditVer] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  // State for Developer Performance filters
  const [perfFilterType, setPerfFilterType] = useState<'version' | 'date' | 'all'>('version');
  const [perfVersion, setPerfVersion] = useState('');
  const today = new Date();
  const [perfStartDate, setPerfStartDate] = useState(new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0]);
  const [perfEndDate, setPerfEndDate] = useState(today.toISOString().split('T')[0]);

  const handleUpdateTicket = async () => {
    if (updateTargets.length === 0) return;
    if (!editVer) { showToast('Please select a release to tag', 'error'); return; }
    setIsUpdating(true);
    let successCount = 0;

    for (const t of updateTargets) {
      if (t.Status !== 'Unassigned') continue;
      const tagRes = await callApi('tagRelease', { ticketNo: t.TicketNo, releaseId: Number(editVer) });
      if (!tagRes.success) continue;
      if (editDev) {
        await callApi('assignDeveloper', { ticketNo: t.TicketNo, developer: editDev });
      }
      successCount++;
      await callApi('sendEmailNotification', { type: 'ticketUpdated', ticketNo: t.TicketNo, oldStatus: 'Unassigned', newStatus: editDev ? 'Not Estimated' : 'Version Tagged', developer: editDev });
    }

    if (successCount > 0) {
      showToast(`Successfully updated ${successCount} ticket(s)!`);
      await refreshData();
    } else showToast('Failed to update tickets', 'error');

    setUpdateModalOpen(false);
    setUpdateTargets([]);
    setSelectedTickets([]);
    setIsUpdating(false);
  };

  const versionRef = useRef<HTMLDivElement>(null);
  const developerRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (versionRef.current && !versionRef.current.contains(e.target as Node)) setShowVersionDropdown(false);
      if (developerRef.current && !developerRef.current.contains(e.target as Node)) setShowDeveloperDropdown(false);
      if (statusRef.current && !statusRef.current.contains(e.target as Node)) setShowStatusDropdown(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setShowUserDropdown(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const reportVersionsList = useMemo(() => ['Unassigned', ...versions], [versions]);
  const reportDevelopersList = useMemo(() => {
    const devs = safeArr(masterData?.developers).map(d => String(d || '').trim()).filter(Boolean);
    return ['Unassigned', ...devs];
  }, [masterData?.developers]);

  const reportUsersList = useMemo(() => {
    const users = [...new Set(allTickets.map(t => String(t.User || '').trim()).filter(Boolean))].sort();
    return ['Unknown', ...users];
  }, [allTickets]);

  const toggleVersion = (v: string) => {
    setReportVersions(prev => prev.includes(v) ? prev.filter(x => x !== v) : [...prev, v]);
  };

  const toggleDeveloper = (d: string) => {
    setReportDevelopers(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d]);
  };

  const toggleStatus = (s: string) => {
    setReportStatus(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  };

  const toggleUser = (u: string) => {
    setReportUsers(prev => prev.includes(u) ? prev.filter(x => x !== u) : [...prev, u]);
  };

  const handleSort = (field: string) => {
    setSortConfig(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const detailedReportData = useMemo(() => {
    if (!appliedFilters.isApplied) return [];

    const hasActiveFilters = appliedFilters.versions.length > 0 || 
                             appliedFilters.developers.length > 0 || 
                             appliedFilters.users.length > 0 || 
                             appliedFilters.type !== '' || 
                             appliedFilters.statuses.length > 0;

    if (!hasActiveFilters) return [];

    let data = allTickets.filter(t => {
      const tVer = String(t.VersionReleaseNo || '').trim() || 'Unassigned';
      const tDev = String(t.Developer || '').trim() || 'Unassigned';
      const tUser = String(t.User || '').trim() || 'Unknown';
      const vMatch = appliedFilters.versions.length === 0 || appliedFilters.versions.some(v => v.trim() === tVer);
      const dMatch = appliedFilters.developers.length === 0 || appliedFilters.developers.some(d => d.trim() === tDev);
      const tMatch = !appliedFilters.type || String(t.CRType || '').trim() === appliedFilters.type;
      const sMatch = appliedFilters.statuses.length === 0 || appliedFilters.statuses.some(s => s.trim() === String(t.Status || '').trim());
      const uMatch = appliedFilters.users.length === 0 || appliedFilters.users.some(u => u.trim() === tUser);
      return vMatch && dMatch && tMatch && sMatch && uMatch;
    });

    data.sort((a, b) => {
      const aVal = String((a as any)[sortConfig.field] || '').toLowerCase();
      const bVal = String((b as any)[sortConfig.field] || '').toLowerCase();
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

    return data;
  }, [allTickets, appliedFilters, sortConfig]);

  const hasAppliedFilters = appliedFilters.versions.length > 0 || 
                            appliedFilters.developers.length > 0 || 
                            appliedFilters.users.length > 0 || 
                            appliedFilters.type !== '' || 
                            appliedFilters.statuses.length > 0;

  const handleExportCSV = () => {
    if (detailedReportData.length === 0) return;
    
    const headers = ['Version', 'Developer', 'Created By', 'Type', 'Ticket No', 'Client', 'Description', 'Status'];
    const escapeCsv = (str: any) => `"${String(str || '').replace(/"/g, '""')}"`;
    
    const csvRows = detailedReportData.map(t => [
      escapeCsv(t.VersionReleaseNo || 'Unassigned'),
      escapeCsv(t.Developer || 'Unassigned'),
      escapeCsv(t.User || 'Unknown'),
      escapeCsv(t.CRType),
      escapeCsv(t.TicketNo),
      escapeCsv(t.Client),
      escapeCsv(t.Description),
      escapeCsv(t.Status)
    ].join(','));
    
    const csvContent = [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Tickets_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportPDF = () => {
    if (detailedReportData.length === 0) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Please allow popups to generate PDF');
      return;
    }
    
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Tickets Report</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; padding: 20px; color: #333; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th, td { border: 1px solid #ddd; padding: 10px; text-align: left; font-size: 12px; }
            th { background-color: #f4f4f5; color: #444; font-weight: bold; }
            h2 { color: #1d4ed8; margin-bottom: 5px; }
            .meta { color: #666; font-size: 12px; margin-bottom: 20px; }
          </style>
        </head>
        <body>
          <h2>Detailed Tickets Report</h2>
          <div class="meta">Generated on: ${new Date().toLocaleString()}</div>
          <table>
            <thead>
              <tr>
                <th>Version</th>
                <th>Developer</th>
                <th>Created By</th>
                <th>Type</th>
                <th>Ticket No</th>
                <th>Client</th>
                <th>Description</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${detailedReportData.map(t => `
                <tr>
                  <td>${t.VersionReleaseNo || 'Unassigned'}</td>
                  <td>${t.Developer || 'Unassigned'}</td>
                  <td>${t.User || 'Unknown'}</td>
                  <td>${t.CRType}</td>
                  <td>${t.TicketNo}</td>
                  <td>${t.Client}</td>
                  <td>${t.Description}</td>
                  <td>${t.Status}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <script>
            window.onload = () => {
              window.print();
            };
          </script>
        </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  const vTickets = useMemo(() => version ? allTickets.filter(t => String(t.VersionReleaseNo || '').trim() === version) : [], [allTickets, version]);

  const vStats = useMemo(() => {
    if (!version) return null;
    return {
      total: vTickets.length,
      customerChange: vTickets.filter(t => t.CRType === 'Customer Change').length,
      productTuning: vTickets.filter(t => t.CRType === 'Product Tuning').length,
      paid: vTickets.filter(t => t.PayType === 'Paid').length,
      unpaid: vTickets.filter(t => t.PayType === 'Unpaid').length,
    };
  }, [vTickets, version]);

  const crTypeData = useMemo(() => vStats ? {
    labels: ['Customer Change', 'Product Tuning'],
    datasets: [{ data: [vStats.customerChange, vStats.productTuning], backgroundColor: ['#8b5cf6', '#06b6d4'], borderWidth: 0 }],
  } : null, [vStats]);

  const payTypeData = useMemo(() => vStats ? {
    labels: ['Paid', 'Unpaid'],
    datasets: [{ data: [vStats.paid, vStats.unpaid], backgroundColor: ['#22c55e', '#f97316'], borderWidth: 0 }],
  } : null, [vStats]);

  const deptData = useMemo(() => {
    if (!version) return null;
    const counts: Record<string, number> = {};
    vTickets.forEach(t => { if (t.Department) counts[t.Department] = (counts[t.Department] || 0) + 1; });
    const colors: Record<string, string> = { Support: '#ef4444', Implementation: '#f97316', 'Product Tuning': '#8b5cf6', Sales: '#22c55e' };
    return {
      labels: Object.keys(counts),
      datasets: [{ data: Object.values(counts), backgroundColor: Object.keys(counts).map(d => colors[d] || '#3b82f6'), borderRadius: 6 }],
    };
  }, [vTickets, version]);

  const clientData = useMemo(() => {
    if (!version) return null;
    const counts: Record<string, number> = {};
    vTickets.forEach(t => { counts[t.Client] = (counts[t.Client] || 0) + 1; });
    return {
      labels: Object.keys(counts),
      datasets: [{ label: 'Tickets', data: Object.values(counts), backgroundColor: '#3b82f6', borderRadius: 6 }],
    };
  }, [vTickets, version]);

  const clientBreakdown = useMemo(() => {
    if (!version) return [];
    const counts: Record<string, number> = {};
    vTickets.forEach(t => { counts[t.Client] = (counts[t.Client] || 0) + 1; });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [vTickets, version]);

  const chartOpt = () => ({ responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } });
  const pieOpt = { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' as const, labels: { boxWidth: 10, padding: 6, font: { size: 10 } } } } };

  return (
    <div className="space-y-6">
      {/* Developer Performance */}
      <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <h3 className="text-lg font-bold flex items-center gap-2"><Users size={20} className="text-blue-600" /> Developer Performance</h3>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="radio" name="perfFilter" value="version" checked={perfFilterType === 'version'} onChange={() => setPerfFilterType('version')} className="form-radio text-blue-600" /> By Release</label>
            <label className="flex items-center gap-2"><input type="radio" name="perfFilter" value="date" checked={perfFilterType === 'date'} onChange={() => setPerfFilterType('date')} className="form-radio text-blue-600" /> By Date (legacy)</label>
            <label className="flex items-center gap-2"><input type="radio" name="perfFilter" value="all" checked={perfFilterType === 'all'} onChange={() => setPerfFilterType('all')} className="form-radio text-blue-600" /> All Time</label>
            {perfFilterType === 'version' && (
              <select value={perfVersion} onChange={e => setPerfVersion(e.target.value)} className="px-3 py-1.5 border rounded-lg bg-gray-50 outline-none text-sm">
                <option value="">Select Release</option>
                {versions.map(v => <option key={v}>{v}</option>)}
              </select>
            )}
            {perfFilterType === 'date' && (
              <div className="flex items-center gap-2">
                <input type="date" value={perfStartDate} onChange={e => setPerfStartDate(e.target.value)} className="px-3 py-1.5 border rounded-lg bg-gray-50 outline-none text-sm" />
                <span>-</span>
                <input type="date" value={perfEndDate} onChange={e => setPerfEndDate(e.target.value)} className="px-3 py-1.5 border rounded-lg bg-gray-50 outline-none text-sm" />
              </div>
            )}
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {safeArr(masterData?.developers).map(dev => {
            let devT = allTickets.filter(t => t.Developer === dev);
            let devLogs = developerLogs.filter(l => l.Developer === dev && Number(l.ActualHours) > 0);

            if (perfFilterType === 'version' && perfVersion) {
              devT = devT.filter(t => t.VersionReleaseNo === perfVersion);
              const ticketNos = new Set(devT.map(t => t.TicketNo));
              devLogs = devLogs.filter(l => l.TicketNo && ticketNos.has(l.TicketNo));
            } else if (perfFilterType === 'date' && perfStartDate && perfEndDate) {
              const start = new Date(perfStartDate); start.setHours(0,0,0,0);
              const end = new Date(perfEndDate); end.setHours(23,59,59,999);
              devLogs = devLogs.filter(l => {
                if (!l.Date) return false;
                const logDate = new Date(l.Date);
                return logDate >= start && logDate <= end;
              });
              const ticketNos = new Set(devLogs.map(l => l.TicketNo).filter(Boolean));
              devT = allTickets.filter(t => ticketNos.has(t.TicketNo));
            }

            const hrs = devLogs.reduce((s, l) => s + (Number(l.ActualHours) || 0), 0);
            const releasedCount = devT.filter(t => t.Status === 'Released').length;

            return (
              <div key={dev} className="bg-gray-50/50 rounded-xl p-5 border border-gray-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gray-900 text-white rounded-lg flex items-center justify-center font-bold text-lg">{dev.charAt(0)}</div>
                    <div><h4 className="font-bold">{dev}</h4><p className="text-xs text-gray-400">Developer</p></div>
                  </div>
                  <div className="text-right"><p className="text-xl font-black text-blue-600">{hrs.toFixed(1)}h</p><p className="text-[10px] text-gray-400 uppercase font-bold">Logged</p></div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-white p-2 rounded-lg border"><p className="text-lg font-bold">{devT.length}</p><p className="text-[10px] text-gray-500 uppercase">Tickets</p></div>
                  <div className="bg-white p-2 rounded-lg border"><p className="text-lg font-bold text-emerald-600">{releasedCount}</p><p className="text-[10px] text-emerald-500 uppercase">Released</p></div>
                  <div className="bg-white p-2 rounded-lg border"><p className="text-lg font-bold text-orange-600">{releasedCount > 0 ? (hrs / releasedCount).toFixed(1) : '0'}</p><p className="text-[10px] text-orange-500 uppercase">Avg Hr</p></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {/* Version Analysis */}
      <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-3">
          <h3 className="text-lg font-bold flex items-center gap-2"><div className="w-2 h-2 bg-blue-500 rounded-full" /> Release Version Analysis</h3>
          <select value={version} onChange={e => setVersion(e.target.value)}
            className="w-full sm:w-64 px-4 py-2 border rounded-lg bg-gray-50 text-sm outline-none">
            <option value="">Select Version</option>
            {versions.map(v => <option key={v}>{v}</option>)}
          </select>
        </div>
        {version && vStats ? (
          <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { label: 'Total', value: vStats.total, cls: 'bg-gray-50 border-gray-200' },
                { label: 'Customer Change', value: vStats.customerChange, cls: 'bg-blue-50 border-blue-100' },
                { label: 'Product Tuning', value: vStats.productTuning, cls: 'bg-purple-50 border-purple-100' },
                { label: 'Paid', value: vStats.paid, cls: 'bg-emerald-50 border-emerald-100' },
                { label: 'Unpaid', value: vStats.unpaid, cls: 'bg-orange-50 border-orange-100' },
              ].map(s => (
                <div key={s.label} className={`p-4 rounded-xl border ${s.cls}`}>
                  <p className="text-xs font-bold text-gray-500 uppercase">{s.label}</p>
                  <p className="text-2xl font-black mt-1">{s.value}</p>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {crTypeData && <div><h4 className="text-xs font-bold text-gray-400 uppercase mb-2">CR Type</h4><div className="h-48"><Pie data={crTypeData} options={pieOpt} /></div></div>}
              {payTypeData && <div><h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Pay Type</h4><div className="h-48"><Pie data={payTypeData} options={pieOpt} /></div></div>}
              {deptData && <div><h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Department</h4><div className="h-48"><Bar data={deptData} options={{ ...chartOpt(), scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }} /></div></div>}
              {clientData && <div><h4 className="text-xs font-bold text-gray-400 uppercase mb-2">Client Distribution</h4><div className="h-48"><Bar data={clientData} options={{ ...chartOpt(), indexAxis: 'y' as const, scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } } } }} /></div></div>}
            </div>
            <div className="border-t pt-6">
              <h4 className="text-xs font-bold text-gray-400 uppercase mb-3 tracking-wider">Breakdown by Client</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {clientBreakdown.map(([name, count]) => (
                  <div key={name} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-100 hover:bg-gray-100 transition">
                    <span className="text-sm font-medium text-gray-700 truncate mr-2">{name}</span>
                    <span className="bg-blue-600 text-white px-2.5 py-0.5 rounded-full text-xs font-bold">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="py-16 text-center text-gray-300">
            <BarChart3 size={48} className="mx-auto" /><p className="mt-3 text-sm">Select a version to generate the breakdown report</p>
          </div>
        )}
      </div>
      {/* Detailed Tickets Report */}
      <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-bold flex items-center gap-2 mb-6">
          <FileText size={20} className="text-blue-600" /> Detailed Tickets Report
        </h3>
        
        {/* Filters */}
        <div className="flex flex-col sm:flex-row flex-wrap gap-4 mb-6">
          <div className="relative w-full sm:w-56" ref={versionRef}>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-bold text-gray-500 uppercase">Versions</label>
              {reportVersions.length > 0 && <span onClick={() => setReportVersions([])} className="text-[10px] text-blue-600 cursor-pointer hover:underline font-bold">Clear All</span>}
            </div>
            <div 
              className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm flex justify-between items-center cursor-pointer"
              onClick={() => setShowVersionDropdown(!showVersionDropdown)}
            >
              <span className="truncate">
                {reportVersions.length === 0 ? 'All Versions' : `${reportVersions.length} versions selected`}
              </span>
              <ChevronDown size={14} />
            </div>
            {showVersionDropdown && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {reportVersionsList.map(v => (
                  <label key={v} className="flex items-center px-4 py-2 hover:bg-gray-50 cursor-pointer text-sm">
                    <input 
                      type="checkbox" 
                      checked={reportVersions.includes(v)} 
                      onChange={() => toggleVersion(v)}
                    className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    {v}
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="relative w-full sm:w-56" ref={developerRef}>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-bold text-gray-500 uppercase">Developer</label>
              {reportDevelopers.length > 0 && <span onClick={() => setReportDevelopers([])} className="text-[10px] text-blue-600 cursor-pointer hover:underline font-bold">Clear All</span>}
            </div>
            <div 
              className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm flex justify-between items-center cursor-pointer"
              onClick={() => setShowDeveloperDropdown(!showDeveloperDropdown)}
            >
              <span className="truncate">
                {reportDevelopers.length === 0 ? 'All Developers' : `${reportDevelopers.length} developers selected`}
              </span>
              <ChevronDown size={14} />
            </div>
            {showDeveloperDropdown && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {reportDevelopersList.map(d => (
                  <label key={d} className="flex items-center px-4 py-2 hover:bg-gray-50 cursor-pointer text-sm">
                    <input 
                      type="checkbox" 
                      checked={reportDevelopers.includes(d)} 
                      onChange={() => toggleDeveloper(d)}
                    className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    {d}
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="relative w-full sm:w-56" ref={userRef}>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-bold text-gray-500 uppercase">Created By</label>
              {reportUsers.length > 0 && <span onClick={() => setReportUsers([])} className="text-[10px] text-blue-600 cursor-pointer hover:underline font-bold">Clear All</span>}
            </div>
            <div 
              className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm flex justify-between items-center cursor-pointer"
              onClick={() => setShowUserDropdown(!showUserDropdown)}
            >
              <span className="truncate">
                {reportUsers.length === 0 ? 'All Users' : `${reportUsers.length} users selected`}
              </span>
              <ChevronDown size={14} />
            </div>
            {showUserDropdown && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {reportUsersList.map(u => (
                  <label key={u} className="flex items-center px-4 py-2 hover:bg-gray-50 cursor-pointer text-sm">
                    <input type="checkbox" checked={reportUsers.includes(u)} onChange={() => toggleUser(u)}
                      className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer" />
                    {u}
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="w-full sm:w-48">
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Task Type</label>
            <select 
              value={reportType} 
              onChange={e => setReportType(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Types</option>
              <option value="Customer Change">Customer Change</option>
              <option value="Product Tuning">Product Tuning</option>
            </select>
          </div>

          <div className="relative w-full sm:w-56" ref={statusRef}>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-bold text-gray-500 uppercase">Status</label>
              {reportStatus.length > 0 && <span onClick={() => setReportStatus([])} className="text-[10px] text-blue-600 cursor-pointer hover:underline font-bold">Clear All</span>}
            </div>
            <div 
              className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-sm flex justify-between items-center cursor-pointer"
              onClick={() => setShowStatusDropdown(!showStatusDropdown)}
            >
              <span className="truncate">
                {reportStatus.length === 0 ? 'All Statuses' : `${reportStatus.length} statuses selected`}
              </span>
              <ChevronDown size={14} />
            </div>
            {showStatusDropdown && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {TICKET_STATUSES.map(s => (
                  <label key={s} className="flex items-center px-4 py-2 hover:bg-gray-50 cursor-pointer text-sm">
                    <input type="checkbox" checked={reportStatus.includes(s)} onChange={() => toggleStatus(s)}
                      className="mr-2 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer" />
                    {s}
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-end pb-0.5 gap-2">
            <button 
              onClick={() => {
                setAppliedFilters({ versions: [...reportVersions], developers: [...reportDevelopers], users: [...reportUsers], type: reportType, statuses: [...reportStatus], isApplied: true });
                setShowVersionDropdown(false);
                setShowDeveloperDropdown(false);
                setShowStatusDropdown(false);
                setShowUserDropdown(false);
                setSelectedTickets([]);
              }}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition shadow-sm"
            >
              Show Results
            </button>
            <button 
              onClick={() => { 
                setReportVersions([]); setReportDevelopers([]); setReportUsers([]); setReportType(''); setReportStatus([]); 
                setAppliedFilters({ versions: [], developers: [], users: [], type: '', statuses: [], isApplied: false });
                setSelectedTickets([]);
              }}
              className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition shadow-sm"
            >
              Clear Filters
            </button>
        {canTriage && detailedReportData.some(t => selectedTickets.includes(t.TicketNo) && t.Status === 'Unassigned') && (
          <button
            onClick={() => {
              setUpdateTargets(detailedReportData.filter(t => selectedTickets.includes(t.TicketNo) && t.Status === 'Unassigned'));
              setEditDev(''); setEditVer('');
              setUpdateModalOpen(true);
            }}
            className="px-4 py-2 text-sm font-medium text-white bg-violet-600 hover:bg-violet-700 rounded-lg transition shadow-sm flex items-center gap-1.5"
          >
            <Edit size={16} /> Tag to Release ({detailedReportData.filter(t => selectedTickets.includes(t.TicketNo) && t.Status === 'Unassigned').length})
            </button>
        )}
        <button
          onClick={handleExportCSV}
          disabled={detailedReportData.length === 0}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition shadow-sm flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Download size={16} /> Export CSV
        </button>
        <button
          onClick={handleExportPDF}
          disabled={detailedReportData.length === 0}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition shadow-sm flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Printer size={16} /> Export PDF
        </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto -mx-4 md:mx-0 border border-gray-100 rounded-lg">
          <table className="w-full min-w-[800px]">
            <thead className="bg-gray-50">
              <tr className="border-b border-gray-200">
                {[
                  { key: 'Select', label: '', isCheck: true, noSort: true },
                  { key: 'VersionReleaseNo', label: 'Version' },
                  { key: 'Developer', label: 'Developer' },
                  { key: 'User', label: 'Created By' },
                  { key: 'CRType', label: 'Type' },
                  { key: 'TicketNo', label: 'Ticket No' },
                  { key: 'Client', label: 'Client' },
                  { key: 'Description', label: 'Task Description', noSort: true },
                  { key: 'Status', label: 'Status', noSort: true },
                  ...(canTriage ? [{ key: 'Action', label: 'Action', noSort: true }] : []),
                ].map(col => (
                  <th 
                    key={col.key} 
                    className={`px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider ${col.noSort ? '' : 'cursor-pointer hover:bg-gray-200'} group ${col.isCheck ? 'w-10' : ''}`}
                    onClick={() => !col.noSort && handleSort(col.key)}
                  >
                    {col.isCheck ? (
                      <input 
                        type="checkbox" 
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                        checked={detailedReportData.length > 0 && selectedTickets.length === detailedReportData.length}
                        onChange={e => setSelectedTickets(e.target.checked ? detailedReportData.map(t => t.TicketNo) : [])}
                      />
                    ) : (
                      <div className="flex items-center gap-1 select-none">
                        {col.label}
                        {!col.noSort && (
                          <span className="text-gray-400">
                            {sortConfig.field === col.key ? (sortConfig.direction === 'asc' ? <ChevronUp size={14} className="text-blue-600" /> : <ChevronDown size={14} className="text-blue-600" />) : <ChevronDown size={14} className="opacity-0 group-hover:opacity-50" />}
                          </span>
                        )}
                      </div>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {detailedReportData.map(t => (
                <tr key={t.TicketNo} className="hover:bg-gray-50/50">
                  <td className="px-4 py-3">
                    <input 
                      type="checkbox" 
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                      checked={selectedTickets.includes(t.TicketNo)}
                      onChange={e => {
                        if (e.target.checked) setSelectedTickets(prev => [...prev, t.TicketNo]);
                        else setSelectedTickets(prev => prev.filter(id => id !== t.TicketNo));
                      }}
                    />
                  </td>
                  <td className="px-4 py-3 text-sm font-medium">{t.VersionReleaseNo || <span className="text-gray-400 italic">Unassigned</span>}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{t.Developer || <span className="text-gray-400 italic">Unassigned</span>}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{t.User || <span className="text-gray-400 italic">Unknown</span>}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{t.CRType}</td>
                  <td className="px-4 py-3 text-sm font-bold text-blue-600">{t.TicketNo}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{t.Client}</td>
                  <td className="px-4 py-3 text-sm text-gray-600 max-w-[300px] truncate" title={t.Description}>{t.Description}</td>
                  <td className="px-4 py-3 text-sm"><StatusBadge status={t.Status} /></td>
                  {canTriage && (
                    <td className="px-4 py-3 text-sm">
                      {t.Status === 'Unassigned' ? (
                        <button onClick={() => {
                          setUpdateTargets([t]);
                          setEditDev(''); setEditVer('');
                          setUpdateModalOpen(true);
                        }} className="text-blue-600 hover:text-blue-800 flex items-center gap-1.5 bg-blue-50 hover:bg-blue-100 px-2.5 py-1.5 rounded-lg transition font-medium whitespace-nowrap" title="Tag to Release">
                          <Edit size={14} /> Tag to Release
                        </button>
                      ) : <span className="text-gray-400 text-xs italic">Use ticket detail page</span>}
                    </td>
                  )}
                </tr>
              ))}
              {detailedReportData.length === 0 && (
                <tr>
                  <td colSpan={canTriage ? 10 : 9} className="px-4 py-8 text-center text-gray-400">
                    {!appliedFilters.isApplied 
                      ? 'Select filters and click "Show Results" to view tickets' 
                      : (!hasAppliedFilters)
                        ? 'Please select at least one filter criteria to view tickets'
                        : 'No tickets found matching the selected filters'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Quick Update Modal Overlay */}
        {updateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setUpdateModalOpen(false)} />
            <div className="relative z-10 bg-white rounded-xl shadow-2xl p-6 w-full max-w-md animate-fade-in">
              <div className="flex justify-between items-center mb-4 border-b pb-3">
                <h2 className="text-lg font-bold text-gray-800">
                  {updateTargets.length > 1 ? `Tag ${updateTargets.length} Tickets to Release` : `Tag ${updateTargets[0]?.TicketNo} to Release`}
                </h2>
                <button onClick={() => setUpdateModalOpen(false)} className="text-gray-400 hover:text-gray-600 transition p-1"><X size={20} /></button>
              </div>
              <p className="text-xs text-gray-500 -mt-2 mb-4">Only Unassigned tickets can be tagged here. Later pipeline stages are managed from each ticket's detail page.</p>
              <div className="space-y-4 text-sm">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Release</label>
                  <select value={editVer} onChange={e => setEditVer(e.target.value)} className="w-full px-3 py-2 border rounded-lg bg-gray-50 outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">-- Select Release --</option>
                    {safeArr(masterData?.releases).filter(r => ['Planning', 'Active'].includes(r.status) && (!r.plannedDevFreezeDate || r.plannedDevFreezeDate >= toISODate(new Date()))).map(r => (
                      <option key={r.id} value={r.id}>{r.name} ({r.releaseType})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Developer (optional)</label>
                  <select value={editDev} onChange={e => setEditDev(e.target.value)} className="w-full px-3 py-2 border rounded-lg bg-gray-50 outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="">Leave Unassigned</option>
                    {safeArr(masterData?.developers).map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex gap-2 mt-6 pt-4 border-t border-gray-100">
                <button onClick={() => setUpdateModalOpen(false)} className="flex-1 py-2 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition font-medium">Cancel</button>
                <button onClick={handleUpdateTicket} disabled={isUpdating} className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50 flex items-center justify-center">
                  {isUpdating ? <span className="loader !w-4 !h-4 !border-2" /> : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}


/* ========== USERS PAGE ========== */
export function UsersPage() {
  const { allUsers } = useStore();
  return (
    <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
      <h3 className="text-base font-semibold mb-4">All Users</h3>
      <div className="overflow-x-auto -mx-4 md:mx-0">
        <table className="w-full min-w-[600px]">
          <thead><tr className="border-b border-gray-100">
            {['User', 'Type', 'Email', 'Phone', 'Registered'].map(h =>
              <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-gray-50">
            {allUsers.map(u => (
              <tr key={u.User} className="hover:bg-gray-50/50">
                <td className="px-4 py-3 font-medium text-sm">{u.User}</td>
                <td className="px-4 py-3"><span className="bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-full text-xs font-semibold">{u.UserType}</span></td>
                <td className="px-4 py-3 text-sm text-gray-500">{u.Email || '—'}</td>
                <td className="px-4 py-3 text-sm text-gray-500">{u.Phone || '—'}</td>
                <td className="px-4 py-3 text-sm">{u.hasPassword ? <span className="text-emerald-600 font-medium">✓ Yes</span> : <span className="text-gray-300">No</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ========== LEAVE REPORT PAGE (HR & Admin) ========== */
export function LeaveReportPage() {
  const { developerLogs, masterData, currentUser, callApi, refreshData, showToast } = useStore();
  const canApproveLeave = currentUser?.UserType === 'Admin' || currentUser?.UserType === 'Team Lead';
  const [monthFilter, setMonthFilter] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [devFilter, setDevFilter] = useState('');

  const leaves = useMemo(() => {
    let all = developerLogs.filter(l => l.TicketNo === 'LEAVE');
    if (currentUser?.UserType === 'HR') all = all.filter(l => l.Status === 'Approved');
    return all;
  }, [developerLogs, currentUser]);
  
  const filteredLeaves = useMemo(() => {
    return leaves.filter(l => {
      const startStr = l.ScheduledStart?.split('T')[0] || '';
      const endStr = l.ScheduledEnd?.split('T')[0] || startStr;
      const matchMonth = startStr.startsWith(monthFilter) || endStr.startsWith(monthFilter) || (startStr < `${monthFilter}-01` && endStr >= `${monthFilter}-01`);
      const matchDev = !devFilter || l.Developer === devFilter;
      return matchMonth && matchDev;
    }).sort((a, b) => (b.ScheduledStart || '').localeCompare(a.ScheduledStart || ''));
  }, [leaves, monthFilter, devFilter]);

  const stats = useMemo(() => {
    let full = 0, partial = 0, personal = 0, medical = 0, duty = 0;
    filteredLeaves.forEach(l => {
      const notes = l.Notes || '';
      if (notes.includes('Type: Full Day')) full++;
      else if (notes.includes('Type: Partial')) partial++;
      
      if (notes.includes('Category: Personal')) personal++;
      else if (notes.includes('Category: Medical')) medical++;
      else if (notes.includes('Category: Duty')) duty++;
    });
    return { total: filteredLeaves.length, full, partial, personal, medical, duty };
  }, [filteredLeaves]);

  const handleApprove = async (logId: number | string) => {
    const leave = filteredLeaves.find(l => (l.LogID || (l as any).logId || (l as any).LogId) === logId);
    if (!leave) return;

    const r = await callApi('updateSchedule', { logId, status: 'Approved' });
    if (r.success) {
      showToast('Leave Approved');
      refreshData();
      callApi('sendEmailNotification', {
        type: 'leaveStatusChange',
        developer: leave.Developer,
        leaveDate: leave.ScheduledStart?.split('T')[0],
        leaveEndDate: leave.ScheduledEnd?.split('T')[0],
        newStatus: 'Approved'
      });
    } else showToast('Failed to approve leave', 'error');
  };

  const handleReject = async (logId: number | string) => {
    const leave = filteredLeaves.find(l => (l.LogID || (l as any).logId || (l as any).LogId) === logId);
    if (!leave) return;

    const r = await callApi('updateSchedule', { logId, status: 'Rejected' });
    if (r.success) {
      showToast('Leave Rejected');
      refreshData();
      callApi('sendEmailNotification', { type: 'leaveStatusChange', developer: leave.Developer, leaveDate: leave.ScheduledStart?.split('T')[0], leaveEndDate: leave.ScheduledEnd?.split('T')[0], newStatus: 'Rejected' });
    } else showToast('Failed to reject leave', 'error');
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        {[
          { label: 'Total Leaves', value: stats.total, color: 'text-gray-800' },
          { label: 'Full Day', value: stats.full, color: 'text-blue-600' },
          { label: 'Partial', value: stats.partial, color: 'text-orange-600' },
          { label: 'Personal', value: stats.personal, color: 'text-purple-600' },
          { label: 'Medical', value: stats.medical, color: 'text-red-600' },
          { label: 'Duty', value: stats.duty, color: 'text-emerald-600' }
        ].map((s, i) => (
          <div key={i} className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 text-center">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{s.label}</p>
            <p className={`text-2xl font-black mt-1 ${s.color}`}>{s.value}</p>
          </div>
        ))}
      </div>
      <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h3 className="text-lg font-bold text-gray-800">Leave Details</h3>
          <div className="flex gap-3">
            <input type="month" value={monthFilter} onChange={e => setMonthFilter(e.target.value)} className="px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" />
            <select value={devFilter} onChange={e => setDevFilter(e.target.value)} className="px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">All Employees</option>
              {safeArr(masterData?.developers).map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left">
            <thead className="bg-gray-50 border-b border-gray-100 text-xs text-gray-500 uppercase font-semibold">
              <tr>
                <th className="p-3">Date</th><th className="p-3">Employee</th><th className="p-3">Type</th>
                <th className="p-3">Category</th><th className="p-3">Reason</th><th className="p-3">Status</th>
                {canApproveLeave && <th className="p-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredLeaves.map((l, i) => {
                const match = (l.Notes || '').match(/\[LEAVE\] Type: (.*?) \| Category: (.*?) \| Reason: (.*)/);
                const type = match ? match[1] : 'Full Day';
                const cat = match ? match[2] : 'Personal';
                const reason = match ? match[3] : l.Notes;
                const isApproved = l.Status === 'Approved';
                const isRejected = l.Status === 'Rejected';
                const logId = l.LogID || (l as any).logId || (l as any).LogId;
                const startStr = l.ScheduledStart?.split('T')[0] || '';
                const endStr = l.ScheduledEnd?.split('T')[0] || startStr;
                return (
                  <tr key={i} className="hover:bg-gray-50/50">
                    <td className="p-3 text-sm font-medium">{endStr && endStr !== startStr ? `${startStr} to ${endStr}` : startStr}</td>
                    <td className="p-3 text-sm font-bold text-blue-600">{l.Developer}</td>
                    <td className="p-3 text-sm"><span className={`px-2 py-0.5 rounded-full text-xs font-bold ${type === 'Full Day' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'}`}>{type}</span></td>
                    <td className="p-3 text-sm"><span className={`px-2 py-0.5 rounded-full text-xs font-bold ${cat === 'Personal' ? 'bg-purple-100 text-purple-700' : cat === 'Medical' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>{cat}</span></td>
                    <td className="p-3 text-sm text-gray-600 truncate max-w-[200px]" title={reason}>{reason}</td>
                    <td className="p-3 text-sm">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${isApproved ? 'bg-emerald-100 text-emerald-700' : isRejected ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {l.Status || 'Pending'}
                      </span>
                    </td>
                    {canApproveLeave && (
                      <td className="p-3 text-right">
                        {l.Status !== 'Approved' && (
                          <button onClick={() => handleApprove(logId)} className="text-emerald-600 bg-emerald-50 hover:bg-emerald-100 px-2 py-1 rounded text-xs font-semibold transition mr-2">Approve</button>
                        )}
                        {l.Status !== 'Rejected' && (
                          <button onClick={() => handleReject(logId)} className="text-red-600 bg-red-50 hover:bg-red-100 px-2 py-1 rounded text-xs font-semibold transition">Reject</button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
              {filteredLeaves.length === 0 && <tr><td colSpan={canApproveLeave ? 7 : 6} className="p-6 text-center text-gray-400">No leaves found for selected filters</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* ========== WORKLOAD FORECASTING (Admin only) ========== */
const CONSUMED_STATUSES = ['Scheduled', 'Under Development', 'Hold', 'Development Testing In Progress', 'Code Review & Merge', 'Development Completed', 'Under Testing', 'Testing Completed'];

export function WorkloadForecastPage() {
  const { masterData, currentUser, callApi, showToast, appSettings } = useStore();
  const canEditEffort = currentUser?.UserType === 'Admin' || currentUser?.UserType === 'Team Lead';

  const activeReleases = useMemo(() => safeArr(masterData?.releases).filter(r => ['Planning', 'Active'].includes(r.status)), [masterData]);

  const [releaseId, setReleaseId] = useState<string>('');
  useEffect(() => {
    if (!releaseId && activeReleases.length > 0) {
      const firstActive = activeReleases.find(r => r.status === 'Active') || activeReleases[0];
      setReleaseId(String(firstActive.id));
    }
  }, [activeReleases, releaseId]);

  const [detail, setDetail] = useState<{ release: any; tickets: any[]; effort: { Developer: string; AvailableDays: number }[] } | null>(null);
  const [otherDetails, setOtherDetails] = useState<Record<string, { release: any; tickets: any[] }>>({});
  const [loading, setLoading] = useState(false);
  const [effortDrafts, setEffortDrafts] = useState<Record<string, string>>({});
  const [savingEffort, setSavingEffort] = useState(false);

  const loadDetail = async (id: string) => {
    if (!id) return;
    setLoading(true);
    const r = await callApi('getRelease', { id });
    if (r.success) {
      setDetail(r);
      const drafts: Record<string, string> = {};
      safeArr(masterData?.developers).forEach(dev => {
        const row = r.effort.find((e: any) => e.Developer === dev);
        drafts[dev] = String(row?.AvailableDays ?? 0);
      });
      setEffortDrafts(drafts);
    }

    const others = activeReleases.filter(r2 => String(r2.id) !== String(id));
    const otherResults: Record<string, { release: any; tickets: any[] }> = {};
    await Promise.all(others.map(async r2 => {
      const rr = await callApi('getRelease', { id: r2.id });
      if (rr.success) otherResults[String(r2.id)] = { release: rr.release, tickets: rr.tickets };
    }));
    setOtherDetails(otherResults);
    setLoading(false);
  };

  useEffect(() => { if (releaseId) loadDetail(releaseId); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [releaseId]);

  const hoursPerDay = Number(appSettings?.work_hours_per_day) || 8;

  const forecast = useMemo(() => {
    if (!detail) return [];
    return safeArr(masterData?.developers).map(dev => {
      const devTickets = detail.tickets.filter(t => t.Developer === dev);
      const availableDays = Number(effortDrafts[dev] ?? 0);
      const notEstimatedCount = devTickets.filter(t => t.Status === 'Not Estimated').length;
      const neededHours = devTickets.filter(t => t.Status === 'Estimated').reduce((s, t) => s + (Number(t.EstimatedHours) || 0), 0);
      const scheduledHours = devTickets.filter(t => CONSUMED_STATUSES.includes(t.Status)).reduce((s, t) => s + (Number(t.EstimatedHours) || 0), 0);
      const scheduledDays = parseFloat((scheduledHours / hoursPerDay).toFixed(1));
      const neededDays = parseFloat((neededHours / hoursPerDay).toFixed(1));
      const freeOrCrossedDays = parseFloat((availableDays - scheduledDays).toFixed(1));

      const otherCommitments = Object.entries(otherDetails).map(([, o]) => {
        const hrs = o.tickets.filter(t => t.Developer === dev && CONSUMED_STATUSES.includes(t.Status)).reduce((s, t) => s + (Number(t.EstimatedHours) || 0), 0);
        return { name: o.release.name, days: parseFloat((hrs / hoursPerDay).toFixed(1)) };
      }).filter(c => c.days > 0);

      return { dev, availableDays, notEstimatedCount, neededDays, scheduledDays, freeOrCrossedDays, otherCommitments };
    });
  }, [detail, masterData, effortDrafts, hoursPerDay, otherDetails]);

  const saveEffort = async () => {
    setSavingEffort(true);
    const entries = safeArr(masterData?.developers).map(dev => ({ developer: dev, availableDays: Number(effortDrafts[dev]) || 0 }));
    const r = await callApi('updateReleaseEffort', { id: releaseId, entries });
    if (r.success) showToast('Effort days saved.');
    else showToast(r.error || 'Failed to save effort days', 'error');
    setSavingEffort(false);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <h3 className="text-lg font-bold text-gray-800">Workload Forecast</h3>
          <select value={releaseId} onChange={e => setReleaseId(e.target.value)} className="px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500">
            {activeReleases.length === 0 && <option value="">No active releases</option>}
            {activeReleases.map(r => <option key={r.id} value={r.id}>{r.name} ({r.releaseType})</option>)}
          </select>
        </div>

        {loading && <p className="text-sm text-gray-400">Loading...</p>}

        {!loading && detail && (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left">
              <thead className="bg-gray-50 border-b border-gray-100 text-xs text-gray-500 uppercase font-semibold">
                <tr>
                  <th className="p-3">Developer</th>
                  <th className="p-3">Available Days</th>
                  <th className="p-3">Scheduled Days</th>
                  <th className="p-3">Not Estimated</th>
                  <th className="p-3">Needed Days (Estimated, not scheduled)</th>
                  <th className="p-3">Free / Crossed</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {forecast.map(f => (
                  <tr key={f.dev} className="hover:bg-gray-50/50 align-top">
                    <td className="p-3 text-sm font-bold text-blue-600">{f.dev}</td>
                    <td className="p-3 text-sm">
                      {canEditEffort ? (
                        <input type="number" min={0} step={0.5} value={effortDrafts[f.dev] ?? ''}
                          onChange={e => setEffortDrafts(prev => ({ ...prev, [f.dev]: e.target.value }))}
                          className="w-20 px-2 py-1 border rounded-lg bg-gray-50 outline-none focus:ring-2 focus:ring-blue-500" />
                      ) : f.availableDays}
                    </td>
                    <td className="p-3 text-sm font-medium">{f.scheduledDays}</td>
                    <td className="p-3 text-sm">{f.notEstimatedCount}</td>
                    <td className="p-3 text-sm">{f.neededDays}</td>
                    <td className={`p-3 text-sm font-bold ${f.freeOrCrossedDays < 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                      {f.freeOrCrossedDays}
                      {f.otherCommitments.length > 0 && (
                        <div className="mt-1 text-[11px] font-normal text-gray-400 normal-case">
                          {f.otherCommitments.map(c => `Also ${c.days}d on ${c.name}`).join(' · ')}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {forecast.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-gray-400">No developers found</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {!loading && canEditEffort && detail && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <button onClick={saveEffort} disabled={savingEffort} className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition shadow-sm disabled:opacity-50">
              {savingEffort ? 'Saving...' : 'Save Available Effort Days'}
            </button>
          </div>
        )}

        {!loading && !detail && activeReleases.length === 0 && (
          <p className="text-sm text-gray-400">No Planning/Active release to forecast against.</p>
        )}
      </div>
    </div>
  );
}
