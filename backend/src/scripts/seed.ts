import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger';

const prisma = new PrismaClient();

async function main() {
  logger.info('Starting database seed...');

  try {
    // Create sample fact-checkers
    const factCheckers = await Promise.all([
      prisma.factChecker.upsert({
        where: { address: '0x1234567890123456789012345678901234567890' },
        update: {},
        create: {
          address: '0x1234567890123456789012345678901234567890',
          isVerified: true,
          verifiedAt: new Date(),
          sbtTokenId: '1',
          totalStaked: '1000000000000000000', // 1 ETH in wei
          totalVotes: 5,
          correctVotes: 4,
          accuracyScore: 0.8,
          reputationScore: 80.0,
          lastActiveAt: new Date()
        }
      }),
      prisma.factChecker.upsert({
        where: { address: '0x2345678901234567890123456789012345678901' },
        update: {},
        create: {
          address: '0x2345678901234567890123456789012345678901',
          isVerified: true,
          verifiedAt: new Date(),
          sbtTokenId: '2',
          totalStaked: '2000000000000000000', // 2 ETH in wei
          totalVotes: 10,
          correctVotes: 9,
          accuracyScore: 0.9,
          reputationScore: 90.0,
          lastActiveAt: new Date()
        }
      }),
      prisma.factChecker.upsert({
        where: { address: '0x3456789012345678901234567890123456789012' },
        update: {},
        create: {
          address: '0x3456789012345678901234567890123456789012',
          isVerified: false,
          totalStaked: '500000000000000000', // 0.5 ETH in wei
          totalVotes: 2,
          correctVotes: 1,
          accuracyScore: 0.5,
          reputationScore: 50.0,
          lastActiveAt: new Date()
        }
      })
    ]);

    logger.info(`Created ${factCheckers.length} fact-checkers`);

    // Create sample content
    const sampleContents = await Promise.all([
      prisma.content.create({
        data: {
          contentId: '1',
          ipfsHash: 'QmSampleHash1234567890',
          contentType: 'LINK',
          url: 'https://example.com/news-article-1',
          title: 'Breaking: New Scientific Discovery',
          description: 'Scientists announce breakthrough in renewable energy technology',
          submitterAddress: '0x9876543210987654321098765432109876543210',
          submissionFee: '10000000000000000', // 0.01 ETH in wei
          contentMetadata: {
            create: {
              originalUrl: 'https://example.com/news-article-1',
              domain: 'example.com',
              author: 'Science Journalist',
              publishedAt: new Date('2024-01-15'),
              extractedText: 'Scientists at leading university announce major breakthrough...'
            }
          }
        }
      }),
      prisma.content.create({
        data: {
          contentId: '2',
          ipfsHash: 'QmSampleHash2345678901',
          contentType: 'IMAGE',
          title: 'Viral Social Media Claim',
          description: 'Image claiming to show recent event',
          submitterAddress: '0x8765432109876543210987654321098765432109',
          submissionFee: '10000000000000000',
          contentMetadata: {
            create: {
              fileSize: 2048576, // 2MB
              mimeType: 'image/jpeg'
            }
          }
        }
      }),
      prisma.content.create({
        data: {
          contentId: '3',
          ipfsHash: 'QmSampleHash3456789012',
          contentType: 'LINK',
          url: 'https://socialmedia.com/viral-post',
          title: 'Controversial Political Statement',
          description: 'Viral post making claims about recent policy',
          submitterAddress: '0x7654321098765432109876543210987654321098',
          submissionFee: '10000000000000000',
          contentMetadata: {
            create: {
              originalUrl: 'https://socialmedia.com/viral-post',
              domain: 'socialmedia.com',
              extractedText: 'This policy will have dramatic effects on...'
            }
          }
        }
      })
    ]);

    logger.info(`Created ${sampleContents.length} content items`);

    // Create sample voting rounds
    const votingRounds = await Promise.all([
      prisma.votingRound.create({
        data: {
          roundId: '1',
          contentId: sampleContents[0].id,
          status: 'FINALIZED',
          quorumRequired: '1000000000000000000', // 1 ETH
          quorumReached: '3000000000000000000', // 3 ETH
          startBlock: 1000,
          endBlock: 1100,
          winningChoice: 'TRUE',
          winningStake: '2500000000000000000', // 2.5 ETH
          finalizedAt: new Date(),
          reportHash: 'QmReportHash1234567890'
        }
      }),
      prisma.votingRound.create({
        data: {
          roundId: '2',
          contentId: sampleContents[1].id,
          status: 'ACTIVE',
          quorumRequired: '1000000000000000000',
          quorumReached: '500000000000000000', // 0.5 ETH
          startBlock: 1200,
          endBlock: 1300
        }
      }),
      prisma.votingRound.create({
        data: {
          roundId: '3',
          contentId: sampleContents[2].id,
          status: 'ACTIVE',
          quorumRequired: '1000000000000000000',
          startBlock: 1250,
          endBlock: 1350
        }
      })
    ]);

    logger.info(`Created ${votingRounds.length} voting rounds`);

    // Create sample votes
    const votes = await Promise.all([
      prisma.vote.create({
        data: {
          voteId: '1',
          roundId: votingRounds[0].id,
          voterAddress: factCheckers[0].address,
          choice: 'TRUE',
          stakeAmount: '1000000000000000000', // 1 ETH
          reportHash: 'QmVoteReport1234567890',
          isWinner: true
        }
      }),
      prisma.vote.create({
        data: {
          voteId: '2',
          roundId: votingRounds[0].id,
          voterAddress: factCheckers[1].address,
          choice: 'TRUE',
          stakeAmount: '1500000000000000000', // 1.5 ETH
          reportHash: 'QmVoteReport2345678901',
          isWinner: true
        }
      }),
      prisma.vote.create({
        data: {
          voteId: '3',
          roundId: votingRounds[0].id,
          voterAddress: factCheckers[2].address,
          choice: 'FALSE',
          stakeAmount: '500000000000000000', // 0.5 ETH
          reportHash: 'QmVoteReport3456789012',
          isWinner: false,
          slashAmount: '100000000000000000' // 0.1 ETH slashed
        }
      }),
      prisma.vote.create({
        data: {
          voteId: '4',
          roundId: votingRounds[1].id,
          voterAddress: factCheckers[0].address,
          choice: 'MISLEADING',
          stakeAmount: '500000000000000000'
        }
      })
    ]);

    logger.info(`Created ${votes.length} votes`);

    // Create sample reward claims
    const rewardClaims = await Promise.all([
      prisma.rewardClaim.create({
        data: {
          claimId: '1',
          userAddress: factCheckers[0].address,
          roundId: votingRounds[0].id,
          rewardType: 'VOTING_REWARD',
          amount: '1100000000000000000', // 1.1 ETH (stake + reward)
          transactionHash: '0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890'
        }
      }),
      prisma.rewardClaim.create({
        data: {
          claimId: '2',
          userAddress: factCheckers[1].address,
          roundId: votingRounds[0].id,
          rewardType: 'VOTING_REWARD',
          amount: '1650000000000000000', // 1.65 ETH
          transactionHash: '0xdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890abc'
        }
      })
    ]);

    logger.info(`Created ${rewardClaims.length} reward claims`);

    // Create system metrics
    const systemMetrics = await Promise.all([
      prisma.systemMetrics.upsert({
        where: { metric: 'total_content_verified' },
        update: { value: '1' },
        create: { metric: 'total_content_verified', value: '1' }
      }),
      prisma.systemMetrics.upsert({
        where: { metric: 'active_fact_checkers' },
        update: { value: '2' },
        create: { metric: 'active_fact_checkers', value: '2' }
      }),
      prisma.systemMetrics.upsert({
        where: { metric: 'total_trust_staked' },
        update: { value: '3500000000000000000' },
        create: { metric: 'total_trust_staked', value: '3500000000000000000' }
      }),
      prisma.systemMetrics.upsert({
        where: { metric: 'total_reports_generated' },
        update: { value: '4' },
        create: { metric: 'total_reports_generated', value: '4' }
      }),
      prisma.systemMetrics.upsert({
        where: { metric: 'last_processed_block' },
        update: { value: '1300' },
        create: { metric: 'last_processed_block', value: '1300' }
      })
    ]);

    logger.info(`Created ${systemMetrics.length} system metrics`);

    // Update vote status for reward claims
    await prisma.vote.updateMany({
      where: {
        id: { in: [votes[0].id, votes[1].id] }
      },
      data: {
        rewardClaimed: true
      }
    });

    logger.info('Database seeded successfully!');

  } catch (error) {
    logger.error('Database seeding failed:', error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });