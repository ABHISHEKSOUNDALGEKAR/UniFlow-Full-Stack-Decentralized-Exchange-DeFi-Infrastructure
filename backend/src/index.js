const config = require("./config");
const { createApp } = require("./app");
const { Indexer } = require("./indexer");

async function main() {
  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`[api] UniFlow backend listening on http://localhost:${config.port}`);
  });

  const indexer = new Indexer();
  indexer.start().catch((err) => console.error(`[indexer] Fatal error: ${err.message}`));

  const shutdown = () => {
    console.log("\n[api] Shutting down...");
    indexer.stop();
    server.close(() => process.exit(0));
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main();
