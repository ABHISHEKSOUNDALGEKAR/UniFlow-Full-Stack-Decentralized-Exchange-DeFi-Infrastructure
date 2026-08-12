const express = require("express");
const { db } = require("../db");

const router = express.Router();

router.get("/", (req, res) => {
  const tokens = db.prepare("SELECT * FROM tokens ORDER BY symbol ASC").all();
  res.json({ tokens });
});

router.get("/:address", (req, res) => {
  const address = req.params.address.toLowerCase();
  const token = db.prepare("SELECT * FROM tokens WHERE address = ?").get(address);
  if (!token) return res.status(404).json({ error: "Token not found" });
  const pairs = db
    .prepare("SELECT address, token0, token1 FROM pairs WHERE token0 = ? OR token1 = ?")
    .all(address, address);
  res.json({ token, pairs });
});

module.exports = router;
