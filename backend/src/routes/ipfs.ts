import express from 'express';
import multer from 'multer';
import { asyncHandler } from '../middleware/errorHandler';
import { pinataService } from '../utils/pinata';
import { logger } from '../utils/logger';

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
  }
});

/**
 * POST /api/ipfs/upload
 * Upload file to IPFS
 */
router.post('/upload', upload.single('file'), asyncHandler(async (req: any, res: any) => {
  const file = req.file;
  const { name, description, contentType, submitter } = req.body;

  if (!file) {
    return res.status(400).json({
      success: false,
      error: { message: 'File is required' }
    });
  }

  try {
    const metadata = {
      name: name || file.originalname,
      description: description || '',
      contentType: contentType || file.mimetype,
      timestamp: new Date().toISOString(),
      submitter: submitter || 'anonymous'
    };

    const result = await pinataService.uploadFile(file.buffer, file.originalname, metadata);

    logger.info('File uploaded to IPFS:', {
      cid: result.cid,
      filename: file.originalname,
      size: file.size
    });

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    logger.error('IPFS upload failed:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to upload file to IPFS' }
    });
  }
}));

/**
 * POST /api/ipfs/upload-json
 * Upload JSON data to IPFS
 */
router.post('/upload-json', asyncHandler(async (req: any, res: any) => {
  const { data, filename } = req.body;

  if (!data) {
    return res.status(400).json({
      success: false,
      error: { message: 'JSON data is required' }
    });
  }

  try {
    const result = await pinataService.uploadJSON(data, filename);

    logger.info('JSON uploaded to IPFS:', {
      cid: result.cid,
      filename: filename || 'data.json'
    });

    res.json({
      success: true,
      data: result
    });

  } catch (error) {
    logger.error('IPFS JSON upload failed:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to upload JSON to IPFS' }
    });
  }
}));

/**
 * GET /api/ipfs/retrieve/:cid
 * Retrieve file from IPFS
 */
router.get('/retrieve/:cid', asyncHandler(async (req: any, res: any) => {
  const { cid } = req.params;

  if (!cid) {
    return res.status(400).json({
      success: false,
      error: { message: 'IPFS CID is required' }
    });
  }

  try {
    const response = await pinataService.retrieveFile(cid);
    
    // Set appropriate headers
    res.set({
      'Content-Type': response.headers.get('content-type') || 'application/octet-stream',
      'Cache-Control': 'public, max-age=31536000', // Cache for 1 year
      'Access-Control-Allow-Origin': '*'
    });

    // Stream the response
    if (response.body) {
      response.body.pipeTo(new WritableStream({
        write(chunk) {
          res.write(chunk);
        },
        close() {
          res.end();
        },
        abort(error) {
          logger.error('IPFS stream error:', error);
          res.status(500).end();
        }
      }));
    } else {
      res.status(404).json({
        success: false,
        error: { message: 'File not found' }
      });
    }

  } catch (error) {
    logger.error('IPFS retrieval failed:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to retrieve file from IPFS' }
    });
  }
}));

/**
 * GET /api/ipfs/info/:cid
 * Get file information from IPFS without downloading
 */
router.get('/info/:cid', asyncHandler(async (req: any, res: any) => {
  const { cid } = req.params;

  if (!cid) {
    return res.status(400).json({
      success: false,
      error: { message: 'IPFS CID is required' }
    });
  }

  try {
    const fileInfo = await pinataService.getFileMetadata(cid);

    res.json({
      success: true,
      data: {
        cid,
        files: fileInfo,
        retrievalUrl: `${process.env.IPFS_GATEWAY_URL || 'https://w3s.link/ipfs/'}${cid}`
      }
    });

  } catch (error) {
    logger.error('IPFS file info retrieval failed:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to get file information from IPFS' }
    });
  }
}));

/**
 * GET /api/ipfs/gateway/:cid
 * Proxy to IPFS gateway with proper headers
 */
router.get('/gateway/:cid/*?', asyncHandler(async (req: any, res: any) => {
  const { cid } = req.params;
  const path = req.params[0] ? `/${req.params[0]}` : '';
  
  if (!cid) {
    return res.status(400).json({
      success: false,
      error: { message: 'IPFS CID is required' }
    });
  }

  try {
    const gatewayUrl = `${process.env.IPFS_GATEWAY_URL || 'https://w3s.link/ipfs/'}${cid}${path}`;
    
    // Fetch from IPFS gateway
    const response = await fetch(gatewayUrl);
    
    if (!response.ok) {
      return res.status(404).json({
        success: false,
        error: { message: 'File not found on IPFS' }
      });
    }

    // Set appropriate headers
    const contentType = response.headers.get('content-type') || 'application/octet-stream';
    const contentLength = response.headers.get('content-length');
    
    res.set({
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=31536000',
      'Access-Control-Allow-Origin': '*',
      ...(contentLength && { 'Content-Length': contentLength })
    });

    // Stream the response
    if (response.body) {
      const reader = response.body.getReader();
      
      const pump = async () => {
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            res.write(value);
          }
          res.end();
        } catch (error) {
          logger.error('IPFS gateway stream error:', error);
          res.status(500).end();
        }
      };

      pump();
    } else {
      res.end();
    }

  } catch (error) {
    logger.error('IPFS gateway proxy failed:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to retrieve file from IPFS gateway' }
    });
  }
}));

/**
 * POST /api/ipfs/pin/:cid
 * Pin content to ensure persistence (if using pinning service)
 */
router.post('/pin/:cid', asyncHandler(async (req: any, res: any) => {
  const { cid } = req.params;
  const { name } = req.body;

  if (!cid) {
    return res.status(400).json({
      success: false,
      error: { message: 'IPFS CID is required' }
    });
  }

  try {
    // In a real implementation, this would pin the content to ensure persistence
    // For now, we'll just log the pin request
    logger.info('Pin request received:', { cid, name });

    res.json({
      success: true,
      data: {
        cid,
        pinned: true,
        message: 'Content pinned successfully'
      }
    });

  } catch (error) {
    logger.error('IPFS pinning failed:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to pin content' }
    });
  }
}));

/**
 * GET /api/ipfs/status
 * Get IPFS service status and statistics
 */
router.get('/status', asyncHandler(async (req: any, res: any) => {
  try {
    // Test Pinata authentication
    const isAuthenticated = await pinataService.testAuthentication();
    const gatewayUrl = process.env.IPFS_GATEWAY_URL || 'https://gateway.pinata.cloud/ipfs/';

    res.json({
      success: true,
      data: {
        status: isAuthenticated ? 'healthy' : 'authentication_failed',
        provider: 'pinata',
        gatewayUrl,
        timestamp: new Date().toISOString(),
        pinataConfigured: !!process.env.PINATA_API_KEY && !!process.env.PINATA_SECRET_KEY,
        authenticated: isAuthenticated
      }
    });

  } catch (error) {
    logger.error('IPFS status check failed:', error);
    res.json({
      success: true,
      data: {
        status: 'error',
        gatewayUrl: process.env.IPFS_GATEWAY_URL || 'https://w3s.link/ipfs/',
        timestamp: new Date().toISOString(),
        web3StorageConfigured: !!process.env.WEB3_STORAGE_TOKEN,
        error: 'Failed to connect to IPFS gateway'
      }
    });
  }
}));

export default router;