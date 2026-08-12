// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import {ERC20Votes} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Nonces} from "@openzeppelin/contracts/utils/Nonces.sol";

/// @title UniFlowToken (FLOW)
/// @notice The protocol's governance and liquidity-mining reward token.
/// Supports EIP-2612 permit (gasless approvals) and on-chain vote-weight
/// checkpointing for future governance use. A fixed supply is minted to the
/// deployer at genesis; the owner can additionally mint reward emissions up
/// to a hard cap, and can permanently give up minting rights at any time.
contract UniFlowToken is ERC20, ERC20Permit, ERC20Votes, Ownable {
    uint256 public constant MAX_SUPPLY = 1_000_000_000 ether; // 1B FLOW hard cap
    uint256 public constant GENESIS_SUPPLY = 100_000_000 ether; // 100M FLOW at launch

    bool public mintingRenounced;

    event MintingRenounced();

    constructor(
        address genesisRecipient
    ) ERC20("UniFlow", "FLOW") ERC20Permit("UniFlow") Ownable(msg.sender) {
        _mint(genesisRecipient, GENESIS_SUPPLY);
    }

    /// @notice Mints emissions (e.g. to fund StakingRewards pools). Capped by
    /// MAX_SUPPLY and permanently disabled once `renounceMinting` is called.
    function mint(address to, uint256 amount) external onlyOwner {
        require(!mintingRenounced, "FLOW: MINTING_RENOUNCED");
        require(totalSupply() + amount <= MAX_SUPPLY, "FLOW: CAP_EXCEEDED");
        _mint(to, amount);
    }

    function renounceMinting() external onlyOwner {
        mintingRenounced = true;
        emit MintingRenounced();
    }

    // --- required overrides for the ERC20Votes + ERC20Permit combination ---

    function _update(address from, address to, uint256 value) internal override(ERC20, ERC20Votes) {
        super._update(from, to, value);
    }

    function nonces(address owner) public view override(ERC20Permit, Nonces) returns (uint256) {
        return super.nonces(owner);
    }
}
