// SPDX-License-Identifier: MIT
pragma solidity ^0.8.13;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Capped} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Capped.sol";
import {Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract KenFaucet is ERC20Capped, Ownable2Step {
    uint256 public constant REQUEST_AMOUNT = 1_000 ether;
    uint256 public constant REQUEST_COOLDOWN = 24 hours;

    mapping(address => uint256) public lastRequestTime;

    error KenFaucet__Wait24Hours(uint256 nextAllowedTime);
    error KenFaucet__ZeroAddress();

    event TokenRequested(address indexed requester, uint256 amount, uint256 nextAllowedTime);
    event OwnerMint(address indexed to, uint256 amount);

    constructor(
        string memory name_,
        string memory symbol_,
        address initialOwner_
    )
        ERC20(name_, symbol_)
        ERC20Capped(1_000_000 ether)
        Ownable(initialOwner_)
    {
        if (initialOwner_ == address(0)) revert KenFaucet__ZeroAddress();
    }


    modifier onlyAfterCooldown(address user) {
    uint256 last = lastRequestTime[user];

    if (last != 0 && block.timestamp < last + REQUEST_COOLDOWN) {
        revert KenFaucet__Wait24Hours(last + REQUEST_COOLDOWN);
    }
    _;
}

    function mint(address to, uint256 amount) external onlyOwner {
        if (to == address(0)) revert KenFaucet__ZeroAddress();
        _mint(to, amount);
        emit OwnerMint(to, amount);
    }

    function requestTokens() external onlyAfterCooldown(msg.sender) {
        lastRequestTime[msg.sender] = block.timestamp;
        _mint(msg.sender, REQUEST_AMOUNT);

        emit TokenRequested(
            msg.sender,
            REQUEST_AMOUNT,
            block.timestamp + REQUEST_COOLDOWN
        );
    }


    function timeLeft(address user) external view returns (uint256) {
    uint256 last = lastRequestTime[user];

    if (last == 0) {
        return 0;
    }

    uint256 allowedTime = last + REQUEST_COOLDOWN;

    if (block.timestamp >= allowedTime) {
        return 0;
    }

    return allowedTime - block.timestamp;
}

    function nextRequestTime(address user) external view returns (uint256) {
        return lastRequestTime[user] + REQUEST_COOLDOWN;
    }

    function faucetCanRequest(address user) external view returns (bool) {
        return block.timestamp >= lastRequestTime[user] + REQUEST_COOLDOWN;
    }

    
}