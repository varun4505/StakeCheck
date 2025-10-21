// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./ContentRegistry.sol";
import "./StakingEscrow.sol";

contract VotingConsensus {
    enum Choice { None, TrueChoice, FalseChoice, Misleading, Satire, Opinion }

    struct Vote {
        address voter;
        Choice choice;
        uint256 stake;
    }

    struct Round {
        uint256 contentId;
        uint256 start;
        uint256 end;
        bool finalized;
        mapping(Choice => uint256) weight;
        Vote[] votes;
    }

    mapping(uint256 => Round) public rounds;
    uint256 public nextRoundId;

    ContentRegistry public registry;
    StakingEscrow public escrow;
    address public admin;

    event RoundCreated(uint256 roundId, uint256 contentId, uint256 start, uint256 end);
    event Voted(uint256 roundId, address voter, Choice choice, uint256 stake);
    event Finalized(uint256 roundId, Choice winner);

    constructor(address _registry, address _escrow) {
        registry = ContentRegistry(_registry);
        escrow = StakingEscrow(_escrow);
        admin = msg.sender;
    }

    function createRound(uint256 contentId, uint256 durationSeconds) external returns (uint256) {
        nextRoundId++;
        Round storage r = rounds[nextRoundId];
        r.contentId = contentId;
        r.start = block.timestamp;
        r.end = block.timestamp + durationSeconds;
        emit RoundCreated(nextRoundId, contentId, r.start, r.end);
        return nextRoundId;
    }

    function vote(uint256 roundId, uint8 choice, uint256 stakeAmount) external {
        require(roundId > 0 && roundId <= nextRoundId, "invalid round");
        Round storage r = rounds[roundId];
        require(block.timestamp >= r.start && block.timestamp <= r.end, "not active");
        require(choice >= 1 && choice <= 5, "invalid choice");
        require(escrow.locked(msg.sender) >= stakeAmount, "not staked");

        Choice c = Choice(choice);
        r.votes.push(Vote(msg.sender, c, stakeAmount));
        r.weight[c] += stakeAmount;
        emit Voted(roundId, msg.sender, c, stakeAmount);
    }

    function finalize(uint256 roundId, address rewardReceiver) external {
        require(msg.sender == admin, "only admin");
        Round storage r = rounds[roundId];
        require(block.timestamp > r.end, "not ended");
        require(!r.finalized, "already");

        Choice winner = Choice.None;
        uint256 best = 0;
        for (uint8 i = 1; i <= 5; i++) {
            if (r.weight[Choice(i)] > best) {
                best = r.weight[Choice(i)];
                winner = Choice(i);
            }
        }

        for (uint i = 0; i < r.votes.length; i++) {
            Vote memory v = r.votes[i];
            if (v.choice != winner) {
                uint256 slashAmt = v.stake / 10;
                escrow.slash(v.voter, slashAmt, rewardReceiver);
                escrow.unlock(v.voter, v.stake - slashAmt);
            } else {
                escrow.unlock(v.voter, v.stake);
            }
        }

        r.finalized = true;
        emit Finalized(roundId, winner);
    }
}
