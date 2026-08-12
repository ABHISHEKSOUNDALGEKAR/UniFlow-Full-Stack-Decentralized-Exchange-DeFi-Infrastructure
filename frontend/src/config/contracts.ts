import type { Address } from "viem";

function envAddress(value: string | undefined): Address | undefined {
  if (!value) return undefined;
  return value as Address;
}

/** Deployed contract addresses for the network the app is configured for.
 * Populated from env vars (see .env.example) written after running the
 * contracts package's deploy script. */
export const contracts = {
  factory: envAddress(import.meta.env.VITE_FACTORY_ADDRESS),
  router: envAddress(import.meta.env.VITE_ROUTER_ADDRESS),
  weth: envAddress(import.meta.env.VITE_WETH_ADDRESS),
  flowToken: envAddress(import.meta.env.VITE_FLOW_TOKEN_ADDRESS),
  staking: envAddress(import.meta.env.VITE_STAKING_ADDRESS),
  stakingToken: envAddress(import.meta.env.VITE_STAKING_TOKEN_ADDRESS),
};

export const isConfigured = Boolean(contracts.factory && contracts.router);
