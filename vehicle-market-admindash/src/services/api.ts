import axios from 'axios';

// Set per environment in .env.development / .env.production (or the CI build env).
export const API_URL: string = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api/v1').replace(/\/$/, '');
export const LOGS_WS_URL = `${API_URL.replace(/^http/, 'ws')}/logs/stream`;

// Admin API key: asked once per browser session, never baked into the bundle.
const KEY_STORAGE = 'adminApiKey';
export const getAdminKey = (): string => {
  let key = sessionStorage.getItem(KEY_STORAGE);
  if (!key) {
    key = window.prompt('Admin API key') ?? '';
    if (key) sessionStorage.setItem(KEY_STORAGE, key);
  }
  return key;
};
export const clearAdminKey = () => sessionStorage.removeItem(KEY_STORAGE);

const api = axios.create({ baseURL: API_URL });

// Write operations (scrape triggers) need the admin key.
api.interceptors.request.use((config) => {
  if (config.method === 'post') config.headers['X-API-Key'] = getAdminKey();
  return config;
});
api.interceptors.response.use(undefined, (error) => {
  if (error.response?.status === 401) clearAdminKey();
  return Promise.reject(error);
});

// Analytics API
export const getMarketSummary = async () => {
  const { data } = await api.get('/analytics/summary');
  return data;
};

export const getBrandAnalytics = async () => {
  const { data } = await api.get('/analytics/daily/brands');
  return data;
};

export const getDailyHistory = async () => {
  const { data } = await api.get('/analytics/daily/history', { params: { days: 30 } });
  return data;
};

// Scraper API
export const getScrapeStatus = async () => {
  const { data } = await api.get('/scrape/status');
  return data;
};

export const triggerFullScrape = async () => {
  const { data } = await api.post('/scrape/trigger');
  return data;
};

export const triggerBrandScrape = async (brand: string) => {
  const { data } = await api.post(`/scrape/trigger/brand/${brand}`);
  return data;
};

export const getAvailableBrands = async () => {
  const { data } = await api.get('/scrape/brands');
  return data;
};

// System API (using basic health endpoint)
export const getHealth = async () => {
  const { data } = await axios.get(new URL('/health', API_URL).toString());
  return data;
};

export default api;
