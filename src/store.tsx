import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { apiCall } from './api';
import type { User, Ticket, DeveloperLog, TicketComment, TicketFile, MasterData, AppNotification, PageType, ReleaseOption } from './types';

export const safeArr = <T,>(arr?: T[] | null): T[] => Array.isArray(arr) ? arr.filter(x => x !== null && x !== undefined) : [];

interface ToastData { message: string; type: 'success' | 'error' }
interface ModalData { ticketNo?: string; description?: string; [key: string]: unknown }

interface StoreContextType {
  currentUser: User | null;
  masterData: MasterData;
  allTickets: Ticket[];
  developerLogs: DeveloperLog[];
  allComments: TicketComment[];
  allFiles: TicketFile[];
  allUsers: User[];
  notifications: AppNotification[];
  currentPage: PageType;
  selectedTicketNo: string | null;
  isInitializing: boolean;
  isLoading: boolean;
  toast: ToastData | null;
  activeModal: string | null;
  modalData: ModalData;
  sidebarOpen: boolean;
  callApi: (action: string, data?: Record<string, unknown>) => Promise<any>;
  login: (user: string, password: string) => Promise<boolean>;
  signup: (data: { user: string; email: string; phone: string; password: string }) => Promise<boolean>;
  logout: () => void;
  navigate: (page: PageType, ticketNo?: string | null) => void;
  refreshData: () => Promise<void>;
  showToast: (message: string, type?: 'success' | 'error') => void;
  openModal: (modal: string, data?: ModalData) => void;
  closeModal: () => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  updateProfile: (data: { email: string; phone: string; password?: string }) => Promise<boolean>;
  viewTicket: (ticketNo: string) => void;
  loadMasterData: () => Promise<void>;
  readNotifications: string[];
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  subscribeToPush: () => Promise<boolean>;
  appSettings: Record<string, string>;
  loadSettings: () => Promise<void>;
  updateAppSetting: (key: string, value: string) => Promise<boolean>;
  allReleases: ReleaseOption[];
  loadReleases: () => Promise<void>;
}

// Note: You must replace this with your generated VAPID Public Key
const PUBLIC_VAPID_KEY = 'YOUR_PUBLIC_VAPID_KEY_HERE'; 

function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

const defaultMaster: MasterData = { clients: [], crTypes: [], versions: [], userTypes: [], developers: [], supportStaff: [], ticketTypes: [], releases: [] };
const StoreContext = createContext<StoreContextType | null>(null);

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [masterData, setMasterData] = useState<MasterData>(defaultMaster);
  const [appSettings, setAppSettings] = useState<Record<string, string>>({});
  const [allReleases, setAllReleases] = useState<ReleaseOption[]>([]);
  const [allTickets, setAllTickets] = useState<Ticket[]>([]);
  const [developerLogs, setDeveloperLogs] = useState<DeveloperLog[]>([]);
  const [allComments, setAllComments] = useState<TicketComment[]>([]);
  const [allFiles, setAllFiles] = useState<TicketFile[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [readNotifications, setReadNotifications] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem('readNotifs') || '[]'); } catch { return []; } });
  const [selectedTicketNo, setSelectedTicketNo] = useState<string | null>(null);
  const [loadingCounter, setLoadingCounter] = useState(0);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [modalData, setModalData] = useState<ModalData>({});
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [initialized, setInitialized] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const routerNavigate = useNavigate();
  const location = useLocation();
  const currentPage = (location.pathname.substring(1) || 'dashboard') as PageType;

  const isLoading = loadingCounter > 0;

  const callApi = useCallback(async (action: string, data: Record<string, unknown> = {}) => {
    setLoadingCounter(p => p + 1);
    try { return await apiCall(action, data); }
    finally { setLoadingCounter(p => Math.max(0, p - 1)); }
  }, []);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }, []);

  const markAsRead = useCallback((id: string) => {
    setReadNotifications(prev => {
      const next = Array.from(new Set([...prev, id]));
      localStorage.setItem('readNotifs', JSON.stringify(next));
      return next;
    });
  }, []);

  const markAllAsRead = useCallback(() => {
    const allIds = notifications.map(n => n.id);
    setReadNotifications(allIds);
    localStorage.setItem('readNotifs', JSON.stringify(allIds));
  }, [notifications]);

  const subscribeToPush = useCallback(async () => {
    if (!currentUser) return false;
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      showToast('Push notifications are not supported by your browser', 'error');
      return false;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      const permission = await Notification.requestPermission();
      
      if (permission !== 'granted') {
        showToast('Notification permission denied', 'error');
        return false;
      }

      const existingSub = await registration.pushManager.getSubscription();
      const subscription = existingSub || await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(PUBLIC_VAPID_KEY)
      });

      // Send the subscription object to your backend
      const r = await callApi('savePushSubscription', { user: currentUser.User, subscription });
      if (r.success) { showToast('Successfully subscribed to real-time alerts!'); return true; }
      showToast(r.error || 'Failed to save subscription on server', 'error'); return false;
    } catch (error) {
      console.error('Push subscription error:', error);
      showToast('Failed to subscribe to notifications', 'error');
      return false;
    }
  }, [currentUser, callApi, showToast]);

  const loadUsers = useCallback(async () => {
    const r = await callApi('getUsers');
    if (r?.success) setAllUsers(r.users);
  }, [callApi]);

  const loadMasterData = useCallback(async () => {
    const r = await callApi('getMasterData');
    if (r?.success) setMasterData({ ...defaultMaster, ...(r.data || {}) });
  }, [callApi]);

  const loadSettings = useCallback(async () => {
    const r = await callApi('getSettings');
    if (r?.success) setAppSettings(r.settings || {});
  }, [callApi]);

  const loadReleases = useCallback(async () => {
    const r = await callApi('getReleases');
    if (r?.success) {
      setAllReleases(safeArr(r.releases).map((row: any): ReleaseOption => ({
        id: row.id,
        name: row.name,
        status: row.status,
        releaseType: row.release_type,
        description: row.description,
        plannedDevFreezeDate: row.planned_dev_freeze_date,
        plannedMergeReviewStartDate: row.planned_merge_review_start_date,
        plannedTestReleaseDate: row.planned_test_release_date,
        plannedFinalReleaseDate: row.planned_final_release_date,
        actualTestReleaseDate: row.actual_test_release_date,
        actualReleaseDate: row.actual_release_date,
        totalTickets: Number(row.total_tickets) || 0,
        openTickets: Number(row.open_tickets) || 0,
      })));
    }
  }, [callApi]);

  const updateAppSetting = useCallback(async (key: string, value: string) => {
    const r = await callApi('updateSetting', { key, value });
    if (r.success) {
      setAppSettings(prev => ({ ...prev, [key]: value }));
      return true;
    }
    showToast(r.error || 'Failed to update setting', 'error');
    return false;
  }, [callApi, showToast]);

  const refreshData = useCallback(async () => {
    const [tR, lR, cR, fR] = await Promise.all([
      callApi('getTickets'), callApi('getDeveloperLogs'),
      callApi('getComments'), callApi('getFiles'),
    ]);
    if (tR?.success) {
      const tickets: Ticket[] = tR.tickets;
      tickets.sort((a: Ticket, b: Ticket) => new Date(b.DateTime).getTime() - new Date(a.DateTime).getTime());
      setAllTickets(tickets);
    }
    if (lR?.success) setDeveloperLogs(lR.logs);
    if (cR?.success) setAllComments(cR.comments);
    if (fR?.success) setAllFiles(fR.files);
  }, [callApi]);

  // This function generates in-app notifications based on the current state of tickets and comments.
  // It's designed to be more targeted than a simple broadcast to avoid notification fatigue.
  const generateNotifications = useCallback((user: User | null, tickets: Ticket[], comments: TicketComment[]): AppNotification[] => {
    if (!user) return [];
    const notifs: AppNotification[] = [];
    const userIsAdmin = user.UserType === 'Admin';

    // --- Ticket Status Notifications ---
    // This approach generates notifications from current state, not from a history of events.
    // This means we can't show "Status changed from X to Y".
    // Also, the uniqueness of notification IDs depends on the ticket's last update time.
    tickets.forEach(t => {
      const id = `${t.TicketNo}-${t.Status}-${t.DateTime}`;
      const isCreator = user.User === t.User;
      const isDeveloper = user.User === t.Developer;

      // 1. New Ticket for Admins/Team Leads to triage (tag to a release)
      if (t.Status === 'Unassigned' && (userIsAdmin || user.UserType === 'Team Lead')) {
        notifs.push({ id, type: 'new', title: 'New Ticket', message: `${t.TicketNo} created by ${t.User}`, ticketNo: t.TicketNo, date: t.DateTime });
      }

      // 2. Assignment for Developer AND Creator
      if (t.Status === 'Not Estimated') {
        if (isDeveloper) {
          notifs.push({ id, type: 'assignment', title: 'New Assignment', message: `You have been assigned to ${t.TicketNo}`, ticketNo: t.TicketNo, date: t.DateTime });
        }
        // Notify creator if they aren't the developer who was just notified
        if (isCreator && !isDeveloper) {
          notifs.push({ id: `${id}-creator`, type: 'status_change', title: 'Ticket Assigned', message: `${t.TicketNo} is assigned to ${t.Developer}`, ticketNo: t.TicketNo, date: t.DateTime });
        }
      }

      // 3. Release for Creator, Developer, and Admins
      if (t.Status === 'Released' && (isCreator || isDeveloper || userIsAdmin)) {
        notifs.push({ id, type: 'release', title: 'Ticket Released', message: `${t.TicketNo} has been released`, ticketNo: t.TicketNo, date: t.DateTime });
      }

      // 4. Decline for Creator
      if (t.Status === 'Declined' && isCreator) {
        notifs.push({ id, type: 'status_change', title: 'Ticket Declined', message: `${t.TicketNo} has been declined`, ticketNo: t.TicketNo, date: t.DateTime });
      }

      // 5. Status update for Creator when it goes to testing
      if (t.Status === 'Under Testing' && isCreator) {
        notifs.push({ id, type: 'status_change', title: 'Ready for Testing', message: `${t.TicketNo} is now under testing`, ticketNo: t.TicketNo, date: t.DateTime });
      }

      // 6. Needs-rework loop for the Developer and triage roles
      if (t.Status === 'Development Testing In Progress' && (isDeveloper || userIsAdmin || ['Team Lead', 'Manager', 'Delivery Manager'].includes(user.UserType))) {
        notifs.push({ id, type: 'status_change', title: 'Needs Rework', message: `${t.TicketNo} failed testing and needs rework`, ticketNo: t.TicketNo, date: t.DateTime });
      }
    });

    // --- Comment Notifications ---
    comments.forEach(c => {
      if (c.User === user.User) return; // Don't notify about own comments

      const ticket = tickets.find(t => t.TicketNo === c.TicketNo);
      if (!ticket) return;

      const isCreator = user.User === ticket.User;
      const isDeveloper = user.User === ticket.Developer;

      // Notify creator, developer, or any admin
      if (isCreator || isDeveloper || userIsAdmin) {
        const id = `comment-${c.CommentID}`;
        notifs.push({
          id, type: 'new_comment', title: `New Comment on ${c.TicketNo}`,
          message: `${c.User}: ${c.Comment.substring(0, 100)}${c.Comment.length > 100 ? '...' : ''}`,
          ticketNo: c.TicketNo, date: c.DateTime
        });
      }
    });

    // Sort combined notifications by date descending so the newest pop up first
    notifs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Deduplicate notifications by ID, keeping the first one (newest)
    const uniqueNotifs = Array.from(new Map(notifs.map(n => [n.id, n])).values());

    return uniqueNotifs.slice(0, 50);
  }, []);

  const login = useCallback(async (user: string, password: string) => {
    const r = await callApi('login', { user, password });
    if (r.success) {
      setCurrentUser(r.user);
      localStorage.setItem('rememberedUser', JSON.stringify(r.user));
      routerNavigate('/dashboard');
      return true;
    }
    showToast(r.error || 'Login failed', 'error');
    return false;
  }, [callApi, showToast]);

  const signup = useCallback(async (data: { user: string; email: string; phone: string; password: string }) => {
    const r = await callApi('signup', data);
    if (r.success) { showToast('Account created! Please login.'); await loadUsers(); return true; }
    showToast(r.error || 'Signup failed', 'error');
    return false;
  }, [callApi, showToast, loadUsers]);

  const logout = useCallback(() => {
    setCurrentUser(null);
    setInitialized(false);
    localStorage.removeItem('rememberedUser');
    localStorage.removeItem('authToken');
    routerNavigate('/');
    setAllTickets([]);
    setDeveloperLogs([]);
    setAllComments([]);
    setAllFiles([]);
    setNotifications([]);
  }, []);

  const navigate = useCallback((page: PageType, ticketNo: string | null = null) => {
    if (ticketNo !== undefined && ticketNo !== null) setSelectedTicketNo(ticketNo);
    setSidebarOpen(false);
    routerNavigate(`/${page}`);
  }, [routerNavigate]);

  const viewTicket = useCallback((ticketNo: string) => {
    setSelectedTicketNo(ticketNo);
    setSidebarOpen(false);
    routerNavigate('/ticketDetail');
    window.scrollTo(0, 0);
  }, [routerNavigate]);

  const openModal = useCallback((modal: string, data: ModalData = {}) => {
    setActiveModal(modal);
    setModalData(data);
  }, []);

  const closeModal = useCallback(() => { setActiveModal(null); setModalData({}); }, []);

  const toggleSidebar = useCallback(() => setSidebarOpen(p => !p), []);

  const updateProfile = useCallback(async (data: { email: string; phone: string; password?: string }) => {
    if (!currentUser) return false;
    const r = await callApi('updateUserProfile', { user: currentUser.User, ...data });
    if (r.success) {
      showToast('Profile updated!');
      setCurrentUser(p => p ? { ...p, Email: data.email, Phone: data.phone } : null);
      return true;
    }
    showToast(r.error || 'Update failed', 'error');
    return false;
  }, [currentUser, callApi, showToast]);

  // Init on mount
  useEffect(() => {
    const rem = localStorage.getItem('rememberedUser');
    if (rem) { try { setCurrentUser(JSON.parse(rem)); } catch { /* ignore */ } }
    loadUsers().finally(() => setIsInitializing(false));
  }, []); // eslint-disable-line

  // Init app when user logs in
  useEffect(() => {
    if (currentUser && !initialized) {
      setInitialized(true);
      (async () => { await Promise.all([loadMasterData(), refreshData(), loadSettings(), loadReleases()]); })();
    }
  }, [currentUser, initialized]); // eslint-disable-line

  // A stale/expired session (e.g. the 1-day token outliving the "remembered"
  // login) used to leave the app showing a logged-in shell with every data
  // call silently failing - nothing ever told the user to log back in. api.ts
  // detects that case, clears the dead token, and fires this event so we can
  // drop back to a clean login screen instead.
  useEffect(() => {
    const onSessionExpired = () => {
      logout();
      showToast('Your session expired. Please log in again.', 'error');
    };
    window.addEventListener('auth:session-expired', onSessionExpired);
    return () => window.removeEventListener('auth:session-expired', onSessionExpired);
  }, [logout, showToast]);

  // Notifications
  useEffect(() => {
    setNotifications(generateNotifications(currentUser, allTickets, allComments));
  }, [currentUser, allTickets, allComments, generateNotifications]);

  const value: StoreContextType = {
    currentUser, masterData, allTickets, developerLogs, allComments, allFiles,
    allUsers, notifications, currentPage, selectedTicketNo, isInitializing, isLoading, toast,
    activeModal, modalData, sidebarOpen,
    callApi, login, signup, logout, navigate, refreshData, showToast,
    openModal, closeModal, toggleSidebar, setSidebarOpen, updateProfile, viewTicket,
    loadMasterData, readNotifications, markAsRead, markAllAsRead, subscribeToPush,
    appSettings, loadSettings, updateAppSetting,
    allReleases, loadReleases,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
