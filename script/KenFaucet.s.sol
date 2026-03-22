// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.13;

import {Script} from "forge-std/Script.sol";
import {KenFaucet } from "../src/KenFaucet.sol";

contract KenFaucetScript is Script {
    KenFaucet public kenFaucet;

    function setUp() public {}

    function run() public {
        vm.startBroadcast();

        
        kenFaucet = new KenFaucet(
            "Ken Token",
            "KEN",
            msg.sender
        );


        vm.stopBroadcast();
    }
}
