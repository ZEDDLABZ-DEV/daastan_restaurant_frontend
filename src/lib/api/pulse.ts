import { apiClient } from './client';

// Override baseURL for pulseApi if needed
const pulseApiClient = apiClient;
pulseApiClient.defaults.baseURL = import.meta.env.VITE_API_URL;

export const pulseApi = {
  getMetrics: async () => (await pulseApiClient.get('/pulse-metrics')).data,
}; 