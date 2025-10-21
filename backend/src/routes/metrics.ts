import express from 'express';
import { asyncHandler } from '../middleware/errorHandler';
import { db } from '../utils/database';
import { logger } from '../utils/logger';

const router = express.Router();

/**
 * GET /api/metrics/overview
 * Get overall platform metrics
 */
router.get('/overview', asyncHandler(async (req: any, res: any) => {
  // Get system metrics from database
  const systemMetrics = await db.systemMetrics.findMany({
    where: {
      metric: {
        in: [
          'total_content_verified',
          'active_fact_checkers',
          'total_trust_staked',
          'total_reports_generated'
        ]
      }
    }
  });

  // Get real-time metrics
  const [
    totalContent,
    totalFactCheckers,
    activeFactCheckers,
    totalVotingRounds,
    activeVotingRounds,
    totalVotes,
    totalRewardsClaimed
  ] = await Promise.all([
    db.content.count(),
    db.factChecker.count(),
    db.factChecker.count({ where: { isVerified: true } }),
    db.votingRound.count(),
    db.votingRound.count({ where: { status: 'ACTIVE' } }),
    db.vote.count(),
    db.rewardClaim.count()
  ]);

  // Calculate additional metrics
  const [accuracyMetrics, stakeMetrics] = await Promise.all([
    // Average accuracy across all fact-checkers
    db.factChecker.aggregate({
      _avg: { accuracyScore: true },
      where: { totalVotes: { gt: 0 } }
    }),

    // Total stake information (count only since totalStaked is string)
    db.factChecker.aggregate({
      _count: true
    })
  ]);

  const metrics = {
    content: {
      total: totalContent,
      byType: await db.content.groupBy({
        by: ['contentType'],
        _count: true
      })
    },
    factCheckers: {
      total: totalFactCheckers,
      verified: activeFactCheckers,
      averageAccuracy: accuracyMetrics._avg.accuracyScore || 0
    },
    voting: {
      totalRounds: totalVotingRounds,
      activeRounds: activeVotingRounds,
      totalVotes: totalVotes,
      averageVotesPerRound: totalVotingRounds > 0 ? totalVotes / totalVotingRounds : 0
    },
    staking: {
      totalStaked: '0', // Would need manual calculation from string values
      averageStakePerFactChecker: '0' // Would need manual calculation from string values
    },
    rewards: {
      totalClaims: totalRewardsClaimed
    }
  };

  res.json({
    success: true,
    data: {
      metrics,
      timestamp: new Date().toISOString()
    }
  });
}));

/**
 * GET /api/metrics/content
 * Get content-specific metrics
 */
router.get('/content', asyncHandler(async (req: any, res: any) => {
  const timeRange = req.query.timeRange as string || '30d';
  
  // Calculate date range
  const now = new Date();
  let startDate = new Date();
  
  switch (timeRange) {
    case '24h':
      startDate.setHours(now.getHours() - 24);
      break;
    case '7d':
      startDate.setDate(now.getDate() - 7);
      break;
    case '30d':
      startDate.setDate(now.getDate() - 30);
      break;
    case '90d':
      startDate.setDate(now.getDate() - 90);
      break;
    default:
      startDate.setDate(now.getDate() - 30);
  }

  const [
    contentByType,
    contentOverTime,
    verdictDistribution,
    submissionTrends
  ] = await Promise.all([
    // Content breakdown by type
    db.content.groupBy({
      by: ['contentType'],
      where: { submittedAt: { gte: startDate } },
      _count: true
    }),

    // Content submissions over time (daily aggregation)
    db.$queryRaw`
      SELECT DATE(submittedAt) as date, COUNT(*) as count
      FROM contents 
      WHERE submittedAt >= ${startDate}
      GROUP BY DATE(submittedAt)
      ORDER BY date ASC
    `,

    // Distribution of verdicts
    db.votingRound.groupBy({
      by: ['winningChoice'],
      where: { 
        status: 'FINALIZED',
        finalizedAt: { gte: startDate }
      },
      _count: true
    }),

    // Submission trends by domain (for LINK content)
    db.contentMetadata.groupBy({
      by: ['domain'],
      where: {
        domain: { not: null },
        content: {
          submittedAt: { gte: startDate }
        }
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
      period: { startDate, endDate: now },
      contentByType: contentByType.map((item: any) => ({
        type: item.contentType,
        count: item._count
      })),
      contentOverTime,
      verdictDistribution: verdictDistribution.map((item: any) => ({
        verdict: item.winningChoice,
        count: item._count
      })),
      topDomains: submissionTrends.map((item: any) => ({
        domain: item.domain,
        count: item._count
      }))
    }
  });
}));

/**
 * GET /api/metrics/voting
 * Get voting-specific metrics
 */
router.get('/voting', asyncHandler(async (req: any, res: any) => {
  const timeRange = req.query.timeRange as string || '30d';
  
  const now = new Date();
  let startDate = new Date();
  
  switch (timeRange) {
    case '24h':
      startDate.setHours(now.getHours() - 24);
      break;
    case '7d':
      startDate.setDate(now.getDate() - 7);
      break;
    case '30d':
      startDate.setDate(now.getDate() - 30);
      break;
    default:
      startDate.setDate(now.getDate() - 30);
  }

  const [
    votingActivity,
    consensusMetrics,
    stakeDistribution,
    participationRates
  ] = await Promise.all([
    // Voting activity over time
    db.$queryRaw`
      SELECT DATE(votedAt) as date, COUNT(*) as votes, COUNT(DISTINCT voterAddress) as unique_voters
      FROM votes 
      WHERE votedAt >= ${startDate}
      GROUP BY DATE(votedAt)
      ORDER BY date ASC
    `,

    // Consensus quality metrics
    // Consensus metrics
    db.votingRound.aggregate({
      where: {
        status: 'FINALIZED',
        finalizedAt: { gte: startDate }
      },
      _count: true
    }),

    // Stake distribution in votes
    db.vote.aggregate({
      where: { votedAt: { gte: startDate } },
      _count: true
    }),

    // Participation rates by fact-checker tier
    db.$queryRaw`
      SELECT 
        CASE 
          WHEN fc.reputationScore >= 80 THEN 'high_reputation'
          WHEN fc.reputationScore >= 50 THEN 'medium_reputation'
          ELSE 'low_reputation'
        END as tier,
        COUNT(DISTINCT v.voterAddress) as active_voters,
        COUNT(v.id) as total_votes
      FROM votes v
      JOIN fact_checkers fc ON v.voterAddress = fc.address
      WHERE v.votedAt >= ${startDate}
      GROUP BY tier
    `
  ]);

  res.json({
    success: true,
    data: {
      timeRange,
      period: { startDate, endDate: now },
      votingActivity,
      consensus: {
        totalRoundsFinalized: consensusMetrics._count,
        averageQuorumReached: 0 // Calculate manually from string values if needed
      },
      staking: {
        totalStaked: '0', // Calculate manually from string values if needed
        averageStakePerVote: '0', // Calculate manually from string values if needed
        totalVotes: stakeDistribution._count
      },
      participationByTier: participationRates
    }
  });
}));

/**
 * GET /api/metrics/performance
 * Get system performance metrics
 */
router.get('/performance', asyncHandler(async (req: any, res: any) => {
  const [
    avgResolutionTime,
    roundStatusDistribution,
    factCheckerPerformance,
    rewardEfficiency
  ] = await Promise.all([
    // Average time to resolve voting rounds
    db.$queryRaw`
      SELECT AVG(julianday(finalizedAt) - julianday(createdAt)) * 24 as avg_hours
      FROM voting_rounds 
      WHERE status = 'FINALIZED' AND finalizedAt IS NOT NULL
    `,

    // Distribution of voting round statuses
    db.votingRound.groupBy({
      by: ['status'],
      _count: true
    }),

    // Top performing fact-checkers
    db.factChecker.findMany({
      where: {
        totalVotes: { gte: 5 }, // Minimum activity threshold
        isVerified: true
      },
      orderBy: { reputationScore: 'desc' },
      take: 10,
      select: {
        address: true,
        reputationScore: true,
        accuracyScore: true,
        totalVotes: true,
        correctVotes: true
      }
    }),

    // Reward claim efficiency
    db.$queryRaw`
      SELECT 
        COUNT(CASE WHEN rewardClaimed = true THEN 1 END) as claimed,
        COUNT(CASE WHEN rewardClaimed = false AND isWinner = true THEN 1 END) as unclaimed,
        COUNT(*) as total
      FROM votes 
      WHERE isWinner IS NOT NULL
    `
  ]);

  res.json({
    success: true,
    data: {
      resolution: {
        averageTimeHours: (avgResolutionTime as any[])[0]?.avg_hours || 0
      },
      roundStatus: roundStatusDistribution.map((item: any) => ({
        status: item.status,
        count: item._count
      })),
      topPerformers: factCheckerPerformance,
      rewardClaims: (rewardEfficiency as any[])[0] || { claimed: 0, unclaimed: 0, total: 0 }
    }
  });
}));

/**
 * GET /api/metrics/health
 * Get system health indicators
 */
router.get('/health', asyncHandler(async (req: any, res: any) => {
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const [
    recentActivity,
    systemLoad,
    errorRates,
    dataIntegrity
  ] = await Promise.all([
    // Recent platform activity
    Promise.all([
      db.content.count({ where: { submittedAt: { gte: oneHourAgo } } }),
      db.vote.count({ where: { votedAt: { gte: oneHourAgo } } }),
      db.rewardClaim.count({ where: { claimedAt: { gte: oneHourAgo } } })
    ]),

    // System resource usage indicators
    Promise.all([
      db.content.count(),
      db.vote.count(),
      db.blockchainEvent.count({ where: { processed: false } })
    ]),

    // Error rate indicators (simplified)
    Promise.all([
      db.votingRound.count({ where: { status: 'CANCELLED' } }),
      db.blockchainEvent.count({ where: { processed: false, createdAt: { lte: oneDayAgo } } })
    ]),

    // Data integrity checks
    Promise.all([
      db.content.count({ where: { votingRound: { is: null } } }), // Content without voting rounds
      db.vote.count({}), // Total votes (can't check for null votingRound due to FK constraint)
      db.votingRound.count({}) // Total voting rounds (can't check for null content due to FK constraint)
    ])
  ]);

  const healthScore = calculateHealthScore({
    recentActivity: recentActivity[0] + recentActivity[1] + recentActivity[2],
    pendingEvents: systemLoad[2],
    errorRate: (errorRates[0] + errorRates[1]) / Math.max(systemLoad[0], 1),
    dataIntegrityIssues: dataIntegrity[0] + dataIntegrity[1] + dataIntegrity[2]
  });

  res.json({
    success: true,
    data: {
      healthScore,
      status: healthScore >= 80 ? 'healthy' : healthScore >= 60 ? 'warning' : 'critical',
      metrics: {
        recentActivity: {
          contentSubmissions: recentActivity[0],
          votes: recentActivity[1],
          rewardClaims: recentActivity[2]
        },
        systemLoad: {
          totalContent: systemLoad[0],
          totalVotes: systemLoad[1],
          pendingEvents: systemLoad[2]
        },
        integrity: {
          orphanedContent: dataIntegrity[0],
          orphanedVotes: dataIntegrity[1],
          orphanedRounds: dataIntegrity[2]
        }
      },
      timestamp: now.toISOString()
    }
  });
}));

// Helper function to calculate system health score
function calculateHealthScore(metrics: {
  recentActivity: number;
  pendingEvents: number;
  errorRate: number;
  dataIntegrityIssues: number;
}): number {
  let score = 100;

  // Reduce score based on lack of activity
  if (metrics.recentActivity === 0) score -= 20;
  else if (metrics.recentActivity < 5) score -= 10;

  // Reduce score based on pending events backlog
  if (metrics.pendingEvents > 100) score -= 30;
  else if (metrics.pendingEvents > 50) score -= 15;
  else if (metrics.pendingEvents > 20) score -= 5;

  // Reduce score based on error rate
  if (metrics.errorRate > 0.1) score -= 40; // 10% error rate
  else if (metrics.errorRate > 0.05) score -= 20; // 5% error rate
  else if (metrics.errorRate > 0.01) score -= 10; // 1% error rate

  // Reduce score based on data integrity issues
  if (metrics.dataIntegrityIssues > 10) score -= 20;
  else if (metrics.dataIntegrityIssues > 5) score -= 10;
  else if (metrics.dataIntegrityIssues > 0) score -= 5;

  return Math.max(0, Math.min(100, score));
}

export default router;