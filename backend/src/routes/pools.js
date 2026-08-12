const express = require("express");
const { db } = require("../db");

const router = express.Router();

const tokenByAddress = db.prepare("SELECT * FROM tokens WHERE address = ?");

function hydratePair(pair) {
  const token0 = tokenByAddress.get(pair.token0);
  const token1 = tokenByAddress.get(pair.token1);
  const latestReserve = db
    .prepare(
      `SELECT reserve0, reserve1, block_number, timestamp FROM reserve_snapshots
       WHERE pair_address = ? ORDER BY id DESC LIMIT 1`
    )
    .get(pair.address);
  const swapCount = db
    .prepare("SELECT COUNT(*) AS count FROM swaps WHERE pair_address = ?")
    .get(pair.address).count;
  const since24h = Math.floor(Date.now() / 1000) - 86400;
  const volume24h = db
    .prepare(
      `SELECT
         COALESCE(SUM(CAST(amount0_in AS REAL)), 0) AS amount0In,
         COALESCE(SUM(CAST(amount1_in AS REAL)), 0) AS amount1In
       FROM swaps WHERE pair_address = ? AND timestamp >= ?`
    )
    .get(pair.address, since24h);

  return {
    address: pair.address,
    token0,
    token1,
    createdBlock: pair.created_block,
    createdTx: pair.created_tx,
    createdAt: pair.created_at,
    reserves: latestReserve
      ? {
          reserve0: latestReserve.reserve0,
          reserve1: latestReserve.reserve1,
          asOfBlock: latestReserve.block_number,
          asOfTimestamp: latestReserve.timestamp,
        }
      : null,
    swapCount,
    volume24h,
  };
}

router.get("/", (req, res) => {
  const pairs = db.prepare("SELECT * FROM pairs ORDER BY created_block ASC").all();
  res.json({ pools: pairs.map(hydratePair) });
});

router.get("/:address", (req, res) => {
  const address = req.params.address.toLowerCase();
  const pair = db.prepare("SELECT * FROM pairs WHERE address = ?").get(address);
  if (!pair) return res.status(404).json({ error: "Pool not found" });
  res.json({ pool: hydratePair(pair) });
});

router.get("/:address/swaps", (req, res) => {
  const address = req.params.address.toLowerCase();
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const beforeId = req.query.before ? Number(req.query.before) : null;

  const swaps = beforeId
    ? db
        .prepare(
          `SELECT * FROM swaps WHERE pair_address = ? AND id < ? ORDER BY id DESC LIMIT ?`
        )
        .all(address, beforeId, limit)
    : db.prepare(`SELECT * FROM swaps WHERE pair_address = ? ORDER BY id DESC LIMIT ?`).all(address, limit);

  res.json({ swaps, nextCursor: swaps.length === limit ? swaps[swaps.length - 1].id : null });
});

router.get("/:address/liquidity-events", (req, res) => {
  const address = req.params.address.toLowerCase();
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const events = db
    .prepare(`SELECT * FROM liquidity_events WHERE pair_address = ? ORDER BY id DESC LIMIT ?`)
    .all(address, limit);
  res.json({ events });
});

// Hourly-bucketed swap volume (count + gross in/out amounts) and the most
// recent reserve ratio per bucket, for the frontend's price/volume charts.
router.get("/:address/chart", (req, res) => {
  const address = req.params.address.toLowerCase();
  const bucketSeconds = req.query.bucket === "day" ? 86400 : 3600;
  const rangeSeconds = Math.min(Number(req.query.rangeHours || 24 * 7) * 3600, 90 * 86400);
  const since = Math.floor(Date.now() / 1000) - rangeSeconds;

  const volumeBuckets = db
    .prepare(
      `SELECT
         CAST(timestamp / ? AS INTEGER) * ? AS bucket,
         COUNT(*) AS swapCount,
         SUM(CAST(amount0_in AS REAL)) AS amount0In,
         SUM(CAST(amount1_in AS REAL)) AS amount1In
       FROM swaps
       WHERE pair_address = ? AND timestamp >= ?
       GROUP BY bucket
       ORDER BY bucket ASC`
    )
    .all(bucketSeconds, bucketSeconds, address, since);

  const reserveBuckets = db
    .prepare(
      `SELECT CAST(timestamp / ? AS INTEGER) * ? AS bucket, reserve0, reserve1
       FROM reserve_snapshots
       WHERE pair_address = ? AND timestamp >= ?
       GROUP BY bucket
       HAVING id = MAX(id)
       ORDER BY bucket ASC`
    )
    .all(bucketSeconds, bucketSeconds, address, since);

  res.json({ bucketSeconds, volume: volumeBuckets, reserves: reserveBuckets });
});

module.exports = router;
