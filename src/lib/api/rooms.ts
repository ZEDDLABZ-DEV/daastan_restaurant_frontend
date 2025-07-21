import { apiClient } from './client';

export const roomsApi = {
  // Room Types
  getRoomTypes: async () => (await apiClient.get('/rooms/types')).data,
  createRoomType: async (data: { name: string; description?: string }) => (await apiClient.post('/rooms/types', data)).data,
  deleteRoomType: async (id: number) => (await apiClient.delete(`/rooms/types/${id}`)).data,

  // Rooms
  getRooms: async () => (await apiClient.get('/rooms')).data,
  createRoom: async (data: { roomNumber: string; typeId: number; status?: string }) => (await apiClient.post('/rooms', data)).data,
  updateRoom: async (id: number, data: { roomNumber?: string; typeId?: number; status?: string }) => (await apiClient.put(`/rooms/${id}`, data)).data,
  deleteRoom: async (id: number) => (await apiClient.delete(`/rooms/${id}`)).data,
  updateRoomStatus: async (id: number, status: string) => (await apiClient.patch(`/rooms/${id}/status`, { status })).data,
}; 