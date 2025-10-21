import express from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { db } from '../utils/database';
import { logger } from '../utils/logger';
import { isValidAddress } from '../utils/blockchain';

const router = express.Router();

/**
 * GET /api/fact-checkers
 * Get list of fact-checkers with their statistics
 */
router.get('/', asyncHandler(async (req: any, res: any) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const offset = (page - 1) * limit;
  const isVerified = req.query.isVerified === 'true';
  const sortBy = req.query.sortBy as string || 'reputationScore';

  // Build where clause
  const where: any = {};
  if (isVerified !== undefined) {
    where.isVerified = isVerified;
  }

  // Build orderBy clause
  let orderBy: any = { reputationScore: 'desc' };
  if (sortBy === 'accuracyScore') {
    orderBy = { accuracyScore: 'desc' };
  } else if (sortBy === 'totalVotes') {
    orderBy = { totalVotes: 'desc' };
  } else if (sortBy === 'totalStaked') {
    orderBy = { totalStaked: 'desc' };
  } else if (sortBy === 'lastActive') {
    orderBy = { lastActiveAt: 'desc' };
  }

  const [factCheckers, totalCount] = await Promise.all([
    db.factChecker.findMany({
      where,
      orderBy,
      skip: offset,
      take: limit
    }),
    db.factChecker.count({ where })
  ]);

  res.json({
    success: true,
    data: {
      factCheckers,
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
 * GET /api/fact-checkers/:address
 * Get specific fact-checker profile and statistics
 */
router.get('/:address', asyncHandler(async (req: any, res: any) => {
  const { address } = req.params;

  if (!isValidAddress(address)) {
    return res.status(400).json({
      success: false,
      error: { message: 'Invalid Ethereum address' }
    });
  }

  const factChecker = await db.factChecker.findUnique({
    where: { address: address.toLowerCase() }
  });

  if (!factChecker) {
    return res.status(404).json({
      success: false,
      error: { message: 'Fact-checker not found' }
    });
  }

  // Get recent voting activity
  const recentVotes = await db.vote.findMany({
    where: { voterAddress: address.toLowerCase() },
    include: {
      votingRound: {
        include: {
          content: {
            select: {
              title: true,
              contentType: true,
              url: true
            }
          }
        }
      }
    },
    orderBy: { votedAt: 'desc' },
    take: 10
  });

  // Calculate additional statistics
  const stats = {
    totalRewards: '0', // This would come from reward claims
    activeStake: factChecker.totalStaked,
    winRate: factChecker.totalVotes > 0 ? (factChecker.correctVotes / factChecker.totalVotes) * 100 : 0,
    avgStakePerVote: factChecker.totalVotes > 0 ? 
      (BigInt(factChecker.totalStaked) / BigInt(factChecker.totalVotes)).toString() : '0'
  };

  res.json({
    success: true,
    data: {
      factChecker,
      recentVotes,
      statistics: stats
    }
  });
}));

/**
 * POST /api/fact-checkers/register
 * Register a new fact-checker (creates database entry)
 */
router.post('/register', asyncHandler(async (req: any, res: any) => {
  const { address } = req.body;

  if (!address || !isValidAddress(address)) {
    return res.status(400).json({
      success: false,
      error: { message: 'Valid Ethereum address is required' }
    });
  }

  const normalizedAddress = address.toLowerCase();

  // Check if fact-checker already exists
  const existingFactChecker = await db.factChecker.findUnique({
    where: { address: normalizedAddress }
  });

  if (existingFactChecker) {
    return res.status(400).json({
      success: false,
      error: { message: 'Fact-checker already registered' }
    });
  }

  try {
    const factChecker = await db.factChecker.create({
      data: {
        address: normalizedAddress,
        lastActiveAt: new Date()
      }
    });

    logger.info('New fact-checker registered:', { address: normalizedAddress });

    res.status(201).json({
      success: true,
      data: { factChecker }
    });

  } catch (error) {
    logger.error('Fact-checker registration failed:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to register fact-checker' }
    });
  }
}));

/**
 * POST /api/fact-checkers/:address/verify
 * Verify a fact-checker (admin only - would require authentication in production)
 */
router.post('/:address/verify', asyncHandler(async (req: any, res: any) => {
  const { address } = req.params;
  const { sbtTokenId } = req.body;

  if (!isValidAddress(address)) {
    return res.status(400).json({
      success: false,
      error: { message: 'Invalid Ethereum address' }
    });
  }

  const normalizedAddress = address.toLowerCase();

  const factChecker = await db.factChecker.findUnique({
    where: { address: normalizedAddress }
  });

  if (!factChecker) {
    return res.status(404).json({
      success: false,
      error: { message: 'Fact-checker not found' }
    });
  }

  if (factChecker.isVerified) {
    return res.status(400).json({
      success: false,
      error: { message: 'Fact-checker is already verified' }
    });
  }

  try {
    const updatedFactChecker = await db.factChecker.update({
      where: { address: normalizedAddress },
      data: {
        isVerified: true,
        verifiedAt: new Date(),
        sbtTokenId: sbtTokenId?.toString() || null
      }
    });

    logger.info('Fact-checker verified:', { 
      address: normalizedAddress, 
      sbtTokenId 
    });

    res.json({
      success: true,
      data: { factChecker: updatedFactChecker }
    });

  } catch (error) {
    logger.error('Fact-checker verification failed:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to verify fact-checker' }
    });
  }
}));

/**
 * PUT /api/fact-checkers/:address/stats
 * Update fact-checker statistics (called by event indexer)
 */
router.put('/:address/stats', asyncHandler(async (req: any, res: any) => {
  const { address } = req.params;
  const { 
    totalStaked, 
    totalVotes, 
    correctVotes, 
    accuracyScore, 
    reputationScore 
  } = req.body;

  if (!isValidAddress(address)) {
    return res.status(400).json({
      success: false,
      error: { message: 'Invalid Ethereum address' }
    });
  }

  const normalizedAddress = address.toLowerCase();

  try {
    const updatedFactChecker = await db.factChecker.upsert({
      where: { address: normalizedAddress },
      create: {
        address: normalizedAddress,
        totalStaked: totalStaked?.toString() || '0',
        totalVotes: totalVotes || 0,
        correctVotes: correctVotes || 0,
        accuracyScore: accuracyScore || 0.0,
        reputationScore: reputationScore || 0.0,
        lastActiveAt: new Date()
      },
      update: {
        totalStaked: totalStaked?.toString() || undefined,
        totalVotes: totalVotes || undefined,
        correctVotes: correctVotes || undefined,
        accuracyScore: accuracyScore || undefined,
        reputationScore: reputationScore || undefined,
        lastActiveAt: new Date()
      }
    });

    res.json({
      success: true,
      data: { factChecker: updatedFactChecker }
    });

  } catch (error) {
    logger.error('Fact-checker stats update failed:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to update fact-checker statistics' }
    });
  }
}));

/**
 * GET /api/fact-checkers/:address/activity
 * Get detailed activity history for a fact-checker
 */
router.get('/:address/activity', asyncHandler(async (req: any, res: any) => {
  const { address } = req.params;
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const offset = (page - 1) * limit;

  if (!isValidAddress(address)) {
    return res.status(400).json({
      success: false,
      error: { message: 'Invalid Ethereum address' }
    });
  }

  const normalizedAddress = address.toLowerCase();

  const [votes, totalCount] = await Promise.all([
    db.vote.findMany({
      where: { voterAddress: normalizedAddress },
      include: {
        votingRound: {
          include: {
            content: {
              select: {
                id: true,
                title: true,
                contentType: true,
                url: true,
                submittedAt: true
              }
            }
          }
        }
      },
      orderBy: { votedAt: 'desc' },
      skip: offset,
      take: limit
    }),
    db.vote.count({
      where: { voterAddress: normalizedAddress }
    })
  ]);

  // Calculate activity metrics
  const activityMetrics = {
    totalVotes: totalCount,
    correctVotes: votes.filter(vote => vote.isWinner === true).length,
    incorrectVotes: votes.filter(vote => vote.isWinner === false).length,
    pendingVotes: votes.filter(vote => vote.isWinner === null).length,
    totalStaked: votes.reduce((sum: any, vote: any) => sum + BigInt(vote.stakeAmount), BigInt(0)).toString(),
    averageStake: totalCount > 0 ? 
      (votes.reduce((sum: any, vote: any) => sum + BigInt(vote.stakeAmount), BigInt(0)) / BigInt(totalCount)).toString() : '0'
  };

  res.json({
    success: true,
    data: {
      votes,
      metrics: activityMetrics,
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
 * GET /api/fact-checkers/leaderboard
 * Get fact-checker leaderboard by reputation
 */
router.get('/leaderboard', asyncHandler(async (req: any, res: any) => {
  const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
  const metric = req.query.metric as string || 'reputationScore';

  let orderBy: any = { reputationScore: 'desc' };
  if (metric === 'accuracyScore') {
    orderBy = { accuracyScore: 'desc' };
  } else if (metric === 'totalVotes') {
    orderBy = { totalVotes: 'desc' };
  } else if (metric === 'totalStaked') {
    orderBy = { totalStaked: 'desc' };
  }

  const leaderboard = await db.factChecker.findMany({
    where: {
      isVerified: true,
      totalVotes: { gt: 0 } // Only include fact-checkers with activity
    },
    orderBy,
    take: limit
  });

  res.json({
    success: true,
    data: {
      leaderboard,
      metric,
      timestamp: new Date().toISOString()
    }
  });
}));

export default router;