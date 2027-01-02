import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useStore, safeArr } from '../store';
import { StatusBadge } from './Dashboard';
import { TicketActions, ManageTicket } from './TicketActions';
import { TICKET_STATUSES } from '../statusFlow';
import type { Ticket } from '../types';
import {
  Search, PlusCircle, Eye, Paperclip,
  Save, Building2, GitBranch, Upload, ChevronLeft, Pencil, X, Copy, Check,
} from 'lucide-react';

/* ========== ALL TICKETS (Admin) ========== */
export function AllTicketsPage() {
  const { allTickets, masterData, navigate, viewTicket } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [clientFilter, setClientFilter] = useState('');
  const [devFilter, setDevFilter] = useState('');
  const [versionFilter, setVersionFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const filtered = useMemo(() => allTickets.filter(t => {
    const s = search.toLowerCase();
    const ms = !search ||
      (t.TicketNo || '').toLowerCase().includes(s) ||
      (t.Description || '').toLowerCase().includes(s) ||
      (t.Client || '').toLowerCase().includes(s) ||
      (t.RadarTaskId || '').toLowerCase().includes(s);
      
    const matchStatus = !statusFilter || (t.Status || '').trim() === statusFilter.trim();
    const matchClient = !clientFilter || (t.Client || '').trim() === clientFilter.trim();
    const matchDev = !devFilter || (t.Developer || '').trim() === devFilter.trim();
    const matchVer = !versionFilter || (t.VersionReleaseNo || '').trim() === versionFilter.trim();
    const matchType = !typeFilter || (t.CRType || '').trim() === typeFilter.trim();

    return ms && matchStatus && matchClient && matchDev && matchVer && matchType;
  }), [allTickets, search, statusFilter, clientFilter, devFilter, versionFilter, typeFilter]);

  const selCls = 'px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500';

  return (
    <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-5 gap-4">
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="relative flex-1 sm:flex-none">
            <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tickets..."
              className="pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm w-full sm:w-52 outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className={selCls}>
            <option value="">All Statuses</option>
            {TICKET_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={clientFilter} onChange={e => setClientFilter(e.target.value)} className={selCls}>
            <option value="">All Clients</option>
            {safeArr(masterData?.clients).map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={devFilter} onChange={e => setDevFilter(e.target.value)} className={selCls}>
            <option value="">All Developers</option>
            {safeArr(masterData?.developers).map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <select value={versionFilter} onChange={e => setVersionFilter(e.target.value)} className={selCls}>
            <option value="">All Versions</option>
            {safeArr(masterData?.versions).map(v => <option key={v} value={v}>{v}</option>)}
          </select>
          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className={selCls}>
            <option value="">All Types</option>
            {safeArr(masterData?.ticketTypes).map(t => <option key={t.code} value={t.name}>{t.name}</option>)}
          </select>
        </div>
        <button onClick={() => navigate('createTicket')}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium flex items-center gap-1.5 w-full sm:w-auto justify-center shrink-0">
          <PlusCircle size={16} /> New Ticket
        </button>
      </div>
      <div className="overflow-x-auto -mx-4 md:mx-0">
        <table className="w-full min-w-[1000px]">
          <thead><tr className="border-b border-gray-100">
            {['Date', 'Ticket No', 'Client', 'Type', 'Description', 'Version', 'Status', 'Developer', ''].map(h =>
              <th key={h} className={`px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase ${h === 'Description' ? 'hidden md:table-cell' : ''}`}>{h}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-gray-50">
            {filtered.map(t => (
              <tr key={t.TicketNo} className="hover:bg-gray-50/50">
                <td className="px-4 py-3 text-sm text-gray-500 whitespace-nowrap">{t.DateTime?.split(' ')[0]}</td>
                <td className="px-4 py-3 font-semibold text-sm">{t.TicketNo}</td>
                <td className="px-4 py-3 text-sm">{t.Client}</td>
                <td className="px-4 py-3 text-sm">{t.CRType || '—'}</td>
                <td className="px-4 py-3 text-sm text-gray-500 hidden md:table-cell max-w-[200px]">
                  <div className="relative group/tooltip">
                    <div className="truncate cursor-help">{t.Description}</div>
                    <div className="invisible opacity-0 group-hover/tooltip:visible group-hover/tooltip:opacity-100 transition-all absolute z-[60] left-0 bottom-full mb-2 w-max max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg p-3 bg-gray-900 text-gray-50 text-xs rounded-lg shadow-xl whitespace-normal pointer-events-none leading-relaxed">
                      {t.Description}
                      <div className="absolute top-full left-4 border-4 border-transparent border-t-gray-900"></div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs font-semibold">{t.VersionReleaseNo || '—'}</td>
                <td className="px-4 py-3"><StatusBadge status={t.Status} /></td>
                <td className="px-4 py-3 text-sm">{t.Developer || '—'}</td>
                <td className="px-4 py-3"><button onClick={() => viewTicket(t.TicketNo)} className="text-blue-600 hover:text-blue-800"><Eye size={16} /></button></td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={9} className="px-4 py-10 text-center text-gray-400">No tickets found</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ========== ARCHIVED TICKETS ==========
   Old tickets soft-archived in the database cleanup - a separate, on-demand
   lookup rather than part of the live working set, so it fetches its own data
   instead of reading from the allTickets store slice. */
export function ArchivedTicketsPage() {
  const { callApi } = useStore();
  const [search, setSearch] = useState('');
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const runSearch = async () => {
    setLoading(true);
    const r = await callApi('getArchivedTickets', { q: search });
    setLoading(false);
    setSearched(true);
    if (r.success) setTickets(r.tickets || []);
  };

  useEffect(() => { runSearch(); }, []);

  return (
    <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
      <div className="mb-5">
        <h2 className="text-lg font-bold mb-1">Archived Tickets</h2>
        <p className="text-sm text-gray-500 mb-4">Old tickets taken out of the active workflow during the database cleanup. Search by ticket no, client, description, or old release name.</p>
        <div className="flex gap-2">
          <div className="relative flex-1 max-w-md">
            <Search size={16} className="absolute left-3 top-2.5 text-gray-400" />
            <input value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => e.key === 'Enter' && runSearch()}
              placeholder="Search archived tickets..."
              className="pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm w-full outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <button onClick={runSearch} disabled={loading}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm font-medium disabled:opacity-50">
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
      </div>
      <div className="overflow-x-auto -mx-4 md:mx-0">
        <table className="w-full min-w-[900px]">
          <thead><tr className="border-b border-gray-100">
            {['Ticket No', 'Client', 'Description', 'Old Version', 'Status', 'Developer', 'Archived On'].map(h =>
              <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase">{h}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-gray-50">
            {tickets.map(t => (
              <tr key={t.TicketNo} className="hover:bg-gray-50/50">
                <td className="px-4 py-3 font-semibold text-sm">{t.TicketNo}</td>
                <td className="px-4 py-3 text-sm">{t.Client}</td>
                <td className="px-4 py-3 text-sm text-gray-500 max-w-[260px]">
                  <div className="relative group/tooltip">
                    <div className="truncate cursor-help">{t.Description}</div>
                    <div className="invisible opacity-0 group-hover/tooltip:visible group-hover/tooltip:opacity-100 transition-all absolute z-[60] left-0 bottom-full mb-2 w-max max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg p-3 bg-gray-900 text-gray-50 text-xs rounded-lg shadow-xl whitespace-normal pointer-events-none leading-relaxed">
                      {t.Description}
                      <div className="absolute top-full left-4 border-4 border-transparent border-t-gray-900"></div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-xs font-semibold">{t.VersionReleaseNo || '—'}</td>
                <td className="px-4 py-3"><StatusBadge status={t.Status} /></td>
                <td className="px-4 py-3 text-sm">{t.Developer || '—'}</td>
                <td className="px-4 py-3 text-sm text-gray-500 whitespace-nowrap">{t.ArchivedAt ? String(t.ArchivedAt).split('T')[0] : '—'}</td>
              </tr>
            ))}
            {searched && !loading && tickets.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-gray-400">No archived tickets found</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ========== AI IMPROVE (grammar fix + professional rewrite, used on both the
   Create Ticket description field and the ticket-description edit box) ========== */
function AiImproveButton({ text, onAccept }: { text: string; onAccept: (improved: string) => void }) {
  const { callApi, showToast } = useStore();
  const [loading, setLoading] = useState(false);
  const [suggestion, setSuggestion] = useState<string | null>(null);

  const run = async () => {
    if (!text.trim()) return;
    setLoading(true);
    const r = await callApi('improveText', { text });
    setLoading(false);
    if (r.success) {
      setSuggestion(r.improved);
    } else {
      showToast(r.error || 'AI request failed', 'error');
    }
  };

  return (
    <div className="mt-1.5">
      <button type="button" onClick={run} disabled={loading || !text.trim()}
        className="text-xs font-medium text-violet-600 hover:text-violet-700 disabled:text-gray-300 disabled:cursor-not-allowed">
        {loading ? 'Improving...' : '✨ Improve with AI'}
      </button>
      {suggestion && (
        <div className="mt-2 p-3 bg-violet-50 border border-violet-100 rounded-lg">
          <p className="text-[11px] font-bold text-violet-400 uppercase tracking-wider mb-1">AI Suggestion</p>
          <p className="text-sm whitespace-pre-wrap">{suggestion}</p>
          <div className="flex gap-3 mt-2">
            <button type="button" onClick={() => { onAccept(suggestion); setSuggestion(null); }}
              className="text-xs font-semibold text-violet-700 hover:text-violet-900">Use this</button>
            <button type="button" onClick={() => setSuggestion(null)}
              className="text-xs font-medium text-gray-400 hover:text-gray-600">Dismiss</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ========== CREATE TICKET ========== */
export function CreateTicketPage() {
  const { masterData, currentUser, allUsers, appSettings, callApi, showToast, navigate, refreshData, loadMasterData } = useStore();
  const [client, setClient] = useState('');
  const [clientSearch, setClientSearch] = useState('');
  const [showClients, setShowClients] = useState(false);
  const [payType, setPayType] = useState('');
  const [department, setDepartment] = useState('');
  const [description, setDescription] = useState('');
  const [remarks, setRemarks] = useState('');
  const [ticketType, setTicketType] = useState('');
  const [radarTaskId, setRadarTaskId] = useState('');
  const [createdForUser, setCreatedForUser] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const isAdmin = currentUser?.UserType === 'Admin';
  const supportUsers = useMemo(() => safeArr(allUsers).filter(u => u.UserType === 'Support Staff'), [allUsers]);
  const creationDisabled = currentUser?.UserType === 'Support Staff' && appSettings.allow_support_create_ticket === 'false';

  const filteredClients = useMemo(() =>
    safeArr(masterData?.clients).filter(c => String(c).toLowerCase().includes(clientSearch.toLowerCase())),
    [masterData?.clients, clientSearch]);

  const exactMatch = useMemo(() => 
    safeArr(masterData?.clients).some(c => String(c).toLowerCase() === clientSearch.trim().toLowerCase()),
    [masterData?.clients, clientSearch]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setShowClients(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const selectClient = (name: string) => {
    setClient(name); setClientSearch(name); setShowClients(false);
    if (name === 'F5') { setPayType('Unpaid'); setDepartment('Product Tuning'); }
    else { setPayType(''); setDepartment(''); }
  };

  const handleAddNewClient = async (newClient: string) => {
    setSubmitting(true);
    const r = await callApi('createMasterEntry', { type: 'clients', name: newClient });
    if (r.success) {
      showToast('Client added successfully');
      await loadMasterData();
      selectClient(newClient);
    } else {
      showToast(r.error || 'Failed to add client', 'error');
    }
    setSubmitting(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) { showToast('Please select a client', 'error'); return; }
    if (!ticketType) { showToast('Please select a ticket type', 'error'); return; }
    if (isAdmin && !createdForUser) { showToast('Please select the support user this ticket belongs to', 'error'); return; }
    setSubmitting(true);
    const r = await callApi('createTicket', {
      client, payType, department, description, remarks,
      ticketType, radarTaskId: radarTaskId.trim() || undefined,
      createdForUser: isAdmin ? createdForUser : undefined,
    });
    if (r.success) {
      const createdTicketNo = r.ticket?.ticket_no;
      showToast(`Ticket ${createdTicketNo} created successfully!`);
      await refreshData();
      await callApi('sendEmailNotification', { type: 'newTicket', ticketNo: createdTicketNo, client, description, createdBy: isAdmin ? createdForUser : currentUser?.User, payType, department });
      navigate('dashboard');
    } else { showToast(r.error || 'Failed to create ticket', 'error'); }
    setSubmitting(false);
  };

  const inputCls = 'w-full px-4 py-2.5 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition';

  if (creationDisabled) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl p-6 md:p-8 shadow-sm border border-gray-100 text-center">
          <h2 className="text-xl font-bold mb-2">Create New Ticket</h2>
          <p className="text-gray-500">Ticket creation has been disabled by the admin. Please contact an administrator.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-xl p-6 md:p-8 shadow-sm border border-gray-100">
        <h2 className="text-xl font-bold mb-6">Create New Ticket</h2>
        <form onSubmit={handleSubmit} className="space-y-5">
          {isAdmin && (
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Support User (Ticket Owner) *</label>
              <select value={createdForUser} onChange={e => setCreatedForUser(e.target.value)} className={`${inputCls} bg-white`} required>
                <option value="">Select support user...</option>
                {supportUsers.map(u => <option key={u.User} value={u.User}>{u.User}</option>)}
              </select></div>
          )}
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Ticket Type *</label>
            <select value={ticketType} onChange={e => setTicketType(e.target.value)} className={`${inputCls} bg-white`} required>
              <option value="">Select ticket type...</option>
              {safeArr(masterData?.ticketTypes).map(t => <option key={t.code} value={t.code}>{t.code} - {t.name}</option>)}
            </select></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Radar Task ID</label>
            <input value={radarTaskId} onChange={e => setRadarTaskId(e.target.value)} className={inputCls} placeholder="Optional reference ID from Radar" /></div>
          <div ref={wrapperRef} className="relative">
            <label className="block text-sm font-medium text-gray-700 mb-1">Client *</label>
            <input value={clientSearch} onChange={e => { setClientSearch(e.target.value); setShowClients(true); if (client) { setClient(''); setPayType(''); setDepartment(''); } }}
              onFocus={() => setShowClients(true)} className={inputCls} placeholder="Search or select client..." required />
            {showClients && (
              <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl max-h-52 overflow-y-auto">
                {filteredClients.map(c => (
                  <button key={c} type="button" onClick={() => selectClient(c)}
                    className="w-full text-left px-4 py-2.5 hover:bg-blue-50 text-sm transition">{c}</button>
                ))}
                {clientSearch.trim() && !exactMatch && (
                  <button type="button" onClick={() => handleAddNewClient(clientSearch.trim())}
                    className="w-full text-left px-4 py-2.5 text-blue-600 bg-blue-50 hover:bg-blue-100 text-sm font-medium transition border-t border-blue-100">
                    + Add "{clientSearch.trim()}"
                  </button>
                )}
                {filteredClients.length === 0 && !clientSearch.trim() && <p className="p-3 text-center text-gray-400 text-sm">No clients found</p>}
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Pay Type {client === 'F5' ? '(Auto)' : '*'}</label>
              <select value={payType} onChange={e => setPayType(e.target.value)} disabled={client === 'F5'}
                className={`${inputCls} bg-white ${client === 'F5' ? 'bg-gray-50 text-gray-500' : ''}`} required>
                <option value="">Select Pay Type</option><option value="Paid">Paid</option><option value="Unpaid">Unpaid</option>
              </select></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Department {client === 'F5' ? '(Auto)' : '*'}</label>
              <select value={department} onChange={e => setDepartment(e.target.value)} disabled={client === 'F5'}
                className={`${inputCls} bg-white ${client === 'F5' ? 'bg-gray-50 text-gray-500' : ''}`} required>
                <option value="">Select Department</option><option value="Support">Support</option>
                <option value="Implementation">Implementation</option><option value="Product Tuning">Product Tuning</option>
                <option value="Sales">Sales</option>
              </select></div>
          </div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
            <textarea value={description} onChange={e => setDescription(e.target.value)} className={inputCls} rows={4} placeholder="Describe the change request..." required />
            <AiImproveButton text={description} onAccept={setDescription} /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
            <textarea value={remarks} onChange={e => setRemarks(e.target.value)} className={inputCls} rows={2} placeholder="Additional remarks..." /></div>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button type="submit" disabled={submitting}
              className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition flex items-center justify-center gap-2 disabled:opacity-50">
              {submitting ? <span className="loader !w-5 !h-5 !border-2" /> : <><PlusCircle size={18} /> Create Ticket</>}
            </button>
            <button type="button" onClick={() => navigate('dashboard')}
              className="px-6 py-3 border border-gray-200 rounded-xl hover:bg-gray-50 transition">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ========== TICKET DETAIL ========== */
export function TicketDetailPage() {
  const { allTickets, developerLogs, allComments, allFiles, selectedTicketNo,
    navigate, refreshData, openModal, currentUser, callApi, showToast } = useStore();
  const [tab, setTab] = useState<'logs' | 'comments' | 'files'>('logs');
  const [editingDescription, setEditingDescription] = useState(false);
  const [descriptionDraft, setDescriptionDraft] = useState('');
  const [savingDescription, setSavingDescription] = useState(false);
  const [copied, setCopied] = useState(false);

  const ticket = useMemo(() => allTickets.find(t => t.TicketNo === selectedTicketNo), [allTickets, selectedTicketNo]);
  const logs = useMemo(() => developerLogs.filter(l => l.TicketNo === selectedTicketNo), [developerLogs, selectedTicketNo]);
  const comments = useMemo(() => allComments.filter(c => c.TicketNo === selectedTicketNo), [allComments, selectedTicketNo]);
  const files = useMemo(() => allFiles.filter(f => f.TicketNo === selectedTicketNo), [allFiles, selectedTicketNo]);

  const canEditDescription = ['Admin', 'Team Lead', 'Delivery Manager'].includes(currentUser?.UserType || '');

  const saveDescription = async () => {
    if (!ticket || !descriptionDraft.trim()) return;
    setSavingDescription(true);
    const r = await callApi('editTicketDescription', { ticketNo: ticket.TicketNo, description: descriptionDraft.trim() });
    setSavingDescription(false);
    if (r.success) {
      showToast('Description updated!');
      setEditingDescription(false);
      await refreshData();
    } else {
      showToast(r.error || 'Failed to update description', 'error');
    }
  };

  if (!ticket) return (
    <div className="text-center py-20">
      <p className="text-gray-400 mb-4">Ticket not found</p>
      <button onClick={() => navigate('dashboard')} className="text-blue-600 hover:underline">Go to Dashboard</button>
    </div>
  );

  const infoItem = (label: string, value: string) => (
    <div><p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">{label}</p><p className="font-medium text-sm mt-0.5">{value || '—'}</p></div>
  );

  const copyTicketDetails = async () => {
    const text = [
      `Ticket Ref# : ${ticket.TicketNo}`,
      `RADAR TASK  : ${ticket.RadarTaskId || '-'}`,
      `Developer   : ${ticket.Developer || '-'}`,
      `Tagged Ver  : ${ticket.VersionReleaseNo || '-'}`,
    ].join('\n');
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <button onClick={() => navigate('dashboard')} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition">
        <ChevronLeft size={16} /> Back to Dashboard
      </button>
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex flex-col sm:flex-row justify-between items-start gap-3 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold">{ticket.TicketNo}</h2>
              <button onClick={copyTicketDetails} title="Copy ticket details"
                className="text-gray-400 hover:text-blue-600 transition">
                {copied ? <Check size={16} className="text-green-600" /> : <Copy size={16} />}
              </button>
            </div>
            <StatusBadge status={ticket.Status} />
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm mb-6">
          {infoItem('Created By', ticket.User)}
          {infoItem('Date', ticket.DateTime)}
          {infoItem('Client', ticket.Client)}
          {infoItem('CR Type', ticket.CRType)}
          {infoItem('Ticket Type', ticket.TicketType || '—')}
          {infoItem('Radar Task ID', ticket.RadarTaskId || '—')}
          {infoItem('Pay Type', ticket.PayType)}
          {infoItem('Department', ticket.Department)}
          {infoItem('Version', ticket.VersionReleaseNo || 'Not assigned')}
          {infoItem('Developer', ticket.Developer || 'Not assigned')}
          {infoItem('Tester', ticket.Tester || 'Not assigned')}
          {infoItem('Testing Round', ticket.TestingRound ? String(ticket.TestingRound) : '—')}
          {ticket.OverallTestResult && infoItem('Last Test Result', ticket.OverallTestResult)}
          {ticket.TestingNotes && infoItem('Testing Notes', ticket.TestingNotes)}
        </div>
        <div className="mb-6">
          <div className="flex items-center justify-between mb-1">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Description</p>
            {canEditDescription && !editingDescription && (
              <button onClick={() => { setDescriptionDraft(ticket.Description); setEditingDescription(true); }}
                className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                <Pencil size={12} /> Edit
              </button>
            )}
          </div>
          {editingDescription ? (
            <div className="space-y-2">
              <textarea value={descriptionDraft} onChange={e => setDescriptionDraft(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500" rows={4} />
              <AiImproveButton text={descriptionDraft} onAccept={setDescriptionDraft} />
              <div className="flex gap-2">
                <button disabled={savingDescription || !descriptionDraft.trim()} onClick={saveDescription}
                  className="bg-blue-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1">
                  <Save size={14} /> {savingDescription ? 'Saving...' : 'Save'}
                </button>
                <button disabled={savingDescription} onClick={() => setEditingDescription(false)}
                  className="bg-gray-100 text-gray-700 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-gray-200 flex items-center gap-1">
                  <X size={14} /> Cancel
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm whitespace-pre-wrap bg-gray-50 p-3 rounded-lg">{ticket.Description}</p>
          )}
        </div>
        {ticket.Remarks && (
          <div className="mb-6">
            <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">Remarks</p>
            <p className="text-sm bg-gray-50 p-3 rounded-lg">{ticket.Remarks}</p>
          </div>
        )}

        {/* Tabs */}
        <div className="border-t pt-4">
          <div className="flex border-b mb-4 gap-1 overflow-x-auto">
            {(['logs', 'comments', 'files'] as const).map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`px-4 py-2 text-sm font-medium whitespace-nowrap border-b-2 transition ${
                  tab === t ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}>
                {t === 'logs' ? `Work Log` : t === 'comments' ? `Comments (${comments.length})` : `Files (${files.length})`}
              </button>
            ))}
          </div>

          {tab === 'logs' && (
            <div className="space-y-2">
              {logs.length === 0 ? <p className="text-gray-400 text-sm text-center py-6">No work logged yet</p> :
                logs.map(l => (
                  <div key={l.LogID} className="bg-gray-50 p-3 rounded-lg">
                    <div className="flex justify-between text-sm"><span className="font-medium">{l.Date}</span><span className="text-blue-600 font-semibold">{l.ActualHours}h</span></div>
                    <p className="text-sm text-gray-600 mt-1">{l.Notes || ''}</p>
                    <StatusBadge status={l.Status || 'General'} />
                  </div>
                ))}
            </div>
          )}

          {tab === 'comments' && (
            <div className="space-y-3">
              {comments.length === 0 ? <p className="text-gray-400 text-sm text-center py-6">No comments yet</p> :
                comments.map(c => (
                  <div key={c.CommentID} className="bg-gray-50 p-3 rounded-lg">
                    <div className="flex justify-between text-xs text-gray-500 mb-1"><span className="font-semibold">{c.User}</span><span>{c.DateTime}</span></div>
                    <p className="text-sm">{c.Comment}</p>
                  </div>
                ))}
              <button onClick={() => openModal('comment', { ticketNo: ticket.TicketNo })}
                className="w-full py-2.5 border-2 border-dashed border-gray-200 rounded-lg text-gray-500 hover:border-gray-300 text-sm flex items-center justify-center gap-1.5 transition">
                <PlusCircle size={14} /> Add Comment
              </button>
            </div>
          )}

          {tab === 'files' && (
            <div className="space-y-2">
              {files.length === 0 ? <p className="text-gray-400 text-sm text-center py-6">No files attached</p> :
                files.map(f => (
                  <div key={f.FileID} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
                    <div className="flex items-center gap-3 min-w-0">
                      <Paperclip size={16} className="text-blue-600 shrink-0" />
                      <div className="min-w-0"><p className="font-medium text-sm truncate">{f.FileName}</p><p className="text-xs text-gray-400 truncate">{f.Description || 'No description'}</p></div>
                    </div>
                    <a href={f.FileUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 ml-2 shrink-0"><Upload size={16} /></a>
                  </div>
                ))}
              <button onClick={() => openModal('file', { ticketNo: ticket.TicketNo })}
                className="w-full py-2.5 border-2 border-dashed border-gray-200 rounded-lg text-gray-500 hover:border-gray-300 text-sm flex items-center justify-center gap-1.5 transition">
                <Upload size={14} /> Upload File
              </button>
            </div>
          )}
        </div>

        {/* Pipeline Actions */}
        <div className="border-t pt-6 mt-6">
          <h4 className="font-semibold mb-4 flex items-center gap-2"><Save size={16} /> Next Action</h4>
          <TicketActions ticket={ticket} onChanged={refreshData} />
        </div>
        <ManageTicket ticket={ticket} onChanged={refreshData} />
      </div>
    </div>
  );
}

/* ========== MY TICKETS (Support) ========== */
export function MyTicketsPage() {
  const { allTickets, currentUser, masterData, viewTicket, navigate } = useStore();
  const [search, setSearch] = useState('');
  const [clientF, setClientF] = useState('');
  const [statusF, setStatusF] = useState('');

  const my = useMemo(() => allTickets.filter(t => t.User === currentUser?.User), [allTickets, currentUser]);
  const filtered = useMemo(() => my.filter(t => {
    const s = search.toLowerCase();
    const ms = t.TicketNo.toLowerCase().includes(s) || t.Description.toLowerCase().includes(s) || (t.RadarTaskId || '').toLowerCase().includes(s);
    return ms && (!clientF || t.Client === clientF) && (!statusF || t.Status === statusF);
  }).sort((a, b) => new Date(b.DateTime).getTime() - new Date(a.DateTime).getTime()), [my, search, clientF, statusF]);

  const selCls = 'px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white outline-none';

  return (
    <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-5 gap-3">
        <h3 className="text-base font-semibold">My Created Tickets</h3>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..." className="px-3 py-2 border rounded-lg text-sm w-full sm:w-40 outline-none" />
          <select value={clientF} onChange={e => setClientF(e.target.value)} className={selCls}><option value="">All Clients</option>{safeArr(masterData?.clients).map(c => <option key={c}>{c}</option>)}</select>
          <select value={statusF} onChange={e => setStatusF(e.target.value)} className={selCls}><option value="">All Status</option>{TICKET_STATUSES.map(s => <option key={s}>{s}</option>)}</select>
          <button onClick={() => navigate('createTicket')} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1"><PlusCircle size={14} /> New</button>
        </div>
      </div>
      <div className="overflow-x-auto -mx-4 md:mx-0">
        <table className="w-full min-w-[640px]">
          <thead><tr className="border-b border-gray-100">
            {['Ticket No', 'Client', 'Description', 'Status', 'Version', ''].map(h =>
              <th key={h} className={`px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase ${h === 'Description' ? 'hidden md:table-cell' : ''}`}>{h}</th>)}
          </tr></thead>
          <tbody className="divide-y divide-gray-50">
            {filtered.map(t => (
              <tr key={t.TicketNo} onClick={() => viewTicket(t.TicketNo)} className="hover:bg-gray-50/50 cursor-pointer">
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
                <td className="px-4 py-3"><Eye size={16} className="text-blue-600" /></td>
              </tr>
            ))}
            {filtered.length === 0 && <tr><td colSpan={6} className="px-4 py-10 text-center text-gray-400">No tickets found</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ========== SEARCH TICKETS (Support) ========== */
export function SearchTicketsPage() {
  const { allTickets, viewTicket } = useStore();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<typeof allTickets>([]);

  const handleSearch = () => {
    const q = query.toLowerCase();
    setResults(allTickets.filter(t =>
      t.TicketNo.toLowerCase().includes(q) ||
      t.Client.toLowerCase().includes(q) ||
      t.Description.toLowerCase().includes(q) ||
      (t.RadarTaskId || '').toLowerCase().includes(q)
    ));
  };

  return (
    <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
        <input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSearch()}
          placeholder="Search by ticket no, Radar Task ID, client, or description..." className="flex-1 px-4 py-3 border rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500" />
        <button onClick={handleSearch} className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 font-medium flex items-center justify-center gap-2">
          <Search size={16} /> Search
        </button>
      </div>
      <div className="space-y-3">
        {results.map(t => (
          <div key={t.TicketNo} onClick={() => viewTicket(t.TicketNo)}
            className="border border-gray-100 rounded-xl p-4 hover:shadow-md cursor-pointer transition">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2"><span className="font-semibold">{t.TicketNo}</span><StatusBadge status={t.Status} /></div>
                  <div className="relative group/tooltip">
                    <p className="text-gray-600 text-sm mt-1 truncate cursor-help">{t.Description}</p>
                    <div className="invisible opacity-0 group-hover/tooltip:visible group-hover/tooltip:opacity-100 transition-all absolute z-[60] left-0 bottom-full mb-2 w-max max-w-xs sm:max-w-sm md:max-w-md lg:max-w-lg p-3 bg-gray-900 text-gray-50 text-xs rounded-lg shadow-xl whitespace-normal pointer-events-none leading-relaxed">
                      {t.Description}
                      <div className="absolute top-full left-4 border-4 border-transparent border-t-gray-900"></div>
                    </div>
                  </div>
                <div className="flex flex-wrap items-center mt-2 text-xs text-gray-400 gap-3">
                  <span className="flex items-center gap-1"><Building2 size={12} />{t.Client}</span>
                  <span className="flex items-center gap-1"><GitBranch size={12} />{t.VersionReleaseNo || 'N/A'}</span>
                </div>
              </div>
              <Eye size={16} className="text-blue-600 shrink-0" />
            </div>
          </div>
        ))}
        {results.length === 0 && query && <p className="text-gray-400 text-center py-8">No results found</p>}
      </div>
    </div>
  );
}

/* ========== PROFILE PAGE ========== */
export function ProfilePage() {
  const { currentUser, updateProfile, showToast, navigate, subscribeToPush } = useStore();
  const [email, setEmail] = useState(currentUser?.Email || '');
  const [phone, setPhone] = useState(currentUser?.Phone || '');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [saving, setSaving] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(Notification.permission === 'granted');
  const [subscribing, setSubscribing] = useState(false);

  if (!currentUser) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd && newPwd !== confirmPwd) { showToast('Passwords do not match', 'error'); return; }
    setSaving(true);
    await updateProfile({ email, phone, password: newPwd || undefined });
    setSaving(false);
  };

  const handleEnablePush = async () => {
    setSubscribing(true);
    const success = await subscribeToPush();
    if (success) setPushEnabled(true);
    setSubscribing(false);
  };

  const inputCls = 'w-full px-4 py-2.5 border border-gray-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition';

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-xl p-6 md:p-8 shadow-sm border border-gray-100">
        <h2 className="text-xl font-bold mb-6">My Profile</h2>
        <form onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input value={currentUser.User} readOnly className={`${inputCls} bg-gray-50 text-gray-500`} /></div>
            <div><label className="block text-sm font-medium text-gray-700 mb-1">User Type</label>
              <input value={currentUser.UserType} readOnly className={`${inputCls} bg-gray-50 text-gray-500`} /></div>
          </div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} className={inputCls} required /></div>
          <div><label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input type="tel" value={phone} onChange={e => setPhone(e.target.value)} className={inputCls} /></div>
          <div className="border-t pt-5">
            <p className="text-sm font-medium text-gray-700 mb-3">Change Password</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input type="password" value={newPwd} onChange={e => setNewPwd(e.target.value)} className={inputCls} placeholder="New password" />
              <input type="password" value={confirmPwd} onChange={e => setConfirmPwd(e.target.value)} className={inputCls} placeholder="Confirm password" />
            </div>
          </div>
          <div className="border-t pt-5">
            <p className="text-sm font-medium text-gray-700 mb-3">Notifications</p>
            <div className="flex items-center justify-between p-4 bg-gray-50 border border-gray-200 rounded-xl">
              <div>
                <p className="font-medium text-sm text-gray-800">Real-time Push Alerts</p>
                <p className="text-xs text-gray-500 mt-0.5">Receive instant alerts when tickets are assigned or updated.</p>
              </div>
              <button 
                type="button" onClick={handleEnablePush} disabled={pushEnabled || subscribing}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition ${pushEnabled ? 'bg-emerald-100 text-emerald-700 cursor-not-allowed' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
              >
                {subscribing ? 'Enabling...' : pushEnabled ? 'Enabled' : 'Enable'}
              </button>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="submit" disabled={saving}
              className="flex-1 bg-blue-600 text-white py-3 rounded-xl font-semibold hover:bg-blue-700 transition disabled:opacity-50">
              {saving ? 'Saving...' : 'Update Profile'}
            </button>
            <button type="button" onClick={() => navigate('dashboard')} className="px-6 py-3 border rounded-xl hover:bg-gray-50 transition">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
