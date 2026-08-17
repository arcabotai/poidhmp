// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {PoidhClaimMarket} from "../src/PoidhClaimMarket.sol";

/// @notice Deploy one market per chain, pointed at that chain's canonical POIDH claim NFT.
/// @dev Do not run this against Ethereum / Arbitrum / Base / Degen mainnet from the PR.
///
///   cd contracts
///   POIDH_NFT=0x... MARKET_OWNER=0x... forge script script/Deploy.s.sol:DeployPoidhClaimMarket \
///     --rpc-url $RPC_URL --broadcast
///
/// Then set NEXT_PUBLIC_MARKET_{ETHEREUM,ARBITRUM,BASE,DEGEN} to the printed address.
contract DeployPoidhClaimMarket is Script {
    function run() external {
        address nft = vm.envAddress("POIDH_NFT");
        address owner_ = vm.envAddress("MARKET_OWNER");
        uint16 feeBps = uint16(vm.envOr("MARKET_FEE_BPS", uint256(0)));
        address feeRecipient = vm.envOr("MARKET_FEE_RECIPIENT", owner_);

        vm.startBroadcast();
        PoidhClaimMarket market = new PoidhClaimMarket(nft, owner_, feeBps, feeRecipient);
        vm.stopBroadcast();

        console2.log("PoidhClaimMarket", address(market));
        console2.log("nft", nft);
        console2.log("owner", owner_);
        console2.log("feeBps", feeBps);
    }
}
