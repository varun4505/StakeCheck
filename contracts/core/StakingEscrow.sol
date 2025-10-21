// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "../tokens/TrustToken.sol";

contract StakingEscrow {
    TrustToken public token;
    mapping(address => uint256) public locked;
    address public votingContract;

    event Staked(address indexed who, uint256 amount);
    event Unstaked(address indexed who, uint256 amount);
    event Slashed(address indexed who, uint256 amount, address to);

    constructor(address tokenAddress) {
        token = TrustToken(tokenAddress);
    }

    function setVotingContract(address _v) external {
        require(votingContract == address(0), "already set");
        votingContract = _v;
    }

    function stake(uint256 amount) external {
        require(token.transferFrom(msg.sender, address(this), amount), "transferFrom failed");
        locked[msg.sender] += amount;
        emit Staked(msg.sender, amount);
    }

    function unlock(address who, uint256 amount) external {
        require(msg.sender == votingContract, "only voting");
        require(locked[who] >= amount, "not enough");
        locked[who] -= amount;
        require(token.transfer(who, amount), "return failed");
        emit Unstaked(who, amount);
    }

    function slash(address who, uint256 amount, address to) external {
        require(msg.sender == votingContract, "only voting");
        require(locked[who] >= amount, "not enough");
        locked[who] -= amount;
        require(token.transfer(to, amount), "transfer slashed");
        emit Slashed(who, amount, to);
    }
}
