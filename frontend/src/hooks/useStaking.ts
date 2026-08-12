import { useAccount, useReadContract, useWriteContract } from "wagmi";
import { stakingRewardsAbi } from "@/abis";
import { contracts } from "@/config/contracts";

export function useStakingPosition() {
  const { address } = useAccount();
  const enabled = Boolean(contracts.staking && address);

  const staked = useReadContract({
    address: contracts.staking,
    abi: stakingRewardsAbi,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled, refetchInterval: 8_000 },
  });

  const earned = useReadContract({
    address: contracts.staking,
    abi: stakingRewardsAbi,
    functionName: "earned",
    args: address ? [address] : undefined,
    query: { enabled, refetchInterval: 8_000 },
  });

  const totalStaked = useReadContract({
    address: contracts.staking,
    abi: stakingRewardsAbi,
    functionName: "totalSupply",
    query: { enabled: Boolean(contracts.staking), refetchInterval: 15_000 },
  });

  const rewardForDuration = useReadContract({
    address: contracts.staking,
    abi: stakingRewardsAbi,
    functionName: "getRewardForDuration",
    query: { enabled: Boolean(contracts.staking), refetchInterval: 30_000 },
  });

  return { staked, earned, totalStaked, rewardForDuration };
}

export function useStakingActions() {
  const { writeContractAsync, isPending } = useWriteContract();

  async function stake(amount: bigint) {
    if (!contracts.staking) throw new Error("Staking contract not configured");
    return writeContractAsync({
      address: contracts.staking,
      abi: stakingRewardsAbi,
      functionName: "stake",
      args: [amount],
    });
  }

  async function withdraw(amount: bigint) {
    if (!contracts.staking) throw new Error("Staking contract not configured");
    return writeContractAsync({
      address: contracts.staking,
      abi: stakingRewardsAbi,
      functionName: "withdraw",
      args: [amount],
    });
  }

  async function claim() {
    if (!contracts.staking) throw new Error("Staking contract not configured");
    return writeContractAsync({
      address: contracts.staking,
      abi: stakingRewardsAbi,
      functionName: "getReward",
    });
  }

  async function exit() {
    if (!contracts.staking) throw new Error("Staking contract not configured");
    return writeContractAsync({
      address: contracts.staking,
      abi: stakingRewardsAbi,
      functionName: "exit",
    });
  }

  return { stake, withdraw, claim, exit, isPending };
}
