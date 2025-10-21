import { api } from './api-client';
import { API_ENDPOINTS } from './api-config';
import { VotingRound, Vote } from './content-api';

// Voting API functions
export const votingApi = {
  // Get voting queue (active rounds)
  getQueue: async (params?: {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) => {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined) {
          queryParams.append(key, String(value));
        }
      });
    }
    
    const url = queryParams.toString() 
      ? `${API_ENDPOINTS.VOTING_QUEUE}?${queryParams.toString()}`
      : API_ENDPOINTS.VOTING_QUEUE;
    
    return api.get<{
      activeRounds: VotingRound[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(url);
  },

  // Get specific voting round
  getRound: async (roundId: string) => {
    return api.get<{
      round: VotingRound;
      votes: Vote[];
      stats: {
        totalVotes: number;
        totalStaked: string;
        distributionByChoice: Record<string, { count: number; stake: string }>;
        timeRemaining: number;
        participationRate: number;
      };
    }>(API_ENDPOINTS.VOTING_ROUND(roundId));
  },

  // Cast a vote
  castVote: async (data: {
    roundId: string;
    voterAddress: string;
    choice: 'TRUE' | 'FALSE' | 'MISLEADING' | 'SATIRE' | 'OPINION';
    stakeAmount: string;
    reportHash?: string;
    signature: string;
  }) => {
    return api.post<{
      vote: Vote;
      transaction: {
        hash: string;
        blockNumber: number;
        gasUsed: string;
      };
    }>(API_ENDPOINTS.VOTING_CAST, data);
  },

  // Finalize voting round
  finalizeRound: async (roundId: string, data: {
    finalizer: string;
    signature: string;
  }) => {
    return api.post<{
      round: VotingRound;
      results: {
        winningChoice: string;
        winningStake: string;
        totalParticipants: number;
        consensusReached: boolean;
      };
      transaction: {
        hash: string;
        blockNumber: number;
      };
    }>(API_ENDPOINTS.VOTING_FINALIZE(roundId), data);
  },

  // Get voting history for a user
  getHistory: async (params: {
    userAddress: string;
    page?: number;
    limit?: number;
    status?: string;
  }) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        queryParams.append(key, String(value));
      }
    });
    
    return api.get<{
      votes: Vote[];
      stats: {
        totalVotes: number;
        correctVotes: number;
        accuracyRate: number;
        totalStaked: string;
        totalRewards: string;
        totalSlashed: string;
      };
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    }>(`${API_ENDPOINTS.VOTING_HISTORY}?${queryParams.toString()}`);
  },
};