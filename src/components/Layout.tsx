import React from 'react';
import { useStore } from '../store';
import type { PageType } from '../types';
import {
  Home, Ticket, PlusCircle, Users, ClipboardList, Calendar, BarChart3,
  UserCog, CheckSquare, History, PauseCircle, Clock, Search,
  Bell, User, Menu, LogOut, X, Settings, GitBranch, Archive,
} from 'lucide-react';

interface MenuItem { id: PageType; icon: React.ReactNode; label: string }

const pageTitles: Record<string, string> = {
  dashboard: 'Dashboard', tickets: 'All Tickets', createTicket: 'Create New Ticket',
  ticketDetail: 'Ticket Details', myTickets: 'My Tickets', search: 'Search Tickets',
  currentTasks: 'Current Tasks', pastTickets: 'Past Tickets', holdTickets: 'Hold Tickets',
  mySchedule: 'My Schedule', logWork: 'Work Log', developers: 'Developers',
  devAssignments: 'Developer Assignments', schedule: 'Work Schedule',
  reports: 'Reports & Analytics', users: 'User Management', profile: 'My Profile', leaveReport: 'Leave Report',
  masters: 'Master Data', taskAnalysis: 'Task Analysis', workloadForecast: 'Workload Forecasting',
  releases: 'Releases', testingQueue: 'Testing Queue', archivedTickets: 'Archived Tickets',
  ticketStatusReport: 'Ticket Status Report', reassignmentReport: 'Reassignment Report',
};

function getMenuItems(ut: string, allowSupportCreateTicket: boolean): MenuItem[] {
  if (ut === 'Admin') return [
    { id: 'dashboard', icon: <Home size={20} />, label: 'Dashboard' },
    { id: 'tickets', icon: <Ticket size={20} />, label: 'All Tickets' },
    { id: 'createTicket', icon: <PlusCircle size={20} />, label: 'Create Ticket' },
    { id: 'archivedTickets', icon: <Archive size={20} />, label: 'Archived Tickets' },
    { id: 'developers', icon: <Users size={20} />, label: 'Developers' },
    { id: 'devAssignments', icon: <ClipboardList size={20} />, label: 'Dev Assignments' },
    { id: 'schedule', icon: <Calendar size={20} />, label: 'Work Schedule' },
    { id: 'reports', icon: <BarChart3 size={20} />, label: 'Reports & Analytics' },
    { id: 'taskAnalysis', icon: <BarChart3 size={20} />, label: 'Task Analysis' },
    { id: 'ticketStatusReport', icon: <BarChart3 size={20} />, label: 'Ticket Status Report' },
    { id: 'reassignmentReport', icon: <History size={20} />, label: 'Reassignment Report' },
    { id: 'workloadForecast', icon: <Calendar size={20} />, label: 'Workload Forecast' },
    { id: 'leaveReport', icon: <Calendar size={20} />, label: 'Leave Report' },
    { id: 'users', icon: <UserCog size={20} />, label: 'User Management' },
    { id: 'masters', icon: <Settings size={20} />, label: 'Master Data' },
  ];
  if (ut === 'Support Staff') return [
    { id: 'dashboard', icon: <Home size={20} />, label: 'Dashboard' },
    { id: 'myTickets', icon: <Ticket size={20} />, label: 'My Tickets' },
    ...(allowSupportCreateTicket ? [{ id: 'createTicket' as PageType, icon: <PlusCircle size={20} />, label: 'Create Ticket' }] : []),
    { id: 'search', icon: <Search size={20} />, label: 'Search Tickets' },
    { id: 'testingQueue', icon: <CheckSquare size={20} />, label: 'Testing Queue' },
  ];
  if (ut === 'HR') return [
    { id: 'dashboard', icon: <Home size={20} />, label: 'Dashboard' },
    { id: 'leaveReport', icon: <BarChart3 size={20} />, label: 'Leave Report' },
  ];
  if (ut === 'Delivery Manager') return [
    { id: 'dashboard', icon: <Home size={20} />, label: 'Dashboard' },
    { id: 'tickets', icon: <Ticket size={20} />, label: 'All Tickets' },
    { id: 'createTicket', icon: <PlusCircle size={20} />, label: 'Create Ticket' },
    { id: 'releases', icon: <GitBranch size={20} />, label: 'Releases' },
    { id: 'reports', icon: <BarChart3 size={20} />, label: 'Reports & Analytics' },
    { id: 'taskAnalysis', icon: <BarChart3 size={20} />, label: 'Task Analysis' },
    { id: 'reassignmentReport', icon: <History size={20} />, label: 'Reassignment Report' },
    { id: 'currentTasks', icon: <CheckSquare size={20} />, label: 'My Current Tasks' },
    { id: 'pastTickets', icon: <History size={20} />, label: 'My Past Tickets' },
    { id: 'holdTickets', icon: <PauseCircle size={20} />, label: 'My Hold Tickets' },
    { id: 'mySchedule', icon: <Calendar size={20} />, label: 'My Schedule' },
    { id: 'logWork', icon: <Clock size={20} />, label: 'My Work Log' },
  ];
  if (ut === 'Team Lead') return [
    { id: 'dashboard', icon: <Home size={20} />, label: 'Dashboard' },
    { id: 'tickets', icon: <Ticket size={20} />, label: 'All Tickets' },
    { id: 'createTicket', icon: <PlusCircle size={20} />, label: 'Create Ticket' },
    { id: 'releases', icon: <GitBranch size={20} />, label: 'Releases' },
    { id: 'schedule', icon: <Calendar size={20} />, label: 'Work Schedule' },
    { id: 'taskAnalysis', icon: <BarChart3 size={20} />, label: 'Task Analysis' },
    { id: 'workloadForecast', icon: <Calendar size={20} />, label: 'Workload Forecast' },
    { id: 'reassignmentReport', icon: <History size={20} />, label: 'Reassignment Report' },
    { id: 'leaveReport', icon: <Calendar size={20} />, label: 'Leave Report' },
    { id: 'currentTasks', icon: <CheckSquare size={20} />, label: 'My Current Tasks' },
    { id: 'pastTickets', icon: <History size={20} />, label: 'My Past Tickets' },
    { id: 'holdTickets', icon: <PauseCircle size={20} />, label: 'My Hold Tickets' },
    { id: 'mySchedule', icon: <Calendar size={20} />, label: 'My Schedule' },
    { id: 'logWork', icon: <Clock size={20} />, label: 'My Work Log' },
  ];
  if (ut === 'Manager') return [
    { id: 'dashboard', icon: <Home size={20} />, label: 'Dashboard' },
    { id: 'search', icon: <Search size={20} />, label: 'Search Tickets' },
    { id: 'testingQueue', icon: <CheckSquare size={20} />, label: 'Testing Queue' },
    { id: 'reports', icon: <BarChart3 size={20} />, label: 'Reports & Analytics' },
    { id: 'taskAnalysis', icon: <BarChart3 size={20} />, label: 'Task Analysis' },
    { id: 'workloadForecast', icon: <Calendar size={20} />, label: 'Workload Forecast' },
    { id: 'leaveReport', icon: <Calendar size={20} />, label: 'Leave Report' },
  ];
  return [
    { id: 'dashboard', icon: <Home size={20} />, label: 'Dashboard' },
    { id: 'currentTasks', icon: <CheckSquare size={20} />, label: 'Current Tasks' },
    { id: 'pastTickets', icon: <History size={20} />, label: 'Past Tickets' },
    { id: 'holdTickets', icon: <PauseCircle size={20} />, label: 'Hold Tickets' },
    { id: 'mySchedule', icon: <Calendar size={20} />, label: 'My Schedule' },
    { id: 'logWork', icon: <Clock size={20} />, label: 'Work Log' },
    { id: 'taskAnalysis', icon: <BarChart3 size={20} />, label: 'Task Analysis' },
  ];
}

export function Sidebar() {
  const { currentUser, currentPage, navigate, sidebarOpen, setSidebarOpen, logout, appSettings } = useStore();
  if (!currentUser) return null;
  const items = getMenuItems(currentUser.UserType, appSettings.allow_support_create_ticket !== 'false');

  return (
    <>
      {sidebarOpen && <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 md:hidden" onClick={() => setSidebarOpen(false)} />}
      <aside className={`fixed left-0 top-0 h-full w-64 bg-gray-900 text-white z-40 transform transition-transform duration-300 ease-in-out flex flex-col
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
        <div className="p-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
              <Ticket className="text-white" size={20} />
            </div>
            <span className="text-lg font-bold tracking-tight">CR Tickets</span>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto scrollbar-thin">
          {items.map(item => (
            <button key={item.id} onClick={() => navigate(item.id)}
              className={`w-full flex items-center px-4 py-2.5 rounded-xl text-sm transition-all duration-200 ${
                currentPage === item.id
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-900/30'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}>
              {item.icon}<span className="ml-3">{item.label}</span>
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-white/10">
          <div className="flex items-center mb-3">
            <div className="w-10 h-10 bg-white/10 rounded-full flex items-center justify-center">
              <User size={18} className="text-gray-300" />
            </div>
            <div className="ml-3 flex-1 min-w-0">
              <p className="font-medium text-sm truncate">{currentUser.User}</p>
              <p className="text-xs text-gray-500">{currentUser.UserType}</p>
            </div>
          </div>
          <button onClick={logout}
            className="w-full bg-red-500/15 text-red-400 py-2 rounded-lg hover:bg-red-500/25 transition flex items-center justify-center gap-2 text-sm font-medium">
            <LogOut size={16} /> Logout
          </button>
        </div>
      </aside>
    </>
  );
}

export function Header() {
  const { currentUser, currentPage, notifications, readNotifications, sidebarOpen, toggleSidebar, openModal, navigate } = useStore();
  if (!currentUser) return null;

  const unreadCount = notifications.filter(n => !readNotifications.includes(n.id)).length;

  return (
    <header className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-600 text-white px-4 py-3 sticky top-0 z-30 shadow-lg shadow-blue-900/20">
      <div className="flex items-center justify-between max-w-full">
        <div className="flex items-center gap-3">
          <button onClick={toggleSidebar} className="md:hidden p-1.5 hover:bg-white/10 rounded-lg transition">
            {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
          <h1 className="text-lg md:text-xl font-semibold truncate">{pageTitles[currentPage] || 'Dashboard'}</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => openModal('notifications')}
            className="relative w-10 h-10 bg-white/15 rounded-full flex items-center justify-center hover:bg-white/25 transition">
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white rounded-full min-w-[20px] h-5 text-[11px] flex items-center justify-center font-bold px-1">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          <button onClick={() => navigate('profile')}
            className="w-10 h-10 bg-white/15 rounded-full flex items-center justify-center hover:bg-white/25 transition">
            <User size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
