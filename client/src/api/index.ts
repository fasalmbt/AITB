import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  me: () => api.get('/auth/me'),
  login: (credentials: { email: string; password: string }) => api.post('/auth/login', credentials),
  registerEmployee: (data: { name: string; email: string; password: string }) => api.post('/auth/register-employee', data),
  getEmployees: () => api.get('/auth/employees'),
};

export const incidentsApi = {
  getAll: () => api.get('/incidents'),
  getById: (id: string) => api.get(`/incidents/${id}`),
  create: (data: { title: string; description: string; priority: string }) => api.post('/incidents', data),
  updateStatus: (id: string, status: string) => api.put(`/incidents/${id}/status`, { status }),
  getTimeline: (id: string) => api.get(`/incidents/${id}/timeline`),
  addTimelineEvent: (id: string, data: { content: string; type: string; tagged_user_id?: string }) => api.post(`/incidents/${id}/timeline`, data),
  editTimelineEvent: (eventId: string, data: { content: string }) => api.put(`/incidents/timeline/${eventId}`, data),
};

export const notificationsApi = {
  getAll: () => api.get('/notifications'),
  markRead: (id: string) => api.put(`/notifications/${id}/read`),
};

export default api;
