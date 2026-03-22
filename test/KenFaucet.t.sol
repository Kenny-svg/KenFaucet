// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {KenFaucet} from "../src/KenFaucet.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract KenFaucetTest is Test {
    KenFaucet internal faucet;

    address internal owner = address(1);
    address internal alice = address(2);
    address internal bob = address(3);

    uint256 internal constant REQUEST_AMOUNT = 1_000 ether;
    uint256 internal constant MAX_SUPPLY = 1_000_000 ether;
    uint256 internal constant REQUEST_COOLDOWN = 24 hours;

    function setUp() public {
        vm.prank(owner);
        faucet = new KenFaucet("KenToken", "KEN", owner);
    }

    function testOwnerIsSetCorrectly() public view {
        assertEq(faucet.owner(), owner);
    }

    function testOwnerCanMint() public {
        vm.prank(owner);
        faucet.mint(alice, 500 ether);

        assertEq(faucet.balanceOf(alice), 500 ether);
        assertEq(faucet.totalSupply(), 500 ether);
    }

    function testNonOwnerCannotMint() public {
        vm.prank(alice);
        vm.expectRevert();
        faucet.mint(alice, 500 ether);
    }

    function testRequestTokensWorksFirstTime() public {
        vm.prank(alice);
        faucet.requestTokens();

        assertEq(faucet.balanceOf(alice), REQUEST_AMOUNT);
        assertEq(faucet.totalSupply(), REQUEST_AMOUNT);
        assertEq(faucet.lastRequestTime(alice), block.timestamp);
    }

function testRequestTokensRevertsBefore24Hours() public {
    vm.prank(alice);
    faucet.requestTokens();

    uint256 expectedNextAllowedTime = block.timestamp + REQUEST_COOLDOWN;

    vm.prank(alice);
    vm.expectRevert(
        abi.encodeWithSelector(
            KenFaucet.KenFaucet__Wait24Hours.selector,
            expectedNextAllowedTime
        )
    );
    faucet.requestTokens();
}

function testConstructorRevertsWithZeroOwner() public {
    vm.expectRevert();
    new KenFaucet("KenToken", "KEN", address(0));
}

    function testRequestTokensWorksAgainAfter24Hours() public {
        vm.prank(alice);
        faucet.requestTokens();

        vm.warp(block.timestamp + REQUEST_COOLDOWN);

        vm.prank(alice);
        faucet.requestTokens();

        assertEq(faucet.balanceOf(alice), 2 * REQUEST_AMOUNT);
        assertEq(faucet.totalSupply(), 2 * REQUEST_AMOUNT);
    }

    function testTimeLeftReturnsZeroWhenEligible() public view {
        uint256 remaining = faucet.timeLeft(alice);
        assertEq(remaining, 0);
    }

    function testTimeLeftReturnsRemainingTime() public {
        vm.prank(alice);
        faucet.requestTokens();

        vm.warp(block.timestamp + 10 hours);

        uint256 remaining = faucet.timeLeft(alice);
        assertEq(remaining, 14 hours);
    }

    function testCannotMintAboveCap() public {
        vm.startPrank(owner);

        faucet.mint(owner, MAX_SUPPLY);

        vm.expectRevert();
        faucet.mint(owner, 1 ether);

        vm.stopPrank();
    }

    function testFaucetCannotExceedCap() public {
        vm.prank(owner);
        faucet.mint(owner, MAX_SUPPLY - REQUEST_AMOUNT);

        vm.prank(alice);
        faucet.requestTokens();

        assertEq(faucet.totalSupply(), MAX_SUPPLY);

        vm.warp(block.timestamp + REQUEST_COOLDOWN);

        vm.prank(alice);
        vm.expectRevert();
        faucet.requestTokens();
    }

    function testOwnershipTransferRequiresAcceptance() public {
        vm.prank(owner);
        faucet.transferOwnership(bob);

        assertEq(faucet.owner(), owner);
        assertEq(faucet.pendingOwner(), bob);

        vm.prank(bob);
        faucet.acceptOwnership();

        assertEq(faucet.owner(), bob);
    }


}