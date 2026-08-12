import { defineChain } from "viem";

const rpcUrl = import.meta.env.VITE_RPC_URL || "http://127.0.0.1:8545";

/** Local Hardhat node, wired up as a first-class viem/wagmi chain. */
export const hardhatLocal = defineChain({
  id: Number(import.meta.env.VITE_CHAIN_ID || 31337),
  name: "UniFlow Local",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: {
    default: { http: [rpcUrl] },
  },
  testnet: true,
});
