import { useAccount, useReadContract, useWriteContract } from "wagmi";
import type { Address } from "viem";
import { erc20Abi } from "@/abis";

export function useTokenBalance(token?: Address) {
  const { address } = useAccount();
  return useReadContract({
    address: token,
    abi: erc20Abi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: Boolean(token && address), refetchInterval: 8_000 },
  });
}

export function useTokenAllowance(token?: Address, spender?: Address) {
  const { address } = useAccount();
  return useReadContract({
    address: token,
    abi: erc20Abi,
    functionName: "allowance",
    args: address && spender ? [address, spender] : undefined,
    query: { enabled: Boolean(token && address && spender), refetchInterval: 8_000 },
  });
}

export function useTokenApprove() {
  const { writeContractAsync, isPending } = useWriteContract();

  async function approve(token: Address, spender: Address, amount: bigint) {
    return writeContractAsync({
      address: token,
      abi: erc20Abi,
      functionName: "approve",
      args: [spender, amount],
    });
  }

  return { approve, isPending };
}
