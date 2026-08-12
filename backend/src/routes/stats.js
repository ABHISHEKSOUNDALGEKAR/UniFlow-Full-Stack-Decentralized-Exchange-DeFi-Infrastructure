const express = require("express");
const { db, getMeta } = require("../db");
const config = require("../config");

const router = express.Router();

router.get("/", (req, res) => {
  const totalPairs = db.prepare("SELECT COUNT(*) AS count FROM pairs").get().count;
  const totalTokens = db.prepare("SELECT COUNT(*) AS count FROM tokens").get().count;
  const totalSwaps = db.prepare("SELECT COUNT(*) AS count FROM swaps").get().count;
  const totalLiquidityEvents = db.prepare("SELECT COUNT(*) AS count FROM liquidity_events").get().count;
  const lastIndexedBlock = Number(getMeta("lastIndexedBlock", -1));

  res.json({
    totalPairs,
    totalTokens,
    totalSwaps,
    totalLiquidityEvents,
    lastIndexedBlock,
    network: config.deployment ? config.deployment.network : null,
    contracts: config.deployment ? config.deployment.contracts : null,
  });
});

module.exports = router;
