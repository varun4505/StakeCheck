import { api } from './api-client';
import { API_ENDPOINTS } from './api-config';

// Health check function
export const healthApi = {
  // Check backend health
  checkHealth: async () => {
    return api.get<{
      status: string;
      timestamp: string;
      uptime: number;
      environment: string;
    }>(API_ENDPOINTS.HEALTH);
  },

  // Check IPFS status
  checkIPFSStatus: async () => {
    return api.get<{
      status: string;
      provider: string;
      gatewayUrl: string;
      timestamp: string;
      pinataConfigured: boolean;
      authenticated: boolean;
    }>(API_ENDPOINTS.IPFS_STATUS);
  },
};