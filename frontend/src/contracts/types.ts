export interface Content {
  id: number;
  ipfsHash: string;
  submitter: string;
  timestamp: number;
  status: ContentStatus;
  totalStaked: bigint;
  trueVotes: bigint;
  falseVotes: bigint;
  votingDeadline: number;
  resolved: boolean;
  verdict: boolean;
}

export interface Vote {
  voter: string;
  verdict: boolean;
  stakedAmount: bigint;
  timestamp: number;
  claimed: boolean;
}

export interface FactChecker {
  isRegistered: boolean;
  reputation: bigint;
  totalStaked: bigint;
  correctVotes: bigint;
  totalVotes: bigint;
  joinedAt: number;
}

export enum ContentStatus {
  Pending = 0,
  UnderReview = 1,
  Resolved = 2
}

export interface ContractAddresses {
  TrustToken: string;
  TrustCheck: string;
  network: string;
  chainId: number;
}