import axios from 'axios';
import FormData from 'form-data';

export interface IPFSUploadResult {
  cid: string;
  url: string;
  size: number;
  name: string;
}

export class PinataService {
  private apiKey: string;
  private secretKey: string;
  private baseUrl = 'https://api.pinata.cloud';
  private gatewayUrl: string;

  constructor() {
    this.apiKey = process.env.PINATA_API_KEY || '';
    this.secretKey = process.env.PINATA_SECRET_KEY || '';
    this.gatewayUrl = process.env.IPFS_GATEWAY_URL || 'https://gateway.pinata.cloud/ipfs/';
  }

  private checkCredentials(): void {
    if (!this.apiKey || !this.secretKey) {
      throw new Error('Pinata API credentials not found. Please set PINATA_API_KEY and PINATA_SECRET_KEY in your environment variables.');
    }
  }

  /**
   * Upload a file to IPFS via Pinata
   */
  async uploadFile(file: any | Buffer, filename: string, metadata?: any): Promise<IPFSUploadResult> {
    this.checkCredentials();
    
    try {
      const formData = new FormData();
      
      if (file instanceof Buffer) {
        formData.append('file', file, filename);
      } else if (file && typeof file.arrayBuffer === 'function') {
        // Handle File object from browser
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        formData.append('file', buffer, filename);
      } else {
        // Assume it's already a buffer-like object
        formData.append('file', file, filename);
      }

      // Add metadata
      const pinataMetadata = {
        name: filename,
        keyvalues: {
          source: 'trustcheck-dapp',
          timestamp: new Date().toISOString(),
          ...metadata
        }
      };
      formData.append('pinataMetadata', JSON.stringify(pinataMetadata));

      // Pinata options
      const pinataOptions = {
        cidVersion: 1
      };
      formData.append('pinataOptions', JSON.stringify(pinataOptions));

      const response = await axios.post(
        `${this.baseUrl}/pinning/pinFileToIPFS`,
        formData,
        {
          headers: {
            'pinata_api_key': this.apiKey,
            'pinata_secret_api_key': this.secretKey,
            ...formData.getHeaders()
          },
          maxContentLength: Infinity,
          maxBodyLength: Infinity
        }
      );

      const { IpfsHash, PinSize, Timestamp } = response.data;

      return {
        cid: IpfsHash,
        url: `${this.gatewayUrl}${IpfsHash}`,
        size: PinSize,
        name: filename
      };
    } catch (error: any) {
      if (error.response) {
        throw new Error(`Pinata upload failed: ${error.response.data?.error || error.response.statusText}`);
      }
      throw new Error(`Upload failed: ${error.message}`);
    }
  }

  /**
   * Upload JSON data to IPFS
   */
  async uploadJSON(data: any, filename?: string): Promise<IPFSUploadResult> {
    const jsonString = JSON.stringify(data, null, 2);
    const buffer = Buffer.from(jsonString, 'utf-8');
    const name = filename || `data-${Date.now()}.json`;
    
    return this.uploadFile(buffer, name, { type: 'json' });
  }

  /**
   * Retrieve file from IPFS
   */
  async retrieveFile(cid: string): Promise<any> {
    try {
      const response = await axios.get(`${this.gatewayUrl}${cid}`, {
        timeout: 30000 // 30 second timeout
      });
      return response.data;
    } catch (error: any) {
      throw new Error(`Failed to retrieve file ${cid}: ${error.message}`);
    }
  }

  /**
   * Get file metadata from Pinata
   */
  async getFileMetadata(cid: string): Promise<any> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/data/pinList?hashContains=${cid}`,
        {
          headers: {
            'pinata_api_key': this.apiKey,
            'pinata_secret_api_key': this.secretKey
          }
        }
      );

      const files = response.data.rows;
      return files.length > 0 ? files[0] : null;
    } catch (error: any) {
      throw new Error(`Failed to get metadata for ${cid}: ${error.message}`);
    }
  }

  /**
   * List all pinned files
   */
  async listFiles(limit = 10, offset = 0): Promise<any> {
    try {
      const response = await axios.get(
        `${this.baseUrl}/data/pinList?status=pinned&pageLimit=${limit}&pageOffset=${offset}`,
        {
          headers: {
            'pinata_api_key': this.apiKey,
            'pinata_secret_api_key': this.secretKey
          }
        }
      );

      return response.data;
    } catch (error: any) {
      throw new Error(`Failed to list files: ${error.message}`);
    }
  }

  /**
   * Test authentication with Pinata
   */
  async testAuthentication(): Promise<boolean> {
    if (!this.apiKey || !this.secretKey) {
      return false;
    }
    
    try {
      const response = await axios.get(
        `${this.baseUrl}/data/testAuthentication`,
        {
          headers: {
            'pinata_api_key': this.apiKey,
            'pinata_secret_api_key': this.secretKey
          }
        }
      );

      return response.data.message === 'Congratulations! You are communicating with the Pinata API!';
    } catch (error) {
      return false;
    }
  }

  /**
   * Unpin a file from IPFS
   */
  async unpinFile(cid: string): Promise<boolean> {
    try {
      await axios.delete(
        `${this.baseUrl}/pinning/unpin/${cid}`,
        {
          headers: {
            'pinata_api_key': this.apiKey,
            'pinata_secret_api_key': this.secretKey
          }
        }
      );
      return true;
    } catch (error) {
      return false;
    }
  }
}

// Export singleton instance
export const pinataService = new PinataService();