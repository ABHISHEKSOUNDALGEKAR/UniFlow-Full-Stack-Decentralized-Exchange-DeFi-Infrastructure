const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const config = require("./config");
const { errorHandler } = require("./middleware/errorHandler");

const poolsRouter = require("./routes/pools");
const tokensRouter = require("./routes/tokens");
const statsRouter = require("./routes/stats");

function createApp() {
  const app = express();

  app.use(cors({ origin: config.corsOrigin }));
  app.use(morgan("dev"));
  app.use(express.json());

  app.get("/api/health", (req, res) => res.json({ status: "ok", uptime: process.uptime() }));
  app.use("/api/pools", poolsRouter);
  app.use("/api/tokens", tokensRouter);
  app.use("/api/stats", statsRouter);

  app.use((req, res) => res.status(404).json({ error: "Not found" }));
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
