import { apiClient } from './client';

// Role type definition
export type UserRole = 'admin' | 'chef' | 'waiter' | 'customer' | 'pos-admin' | 'pos-cashier' | 'pos-supervisor' | 'pos-manager';

// Auth endpoints
export const authApi = {
  login: async (identifier: string, password: string) => {
    try {
      const isEmail = identifier.includes("@");
      const payload = isEmail 
        ? { email: identifier, password } 
        : { phone: identifier, password };
      const response = await apiClient.post("/users/login", payload);
      console.log("login response", response.data);
      return response.data;
    } catch (error: any) {
      console.log("login error response", error.response?.data);
      // If user has no role assigned, we want to handle this case
      if (error.response?.status === 401 && error.response?.data?.message === 'User has not been assigned a role') {
        throw new Error('User has not been assigned a role');
      }
      throw error;
    }
  },
  
  signup: async (name: string, email: string, password: string) => {
    const response = await apiClient.post("/users/signup", { name, email, password });
    return response.data;
  },
  
  getMe: async () => {
    const response = await apiClient.get("/users/me");
    return response.data;
  },
  
  updateUserRole: async (userId: number, role: UserRole) => {
    const response = await apiClient.put("/users/role", { userId, role });
    return response.data;
  },
  
  getAllUsers: async () => {
    const response = await apiClient.get("/users");
    return response.data;
  },

  // Active user tracking
  updateActivity: async () => {
    const response = await apiClient.post("/users/activity");
    return response.data;
  },

  getActiveUsers: async () => {
    const response = await apiClient.get("/users/active-users");
    return response.data;
  },

  // Discount management
  getDiscountLimit: async (role: number) => {
    const response = await apiClient.get(`/users/discount-limit/${role}`);
    return response.data;
  },

  validateDiscount: async (userId: number, discountPercentage: number, recipientName: string) => {
    const response = await apiClient.post("/users/validate-discount", {
      userId,
      discountPercentage,
      recipientName
    });
    return response.data;
  },

  // Staff management & biometric tracking
  createStaff: async (data: any) => {
    const response = await apiClient.post("/users/create-staff", data);
    return response.data;
  },

  updateStaff: async (data: any) => {
    const response = await apiClient.put("/users/update-staff", data);
    return response.data;
  },

  fingerprintClock: async (fingerprintId: string) => {
    const response = await apiClient.post("/users/fingerprint-clock", { fingerprintId });
    return response.data;
  },

  sendSMS: async (phone: string, declarationText: string) => {
    const response = await apiClient.post("/users/send-sms", { phone, declarationText });
    return response.data;
  },

  getAttendanceLogs: async () => {
    const response = await apiClient.get("/users/attendance-logs");
    return response.data;
  }
};

export default apiClient; 