// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {UniFlowPair} from "./UniFlowPair.sol";
import {IUniFlowFactory} from "../interfaces/IUniFlowFactory.sol";

/// @title UniFlowFactory
/// @notice Deploys and tracks one UniFlowPair per unique token pair, using
/// CREATE2 so any pair's address can be computed off-chain from the two
/// token addresses without an on-chain call.
contract UniFlowFactory is IUniFlowFactory {
    address public feeTo;
    address public feeToSetter;

    mapping(address => mapping(address => address)) public getPair;
    address[] public allPairs;

    constructor(address _feeToSetter) {
        feeToSetter = _feeToSetter;
    }

    function allPairsLength() external view returns (uint256) {
        return allPairs.length;
    }

    function createPair(address tokenA, address tokenB) external returns (address pair) {
        require(tokenA != tokenB, "UniFlow: IDENTICAL_ADDRESSES");
        (address token0, address token1) = tokenA < tokenB ? (tokenA, tokenB) : (tokenB, tokenA);
        require(token0 != address(0), "UniFlow: ZERO_ADDRESS");
        require(getPair[token0][token1] == address(0), "UniFlow: PAIR_EXISTS");

        bytes32 salt = keccak256(abi.encodePacked(token0, token1));
        pair = address(new UniFlowPair{salt: salt}());
        UniFlowPair(pair).initialize(token0, token1);

        getPair[token0][token1] = pair;
        getPair[token1][token0] = pair; // populate both directions for O(1) lookup
        allPairs.push(pair);

        emit PairCreated(token0, token1, pair, allPairs.length);
    }

    function setFeeTo(address _feeTo) external {
        require(msg.sender == feeToSetter, "UniFlow: FORBIDDEN");
        feeTo = _feeTo;
    }

    function setFeeToSetter(address _feeToSetter) external {
        require(msg.sender == feeToSetter, "UniFlow: FORBIDDEN");
        feeToSetter = _feeToSetter;
    }
}
