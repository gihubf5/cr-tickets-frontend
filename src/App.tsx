import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { StoreProvider, useStore } from './store';
import { AuthPage } from './components/Auth';
import { X } from 'lucide-react';
import { Sidebar, Header } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import {
  AllTicketsPage, CreateTicketPage, TicketDetailPage,
  MyTicketsPage, SearchTicketsPage, ProfilePage, ArchivedTicketsPage
} from './components/TicketPages';
import {
  CurrentTasksPage, PastTicketsPage, HoldTicketsPage,
  MySchedulePage, WorkLogPage
} from './components/DeveloperPages';
import {
  DevelopersPage, DeveloperAssignmentsPage, SchedulePage,
  ReportsPage, UsersPage, LeaveReportPage, WorkloadForecastPage
} from './components/AdminPages';
import { MasterDataPage } from './components/MasterDataPage';
import { TaskAnalysisPage } from './components/TaskAnalysisPage';
import { TicketStatusReportPage } from './components/TicketStatusReportPage';
import { ReassignmentReportPage } from './components/ReassignmentReportPage';
import { ReleasesPage, ReleaseModal } from './components/ReleasesPage';
import { TestingQueuePage } from './components/TestingQueuePage';
import type { MasterEntry, MasterType, ReleaseOption } from './types';

// Global track for unsaved changes intercept
let unsavedChanges = false;

// 1. Global Toast Component
function GlobalToast() {
  const { toast } = useStore();
  if (!toast) return null;

  const isError = toast.type === 'error';
  return (
    <div className="fixed top-4 right-4 z-[60]">
      <div className={`px-6 py-3 rounded-lg shadow-lg flex items-center text-white ${isError ? 'bg-red-500' : 'bg-green-500'}`}>
        <i className={`fas ${isError ? 'fa-exclamation-circle' : 'fa-check-circle'} mr-2`}></i>
        <span>{toast.message}</span>
      </div>
    </div>
  );
}

// --- MODAL COMPONENTS ---
function NotificationsModal() {
  const { notifications, readNotifications, markAsRead, markAllAsRead, viewTicket, closeModal } = useStore();
  const [showRead, setShowRead] = React.useState(false);

  const unreadNotifications = React.useMemo(() => notifications.filter(n => !readNotifications.includes(n.id)), [notifications, readNotifications]);
  const readNotificationsList = React.useMemo(() => notifications.filter(n => readNotifications.includes(n.id)), [notifications, readNotifications]);
  
  const unreadCount = unreadNotifications.length;
  // Show unread first, then read if toggled. Both lists are already sorted by date.
  const displayNotifications = showRead ? notifications : unreadNotifications;

  return (
    <div className="flex flex-col max-h-[60vh]">
      <div className="flex justify-between items-center mb-3 px-1 border-b pb-2">
        <div className="flex items-center gap-4">
          <span className="text-sm font-semibold text-gray-700">{unreadCount} Unread</span>
          {readNotificationsList.length > 0 && (
            <button onClick={() => setShowRead(p => !p)} className="text-xs text-blue-600 hover:underline font-medium">
              {showRead ? 'Hide Read' : `Show ${readNotificationsList.length} Read`}
            </button>
          )}
        </div>
        {unreadCount > 0 && (
          <button onClick={markAllAsRead} className="text-xs text-blue-600 hover:underline font-medium">Mark all as read</button>
        )}
      </div>
      <div className="space-y-2 overflow-y-auto pr-2 scrollbar-thin">
        {displayNotifications.length === 0 ? <p className="text-gray-500 text-center py-4">No new notifications</p> :
          displayNotifications.map(n => {
            const isRead = !unreadNotifications.some(un => un.id === n.id);
            return (
              <div key={n.id} className={`p-3 rounded-lg cursor-pointer transition-colors duration-200 border-l-4 ${isRead ? 'bg-gray-50 border-transparent opacity-75 hover:bg-gray-100' : 'bg-blue-50/50 border-blue-500 hover:bg-blue-100/50'}`} 
                   onClick={() => { if (!isRead) markAsRead(n.id); viewTicket(n.ticketNo); closeModal(); }}>
                <div className="flex justify-between items-start gap-2">
                  <p className={`font-medium text-sm ${isRead ? 'text-gray-700' : 'text-blue-900'}`}>{n.title}</p>
                  {!isRead && <div className="w-2 h-2 bg-blue-500 rounded-full mt-1.5 shrink-0" />}
                </div>
                <p className="text-sm text-gray-600 mt-0.5">{n.message}</p>
                <p className="text-xs text-gray-400 mt-1">{new Date(n.date).toLocaleString()}</p>
              </div>
            )
          })}
      </div>
    </div>
  );
}

function CommentModal({ ticketNo }: { ticketNo?: string }) {
  const { allComments, allTickets, currentUser, callApi, showToast, refreshData, closeModal } = useStore();
  const [comment, setComment] = React.useState('');
  const ticketComments = allComments.filter(c => c.TicketNo === ticketNo);
  const ticket = allTickets.find(t => t.TicketNo === ticketNo);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await callApi('addComment', { ticketNo, user: currentUser?.User, comment });
    if (r.success) { 
      showToast('Comment added!'); 
      if (ticketNo && ticket) {
        callApi('sendEmailNotification', { 
          type: 'newComment', 
          ticketNo, 
          comment, 
          commenter: currentUser?.User, 
          developer: ticket.Developer 
        });
      }
      await refreshData(); 
      closeModal(); 
    }
  };

  if (!ticketNo) return <p className="text-sm text-gray-500">No ticket selected.</p>;

  return (
    <div>
      <div className="max-h-64 overflow-y-auto space-y-3 mb-4 pr-2 scrollbar-thin">
        {ticketComments.length === 0 ? <p className="text-gray-400 text-sm text-center py-2">No comments yet</p> :
          ticketComments.map((c, i) => (
            <div key={i} className="bg-gray-50 p-3 rounded-lg border border-gray-100">
              <div className="flex justify-between items-center text-xs text-gray-500 mb-1.5"><span className="font-bold text-gray-700">{c.User}</span><span>{c.DateTime}</span></div>
              <p className="text-sm text-gray-800">{c.Comment}</p>
            </div>
          ))}
      </div>
      <form onSubmit={handleSubmit} className="space-y-3 border-t pt-4">
        <textarea value={comment} onChange={e => setComment(e.target.value)} className="w-full px-4 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500 text-sm" rows={3} placeholder="Type your comment here..." required />
        <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 font-medium transition-colors duration-200">Post Comment</button>
      </form>
    </div>
  );
}

const ALLOWED_FILE_EXTENSIONS = ['.txt', '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'];
const MAX_UPLOAD_SIZE = 15 * 1024 * 1024; // 15 MB, matches the backend limit

function FileModal({ ticketNo }: { ticketNo?: string }) {
  const { allFiles, currentUser, callApi, showToast, refreshData, closeModal } = useStore();
  const [file, setFile] = React.useState<File | null>(null);
  const [desc, setDesc] = React.useState('');
  const [isUploading, setIsUploading] = React.useState(false);
  const ticketFiles = allFiles.filter(f => f.TicketNo === ticketNo);

  const isAllowedFile = (f: File) => {
    const ext = `.${f.name.split('.').pop()?.toLowerCase() || ''}`;
    return ALLOWED_FILE_EXTENSIONS.includes(ext);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] || null;
    if (picked && !isAllowedFile(picked)) {
      showToast('Only TXT, PDF, DOC/DOCX, XLS/XLSX and image files are allowed.', 'error');
      e.target.value = '';
      setFile(null);
      return;
    }
    if (picked && picked.size > MAX_UPLOAD_SIZE) {
      showToast('File is too large (max 15 MB).', 'error');
      e.target.value = '';
      setFile(null);
      return;
    }
    setFile(picked);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async (evt) => {
      const base64 = (evt.target?.result as string).split(',')[1];
      const r = await callApi('uploadFile', { ticketNo, fileName: file.name, mimeType: file.type, content: base64, description: desc, uploadedBy: currentUser?.User });
      if (r.success) { showToast('File uploaded!'); await refreshData(); closeModal(); }
      else { showToast(r.error || 'Failed to upload file', 'error'); setIsUploading(false); }
    };
    reader.readAsDataURL(file);
  };

  if (!ticketNo) return <p className="text-sm text-gray-500">No ticket selected.</p>;

  return (
    <div>
      <div className="max-h-48 overflow-y-auto space-y-2 mb-4 pr-2 scrollbar-thin">
        {ticketFiles.length === 0 ? <p className="text-gray-400 text-sm text-center py-2">No files attached</p> :
          ticketFiles.map((f, i) => (
            <div key={i} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg border border-gray-100">
              <div className="min-w-0 flex-1 mr-3">
                <p className="font-medium text-sm text-gray-800 truncate">{f.FileName}</p>
                <p className="text-xs text-gray-500 truncate">{f.Description || 'No description'}</p>
              </div>
              <a href={f.FileUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:text-blue-800 bg-blue-50 p-2 rounded-lg transition-colors duration-200">Download</a>
            </div>
          ))}
      </div>
      <form onSubmit={handleSubmit} className="space-y-3 border-t pt-4 text-sm">
        <div>
           <label className="block text-gray-700 font-medium mb-1">Select File</label>
           <input type="file" accept=".txt,.pdf,.doc,.docx,.xls,.xlsx,image/*" onChange={handleFileChange} className="w-full px-3 py-2 border rounded-lg bg-gray-50" required />
           <p className="text-xs text-gray-400 mt-1">TXT, PDF, DOC/DOCX, XLS/XLSX or image - max 15 MB.</p>
        </div>
        <div>
           <label className="block text-gray-700 font-medium mb-1">Description (optional)</label>
           <input type="text" value={desc} onChange={e => setDesc(e.target.value)} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" placeholder="What is this file for?" />
        </div>
        <button type="submit" disabled={isUploading} className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 font-medium transition-colors duration-200 mt-2 disabled:opacity-50">
          {isUploading ? 'Uploading...' : 'Upload File'}
        </button>
      </form>
    </div>
  );
}

function LeaveModal({ existingData }: { existingData?: any }) {
  const { currentUser, callApi, showToast, refreshData, closeModal } = useStore();
  
  let initType = 'Full Day';
  let initCat = 'Personal';
  let initReason = '';
  const todayStr = new Date().toISOString().split('T')[0];
  let initStartDate = todayStr;
  let initEndDate = todayStr;
  let logId = null;
  let initStatus = 'Pending';

  if (existingData) {
    initStartDate = existingData.ScheduledStart?.split('T')[0] || initStartDate;
    initEndDate = existingData.ScheduledEnd?.split('T')[0] || existingData.ScheduledStart?.split('T')[0] || initEndDate;
    logId = existingData.LogID || existingData.logId || existingData.LogId;
    initStatus = existingData.Status || 'Pending';
    const match = (existingData.Notes || '').match(/\[LEAVE\] Type: (.*?) \| Category: (.*?) \| Reason: (.*)/);
    if (match) {
      initType = match[1];
      initCat = match[2];
      initReason = match[3];
    }
  }

  const [startDate, setStartDate] = React.useState(initStartDate);
  const [endDate, setEndDate] = React.useState(initEndDate);
  const [type, setType] = React.useState(initType);
  const [category, setCategory] = React.useState(initCat);
  const [reason, setReason] = React.useState(initReason);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const isApproved = initStatus === 'Approved';
  const isReadOnly = isApproved && currentUser?.UserType !== 'Admin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly) return;
    if (endDate < startDate) { showToast('End date cannot be before start date', 'error'); return; }
    setIsSubmitting(true);
    const days = Math.round((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const estHours = (type === 'Full Day' ? 8 : 4) * days;
    const notes = `[LEAVE] Type: ${type} | Category: ${category} | Reason: ${reason}`;
    const apiAction = logId ? 'updateSchedule' : 'createSchedule';

    const r = await callApi(apiAction, {
      ticketNo: 'LEAVE',
      developer: existingData?.Developer || currentUser?.User,
      estHours, estimatedHours: estHours,
      startDate, endDate,
      notes, logId,
      status: initStatus
    });

    if (r.success) {
      showToast('Leave saved!');
      if (!logId) { callApi('sendEmailNotification', { type: 'leaveSubmitted', developer: existingData?.Developer || currentUser?.User, startDate, endDate, notes }); }
      closeModal();
      await refreshData();
    } else { showToast(r.error || 'Failed to save leave', 'error'); }
    setIsSubmitting(false);
  };

  const handleDelete = async () => {
    if (isReadOnly) return;
    if (!window.confirm('Are you sure you want to delete this leave?')) return;
    setIsSubmitting(true);
    const r = await callApi('deleteSchedule', { ticketNo: 'LEAVE', developer: existingData?.Developer || currentUser?.User, logId });
    if (r.success) { showToast('Leave deleted!'); closeModal(); await refreshData(); }
    else { showToast(r.error || 'Failed to delete leave', 'error'); setIsSubmitting(false); }
  };

  const handleApprove = async () => {
    setIsSubmitting(true);
    const r = await callApi('updateSchedule', { logId, status: 'Approved' });
    if (r.success) {
      showToast('Leave approved!');
      callApi('sendEmailNotification', { type: 'leaveStatusChange', developer: existingData?.Developer, leaveDate: existingData?.ScheduledStart?.split('T')[0], leaveEndDate: existingData?.ScheduledEnd?.split('T')[0], newStatus: 'Approved' });
      closeModal();
      await refreshData();
    } else { showToast(r.error || 'Failed to approve', 'error'); setIsSubmitting(false); }
  };

  const handleReject = async () => {
    setIsSubmitting(true);
    const r = await callApi('updateSchedule', { logId, status: 'Rejected' });
    if (r.success) {
      showToast('Leave rejected!');
      callApi('sendEmailNotification', { type: 'leaveStatusChange', developer: existingData?.Developer, leaveDate: existingData?.ScheduledStart?.split('T')[0], leaveEndDate: existingData?.ScheduledEnd?.split('T')[0], newStatus: 'Rejected' });
      closeModal();
      await refreshData();
    } else { showToast(r.error || 'Failed to reject', 'error'); setIsSubmitting(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-sm">
      {isApproved && (
        <div className="bg-emerald-50 text-emerald-700 p-3 rounded-lg border border-emerald-100 flex items-center gap-2 mb-2">
          <i className="fas fa-check-circle"></i>
          <span className="font-medium">This leave is Approved {isReadOnly && 'and cannot be modified'}.</span>
        </div>
      )}
      {initStatus === 'Rejected' && (
        <div className="bg-red-50 text-red-700 p-3 rounded-lg border border-red-100 flex items-center gap-2 mb-2">
          <i className="fas fa-times-circle"></i>
          <span className="font-medium">This leave request was Rejected.</span>
        </div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <div><label className="block font-medium text-gray-700 mb-1">From</label><input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} disabled={isReadOnly} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-orange-500 disabled:bg-gray-50" required /></div>
        <div><label className="block font-medium text-gray-700 mb-1">To</label><input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} disabled={isReadOnly} min={startDate} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-orange-500 disabled:bg-gray-50" required /></div>
      </div>
      <div><label className="block font-medium text-gray-700 mb-1">Leave Type</label><select value={type} onChange={e => setType(e.target.value)} disabled={isReadOnly} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-orange-500 disabled:bg-gray-50"><option value="Full Day">Full Day</option><option value="Partial">Partial</option></select></div>
      <div><label className="block font-medium text-gray-700 mb-1">Category</label><select value={category} onChange={e => setCategory(e.target.value)} disabled={isReadOnly} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-orange-500 disabled:bg-gray-50"><option value="Personal">Personal</option><option value="Medical">Medical</option><option value="Duty">Duty</option></select></div>
      <div><label className="block font-medium text-gray-700 mb-1">Reason</label><textarea value={reason} onChange={e => setReason(e.target.value)} disabled={isReadOnly} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-orange-500 disabled:bg-gray-50" rows={2} placeholder="Reason for leave..." required /></div>
      <div className="flex gap-2 pt-2 mt-2 border-t border-gray-100 pt-4">
        {logId && !isReadOnly && <button type="button" onClick={handleDelete} disabled={isSubmitting} className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 font-medium transition-colors duration-200 disabled:opacity-50">Delete</button>}
        {!isReadOnly && <button type="submit" disabled={isSubmitting} className="flex-1 bg-orange-500 text-white py-2 rounded-lg hover:bg-orange-600 font-medium transition-colors duration-200 disabled:opacity-50 flex items-center justify-center">{isSubmitting ? <span className="loader !w-4 !h-4 !border-2" /> : 'Save Leave'}</button>}
        {currentUser?.UserType === 'Admin' && logId && (
          <>
            {initStatus !== 'Rejected' && (
              <button type="button" onClick={handleReject} disabled={isSubmitting} className="flex-1 bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 font-medium transition-colors duration-200 disabled:opacity-50 flex items-center justify-center">
                {isSubmitting ? <span className="loader !w-4 !h-4 !border-2" /> : 'Reject'}
              </button>
            )}
            {initStatus !== 'Approved' && (
              <button type="button" onClick={handleApprove} disabled={isSubmitting} className="flex-1 bg-emerald-600 text-white py-2 rounded-lg hover:bg-emerald-700 font-medium transition-colors duration-200 disabled:opacity-50 flex items-center justify-center">
                {isSubmitting ? <span className="loader !w-4 !h-4 !border-2" /> : 'Approve'}
              </button>
            )}
          </>
        )}
      </div>
    </form>
  );
}

function ScheduleModal({ ticketNo, description, existingData }: { ticketNo?: string, description?: string, existingData?: any }) {
  const { currentUser, callApi, showToast, refreshData, closeModal, developerLogs, allTickets, masterData, openModal } = useStore();
  
  const [showDetails, setShowDetails] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const existingLog = React.useMemo(() => {
    if (existingData) return existingData;
    if (ticketNo) return developerLogs.find(l => l.TicketNo === ticketNo && l.Developer === currentUser?.User && l.ScheduledStart);
    return null;
  }, [existingData, ticketNo, developerLogs, currentUser]);

  const logId = existingLog?.LogID || existingLog?.logId || existingLog?.LogId;

  const isCompleted = React.useMemo(() => {
    if (ticketNo) {
      const ticket = allTickets.find(t => t.TicketNo === ticketNo);
      return ticket?.Status === 'Released';
    }
    if (existingLog) {
      return existingLog.Status === 'Completed';
    }
    return false;
  }, [ticketNo, allTickets, existingLog]);

  // Helper to safely extract Estimated Hours regardless of exact key casing
  const getEstHours = (log: any) => {
    if (!log) return '';
    if (log.EstimatedHours !== undefined && log.EstimatedHours !== null) return String(log.EstimatedHours);
    if (log.EstHours !== undefined && log.EstHours !== null) return String(log.EstHours);
    return '';
  };

  const [estHours, setEstHours] = React.useState(getEstHours(existingLog));
  const [startDate, setStartDate] = React.useState(existingLog?.ScheduledStart?.split('T')[0] || new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = React.useState(existingLog?.ScheduledEnd?.split('T')[0] || new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = React.useState(existingLog?.Notes || '');
  const [selectedDev, setSelectedDev] = React.useState(existingLog?.Developer || existingData?.Developer || currentUser?.User || '');
  
  React.useEffect(() => {
    if (existingLog) {
      setEstHours(getEstHours(existingLog));
      setStartDate(existingLog.ScheduledStart?.split('T')[0] || new Date().toISOString().split('T')[0]);
      setEndDate(existingLog.ScheduledEnd?.split('T')[0] || new Date().toISOString().split('T')[0]);
      setNotes(existingLog.Notes || '');
      setSelectedDev(existingLog.Developer || currentUser?.User || '');
    } else {
      setEstHours('');
      setStartDate(new Date().toISOString().split('T')[0]);
      setEndDate(new Date().toISOString().split('T')[0]);
      setNotes('');
    }
  }, [existingLog]);

  React.useEffect(() => {
    const isDirty = estHours !== getEstHours(existingLog) ||
                    startDate !== (existingLog?.ScheduledStart?.split('T')[0] || new Date().toISOString().split('T')[0]) ||
                    endDate !== (existingLog?.ScheduledEnd?.split('T')[0] || new Date().toISOString().split('T')[0]) ||
                    notes !== (existingLog?.Notes || '');
    unsavedChanges = isDirty;
    return () => { unsavedChanges = false; };
  }, [estHours, startDate, endDate, notes, existingLog]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logId && ticketNo) {
      const ticket = allTickets.find(t => t.TicketNo === ticketNo);
      if (!ticket?.EstimatedHours || Number(ticket.EstimatedHours) <= 0) {
        showToast('This ticket has no estimated hours set. Set estimated hours first.', 'error');
        return;
      }
    }
    setIsSubmitting(true);
    const apiAction = logId ? 'updateSchedule' : 'createSchedule';
    const r = await callApi(apiAction, { ticketNo: ticketNo || '', developer: selectedDev, estHours, estimatedHours: estHours, startDate, endDate, notes, logId });
    if (r.success) { 
      showToast(logId ? 'Schedule updated!' : 'Schedule saved!'); 
      unsavedChanges = false; 
      closeModal(); 
      await refreshData(); 
    } else {
      showToast(r.error || 'Failed to update schedule. Please check backend.', 'error');
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this schedule?')) return;
    setIsSubmitting(true);
    const r = await callApi('deleteSchedule', { ticketNo: ticketNo || '', developer: selectedDev, logId });
    if (r.success) { 
      showToast('Schedule deleted!'); 
      unsavedChanges = false; 
      closeModal(); 
      await refreshData(); 
    } else {
      showToast(r.error || 'Failed to delete schedule', 'error');
      setIsSubmitting(false);
    }
  };

  if (showDetails && ticketNo) {
    const ticket = allTickets.find(t => t.TicketNo === ticketNo);
    return (
      <div className="space-y-4 text-sm animate-fade-in">
        <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
          <h3 className="font-bold text-lg text-gray-800 mb-3 border-b border-gray-200 pb-2">{ticket?.TicketNo}</h3>
          <div className="grid grid-cols-2 gap-y-3 gap-x-4 mb-4">
            <div><p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Client</p><p className="font-medium mt-0.5">{ticket?.Client}</p></div>
            <div><p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Status</p><p className="font-medium mt-0.5">{ticket?.Status}</p></div>
            <div><p className="text-xs font-bold text-gray-400 uppercase tracking-wider">CR Type</p><p className="font-medium mt-0.5">{ticket?.CRType}</p></div>
            <div><p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Department</p><p className="font-medium mt-0.5">{ticket?.Department}</p></div>
          </div>
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Description</p>
            <div className="bg-white p-3 rounded-lg border border-gray-100 text-gray-700 whitespace-pre-wrap">{ticket?.Description}</div>
          </div>
          {ticket?.Remarks && (
            <div className="mt-3">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Remarks</p>
              <div className="bg-white p-3 rounded-lg border border-gray-100 text-gray-700 whitespace-pre-wrap">{ticket?.Remarks}</div>
            </div>
          )}
        </div>
        <button type="button" onClick={() => setShowDetails(false)} className="w-full bg-gray-100 text-gray-700 py-2.5 rounded-lg hover:bg-gray-200 font-medium transition-colors duration-200 flex items-center justify-center gap-2">
          ← Back to Schedule
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-sm">
      {isCompleted && (
        <div className="bg-emerald-50 text-emerald-700 p-3 rounded-lg border border-emerald-100 flex items-center gap-2 mb-2">
          <i className="fas fa-check-circle"></i>
          <span className="font-medium">This task is marked as completed and cannot be modified.</span>
        </div>
      )}
    {currentUser?.UserType === 'Admin' && (
      <div><label className="block font-medium text-gray-700 mb-1">Developer</label>
        <select value={selectedDev} onChange={e => setSelectedDev(e.target.value)} disabled={isCompleted} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-violet-500 disabled:bg-gray-50 disabled:text-gray-500">
          <option value="">Select Developer...</option>
          {(masterData?.developers || []).map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>
    )}
      <div><label className="block font-medium text-gray-700 mb-1">Task / Ticket</label>
        <input type="text" value={ticketNo ? `${ticketNo} - ${description}` : 'General Task (No Ticket)'} readOnly className="w-full px-3 py-2 border rounded-lg bg-gray-100 text-gray-600 font-medium" /></div>
      <div><label className="block font-medium text-gray-700 mb-1">Est. Hours Required</label>
        <input type="number" value={estHours} onChange={e => setEstHours(e.target.value)} disabled={isCompleted} step="0.5" min="0" className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-violet-500 disabled:bg-gray-50 disabled:text-gray-500" placeholder="e.g. 4.5" /></div>
      <div className="grid grid-cols-2 gap-4">
        <div><label className="block font-medium text-gray-700 mb-1">Start Date</label><input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} disabled={isCompleted} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-violet-500 disabled:bg-gray-50 disabled:text-gray-500" required /></div>
        <div><label className="block font-medium text-gray-700 mb-1">End Date</label><input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} disabled={isCompleted} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-violet-500 disabled:bg-gray-50 disabled:text-gray-500" required /></div>
      </div>
      <div><label className="block font-medium text-gray-700 mb-1">Schedule Notes</label><textarea value={notes} onChange={e => setNotes(e.target.value)} disabled={isCompleted} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-violet-500 disabled:bg-gray-50 disabled:text-gray-500" rows={2} placeholder="Optional details..." /></div>
      <div className="flex gap-2 pt-2 mt-2 border-t border-gray-100 pt-4">
        {ticketNo && (
          <button type="button" onClick={() => setShowDetails(true)} className="px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 font-medium transition-colors duration-200 flex items-center justify-center gap-1.5" title="View Ticket Details">
            View Details
          </button>
        )}
        {logId && !isCompleted && (
          <button type="button" onClick={handleDelete} disabled={isSubmitting} className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 font-medium transition-colors duration-200 disabled:opacity-50">
            Delete
          </button>
        )}
        {logId && !isCompleted && (
          <button type="button" onClick={() => {
            closeModal();
            setTimeout(() => { openModal('logWork', { ticketNo: ticketNo || '', description: description || existingLog.Notes || '' }); }, 100);
          }} className="px-3 py-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 font-medium transition-colors duration-200" title="Convert to Work Log">
            Log Work
          </button>
        )}
        {!isCompleted && (
          <button type="submit" disabled={isSubmitting} className="flex-1 bg-violet-600 text-white py-2 rounded-lg hover:bg-violet-700 font-medium transition-colors duration-200 disabled:opacity-50 flex items-center justify-center">
            {isSubmitting ? <span className="loader !w-4 !h-4 !border-2" /> : logId ? 'Update Schedule' : 'Save Schedule'}
          </button>
        )}
      </div>
    </form>
  );
}

function SetEstHoursModal({ ticketNo }: { ticketNo?: string }) {
  const { callApi, showToast, refreshData, closeModal, allTickets } = useStore();
  const ticket = React.useMemo(() => allTickets.find(t => t.TicketNo === ticketNo), [allTickets, ticketNo]);
  const [hours, setHours] = React.useState(ticket?.EstimatedHours != null ? String(ticket.EstimatedHours) : '');
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hours || Number(hours) <= 0) { showToast('Enter a valid number of hours', 'error'); return; }
    setIsSubmitting(true);
    const r = await callApi('setEstimate', { ticketNo, estimatedHours: Number(hours) });
    if (r.success) {
      showToast('Estimated hours saved!');
      closeModal();
      await refreshData();
    } else { showToast(r.error || 'Failed to save estimated hours', 'error'); setIsSubmitting(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-sm">
      <div className="bg-gray-50 p-3 rounded-lg border border-gray-100">
        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Ticket</p>
        <p className="font-medium mt-0.5">{ticketNo} {ticket?.Description ? `- ${ticket.Description}` : ''}</p>
      </div>
      <div>
        <label className="block font-medium text-gray-700 mb-1">Estimated Hours</label>
        <input type="number" value={hours} onChange={e => setHours(e.target.value)} step="0.5" min="0.5" autoFocus
          className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-violet-500" placeholder="e.g. 16" required />
        <p className="text-xs text-gray-400 mt-1">A ticket must have estimated hours set before it can be scheduled.</p>
      </div>
      <button type="submit" disabled={isSubmitting} className="w-full bg-violet-600 text-white py-2 rounded-lg hover:bg-violet-700 font-medium transition-colors duration-200 disabled:opacity-50 flex items-center justify-center">
        {isSubmitting ? <span className="loader !w-4 !h-4 !border-2" /> : 'Save'}
      </button>
    </form>
  );
}

function LogWorkModal({ ticketNo, description }: { ticketNo?: string, description?: string }) {
  const { currentUser, callApi, showToast, refreshData, closeModal, developerLogs } = useStore();
  const [date, setDate] = React.useState(new Date().toISOString().split('T')[0]);
  const [hours, setHours] = React.useState('');
  const [status, setStatus] = React.useState(ticketNo ? '' : 'In Progress');
  const [desc, setDesc] = React.useState('');
  const [selectedSchedule, setSelectedSchedule] = React.useState('');

  const activeGeneralSchedules = React.useMemo(() => {
    if (ticketNo) return [];
    
    const completedNotes = developerLogs
      .filter(l => l.Developer === currentUser?.User && (!l.TicketNo || l.TicketNo.trim() === '') && l.Status === 'Completed')
      .map(l => l.Notes);
      
    return developerLogs.filter(l => 
      l.Developer === currentUser?.User && 
      (!l.TicketNo || l.TicketNo.trim() === '') && 
      l.ScheduledStart && 
      !completedNotes.includes(l.Notes)
    );
  }, [developerLogs, currentUser, ticketNo]);

  const estimatedHours = React.useMemo(() => {
    if (ticketNo) {
      const sched = developerLogs.find(l => l.TicketNo === ticketNo && l.Developer === currentUser?.User && (l.EstimatedHours || l.EstHours));
      return sched?.EstimatedHours || sched?.EstHours || '0';
    } else if (selectedSchedule) {
      const sched = activeGeneralSchedules.find(s => (s.Notes || '') === selectedSchedule);
      return sched?.EstimatedHours || sched?.EstHours || '0';
    }
    return '0';
  }, [ticketNo, developerLogs, currentUser, activeGeneralSchedules, selectedSchedule]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await callApi('logWork', { ticketNo: ticketNo || '', developer: currentUser?.User, date, hours, status, description: desc });
    if (r.success) { showToast('Work logged!'); await refreshData(); closeModal(); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-sm">
      <div><label className="block font-medium text-gray-700 mb-1">Task / Ticket</label>
        <input type="text" value={ticketNo ? `${ticketNo} - ${description}` : 'General Work (No Ticket)'} readOnly className="w-full px-3 py-2 border rounded-lg bg-gray-100 text-gray-600 font-medium" /></div>
      {!ticketNo && (
        <div><label className="block font-medium text-gray-700 mb-1">Select Scheduled Task</label>
          <select 
            value={selectedSchedule} 
            onChange={e => {
              setSelectedSchedule(e.target.value);
              if (e.target.value) setDesc(e.target.value);
            }} 
            className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="">-- Independent Work (No Schedule) --</option>
            {activeGeneralSchedules.map((s, i) => (
              <option key={i} value={s.Notes || ''}>{s.Notes || 'No notes'} ({s.ScheduledStart?.split('T')[0]})</option>
            ))}
          </select></div>
      )}
      <div className="grid grid-cols-2 gap-4">
        <div><label className="block font-medium text-gray-700 mb-1">Date</label><input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" required /></div>
        <div>
          <div className="flex justify-between items-end mb-1">
            <label className="block font-medium text-gray-700">Hours Worked</label>
            {Number(estimatedHours) > 0 && <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">Est: {estimatedHours}h</span>}
          </div>
          <input type="number" value={hours} onChange={e => setHours(e.target.value)} step="0.5" min="0" className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" placeholder="e.g. 2.5" required />
        </div>
      </div>
      {!ticketNo && (
        <div><label className="block font-medium text-gray-700 mb-1">Update Status</label>
          <select value={status} onChange={e => setStatus(e.target.value)} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-emerald-500">
            <option value="In Progress">In Progress</option><option value="Completed">Completed</option>
          </select></div>
      )}
      <div><label className="block font-medium text-gray-700 mb-1">Work Description</label><textarea value={desc} onChange={e => setDesc(e.target.value)} className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" rows={3} placeholder="Describe what you worked on..." required /></div>
      <button type="submit" className="w-full bg-emerald-600 text-white py-2 rounded-lg hover:bg-emerald-700 font-medium transition-colors duration-200 mt-2">Log Work</button>
    </form>
  );
}

function MasterEntryModal({ type, entry, onSaved }: { type?: MasterType; entry?: MasterEntry; onSaved?: () => void | Promise<void> }) {
  const { callApi, showToast, closeModal } = useStore();
  const [name, setName] = React.useState(entry?.name || '');
  const [code, setCode] = React.useState(entry?.code || '');
  const [isActive, setIsActive] = React.useState(entry?.is_active ?? true);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const needsCode = type === 'ticket-types';

  if (!type) return <p className="text-sm text-gray-500">No master type selected.</p>;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const r = entry
      ? await callApi('updateMasterEntry', { type, id: entry.id, name, isActive, code: needsCode ? code : undefined })
      : await callApi('createMasterEntry', { type, name, code: needsCode ? code : undefined });
    if (r.success) {
      showToast(entry ? 'Entry updated!' : 'Entry added!');
      await onSaved?.();
      closeModal();
    } else {
      showToast(r.error || 'Failed to save entry', 'error');
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!entry) return;
    if (!window.confirm(`Delete "${entry.name}"? This cannot be undone.`)) return;
    setIsSubmitting(true);
    const r = await callApi('deleteMasterEntry', { type, id: entry.id });
    if (r.success) { showToast('Entry deleted!'); await onSaved?.(); closeModal(); }
    else { showToast(r.error || 'Failed to delete entry', 'error'); setIsSubmitting(false); }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-sm">
      {needsCode && (
        <div>
          <label className="block font-medium text-gray-700 mb-1">Code</label>
          <input type="text" value={code} onChange={e => setCode(e.target.value.toUpperCase())} maxLength={10}
            placeholder="e.g. CR, PT, BUG"
            className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500 uppercase" required />
          <p className="text-xs text-gray-400 mt-1">Used as the prefix for auto-generated ticket reference numbers (e.g. {code || 'CR'}-0001).</p>
        </div>
      )}
      <div>
        <label className="block font-medium text-gray-700 mb-1">Name</label>
        <input type="text" value={name} onChange={e => setName(e.target.value)}
          className="w-full px-3 py-2 border rounded-lg outline-none focus:ring-2 focus:ring-blue-500" required />
      </div>
      {entry && (
        <label className="flex items-center gap-2 text-gray-700">
          <input type="checkbox" checked={isActive} onChange={e => setIsActive(e.target.checked)} />
          Active
        </label>
      )}
      <div className="flex gap-2 pt-2 mt-2 border-t border-gray-100 pt-4">
        {entry && (
          <button type="button" onClick={handleDelete} disabled={isSubmitting}
            className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 font-medium transition-colors duration-200 disabled:opacity-50">
            Delete
          </button>
        )}
        <button type="submit" disabled={isSubmitting}
          className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 font-medium transition-colors duration-200 disabled:opacity-50 flex items-center justify-center">
          {isSubmitting ? <span className="loader !w-4 !h-4 !border-2" /> : entry ? 'Update Entry' : 'Add Entry'}
        </button>
      </div>
    </form>
  );
}

// 2. Global Modal Component (Router for Modals)
function GlobalModals() {
  const { activeModal, modalData, closeModal } = useStore();
  if (!activeModal) return null;

  const handleClose = () => {
    if (unsavedChanges) {
      if (!window.confirm('You have unsaved changes. Are you sure you want to discard them?')) return;
    }
    unsavedChanges = false;
    closeModal();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleClose} />
      <div className="relative z-10 bg-white rounded-xl shadow-2xl p-6 w-full max-w-lg">
        <div className="flex justify-between items-center mb-4 border-b pb-3">
          <h2 className="text-xl font-bold capitalize text-gray-800">{activeModal === 'logWork' ? 'Log Work' : activeModal === 'leave' ? 'Apply Leave' : activeModal === 'masterEntry' ? (modalData.entry ? 'Edit Entry' : 'Add Entry') : activeModal === 'setEstHours' ? 'Set Estimated Hours' : activeModal === 'release' ? (modalData.release ? 'Edit Release' : 'New Release') : activeModal}</h2>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 transition-colors duration-200 p-1">
            <X size={20} />
          </button>
        </div>
        <div className="py-2">
          {activeModal === 'notifications' && <NotificationsModal />}
          {activeModal === 'comment' && <CommentModal ticketNo={modalData.ticketNo as string} />}
          {activeModal === 'file' && <FileModal ticketNo={modalData.ticketNo as string} />}
          {activeModal === 'schedule' && <ScheduleModal ticketNo={modalData.ticketNo as string} description={modalData.description as string} existingData={modalData.existingData} />}
          {activeModal === 'logWork' && <LogWorkModal ticketNo={modalData.ticketNo as string} description={modalData.description as string} />}
          {activeModal === 'leave' && <LeaveModal existingData={modalData.existingData} />}
          {activeModal === 'setEstHours' && <SetEstHoursModal ticketNo={modalData.ticketNo as string} />}
          {activeModal === 'masterEntry' && <MasterEntryModal type={modalData.type as MasterType} entry={modalData.entry as MasterEntry | undefined} onSaved={modalData.onSaved as (() => void | Promise<void>) | undefined} />}
          {activeModal === 'release' && <ReleaseModal release={modalData.release as ReleaseOption | undefined} onSaved={modalData.onSaved as (() => void | Promise<void>) | undefined} />}
        </div>
      </div>
    </div>
  );
}

// 3. Route Protection Component
function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode, allowedRoles: string[] }) {
  const { currentUser } = useStore();
  
  // Safety check: if user isn't logged in, boot to root
  if (!currentUser) return <Navigate to="/" replace />;
  
  // If the user's role isn't in the allowed array, bump them back to the dashboard safely
  if (!allowedRoles.includes(currentUser.UserType)) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return <>{children}</>;
}

function AppRoutes() {
  const { currentUser, isInitializing, isLoading } = useStore();

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="loader !w-10 !h-10 !border-4" />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <GlobalToast />
        <AuthPage />
      </>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden font-sans text-gray-800">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 md:ml-64">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 bg-gray-50 relative">
          <Routes>
            {/* General Routes (Accessible by all logged in users) */}
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/createTicket" element={<CreateTicketPage />} />
            <Route path="/ticketDetail" element={<TicketDetailPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            
            {/* Admin-Only Routes */}
            <Route path="/tickets" element={<ProtectedRoute allowedRoles={['Admin', 'Delivery Manager', 'Team Lead', 'Manager']}><AllTicketsPage /></ProtectedRoute>} />
            <Route path="/archivedTickets" element={<ProtectedRoute allowedRoles={['Admin']}><ArchivedTicketsPage /></ProtectedRoute>} />
            <Route path="/developers" element={<ProtectedRoute allowedRoles={['Admin']}><DevelopersPage /></ProtectedRoute>} />
            <Route path="/devAssignments" element={<ProtectedRoute allowedRoles={['Admin']}><DeveloperAssignmentsPage /></ProtectedRoute>} />
            <Route path="/schedule" element={<ProtectedRoute allowedRoles={['Admin', 'Team Lead']}><SchedulePage /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute allowedRoles={['Admin', 'Delivery Manager', 'Manager']}><ReportsPage /></ProtectedRoute>} />
            <Route path="/users" element={<ProtectedRoute allowedRoles={['Admin']}><UsersPage /></ProtectedRoute>} />
            <Route path="/masters" element={<ProtectedRoute allowedRoles={['Admin']}><MasterDataPage /></ProtectedRoute>} />
            <Route path="/workloadForecast" element={<ProtectedRoute allowedRoles={['Admin', 'Team Lead', 'Manager']}><WorkloadForecastPage /></ProtectedRoute>} />
            <Route path="/releases" element={<ProtectedRoute allowedRoles={['Admin', 'Delivery Manager', 'Team Lead']}><ReleasesPage /></ProtectedRoute>} />
            <Route path="/testingQueue" element={<ProtectedRoute allowedRoles={['Admin', 'Support Staff', 'Manager']}><TestingQueuePage /></ProtectedRoute>} />

            {/* HR Routes */}
            <Route path="/leaveReport" element={<ProtectedRoute allowedRoles={['Admin', 'HR', 'Team Lead', 'Manager']}><LeaveReportPage /></ProtectedRoute>} />

            {/* Admin + Developer Routes */}
            <Route path="/taskAnalysis" element={<ProtectedRoute allowedRoles={['Admin', 'Developer', 'Team Lead', 'Manager', 'Delivery Manager']}><TaskAnalysisPage /></ProtectedRoute>} />
            <Route path="/ticketStatusReport" element={<ProtectedRoute allowedRoles={['Admin']}><TicketStatusReportPage /></ProtectedRoute>} />
            <Route path="/reassignmentReport" element={<ProtectedRoute allowedRoles={['Admin', 'Team Lead', 'Delivery Manager']}><ReassignmentReportPage /></ProtectedRoute>} />

            {/* Support Staff Routes (Allowing Admins fallback access) */}
            <Route path="/myTickets" element={<ProtectedRoute allowedRoles={['Admin', 'Support Staff']}><MyTicketsPage /></ProtectedRoute>} />
            <Route path="/search" element={<ProtectedRoute allowedRoles={['Admin', 'Support Staff', 'Manager']}><SearchTicketsPage /></ProtectedRoute>} />

            {/* Developer Routes (Allowing Admins fallback access) */}
            <Route path="/currentTasks" element={<ProtectedRoute allowedRoles={['Admin', 'Developer', 'Team Lead', 'Delivery Manager']}><CurrentTasksPage /></ProtectedRoute>} />
            <Route path="/pastTickets" element={<ProtectedRoute allowedRoles={['Admin', 'Developer', 'Team Lead', 'Delivery Manager']}><PastTicketsPage /></ProtectedRoute>} />
            <Route path="/holdTickets" element={<ProtectedRoute allowedRoles={['Admin', 'Developer', 'Team Lead', 'Delivery Manager']}><HoldTicketsPage /></ProtectedRoute>} />
            <Route path="/mySchedule" element={<ProtectedRoute allowedRoles={['Admin', 'Developer', 'Team Lead', 'Delivery Manager']}><MySchedulePage /></ProtectedRoute>} />
            <Route path="/logWork" element={<ProtectedRoute allowedRoles={['Admin', 'Developer', 'Team Lead', 'Delivery Manager']}><WorkLogPage /></ProtectedRoute>} />

            {/* Default Catch-all */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
          
          {/* Global Modals & Overlays */}
          <GlobalModals />
          <GlobalToast />
          
          {/* Global API Loading State */}
          {isLoading && (
            <div className="absolute inset-0 z-[100] flex items-center justify-center bg-white/50 backdrop-blur-sm">
              <div className="loader !w-8 !h-8 !border-4" />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <AppRoutes />
      </StoreProvider>
    </BrowserRouter>
  );
}
