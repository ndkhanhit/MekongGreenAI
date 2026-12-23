const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || `API lỗi (${res.status})`);
  }
  return res.json();
}

export const v3Api = {
  // Dashboard
  getDashboard: () => request<any>('/workspace/dashboard'),

  // Meetings
  listMeetings: () => request<any[]>('/meetings'),
  getMeeting: (id: string) => request<any>(`/meetings/${id}`),
  createMeeting: (payload: any) =>
    request<any>('/meetings', { method: 'POST', body: JSON.stringify(payload) }),
  updateMeeting: (id: string, payload: any) =>
    request<any>(`/meetings/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteMeeting: (id: string) =>
    request<any>(`/meetings/${id}`, { method: 'DELETE' }),
  syncMeetingTasks: (id: string) =>
    request<any>(`/meetings/${id}/sync-tasks`, { method: 'POST' }),
  getMeetingDocxUrl: (id: string) => `${API_BASE}/meetings/${id}/export/docx`,

  // Members & Academic
  listMembers: (memberType?: string) =>
    request<any[]>(
      `/workspace/members${memberType && memberType !== 'ALL' ? `?memberType=${memberType}` : ''}`,
    ),
  createMember: (payload: any) =>
    request<any>('/workspace/members', { method: 'POST', body: JSON.stringify(payload) }),
  updateMember: (id: string, payload: any) =>
    request<any>(`/workspace/members/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Projects & Topics
  listProjects: (category?: string) =>
    request<any[]>(
      `/workspace/projects${category && category !== 'ALL' ? `?category=${category}` : ''}`,
    ),
  createProject: (payload: any) =>
    request<any>('/workspace/projects', { method: 'POST', body: JSON.stringify(payload) }),
  updateProject: (id: string, payload: any) =>
    request<any>(`/workspace/projects/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  toggleMilestone: (projectId: string, msId: string) =>
    request<any>(`/workspace/projects/${projectId}/milestones/${msId}/toggle`, {
      method: 'PATCH',
    }),

  // Tasks
  listTasks: (filters?: { status?: string; projectId?: string; sourceType?: string }) => {
    const q = new URLSearchParams();
    if (filters?.status && filters.status !== 'ALL') q.set('status', filters.status);
    if (filters?.projectId && filters.projectId !== 'ALL') q.set('projectId', filters.projectId);
    if (filters?.sourceType && filters.sourceType !== 'ALL') q.set('sourceType', filters.sourceType);
    const qs = q.toString();
    return request<any[]>(`/workspace/tasks${qs ? `?${qs}` : ''}`);
  },
  createTask: (payload: any) =>
    request<any>('/workspace/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  updateTask: (id: string, payload: any) =>
    request<any>(`/workspace/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteTask: (id: string) =>
    request<any>(`/workspace/tasks/${id}`, { method: 'DELETE' }),

  // Daily Work Logs / Remote Check-in & Stipend
  listDailyLogs: (memberId?: string) =>
    request<any[]>(
      `/workspace/daily-logs${memberId && memberId !== 'ALL' ? `?memberId=${memberId}` : ''}`,
    ),
  createDailyLog: (payload: any) =>
    request<any>('/workspace/daily-logs', { method: 'POST', body: JSON.stringify(payload) }),
  approveDailyLog: (id: string, approvedByLead: boolean) =>
    request<any>(`/workspace/daily-logs/${id}/approve`, {
      method: 'PATCH',
      body: JSON.stringify({ approvedByLead }),
    }),

  // Subscriptions (AI Accounts)
  listSubscriptions: () => request<any[]>('/workspace/subscriptions'),
  createSubscription: (payload: any) =>
    request<any>('/workspace/subscriptions', { method: 'POST', body: JSON.stringify(payload) }),
  updateSubscription: (id: string, payload: any) =>
    request<any>(`/workspace/subscriptions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  // Leaves / WFH / Onsite
  listLeaves: (status?: string) =>
    request<any[]>(
      `/workspace/leaves${status && status !== 'ALL' ? `?status=${status}` : ''}`,
    ),
  createLeave: (payload: any) =>
    request<any>('/workspace/leaves', { method: 'POST', body: JSON.stringify(payload) }),
  updateLeaveStatus: (id: string, status: 'APPROVED' | 'REJECTED') =>
    request<any>(`/workspace/leaves/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  // AI Assistant
  chatAssistant: (message: string, activeUserId?: string) =>
    request<{
      reply: string;
      actionTaken?: string;
      data?: any;
      downloadUrl?: string;
      navigateTo?: string;
      suggestions?: string[];
    }>('/assistant/chat', {
      method: 'POST',
      body: JSON.stringify({ message, activeUserId }),
    }),
};
