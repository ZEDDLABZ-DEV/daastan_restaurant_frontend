import { apiClient } from './client';

export interface KOTItem {
  itemId: number;
  quantity: number;
  isHalfPortion: boolean;
  modifiers?: any;
}

export interface KOT {
  id: number;
  kotNumber: string;
  status: string;
  total: number;
  customerName?: string;
  customerPhone?: string;
  kotNotes?: string;
  table?: {
    id: number;
    tableNumber: number;
    location?: string;
  };
  room?: {
    id: number;
    roomNumber: string;
  };
  items: KOTItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateKOTRequest {
  customerName?: string;
  customerPhone?: string;
  kotNotes?: string;
  tableId?: string;
  roomId?: string;
  items: KOTItem[];
}

export interface EditKOTRequest {
  customerName?: string;
  customerPhone?: string;
  kotNotes?: string;
  items: KOTItem[];
}

export interface ShiftKOTRequest {
  newTableId?: string;
  newRoomId?: string;
  reason?: string;
}

export const kotApi = {
  // Create a new KOT
  create: async (data: CreateKOTRequest): Promise<{ kotOrder: KOT }> => {
    const response = await apiClient.post('/kot', data);
    return response.data;
  },

  // Get all KOTs with optional filters
  getAll: async (params?: {
    status?: string;
    tableId?: string;
    roomId?: string;
  }): Promise<{ kots: KOT[] }> => {
    const response = await apiClient.get('/kot', { params });
    return response.data;
  },

  // Get a specific KOT by ID
  getById: async (id: number): Promise<{ kot: KOT }> => {
    const response = await apiClient.get(`/kot/${id}`);
    return response.data;
  },

  // Edit an existing KOT
  edit: async (id: number, data: EditKOTRequest): Promise<{ kotOrder: KOT }> => {
    const response = await apiClient.put(`/kot/${id}`, data);
    return response.data;
  },

  // Shift a KOT to a different table/room
  shift: async (id: number, data: ShiftKOTRequest): Promise<{ kotOrder: KOT }> => {
    const response = await apiClient.put(`/kot/${id}/shift`, data);
    return response.data;
  },

  // Delete a KOT
  delete: async (id: number): Promise<{ message: string }> => {
    const response = await apiClient.delete(`/kot/${id}`);
    return response.data;
  },

  // Update KOT status
  updateStatus: async (id: number, status: string): Promise<{ kotOrder: KOT }> => {
    const response = await apiClient.patch(`/kot/${id}/status`, { status });
    return response.data;
  }
};
