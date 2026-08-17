// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title PoidhClaimMarket
/// @notice Native-token escrow market for one canonical POIDH claim NFT collection.
/// @dev Official poidh-v3 has no secondary market. Claim NFTs are normal transferable
///      ERC-721s (`PoidhClaimNFT`). This contract lists by taking the NFT into escrow,
///      sells for exact native payment, and returns the NFT on cancel.
///      Default fee is 0. poidh's 2.5% is a bounty-accept fee, not a secondary-sale fee.
contract PoidhClaimMarket {
    struct Listing {
        address seller;
        uint96 price;
    }

    IERC721 public immutable nft;
    address public owner;
    uint16 public feeBps;
    address public feeRecipient;

    mapping(uint256 tokenId => Listing) public listings;
    uint256[] private _listedIds;
    mapping(uint256 tokenId => uint256) private _listedPos;
    uint256 private _locked;

    event Listed(uint256 indexed tokenId, address indexed seller, uint256 price);
    event Sold(uint256 indexed tokenId, address indexed seller, address indexed buyer, uint256 price);
    event Cancelled(uint256 indexed tokenId, address indexed seller);
    event FeeUpdated(uint16 feeBps, address feeRecipient);
    event OwnerUpdated(address indexed owner);

    error InvalidAddress();
    error NotOwnerOrApproved();
    error AlreadyListed();
    error NotListed();
    error WrongPrice();
    error NotSeller();
    error ZeroPrice();
    error FeeTooHigh();
    error TransferFailed();
    error NotOwner();
    error Reentrant();

    modifier nonReentrant() {
        if (_locked == 1) revert Reentrant();
        _locked = 1;
        _;
        _locked = 0;
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    /// @param nft_ Canonical POIDH claim NFT for this chain.
    /// @param owner_ Admin who can change the optional fee.
    /// @param feeBps_ Secondary-sale fee in basis points. 0 by default; max 10%.
    /// @param feeRecipient_ Receives the fee when feeBps > 0.
    constructor(address nft_, address owner_, uint16 feeBps_, address feeRecipient_) {
        if (nft_ == address(0) || owner_ == address(0)) revert InvalidAddress();
        nft = IERC721(nft_);
        owner = owner_;
        _setFee(feeBps_, feeRecipient_ == address(0) ? owner_ : feeRecipient_);
    }

    function list(uint256 tokenId, uint256 price) external nonReentrant {
        if (price == 0 || price > type(uint96).max) revert ZeroPrice();
        if (listings[tokenId].seller != address(0)) revert AlreadyListed();

        address tokenOwner = nft.ownerOf(tokenId);
        bool callerAllowed = msg.sender == tokenOwner || nft.getApproved(tokenId) == msg.sender
            || nft.isApprovedForAll(tokenOwner, msg.sender);
        bool marketApproved =
            nft.getApproved(tokenId) == address(this) || nft.isApprovedForAll(tokenOwner, address(this));
        if (!callerAllowed || !marketApproved) revert NotOwnerOrApproved();

        nft.transferFrom(tokenOwner, address(this), tokenId);
        listings[tokenId] = Listing({seller: tokenOwner, price: uint96(price)});
        _listedPos[tokenId] = _listedIds.length + 1;
        _listedIds.push(tokenId);
        emit Listed(tokenId, tokenOwner, price);
    }

    function buy(uint256 tokenId) external payable nonReentrant {
        Listing memory listing = listings[tokenId];
        if (listing.seller == address(0)) revert NotListed();
        if (msg.value != listing.price) revert WrongPrice();

        _removeListing(tokenId);
        nft.transferFrom(address(this), msg.sender, tokenId);

        uint256 fee = (uint256(listing.price) * feeBps) / 10_000;
        if (fee > 0) {
            (bool okFee,) = feeRecipient.call{value: fee}("");
            if (!okFee) revert TransferFailed();
        }
        (bool ok,) = listing.seller.call{value: listing.price - fee}("");
        if (!ok) revert TransferFailed();

        emit Sold(tokenId, listing.seller, msg.sender, listing.price);
    }

    function cancel(uint256 tokenId) external nonReentrant {
        Listing memory listing = listings[tokenId];
        if (listing.seller == address(0)) revert NotListed();
        if (msg.sender != listing.seller) revert NotSeller();

        _removeListing(tokenId);
        nft.transferFrom(address(this), listing.seller, tokenId);
        emit Cancelled(tokenId, listing.seller);
    }

    function getListing(uint256 tokenId) external view returns (address seller, uint256 price) {
        Listing memory listing = listings[tokenId];
        return (listing.seller, listing.price);
    }

    function listedCount() external view returns (uint256) {
        return _listedIds.length;
    }

    function listedTokenIds() external view returns (uint256[] memory) {
        return _listedIds;
    }

    function setFee(uint16 feeBps_, address feeRecipient_) external onlyOwner {
        _setFee(feeBps_, feeRecipient_);
    }

    function setOwner(address owner_) external onlyOwner {
        if (owner_ == address(0)) revert InvalidAddress();
        owner = owner_;
        emit OwnerUpdated(owner_);
    }

    function _setFee(uint16 feeBps_, address feeRecipient_) internal {
        if (feeBps_ > 1000) revert FeeTooHigh();
        if (feeBps_ > 0 && feeRecipient_ == address(0)) revert InvalidAddress();
        feeBps = feeBps_;
        feeRecipient = feeRecipient_;
        emit FeeUpdated(feeBps_, feeRecipient_);
    }

    function _removeListing(uint256 tokenId) internal {
        delete listings[tokenId];
        uint256 pos = _listedPos[tokenId];
        if (pos == 0) return;
        uint256 index = pos - 1;
        uint256 lastId = _listedIds[_listedIds.length - 1];
        _listedIds[index] = lastId;
        _listedPos[lastId] = pos;
        _listedIds.pop();
        delete _listedPos[tokenId];
    }
}

interface IERC721 {
    function ownerOf(uint256 tokenId) external view returns (address);
    function getApproved(uint256 tokenId) external view returns (address);
    function isApprovedForAll(address owner, address operator) external view returns (bool);
    function transferFrom(address from, address to, uint256 tokenId) external;
}
