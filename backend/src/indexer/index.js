const { ethers } = require("ethers");
const config = require("../config");
const { db, getMeta, setMeta } = require("../db");
const { FACTORY_ABI, PAIR_ABI, ERC20_ABI } = require("./abis");

const factoryInterface = new ethers.Interface(FACTORY_ABI);
const pairInterface = new ethers.Interface(PAIR_ABI);

const PAIR_CREATED_TOPIC = factoryInterface.getEvent("PairCreated").topicHash;
const SWAP_TOPIC = pairInterface.getEvent("Swap").topicHash;
const MINT_TOPIC = pairInterface.getEvent("Mint").topicHash;
const BURN_TOPIC = pairInterface.getEvent("Burn").topicHash;
const SYNC_TOPIC = pairInterface.getEvent("Sync").topicHash;

const upsertToken = db.prepare(
  `INSERT INTO tokens (address, symbol, name, decimals) VALUES (@address, @symbol, @name, @decimals)
   ON CONFLICT(address) DO NOTHING`
);
const insertPair = db.prepare(
  `INSERT INTO pairs (address, token0, token1, created_block, created_tx, created_at)
   VALUES (@address, @token0, @token1, @createdBlock, @createdTx, @createdAt)
   ON CONFLICT(address) DO NOTHING`
);
const insertSwap = db.prepare(
  `INSERT INTO swaps (pair_address, sender, recipient, amount0_in, amount1_in, amount0_out, amount1_out,
     block_number, tx_hash, log_index, timestamp)
   VALUES (@pairAddress, @sender, @recipient, @amount0In, @amount1In, @amount0Out, @amount1Out,
     @blockNumber, @txHash, @logIndex, @timestamp)
   ON CONFLICT(tx_hash, log_index) DO NOTHING`
);
const insertLiquidityEvent = db.prepare(
  `INSERT INTO liquidity_events (pair_address, kind, provider, amount0, amount1, block_number, tx_hash, log_index, timestamp)
   VALUES (@pairAddress, @kind, @provider, @amount0, @amount1, @blockNumber, @txHash, @logIndex, @timestamp)
   ON CONFLICT(tx_hash, log_index) DO NOTHING`
);
const insertReserveSnapshot = db.prepare(
  `INSERT INTO reserve_snapshots (pair_address, reserve0, reserve1, block_number, timestamp)
   VALUES (@pairAddress, @reserve0, @reserve1, @blockNumber, @timestamp)`
);
const listPairAddresses = db.prepare("SELECT address FROM pairs");

class Indexer {
  constructor() {
    this.provider = new ethers.JsonRpcProvider(config.rpcUrl);
    this.knownPairs = new Set(listPairAddresses.all().map((r) => r.address));
    this.blockTimestampCache = new Map();
    this.running = false;
  }

  async start() {
    if (!config.deployment) {
      console.warn("[indexer] Skipping chain indexing: no deployment manifest configured.");
      return;
    }
    this.seedKnownAddresses();
    this.running = true;
    this.loop();
  }

  stop() {
    this.running = false;
  }

  /** Registers the addresses already known from the deploy script, so the
   * API has data immediately even before the first poll completes. */
  seedKnownAddresses() {
    const { FlowUsdcPair, UniFlowToken, DemoUSDC, DemoDAI } = config.deployment.contracts;
    if (FlowUsdcPair) this.knownPairs.add(FlowUsdcPair.toLowerCase());
    void UniFlowToken;
    void DemoUSDC;
    void DemoDAI;
  }

  async getBlockTimestamp(blockNumber) {
    if (this.blockTimestampCache.has(blockNumber)) return this.blockTimestampCache.get(blockNumber);
    const block = await this.provider.getBlock(blockNumber);
    const timestamp = block ? block.timestamp : Math.floor(Date.now() / 1000);
    this.blockTimestampCache.set(blockNumber, timestamp);
    return timestamp;
  }

  async registerToken(address) {
    const existing = db.prepare("SELECT 1 FROM tokens WHERE address = ?").get(address);
    if (existing) return;
    try {
      const erc20 = new ethers.Contract(address, ERC20_ABI, this.provider);
      const [name, symbol, decimals] = await Promise.all([erc20.name(), erc20.symbol(), erc20.decimals()]);
      upsertToken.run({ address: address.toLowerCase(), symbol, name, decimals: Number(decimals) });
    } catch (err) {
      console.warn(`[indexer] Failed to read ERC20 metadata for ${address}: ${err.message}`);
      upsertToken.run({ address: address.toLowerCase(), symbol: "???", name: "Unknown Token", decimals: 18 });
    }
  }

  async handlePairCreated(log) {
    const parsed = factoryInterface.parseLog(log);
    const { token0, token1, pair } = parsed.args;
    const timestamp = await this.getBlockTimestamp(log.blockNumber);

    await Promise.all([this.registerToken(token0), this.registerToken(token1)]);
    insertPair.run({
      address: pair.toLowerCase(),
      token0: token0.toLowerCase(),
      token1: token1.toLowerCase(),
      createdBlock: log.blockNumber,
      createdTx: log.transactionHash,
      createdAt: timestamp,
    });
    this.knownPairs.add(pair.toLowerCase());
    console.log(`[indexer] Discovered pair ${pair} (${token0} / ${token1})`);
  }

  async handlePairLog(log) {
    const parsed = pairInterface.parseLog(log);
    const timestamp = await this.getBlockTimestamp(log.blockNumber);
    const pairAddress = log.address.toLowerCase();

    switch (parsed.name) {
      case "Swap": {
        const { sender, to, amount0In, amount1In, amount0Out, amount1Out } = parsed.args;
        insertSwap.run({
          pairAddress,
          sender: sender.toLowerCase(),
          recipient: to.toLowerCase(),
          amount0In: amount0In.toString(),
          amount1In: amount1In.toString(),
          amount0Out: amount0Out.toString(),
          amount1Out: amount1Out.toString(),
          blockNumber: log.blockNumber,
          txHash: log.transactionHash,
          logIndex: log.index,
          timestamp,
        });
        break;
      }
      case "Mint": {
        const { sender, amount0, amount1 } = parsed.args;
        insertLiquidityEvent.run({
          pairAddress,
          kind: "mint",
          provider: sender.toLowerCase(),
          amount0: amount0.toString(),
          amount1: amount1.toString(),
          blockNumber: log.blockNumber,
          txHash: log.transactionHash,
          logIndex: log.index,
          timestamp,
        });
        break;
      }
      case "Burn": {
        const { to, amount0, amount1 } = parsed.args;
        insertLiquidityEvent.run({
          pairAddress,
          kind: "burn",
          provider: to.toLowerCase(),
          amount0: amount0.toString(),
          amount1: amount1.toString(),
          blockNumber: log.blockNumber,
          txHash: log.transactionHash,
          logIndex: log.index,
          timestamp,
        });
        break;
      }
      case "Sync": {
        const { reserve0, reserve1 } = parsed.args;
        insertReserveSnapshot.run({
          pairAddress,
          reserve0: reserve0.toString(),
          reserve1: reserve1.toString(),
          blockNumber: log.blockNumber,
          timestamp,
        });
        break;
      }
      default:
        break;
    }
  }

  async indexRange(fromBlock, toBlock) {
    const factoryAddress = config.deployment.contracts.UniFlowFactory;

    const factoryLogs = await this.provider.getLogs({
      address: factoryAddress,
      topics: [PAIR_CREATED_TOPIC],
      fromBlock,
      toBlock,
    });
    for (const log of factoryLogs) {
      // eslint-disable-next-line no-await-in-loop
      await this.handlePairCreated(log);
    }

    const pairAddresses = Array.from(this.knownPairs);
    if (pairAddresses.length > 0) {
      const pairLogs = await this.provider.getLogs({
        address: pairAddresses,
        topics: [[SWAP_TOPIC, MINT_TOPIC, BURN_TOPIC, SYNC_TOPIC]],
        fromBlock,
        toBlock,
      });
      // Preserve on-chain ordering so reserve snapshots land in sequence.
      pairLogs.sort((a, b) => a.blockNumber - b.blockNumber || a.index - b.index);
      for (const log of pairLogs) {
        // eslint-disable-next-line no-await-in-loop
        await this.handlePairLog(log);
      }
    }
  }

  async loop() {
    while (this.running) {
      try {
        const latestBlock = await this.provider.getBlockNumber();
        const lastIndexed = Number(getMeta("lastIndexedBlock", config.startBlock - 1));
        let from = lastIndexed + 1;

        while (from <= latestBlock && this.running) {
          const to = Math.min(from + config.logBatchSize - 1, latestBlock);
          // eslint-disable-next-line no-await-in-loop
          await this.indexRange(from, to);
          setMeta("lastIndexedBlock", to);
          from = to + 1;
        }
      } catch (err) {
        console.error(`[indexer] Poll error: ${err.message}`);
      }
      // eslint-disable-next-line no-await-in-loop
      await new Promise((resolve) => setTimeout(resolve, config.pollIntervalMs));
    }
  }
}

module.exports = { Indexer };
