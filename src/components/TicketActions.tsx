import React, { useState } from 'react';
import { useStore, safeArr } from '../store';
import type { Ticket } from '../types';

const selCls = 'w-full px-3 py-2 border rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500';
const btnCls = 'bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50';

/* ========== TICKET ACTIONS ==========
   Renders the single correct next action for a ticket's current status and
   the viewer's role. Nobody ever picks a status by hand - every button here
   is a specific, validated transition. */
export function TicketActions({ ticket, onChanged }: { ticket: Ticket; onChanged: () => void | Promise<void> }) {
  const { currentUser, masterData, callApi, showToast, openModal } = useStore();
  const [busy, setBusy] = useState(false);
  const [releaseId, setReleaseId] = useState('');
  const [developer, setDeveloper] = useState('');
  const [tester, setTester] = useState('');

  const isAdmin = currentUser?.UserType === 'Admin';
  const isTeamLead = currentUser?.UserType === 'Team Lead';
  const isDeliveryManager = currentUser?.UserType === 'Delivery Manager';
  const canTriage = isAdmin || isTeamLead || isDeliveryManager;
  const canDeliver = isAdmin || isDeliveryManager;
  // Team Lead/Delivery Manager also take on development work themselves, so
  // ownership is decided by username match, not by holding the "Developer" role.
  const isOwnDeveloper = !!currentUser && currentUser.User === ticket.Developer;
  const isAssignedTester = currentUser?.UserType === 'Support Staff' && currentUser.User === ticket.Tester;

  const run = async (fn: () => Promise<any>, successMsg: string) => {
    setBusy(true);
    const r = await fn();
    if (r.success) { showToast(successMsg); await onChanged(); }
    else showToast(r.error || 'Action failed', 'error');
    setBusy(false);
  };

  if (ticket.Status === 'Unassigned' && canTriage) {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
          <select value={releaseId} onChange={e => setReleaseId(e.target.value)} className={selCls}>
            <option value="">Select release to tag...</option>
            {safeArr(masterData?.releases)
              .filter(r => ['Planning', 'Active'].includes(r.status))
              .filter(r => !r.plannedDevFreezeDate || new Date().toISOString().split('T')[0] <= String(r.plannedDevFreezeDate).split('T')[0])
              .map(r => (
                <option key={r.id} value={r.id}>{r.name} ({r.releaseType})</option>
              ))}
          </select>
          <button disabled={busy || !releaseId} className={btnCls}
            onClick={() => run(() => callApi('tagRelease', { ticketNo: ticket.TicketNo, releaseId: Number(releaseId) }), 'Tagged to release!')}>
            Tag to Release
          </button>
        </div>
        <button disabled={busy} className="text-sm text-red-600 hover:underline"
          onClick={() => {
            const reason = window.prompt('Reason for declining this ticket:');
            if (reason && reason.trim()) run(() => callApi('declineTicket', { ticketNo: ticket.TicketNo, reason: reason.trim() }), 'Ticket declined');
          }}>
          Decline this ticket
        </button>
      </div>
    );
  }

  if (ticket.Status === 'Version Tagged' && canTriage) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
        <select value={developer} onChange={e => setDeveloper(e.target.value)} className={selCls}>
          <option value="">Select developer...</option>
          {safeArr(masterData?.developers).map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <button disabled={busy || !developer} className={btnCls}
          onClick={() => run(() => callApi('assignDeveloper', { ticketNo: ticket.TicketNo, developer }), 'Developer assigned!')}>
          Assign Developer
        </button>
      </div>
    );
  }

  if (ticket.Status === 'Not Estimated' && (isOwnDeveloper || isAdmin)) {
    return (
      <button disabled={busy} className={btnCls}
        onClick={() => openModal('setEstHours', { ticketNo: ticket.TicketNo })}>
        Set Estimate
      </button>
    );
  }

  if (ticket.Status === 'Estimated' && (isOwnDeveloper || isAdmin)) {
    return (
      <button disabled={busy} className={`${btnCls} bg-violet-600 hover:bg-violet-700`}
        onClick={() => openModal('schedule', { ticketNo: ticket.TicketNo, description: ticket.Description })}>
        Schedule
      </button>
    );
  }

  if (['Scheduled', 'Under Development'].includes(ticket.Status) && (isOwnDeveloper || isAdmin)) {
    return (
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} className={`${btnCls} bg-emerald-600 hover:bg-emerald-700`}
          onClick={() => openModal('logWork', { ticketNo: ticket.TicketNo, description: ticket.Description })}>
          Log Work
        </button>
        {ticket.Status === 'Under Development' && (
          <>
            <button disabled={busy} className={btnCls}
              onClick={() => run(() => callApi('markDevComplete', { ticketNo: ticket.TicketNo }), 'Marked development complete!')}>
              Mark Development Complete
            </button>
            <button disabled={busy} className="px-4 py-2 rounded-lg text-sm font-medium bg-gray-200 text-gray-700 hover:bg-gray-300 disabled:opacity-50"
              onClick={() => {
                const note = window.prompt('Note for holding this ticket (required):');
                if (note && note.trim()) run(() => callApi('holdTicket', { ticketNo: ticket.TicketNo, note: note.trim() }), 'Ticket put on hold');
              }}>
              Put on Hold
            </button>
          </>
        )}
      </div>
    );
  }

  if (ticket.Status === 'Hold') {
    return (
      <div className="space-y-2">
        {ticket.HoldNote && <p className="text-sm bg-gray-50 border border-gray-100 rounded-lg p-2 text-gray-600">{ticket.HoldNote}</p>}
        {(isOwnDeveloper || isAdmin) && (
          <button disabled={busy} className={btnCls}
            onClick={() => run(() => callApi('resumeTicket', { ticketNo: ticket.TicketNo }), 'Development resumed!')}>
            Resume Development
          </button>
        )}
      </div>
    );
  }

  if (ticket.Status === 'Development Testing In Progress') {
    return (
      <div className="space-y-2">
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg p-3 text-sm font-medium">
          ⚠ Needs rework — see testing notes below.
        </div>
        {(isOwnDeveloper || isAdmin) && (
          <div className="flex flex-wrap gap-2">
            <button disabled={busy} className={`${btnCls} bg-emerald-600 hover:bg-emerald-700`}
              onClick={() => openModal('logWork', { ticketNo: ticket.TicketNo, description: ticket.Description })}>
              Log Work
            </button>
            <button disabled={busy} className={btnCls}
              onClick={() => run(() => callApi('markDevComplete', { ticketNo: ticket.TicketNo }), 'Marked development complete!')}>
              Mark Development Complete
            </button>
          </div>
        )}
      </div>
    );
  }

  if (ticket.Status === 'Code Review & Merge' && canDeliver) {
    return (
      <button disabled={busy} className={btnCls}
        onClick={() => run(() => callApi('markCodeMerged', { ticketNo: ticket.TicketNo }), 'Code merged!')}>
        Mark Code Merged
      </button>
    );
  }

  if (ticket.Status === 'Development Completed' && canDeliver) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
        <select value={tester} onChange={e => setTester(e.target.value)} className={selCls}>
          <option value="">Select tester...</option>
          {safeArr(masterData?.supportStaff).map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <button disabled={busy || !tester} className={btnCls}
          onClick={() => run(() => callApi('assignTester', { ticketNo: ticket.TicketNo, tester }), 'Tester assigned!')}>
          Assign Tester
        </button>
      </div>
    );
  }

  if (ticket.Status === 'Under Testing') {
    if (isAssignedTester || isAdmin) {
      return <p className="text-sm text-gray-500">Record the test result from the Testing Queue page.</p>;
    }
    return <p className="text-sm text-gray-400 italic">Awaiting test result from {ticket.Tester || 'the assigned tester'}.</p>;
  }

  if (ticket.Status === 'Testing Completed') {
    return <p className="text-sm text-gray-400 italic">Passed testing — awaiting release finalize.</p>;
  }

  if (ticket.Status === 'Declined') {
    return <p className="text-sm text-gray-400 italic">Declined{ticket.DeclinedReason ? `: ${ticket.DeclinedReason}` : ''}.</p>;
  }

  if (ticket.Status === 'Released') {
    return <p className="text-sm text-emerald-600 italic">Released.</p>;
  }

  return <p className="text-sm text-gray-400 italic">No action available for you on this ticket right now.</p>;
}

const REASSIGNABLE_DEV_STATUSES = ['Not Estimated', 'Estimated', 'Scheduled', 'Under Development', 'Hold', 'Development Testing In Progress'];

/* ========== MANAGE TICKET ==========
   Corrections outside the normal forward flow: hand the ticket to another
   developer or tester, or move it to a different release. Admin/Team Lead/
   Delivery Manager only (tester changes: Admin/Delivery Manager). */
export function ManageTicket({ ticket, onChanged }: { ticket: Ticket; onChanged: () => void | Promise<void> }) {
  const { currentUser, masterData, callApi, showToast } = useStore();
  const [busy, setBusy] = useState(false);
  const [developer, setDeveloper] = useState('');
  const [releaseId, setReleaseId] = useState('');
  const [tester, setTester] = useState('');
  const [devRemark, setDevRemark] = useState('');
  const [releaseRemark, setReleaseRemark] = useState('');
  const [testerRemark, setTesterRemark] = useState('');

  const role = currentUser?.UserType || '';
  const canTriage = ['Admin', 'Team Lead', 'Delivery Manager'].includes(role);
  const canDeliver = ['Admin', 'Delivery Manager'].includes(role);

  const canChangeDeveloper = canTriage && REASSIGNABLE_DEV_STATUSES.includes(ticket.Status);
  const canMoveRelease = canTriage && !!ticket.ReleaseId && !['Released', 'Declined'].includes(ticket.Status);
  const canChangeTester = canDeliver && ticket.Status === 'Under Testing';
  if (!canChangeDeveloper && !canMoveRelease && !canChangeTester) return null;

  const today = new Date().toISOString().split('T')[0];
  const otherReleases = safeArr(masterData?.releases)
    .filter(r => r.id !== ticket.ReleaseId && ['Planning', 'Active'].includes(r.status))
    .filter(r => !r.plannedDevFreezeDate || today <= String(r.plannedDevFreezeDate).split('T')[0]);

  const run = async (fn: () => Promise<any>, successMsg: string, reset: () => void) => {
    setBusy(true);
    const r = await fn();
    if (r.success) { showToast(successMsg); reset(); await onChanged(); }
    else showToast(r.error || 'Action failed', 'error');
    setBusy(false);
  };

  const remarkBox = (value: string, onChange: (v: string) => void, placeholder: string) => (
    <textarea value={value} onChange={e => onChange(e.target.value)} rows={2} placeholder={placeholder}
      className={`${selCls} mt-2 resize-y`} />
  );

  const row = (label: string, control: React.ReactNode, hint?: string) => (
    <div>
      <p className="text-xs font-semibold text-gray-500 mb-1">{label}</p>
      {control}
      {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
    </div>
  );

  return (
    <div className="border-t pt-6 mt-6 space-y-4">
      <h4 className="font-semibold">Manage Ticket</h4>
      {canChangeDeveloper && row(`Change Developer (currently ${ticket.Developer || 'none'})`,
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
          <select value={developer} onChange={e => setDeveloper(e.target.value)} className={selCls}>
            <option value="">Select new developer...</option>
            {safeArr(masterData?.developers).filter(d => d !== ticket.Developer).map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <button disabled={busy || !developer || !devRemark.trim()} className={btnCls}
            onClick={() => {
              if (window.confirm(`Reassign ${ticket.TicketNo} from ${ticket.Developer || 'nobody'} to ${developer}?`))
                run(() => callApi('reassignDeveloper', { ticketNo: ticket.TicketNo, developer, remark: devRemark.trim() }),
                  'Developer reassigned!', () => { setDeveloper(''); setDevRemark(''); });
            }}>
            Reassign
          </button>
          <div className="sm:col-span-2">{remarkBox(devRemark, setDevRemark, 'Remark (required): why is this ticket being reassigned?')}</div>
        </div>,
        'Logged work stays with the previous developer. Their upcoming schedule for this ticket is removed so the new developer can plan it.'
      )}

      {canMoveRelease && row(`Move to Another Release (currently ${ticket.VersionReleaseNo || '—'})`,
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
          <select value={releaseId} onChange={e => setReleaseId(e.target.value)} className={selCls}>
            <option value="">Select release...</option>
            {otherReleases.map(r => <option key={r.id} value={r.id}>{r.name} ({r.releaseType})</option>)}
          </select>
          <button disabled={busy || !releaseId || !releaseRemark.trim()} className={btnCls}
            onClick={() => {
              const target = otherReleases.find(r => String(r.id) === releaseId);
              if (window.confirm(`Move ${ticket.TicketNo} from ${ticket.VersionReleaseNo} to ${target?.name}?`))
                run(() => callApi('moveRelease', { ticketNo: ticket.TicketNo, releaseId: Number(releaseId), remark: releaseRemark.trim() }),
                  'Moved to release!', () => { setReleaseId(''); setReleaseRemark(''); });
            }}>
            Move
          </button>
          <div className="sm:col-span-2">{remarkBox(releaseRemark, setReleaseRemark, 'Remark (required): why is this ticket moving to another release?')}</div>
        </div>,
        'The ticket keeps its current status. Only open releases whose freeze date hasn\'t passed are listed.'
      )}

      {canChangeTester && row(`Change Tester (currently ${ticket.Tester || 'none'})`,
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2">
          <select value={tester} onChange={e => setTester(e.target.value)} className={selCls}>
            <option value="">Select new tester...</option>
            {safeArr(masterData?.supportStaff).filter(s => s !== ticket.Tester).map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button disabled={busy || !tester || !testerRemark.trim()} className={btnCls}
            onClick={() => run(() => callApi('reassignTester', { ticketNo: ticket.TicketNo, tester, remark: testerRemark.trim() }),
              'Tester reassigned!', () => { setTester(''); setTesterRemark(''); })}>
            Reassign
          </button>
          <div className="sm:col-span-2">{remarkBox(testerRemark, setTesterRemark, 'Remark (required): why is the tester being changed?')}</div>
        </div>
      )}
    </div>
  );
}
