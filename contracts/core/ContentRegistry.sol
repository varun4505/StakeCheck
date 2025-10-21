// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ContentRegistry {
    uint256 public nextContentId;
    address public owner;

    struct Content {
        uint256 id;
        address submitter;
        string cid;
        uint256 createdAt;
    }

    mapping(uint256 => Content) public contents;

    event ContentSubmitted(uint256 contentId, address submitter, string cid);

    constructor() {
        owner = msg.sender;
    }

    function submitContent(string memory cid) external payable returns (uint256) {
        nextContentId++;
        contents[nextContentId] = Content(nextContentId, msg.sender, cid, block.timestamp);
        emit ContentSubmitted(nextContentId, msg.sender, cid);
        return nextContentId;
    }
}
