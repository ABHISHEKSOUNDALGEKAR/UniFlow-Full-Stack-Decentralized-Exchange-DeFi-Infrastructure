// Minimal ABI fragments -- only what the indexer and API actually call.
// Keeping these hand-trimmed (rather than importing full Hardhat artifacts)
// means the backend has zero build-time dependency on the contracts package.

const FACTORY_ABI = [
  "event PairCreated(address indexed token0, address indexed token1, address pair, uint256 pairCount)",
  "function allPairsLength() view returns (uint256)",
  "function allPairs(uint256) view returns (address)",
];

const PAIR_ABI = [
  "event Mint(address indexed sender, uint256 amount0, uint256 amount1)",
  "event Burn(address indexed sender, uint256 amount0, uint256 amount1, address indexed to)",
  "event Swap(address indexed sender, uint256 amount0In, uint256 amount1In, uint256 amount0Out, uint256 amount1Out, address indexed to)",
  "event Sync(uint112 reserve0, uint112 reserve1)",
  "function token0() view returns (address)",
  "function token1() view returns (address)",
  "function getReserves() view returns (uint112 reserve0, uint112 reserve1, uint32 blockTimestampLast)",
  "function totalSupply() view returns (uint256)",
];

const ERC20_ABI = [
  "function name() view returns (string)",
  "function symbol() view returns (string)",
  "function decimals() view returns (uint8)",
];

module.exports = { FACTORY_ABI, PAIR_ABI, ERC20_ABI };
