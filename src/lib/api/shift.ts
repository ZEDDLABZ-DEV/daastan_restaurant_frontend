import apiClient from './client';

export const shiftApi = {
  start: async () => (await apiClient.post('/shifts/start')).data,
  end: async () => (await apiClient.post('/shifts/end')).data,
  getActive: async () => (await apiClient.get('/shifts/active')).data,
  getHistory: async () => (await apiClient.get('/shifts/history')).data,
  getAll: async () => (await apiClient.get('/shifts/all')).data,
}; 