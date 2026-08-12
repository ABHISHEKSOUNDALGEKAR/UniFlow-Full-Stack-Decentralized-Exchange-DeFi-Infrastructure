# UniFlow

**A full-stack decentralized exchange and DeFi infrastructure stack** — a constant-product AMM, a router with multi-hop swap routing, an LP staking/farming module, a chain indexer, and a React trading UI, all built from scratch and wired end to end.

UniFlow is a from-scratch reimplementation of the core mechanics behind AMMs like Uniswap V2 — the constant-product formula, LP tokens, protocol fees, liquidity mining — built as a complete, runnable system rather than an isolated contract. The goal was to understand (and be able to explain) every layer of a DEX: how swaps are priced on-chain, how an indexer turns raw event logs into queryable data, and how a frontend talks to both of those safely.

> ⚠️ **Not audited.** This project is for learning, demos, and local/testnet use. Do not deploy to mainnet or use with real funds without a professional security audit.

---

## What's in here

| Package | What it does | Stack |
|---|---|---|
| [`contracts/`](./contracts) | Factory + Pair (constant-product AMM), Router, ERC20 governance/reward token, StakingRewards farm | Solidity, Hardhat, OpenZeppelin |
| [`backend/`](./backend) | Polls the chain, indexes pools/swaps/liquidity events into SQLite, serves a REST API | Node.js, Express, ethers.js, better-sqlite3 |
| [`frontend/`](./frontend) | Swap, liquidity, farming, and analytics UI with wallet connect | React, TypeScript, Vite, wagmi, viem, Tailwind, Recharts |

## Architecture

```
┌────────────┐      swap / add liquidity      ┌──────────────────┐
│  Frontend  │ ───────────────────────────────▶│   UniFlowRouter   │
│ (React)    │◀─────────────────────────────── │                    │
└─────┬──────┘        wallet (wagmi/viem)      └─────────┬──────────┘
      │                                                    │
      │ REST (pools, swaps, charts)                        │ mint/burn/swap
      ▼                                                    ▼
┌────────────┐      poll getLogs()             ┌──────────────────┐
│  Backend   │◀─────────────────────────────── │  UniFlowFactory /  │
│  Indexer   │        RPC (JSON-RPC)            │  UniFlowPair(s)    │
│  + API     │                                  └──────────────────┘
└─────┬──────┘                                            ▲
      │                                                    │
      ▼                                          stake LP / earn FLOW
┌────────────┐                                  ┌──────────────────┐
│  SQLite    │                                  │  StakingRewards    │
└────────────┘                                  └──────────────────┘
```

The frontend never talks to the backend for anything that needs to be trustworthy (balances, swap quotes, transaction submission — all of that goes straight to the chain through the user's wallet). The backend exists purely to make historical and aggregate data (recent swaps, pool lists, price charts) fast to query without re-scanning the chain from the browser on every page load.

### Core AMM mechanics

- **Constant product market maker**: `x * y = k`, with a 0.30% fee taken from every swap and accrued to liquidity providers.
- **LP tokens**: each pool is its own ERC20 (`UniFlowPair`), minted proportionally to a provider's share of the pool, with the first `MINIMUM_LIQUIDITY` units burned permanently to prevent a first-depositor share-price attack.
- **Deterministic pair addresses**: pairs are deployed via `CREATE2` from the factory, so a pair's address is derivable off-chain from its two token addresses.
- **Optional protocol fee**: if `feeTo` is set, 1/6th of the growth in `sqrt(k)` between liquidity events is minted to the protocol treasury as LP shares — the same mechanism used by most V2-style AMMs.
- **Multi-hop routing**: the router computes amounts across an arbitrary path (`[tokenA, tokenB, tokenC, ...]`) and executes the hops atomically.
- **Liquidity mining**: `StakingRewards` streams a reward token to LP-token stakers linearly over a configurable duration, using the standard accumulator pattern (`rewardPerToken`) so accrual is O(1) regardless of staker count.

## Quickstart (local development)

You'll run three things in parallel: a local chain, the backend indexer/API, and the frontend dev server.

### 1. Start a local chain and deploy

```bash
cd contracts
npm install
npm run node          # in one terminal — leaves a Hardhat node running on :8545
```

In a second terminal:

```bash
cd contracts
npm run deploy:local  # deploys the protocol and seeds two demo pools + a farm
```

This prints every deployed address and writes them to `deployments/localhost.json`.

### 2. Start the backend

```bash
cd backend
cp .env.example .env
# DEPLOYMENT_NETWORK=localhost by default — matches the network you just deployed to
npm install
npm start             # http://localhost:4000
```

The indexer backfills from genesis and then polls for new blocks every few seconds, so pools and swaps show up in the API within a couple of seconds of happening on-chain.

### 3. Start the frontend

```bash
cd frontend
cp .env.example .env
# copy the addresses from contracts/../deployments/localhost.json into the VITE_* vars
npm install
npm run dev            # http://localhost:5173
```

Connect an injected wallet (MetaMask, Rabby, etc.) pointed at `http://127.0.0.1:8545` (chain ID `31337`) and import one of the funded Hardhat test accounts to try swaps, liquidity provision, and farming.

### Docker Compose (all-in-one)

```bash
docker compose up --build
```

Spins up the chain, runs the deploy script, and starts the backend and frontend containers. Because contract addresses are deterministic for a fresh chain + the same deploy script, the frontend's `.env` addresses will match what gets deployed — but if you change the deploy script, re-copy the printed addresses into `frontend/.env` and rebuild the `frontend` service.

## Testing

```bash
cd contracts
npm test
```

17 tests cover pair creation, adding/removing liquidity, swap execution and slippage protection, deadline enforcement, staking reward accrual and proportional splitting, and the FLOW token's mint cap / vote-checkpointing behavior.

## REST API reference

Base URL: `http://localhost:4000/api`

| Endpoint | Description |
|---|---|
| `GET /health` | Liveness check |
| `GET /pools` | All indexed pools with live reserves and 24h volume |
| `GET /pools/:address` | Single pool detail |
| `GET /pools/:address/swaps` | Paginated swap history (`?limit=&before=`) |
| `GET /pools/:address/liquidity-events` | Mint/burn history |
| `GET /pools/:address/chart` | Hourly/daily bucketed volume + reserve ratio (`?bucket=hour|day&rangeHours=`) |
| `GET /tokens` | All indexed tokens |
| `GET /tokens/:address` | Token detail + the pools it's in |
| `GET /stats` | Protocol-wide counters and indexer sync status |

## Contract addresses

Populated automatically by `contracts/scripts/deploy.js` into `deployments/<network>.json`. That file is environment-specific and isn't committed — run the deploy script for whichever network you're targeting and read the addresses from there (or from the deploy script's console output).

## Project layout

```
contracts/
  contracts/
    core/          UniFlowFactory, UniFlowPair
    periphery/      UniFlowRouter
    farming/        StakingRewards
    tokens/         UniFlowToken (FLOW)
    libraries/      Math, UniFlowLibrary (quoting/routing math)
    mocks/          MockERC20, WETH9 (local dev only)
  test/             Hardhat/Chai test suite
  scripts/deploy.js

backend/
  src/
    indexer/        Polls & parses on-chain events into SQLite
    routes/         Express REST routes
    db/             SQLite schema + connection

frontend/
  src/
    pages/          Swap, Pool, Farm, Analytics
    hooks/          wagmi + react-query data hooks
    components/     Shared UI
    config/         wagmi/chain config, contract addresses
```

## Design notes & trade-offs

- **Fees are fixed at 0.30%** rather than configurable per-pool — matches the mechanic most people are already familiar with, and keeps the constant-product math in `UniFlowLibrary` simple to reason about and test.
- **The router resolves pair addresses via the factory's on-chain registry** rather than recomputing a `CREATE2` address from a hardcoded init-code hash. It costs a small amount of extra gas per call, but means the router never silently breaks if the pair's bytecode changes between compiler versions.
- **The indexer is poll-based**, not subscription-based — it works against any HTTP JSON-RPC endpoint (including free-tier RPC providers) without needing WebSocket support, at the cost of a few seconds of latency versus a live subscription.
- **The frontend reads balances, allowances, and swap quotes directly from the chain**, not from the backend — the API is a convenience layer for historical/aggregate data, never a source of truth for anything a transaction depends on.

## Roadmap

- [ ] Configurable per-pool fee tiers
- [ ] Concentrated liquidity (V3-style) as an alternative pool type
- [ ] On-chain governance using `UniFlowToken`'s existing vote-checkpointing
- [ ] Subgraph-style GraphQL API alongside the REST API
- [ ] Multi-hop route optimization (currently the frontend only quotes direct + explicit paths)

## License

MIT — see [LICENSE](./LICENSE).
