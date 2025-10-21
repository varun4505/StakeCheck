export const TRUST_TOKEN_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
  "function totalSupply() view returns (uint256)",
  "function balanceOf(address account) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function transferFrom(address from, address to, uint256 amount) returns (bool)",
  "function mint(address to, uint256 amount)",
  "event Transfer(address indexed from, address indexed to, uint256 value)",
  "event Approval(address indexed owner, address indexed spender, uint256 value)"
];

export const TRUST_CHECK_ABI = [
  "function registerFactChecker()",
  "function submitContent(string memory _ipfsHash) returns (uint256)",
  "function castVote(uint256 _contentId, bool _verdict, uint256 _stakeAmount)",
  "function resolveContent(uint256 _contentId)",
  "function getContent(uint256 _contentId) view returns (uint256 id, string memory ipfsHash, address submitter, uint256 timestamp, uint8 status, uint256 totalStaked, uint256 trueVotes, uint256 falseVotes, uint256 votingDeadline, bool resolved, bool verdict)",
  "function getFactChecker(address _factChecker) view returns (bool isRegistered, uint256 reputation, uint256 totalStaked, uint256 correctVotes, uint256 totalVotes, uint256 joinedAt)",
  "function getPendingContent() view returns (uint256[])",
  "function getUserSubmissions(address _user) view returns (uint256[])",
  "function getVote(uint256 _contentId, address _voter) view returns (address voter, bool verdict, uint256 stakedAmount, uint256 timestamp, bool claimed)",
  "function trustToken() view returns (address)",
  "function nextContentId() view returns (uint256)",
  "function MIN_STAKE() view returns (uint256)",
  "function REGISTRATION_FEE() view returns (uint256)",
  "function VOTING_DURATION() view returns (uint256)",
  "event ContentSubmitted(uint256 indexed contentId, address indexed submitter, string ipfsHash)",
  "event VoteCast(uint256 indexed contentId, address indexed voter, bool verdict, uint256 stakedAmount)",
  "event ContentResolved(uint256 indexed contentId, bool verdict)",
  "event RewardsDistributed(uint256 indexed contentId, uint256 totalRewards)",
  "event FactCheckerRegistered(address indexed factChecker)"
];