// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// Minimal soulbound ERC721-like token
contract FactCheckerSBT {
    string public name = "FactCheckerSBT";
    string public symbol = "FC-SBT";
    uint256 public nextTokenId;
    address public authority;

    mapping(uint256 => address) public ownerOf;
    mapping(address => uint256) public tokenOf;

    event Mint(address indexed to, uint256 indexed tokenId);

    constructor(address _authority) {
        authority = _authority;
    }

    function mint(address to) external returns (uint256) {
        require(msg.sender == authority, "only authority");
        require(tokenOf[to] == 0, "already minted");
        nextTokenId++;
        uint256 tid = nextTokenId;
        ownerOf[tid] = to;
        tokenOf[to] = tid;
        emit Mint(to, tid);
        return tid;
    }
}
