import { apiClient } from './client';

export interface BanquetHall {
  id: number;
  name: string;
  capacity: number;
  pricePerHour?: number | null;
  basePrice: number;
  pricePerPlate: number;
  description?: string;
  amenities: string[];
  isActive: boolean;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BanquetBooking {
  id: number;
  hallId: number;
  hall: {
    id: number;
    name: string;
    capacity: number;
    basePrice: number;
    pricePerPlate: number;
  };
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  eventType: string;
  startDate: string;
  endDate: string;
  isDateRange: boolean;
  rangeStartDate?: string | null;
  rangeEndDate?: string | null;
  guestCount: number;
  totalAmount: number;
  advancePayment: number;
  status: 'INQUIRY' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
  notes?: string;
  menuPdfUrl?: string | null;
  extras?: {
    decoration?: number;
    tent?: number;
    additionalServices?: Array<{ name: string; price: number }>;
  } | null;
  staffConfig?: any;
  foodConfig?: any;
  customConfig?: any;
  eventManager?: {
    id: number;
    name: string;
    email: string;
  } | null;
  eventManagerId?: number | null;
  discountPercentage?: number;
  discountAmount?: number;
  isClosed?: boolean;
  closedAt?: string | null;
  dailyExpenses?: Array<{
    date: string;
    items: Array<{ description: string; price: number }>;
    total: number;
  }> | null;
  createdAt: string;
  updatedAt: string;
}

export interface EventType {
  id: number;
  name: string;
  description?: string;
  basePrice: number;
  duration: number;
  createdAt: string;
  updatedAt: string;
}

export interface BookingAnalytics {
  totalBookings: number;
  confirmedBookings: number;
  totalRevenue: number;
  bookingsByStatus: Array<{
    status: string;
    _count: {
      status: number;
    };
  }>;
}

export interface HallAvailability {
  id: number;
  name: string;
  capacity: number;
  pricePerHour?: number | null;
  basePrice: number;
  pricePerPlate: number;
  description?: string;
  amenities: string[];
  isActive: boolean;
  imageUrl?: string;
  bookings: BanquetBooking[];
  isAvailable: boolean;
}

export const banquetApi = {
  // Hall Management
  getAllHalls: async (): Promise<BanquetHall[]> => {
    const response = await apiClient.get('/banquets/halls');
    return response.data;
  },

  getHallById: async (id: number): Promise<BanquetHall> => {
    const response = await apiClient.get(`/banquets/halls/${id}`);
    return response.data;
  },

  createHall: async (hallData: {
    name: string;
    capacity: number;
    pricePerHour?: number | null;
    basePrice: number;
    pricePerPlate: number;
    description?: string;
    amenities?: string[];
    imageUrl?: string;
  }): Promise<BanquetHall> => {
    const response = await apiClient.post('/banquets/halls', hallData);
    return response.data;
  },

  updateHall: async (id: number, hallData: {
    name?: string;
    capacity?: number;
    pricePerHour?: number | null;
    basePrice?: number;
    pricePerPlate?: number;
    description?: string;
    amenities?: string[];
    imageUrl?: string;
    isActive?: boolean;
  }): Promise<BanquetHall> => {
    const response = await apiClient.put(`/banquets/halls/${id}`, hallData);
    return response.data;
  },

  deleteHall: async (id: number): Promise<{ message: string }> => {
    const response = await apiClient.delete(`/banquets/halls/${id}`);
    return response.data;
  },

  // Booking Management
  getAllBookings: async (params?: {
    status?: string;
    hallId?: number;
    startDate?: string;
    endDate?: string;
  }): Promise<BanquetBooking[]> => {
    const response = await apiClient.get('/banquets/bookings', { params });
    return response.data;
  },

  getBookingById: async (id: number): Promise<BanquetBooking> => {
    const response = await apiClient.get(`/banquets/bookings/${id}`);
    return response.data;
  },

  createBooking: async (bookingData: {
    hallId: number;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    eventType: string;
    startDate: string;
    endDate: string;
    isDateRange?: boolean;
    rangeStartDate?: string | null;
    rangeEndDate?: string | null;
    guestCount: number;
    notes?: string;
    advancePayment?: number;
    extras?: any;
    staffConfig?: any;
    foodConfig?: any;
    customConfig?: any;
    eventManagerId?: number | null;
    discountPercentage?: number;
    discountAmount?: number;
    menuPdfUrl?: string | null;
    pricePerPerson?: number;
    finalPrice?: number;
  }): Promise<BanquetBooking> => {
    const response = await apiClient.post('/banquets/bookings', bookingData);
    return response.data;
  },

  updateBooking: async (id: number, bookingData: {
    hallId?: number;
    customerName?: string;
    customerEmail?: string;
    customerPhone?: string;
    eventType?: string;
    startDate?: string;
    endDate?: string;
    isDateRange?: boolean;
    rangeStartDate?: string | null;
    rangeEndDate?: string | null;
    guestCount?: number;
    status?: string;
    notes?: string;
    advancePayment?: number;
    extras?: any;
    staffConfig?: any;
    foodConfig?: any;
    customConfig?: any;
    eventManagerId?: number | null;
    discountPercentage?: number;
    discountAmount?: number;
    fingerprintAuthVerified?: boolean;
    menuPdfUrl?: string | null;
    pricePerPerson?: number;
    finalPrice?: number;
  }): Promise<{ booking: BanquetBooking; triggerPrint: boolean; invoiceData: any }> => {
    const response = await apiClient.put(`/banquets/bookings/${id}`, bookingData);
    return response.data;
  },

  deleteBooking: async (id: number): Promise<{ message: string }> => {
    const response = await apiClient.delete(`/banquets/bookings/${id}`);
    return response.data;
  },

  closeBooking: async (id: number, closingData?: { closingPaymentAmount?: number; closingPaymentMethod?: string; notes?: string; closingExpenses?: Array<{ description: string; price: number }> }): Promise<{ booking: BanquetBooking; triggerPrint: boolean; invoiceData: any }> => {
    const response = await apiClient.post(`/banquets/bookings/${id}/close`, closingData || {});
    return response.data;
  },

  addDailyExpense: async (id: number, expense: { date?: string; items: any[]; total: number }): Promise<BanquetBooking> => {
    const response = await apiClient.post(`/banquets/bookings/${id}/daily-expense`, expense);
    return response.data;
  },

  getPendingPayments: async (): Promise<BanquetBooking[]> => {
    const response = await apiClient.get('/banquets/pending-payments');
    return response.data;
  },

  // Event Type Management
  getAllEventTypes: async (): Promise<EventType[]> => {
    const response = await apiClient.get('/banquets/event-types');
    return response.data;
  },

  createEventType: async (eventTypeData: {
    name: string;
    description?: string;
    basePrice: number;
    duration: number;
  }): Promise<EventType> => {
    const response = await apiClient.post('/banquets/event-types', eventTypeData);
    return response.data;
  },

  // Analytics
  getBookingAnalytics: async (params?: {
    startDate?: string;
    endDate?: string;
  }): Promise<BookingAnalytics> => {
    const response = await apiClient.get('/banquets/analytics', { params });
    return response.data;
  },

  getHallAvailability: async (params: {
    startDate: string;
    endDate: string;
  }): Promise<HallAvailability[]> => {
    const response = await apiClient.get('/banquets/availability', { params });
    return response.data;
  },
};