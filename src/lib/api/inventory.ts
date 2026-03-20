import { apiClient } from './client';

export interface InventoryItem {
  id: number;
  name: string;
  description?: string;
  unit: string;
  quantityInStock: number;
  minimumStock: number;
  costPrice?: number;
  supplier?: string;
  location?: string;
  category?: string;
  imageUrl?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateInventoryItemRequest {
  name: string;
  description?: string;
  unit?: string;
  quantityInStock?: number;
  minimumStock?: number;
  costPrice?: number;
  supplier?: string;
  location?: string;
  category?: string;
  imageUrl?: string;
}

export interface UpdateInventoryItemRequest {
  name?: string;
  description?: string;
  unit?: string;
  minimumStock?: number;
  costPrice?: number;
  supplier?: string;
  location?: string;
  category?: string;
  imageUrl?: string;
  isActive?: boolean;
}

export interface StockUpdateRequest {
  quantity: number;
  operation: 'add' | 'remove' | 'set';
  reason?: string;
  notes?: string;
}

export interface BulkStockUpdate {
  updates: Array<{
    itemId: number;
    quantity: number;
    operation: 'add' | 'remove' | 'set';
  }>;
}

export interface StockTransaction {
  id: number;
  inventoryId: number;
  transactionType: 'ADD' | 'REMOVE' | 'SET' | 'ADJUSTMENT' | 'PURCHASE' | 'SALE' | 'WASTAGE' | 'RETURN';
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  reason?: string;
  notes?: string;
  performedBy?: number;
  referenceNumber?: string;
  costPerUnit?: number;
  totalCost?: number;
  createdAt: string;
  inventory?: {
    id: number;
    name: string;
    unit: string;
  };
}

export interface StockTransactionsResponse {
  transactions: StockTransaction[];
  total: number;
  limit: number;
  offset: number;
}

export const inventoryApi = {
  // Get all inventory items
  getAll: async (params?: {
    search?: string;
    category?: string;
    lowStockOnly?: boolean;
  }): Promise<InventoryItem[]> => {
    try {
      const queryParams = new URLSearchParams();
      if (params?.search) queryParams.append('search', params.search);
      if (params?.category) queryParams.append('category', params.category);
      if (params?.lowStockOnly) queryParams.append('lowStockOnly', 'true');

      const url = `/inventory${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      const response = await apiClient.get(url);
      return response.data;
    } catch (error) {
      console.error('Error fetching inventory:', error);
      throw error;
    }
  },

  // Create new inventory item
  create: async (data: CreateInventoryItemRequest): Promise<InventoryItem> => {
    try {
      const response = await apiClient.post('/inventory', data);
      return response.data;
    } catch (error) {
      console.error('Error creating inventory item:', error);
      throw error;
    }
  },

  // Update inventory item
  update: async (id: number, data: UpdateInventoryItemRequest): Promise<InventoryItem> => {
    try {
      const response = await apiClient.put(`/inventory/${id}`, data);
      return response.data;
    } catch (error) {
      console.error(`Error updating inventory item ${id}:`, error);
      throw error;
    }
  },

  // Delete inventory item
  delete: async (id: number): Promise<{ message: string }> => {
    try {
      const response = await apiClient.delete(`/inventory/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error deleting inventory item ${id}:`, error);
      throw error;
    }
  },

  // Get inventory item by ID
  getById: async (id: number): Promise<InventoryItem> => {
    try {
      const response = await apiClient.get(`/inventory/${id}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching inventory item ${id}:`, error);
      throw error;
    }
  },

  // Get low stock items
  getLowStock: async (): Promise<InventoryItem[]> => {
    try {
      const response = await apiClient.get('/inventory/low-stock');
      return response.data;
    } catch (error) {
      console.error('Error fetching low stock items:', error);
      throw error;
    }
  },

  // Update stock quantity
  updateStock: async (
    id: number,
    data: StockUpdateRequest
  ): Promise<{
    message: string;
    item: InventoryItem;
    previousQuantity: number;
    newQuantity: number;
    change: number;
  }> => {
    try {
      const response = await apiClient.patch(`/inventory/${id}/stock`, data);
      return response.data;
    } catch (error) {
      console.error(`Error updating stock for item ${id}:`, error);
      throw error;
    }
  },

  // Update minimum stock level
  updateMinimumStock: async (
    id: number,
    minimumStock: number
  ): Promise<{
    message: string;
    item: InventoryItem;
  }> => {
    try {
      const response = await apiClient.patch(`/inventory/${id}/minimum-stock`, {
        minimumStock,
      });
      return response.data;
    } catch (error) {
      console.error(`Error updating minimum stock for item ${id}:`, error);
      throw error;
    }
  },

  // Bulk update stock
  bulkUpdate: async (data: BulkStockUpdate): Promise<{
    message: string;
    results: Array<{
      itemId: number;
      success: boolean;
      previousQuantity?: number;
      newQuantity?: number;
      error?: string;
    }>;
  }> => {
    try {
      const response = await apiClient.post('/inventory/bulk-update', data);
      return response.data;
    } catch (error) {
      console.error('Error in bulk stock update:', error);
      throw error;
    }
  },

  // Get stock transactions for a specific inventory item
  getTransactions: async (
    id: number,
    params?: {
      startDate?: string;
      endDate?: string;
      transactionType?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<StockTransactionsResponse> => {
    try {
      const queryParams = new URLSearchParams();
      if (params?.startDate) queryParams.append('startDate', params.startDate);
      if (params?.endDate) queryParams.append('endDate', params.endDate);
      if (params?.transactionType) queryParams.append('transactionType', params.transactionType);
      if (params?.limit) queryParams.append('limit', params.limit.toString());
      if (params?.offset) queryParams.append('offset', params.offset.toString());

      const url = `/inventory/${id}/transactions${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      const response = await apiClient.get(url);
      return response.data;
    } catch (error) {
      console.error(`Error fetching transactions for item ${id}:`, error);
      throw error;
    }
  },

  // Get all stock transactions
  getAllTransactions: async (params?: {
    startDate?: string;
    endDate?: string;
    transactionType?: string;
    inventoryId?: number;
    limit?: number;
    offset?: number;
  }): Promise<StockTransactionsResponse> => {
    try {
      const queryParams = new URLSearchParams();
      if (params?.startDate) queryParams.append('startDate', params.startDate);
      if (params?.endDate) queryParams.append('endDate', params.endDate);
      if (params?.transactionType) queryParams.append('transactionType', params.transactionType);
      if (params?.inventoryId) queryParams.append('inventoryId', params.inventoryId.toString());
      if (params?.limit) queryParams.append('limit', params.limit.toString());
      if (params?.offset) queryParams.append('offset', params.offset.toString());

      const url = `/inventory/transactions${queryParams.toString() ? `?${queryParams.toString()}` : ''}`;
      const response = await apiClient.get(url);
      return response.data;
    } catch (error) {
      console.error('Error fetching all transactions:', error);
      throw error;
    }
  },
};
