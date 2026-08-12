const path = require("path");
require("dotenv").config();

function loadDeployment() {
  const network = process.env.DEPLOYMENT_NETWORK || "hardhat";
  const explicitPath = process.env.DEPLOYMENT_PATH;
  const deploymentPath = explicitPath || path.join(__dirname, "..", "..", "deployments", `${network}.json`);

  try {
    // eslint-disable-next-line global-require, import/no-dynamic-require
    return require(deploymentPath);
  } catch (err) {
    console.warn(
      `[config] No deployment manifest found at ${deploymentPath}. ` +
        `Run "npm run deploy:local" in /contracts first, or set DEPLOYMENT_PATH.`
    );
    return null;
  }
}

const deployment = loadDeployment();

module.exports = {
  rpcUrl: process.env.RPC_URL || "http://127.0.0.1:8545",
  startBlock: Number(process.env.START_BLOCK || 0),
  pollIntervalMs: Number(process.env.POLL_INTERVAL_MS || 4000),
  logBatchSize: Number(process.env.LOG_BATCH_SIZE || 2000),
  port: Number(process.env.PORT || 4000),
  corsOrigin: process.env.CORS_ORIGIN || "*",
  databasePath: process.env.DATABASE_PATH || path.join(__dirname, "..", "data", "uniflow.sqlite"),
  deployment,
};
