import { apiClient } from './client';

// Interface definitions based on server types
export interface OrderItem {
  id: number;
  orderId: number;
  itemId: number;
  quantity: number;
  price: number;
  discountAmount?: number;
  discountPercentage?: number;
  discountReason?: string;
  isComplimentary?: boolean;
  complimentaryCustomerName?: string;
  complimentaryCustomerPhone?: string;
  item?: {
    id: number;
    name: string;
    description?: string;
    imageUrl?: string;
    isGstApplicable?: boolean;
    cgst?: number | string;
    sgst?: number | string;
    canHaveDiscount?: boolean;
    itemInventories?: Array<{
      id: number;
      quantity: number | string;
      inventory: {
        id: number;
        name: string;
        unit: string;
        quantityInStock: number;
      };
    }>;
  };
}

// Renamed to avoid collision with the Order interface in cart.ts
export interface WaiterOrder {
  id: number;
  tableId: number;
  table?: {
    id: number;
    tableNumber: number;
    name?: string;
  };
  roomId?: number;
  room?: {
    id: number;
    roomNumber: string;
    type?: {
      id: number;
      name: string;
    };
  };
  status: 'PENDING' | 'PREPARING' | 'READY' | 'DELIVERED' | 'COMPLETED' | 'CANCELLED';
  total: number;
  orderItems: OrderItem[];
  createdAt: string;
  updatedAt: string;
  paymentDetails?: PaymentDetails;
  cancellationReason?: string;
  cancelledBy?: number;
  cancelledAt?: string;
  // Duplicate bill fields
  billNumber?: string | null;
  isDuplicate?: boolean;
  originalOrderId?: number | null;
  duplicateReason?: string | null;
}

// Dashboard data for waiters
export interface WaiterDashboardOrders {
  activeOrders: WaiterOrder[];
  completedOrders: WaiterOrder[];
}

// Payment details for completing orders
export interface PaymentDetails {
  paymentMethod: 'cash' | 'card' | 'complimentary';
  amountPaid: number;
  notes?: string;
  taxPercentage?: number;
  taxAmount?: number;
  cgstAmount?: number;
  sgstAmount?: number;
  subtotal?: number;
  // For complimentary orders
  complimentaryCustomerName?: string;
  complimentaryCustomerPhone?: string;
}

export const ordersApi = {
  // Get all orders
  getAll: async (): Promise<WaiterOrder[]> => {
    try {
      const response = await apiClient.get('/orders');
      return response.data;
    } catch (error) {
      console.error('Error fetching orders:', error);
      throw error;
    }
  },

  // Get order by ID
  getById: async (orderId: number): Promise<WaiterOrder> => {
    try {
      const response = await apiClient.get(`/orders/${orderId}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching order ${orderId}:`, error);
      throw error;
    }
  },

  // Get orders by status
  getByStatus: async (status: WaiterOrder['status']): Promise<WaiterOrder[]> => {
    try {
      const response = await apiClient.get(`/orders/status/${status}`);
      return response.data;
    } catch (error) {
      console.error(`Error fetching orders with status ${status}:`, error);
      throw error;
    }
  },

  // Update order status
  updateStatus: async (orderId: number, status: WaiterOrder['status']): Promise<WaiterOrder> => {
    try {
      const response = await apiClient.patch(`/orders/${orderId}/status`, { status });
      return response.data;
    } catch (error) {
      console.error(`Error updating order ${orderId} status:`, error);
      throw error;
    }
  },

  // Get waiter dashboard orders data
  getWaiterDashboardOrders: async (): Promise<WaiterDashboardOrders> => {
    try {
      const response = await apiClient.get('/waiter/dashboard/orders');
      return response.data;
    } catch (error) {
      console.error('Error fetching waiter dashboard orders:', error);
      throw error;
    }
  },

  // Get delivered orders for POS
  getDeliveredOrders: async (): Promise<WaiterOrder[]> => {
    try {
      const response = await apiClient.get('/orders/pos/delivered');
      return response.data;
    } catch (error) {
      console.error('Error fetching delivered orders for POS:', error);
      return [];
    }
  },

  // Complete order after payment
  completeOrder: async (orderId: number, paymentDetails: PaymentDetails): Promise<{order: WaiterOrder, message: string}> => {
    try {
      const response = await apiClient.post('/orders/pos/complete', {
        orderId,
        ...paymentDetails
      });
      return response.data;
    } catch (error) {
      console.error('Error completing order:', error);
      throw error;
    }
  },

  // Create order (table or room)
  create: async (data: { tableId?: string; roomId?: string }) => {
    const response = await apiClient.post('/orders', data);
    return response.data;
  },

  // Update order item discount
  updateItemDiscount: async (
    orderItemId: number, 
    data: { 
      discountPercentage?: number; 
      discountAmount?: number; 
      discountReason?: string;
      isComplimentary?: boolean;
      complimentaryCustomerName?: string;
      complimentaryCustomerPhone?: string;
    }
  ): Promise<{ orderItem: OrderItem; newOrderTotal: number; message: string }> => {
    try {
      const response = await apiClient.patch(`/orders/items/${orderItemId}/discount`, data);
      return response.data;
    } catch (error) {
      console.error(`Error updating item discount for order item ${orderItemId}:`, error);
      throw error;
    }
  },

  // Cancel order with reason and user info
  cancelOrder: async (orderId: number, cancellationReason: string, cancelledByName?: string): Promise<{ order: WaiterOrder; message: string }> => {
    try {
      const response = await apiClient.post(`/orders/${orderId}/cancel`, {
        cancellationReason,
        cancelledByName
      });
      return response.data;
    } catch (error) {
      console.error(`Error cancelling order ${orderId}:`, error);
      throw error;
    }
  },

  // Generate duplicate bill for completed order
  generateDuplicateBill: async (orderId: number, duplicateReason: string): Promise<{ order: WaiterOrder; originalOrder: { id: number; billNumber: string | null; createdAt: string }; message: string }> => {
    try {
      const response = await apiClient.post(`/orders/${orderId}/duplicate-bill`, {
        duplicateReason
      });
      return response.data;
    } catch (error) {
      console.error(`Error generating duplicate bill for order ${orderId}:`, error);
      throw error;
    }
  },

  // Get day closing sales summary
  getDayClosingSummary: async (date?: string): Promise<any> => {
    try {
      const params = date ? { date } : {};
      const response = await apiClient.get('/day-closing', { params });
      return response.data;
    } catch (error) {
      console.error('Error fetching day closing summary:', error);
      throw error;
    }
  }
}; 