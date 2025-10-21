// Type definitions for environment variables
declare global {
  namespace NodeJS {
    interface ProcessEnv {
      NODE_ENV: 'development' | 'production' | 'test';
      PORT: string;
      DATABASE_URL: string;
      JWT_SECRET: string;
      WEB3_STORAGE_TOKEN: string;
      PINATA_API_KEY: string;
      PINATA_SECRET_KEY: string;
      NFT_STORAGE_API_KEY: string;
      POLYGON_RPC_URL: string;
      PRIVATE_KEY: string;
      START_BLOCK: string;
      CORS_ORIGIN: string;
      RATE_LIMIT_WINDOW_MS: string;
      RATE_LIMIT_MAX_REQUESTS: string;
      FRONTEND_URL: string;
      IPFS_GATEWAY_URL: string;
      LOG_LEVEL: string;
      CONTENT_REGISTRY_ADDRESS: string;
      VOTING_CONSENSUS_ADDRESS: string;
      STAKING_ESCROW_ADDRESS: string;
      REWARD_DISTRIBUTOR_ADDRESS: string;
      REPUTATION_ADDRESS: string;
      APPEALS_ADDRESS: string;
      TRUST_TOKEN_ADDRESS: string;
      FACT_CHECKER_SBT_ADDRESS: string;
    }
  }
}

export {};