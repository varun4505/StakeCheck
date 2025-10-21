import express from 'express';
import multer from 'multer';
import { asyncHandler } from '../middleware/errorHandler';
import { db } from '../utils/database';
import { uploadToIPFS, uploadContentMetadata } from '../utils/ipfs';
import { getContract } from '../utils/blockchain';
import { logger } from '../utils/logger';

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow common file types
    const allowedTypes = /jpeg|jpg|png|gif|webp|mp4|mov|avi|pdf|txt|doc|docx/;
    const extname = allowedTypes.test(file.originalname.toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Invalid file type'));
    }
  }
});

/**
 * GET /api/content
 * Get paginated list of submitted content
 */
router.get('/', asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const offset = (page - 1) * limit;
  const status = req.query.status as string;
  const contentType = req.query.contentType as string;

  // Build where clause
  const where: any = {};
  if (status && ['ACTIVE', 'FINALIZED', 'APPEALED'].includes(status)) {
    where.votingRound = {
      status: status
    };
  }
  if (contentType && ['TEXT', 'IMAGE', 'VIDEO', 'LINK'].includes(contentType)) {
    where.contentType = contentType;
  }

  const [contents, totalCount] = await Promise.all([
    db.content.findMany({
      where,
      include: {
        votingRound: {
          include: {
            votes: {
              select: {
                choice: true,
                stakeAmount: true,
                isWinner: true
              }
            }
          }
        },
        contentMetadata: true
      },
      orderBy: {
        submittedAt: 'desc'
      },
      skip: offset,
      take: limit
    }),
    db.content.count({ where })
  ]);

  res.json({
    success: true,
    data: {
      contents,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasNext: page * limit < totalCount,
        hasPrev: page > 1
      }
    }
  });
}));

/**
 * GET /api/content/:id
 * Get specific content by ID
 */
router.get('/:id', asyncHandler(async (req, res) => {
  const { id } = req.params;

  const content = await db.content.findUnique({
    where: { id },
    include: {
      votingRound: {
        include: {
          votes: {
            include: {
              votingRound: true
            }
          }
        }
      },
      contentMetadata: true
    }
  });

  if (!content) {
    return res.status(404).json({
      success: false,
      error: { message: 'Content not found' }
    });
  }

  res.json({
    success: true,
    data: { content }
  });
}));

/**
 * POST /api/content/submit
 * Submit new content for fact-checking
 */
router.post('/submit', upload.single('file'), asyncHandler(async (req, res) => {
  const { contentType, url, title, description, submitterAddress } = req.body;
  const file = req.file;

  // Validation
  if (!submitterAddress) {
    return res.status(400).json({
      success: false,
      error: { message: 'Submitter address is required' }
    });
  }

  if (!contentType || !['TEXT', 'IMAGE', 'VIDEO', 'LINK'].includes(contentType)) {
    return res.status(400).json({
      success: false,
      error: { message: 'Valid content type is required' }
    });
  }

  if (contentType === 'LINK' && !url) {
    return res.status(400).json({
      success: false,
      error: { message: 'URL is required for LINK content type' }
    });
  }

  if (contentType !== 'LINK' && !file) {
    return res.status(400).json({
      success: false,
      error: { message: 'File is required for non-LINK content types' }
    });
  }

  try {
    let ipfsHash: string;
    let contentMetadata: any = {
      title,
      description,
      contentType,
      submitter: submitterAddress,
      timestamp: new Date().toISOString()
    };

    // Upload content to IPFS
    if (file) {
      // Upload file
      const ipfsResult = await uploadToIPFS(file, {
        name: file.originalname,
        description: description || '',
        contentType: file.mimetype,
        timestamp: new Date().toISOString(),
        submitter: submitterAddress
      });
      ipfsHash = ipfsResult.cid;
      
      // Add file metadata
      contentMetadata = {
        ...contentMetadata,
        originalFileName: file.originalname,
        fileSize: file.size,
        mimeType: file.mimetype
      };
    } else {
      // Upload URL metadata
      contentMetadata = {
        ...contentMetadata,
        originalUrl: url,
        domain: new URL(url).hostname
      };
      
      const metadataResult = await uploadContentMetadata(contentMetadata);
      ipfsHash = metadataResult.cid;
    }

    // Store in database
    const content = await db.content.create({
      data: {
        contentId: '', // Will be updated after blockchain submission
        ipfsHash,
        contentType,
        url: url || null,
        title: title || null,
        description: description || null,
        submitterAddress,
        submissionFee: '0', // Will be updated after blockchain submission
        contentMetadata: {
          create: {
            originalUrl: url || null,
            domain: url ? new URL(url).hostname : null,
            author: null,
            publishedAt: null,
            extractedText: null,
            thumbnailHash: null,
            fileSize: file?.size || null,
            mimeType: file?.mimetype || null
          }
        }
      },
      include: {
        contentMetadata: true
      }
    });

    logger.info('Content submitted:', {
      contentId: content.id,
      ipfsHash,
      submitter: submitterAddress
    });

    res.status(201).json({
      success: true,
      data: {
        content,
        ipfsHash,
        message: 'Content uploaded to IPFS. Please complete blockchain submission.'
      }
    });

  } catch (error) {
    logger.error('Content submission failed:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to submit content' }
    });
  }
}));

/**
 * POST /api/content/:id/blockchain-submit
 * Update content with blockchain submission details
 */
router.post('/:id/blockchain-submit', asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { contentId, submissionFee, transactionHash } = req.body;

  const content = await db.content.findUnique({
    where: { id }
  });

  if (!content) {
    return res.status(404).json({
      success: false,
      error: { message: 'Content not found' }
    });
  }

  // Update content with blockchain details
  const updatedContent = await db.content.update({
    where: { id },
    data: {
      contentId: contentId.toString(),
      submissionFee: submissionFee.toString()
    }
  });

  logger.info('Content blockchain submission updated:', {
    contentId,
    transactionHash,
    submissionFee
  });

  res.json({
    success: true,
    data: { content: updatedContent }
  });
}));

/**
 * GET /api/content/trending
 * Get trending content based on voting activity
 */
router.get('/trending', asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);

  const trendingContent = await db.content.findMany({
    where: {
      votingRound: {
        status: 'ACTIVE'
      }
    },
    include: {
      votingRound: {
        include: {
          _count: {
            select: {
              votes: true
            }
          }
        }
      },
      contentMetadata: true
    },
    orderBy: {
      votingRound: {
        votes: {
          _count: 'desc'
        }
      }
    },
    take: limit
  });

  res.json({
    success: true,
    data: { contents: trendingContent }
  });
}));

/**
 * GET /api/content/search
 * Search content by title, description, or URL
 */
router.get('/search', asyncHandler(async (req, res) => {
  const query = req.query.q as string;
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const offset = (page - 1) * limit;

  if (!query || query.trim().length < 2) {
    return res.status(400).json({
      success: false,
      error: { message: 'Search query must be at least 2 characters' }
    });
  }

  const searchTerms = query.trim().toLowerCase();

  const [contents, totalCount] = await Promise.all([
    db.content.findMany({
      where: {
        OR: [
          {
            title: {
              contains: searchTerms
            }
          },
          {
            description: {
              contains: searchTerms
            }
          },
          {
            url: {
              contains: searchTerms
            }
          },
          {
            contentMetadata: {
              extractedText: {
                contains: searchTerms
              }
            }
          }
        ]
      },
      include: {
        votingRound: true,
        contentMetadata: true
      },
      orderBy: {
        submittedAt: 'desc'
      },
      skip: offset,
      take: limit
    }),
    db.content.count({
      where: {
        OR: [
          {
            title: {
              contains: searchTerms
            }
          },
          {
            description: {
              contains: searchTerms
            }
          },
          {
            url: {
              contains: searchTerms
            }
          }
        ]
      }
    })
  ]);

  res.json({
    success: true,
    data: {
      contents,
      query,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasNext: page * limit < totalCount,
        hasPrev: page > 1
      }
    }
  });
}));

export default router;