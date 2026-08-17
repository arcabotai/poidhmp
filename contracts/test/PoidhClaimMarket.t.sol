// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {PoidhClaimMarket} from "../src/PoidhClaimMarket.sol";
import {MockClaimNft} from "./MockClaimNft.sol";

contract PoidhClaimMarketTest is Test {
    MockClaimNft internal nft;
    PoidhClaimMarket internal market;

    address internal admin = address(0xA11CE);
    address internal seller = address(0x5E11E5);
    address internal buyer = address(0xB0B);
    address internal stranger = address(0x570);
    uint256 internal tokenId = 987;
    uint256 internal price = 1 ether;

    function setUp() public {
        nft = new MockClaimNft();
        market = new PoidhClaimMarket(address(nft), admin, 0, admin);
        nft.mint(seller, tokenId);
        vm.deal(buyer, 10 ether);
        vm.deal(seller, 1 ether);
    }

    function _approveAndList() internal {
        vm.prank(seller);
        nft.approve(address(market), tokenId);
        vm.prank(seller);
        market.list(tokenId, price);
    }

    function test_listThenBuy() public {
        _approveAndList();

        (address listedSeller, uint256 listedPrice) = market.getListing(tokenId);
        assertEq(listedSeller, seller);
        assertEq(listedPrice, price);
        assertEq(nft.ownerOf(tokenId), address(market));
        assertEq(market.listedCount(), 1);
        assertEq(market.listedTokenIds()[0], tokenId);

        uint256 sellerBefore = seller.balance;
        vm.prank(buyer);
        market.buy{value: price}(tokenId);

        assertEq(nft.ownerOf(tokenId), buyer);
        assertEq(seller.balance, sellerBefore + price);
        (address afterSeller, uint256 afterPrice) = market.getListing(tokenId);
        assertEq(afterSeller, address(0));
        assertEq(afterPrice, 0);
        assertEq(market.listedCount(), 0);
    }

    function test_listThenCancel() public {
        _approveAndList();

        vm.prank(seller);
        market.cancel(tokenId);

        assertEq(nft.ownerOf(tokenId), seller);
        (address listedSeller,) = market.getListing(tokenId);
        assertEq(listedSeller, address(0));
        assertEq(market.listedCount(), 0);
    }

    function test_listApprovedOperator() public {
        address operator = address(0x0B07);
        vm.startPrank(seller);
        nft.setApprovalForAll(address(market), true);
        nft.setApprovalForAll(operator, true);
        vm.stopPrank();
        vm.prank(operator);
        market.list(tokenId, price);

        (address listedSeller,) = market.getListing(tokenId);
        assertEq(listedSeller, seller);
        assertEq(nft.ownerOf(tokenId), address(market));
    }

    function test_revertNotOwner() public {
        vm.prank(stranger);
        vm.expectRevert(PoidhClaimMarket.NotOwnerOrApproved.selector);
        market.list(tokenId, price);
    }

    function test_revertWrongPrice() public {
        _approveAndList();
        vm.prank(buyer);
        vm.expectRevert(PoidhClaimMarket.WrongPrice.selector);
        market.buy{value: price - 1}(tokenId);
    }

    function test_revertAlreadySold() public {
        _approveAndList();
        vm.prank(buyer);
        market.buy{value: price}(tokenId);

        vm.deal(stranger, price);
        vm.prank(stranger);
        vm.expectRevert(PoidhClaimMarket.NotListed.selector);
        market.buy{value: price}(tokenId);
    }

    function test_revertAlreadyListed() public {
        _approveAndList();
        vm.prank(seller);
        vm.expectRevert(PoidhClaimMarket.AlreadyListed.selector);
        market.list(tokenId, price);
    }

    function test_revertCancelNotSeller() public {
        _approveAndList();
        vm.prank(stranger);
        vm.expectRevert(PoidhClaimMarket.NotSeller.selector);
        market.cancel(tokenId);
    }

    function test_revertZeroPrice() public {
        vm.prank(seller);
        nft.approve(address(market), tokenId);
        vm.prank(seller);
        vm.expectRevert(PoidhClaimMarket.ZeroPrice.selector);
        market.list(tokenId, 0);
    }

    function test_optionalFee() public {
        vm.prank(admin);
        market.setFee(250, admin);
        _approveAndList();

        uint256 sellerBefore = seller.balance;
        uint256 adminBefore = admin.balance;
        vm.prank(buyer);
        market.buy{value: price}(tokenId);

        assertEq(admin.balance, adminBefore + 0.025 ether);
        assertEq(seller.balance, sellerBefore + 0.975 ether);
    }
}
