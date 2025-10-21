import { Web3Storage } from 'web3.storage';
import { logger } from './logger';

// Initialize Web3.Storage client
const web3Storage = new Web3Storage({ 
  token: process.env.WEB3_STORAGE_TOKEN || '' 
});

export interface IPFSUploadResult {
  cid: string;
  url: string;
  size: number;
}

export interface ContentMetadata {
  name: string;
  description?: string;
  contentType: string;
  timestamp: string;
  submitter?: string;
}

/**
 * Upload file to IPFS via Web3.Storage
 */
export const uploadToIPFS = async (
  file: File | Buffer, 
  metadata: ContentMetadata
): Promise<IPFSUploadResult> => {
  try {
    let fileToUpload: File;

    // Convert Buffer to File if necessary
    if (file instanceof Buffer) {
      fileToUpload = new File([file], metadata.name, { 
        type: metadata.contentType 
      });
    } else if (file instanceof File) {
      fileToUpload = file;
    } else {
      // Convert Buffer to File
      fileToUpload = new File([file], metadata.name, { 
        type: metadata.contentType 
      });
    }

    // Add metadata
    const metadataFile = new File(
      [JSON.stringify(metadata, null, 2)], 
      'metadata.json', 
      { type: 'application/json' }
    );

    // Upload files
    const cid = await web3Storage.put([fileToUpload, metadataFile], {
      name: metadata.name,
      maxRetries: 3
    });

    logger.info('File uploaded to IPFS:', { cid, name: metadata.name });

    return {
      cid,
      url: `${process.env.IPFS_GATEWAY_URL || 'https://w3s.link/ipfs/'}${cid}`,
      size: fileToUpload.size
    };

  } catch (error) {
    logger.error('Failed to upload to IPFS:', error);
    throw new Error('IPFS upload failed');
  }
};

/**
 * Upload JSON data to IPFS
 */
export const uploadJSONToIPFS = async (
  data: Record<string, any>, 
  filename: string = 'data.json'
): Promise<IPFSUploadResult> => {
  try {
    const jsonString = JSON.stringify(data, null, 2);
    const file = new File([jsonString], filename, { type: 'application/json' });

    const cid = await web3Storage.put([file], {
      name: filename,
      maxRetries: 3
    });

    logger.info('JSON uploaded to IPFS:', { cid, filename });

    return {
      cid,
      url: `${process.env.IPFS_GATEWAY_URL || 'https://w3s.link/ipfs/'}${cid}`,
      size: jsonString.length
    };

  } catch (error) {
    logger.error('Failed to upload JSON to IPFS:', error);
    throw new Error('IPFS JSON upload failed');
  }
};

/**
 * Retrieve file from IPFS
 */
export const retrieveFromIPFS = async (cid: string): Promise<Response> => {
  try {
    const res = await web3Storage.get(cid);
    
    if (!res?.ok) {
      throw new Error(`Failed to get file from IPFS: ${res?.status}`);
    }

    logger.info('File retrieved from IPFS:', { cid });
    return res;

  } catch (error) {
    logger.error('Failed to retrieve from IPFS:', error);
    throw new Error('IPFS retrieval failed');
  }
};

/**
 * Get file info from IPFS without downloading
 */
export const getIPFSFileInfo = async (cid: string): Promise<any> => {
  try {
    const res = await web3Storage.get(cid);
    
    if (!res?.ok) {
      throw new Error(`Failed to get file info from IPFS: ${res?.status}`);
    }

    const files = await res.files();
    return files.map(file => ({
      name: file.name,
      size: file.size,
      type: file.type
    }));

  } catch (error) {
    logger.error('Failed to get IPFS file info:', error);
    throw new Error('IPFS file info retrieval failed');
  }
};

/**
 * Generate fact-checking report and upload to IPFS
 */
export const uploadFactCheckReport = async (report: {
  contentId: string;
  verdict: string;
  evidence: Array<{
    source: string;
    description: string;
    credibility: number;
  }>;
  methodology: string;
  confidence: number;
  factChecker: string;
  timestamp: string;
}): Promise<IPFSUploadResult> => {
  try {
    const reportData = {
      ...report,
      version: '1.0',
      schema: 'trustcheck-fact-check-report'
    };

    return await uploadJSONToIPFS(reportData, `fact-check-report-${report.contentId}.json`);

  } catch (error) {
    logger.error('Failed to upload fact-check report:', error);
    throw new Error('Fact-check report upload failed');
  }
};

/**
 * Upload content metadata to IPFS
 */
export const uploadContentMetadata = async (metadata: {
  originalUrl?: string;
  title?: string;
  description?: string;
  author?: string;
  publishedAt?: string;
  domain?: string;
  contentType: string;
  extractedText?: string;
  submitter: string;
  timestamp: string;
}): Promise<IPFSUploadResult> => {
  try {
    const metadataWithSchema = {
      ...metadata,
      version: '1.0',
      schema: 'trustcheck-content-metadata'
    };

    return await uploadJSONToIPFS(metadataWithSchema, 'content-metadata.json');

  } catch (error) {
    logger.error('Failed to upload content metadata:', error);
    throw new Error('Content metadata upload failed');
  }
};

export default {
  uploadToIPFS,
  uploadJSONToIPFS,
  retrieveFromIPFS,
  getIPFSFileInfo,
  uploadFactCheckReport,
  uploadContentMetadata
};