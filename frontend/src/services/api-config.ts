// API Configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

export const API_ENDPOINTS = {
  // Health
  HEALTH: '/health',
  
  // Content endpoints
  CONTENT: '/api/content',
  CONTENT_BY_ID: (id: string) => `/api/content/${id}`,
  CONTENT_SUBMIT: '/api/content/submit',
  CONTENT_BLOCKCHAIN_SUBMIT: (id: string) => `/api/content/${id}/blockchain-submit`,
  CONTENT_TRENDING: '/api/content/trending',
  CONTENT_SEARCH: '/api/content/search',
  
  // Voting endpoints
  VOTING_QUEUE: '/api/voting/queue',
  VOTING_ROUND: (id: string) => `/api/voting/round/${id}`,
  VOTING_CAST: '/api/voting/cast',
  VOTING_FINALIZE: (roundId: string) => `/api/voting/finalize/${roundId}`,
  VOTING_HISTORY: '/api/voting/history',
  
  // Fact-checker endpoints
  FACT_CHECKERS: '/api/fact-checkers',
  FACT_CHECKER_REGISTER: '/api/fact-checkers/register',
  FACT_CHECKER_PROFILE: (address: string) => `/api/fact-checkers/${address}`,
  FACT_CHECKER_LEADERBOARD: '/api/fact-checkers/leaderboard',
  
  // Rewards endpoints
  REWARDS_CLAIMS: '/api/rewards/claims',
  REWARDS_AVAILABLE: '/api/rewards/available',
  REWARDS_CLAIM: '/api/rewards/claim',
  REWARDS_HISTORY: '/api/rewards/history',
  
  // Metrics endpoints
  METRICS_OVERVIEW: '/api/metrics/overview',
  METRICS_CONSENSUS: '/api/metrics/consensus',
  METRICS_PERFORMANCE: '/api/metrics/performance',
  METRICS_HEALTH: '/api/metrics/health',
  
  // IPFS endpoints
  IPFS_UPLOAD: '/api/ipfs/upload',
  IPFS_UPLOAD_JSON: '/api/ipfs/upload-json',
  IPFS_RETRIEVE: (cid: string) => `/api/ipfs/retrieve/${cid}`,
  IPFS_INFO: (cid: string) => `/api/ipfs/info/${cid}`,
  IPFS_STATUS: '/api/ipfs/status'
};

export { API_BASE_URL };