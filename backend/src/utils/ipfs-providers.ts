import { Web3Storage, File } from 'web3.storage';
import axios from 'axios';
import FormData from 'form-data';

// Provider interfaces
interface IPFSUploadResult {
  cid: string;
  url: string;
  size: number;
  provider: string;
}

interface IPFSProvider {
  upload(file: File | Buffer, filename: string): Promise<IPFSUploadResult>;
  retrieve(cid: string): Promise<any>;
}

// Web3.Storage Provider
class Web3StorageProvider implements IPFSProvider {
  private client: Web3Storage;

  constructor(token: string) {
    this.client = new Web3Storage({ token });
  }

  async upload(file: File | Buffer, filename: string): Promise<IPFSUploadResult> {
    let fileToUpload: File;
    
    if (file instanceof Buffer) {
      fileToUpload = new File([file], filename);
    } else {
      fileToUpload = file as File;
    }

    const cid = await this.client.put([fileToUpload], {
      name: filename,
      maxRetries: 3
    });

    return {
      cid,
      url: `https://w3s.link/ipfs/${cid}`,
      size: fileToUpload.size,
      provider: 'web3.storage'
    };
  }

  async retrieve(cid: string): Promise<any> {
    const res = await this.client.get(cid);
    if (!res?.ok) {
      throw new Error(`Failed to retrieve ${cid} from Web3.Storage`);
    }
    return res;
  }
}

// Pinata Provider
class PinataProvider implements IPFSProvider {
  private apiKey: string;
  private secretKey: string;
  private baseUrl = 'https://api.pinata.cloud';

  constructor(apiKey: string, secretKey: string) {
    this.apiKey = apiKey;
    this.secretKey = secretKey;
  }

  async upload(file: File | Buffer, filename: string): Promise<IPFSUploadResult> {
    const formData = new FormData();
    
    if (file instanceof Buffer) {
      formData.append('file', file, filename);
    } else {
      formData.append('file', file, filename);
    }

    const metadata = JSON.stringify({
      name: filename,
      keyvalues: {
        source: 'trustcheck-dapp',
        timestamp: new Date().toISOString()
      }
    });
    formData.append('pinataMetadata', metadata);

    const response = await axios.post(
      `${this.baseUrl}/pinning/pinFileToIPFS`,
      formData,
      {
        headers: {
          'pinata_api_key': this.apiKey,
          'pinata_secret_api_key': this.secretKey,
          ...formData.getHeaders()
        }
      }
    );

    const { IpfsHash, PinSize } = response.data;

    return {
      cid: IpfsHash,
      url: `https://gateway.pinata.cloud/ipfs/${IpfsHash}`,
      size: PinSize,
      provider: 'pinata'
    };
  }

  async retrieve(cid: string): Promise<any> {
    const response = await axios.get(`https://gateway.pinata.cloud/ipfs/${cid}`);
    return response.data;
  }
}

// NFT.Storage Provider
class NFTStorageProvider implements IPFSProvider {
  private apiKey: string;
  private baseUrl = 'https://api.nft.storage';

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async upload(file: File | Buffer, filename: string): Promise<IPFSUploadResult> {
    const formData = new FormData();
    
    if (file instanceof Buffer) {
      formData.append('file', file, filename);
    } else {
      formData.append('file', file, filename);
    }

    const response = await axios.post(
      `${this.baseUrl}/upload`,
      formData,
      {
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          ...formData.getHeaders()
        }
      }
    );

    const { value } = response.data;

    return {
      cid: value.cid,
      url: `https://nftstorage.link/ipfs/${value.cid}`,
      size: value.size,
      provider: 'nft.storage'
    };
  }

  async retrieve(cid: string): Promise<any> {
    const response = await axios.get(`https://nftstorage.link/ipfs/${cid}`);
    return response.data;
  }
}

// IPFS Manager that can use multiple providers
export class IPFSManager {
  private providers: IPFSProvider[] = [];
  private currentProvider: IPFSProvider | null = null;

  constructor() {
    this.initializeProviders();
  }

  private initializeProviders() {
    // Initialize Web3.Storage if token exists
    if (process.env.WEB3_STORAGE_TOKEN && process.env.WEB3_STORAGE_TOKEN !== 'your_web3_storage_token_here') {
      this.providers.push(new Web3StorageProvider(process.env.WEB3_STORAGE_TOKEN));
    }

    // Initialize Pinata if keys exist
    if (process.env.PINATA_API_KEY && process.env.PINATA_SECRET_KEY) {
      this.providers.push(new PinataProvider(process.env.PINATA_API_KEY, process.env.PINATA_SECRET_KEY));
    }

    // Initialize NFT.Storage if key exists
    if (process.env.NFT_STORAGE_API_KEY) {
      this.providers.push(new NFTStorageProvider(process.env.NFT_STORAGE_API_KEY));
    }

    // Set the first available provider as current
    this.currentProvider = this.providers[0] || null;
  }

  async upload(file: File | Buffer, filename: string): Promise<IPFSUploadResult> {
    if (!this.currentProvider) {
      throw new Error('No IPFS provider configured. Please set up Web3.Storage, Pinata, or NFT.Storage credentials.');
    }

    try {
      return await this.currentProvider.upload(file, filename);
    } catch (error) {
      // Try other providers if current one fails
      for (const provider of this.providers) {
        if (provider !== this.currentProvider) {
          try {
            return await provider.upload(file, filename);
          } catch (fallbackError) {
            continue;
          }
        }
      }
      throw error;
    }
  }

  async retrieve(cid: string): Promise<any> {
    if (!this.currentProvider) {
      throw new Error('No IPFS provider configured.');
    }

    return await this.currentProvider.retrieve(cid);
  }

  getAvailableProviders(): string[] {
    return this.providers.map((_, index) => {
      if (process.env.WEB3_STORAGE_TOKEN && index === 0) return 'web3.storage';
      if (process.env.PINATA_API_KEY && process.env.PINATA_SECRET_KEY) return 'pinata';
      if (process.env.NFT_STORAGE_API_KEY) return 'nft.storage';
      return 'unknown';
    });
  }
}

export const ipfsManager = new IPFSManager();