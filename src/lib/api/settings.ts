import { apiClient } from './client';

export interface GstSettings {
  isGstApplicable: boolean;
  gstPercentage: number;
  gstNumber?: string;
  foodLicenseNumber?: string;
}

export interface SettingsResponse<T = any> {
  id: number;
  key: string;
  value: T;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export const settingsApi = {
  // Get GST settings
  getGstSettings: async (): Promise<GstSettings> => {
    const response = await apiClient.get<SettingsResponse<GstSettings>>('/settings/gst');
    return response.data.value;
  },

  // Update GST settings
  updateGstSettings: async (settings: GstSettings): Promise<SettingsResponse<GstSettings>> => {
    const response = await apiClient.put<SettingsResponse<GstSettings>>('/settings/gst', settings);
    return response.data;
  },

  // Get all settings
  getAllSettings: async (): Promise<SettingsResponse[]> => {
    const response = await apiClient.get<SettingsResponse[]>('/settings');
    return response.data;
  },

  // Get setting by key
  getSetting: async <T = any>(key: string): Promise<SettingsResponse<T>> => {
    const response = await apiClient.get<SettingsResponse<T>>(`/settings/${key}`);
    return response.data;
  },

  // Update setting
  updateSetting: async <T = any>(key: string, value: T, description?: string): Promise<SettingsResponse<T>> => {
    const response = await apiClient.put<SettingsResponse<T>>('/settings', {
      key,
      value,
      description
    });
    return response.data;
  },

  // Get role discount limits
  getRoleDiscountLimits: async (): Promise<Record<number, number>> => {
    const response = await apiClient.get<SettingsResponse<Record<number, number>>>('/settings/role-discount-limits');
    return response.data.value;
  },

  // Update role discount limits
  updateRoleDiscountLimits: async (limits: Record<number, number>): Promise<SettingsResponse<Record<number, number>>> => {
    const response = await apiClient.put<SettingsResponse<Record<number, number>>>('/settings/role-discount-limits', {
      limits
    });
    return response.data;
  }
};
