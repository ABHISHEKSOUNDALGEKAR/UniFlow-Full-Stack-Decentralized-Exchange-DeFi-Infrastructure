import { useReadContract } from "wagmi";
import type { Address } from "viem";
import { routerAbi } from "@/abis";
import { contracts } from "@/config/contracts";

/** Live on-chain swap quote for a given input amount along a token path. */
export function useSwapQuote(amountIn: bigint, path: Address[] | undefined) {
  const validPath = path && path.length >= 2 && path.every(Boolean);
  return useReadContract({
    address: contracts.router,
    abi: routerAbi,
    functionName: "getAmountsOut",
    args: validPath ? [amountIn, path] : undefined,
    query: { enabled: Boolean(contracts.router && validPath && amountIn > 0n), refetchInterval: 6_000 },
  });
}
