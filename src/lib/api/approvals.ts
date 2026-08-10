import apiClient from './client';

export interface ApprovalItem {
  id: number | string;
  title: string;
  type: string;
  requestedBy: string;
  requesterId?: number | null;
  details: string;
  amount?: number | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  actionData?: any;
  approvedBy?: number | null;
  approvedByName?: string | null;
  responseNote?: string | null;
  createdAt: string;
  updatedAt: string;
  source?: string;
}

export interface ApprovalStats {
  totalPending: number;
  approvedToday: number;
  rejectedToday: number;
  totalRequests: number;
}

export const approvalApi = {
  getApprovals: async (status: string = 'PENDING', type: string = 'ALL'): Promise<ApprovalItem[]> => {
    const response = await apiClient.get('/approvals', {
      params: { status, type }
    });
    return response.data;
  },

  getStats: async (): Promise<ApprovalStats> => {
    const response = await apiClient.get('/approvals/stats');
    return response.data;
  },

  createApproval: async (data: {
    title: string;
    type: string;
    requestedBy: string;
    requesterId?: number;
    details: string;
    amount?: number;
    actionData?: any;
  }): Promise<{ message: string; approval: ApprovalItem }> => {
    const response = await apiClient.post('/approvals', data);
    return response.data;
  },

  approveRequest: async (
    id: number | string,
    responseNote?: string,
    approvedByName?: string
  ): Promise<{ message: string; approval: ApprovalItem }> => {
    const response = await apiClient.post(`/approvals/${id}/approve`, {
      responseNote,
      approvedByName
    });
    return response.data;
  },

  rejectRequest: async (
    id: number | string,
    responseNote?: string,
    approvedByName?: string
  ): Promise<{ message: string; approval: ApprovalItem }> => {
    const response = await apiClient.post(`/approvals/${id}/reject`, {
      responseNote,
      approvedByName
    });
    return response.data;
  }
};
