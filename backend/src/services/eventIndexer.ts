import cron from 'node-cron';
import { ethers } from 'ethers';
import { db } from '../utils/database';
import { provider, getContract, CONTRACT_ADDRESSES } from '../utils/blockchain';
import { logger } from '../utils/logger';

// Event indexer state
let isIndexing = false;
let lastProcessedBlock = 0;

/**
 * Start the event indexer
 */
export const startEventIndexer = async () => {
  try {
    // Get the last processed block from database
    const lastBlock = await getLastProcessedBlock();
    lastProcessedBlock = lastBlock;

    logger.info('Starting event indexer', { startBlock: lastProcessedBlock });

    // Start periodic indexing (every 30 seconds)
    cron.schedule('*/30 * * * * *', async () => {
      if (!isIndexing) {
        await indexEvents();
      }
    });

    // Initial indexing
    await indexEvents();

  } catch (error) {
    logger.error('Failed to start event indexer:', error);
  }
};

/**
 * Index blockchain events
 */
const indexEvents = async () => {
  if (isIndexing) {
    logger.debug('Indexing already in progress, skipping...');
    return;
  }

  isIndexing = true;

  try {
    const currentBlock = await provider.getBlockNumber();
    const startBlock = lastProcessedBlock || parseInt(process.env.START_BLOCK || '0');
    const endBlock = Math.min(startBlock + 1000, currentBlock); // Process in chunks

    if (startBlock >= currentBlock) {
      logger.debug('No new blocks to process');
      return;
    }

    logger.info('Indexing events', { startBlock, endBlock, currentBlock });

    // Index events from all contracts
    await Promise.all([
      indexContentRegistryEvents(startBlock, endBlock),
      indexVotingConsensusEvents(startBlock, endBlock),
      indexStakingEscrowEvents(startBlock, endBlock),
      indexRewardDistributorEvents(startBlock, endBlock),
      indexReputationEvents(startBlock, endBlock),
      indexAppealsEvents(startBlock, endBlock),
      indexFactCheckerSBTEvents(startBlock, endBlock)
    ]);

    // Update last processed block
    lastProcessedBlock = endBlock;
    await updateLastProcessedBlock(endBlock);

    logger.info('Event indexing completed', { 
      startBlock, 
      endBlock, 
      processed: endBlock - startBlock + 1 
    });

  } catch (error) {
    logger.error('Event indexing failed:', error);
  } finally {
    isIndexing = false;
  }
};

/**
 * Index ContentRegistry events
 */
const indexContentRegistryEvents = async (fromBlock: number, toBlock: number) => {
  if (!CONTRACT_ADDRESSES.CONTENT_REGISTRY) return;

  try {
    const contract = getContract('CONTENT_REGISTRY');
    const filter = contract.filters.ContentSubmitted();
    const events = await contract.queryFilter(filter, fromBlock, toBlock);

    for (const event of events) {
      await processContentSubmittedEvent(event);
    }

  } catch (error) {
    logger.error('Failed to index ContentRegistry events:', error);
  }
};

/**
 * Index VotingConsensus events
 */
const indexVotingConsensusEvents = async (fromBlock: number, toBlock: number) => {
  if (!CONTRACT_ADDRESSES.VOTING_CONSENSUS) return;

  try {
    const contract = getContract('VOTING_CONSENSUS');

    // Index VotingRoundCreated events
    const roundFilter = contract.filters.VotingRoundCreated();
    const roundEvents = await contract.queryFilter(roundFilter, fromBlock, toBlock);
    for (const event of roundEvents) {
      await processVotingRoundCreatedEvent(event);
    }

    // Index VoteCast events
    const voteFilter = contract.filters.VoteCast();
    const voteEvents = await contract.queryFilter(voteFilter, fromBlock, toBlock);
    for (const event of voteEvents) {
      await processVoteCastEvent(event);
    }

    // Index RoundFinalized events
    const finalizeFilter = contract.filters.RoundFinalized();
    const finalizeEvents = await contract.queryFilter(finalizeFilter, fromBlock, toBlock);
    for (const event of finalizeEvents) {
      await processRoundFinalizedEvent(event);
    }

  } catch (error) {
    logger.error('Failed to index VotingConsensus events:', error);
  }
};

/**
 * Index StakingEscrow events
 */
const indexStakingEscrowEvents = async (fromBlock: number, toBlock: number) => {
  if (!CONTRACT_ADDRESSES.STAKING_ESCROW) return;

  try {
    const contract = getContract('STAKING_ESCROW');

    // Index StakeLocked events
    const lockFilter = contract.filters.StakeLocked();
    const lockEvents = await contract.queryFilter(lockFilter, fromBlock, toBlock);
    for (const event of lockEvents) {
      await processStakeLockedEvent(event);
    }

    // Index StakeSlashed events
    const slashFilter = contract.filters.StakeSlashed();
    const slashEvents = await contract.queryFilter(slashFilter, fromBlock, toBlock);
    for (const event of slashEvents) {
      await processStakeSlashedEvent(event);
    }

  } catch (error) {
    logger.error('Failed to index StakingEscrow events:', error);
  }
};

/**
 * Index RewardDistributor events
 */
const indexRewardDistributorEvents = async (fromBlock: number, toBlock: number) => {
  if (!CONTRACT_ADDRESSES.REWARD_DISTRIBUTOR) return;

  try {
    const contract = getContract('REWARD_DISTRIBUTOR');
    const filter = contract.filters.RewardClaimed();
    const events = await contract.queryFilter(filter, fromBlock, toBlock);

    for (const event of events) {
      await processRewardClaimedEvent(event);
    }

  } catch (error) {
    logger.error('Failed to index RewardDistributor events:', error);
  }
};

/**
 * Index Reputation events
 */
const indexReputationEvents = async (fromBlock: number, toBlock: number) => {
  if (!CONTRACT_ADDRESSES.REPUTATION) return;

  try {
    const contract = getContract('REPUTATION');
    const filter = contract.filters.ReputationUpdated();
    const events = await contract.queryFilter(filter, fromBlock, toBlock);

    for (const event of events) {
      await processReputationUpdatedEvent(event);
    }

  } catch (error) {
    logger.error('Failed to index Reputation events:', error);
  }
};

/**
 * Index Appeals events
 */
const indexAppealsEvents = async (fromBlock: number, toBlock: number) => {
  if (!CONTRACT_ADDRESSES.APPEALS) return;

  try {
    const contract = getContract('APPEALS');

    // Index AppealCreated events
    const createFilter = contract.filters.AppealCreated();
    const createEvents = await contract.queryFilter(createFilter, fromBlock, toBlock);
    for (const event of createEvents) {
      await processAppealCreatedEvent(event);
    }

    // Index AppealResolved events
    const resolveFilter = contract.filters.AppealResolved();
    const resolveEvents = await contract.queryFilter(resolveFilter, fromBlock, toBlock);
    for (const event of resolveEvents) {
      await processAppealResolvedEvent(event);
    }

  } catch (error) {
    logger.error('Failed to index Appeals events:', error);
  }
};

/**
 * Index FactCheckerSBT events
 */
const indexFactCheckerSBTEvents = async (fromBlock: number, toBlock: number) => {
  if (!CONTRACT_ADDRESSES.FACT_CHECKER_SBT) return;

  try {
    const contract = getContract('FACT_CHECKER_SBT');
    const filter = contract.filters.SBTMinted();
    const events = await contract.queryFilter(filter, fromBlock, toBlock);

    for (const event of events) {
      await processSBTMintedEvent(event);
    }

  } catch (error) {
    logger.error('Failed to index FactCheckerSBT events:', error);
  }
};

// Event processors

const processContentSubmittedEvent = async (event: any) => {
  try {
    const { contentId, ipfsHash, contentType, url, submitter, fee } = event.args;

    // Create or update content record
    await db.content.upsert({
      where: { contentId: contentId.toString() },
      create: {
        contentId: contentId.toString(),
        ipfsHash,
        contentType: getContentTypeEnum(contentType),
        url: url || null,
        submitterAddress: submitter.toLowerCase(),
        submissionFee: fee.toString(),
        submittedAt: new Date()
      },
      update: {
        submissionFee: fee.toString()
      }
    });

    // Store event
    await storeBlockchainEvent('CONTENT_SUBMITTED', event);

    logger.debug('Processed ContentSubmitted event', { contentId: contentId.toString() });

  } catch (error) {
    logger.error('Failed to process ContentSubmitted event:', error);
  }
};

const processVotingRoundCreatedEvent = async (event: any) => {
  try {
    const { roundId, contentId, quorumRequired, startBlock, endBlock } = event.args;

    // Find content by contentId
    const content = await db.content.findUnique({
      where: { contentId: contentId.toString() }
    });

    if (!content) {
      logger.warn('Content not found for voting round', { contentId: contentId.toString() });
      return;
    }

    // Create voting round
    await db.votingRound.create({
      data: {
        roundId: roundId.toString(),
        contentId: content.id,
        status: 'ACTIVE',
        quorumRequired: quorumRequired.toString(),
        startBlock: startBlock.toNumber(),
        endBlock: endBlock.toNumber()
      }
    });

    // Store event
    await storeBlockchainEvent('VOTING_ROUND_CREATED', event);

    logger.debug('Processed VotingRoundCreated event', { roundId: roundId.toString() });

  } catch (error) {
    logger.error('Failed to process VotingRoundCreated event:', error);
  }
};

const processVoteCastEvent = async (event: any) => {
  try {
    const { roundId, voter, choice, stakeAmount, reportHash } = event.args;

    // Find voting round
    const round = await db.votingRound.findUnique({
      where: { roundId: roundId.toString() }
    });

    if (!round) {
      logger.warn('Voting round not found for vote', { roundId: roundId.toString() });
      return;
    }

    // Create or update vote
    await db.vote.upsert({
      where: {
        roundId_voterAddress: {
          roundId: round.id,
          voterAddress: voter.toLowerCase()
        }
      },
      create: {
        voteId: '', // Will be set when we have the actual vote ID
        roundId: round.id,
        voterAddress: voter.toLowerCase(),
        choice: getVoteChoiceEnum(choice),
        stakeAmount: stakeAmount.toString(),
        reportHash: reportHash || null
      },
      update: {
        stakeAmount: stakeAmount.toString(),
        reportHash: reportHash || null
      }
    });

    // Update fact-checker activity
    await updateFactCheckerActivity(voter.toLowerCase());

    // Store event
    await storeBlockchainEvent('VOTE_CAST', event);

    logger.debug('Processed VoteCast event', { 
      roundId: roundId.toString(), 
      voter: voter.toLowerCase() 
    });

  } catch (error) {
    logger.error('Failed to process VoteCast event:', error);
  }
};

const processRoundFinalizedEvent = async (event: any) => {
  try {
    const { roundId, winningChoice, winningStake, reportHash } = event.args;

    // Update voting round
    const round = await db.votingRound.update({
      where: { roundId: roundId.toString() },
      data: {
        status: 'FINALIZED',
        winningChoice: getVoteChoiceEnum(winningChoice),
        winningStake: winningStake.toString(),
        reportHash: reportHash || null,
        finalizedAt: new Date()
      },
      include: { votes: true }
    });

    // Update vote winners/losers
    for (const vote of round.votes) {
      const isWinner = vote.choice === round.winningChoice;
      await db.vote.update({
        where: { id: vote.id },
        data: { isWinner }
      });

      // Update fact-checker reputation
      await updateFactCheckerReputation(vote.voterAddress, isWinner, vote.stakeAmount);
    }

    // Store event
    await storeBlockchainEvent('ROUND_FINALIZED', event);

    logger.debug('Processed RoundFinalized event', { 
      roundId: roundId.toString(),
      winningChoice: getVoteChoiceEnum(winningChoice)
    });

  } catch (error) {
    logger.error('Failed to process RoundFinalized event:', error);
  }
};

const processStakeLockedEvent = async (event: any) => {
  try {
    await storeBlockchainEvent('STAKE_LOCKED', event);
    logger.debug('Processed StakeLocked event');
  } catch (error) {
    logger.error('Failed to process StakeLocked event:', error);
  }
};

const processStakeSlashedEvent = async (event: any) => {
  try {
    const { roundId, staker, amount } = event.args;

    // Find the vote and update slash amount
    const round = await db.votingRound.findUnique({
      where: { roundId: roundId.toString() }
    });

    if (round) {
      await db.vote.updateMany({
        where: {
          roundId: round.id,
          voterAddress: staker.toLowerCase()
        },
        data: {
          slashAmount: amount.toString()
        }
      });
    }

    await storeBlockchainEvent('STAKE_SLASHED', event);
    logger.debug('Processed StakeSlashed event', { staker: staker.toLowerCase() });

  } catch (error) {
    logger.error('Failed to process StakeSlashed event:', error);
  }
};

const processRewardClaimedEvent = async (event: any) => {
  try {
    const { claimer, amount, rewardType } = event.args;

    // The actual reward claim record is created by the API endpoint
    // This just logs the event for completeness
    await storeBlockchainEvent('REWARD_CLAIMED', event);

    logger.debug('Processed RewardClaimed event', { 
      claimer: claimer.toLowerCase(),
      amount: amount.toString()
    });

  } catch (error) {
    logger.error('Failed to process RewardClaimed event:', error);
  }
};

const processReputationUpdatedEvent = async (event: any) => {
  try {
    const { factChecker, newScore } = event.args;

    await db.factChecker.upsert({
      where: { address: factChecker.toLowerCase() },
      create: {
        address: factChecker.toLowerCase(),
        reputationScore: parseFloat(ethers.formatEther(newScore)),
        lastActiveAt: new Date()
      },
      update: {
        reputationScore: parseFloat(ethers.formatEther(newScore)),
        lastActiveAt: new Date()
      }
    });

    await storeBlockchainEvent('REPUTATION_UPDATED', event);
    logger.debug('Processed ReputationUpdated event', { factChecker: factChecker.toLowerCase() });

  } catch (error) {
    logger.error('Failed to process ReputationUpdated event:', error);
  }
};

const processAppealCreatedEvent = async (event: any) => {
  try {
    const { appealId, originalRoundId, appellant } = event.args;

    await db.appeal.create({
      data: {
        appealId: appealId.toString(),
        originalRoundId: originalRoundId.toString(),
        appealerAddress: appellant.toLowerCase(),
        reason: '', // Would need to fetch from IPFS or transaction data
        stakeAmount: '0', // Would need to fetch from contract
        status: 'PENDING'
      }
    });

    await storeBlockchainEvent('APPEAL_CREATED', event);
    logger.debug('Processed AppealCreated event', { appealId: appealId.toString() });

  } catch (error) {
    logger.error('Failed to process AppealCreated event:', error);
  }
};

const processAppealResolvedEvent = async (event: any) => {
  try {
    const { appealId, approved, finalOutcome } = event.args;

    await db.appeal.update({
      where: { appealId: appealId.toString() },
      data: {
        status: 'RESOLVED',
        resolvedAt: new Date(),
        outcome: getVoteChoiceEnum(finalOutcome)
      }
    });

    await storeBlockchainEvent('APPEAL_RESOLVED', event);
    logger.debug('Processed AppealResolved event', { appealId: appealId.toString() });

  } catch (error) {
    logger.error('Failed to process AppealResolved event:', error);
  }
};

const processSBTMintedEvent = async (event: any) => {
  try {
    const { to, tokenId } = event.args;

    await db.factChecker.upsert({
      where: { address: to.toLowerCase() },
      create: {
        address: to.toLowerCase(),
        sbtTokenId: tokenId.toString(),
        isVerified: true,
        verifiedAt: new Date(),
        lastActiveAt: new Date()
      },
      update: {
        sbtTokenId: tokenId.toString(),
        isVerified: true,
        verifiedAt: new Date(),
        lastActiveAt: new Date()
      }
    });

    await storeBlockchainEvent('SBT_MINTED', event);
    logger.debug('Processed SBTMinted event', { 
      to: to.toLowerCase(), 
      tokenId: tokenId.toString() 
    });

  } catch (error) {
    logger.error('Failed to process SBTMinted event:', error);
  }
};

// Helper functions

const storeBlockchainEvent = async (eventType: string, event: any) => {
  try {
    await db.blockchainEvent.create({
      data: {
        eventType: eventType as any,
        contractAddress: event.address.toLowerCase(),
        blockNumber: event.blockNumber,
        transactionHash: event.transactionHash,
        logIndex: event.logIndex,
        eventData: JSON.stringify({
          args: event.args,
          topics: event.topics
        }),
        processed: true,
        processedAt: new Date()
      }
    });
  } catch (error) {
    // Ignore duplicate key errors (event already processed)
    const errorMessage = error instanceof Error ? error.message : String(error);
    if (!errorMessage.includes('UNIQUE constraint')) {
      logger.error('Failed to store blockchain event:', error);
    }
  }
};

const updateFactCheckerActivity = async (address: string) => {
  try {
    await db.factChecker.upsert({
      where: { address },
      create: {
        address,
        lastActiveAt: new Date()
      },
      update: {
        lastActiveAt: new Date()
      }
    });
  } catch (error) {
    logger.error('Failed to update fact-checker activity:', error);
  }
};

const updateFactCheckerReputation = async (address: string, wasCorrect: boolean, stakeAmount: string) => {
  try {
    const factChecker = await db.factChecker.findUnique({
      where: { address }
    });

    if (!factChecker) return;

    const newTotalVotes = factChecker.totalVotes + 1;
    const newCorrectVotes = factChecker.correctVotes + (wasCorrect ? 1 : 0);
    const newAccuracyScore = newCorrectVotes / newTotalVotes;
    
    // Simple reputation calculation (can be made more sophisticated)
    const newReputationScore = newAccuracyScore * 100;

    await db.factChecker.update({
      where: { address },
      data: {
        totalVotes: newTotalVotes,
        correctVotes: newCorrectVotes,
        accuracyScore: newAccuracyScore,
        reputationScore: newReputationScore,
        totalStaked: (BigInt(factChecker.totalStaked) + BigInt(stakeAmount)).toString(),
        lastActiveAt: new Date()
      }
    });

  } catch (error) {
    logger.error('Failed to update fact-checker reputation:', error);
  }
};

const getLastProcessedBlock = async (): Promise<number> => {
  try {
    const result = await db.systemMetrics.findUnique({
      where: { metric: 'last_processed_block' }
    });
    return result ? parseInt(result.value) : parseInt(process.env.START_BLOCK || '0');
  } catch (error) {
    logger.error('Failed to get last processed block:', error);
    return parseInt(process.env.START_BLOCK || '0');
  }
};

const updateLastProcessedBlock = async (blockNumber: number) => {
  try {
    await db.systemMetrics.upsert({
      where: { metric: 'last_processed_block' },
      create: {
        metric: 'last_processed_block',
        value: blockNumber.toString()
      },
      update: {
        value: blockNumber.toString()
      }
    });
  } catch (error) {
    logger.error('Failed to update last processed block:', error);
  }
};

const getContentTypeEnum = (value: number): string => {
  const types = ['TEXT', 'IMAGE', 'VIDEO', 'LINK'];
  return types[value] || 'TEXT';
};

const getVoteChoiceEnum = (value: number): string => {
  const choices = ['TRUE', 'FALSE', 'MISLEADING', 'SATIRE', 'OPINION'];
  return choices[value] || 'FALSE';
};

export default {
  startEventIndexer,
  indexEvents
};