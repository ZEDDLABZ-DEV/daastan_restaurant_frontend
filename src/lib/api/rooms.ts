import { apiClient } from './client';

export const roomsApi = {
  // Room Types
  getRoomTypes: async () => (await apiClient.get('/rooms/types')).data,
  createRoomType: async (data: { name: string; description?: string; basePrice?: string | number; corporatePrice?: string | number }) => (await apiClient.post('/rooms/types', data)).data,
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
  createChecklistItem: async (data: { label: string; description?: string; category?: string }) => (await apiClient.post('/rooms/checklist-items', data)).data,
  updateChecklistItem: async (id: number, data: { label: string; description?: string; category?: string }) => (await apiClient.put(`/rooms/checklist-items/${id}`, data)).data,
  deleteChecklistItem: async (id: number) => (await apiClient.delete(`/rooms/checklist-items/${id}`)).data,

  // Room Checklist
  updateRoomChecklist: async (id: number, checklist: any) => (await apiClient.patch(`/rooms/${id}/checklist`, { checklist })).data,

  // Check-in and Check-out
  checkinRoom: async (id: number, data: any) => (await apiClient.post(`/rooms/${id}/checkin`, data)).data,
  checkoutRoom: async (id: number, data: any) => (await apiClient.post(`/rooms/${id}/checkout`, data)).data,

  // Room Pricing
  getRoomPricing: async () => (await apiClient.get('/rooms/pricing')).data,
  createRoomPricing: async (data: {
    roomTypeId: number;
    category: string;
    basePrice: number;
    pricePerHour: number;
    pricePerDay: number;
  }) => (await apiClient.post('/rooms/pricing', data)).data,
  updateRoomPricing: async (id: number, data: {
    basePrice?: number;
    pricePerHour?: number;
    pricePerDay?: number;
    isActive?: boolean;
  }) => (await apiClient.put(`/rooms/pricing/${id}`, data)).data,
  deleteRoomPricing: async (id: number) => (await apiClient.delete(`/rooms/pricing/${id}`)).data,

  // Room Bookings
  getRoomBookings: async (status?: string) => {
    const params = status ? `?status=${status}` : '';
    return (await apiClient.get(`/rooms/bookings${params}`)).data;
  },
  createRoomBooking: async (data: {
    roomId: number;
    bookingType: 'INDIVIDUAL' | 'CORPORATE';
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    companyName?: string;
    companyGST?: string;
    companyNumber?: string;
    checkInTime: string;
    checkOutTime?: string;
    occupancy: number;
    notes?: string;
    guestDetails?: any;
    hasExtraBedding?: boolean;
    extraBeddingCount?: number;
    mealsIncluded?: boolean;
    includedMeals?: string[];
    customPrice?: number;
    authorizedBy?: string;
    advanceAmount?: number;
    paymentMethod?: string;
    isGstApplicable?: boolean;
  }) => (await apiClient.post('/rooms/bookings', data)).data,
  updateRoomBooking: async (id: number, data: any) => (await apiClient.put(`/rooms/bookings/${id}`, data)).data,
  checkoutRoomBooking: async (id: number, data: {
    checkOutTime: string;
    finalAmount?: number;
    notes?: string;
    paymentMethod?: string;
    status?: string;
  }) => (await apiClient.post(`/rooms/bookings/${id}/checkout`, data)).data,
  cancelRoomBooking: async (id: number, data: { notes?: string }) => (await apiClient.post(`/rooms/bookings/${id}/cancel`, data)).data,
  getRoomDayClosingSummary: async (date: string) => (await apiClient.get(`/rooms/day-closing?date=${date}`)).data,
  getBookingSuggestions: async (field: string, query: string) =>
    (await apiClient.get(`/rooms/bookings/suggestions?field=${field}&query=${encodeURIComponent(query)}`)).data,
};