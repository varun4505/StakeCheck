import { ethers } from 'ethers';
import { TRUST_TOKEN_ABI, TRUST_CHECK_ABI } from '../contracts/abis';
import { ContractAddresses, Content, FactChecker, Vote, ContentStatus } from '../contracts/types';
import contractAddresses from '../contracts/addresses.json';

export class ContractService {
  private provider: ethers.BrowserProvider;
  private signer: ethers.JsonRpcSigner;
  private addresses: ContractAddresses;
  private trustTokenContract: ethers.Contract | null = null;
  private trustCheckContract: ethers.Contract | null = null;
  private mockMode: boolean = false;

  constructor(provider: ethers.BrowserProvider, signer: ethers.JsonRpcSigner) {
    this.provider = provider;
    this.signer = signer;
    this.addresses = contractAddresses as ContractAddresses;
    
    try {
      this.trustTokenContract = new ethers.Contract(
        this.addresses.TrustToken,
        TRUST_TOKEN_ABI,
        this.signer
      );
      
      this.trustCheckContract = new ethers.Contract(
        this.addresses.TrustCheck,
        TRUST_CHECK_ABI,
        this.signer
      );
    } catch (error) {
      console.warn('Contract initialization failed, using mock mode:', error);
      this.mockMode = true;
    }
  }

  // Mock data for development
  private mockContent: Content[] = [
    {
      id: 1,
      ipfsHash: 'QmXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX1',
      submitter: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
      timestamp: Math.floor(Date.now() / 1000) - 3600,
      status: ContentStatus.UnderReview,
      totalStaked: ethers.parseEther('1500'),
      trueVotes: ethers.parseEther('800'),
      falseVotes: ethers.parseEther('700'),
      votingDeadline: Math.floor(Date.now() / 1000) + 86400,
      resolved: false,
      verdict: false
    },
    {
      id: 2,
      ipfsHash: 'QmYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYYY2',
      submitter: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
      timestamp: Math.floor(Date.now() / 1000) - 7200,
      status: ContentStatus.Pending,
      totalStaked: ethers.parseEther('900'),
      trueVotes: ethers.parseEther('300'),
      falseVotes: ethers.parseEther('600'),
      votingDeadline: Math.floor(Date.now() / 1000) + 172800,
      resolved: false,
      verdict: false
    },
    {
      id: 3,
      ipfsHash: 'QmZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZZ3',
      submitter: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
      timestamp: Math.floor(Date.now() / 1000) - 10800,
      status: ContentStatus.UnderReview,
      totalStaked: ethers.parseEther('2200'),
      trueVotes: ethers.parseEther('1300'),
      falseVotes: ethers.parseEther('900'),
      votingDeadline: Math.floor(Date.now() / 1000) + 259200,
      resolved: false,
      verdict: false
    }
  ];

  private nextContentId = 4;

  // Token operations
  async getTokenBalance(address: string): Promise<bigint> {
    if (this.mockMode) {
      return ethers.parseEther('10000'); // Mock 10,000 tokens
    }
    return await this.trustTokenContract!.balanceOf(address);
  }

  async approveTokens(amount: bigint): Promise<ethers.ContractTransactionResponse> {
    if (this.mockMode) {
      // Mock transaction response
      return {
        hash: '0x' + Math.random().toString(16).slice(2),
        wait: async () => ({ status: 1 })
      } as any;
    }
    return await this.trustTokenContract!.approve(this.addresses.TrustCheck, amount);
  }

  async getTokenAllowance(owner: string): Promise<bigint> {
    if (this.mockMode) {
      return ethers.parseEther('1000000'); // Mock unlimited allowance
    }
    return await this.trustTokenContract!.allowance(owner, this.addresses.TrustCheck);
  }

  // Fact-checker operations
  async registerFactChecker(): Promise<ethers.ContractTransactionResponse> {
    if (this.mockMode) {
      return {
        hash: '0x' + Math.random().toString(16).slice(2),
        wait: async () => ({ status: 1 })
      } as any;
    }
    return await this.trustCheckContract!.registerFactChecker();
  }

  async getFactChecker(address: string): Promise<FactChecker> {
    if (this.mockMode) {
      return {
        isRegistered: true,
        reputation: BigInt(150),
        totalStaked: ethers.parseEther('500'),
        correctVotes: BigInt(8),
        totalVotes: BigInt(10),
        joinedAt: Math.floor(Date.now() / 1000) - 86400
      };
    }
    const result = await this.trustCheckContract!.getFactChecker(address);
    return {
      isRegistered: result[0],
      reputation: result[1],
      totalStaked: result[2],
      correctVotes: result[3],
      totalVotes: result[4],
      joinedAt: Number(result[5])
    };
  }

  // Content operations
  async submitContent(ipfsHash: string): Promise<ethers.ContractTransactionResponse> {
    if (this.mockMode) {
      // Add to mock content
      const newContent: Content = {
        id: this.nextContentId++,
        ipfsHash,
        submitter: await this.signer.getAddress(),
        timestamp: Math.floor(Date.now() / 1000),
        status: ContentStatus.Pending,
        totalStaked: BigInt(0),
        trueVotes: BigInt(0),
        falseVotes: BigInt(0),
        votingDeadline: Math.floor(Date.now() / 1000) + 604800, // 7 days
        resolved: false,
        verdict: false
      };
      this.mockContent.push(newContent);
      
      return {
        hash: '0x' + Math.random().toString(16).slice(2),
        wait: async () => ({ status: 1 })
      } as any;
    }
    return await this.trustCheckContract!.submitContent(ipfsHash);
  }

  async getContent(contentId: number): Promise<Content> {
    if (this.mockMode) {
      const content = this.mockContent.find(c => c.id === contentId);
      if (!content) {
        throw new Error('Content not found');
      }
      return content;
    }
    const result = await this.trustCheckContract!.getContent(contentId);
    return {
      id: Number(result[0]),
      ipfsHash: result[1],
      submitter: result[2],
      timestamp: Number(result[3]),
      status: Number(result[4]),
      totalStaked: result[5],
      trueVotes: result[6],
      falseVotes: result[7],
      votingDeadline: Number(result[8]),
      resolved: result[9],
      verdict: result[10]
    };
  }

  async getPendingContent(): Promise<number[]> {
    if (this.mockMode) {
      return this.mockContent
        .filter(c => !c.resolved && Math.floor(Date.now() / 1000) < c.votingDeadline)
        .map(c => c.id);
    }
    const result = await this.trustCheckContract!.getPendingContent();
    return result.map((id: bigint) => Number(id));
  }

  async getUserSubmissions(address: string): Promise<number[]> {
    if (this.mockMode) {
      return this.mockContent
        .filter(c => c.submitter.toLowerCase() === address.toLowerCase())
        .map(c => c.id);
    }
    const result = await this.trustCheckContract!.getUserSubmissions(address);
    return result.map((id: bigint) => Number(id));
  }

  // Voting operations
  async castVote(contentId: number, verdict: boolean, stakeAmount: bigint): Promise<ethers.ContractTransactionResponse> {
    if (this.mockMode) {
      // Update mock content
      const content = this.mockContent.find(c => c.id === contentId);
      if (content) {
        content.totalStaked += stakeAmount;
        if (verdict) {
          content.trueVotes += stakeAmount;
        } else {
          content.falseVotes += stakeAmount;
        }
        content.status = ContentStatus.UnderReview;
      }
      
      return {
        hash: '0x' + Math.random().toString(16).slice(2),
        wait: async () => ({ status: 1 })
      } as any;
    }
    return await this.trustCheckContract!.castVote(contentId, verdict, stakeAmount);
  }

  async getVote(contentId: number, voter: string): Promise<Vote> {
    if (this.mockMode) {
      return {
        voter: voter,
        verdict: true,
        stakedAmount: ethers.parseEther('100'),
        timestamp: Math.floor(Date.now() / 1000) - 3600,
        claimed: false
      };
    }
    const result = await this.trustCheckContract!.getVote(contentId, voter);
    return {
      voter: result[0],
      verdict: result[1],
      stakedAmount: result[2],
      timestamp: Number(result[3]),
      claimed: result[4]
    };
  }

  async resolveContent(contentId: number): Promise<ethers.ContractTransactionResponse> {
    if (this.mockMode) {
      const content = this.mockContent.find(c => c.id === contentId);
      if (content) {
        content.resolved = true;
        content.verdict = content.trueVotes > content.falseVotes;
        content.status = ContentStatus.Resolved;
      }
      
      return {
        hash: '0x' + Math.random().toString(16).slice(2),
        wait: async () => ({ status: 1 })
      } as any;
    }
    return await this.trustCheckContract!.resolveContent(contentId);
  }

  // Constants
  async getMinStake(): Promise<bigint> {
    if (this.mockMode) {
      return ethers.parseEther('100'); // 100 TRUST tokens
    }
    return await this.trustCheckContract!.MIN_STAKE();
  }

  async getRegistrationFee(): Promise<bigint> {
    if (this.mockMode) {
      return ethers.parseEther('1000'); // 1000 TRUST tokens
    }
    return await this.trustCheckContract!.REGISTRATION_FEE();
  }

  async getVotingDuration(): Promise<bigint> {
    if (this.mockMode) {
      return BigInt(604800); // 7 days
    }
    return await this.trustCheckContract!.VOTING_DURATION();
  }

  // Event listeners
  onContentSubmitted(callback: (contentId: number, submitter: string, ipfsHash: string) => void) {
    if (this.mockMode) {
      // Mock event - could implement later if needed
      return;
    }
    this.trustCheckContract!.on('ContentSubmitted', (contentId, submitter, ipfsHash) => {
      callback(Number(contentId), submitter, ipfsHash);
    });
  }

  onVoteCast(callback: (contentId: number, voter: string, verdict: boolean, stakedAmount: bigint) => void) {
    if (this.mockMode) {
      return;
    }
    this.trustCheckContract!.on('VoteCast', (contentId, voter, verdict, stakedAmount) => {
      callback(Number(contentId), voter, verdict, stakedAmount);
    });
  }

  onContentResolved(callback: (contentId: number, verdict: boolean) => void) {
    if (this.mockMode) {
      return;
    }
    this.trustCheckContract!.on('ContentResolved', (contentId, verdict) => {
      callback(Number(contentId), verdict);
    });
  }

  // Utility functions
  formatTokenAmount(amount: bigint): string {
    return ethers.formatEther(amount);
  }

  parseTokenAmount(amount: string): bigint {
    return ethers.parseEther(amount);
  }

  // Check if in mock mode
  isMockMode(): boolean {
    return this.mockMode;
  }
}