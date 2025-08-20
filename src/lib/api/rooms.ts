import { apiClient } from './client';

export const roomsApi = {
  // Room Types
  getRoomTypes: async () => (await apiClient.get('/rooms/types')).data,
  createRoomType: async (data: { name: string; description?: string }) => (await apiClient.post('/rooms/types', data)).data,
  deleteRoomType: async (id: number) => (await apiClient.delete(`/rooms/types/${id}`)).data,

  // Rooms
  getRooms: async () => (await apiClient.get('/rooms')).data,
  createRoom: async (data: { roomNumber: string; typeId: number; status?: string; images?: string[]; checklist?: any }) => (await apiClient.post('/rooms', data)).data,
  updateRoom: async (id: number, data: { roomNumber?: string; typeId?: number; status?: string; images?: string[]; checklist?: any }) => (await apiClient.put(`/rooms/${id}`, data)).data,
  deleteRoom: async (id: number) => (await apiClient.delete(`/rooms/${id}`)).data,
  updateRoomStatus: async (id: number, status: string) => (await apiClient.patch(`/rooms/${id}/status`, { status })).data,

  // Room Images
  uploadRoomImage: async (base64Image: string) => (await apiClient.post('/rooms/upload-image', { base64Image })).data,
  updateRoomImages: async (id: number, images: string[]) => (await apiClient.patch(`/rooms/${id}/images`, { images })).data,

  // Checklist Items
  getChecklistItems: async () => (await apiClient.get('/rooms/checklist-items')).data,
  createChecklistItem: async (data: { label: string; description?: string }) => (await apiClient.post('/rooms/checklist-items', data)).data,
  updateChecklistItem: async (id: number, data: { label: string; description?: string }) => (await apiClient.put(`/rooms/checklist-items/${id}`, data)).data,
  deleteChecklistItem: async (id: number) => (await apiClient.delete(`/rooms/checklist-items/${id}`)).data,

  // Room Checklist
  updateRoomChecklist: async (id: number, checklist: any) => (await apiClient.patch(`/rooms/${id}/checklist`, { checklist })).data,

  // Check-in and Check-out
  checkinRoom: async (id: number, data: any) => (await apiClient.post(`/rooms/${id}/checkin`, data)).data,
  checkoutRoom: async (id: number, data: any) => (await apiClient.post(`/rooms/${id}/checkout`, data)).data,
}; 