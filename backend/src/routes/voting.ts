import express from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { db } from '../utils/database';
import { uploadFactCheckReport } from '../utils/ipfs';
import { logger } from '../utils/logger';

const router = express.Router();

/**
 * GET /api/voting/rounds
 * Get active voting rounds for fact-checking
 */
router.get('/rounds', asyncHandler(async (req: any, res: any) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const offset = (page - 1) * limit;
  const status = req.query.status as string || 'ACTIVE';

  const where: any = {};
  if (['ACTIVE', 'FINALIZED', 'APPEALED'].includes(status)) {
    where.status = status;
  }

  const [rounds, totalCount] = await Promise.all([
    db.votingRound.findMany({
      where,
      include: {
        content: {
          include: {
            contentMetadata: true
          }
        },
        votes: {
          select: {
            choice: true,
            stakeAmount: true,
            voterAddress: true,
            isWinner: true
          }
        },
        _count: {
          select: {
            votes: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      },
      skip: offset,
      take: limit
    }),
    db.votingRound.count({ where })
  ]);

  res.json({
    success: true,
    data: {
      rounds,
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
 * GET /api/voting/rounds/:id
 * Get specific voting round details
 */
router.get('/rounds/:id', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;

  const round = await db.votingRound.findUnique({
    where: { id },
    include: {
      content: {
        include: {
          contentMetadata: true
        }
      },
      votes: {
        include: {
          votingRound: true
        }
      }
    }
  });

  if (!round) {
    return res.status(404).json({
      success: false,
      error: { message: 'Voting round not found' }
    });
  }

  // Calculate vote statistics
  const voteStats = {
    totalVotes: round.votes.length,
    totalStake: round.votes.reduce((sum, vote) => sum + BigInt(vote.stakeAmount), BigInt(0)).toString(),
    choiceBreakdown: {} as Record<string, { count: number; stake: string }>
  };

  // Group votes by choice
  round.votes.forEach(vote => {
    if (!voteStats.choiceBreakdown[vote.choice]) {
      voteStats.choiceBreakdown[vote.choice] = { count: 0, stake: '0' };
    }
    voteStats.choiceBreakdown[vote.choice].count++;
    voteStats.choiceBreakdown[vote.choice].stake = (
      BigInt(voteStats.choiceBreakdown[vote.choice].stake) + BigInt(vote.stakeAmount)
    ).toString();
  });

  res.json({
    success: true,
    data: { 
      round,
      statistics: voteStats
    }
  });
}));

/**
 * POST /api/voting/rounds/:id/vote
 * Submit a vote for a voting round
 */
router.post('/rounds/:id/vote', asyncHandler(async (req: any, res: any) => {
  const { id } = req.params;
  const { 
    voterAddress, 
    choice, 
    stakeAmount, 
    evidence,
    methodology,
    confidence 
  } = req.body;

  // Validation
  if (!voterAddress || !choice || !stakeAmount) {
    return res.status(400).json({
      success: false,
      error: { message: 'Voter address, choice, and stake amount are required' }
    });
  }

  if (!['TRUE', 'FALSE', 'MISLEADING', 'SATIRE', 'OPINION'].includes(choice)) {
    return res.status(400).json({
      success: false,
      error: { message: 'Invalid vote choice' }
    });
  }

  // Check if voting round exists and is active
  const round = await db.votingRound.findUnique({
    where: { id },
    include: { content: true }
  });

  if (!round) {
    return res.status(404).json({
      success: false,
      error: { message: 'Voting round not found' }
    });
  }

  if (round.status !== 'ACTIVE') {
    return res.status(400).json({
      success: false,
      error: { message: 'Voting round is not active' }
    });
  }

  // Check if user has already voted
  const existingVote = await db.vote.findUnique({
    where: {
      roundId_voterAddress: {
        roundId: id,
        voterAddress
      }
    }
  });

  if (existingVote) {
    return res.status(400).json({
      success: false,
      error: { message: 'User has already voted in this round' }
    });
  }

  try {
    // Create fact-checking report
    let reportHash: string | null = null;
    if (evidence && evidence.length > 0) {
      const report = {
        contentId: round.content.contentId,
        verdict: choice,
        evidence: evidence || [],
        methodology: methodology || 'Manual fact-checking',
        confidence: confidence || 0.8,
        factChecker: voterAddress,
        timestamp: new Date().toISOString()
      };

      const reportResult = await uploadFactCheckReport(report);
      reportHash = reportResult.cid;
    }

    // Store vote in database (pending blockchain confirmation)
    const vote = await db.vote.create({
      data: {
        voteId: '', // Will be updated after blockchain submission
        roundId: id,
        voterAddress,
        choice,
        stakeAmount: stakeAmount.toString(),
        reportHash
      }
    });

    logger.info('Vote submitted:', {
      roundId: id,
      voter: voterAddress,
      choice,
      stakeAmount,
      reportHash
    });

    res.status(201).json({
      success: true,
      data: {
        vote,
        reportHash,
        message: 'Vote submitted. Please complete blockchain transaction.'
      }
    });

  } catch (error) {
    logger.error('Vote submission failed:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to submit vote' }
    });
  }
}));

/**
 * POST /api/voting/rounds/:roundId/votes/:voteId/blockchain-confirm
 * Update vote with blockchain confirmation details
 */
router.post('/rounds/:roundId/votes/:voteId/blockchain-confirm', asyncHandler(async (req: any, res: any) => {
  const { roundId, voteId } = req.params;
  const { blockchainVoteId, transactionHash } = req.body;

  const vote = await db.vote.findFirst({
    where: {
      id: voteId,
      roundId
    }
  });

  if (!vote) {
    return res.status(404).json({
      success: false,
      error: { message: 'Vote not found' }
    });
  }

  // Update vote with blockchain details
  const updatedVote = await db.vote.update({
    where: { id: voteId },
    data: {
      voteId: blockchainVoteId.toString()
    }
  });

  logger.info('Vote blockchain confirmation updated:', {
    voteId: blockchainVoteId,
    transactionHash
  });

  res.json({
    success: true,
    data: { vote: updatedVote }
  });
}));

/**
 * GET /api/voting/queue
 * Get content queue for fact-checking (active voting rounds)
 */
router.get('/queue', asyncHandler(async (req: any, res: any) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const offset = (page - 1) * limit;
  const contentType = req.query.contentType as string;
  const voterAddress = req.query.voterAddress as string;

  // Build where clause
  const where: any = {
    status: 'ACTIVE'
  };

  if (contentType && ['TEXT', 'IMAGE', 'VIDEO', 'LINK'].includes(contentType)) {
    where.content = {
      contentType
    };
  }

  // Exclude rounds where user has already voted
  if (voterAddress) {
    where.votes = {
      none: {
        voterAddress
      }
    };
  }

  const [rounds, totalCount] = await Promise.all([
    db.votingRound.findMany({
      where,
      include: {
        content: {
          include: {
            contentMetadata: true
          }
        },
        _count: {
          select: {
            votes: true
          }
        }
      },
      orderBy: [
        { createdAt: 'asc' }, // Older rounds first
        { quorumRequired: 'desc' } // Higher stakes first
      ],
      skip: offset,
      take: limit
    }),
    db.votingRound.count({ where })
  ]);

  res.json({
    success: true,
    data: {
      rounds,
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
 * GET /api/voting/results/:roundId
 * Get final results for a completed voting round
 */
router.get('/results/:roundId', asyncHandler(async (req: any, res: any) => {
  const { roundId } = req.params;

  const round = await db.votingRound.findUnique({
    where: { id: roundId },
    include: {
      content: {
        include: {
          contentMetadata: true
        }
      },
      votes: true
    }
  });

  if (!round) {
    return res.status(404).json({
      success: false,
      error: { message: 'Voting round not found' }
    });
  }

  if (round.status === 'ACTIVE') {
    return res.status(400).json({
      success: false,
      error: { message: 'Voting round is still active' }
    });
  }

  // Calculate detailed results
  const results = {
    roundId: round.roundId,
    status: round.status,
    winningChoice: round.winningChoice,
    winningStake: round.winningStake,
    reportHash: round.reportHash,
    finalizedAt: round.finalizedAt,
    totalVotes: round.votes.length,
    totalStake: round.votes.reduce((sum, vote) => sum + BigInt(vote.stakeAmount), BigInt(0)).toString(),
    choiceBreakdown: {} as Record<string, { 
      count: number; 
      stake: string; 
      percentage: number;
      voters: string[];
      winners: number;
    }>
  };

  // Group votes by choice
  round.votes.forEach(vote => {
    if (!results.choiceBreakdown[vote.choice]) {
      results.choiceBreakdown[vote.choice] = { 
        count: 0, 
        stake: '0', 
        percentage: 0,
        voters: [],
        winners: 0
      };
    }
    const breakdown = results.choiceBreakdown[vote.choice];
    breakdown.count++;
    breakdown.stake = (BigInt(breakdown.stake) + BigInt(vote.stakeAmount)).toString();
    breakdown.voters.push(vote.voterAddress);
    if (vote.isWinner) {
      breakdown.winners++;
    }
  });

  // Calculate percentages
  const totalStake = BigInt(results.totalStake);
  Object.keys(results.choiceBreakdown).forEach(choice => {
    const breakdown = results.choiceBreakdown[choice];
    if (totalStake > 0) {
      breakdown.percentage = Number(BigInt(breakdown.stake) * BigInt(10000) / totalStake) / 100;
    }
  });

  res.json({
    success: true,
    data: {
      round,
      results
    }
  });
}));

export default router;