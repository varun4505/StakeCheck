import express from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { db } from '../utils/database';
import { logger } from '../utils/logger';
import { isValidAddress } from '../utils/blockchain';

const router = express.Router();

/**
 * GET /api/rewards/claimable/:address
 * Get claimable rewards for a fact-checker
 */
router.get('/claimable/:address', asyncHandler(async (req: any, res: any) => {
  const { address } = req.params;

  if (!isValidAddress(address)) {
    return res.status(400).json({
      success: false,
      error: { message: 'Invalid Ethereum address' }
    });
  }

  const normalizedAddress = address.toLowerCase();

  // Get all winning votes that haven't been claimed
  const claimableVotes = await db.vote.findMany({
    where: {
      voterAddress: normalizedAddress,
      isWinner: true,
      rewardClaimed: false
    },
    include: {
      votingRound: {
        include: {
          content: {
            select: {
              title: true,
              contentType: true
            }
          }
        }
      }
    }
  });

  // Calculate total claimable amount
  // Note: In a real implementation, this would query the smart contract
  // to get the exact claimable amount including slashing rewards
  const estimatedRewards = claimableVotes.reduce((total: any, vote: any) => {
    // Simple estimation: return stake amount + bonus
    // Real calculation would be based on smart contract logic
    const stakeAmount = BigInt(vote.stakeAmount);
    const bonus = stakeAmount / BigInt(10); // 10% bonus estimate
    return total + stakeAmount + bonus;
  }, BigInt(0));

  res.json({
    success: true,
    data: {
      claimableVotes,
      totalClaimable: estimatedRewards.toString(),
      claimableCount: claimableVotes.length
    }
  });
}));

/**
 * GET /api/rewards/history/:address
 * Get reward claim history for a fact-checker
 */
router.get('/history/:address', asyncHandler(async (req: any, res: any) => {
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

  const [claims, totalCount] = await Promise.all([
    db.rewardClaim.findMany({
      where: { userAddress: normalizedAddress },
      orderBy: { claimedAt: 'desc' },
      skip: offset,
      take: limit
    }),
    db.rewardClaim.count({
      where: { userAddress: normalizedAddress }
    })
  ]);

  // Calculate summary statistics
  const totalClaimed = claims.reduce((sum: any, claim: any) => 
    sum + BigInt(claim.amount), BigInt(0)
  ).toString();

  const rewardsByType = claims.reduce((acc: any, claim: any) => {
    if (!acc[claim.rewardType]) {
      acc[claim.rewardType] = { count: 0, amount: '0' };
    }
    acc[claim.rewardType].count++;
    acc[claim.rewardType].amount = (
      BigInt(acc[claim.rewardType].amount) + BigInt(claim.amount)
    ).toString();
    return acc;
  }, {});

  res.json({
    success: true,
    data: {
      claims,
      summary: {
        totalClaimed,
        totalClaims: totalCount,
        rewardsByType
      },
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
 * POST /api/rewards/claim/:roundId
 * Initiate reward claim for a specific voting round
 */
router.post('/claim/:roundId', asyncHandler(async (req: any, res: any) => {
  const { roundId } = req.params;
  const { userAddress } = req.body;

  if (!userAddress || !isValidAddress(userAddress)) {
    return res.status(400).json({
      success: false,
      error: { message: 'Valid user address is required' }
    });
  }

  const normalizedAddress = userAddress.toLowerCase();

  // Check if voting round exists and is finalized
  const round = await db.votingRound.findUnique({
    where: { id: roundId },
    include: {
      votes: {
        where: { voterAddress: normalizedAddress }
      }
    }
  });

  if (!round) {
    return res.status(404).json({
      success: false,
      error: { message: 'Voting round not found' }
    });
  }

  if (round.status !== 'FINALIZED') {
    return res.status(400).json({
      success: false,
      error: { message: 'Voting round is not finalized' }
    });
  }

  const userVote = round.votes[0];
  if (!userVote) {
    return res.status(400).json({
      success: false,
      error: { message: 'User did not vote in this round' }
    });
  }

  if (!userVote.isWinner) {
    return res.status(400).json({
      success: false,
      error: { message: 'User did not vote for the winning choice' }
    });
  }

  if (userVote.rewardClaimed) {
    return res.status(400).json({
      success: false,
      error: { message: 'Reward already claimed for this round' }
    });
  }

  // Return claim data for frontend to process blockchain transaction
  res.json({
    success: true,
    data: {
      roundId: round.roundId,
      userVote,
      claimData: {
        voterAddress: normalizedAddress,
        stakeAmount: userVote.stakeAmount,
        choice: userVote.choice,
        winningChoice: round.winningChoice
      },
      message: 'Ready to claim reward. Please confirm blockchain transaction.'
    }
  });
}));

/**
 * POST /api/rewards/claim/:roundId/confirm
 * Confirm reward claim after blockchain transaction
 */
router.post('/claim/:roundId/confirm', asyncHandler(async (req: any, res: any) => {
  const { roundId } = req.params;
  const { 
    userAddress, 
    claimId, 
    amount, 
    transactionHash,
    rewardType = 'VOTING_REWARD'
  } = req.body;

  if (!userAddress || !claimId || !amount || !transactionHash) {
    return res.status(400).json({
      success: false,
      error: { message: 'All fields are required' }
    });
  }

  const normalizedAddress = userAddress.toLowerCase();

  try {
    // Start transaction
    await db.$transaction(async (tx) => {
      // Create reward claim record
      await tx.rewardClaim.create({
        data: {
          claimId: claimId.toString(),
          userAddress: normalizedAddress,
          roundId,
          rewardType,
          amount: amount.toString(),
          transactionHash
        }
      });

      // Mark vote as claimed
      await tx.vote.updateMany({
        where: {
          roundId,
          voterAddress: normalizedAddress
        },
        data: {
          rewardClaimed: true
        }
      });
    });

    logger.info('Reward claim confirmed:', {
      claimId,
      userAddress: normalizedAddress,
      roundId,
      amount,
      transactionHash
    });

    res.json({
      success: true,
      data: {
        message: 'Reward claim confirmed successfully'
      }
    });

  } catch (error) {
    logger.error('Reward claim confirmation failed:', error);
    res.status(500).json({
      success: false,
      error: { message: 'Failed to confirm reward claim' }
    });
  }
}));

/**
 * GET /api/rewards/stats
 * Get overall reward distribution statistics
 */
router.get('/stats', asyncHandler(async (req: any, res: any) => {
  const timeRange = req.query.timeRange as string || '30d';
  
  // Calculate date range
  const now = new Date();
  let startDate = new Date();
  
  switch (timeRange) {
    case '7d':
      startDate.setDate(now.getDate() - 7);
      break;
    case '30d':
      startDate.setDate(now.getDate() - 30);
      break;
    case '90d':
      startDate.setDate(now.getDate() - 90);
      break;
    case '1y':
      startDate.setFullYear(now.getFullYear() - 1);
      break;
    default:
      startDate.setDate(now.getDate() - 30);
  }

  // Get reward statistics
  const [totalRewards, rewardsByType, topClaimers] = await Promise.all([
    // Total rewards claimed
    db.rewardClaim.aggregate({
      where: {
        claimedAt: { gte: startDate }
      },
      _count: true
    }),

    // Rewards by type
    db.rewardClaim.groupBy({
      by: ['rewardType'],
      where: {
        claimedAt: { gte: startDate }
      },
      _count: true
    }),

    // Top reward claimers
    db.rewardClaim.groupBy({
      by: ['userAddress'],
      where: {
        claimedAt: { gte: startDate }
      },
      _count: true,
      orderBy: {
        _count: { id: 'desc' }
      },
      take: 10
    })
  ]);

  res.json({
    success: true,
    data: {
      timeRange,
      period: {
        startDate,
        endDate: now
      },
      totalRewards: {
        amount: '0', // Calculate manually from string values if needed
        count: totalRewards._count
      },
      rewardsByType: rewardsByType.map((item: any) => ({
        type: item.rewardType,
        amount: '0', // Calculate manually from string values if needed
        count: item._count
      })),
      topClaimers: topClaimers.map((item: any) => ({
        address: item.userAddress,
        totalAmount: '0', // Calculate manually from string values if needed
        claimCount: item._count
      }))
    }
  });
}));

/**
 * GET /api/rewards/pending
 * Get all pending rewards across the system
 */
router.get('/pending', asyncHandler(async (req: any, res: any) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 100);
  const offset = (page - 1) * limit;

  const [pendingVotes, totalCount] = await Promise.all([
    db.vote.findMany({
      where: {
        isWinner: true,
        rewardClaimed: false
      },
      include: {
        votingRound: {
          include: {
            content: {
              select: {
                title: true,
                contentType: true,
                submittedAt: true
              }
            }
          }
        }
      },
      orderBy: {
        votedAt: 'desc'
      },
      skip: offset,
      take: limit
    }),
    db.vote.count({
      where: {
        isWinner: true,
        rewardClaimed: false
      }
    })
  ]);

  // Group by voter address
  const pendingByAddress = pendingVotes.reduce((acc: any, vote: any) => {
    if (!acc[vote.voterAddress]) {
      acc[vote.voterAddress] = {
        address: vote.voterAddress,
        pendingCount: 0,
        estimatedAmount: BigInt(0),
        votes: []
      };
    }
    acc[vote.voterAddress].pendingCount++;
    acc[vote.voterAddress].estimatedAmount += BigInt(vote.stakeAmount);
    acc[vote.voterAddress].votes.push(vote);
    return acc;
  }, {});

  res.json({
    success: true,
    data: {
      pendingVotes,
      pendingByAddress: Object.values(pendingByAddress).map((item: any) => ({
        ...item,
        estimatedAmount: item.estimatedAmount.toString()
      })),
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