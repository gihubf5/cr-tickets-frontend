const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

type ApiPayload = Record<string, any>;

function getToken() {
  return localStorage.getItem('authToken');
}

function setToken(token?: string) {
  if (token) localStorage.setItem('authToken', token);
}

function buildUrl(path: string) {
  return `${API_BASE_URL}${path}`;
}

function authHeaders(json = true): HeadersInit {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (json) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

function base64ToBlob(content: string, mimeType?: string) {
  const byteCharacters = atob(content);
  const byteArrays = [];

  for (let offset = 0; offset < byteCharacters.length; offset += 512) {
    const slice = byteCharacters.slice(offset, offset + 512);
    const byteNumbers = new Array(slice.length);
    for (let i = 0; i < slice.length; i += 1) byteNumbers[i] = slice.charCodeAt(i);
    byteArrays.push(new Uint8Array(byteNumbers));
  }

  return new Blob(byteArrays, { type: mimeType || 'application/octet-stream' });
}

async function request(path: string, options: RequestInit = {}) {
  const response = await fetch(buildUrl(path), {
    ...options,
    headers: {
      ...authHeaders(!(options.body instanceof FormData)),
      ...(options.headers || {}),
    },
  });

  const text = await response.text();
  const body = text ? JSON.parse(text) : {};

  if (!response.ok) {
    // A missing/expired/invalid token (not a role-based "Access denied.")
    // means the stored session is dead - clear it and let the app know so it
    // can drop back to a clean login screen instead of silently leaving the
    // UI logged-in-looking but blank on every subsequent call.
    const sessionDead = response.status === 401 || (response.status === 403 && body.error === 'Invalid or expired token.');
    if (sessionDead && getToken()) {
      localStorage.removeItem('authToken');
      localStorage.removeItem('rememberedUser');
      window.dispatchEvent(new Event('auth:session-expired'));
    }
    return {
      success: false,
      error: body.error || body.message || `Request failed with status ${response.status}`,
    };
  }

  return body;
}

async function uploadFile(data: ApiPayload) {
  const form = new FormData();
  form.append('ticketNo', data.ticketNo || '');
  form.append('description', data.description || '');

  if (data.file instanceof File) {
    form.append('file', data.file);
  } else {
    const blob = base64ToBlob(data.content || '', data.mimeType);
    form.append('file', blob, data.fileName || 'upload');
  }

  return request('/api/files/upload', { method: 'POST', body: form });
}

const routes: Record<string, (data: ApiPayload) => Promise<any>> = {
  login: async data => {
    const result = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ user: data.user, password: data.password }),
    });
    setToken(result.token);
    return result;
  },
  signup: data => request('/api/auth/signup', { method: 'POST', body: JSON.stringify(data) }),
  // /api/auth/users and /api/auth/public-users return identical fields; the
  // only difference is /users requires a valid token AND is Admin-only. Using
  // it here broke the user list for any non-Admin (e.g. the Support Staff
  // dropdown in Create Ticket) whenever they had a valid token, and broke the
  // login screen's user picker whenever a stale/expired token happened to be
  // sitting in localStorage. Always use the public route - it's exactly what
  // it exists for.
  getUsers: () => request('/api/auth/public-users'),
  updateUserProfile: data => request('/api/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),

  getMasterData: () => request('/api/master-data'),

  getMasterList: data => request(`/api/masters/${data.type}`),
  createMasterEntry: data => request(`/api/masters/${data.type}`, {
    method: 'POST',
    body: JSON.stringify({ name: data.name, code: data.code }),
  }),
  updateMasterEntry: data => request(`/api/masters/${data.type}/${data.id}`, {
    method: 'PUT',
    body: JSON.stringify({ name: data.name, isActive: data.isActive, code: data.code }),
  }),
  deleteMasterEntry: data => request(`/api/masters/${data.type}/${data.id}`, { method: 'DELETE' }),

  getSettings: () => request('/api/settings'),
  updateSetting: data => request(`/api/settings/${data.key}`, {
    method: 'PUT',
    body: JSON.stringify({ value: data.value }),
  }),

  getTickets: () => request('/api/tickets'),
  getArchivedTickets: data => request(`/api/tickets/archived${data?.q ? `?q=${encodeURIComponent(data.q)}` : ''}`),
  createTicket: data => request('/api/tickets', { method: 'POST', body: JSON.stringify(data) }),
  updateTicket: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  getTicketTestCases: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}/test-cases`),
  getTicketActivity: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}/activity`),

  tagRelease: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}/release`, {
    method: 'PUT', body: JSON.stringify({ releaseId: data.releaseId }),
  }),
  declineTicket: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}/decline`, {
    method: 'POST', body: JSON.stringify({ reason: data.reason }),
  }),
  assignDeveloper: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}/developer`, {
    method: 'PUT', body: JSON.stringify({ developer: data.developer }),
  }),
  editTicketDescription: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}/description`, {
    method: 'PUT', body: JSON.stringify({ description: data.description }),
  }),
  improveText: data => request('/api/ai/improve-text', {
    method: 'POST', body: JSON.stringify({ text: data.text }),
  }),
  setEstimate: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}/estimate`, {
    method: 'PUT', body: JSON.stringify({ estimatedHours: data.estimatedHours }),
  }),
  holdTicket: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}/hold`, {
    method: 'POST', body: JSON.stringify({ note: data.note }),
  }),
  resumeTicket: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}/resume`, { method: 'POST' }),
  markDevComplete: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}/dev-complete`, { method: 'POST' }),
  markCodeMerged: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}/code-merged`, { method: 'POST' }),
  assignTester: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}/tester`, {
    method: 'PUT', body: JSON.stringify({ tester: data.tester }),
  }),
  reassignDeveloper: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}/reassign-developer`, {
    method: 'PUT', body: JSON.stringify({ developer: data.developer, remark: data.remark }),
  }),
  moveRelease: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}/move-release`, {
    method: 'PUT', body: JSON.stringify({ releaseId: data.releaseId, remark: data.remark }),
  }),
  reassignTester: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}/reassign-tester`, {
    method: 'PUT', body: JSON.stringify({ tester: data.tester, remark: data.remark }),
  }),
  getReassignments: data => {
    const params = new URLSearchParams();
    if (data?.type) params.set('type', data.type);
    if (data?.from) params.set('from', data.from);
    if (data?.to) params.set('to', data.to);
    if (data?.q) params.set('q', data.q);
    const qs = params.toString();
    return request(`/api/tickets/reassignments${qs ? `?${qs}` : ''}`);
  },
  submitTestResult: data => request(`/api/tickets/${encodeURIComponent(data.ticketNo)}/test-result`, {
    method: 'POST',
    body: JSON.stringify({ testCases: data.testCases, overallResult: data.overallResult, remarks: data.remarks }),
  }),

  getReleases: () => request('/api/releases'),
  getRelease: data => request(`/api/releases/${data.id}`),
  createRelease: data => request('/api/releases', { method: 'POST', body: JSON.stringify(data) }),
  updateRelease: data => request(`/api/releases/${data.id}`, { method: 'PUT', body: JSON.stringify(data) }),
  updateReleaseStatus: data => request(`/api/releases/${data.id}/status`, { method: 'PUT', body: JSON.stringify(data) }),
  updateReleaseEffort: data => request(`/api/releases/${data.id}/effort`, { method: 'PUT', body: JSON.stringify({ entries: data.entries }) }),
  deleteRelease: data => request(`/api/releases/${data.id}`, { method: 'DELETE' }),

  getDeveloperLogs: () => request('/api/dev-logs'),
  createSchedule: data => request('/api/dev-logs/schedule', { method: 'POST', body: JSON.stringify(data) }),
  updateSchedule: data => request(`/api/dev-logs/schedule/${encodeURIComponent(data.logId)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  deleteSchedule: data => request(`/api/dev-logs/schedule/${encodeURIComponent(data.logId)}`, { method: 'DELETE' }),
  logWork: data => request('/api/dev-logs/work', { method: 'POST', body: JSON.stringify(data) }),

  getComments: data => request(data.ticketNo ? `/api/comments/${encodeURIComponent(data.ticketNo)}` : '/api/comments'),
  addComment: data => request('/api/comments', { method: 'POST', body: JSON.stringify(data) }),

  getFiles: data => request(data.ticketNo ? `/api/files/${encodeURIComponent(data.ticketNo)}` : '/api/files'),
  uploadFile,

  sendEmailNotification: data => request('/api/notifications/email', { method: 'POST', body: JSON.stringify(data) }),
  savePushSubscription: data => request('/api/notifications/subscribe', { method: 'POST', body: JSON.stringify(data) }),
};

export async function apiCall(action: string, data: ApiPayload = {}): Promise<any> {
  try {
    const handler = routes[action];
    if (!handler) return { success: false, error: `Unsupported API action: ${action}` };
    return await handler(data);
  } catch (error: any) {
    console.error('API Error:', error);
    return { success: false, error: error.message };
  }
}
