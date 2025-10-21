import { api } from './api-client';
import { API_ENDPOINTS } from './api-config';

// Content types
export interface Content {
  id: string;
  contentId: string;
  ipfsHash: string;
  contentType: 'TEXT' | 'IMAGE' | 'VIDEO' | 'LINK';
  url?: string;
  title?: string;
  description?: string;
  submitterAddress: string;
  submissionFee: string;
  submittedAt: string;
  updatedAt: string;
  votingRound?: VotingRound;
  contentMetadata?: ContentMetadata;
}

export interface ContentMetadata {
  id: string;
  contentId: string;
  originalUrl?: string;
  domain?: string;
  author?: string;
  publishedAt?: string;
  extractedText?: string;
  thumbnailHash?: string;
  fileSize?: number;
  mimeType?: string;
}

export interface VotingRound {
  id: string;
  roundId: string;
  contentId: string;
  status: 'ACTIVE' | 'FINALIZED' | 'APPEALED' | 'CANCELLED';
  quorumRequired: string;
  quorumReached: string;
  startBlock: number;
  endBlock: number;
  createdAt: string;
  finalizedAt?: string;
  winningChoice?: 'TRUE' | 'FALSE' | 'MISLEADING' | 'SATIRE' | 'OPINION';
  winningStake?: string;
  reportHash?: string;
  votes?: Vote[];
}

export interface Vote {
  id: string;
  voteId: string;
  roundId: string;
  voterAddress: string;
  choice: 'TRUE' | 'FALSE' | 'MISLEADING' | 'SATIRE' | 'OPINION';
  stakeAmount: string;
  reportHash?: string;
  votedAt: string;
  isWinner?: boolean;
  rewardClaimed: boolean;
  slashAmount: string;
}

export interface FactChecker {
  id: string;
  address: string;
  sbtTokenId?: string;
  isVerified: boolean;
  verifiedAt?: string;
  totalStaked: string;
  totalVotes: number;
  correctVotes: number;
  accuracyScore: number;
  reputationScore: number;
  lastActiveAt?: string;
  createdAt: string;
  updatedAt: string;
}

// Content API functions
export const contentApi = {
  // Get all content with pagination and filters
  getContent: async (params?: {
    page?: number;
    limit?: number;
    type?: string;
    status?: string;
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
      ? `${API_ENDPOINTS.CONTENT}?${queryParams.toString()}`
      : API_ENDPOINTS.CONTENT;
    
    return api.get<{
      content: Content[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
      };
    }>(url);
  },

  // Get content by ID
  getContentById: async (id: string) => {
    return api.get<Content>(API_ENDPOINTS.CONTENT_BY_ID(id));
  },

  // Submit new content
  submitContent: async (data: {
    url?: string;
    title?: string;
    description?: string;
    contentType: string;
    submitterAddress: string;
    file?: File;
  }) => {
    const formData = new FormData();
    
    if (data.file) {
      formData.append('file', data.file);
    }
    
    Object.entries(data).forEach(([key, value]) => {
      if (value !== undefined && key !== 'file') {
        formData.append(key, String(value));
      }
    });

    return api.post<{
      content: Content;
      ipfsHash: string;
    }>(API_ENDPOINTS.CONTENT_SUBMIT, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },

  // Submit content to blockchain
  submitToBlockchain: async (contentId: string, data: {
    submitterAddress: string;
    submissionFee: string;
  }) => {
    return api.post(API_ENDPOINTS.CONTENT_BLOCKCHAIN_SUBMIT(contentId), data);
  },

  // Get trending content
  getTrending: async (params?: {
    timeframe?: '24h' | '7d' | '30d';
    limit?: number;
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
      ? `${API_ENDPOINTS.CONTENT_TRENDING}?${queryParams.toString()}`
      : API_ENDPOINTS.CONTENT_TRENDING;
    
    return api.get<{
      trending: Content[];
      timeframe: string;
      totalCount: number;
    }>(url);
  },

  // Search content
  searchContent: async (params: {
    q: string;
    type?: string;
    status?: string;
    page?: number;
    limit?: number;
  }) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        queryParams.append(key, String(value));
      }
    });
    
    return api.get<{
      results: Content[];
      query: string;
      totalResults: number;
      pagination: {
        page: number;
        limit: number;
        totalPages: number;
      };
    }>(`${API_ENDPOINTS.CONTENT_SEARCH}?${queryParams.toString()}`);
  },
};