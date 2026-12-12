import { useState, useMemo, useEffect } from 'react';
import { useStore, safeArr } from '../store';
import { toISODate } from '../utils';
import type { Ticket } from '../types';
import { StatusBadge } from './Dashboard';
import { ContextMenu, type ContextMenuState } from './ContextMenu';
import {
  Eye, Clock, Calendar, ChevronLeft, ChevronRight, Building2, GitBranch,
  CalendarPlus, PlusCircle, X, CheckCircle
} from 'lucide-react';

const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAY_NAMES = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

/* ========== SHARED CALENDAR ========== */
function CalendarView({ developerFilter }: { developerFilter?: string }) {
  const { developerLogs, allTickets, currentUser, openModal, viewTicket, callApi, refreshData, showToast } = useStore();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [dragHover, setDragHover] = useState<string | null>(null);
  const [showDayLogs, setShowDayLogs] = useState<{ date: Date, logs: typeof developerLogs } | null>(null);
  const [hourDrag, setHourDrag] = useState<{ logId: string, initialEst: number, currentEst: number, startX: number } | null>(null);
  const [menu, setMenu] = useState<ContextMenuState | null>(null);

  const getRemainingHours = (l: (typeof developerLogs)[number]) => {
    const ticket = allTickets.find(t => t.TicketNo === l.TicketNo);
    const totalEst = Number(ticket?.EstimatedHours) || 0;
    const usedEst = developerLogs
      .filter(x => x.TicketNo === l.TicketNo && x.Developer === l.Developer && x.TicketNo !== 'LEAVE' && x.ScheduledStart)
      .reduce((s, x) => s + (Number(x.EstimatedHours) || Number((x as any).EstHours) || 0), 0);
    return Math.max(0, totalEst - usedEst);
  };

  const openSplitMenu = (e: React.MouseEvent, l: (typeof developerLogs)[number]) => {
    e.preventDefault();
    e.stopPropagation();
    const remaining = getRemainingHours(l);
    const today = new Date().toISOString().split('T')[0];
    setMenu({
      x: e.clientX, y: e.clientY,
      items: [{
        label: remaining > 0 ? `Split Remaining Hours (${remaining}h)` : 'Split Remaining Hours (none left)',
        disabled: remaining <= 0,
        onClick: () => openModal('schedule', {
          ticketNo: l.TicketNo, description: l.Notes || allTickets.find(t => t.TicketNo === l.TicketNo)?.Description,
          existingData: { ScheduledStart: today, ScheduledEnd: today, Developer: l.Developer, EstimatedHours: remaining, EstHours: remaining }
        })
      }]
    });
  };

  useEffect(() => {
    if (!hourDrag) return;
    document.body.style.cursor = 'ew-resize';
    document.body.style.userSelect = 'none';

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - hourDrag.startX;
      const hourDelta = Math.round(deltaX / 15); // 15px dragged horizontally = 1 hour
      setHourDrag(prev => prev ? { ...prev, currentEst: Math.max(0, prev.initialEst + hourDelta) } : null);
    };

    const handleMouseUp = async () => {
      if (hourDrag.initialEst !== hourDrag.currentEst) {
        const log = developerLogs.find(x => (x.LogID || (x as any).logId || (x as any).LogId) === hourDrag.logId);
        if (log) {
          const r = await callApi('updateSchedule', {
            ticketNo: log.TicketNo || '', developer: log.Developer,
            estHours: hourDrag.currentEst, estimatedHours: hourDrag.currentEst,
            startDate: log.ScheduledStart?.split('T')[0], endDate: log.ScheduledEnd?.split('T')[0],
            notes: log.Notes || '', logId: hourDrag.logId
          });
          if (r.success) { showToast('Estimated hours updated!'); refreshData(); }
          else { showToast(r.error || 'Failed to update hours', 'error'); }
        }
      }
      setHourDrag(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [hourDrag, developerLogs, callApi, refreshData, showToast]);

  const today = new Date();
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayOfWeek = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  
  const startOfWeek = new Date(currentDate);
  startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
  const weekDates = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(d.getDate() + i);
    return d;
  });

  const filteredLogs = useMemo(() => {
    let logs = developerLogs;
    if (developerFilter === 'ALL_DEVELOPERS') {
      // Do not filter, show all scheduled tasks
    } else if (developerFilter) {
      logs = logs.filter(l => l.Developer === developerFilter);
    } else if (currentUser) {
      logs = logs.filter(l => l.Developer === currentUser.User);
    }
    return logs;
  }, [developerLogs, developerFilter, currentUser]);

  const getLogsForDate = (d: Date) => {
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    return filteredLogs.filter(l => {
      if (!l.ScheduledStart || !l.ScheduledEnd) return false;
      const s = new Date(l.ScheduledStart); s.setHours(0,0,0,0);
      const e = new Date(l.ScheduledEnd); e.setHours(0,0,0,0);
      const c = new Date(dateStr); c.setHours(0,0,0,0);
      return c >= s && c <= e;
    });
  };

  const weeklyActualHours = useMemo(() => {
    if (viewMode !== 'week') return 0;
    const start = new Date(weekDates[0]); start.setHours(0,0,0,0);
    const end = new Date(weekDates[6]); end.setHours(23,59,59,999);
    
    const total = filteredLogs.reduce((sum, l) => {
      if (!l.Date || !l.ActualHours) return sum;
      const d = new Date(l.Date); d.setHours(12,0,0,0);
      if (d >= start && d <= end) return sum + (Number(l.ActualHours) || 0);
      return sum;
    }, 0);
    return parseFloat(total.toFixed(2));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, currentDate, filteredLogs]);

  const getTicketColor = (ticketNo?: string, logStatus?: string) => {
    if (!ticketNo || !ticketNo.trim()) {
      if (logStatus === 'Completed') return 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border-emerald-100 border-l-emerald-500';
      if (logStatus === 'In Progress') return 'bg-blue-50 text-blue-800 hover:bg-blue-100 border-blue-100 border-l-blue-500';
      return 'bg-gray-50 text-gray-800 hover:bg-gray-100 border-gray-200 border-l-gray-400';
    }
    const ticket = allTickets.find(t => t.TicketNo === ticketNo);
    if (!ticket) return 'bg-gray-50 text-gray-800 hover:bg-gray-100 border-gray-200 border-l-gray-400';
    
    switch (ticket.Status) {
      case 'Released': return 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border-emerald-100 border-l-emerald-500';
      case 'Under Testing':
      case 'Code Review / Merge Queue': return 'bg-purple-50 text-purple-800 hover:bg-purple-100 border-purple-100 border-l-purple-500';
      case 'Under Development': return 'bg-blue-50 text-blue-800 hover:bg-blue-100 border-blue-100 border-l-blue-500';
      case 'Approved for Development': return 'bg-amber-50 text-amber-800 hover:bg-amber-100 border-amber-100 border-l-amber-500';
      case 'Hold':
      case 'Rejected': return 'bg-red-50 text-red-800 hover:bg-red-100 border-red-100 border-l-red-500';
      default: return 'bg-gray-50 text-gray-800 hover:bg-gray-100 border-gray-100 border-l-gray-400';
    }
  };

  const handlePrev = () => {
    const newDate = new Date(currentDate);
    if (viewMode === 'month') newDate.setMonth(newDate.getMonth() - 1);
    else newDate.setDate(newDate.getDate() - 7);
    setCurrentDate(newDate);
  };

  const handleNext = () => {
    const newDate = new Date(currentDate);
    if (viewMode === 'month') newDate.setMonth(newDate.getMonth() + 1);
    else newDate.setDate(newDate.getDate() + 7);
    setCurrentDate(newDate);
  };

  const handleToday = () => setCurrentDate(new Date());

  const handleDragStart = (e: React.DragEvent, type: 'move' | 'extend', payload: any) => {
    e.stopPropagation();
    e.dataTransfer.setData('application/json', JSON.stringify({ type, payload }));
  };

  const handleDrop = async (e: React.DragEvent, dropDateStr: string) => {
    e.preventDefault();
    setDragHover(null);
    const dataStr = e.dataTransfer.getData('application/json');
    if (!dataStr) return;
    
    try {
      const { type, payload } = JSON.parse(dataStr);
      const targetDev = payload.Developer || currentUser?.User;
      
      const dropDate = new Date(dropDateStr); dropDate.setHours(0,0,0,0);
      const hasFullDayLeave = developerLogs.some(l => {
        if (l.TicketNo !== 'LEAVE' || l.Developer !== targetDev || !(l.Notes || '').includes('Type: Full Day')) return false;
        if (!l.ScheduledStart || !l.ScheduledEnd) return false;
        const s = new Date(l.ScheduledStart); s.setHours(0,0,0,0);
        const en = new Date(l.ScheduledEnd); en.setHours(0,0,0,0);
        return dropDate >= s && dropDate <= en;
      });

      if (hasFullDayLeave) { showToast('Cannot schedule task on a Full Day leave.', 'error'); return; }
      
      if (type === 'create') {
         const estHours = Number(payload.EstimatedHours) || 0;
         const days = estHours > 0 ? Math.max(1, Math.ceil(estHours / 8)) : 1;
         const end = new Date(dropDateStr);
         end.setDate(end.getDate() + (days - 1));
         openModal('schedule', { ticketNo: payload.TicketNo, description: payload.Description, existingData: { ScheduledStart: dropDateStr, ScheduledEnd: toISODate(end), Developer: payload.Developer || currentUser?.User, EstimatedHours: estHours, EstHours: estHours } });
      } else if (type === 'move') {
         const s = new Date(payload.ScheduledStart); s.setHours(0,0,0,0);
         const en = new Date(payload.ScheduledEnd); en.setHours(0,0,0,0);
         const days = Math.round((en.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
         
         const newEnd = new Date(dropDateStr);
         newEnd.setDate(newEnd.getDate() + days);
         
         const logId = payload.LogID || payload.logId || payload.LogId;
         const estHours = payload.EstimatedHours || payload.EstHours || '';
         const r = await callApi('updateSchedule', { ticketNo: payload.TicketNo || '', developer: payload.Developer, estHours, estimatedHours: estHours, startDate: dropDateStr, endDate: newEnd.toISOString().split('T')[0], notes: payload.Notes || '', logId });
         if (r.success) { showToast('Schedule moved!'); refreshData(); }
         else { showToast(r.error || 'Failed to move schedule', 'error'); }
      } else if (type === 'extend') {
         const s = new Date(payload.ScheduledStart); s.setHours(0,0,0,0);
         const dropD = new Date(dropDateStr); dropD.setHours(0,0,0,0);
         if (dropD >= s) {
           const logId = payload.LogID || payload.logId || payload.LogId;
           const estHours = payload.EstimatedHours || payload.EstHours || '';
           const r = await callApi('updateSchedule', { ticketNo: payload.TicketNo || '', developer: payload.Developer, estHours, estimatedHours: estHours, startDate: payload.ScheduledStart.split('T')[0], endDate: dropDateStr, notes: payload.Notes || '', logId });
           if (r.success) { showToast('Schedule extended!'); refreshData(); }
           else { showToast(r.error || 'Failed to extend schedule', 'error'); }
         } else {
           showToast('End date cannot be before start date', 'error');
         }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const renderCell = (d: Date, indexKey: string, isOutOfMonth: boolean = false) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${day}`;
    
    const dayLogs = getLogsForDate(d);
    const todayCls = d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear();
    const limit = viewMode === 'week' ? 4 : 2;
    
    const totalHoursRaw = dayLogs.reduce((sum, l) => {
      const est = Number((l as any).EstimatedHours || (l as any).EstHours || 0);
      if (!est || !l.ScheduledStart || !l.ScheduledEnd) return sum;
      const s = new Date(l.ScheduledStart); s.setHours(0,0,0,0);
      const e = new Date(l.ScheduledEnd); e.setHours(0,0,0,0);
      const span = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      return sum + (span > 0 ? est / span : est);
    }, 0);
    const totalHours = parseFloat(totalHoursRaw.toFixed(1));
    const isOverloaded = totalHours > 9;
    const isSunday = d.getDay() === 0;

    return (
      <div key={indexKey} onDragOver={(e) => { e.preventDefault(); setDragHover(dateStr); }} onDragLeave={() => setDragHover(null)} onDrop={(e) => handleDrop(e, dateStr)}
        className={`relative min-h-[72px] md:min-h-[100px] p-1 md:p-1.5 border rounded-lg transition flex flex-col ${
          dragHover === dateStr ? 'bg-blue-100 ring-2 ring-blue-400' :
          todayCls ? 'bg-amber-50 border-amber-300 ring-1 ring-amber-200' :
          dayLogs.length > 0 ? 'bg-blue-50/30 border-blue-100' :
          isOutOfMonth ? 'bg-gray-50/50 border-gray-100 opacity-60' :
          isSunday ? 'bg-red-50/30 border-red-50' : 'border-gray-100'
        }`}>
        <div className="flex justify-between items-center mb-1">
          <div className={`text-xs font-semibold ${todayCls ? 'text-amber-700' : isOutOfMonth ? 'text-gray-400' : isSunday ? 'text-red-400' : 'text-gray-700'}`}>
            {viewMode === 'week' ? `${DAY_NAMES[d.getDay()]} ${d.getDate()}` : d.getDate()}
          </div>
          {totalHours > 0 && (
            <div className={`text-[9px] font-bold px-1 rounded ${isOverloaded ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600'}`} title={`Total Estimated: ${totalHours}h`}>
              {totalHours}h
            </div>
          )}
        </div>
        {totalHours > 0 && (
          <div className="h-1 w-full bg-gray-200 rounded-full mb-1.5 overflow-hidden">
            <div className={`h-full transition-all duration-300 ${isOverloaded ? 'bg-red-500' : totalHours >= 8 ? 'bg-amber-400' : 'bg-emerald-400'}`} style={{ width: `${Math.min((totalHours / 9) * 100, 100)}%` }} />
          </div>
        )}
        <div className="flex-1 overflow-y-auto space-y-0.5 scrollbar-none">
          {dayLogs.slice(0, limit).map((l, j) => {
            const isLeave = l.TicketNo === 'LEAVE';
            if (isLeave) {
              const match = (l.Notes || '').match(/\[LEAVE\] Type: (.*?) \| Category: (.*?) \| Reason: (.*)/);
              const type = match ? match[1] : 'Full Day';
              const cat = match ? match[2] : 'Personal';
              const isApproved = l.Status === 'Approved';
              const isRejected = l.Status === 'Rejected';
              return (
                <div key={j}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (currentUser?.UserType === 'Admin' || currentUser?.User === l.Developer || currentUser?.UserType === 'HR') { openModal('leave', { existingData: l }); }
                  }}
                  className={`group relative flex items-stretch text-[9px] md:text-[10px] leading-tight rounded transition shadow-sm border border-l-2 cursor-pointer ${
                    isApproved ? 'bg-orange-50 text-orange-800 hover:bg-orange-100 border-orange-200 border-l-orange-500' : 
                    isRejected ? 'bg-red-50 text-red-800 hover:bg-red-100 border-red-200 border-l-red-500' :
                    'bg-yellow-50 text-yellow-800 hover:bg-yellow-100 border-yellow-200 border-l-yellow-500 border-dashed'
                  }`}
                  title={`Leave: ${type} - ${cat}\nReason: ${match ? match[3] : l.Notes}\nStatus: ${l.Status || 'Pending'}`}>
                  <div className="flex-1 px-1 py-1 flex flex-col justify-center min-w-0">
                    <div className="flex items-center gap-1 truncate"><span className="truncate"><span className="font-bold">{l.Developer?.charAt(0) || ''}:</span> 🏖️ {type} Leave {!isApproved && !isRejected && '(Pending)'} {isRejected && '(Rejected)'}</span></div>
                  </div>
                </div>
              );
            }

            const isEnd = l.ScheduledEnd?.split('T')[0] === dateStr;
            const colorCls = getTicketColor(l.TicketNo, l.Status);
            const isCompleted = (l.TicketNo && allTickets.find(t => t.TicketNo === l.TicketNo)?.Status === 'Released') || (!l.TicketNo && l.Status === 'Completed');

            const logId = l.LogID || (l as any).logId || (l as any).LogId;
            const baseEst = Number((l as any).EstimatedHours || (l as any).EstHours || 0);
            const est = hourDrag && hourDrag.logId === logId ? hourDrag.currentEst : baseEst;
            const loggedHrs = l.TicketNo
              ? developerLogs.filter(wl => wl.TicketNo === l.TicketNo && wl.Developer === l.Developer && Number(wl.ActualHours) > 0).reduce((s, wl) => s + Number(wl.ActualHours), 0)
              : developerLogs.filter(wl => (!wl.TicketNo || !wl.TicketNo.trim()) && wl.Developer === l.Developer && wl.Notes === l.Notes && Number(wl.ActualHours) > 0).reduce((s, wl) => s + Number(wl.ActualHours), 0);
            const inProgress = loggedHrs > 0 || l.Status === 'In Progress';

            return (
              <div key={j} draggable onDragStart={(e) => handleDragStart(e, 'move', l)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (currentUser?.UserType === 'Admin' || currentUser?.User === l.Developer) {
                    openModal('schedule', { ticketNo: l.TicketNo || '', description: l.Notes || 'General Task', existingData: l });
                  } else if (l.TicketNo) {
                    viewTicket(l.TicketNo);
                  }
                }}
                onContextMenu={(e) => {
                  if (!l.TicketNo || isCompleted || !(currentUser?.UserType === 'Admin' || currentUser?.User === l.Developer)) return;
                  openSplitMenu(e, l);
                }}
                className={`group relative flex items-stretch text-[9px] md:text-[10px] leading-tight rounded cursor-grab transition shadow-sm border border-l-2 ${colorCls}`}
                title={`${l.TicketNo || 'General'}: ${l.Notes || ''}\nEstimated: ${est}h | Logged: ${loggedHrs}h`}>
                <div className="flex-1 px-1 py-1 pointer-events-none flex flex-col justify-center min-w-0">
                  <div className="flex items-center gap-1 truncate">
                    {isCompleted ? (
                      <CheckCircle size={10} className="text-emerald-600 shrink-0" />
                    ) : inProgress ? (
                      <Clock size={10} className="text-blue-600 shrink-0" />
                    ) : null}
                    <span className="truncate"><span className="font-bold">{l.Developer?.charAt(0) || ''}:</span> {l.TicketNo || 'General'}</span>
                  </div>
                  {(!isCompleted || est > 0 || loggedHrs > 0) && (
                    <div className="flex items-center gap-1 mt-0.5 opacity-80 group-hover:opacity-100 transition-opacity">
                      <div className="flex-1 h-1 bg-black/10 rounded-full overflow-hidden">
                        <div className={`h-full ${est > 0 && loggedHrs > est ? 'bg-red-400' : isCompleted || loggedHrs >= est ? 'bg-emerald-400' : 'bg-blue-400'}`} style={{ width: `${est > 0 ? Math.min((loggedHrs / est) * 100, 100) : (loggedHrs > 0 ? 100 : 0)}%` }} />
                      </div>
                      <span 
                        onMouseDown={(e) => {
                          if (!isCompleted && logId) {
                            e.stopPropagation(); e.preventDefault();
                            setHourDrag({ logId, initialEst: est, currentEst: est, startX: e.clientX });
                          }
                        }}
                        className={`text-[8px] font-medium leading-none shrink-0 px-1 py-0.5 -mr-1 rounded transition-colors ${!isCompleted ? 'cursor-ew-resize hover:bg-black/10' : ''} ${est > 0 && loggedHrs > est ? 'text-red-600 font-bold' : 'text-black/60'}`}
                        title={!isCompleted ? "Drag left/right to adjust estimated hours" : ""}
                      >
                        {loggedHrs > 0 ? loggedHrs : 0}/{est > 0 ? est : 0}h
                      </span>
                    </div>
                  )}
                </div>
                {isEnd && (
                  <div draggable onDragStart={(e) => handleDragStart(e, 'extend', l)}
                    className="w-2.5 bg-black/10 cursor-ew-resize hover:bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity z-10 rounded-r-sm"
                    title="Drag right to extend" />
                )}
              </div>
            );
          })}
        </div>
        {dayLogs.length > limit && (
          <div onClick={() => setShowDayLogs({ date: d, logs: dayLogs })} className="text-[9px] text-blue-500 font-semibold cursor-pointer hover:underline mt-1 text-center pb-0.5">
            +{dayLogs.length - limit} more
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100 relative">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-5 gap-3">
        <div className="flex items-center gap-3">
          <h3 className="text-lg font-semibold whitespace-nowrap flex items-center gap-2">
            {viewMode === 'month' 
              ? `${MONTH_NAMES[month]} ${year}` 
              : `${MONTH_NAMES[startOfWeek.getMonth()]} ${startOfWeek.getDate()} - ${MONTH_NAMES[weekDates[6].getMonth()]} ${weekDates[6].getDate()}, ${weekDates[6].getFullYear()}`
            }
            {viewMode === 'week' && (
              <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-md text-xs font-bold border border-emerald-200">{weeklyActualHours}h Logged</span>
            )}
          </h3>
          <div className="flex bg-gray-100 rounded-lg p-0.5">
            <button onClick={() => setViewMode('month')} className={`px-3 py-1 text-xs font-medium rounded-md transition ${viewMode === 'month' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>Month</button>
            <button onClick={() => setViewMode('week')} className={`px-3 py-1 text-xs font-medium rounded-md transition ${viewMode === 'week' ? 'bg-white shadow-sm text-blue-600' : 'text-gray-500 hover:text-gray-700'}`}>Week</button>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={handlePrev} className="px-3 py-1.5 bg-gray-100 rounded-lg hover:bg-gray-200 transition"><ChevronLeft size={16} /></button>
          <button onClick={handleToday} className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 text-sm font-medium transition">Today</button>
          <button onClick={handleNext} className="px-3 py-1.5 bg-gray-100 rounded-lg hover:bg-gray-200 transition"><ChevronRight size={16} /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {viewMode === 'month' && DAY_NAMES.map((d, i) => <div key={d} className={`text-center font-semibold py-2 text-xs uppercase ${i === 0 ? 'text-red-400' : 'text-gray-400'}`}>{d}</div>)}
        {viewMode === 'month' && Array.from({ length: firstDayOfWeek }).map((_, i) => <div key={`e${i}`} className="min-h-[72px] md:min-h-[100px] border border-transparent" />)}
        {viewMode === 'month' && Array.from({ length: daysInMonth }).map((_, i) => renderCell(new Date(year, month, i + 1), `m${i}`))}
        {viewMode === 'week' && weekDates.map((d, i) => renderCell(d, `w${i}`))}
      </div>
      {showDayLogs && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/20 backdrop-blur-sm rounded-xl">
          <div className="bg-white rounded-xl shadow-xl p-5 w-full max-w-sm border border-gray-100 relative">
            <div className="flex justify-between items-center mb-3 border-b border-gray-100 pb-3">
              <h4 className="font-bold text-gray-800">{MONTH_NAMES[showDayLogs.date.getMonth()]} {showDayLogs.date.getDate()}, {showDayLogs.date.getFullYear()}</h4>
              <button onClick={() => setShowDayLogs(null)} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <div className="max-h-64 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
              {showDayLogs.logs.map((l, j) => {
                const isCompleted = (l.TicketNo && allTickets.find(t => t.TicketNo === l.TicketNo)?.Status === 'Released') || (!l.TicketNo && l.Status === 'Completed');
                
                const logId = l.LogID || (l as any).logId || (l as any).LogId;
                const baseEst = Number((l as any).EstimatedHours || (l as any).EstHours || 0);
                const est = hourDrag && hourDrag.logId === logId ? hourDrag.currentEst : baseEst;
                const loggedHrs = l.TicketNo
                  ? developerLogs.filter(wl => wl.TicketNo === l.TicketNo && wl.Developer === l.Developer && Number(wl.ActualHours) > 0).reduce((s, wl) => s + Number(wl.ActualHours), 0)
                  : developerLogs.filter(wl => (!wl.TicketNo || !wl.TicketNo.trim()) && wl.Developer === l.Developer && wl.Notes === l.Notes && Number(wl.ActualHours) > 0).reduce((s, wl) => s + Number(wl.ActualHours), 0);
                const inProgress = loggedHrs > 0 || l.Status === 'In Progress';

                const isLeave = l.TicketNo === 'LEAVE';
                const leaveMatch = isLeave ? (l.Notes || '').match(/\[LEAVE\] Type: (.*?) \| Category: (.*?) \| Reason: (.*)/) : null;
                const leaveType = leaveMatch ? leaveMatch[1] : 'Full Day';
                const isLeaveApproved = l.Status === 'Approved';
                const isLeaveRejected = l.Status === 'Rejected';

                return (
                  <div key={j} onClick={() => {
                    if (isLeave) {
                      if (currentUser?.UserType === 'Admin' || currentUser?.User === l.Developer || currentUser?.UserType === 'HR') { openModal('leave', { existingData: l }); }
                    } else if (currentUser?.UserType === 'Admin' || currentUser?.User === l.Developer) { openModal('schedule', { ticketNo: l.TicketNo || '', description: l.Notes || 'General Task', existingData: l }); }
                    else if (l.TicketNo) { viewTicket(l.TicketNo); }
                    setShowDayLogs(null);
                  }}
                  className={`p-3 rounded-lg cursor-pointer transition border ${isLeave ? (isLeaveApproved ? 'bg-orange-50 border-orange-100 text-orange-900 hover:bg-orange-100' : isLeaveRejected ? 'bg-red-50 border-red-100 text-red-900 hover:bg-red-100' : 'bg-yellow-50 border-yellow-100 text-yellow-900 hover:bg-yellow-100') : 'bg-blue-50 border-blue-100 text-blue-900 hover:bg-blue-100'}`}>
                    {isLeave ? (
                      <>
                        <div className="font-bold text-sm flex items-center gap-1.5">
                          <span>{l.Developer?.charAt(0)}:</span> 🏖️ {leaveType} Leave {!isLeaveApproved && !isLeaveRejected && '(Pending)'} {isLeaveRejected && '(Rejected)'}
                        </div>
                        <div className="text-xs text-gray-600 mt-1">{leaveMatch ? leaveMatch[3] : (l.Notes || 'No notes')}</div>
                      </>
                    ) : (
                    <>
                    <div className="font-bold text-sm flex items-center gap-1.5">
                      {isCompleted ? <CheckCircle size={16} className="text-emerald-600" /> : inProgress ? <Clock size={16} className="text-blue-600" /> : null}
                      <span className="text-blue-600">{l.Developer?.charAt(0)}:</span> {l.TicketNo || 'General Task'}
                    </div>
                    <div className="text-xs text-gray-600 mt-1">{l.Notes || 'No notes'}</div>
                    </>
                    )}
                    {!isLeave && (!isCompleted || est > 0 || loggedHrs > 0) && (
                      <div className="text-xs font-semibold text-gray-500 mt-1.5 flex items-center gap-1">
                        <div className="flex-1 h-1.5 bg-blue-200/50 rounded-full overflow-hidden">
                          <div className={`h-full ${est > 0 && loggedHrs > est ? 'bg-red-500' : isCompleted || loggedHrs >= est ? 'bg-emerald-500' : 'bg-blue-500'}`} style={{ width: `${est > 0 ? Math.min((loggedHrs / est) * 100, 100) : (loggedHrs > 0 ? 100 : 0)}%` }} />
                        </div>
                        <span 
                          onMouseDown={(e) => {
                            if (!isCompleted && logId) {
                              e.stopPropagation(); e.preventDefault();
                              setHourDrag({ logId, initialEst: est, currentEst: est, startX: e.clientX });
                            }
                          }}
                          className={`shrink-0 px-1.5 py-0.5 -mr-1.5 rounded transition-colors ${!isCompleted ? 'cursor-ew-resize hover:bg-blue-100' : ''} ${est > 0 && loggedHrs > est ? 'text-red-500 font-bold' : ''}`}
                          title={!isCompleted ? "Drag left/right to adjust estimated hours" : ""}
                        >
                          {loggedHrs > 0 ? loggedHrs : 0}h {est > 0 ? `/ ${est}h` : '/ 0h'}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {menu && <ContextMenu {...menu} onClose={() => setMenu(null)} />}
    </div>
  );
}

/* ========== CURRENT TASKS ========== */
export function CurrentTasksPage() {
  const { allTickets, currentUser, masterData, viewTicket, openModal } = useStore();
  const [versionFilter, setVersionFilter] = useState('');

  const statuses = ['Documentation Pending', 'Approved for Development', 'Under Development'];
  const tickets = useMemo(() =>
    allTickets.filter(t => t.Developer === currentUser?.User && statuses.includes(t.Status) && (!versionFilter || t.VersionReleaseNo === versionFilter)),
    [allTickets, currentUser, versionFilter]);

  return (
    <div className="space-y-4">
      <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3">
        <label className="font-medium text-gray-600 text-sm">Version:</label>
        <select value={versionFilter} onChange={e => setVersionFilter(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm bg-white outline-none">
          <option value="">All Versions</option>
          {safeArr(masterData?.versions).map(v => <option key={v}>{v}</option>)}
        </select>
      </div>
      <TicketCardList tickets={tickets} viewTicket={viewTicket} openModal={openModal} showActions />
    </div>
  );
}

/* ========== PAST TICKETS ========== */
export function PastTicketsPage() {
  const { allTickets, currentUser, viewTicket } = useStore();
  const statuses = ['Code Review / Merge Queue', 'Under Testing', 'Released'];
  const tickets = allTickets.filter(t => t.Developer === currentUser?.User && statuses.includes(t.Status));
  return <TicketCardList tickets={tickets} viewTicket={viewTicket} openModal={() => {}} />;
}

/* ========== HOLD TICKETS ========== */
export function HoldTicketsPage() {
  const { allTickets, currentUser, viewTicket } = useStore();
  const tickets = allTickets.filter(t => t.Developer === currentUser?.User && t.Status === 'Hold');
  return <TicketCardList tickets={tickets} viewTicket={viewTicket} openModal={() => {}} />;
}

/* ========== TICKET CARD LIST ========== */
interface TicketCardListProps {
  tickets: Ticket[];
  viewTicket: (n: string) => void;
  openModal: (m: string, d?: Record<string, unknown>) => void;
  showActions?: boolean;
}

function TicketCardList({ tickets, viewTicket, openModal, showActions }: TicketCardListProps) {
  const { showToast, developerLogs, currentUser } = useStore();

  const handleSchedClick = (t: Ticket) => {
    const hasSchedule = developerLogs.some(l => l.TicketNo === t.TicketNo && l.Developer === (currentUser?.User) && l.ScheduledStart);
    if (!hasSchedule && (!t.EstimatedHours || Number(t.EstimatedHours) <= 0)) {
      showToast('Set estimated hours before scheduling this ticket', 'error');
      return;
    }
    openModal('schedule', { ticketNo: t.TicketNo, description: t.Description });
  };

  return (
    <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
      <h3 className="text-base font-semibold mb-4">{tickets.length} Ticket{tickets.length !== 1 ? 's' : ''}</h3>
      {tickets.length === 0 ? <p className="text-gray-400 text-center py-10">No tickets found</p> :
        <div className="space-y-3">
          {tickets.map(t => (
            <div key={t.TicketNo} className="border border-gray-100 rounded-xl p-4 hover:shadow-sm transition">
              <div className="flex flex-col md:flex-row justify-between items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2"><span className="font-semibold text-lg">{t.TicketNo}</span><StatusBadge status={t.Status} /></div>
                  <p className="text-gray-600 text-sm mt-1">{t.Description}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400 mt-2 uppercase font-bold">
                    <span className="flex items-center gap-1"><Building2 size={12} />{t.Client}</span>
                    <span className="flex items-center gap-1"><GitBranch size={12} />{t.VersionReleaseNo || 'N/A'}</span>
                  </div>
                </div>
                {showActions ? (
                  <div className="flex gap-2 w-full md:w-auto">
                    <button onClick={() => openModal('logWork', { ticketNo: t.TicketNo, description: t.Description })}
                      className="flex-1 md:flex-none bg-emerald-600 text-white px-3 py-2 rounded-lg hover:bg-emerald-700 text-sm flex items-center justify-center gap-1"><Clock size={14} /> Log</button>
                    <button onClick={() => handleSchedClick(t)}
                      className="flex-1 md:flex-none bg-violet-600 text-white px-3 py-2 rounded-lg hover:bg-violet-700 text-sm flex items-center justify-center gap-1"><Calendar size={14} /> Sched</button>
                    <button onClick={() => viewTicket(t.TicketNo)}
                      className="flex-1 md:flex-none bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 text-sm flex items-center justify-center gap-1"><Eye size={14} /> View</button>
                  </div>
                ) : (
                  <button onClick={() => viewTicket(t.TicketNo)}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm flex items-center gap-1"><Eye size={14} /> View</button>
                )}
              </div>
            </div>
          ))}
        </div>
      }
    </div>
  );
}

/* ========== MY SCHEDULE ========== */
export function MySchedulePage() {
  const { allTickets, currentUser, openModal, developerLogs, showToast } = useStore();
  const [menu, setMenu] = useState<ContextMenuState | null>(null);

  const pendingTickets = useMemo(() => {
    const scheduledTicketNos = new Set(developerLogs.filter(l => l.ScheduledStart).map(l => l.TicketNo));
    return allTickets.filter(t =>
      t.Developer === currentUser?.User &&
      ['Documentation Pending', 'Approved for Development', 'Under Development'].includes(t.Status) &&
      !scheduledTicketNos.has(t.TicketNo)
    );
  }, [allTickets, currentUser, developerLogs]);

  const handleDragStart = (e: React.DragEvent, t: any) => {
    if (!t.EstimatedHours || Number(t.EstimatedHours) <= 0) {
      e.preventDefault();
      showToast('Set estimated hours before scheduling this ticket', 'error');
      return;
    }
    e.dataTransfer.setData('application/json', JSON.stringify({ type: 'create', payload: t }));
  };

  return (
    <div className="flex flex-col lg:flex-row gap-6">
      <div className="lg:w-80 shrink-0">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 h-[calc(100vh-140px)] flex flex-col">
          <h3 className="font-bold text-gray-800 mb-2">Pending Tasks</h3>
          <p className="text-xs text-gray-500 mb-4">Drag to calendar to schedule. Right-click to set estimated hours.</p>
          <div className="flex-1 overflow-y-auto space-y-2 pr-1 scrollbar-thin">
            {pendingTickets.map(t => (
              <div key={t.TicketNo} draggable onDragStart={(e) => handleDragStart(e, t)}
                onContextMenu={(e) => { e.preventDefault(); setMenu({ x: e.clientX, y: e.clientY, items: [{ label: 'Set Estimated Hours', onClick: () => openModal('setEstHours', { ticketNo: t.TicketNo }) }] }); }}
                className={`p-3 bg-gray-50 border border-gray-200 rounded-lg cursor-grab hover:bg-white hover:shadow-sm transition group border-l-4 ${t.CRType === 'Product Tuning' ? 'border-l-purple-400 hover:border-purple-300 hover:border-l-purple-500' : t.CRType === 'Customer Change' ? 'border-l-blue-400 hover:border-blue-300 hover:border-l-blue-500' : 'border-l-gray-300 hover:border-gray-300 hover:border-l-gray-400'}`}>
                <div className="flex justify-between items-start mb-1 gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-blue-900 group-hover:text-blue-600">{t.TicketNo}</span>
                    {t.CRType && (
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${t.CRType === 'Product Tuning' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`} title={t.CRType}>
                        {t.CRType === 'Product Tuning' ? 'PT' : 'CC'}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] bg-indigo-50 text-indigo-700 border border-indigo-100 px-1.5 py-0.5 rounded font-semibold truncate max-w-[130px]" title={t.VersionReleaseNo || 'Unassigned'}>
                    {t.VersionReleaseNo || 'Unassigned'}
                  </span>
                </div>
                <div className="text-xs text-gray-500 truncate">{t.Description}</div>
                <div className="mt-1.5">
                  {t.EstimatedHours ? (
                    <span className="text-[9px] bg-emerald-50 text-emerald-700 border border-emerald-100 px-1.5 py-0.5 rounded font-semibold">Est: {t.EstimatedHours}h</span>
                  ) : (
                    <span className="text-[9px] bg-amber-50 text-amber-700 border border-amber-100 px-1.5 py-0.5 rounded font-semibold">Not estimated</span>
                  )}
                </div>
              </div>
            ))}
            {pendingTickets.length === 0 && <p className="text-sm text-gray-400 text-center py-4">No pending tasks</p>}
          </div>
        </div>
      </div>
      {menu && <ContextMenu {...menu} onClose={() => setMenu(null)} />}
      <div className="flex-1 min-w-0">
        <div className="flex justify-end mb-4 gap-2">
          <button onClick={() => openModal('leave')}
            className="bg-orange-500 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 hover:bg-orange-600 transition">
            🏖️ Apply Leave
          </button>
          <button onClick={() => openModal('schedule', { ticketNo: '', description: 'General Task' })}
            className="bg-violet-600 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 hover:bg-violet-700 transition">
            <CalendarPlus size={16} /> Schedule Task
          </button>
        </div>
        <CalendarView />
      </div>
    </div>
  );
}

/* ========== WORK LOG ========== */
export function WorkLogPage() {
  const { developerLogs, currentUser, openModal } = useStore();
  const today = new Date();
  const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  const lastOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0);

  const [startStr, setStartStr] = useState(toISODate(firstOfMonth));
  const [endStr, setEndStr] = useState(toISODate(lastOfMonth));
  const [typeFilter, setTypeFilter] = useState('all');

  const filteredLogs = useMemo(() => {
    const startDate = startStr ? new Date(startStr) : null;
    const endDate = endStr ? new Date(endStr) : null;
    if (startDate) startDate.setHours(0,0,0,0);
    if (endDate) endDate.setHours(23,59,59,999);

    return developerLogs.filter(l => {
      if (l.Developer !== currentUser?.User || !l.Date) return false;
      if (typeFilter === 'tickets' && (!l.TicketNo || !l.TicketNo.trim())) return false;
      if (typeFilter === 'general_completed' && ((l.TicketNo && l.TicketNo.trim()) || l.Status !== 'Completed')) return false;
      const d = new Date(l.Date); d.setHours(12,0,0,0);
      if (startDate && d < startDate) return false;
      if (endDate && d > endDate) return false;
      return true;
    });
  }, [developerLogs, currentUser, startStr, endStr, typeFilter]);

  const totalHours = filteredLogs.reduce((s, l) => s + (Number(l.ActualHours) || 0), 0);
  const groupedByDate = useMemo(() => {
    const map: Record<string, typeof filteredLogs> = {};
    filteredLogs.forEach(l => { if (!map[l.Date]) map[l.Date] = []; map[l.Date].push(l); });
    return Object.entries(map).sort(([a], [b]) => b.localeCompare(a));
  }, [filteredLogs]);

  const inputCls = 'px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white outline-none';

  return (
    <div className="bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-100">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
        <div>
          <h3 className="text-base font-semibold">My Work Logs</h3>
          <p className="text-sm text-gray-400 mt-1">Total Hours: <span className="font-bold text-blue-600">{totalHours}h</span></p>
        </div>
        <div className="flex flex-wrap gap-2 items-center w-full lg:w-auto">
          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className={inputCls}>
            <option value="all">All Work</option><option value="tickets">Tickets Only</option><option value="general_completed">Completed General</option>
          </select>
          <input type="date" value={startStr} onChange={e => setStartStr(e.target.value)} className={inputCls} />
          <span className="text-gray-300">—</span>
          <input type="date" value={endStr} onChange={e => setEndStr(e.target.value)} className={inputCls} />
          <div className="flex gap-2 ml-auto">
            <button onClick={() => openModal('leave')}
              className="bg-orange-500 text-white px-3 py-2 rounded-lg text-sm flex items-center gap-1 hover:bg-orange-600">🏖️ Leave</button>
            <button onClick={() => openModal('schedule', { ticketNo: '', description: 'General Task' })}
              className="bg-violet-600 text-white px-3 py-2 rounded-lg text-sm flex items-center gap-1 hover:bg-violet-700"><CalendarPlus size={14} /> Schedule</button>
            <button onClick={() => openModal('logWork', { ticketNo: '', description: '' })}
              className="bg-blue-600 text-white px-3 py-2 rounded-lg text-sm flex items-center gap-1 hover:bg-blue-700"><PlusCircle size={14} /> Log Work</button>
          </div>
        </div>
      </div>
      <div className="space-y-6">
        {groupedByDate.length === 0 ? <p className="text-gray-400 text-center py-10">No work logs found for this period</p> :
          groupedByDate.map(([date, logs]) => (
            <div key={date}>
              <h4 className="font-medium text-gray-500 text-sm mb-2">{date}</h4>
              <div className="space-y-2">
                {logs.map(l => (
                  <div key={l.LogID} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1 min-w-0 mr-4">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{l.TicketNo || 'General Work'}</span>
                        <StatusBadge status={l.Status || 'General'} />
                      </div>
                      <p className="text-sm text-gray-500 mt-0.5">{l.Notes || ''}</p>
                    </div>
                    <span className="text-lg font-bold text-blue-600 shrink-0">{l.ActualHours || 0}h</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
      </div>
    </div>
  );
}

export { CalendarView };
