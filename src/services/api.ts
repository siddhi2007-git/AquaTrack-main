import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const isLocalhostRuntime =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
const isLocalDev = import.meta.env.DEV && isLocalhostRuntime;
const rawApiUrl = (import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/+$/, '');
export const IS_API_CONFIGURED = Boolean(rawApiUrl) || isLocalDev;
export const API_BASE_URL = rawApiUrl || (isLocalDev ? 'http://127.0.0.1:8000' : '');
export const API_PREFIX_URL = API_BASE_URL
  ? API_BASE_URL.endsWith('/api')
    ? API_BASE_URL
    : `${API_BASE_URL}/api`
  : '/api';

// Keep JWT tokens in memory (never localStorage) to prevent XSS token exfiltration
let accessToken: string | null = null;
let refreshToken: string | null = null;

export function setAuthTokens(access: string | null, refresh: string | null) {
  accessToken = access;
  refreshToken = refresh;
}

export function getAccessToken(): string | null {
  return accessToken;
}

export function clearAuthTokens() {
  accessToken = null;
  refreshToken = null;
}

export const apiClient = axios.create({
  baseURL: API_PREFIX_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken && config.headers) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (error.response?.status === 401 && refreshToken && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;
      try {
        const res = await axios.post(`${API_PREFIX_URL}/auth/token/refresh/`, {
          refresh: refreshToken,
        });
        accessToken = res.data.access;
        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        }
        return apiClient(originalRequest);
      } catch {
        clearAuthTokens();
      }
    }
    return Promise.reject(error);
  }
);

export const djangoApi = {
  // Health check
  health: () => apiClient.get('/health/'),

  // Module 1: Accounts / JWT Auth
  login: (username: string, password: string) =>
    apiClient.post('/auth/login/', { username, password }),
  register: (payload: {
    username: string;
    email: string;
    password: string;
    first_name: string;
    last_name: string;
    experience_level?: string;
  }) => apiClient.post('/auth/register/', payload),
  logout: () => apiClient.post('/auth/logout/', { refresh: refreshToken }),
  getProfile: () => apiClient.get('/auth/profile/'),
  updateProfile: (payload: Record<string, unknown>) => apiClient.patch('/auth/profile/', payload),
  requestPasswordReset: (email: string) => apiClient.post('/auth/password-reset/', { email }),

  // Module 2: Aquariums
  listAquariums: (params?: Record<string, string>) => apiClient.get('/aquariums/', { params }),
  createAquarium: (payload: Record<string, unknown>) => apiClient.post('/aquariums/', payload),
  updateAquarium: (id: string, payload: Record<string, unknown>) =>
    apiClient.patch(`/aquariums/${id}/`, payload),
  deleteAquarium: (id: string) => apiClient.delete(`/aquariums/${id}/`),

  // Module 3: Water Quality
  listWaterTests: (aquariumId?: string) =>
    apiClient.get('/water-quality/tests/', { params: aquariumId ? { aquarium: aquariumId } : {} }),
  createWaterTest: (payload: Record<string, unknown>) =>
    apiClient.post('/water-quality/tests/', payload),
  updateWaterTest: (id: string, payload: Record<string, unknown>) =>
    apiClient.patch(`/water-quality/tests/${id}/`, payload),
  deleteWaterTest: (id: string) => apiClient.delete(`/water-quality/tests/${id}/`),

  // Module 4: AI Assistant (Gemini on Django server)
  askCopilot: (payload: { aquarium_id: string; message: string; intent?: string }) =>
    apiClient.post('/ai/chat/', payload),
  listConversations: (aquariumId?: string) =>
    apiClient.get('/ai/conversations/', { params: aquariumId ? { aquarium: aquariumId } : {} }),

  // Module 5: Livestock
  listLivestock: (aquariumId?: string) =>
    apiClient.get('/livestock/', { params: aquariumId ? { aquarium: aquariumId } : {} }),
  createLivestock: (payload: Record<string, unknown>) => apiClient.post('/livestock/', payload),
  deleteLivestock: (id: string) => apiClient.delete(`/livestock/${id}/`),

  // Module 6: Compatibility
  checkCompatibility: (speciesAId: string, speciesBId: string) =>
    apiClient.post('/compatibility/check/', { species_a: speciesAId, species_b: speciesBId }),

  // Module 7: Maintenance
  listMaintenanceTasks: (aquariumId?: string) =>
    apiClient.get('/maintenance/tasks/', { params: aquariumId ? { aquarium: aquariumId } : {} }),
  createMaintenanceTask: (payload: Record<string, unknown>) =>
    apiClient.post('/maintenance/tasks/', payload),
  completeMaintenanceTask: (id: string, notes?: string) =>
    apiClient.post(`/maintenance/tasks/${id}/complete/`, { notes: notes ?? '' }),

  // Module 9: Equipment
  listEquipment: (aquariumId?: string) =>
    apiClient.get('/equipment/', { params: aquariumId ? { aquarium: aquariumId } : {} }),
  createEquipment: (payload: Record<string, unknown>) => apiClient.post('/equipment/', payload),

  // Module 10: Expenses
  listExpenses: (aquariumId?: string) =>
    apiClient.get('/expenses/', { params: aquariumId ? { aquarium: aquariumId } : {} }),
  createExpense: (payload: Record<string, unknown>) => apiClient.post('/expenses/', payload),

  // Module 11: Journal
  listJournalEntries: (aquariumId?: string) =>
    apiClient.get('/journal/', { params: aquariumId ? { aquarium: aquariumId } : {} }),
  createJournalEntry: (payload: Record<string, unknown>) => apiClient.post('/journal/', payload),

  // Module 12: Analytics
  getAnalyticsSummary: (aquariumId?: string) =>
    apiClient.get('/analytics/summary/', { params: aquariumId ? { aquarium: aquariumId } : {} }),

  // Intelligence Suite: Digital Twin, Early Warnings, What-If Lab, Aquarium Passport
  getDigitalTwin: (aquariumId: string) => apiClient.get(`/aquariums/${aquariumId}/digital-twin/`),
  getEarlyWarnings: (aquariumId: string) =>
    apiClient.get('/water-quality/early-warnings/', { params: { aquarium: aquariumId } }),
  runWhatIfSimulation: (payload: Record<string, unknown>) =>
    apiClient.post('/calculators/what-if/', payload),
  updatePassportSettings: (aquariumId: string, payload: Record<string, unknown>) =>
    apiClient.patch(`/aquariums/${aquariumId}/passport/`, payload),
  regeneratePassportToken: (aquariumId: string) =>
    apiClient.post(`/aquariums/${aquariumId}/passport/regenerate/`),
  getPublicPassport: (token: string) =>
    axios.get(`${API_PREFIX_URL}/aquariums/passport/${encodeURIComponent(token)}/`, { timeout: 15000 }),
};
