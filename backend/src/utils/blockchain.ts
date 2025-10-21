import { ethers } from 'ethers';
import { logger } from './logger';

// Network configuration
export const POLYGON_AMOY_CONFIG = {
  chainId: 80002,
  name: 'Polygon Amoy Testnet',
  rpcUrl: process.env.POLYGON_RPC_URL || 'https://rpc-amoy.polygon.technology/',
  blockExplorerUrl: 'https://www.oklink.com/amoy'
};

// Create provider
export const provider = new ethers.JsonRpcProvider(POLYGON_AMOY_CONFIG.rpcUrl);

// Create wallet if private key is provided
export const wallet = process.env.PRIVATE_KEY 
  ? new ethers.Wallet(process.env.PRIVATE_KEY, provider)
  : null;

// Smart contract addresses
export const CONTRACT_ADDRESSES = {
  CONTENT_REGISTRY: process.env.CONTENT_REGISTRY_ADDRESS || '',
  VOTING_CONSENSUS: process.env.VOTING_CONSENSUS_ADDRESS || '',
  STAKING_ESCROW: process.env.STAKING_ESCROW_ADDRESS || '',
  REWARD_DISTRIBUTOR: process.env.REWARD_DISTRIBUTOR_ADDRESS || '',
  REPUTATION: process.env.REPUTATION_ADDRESS || '',
  APPEALS: process.env.APPEALS_ADDRESS || '',
  TRUST_TOKEN: process.env.TRUST_TOKEN_ADDRESS || '',
  FACT_CHECKER_SBT: process.env.FACT_CHECKER_SBT_ADDRESS || ''
};

// Contract ABIs (simplified - in production, import from compiled contracts)
export const CONTRACT_ABIS = {
  CONTENT_REGISTRY: [
    'event ContentSubmitted(uint256 indexed contentId, string ipfsHash, uint8 contentType, string url, address indexed submitter, uint256 fee)',
    'function submitContent(string memory ipfsHash, uint8 contentType, string memory url) external payable returns (uint256)',
    'function getContent(uint256 contentId) external view returns (tuple(string ipfsHash, uint8 contentType, string url, address submitter, uint256 timestamp, uint256 fee))'
  ],
  
  VOTING_CONSENSUS: [
    'event VotingRoundCreated(uint256 indexed roundId, uint256 indexed contentId, uint256 quorumRequired, uint256 startBlock, uint256 endBlock)',
    'event VoteCast(uint256 indexed roundId, address indexed voter, uint8 choice, uint256 stakeAmount, string reportHash)',
    'event RoundFinalized(uint256 indexed roundId, uint8 winningChoice, uint256 winningStake, string reportHash)',
    'function createVotingRound(uint256 contentId) external returns (uint256)',
    'function castVote(uint256 roundId, uint8 choice, uint256 stakeAmount, string memory reportHash) external',
    'function finalizeRound(uint256 roundId) external'
  ],
  
  STAKING_ESCROW: [
    'event StakeLocked(uint256 indexed roundId, address indexed staker, uint256 amount)',
    'event StakeUnlocked(uint256 indexed roundId, address indexed staker, uint256 amount)',
    'event StakeSlashed(uint256 indexed roundId, address indexed staker, uint256 amount)',
    'function lockStake(uint256 roundId, uint256 amount) external',
    'function unlockStake(uint256 roundId) external',
    'function slashStake(uint256 roundId, address staker, uint256 amount) external'
  ],
  
  REWARD_DISTRIBUTOR: [
    'event RewardClaimed(address indexed claimer, uint256 amount, uint8 rewardType)',
    'function claimReward(uint256 roundId) external',
    'function getClaimableReward(address user, uint256 roundId) external view returns (uint256)'
  ],
  
  REPUTATION: [
    'event ReputationUpdated(address indexed factChecker, uint256 newScore)',
    'function updateReputation(address factChecker, bool wasCorrect, uint256 stakeAmount) external',
    'function getReputation(address factChecker) external view returns (uint256 score, uint256 totalVotes, uint256 correctVotes)'
  ],
  
  APPEALS: [
    'event AppealCreated(uint256 indexed appealId, uint256 indexed originalRoundId, address indexed appellant)',
    'event AppealResolved(uint256 indexed appealId, bool approved, uint8 finalOutcome)',
    'function createAppeal(uint256 roundId, string memory reason) external payable returns (uint256)',
    'function resolveAppeal(uint256 appealId, bool approved, uint8 outcome) external'
  ],
  
  TRUST_TOKEN: [
    'function balanceOf(address account) external view returns (uint256)',
    'function transfer(address to, uint256 amount) external returns (bool)',
    'function transferFrom(address from, address to, uint256 amount) external returns (bool)',
    'function approve(address spender, uint256 amount) external returns (bool)',
    'function allowance(address owner, address spender) external view returns (uint256)'
  ],
  
  FACT_CHECKER_SBT: [
    'event SBTMinted(address indexed to, uint256 indexed tokenId)',
    'function mintSBT(address to) external returns (uint256)',
    'function balanceOf(address owner) external view returns (uint256)',
    'function tokenOfOwnerByIndex(address owner, uint256 index) external view returns (uint256)'
  ]
};

// Helper function to get contract instance
export const getContract = (contractName: keyof typeof CONTRACT_ADDRESSES, signerOrProvider?: ethers.Provider | ethers.Signer) => {
  const address = CONTRACT_ADDRESSES[contractName];
  const abi = CONTRACT_ABIS[contractName];
  
  if (!address) {
    throw new Error(`Contract address not configured for ${contractName}`);
  }
  
  const contractProvider = signerOrProvider || provider;
  return new ethers.Contract(address, abi, contractProvider);
};

// Helper function to format wei to ether
export const formatEther = (wei: string | bigint): string => {
  return ethers.formatEther(wei);
};

// Helper function to parse ether to wei
export const parseEther = (ether: string): bigint => {
  return ethers.parseEther(ether);
};

// Helper function to check if address is valid
export const isValidAddress = (address: string): boolean => {
  return ethers.isAddress(address);
};

// Helper function to get current block number
export const getCurrentBlock = async (): Promise<number> => {
  try {
    return await provider.getBlockNumber();
  } catch (error) {
    logger.error('Failed to get current block number:', error);
    throw error;
  }
};

// Helper function to wait for transaction confirmation
export const waitForTransaction = async (txHash: string, confirmations: number = 1): Promise<ethers.TransactionReceipt | null> => {
  try {
    return await provider.waitForTransaction(txHash, confirmations);
  } catch (error) {
    logger.error('Failed to wait for transaction:', error);
    throw error;
  }
};

export default {
  provider,
  wallet,
  CONTRACT_ADDRESSES,
  CONTRACT_ABIS,
  getContract,
  formatEther,
  parseEther,
  isValidAddress,
  getCurrentBlock,
  waitForTransaction
};