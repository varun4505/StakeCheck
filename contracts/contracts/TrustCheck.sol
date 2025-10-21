// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./TrustToken.sol";

/**
 * @title TrustCheck
 * @dev Main contract for decentralized fact-checking with staking mechanism
 */
contract TrustCheck is Ownable, ReentrancyGuard {
    TrustToken public trustToken;
    
    // Structs
    struct Content {
        uint256 id;
        string ipfsHash;
        address submitter;
        uint256 timestamp;
        ContentStatus status;
        uint256 totalStaked;
        uint256 trueVotes;
        uint256 falseVotes;
        uint256 votingDeadline;
        bool resolved;
        bool verdict; // true = verified, false = misinformation
    }
    
    struct Vote {
        address voter;
        bool verdict;
        uint256 stakedAmount;
        uint256 timestamp;
        bool claimed;
    }
    
    struct FactChecker {
        bool isRegistered;
        uint256 reputation;
        uint256 totalStaked;
        uint256 correctVotes;
        uint256 totalVotes;
        uint256 joinedAt;
    }
    
    // Enums
    enum ContentStatus {
        Pending,
        UnderReview,
        Resolved
    }
    
    // State variables
    uint256 public nextContentId = 1;
    uint256 public constant VOTING_DURATION = 7 days;
    uint256 public constant MIN_STAKE = 100 * 10**18; // 100 TRUST tokens
    uint256 public constant REGISTRATION_FEE = 1000 * 10**18; // 1000 TRUST tokens
    
    // Mappings
    mapping(uint256 => Content) public contents;
    mapping(uint256 => mapping(address => Vote)) public votes;
    mapping(uint256 => address[]) public contentVoters;
    mapping(address => FactChecker) public factCheckers;
    mapping(address => uint256[]) public userSubmissions;
    
    // Events
    event ContentSubmitted(uint256 indexed contentId, address indexed submitter, string ipfsHash);
    event VoteCast(uint256 indexed contentId, address indexed voter, bool verdict, uint256 stakedAmount);
    event ContentResolved(uint256 indexed contentId, bool verdict);
    event RewardsDistributed(uint256 indexed contentId, uint256 totalRewards);
    event FactCheckerRegistered(address indexed factChecker);
    
    constructor(address _trustToken) Ownable(msg.sender) {
        trustToken = TrustToken(_trustToken);
    }
    
    /**
     * @dev Register as a fact-checker
     */
    function registerFactChecker() external {
        require(!factCheckers[msg.sender].isRegistered, "Already registered");
        require(trustToken.balanceOf(msg.sender) >= REGISTRATION_FEE, "Insufficient balance");
        
        trustToken.transferFrom(msg.sender, address(this), REGISTRATION_FEE);
        
        factCheckers[msg.sender] = FactChecker({
            isRegistered: true,
            reputation: 100, // Starting reputation
            totalStaked: 0,
            correctVotes: 0,
            totalVotes: 0,
            joinedAt: block.timestamp
        });
        
        emit FactCheckerRegistered(msg.sender);
    }
    
    /**
     * @dev Submit content for fact-checking
     */
    function submitContent(string memory _ipfsHash) external returns (uint256) {
        require(bytes(_ipfsHash).length > 0, "IPFS hash required");
        
        uint256 contentId = nextContentId++;
        
        contents[contentId] = Content({
            id: contentId,
            ipfsHash: _ipfsHash,
            submitter: msg.sender,
            timestamp: block.timestamp,
            status: ContentStatus.Pending,
            totalStaked: 0,
            trueVotes: 0,
            falseVotes: 0,
            votingDeadline: block.timestamp + VOTING_DURATION,
            resolved: false,
            verdict: false
        });
        
        userSubmissions[msg.sender].push(contentId);
        
        emit ContentSubmitted(contentId, msg.sender, _ipfsHash);
        return contentId;
    }
    
    /**
     * @dev Cast a vote on content
     */
    function castVote(uint256 _contentId, bool _verdict, uint256 _stakeAmount) external nonReentrant {
        require(factCheckers[msg.sender].isRegistered, "Not a registered fact-checker");
        require(contents[_contentId].id != 0, "Content does not exist");
        require(block.timestamp < contents[_contentId].votingDeadline, "Voting period ended");
        require(!contents[_contentId].resolved, "Content already resolved");
        require(_stakeAmount >= MIN_STAKE, "Stake amount too low");
        require(votes[_contentId][msg.sender].voter == address(0), "Already voted");
        
        // Transfer staked tokens
        trustToken.transferFrom(msg.sender, address(this), _stakeAmount);
        
        // Record vote
        votes[_contentId][msg.sender] = Vote({
            voter: msg.sender,
            verdict: _verdict,
            stakedAmount: _stakeAmount,
            timestamp: block.timestamp,
            claimed: false
        });
        
        contentVoters[_contentId].push(msg.sender);
        
        // Update content stats
        contents[_contentId].totalStaked += _stakeAmount;
        if (_verdict) {
            contents[_contentId].trueVotes += _stakeAmount;
        } else {
            contents[_contentId].falseVotes += _stakeAmount;
        }
        
        // Update fact-checker stats
        factCheckers[msg.sender].totalStaked += _stakeAmount;
        factCheckers[msg.sender].totalVotes++;
        
        // Change status to under review
        if (contents[_contentId].status == ContentStatus.Pending) {
            contents[_contentId].status = ContentStatus.UnderReview;
        }
        
        emit VoteCast(_contentId, msg.sender, _verdict, _stakeAmount);
    }
    
    /**
     * @dev Resolve content after voting period
     */
    function resolveContent(uint256 _contentId) external {
        require(contents[_contentId].id != 0, "Content does not exist");
        require(block.timestamp >= contents[_contentId].votingDeadline, "Voting period not ended");
        require(!contents[_contentId].resolved, "Content already resolved");
        
        Content storage content = contents[_contentId];
        
        // Determine verdict based on staked votes
        bool verdict = content.trueVotes > content.falseVotes;
        content.verdict = verdict;
        content.resolved = true;
        content.status = ContentStatus.Resolved;
        
        emit ContentResolved(_contentId, verdict);
        
        // Distribute rewards
        _distributeRewards(_contentId);
    }
    
    /**
     * @dev Internal function to distribute rewards
     */
    function _distributeRewards(uint256 _contentId) internal {
        Content storage content = contents[_contentId];
        address[] memory voters = contentVoters[_contentId];
        
        uint256 winningStake = content.verdict ? content.trueVotes : content.falseVotes;
        uint256 losingStake = content.verdict ? content.falseVotes : content.trueVotes;
        
        if (winningStake == 0) return; // No winners
        
        uint256 totalRewards = losingStake; // Losers' stakes become rewards
        
        for (uint256 i = 0; i < voters.length; i++) {
            address voter = voters[i];
            Vote storage vote = votes[_contentId][voter];
            
            if (vote.verdict == content.verdict) {
                // Winner: get stake back + proportional reward
                uint256 reward = (vote.stakedAmount * totalRewards) / winningStake;
                uint256 totalPayout = vote.stakedAmount + reward;
                
                trustToken.transfer(voter, totalPayout);
                
                // Update reputation
                factCheckers[voter].correctVotes++;
                factCheckers[voter].reputation += 10;
            }
            // Losers lose their stake (already transferred to contract)
            
            vote.claimed = true;
        }
        
        emit RewardsDistributed(_contentId, totalRewards);
    }
    
    /**
     * @dev Get content details
     */
    function getContent(uint256 _contentId) external view returns (
        uint256 id,
        string memory ipfsHash,
        address submitter,
        uint256 timestamp,
        ContentStatus status,
        uint256 totalStaked,
        uint256 trueVotes,
        uint256 falseVotes,
        uint256 votingDeadline,
        bool resolved,
        bool verdict
    ) {
        Content memory content = contents[_contentId];
        return (
            content.id,
            content.ipfsHash,
            content.submitter,
            content.timestamp,
            content.status,
            content.totalStaked,
            content.trueVotes,
            content.falseVotes,
            content.votingDeadline,
            content.resolved,
            content.verdict
        );
    }
    
    /**
     * @dev Get fact-checker details
     */
    function getFactChecker(address _factChecker) external view returns (
        bool isRegistered,
        uint256 reputation,
        uint256 totalStaked,
        uint256 correctVotes,
        uint256 totalVotes,
        uint256 joinedAt
    ) {
        FactChecker memory fc = factCheckers[_factChecker];
        return (
            fc.isRegistered,
            fc.reputation,
            fc.totalStaked,
            fc.correctVotes,
            fc.totalVotes,
            fc.joinedAt
        );
    }
    
    /**
     * @dev Get pending content IDs for fact-checking queue
     */
    function getPendingContent() external view returns (uint256[] memory) {
        uint256[] memory pending = new uint256[](nextContentId - 1);
        uint256 count = 0;
        
        for (uint256 i = 1; i < nextContentId; i++) {
            if (!contents[i].resolved && block.timestamp < contents[i].votingDeadline) {
                pending[count] = i;
                count++;
            }
        }
        
        // Resize array
        uint256[] memory result = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = pending[i];
        }
        
        return result;
    }
    
    /**
     * @dev Get user's submissions
     */
    function getUserSubmissions(address _user) external view returns (uint256[] memory) {
        return userSubmissions[_user];
    }
    
    /**
     * @dev Get vote details
     */
    function getVote(uint256 _contentId, address _voter) external view returns (
        address voter,
        bool verdict,
        uint256 stakedAmount,
        uint256 timestamp,
        bool claimed
    ) {
        Vote memory vote = votes[_contentId][_voter];
        return (
            vote.voter,
            vote.verdict,
            vote.stakedAmount,
            vote.timestamp,
            vote.claimed
        );
    }
}