import { apiClient } from './client';

export interface GstSettings {
  isGstApplicable: boolean;
  gstPercentage: number;
}

export interface SettingsResponse {
  id: number;
  key: string;
  value: GstSettings;
  description?: string;
  createdAt: string;
  updatedAt: string;
}

export const settingsApi = {
  // Get GST settings
  getGstSettings: async (): Promise<GstSettings> => {
    const response = await apiClient.get<SettingsResponse>('/settings/gst');
    return response.data.value;
  },

  // Update GST settings
  updateGstSettings: async (settings: GstSettings): Promise<SettingsResponse> => {
    const response = await apiClient.put<SettingsResponse>('/settings/gst', settings);
    return response.data;
  },

  // Get all settings
  getAllSettings: async (): Promise<SettingsResponse[]> => {
    const response = await apiClient.get<SettingsResponse[]>('/settings');
    return response.data;
  },

  // Get setting by key
  getSetting: async (key: string): Promise<SettingsResponse> => {
    const response = await apiClient.get<SettingsResponse>(`/settings/${key}`);
    return response.data;
  },

  // Update setting
  updateSetting: async (key: string, value: any, description?: string): Promise<SettingsResponse> => {
    const response = await apiClient.put<SettingsResponse>('/settings', {
      key,
      value,
      description
    });
    return response.data;
  },

  // Get role discount limits
  getRoleDiscountLimits: async (): Promise<Record<number, number>> => {
    const response = await apiClient.get<SettingsResponse>('/settings/role-discount-limits');
    return response.data.value as Record<number, number>;
  },

  // Update role discount limits
  updateRoleDiscountLimits: async (limits: Record<number, number>): Promise<SettingsResponse> => {
    const response = await apiClient.put<SettingsResponse>('/settings/role-discount-limits', {
      limits
    });
    return response.data;
  }
};
