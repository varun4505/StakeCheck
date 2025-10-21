import { PrismaClient } from '@prisma/client';

// Mock Prisma for testing
jest.mock('@prisma/client');

// Global test setup
beforeAll(async () => {
  // Setup test environment
});

afterAll(async () => {
  // Cleanup test environment
});

beforeEach(() => {
  // Reset mocks before each test
  jest.clearAllMocks();
});

// Mock environment variables for testing
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'file:./test.db';
process.env.JWT_SECRET = 'test-secret';
process.env.WEB3_STORAGE_TOKEN = 'test-token';
process.env.POLYGON_RPC_URL = 'http://localhost:8545';

// Mock Web3.Storage
jest.mock('web3.storage', () => ({
  Web3Storage: jest.fn().mockImplementation(() => ({
    put: jest.fn().mockResolvedValue('QmTestHash'),
    get: jest.fn().mockResolvedValue({
      ok: true,
      files: jest.fn().mockResolvedValue([])
    })
  }))
}));

// Mock ethers
jest.mock('ethers', () => ({
  ethers: {
    JsonRpcProvider: jest.fn(),
    Wallet: jest.fn(),
    Contract: jest.fn(),
    formatEther: jest.fn((wei) => (parseFloat(wei) / 1e18).toString()),
    parseEther: jest.fn((ether) => (parseFloat(ether) * 1e18).toString()),
    isAddress: jest.fn().mockReturnValue(true)
  }
}));

export {};