import { useMemo, useState } from "react";
import { useAccount } from "wagmi";
import type { Address } from "viem";
import { useStakingActions, useStakingPosition } from "@/hooks/useStaking";
import { useTokenAllowance, useTokenApprove, useTokenBalance } from "@/hooks/useErc20";
import { contracts, isConfigured } from "@/config/contracts";
import { formatToken, parseToken } from "@/lib/format";
import { StatTile } from "@/components/StatTile";

export function FarmPage() {
  const { isConnected } = useAccount();
  const { staked, earned, totalStaked, rewardForDuration } = useStakingPosition();
  const { stake, withdraw, claim, isPending } = useStakingActions();
  const balance = useTokenBalance(contracts.stakingToken);
  const allowance = useTokenAllowance(contracts.stakingToken, contracts.staking);
  const { approve, isPending: approving } = useTokenApprove();

  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const amountWei = useMemo(() => parseToken(amount, 18), [amount]);

  const needsApproval = Boolean(allowance.data !== undefined && amountWei > 0n && allowance.data < amountWei);
  const dailyEmission = rewardForDuration.data ? Number(rewardForDuration.data) / 1e18 / 7 : 0;

  async function handleStake() {
    setStatus("Confirm staking in your wallet…");
    try {
      const hash = await stake(amountWei);
      setStatus(`Staked: ${hash.slice(0, 10)}…`);
      setAmount("");
      staked.refetch();
      balance.refetch();
    } catch (err) {
      setStatus((err as Error).message);
    }
  }

  async function handleWithdraw() {
    setStatus("Confirm withdrawal…");
    try {
      const hash = await withdraw(amountWei);
      setStatus(`Withdrawn: ${hash.slice(0, 10)}…`);
      setAmount("");
      staked.refetch();
      balance.refetch();
    } catch (err) {
      setStatus((err as Error).message);
    }
  }

  async function handleClaim() {
    setStatus("Claiming rewards…");
    try {
      const hash = await claim();
      setStatus(`Claimed: ${hash.slice(0, 10)}…`);
      earned.refetch();
    } catch (err) {
      setStatus((err as Error).message);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Farm</h1>
        <p className="mt-1 text-sm text-slate-400">
          Stake your FLOW/USDC LP tokens to earn FLOW emissions, streamed continuously over the reward period.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Total LP Staked" value={formatToken(totalStaked.data, 18, 2)} hint="LP tokens" />
        <StatTile label="Your Staked Balance" value={formatToken(staked.data, 18, 4)} hint="LP tokens" />
        <StatTile label="Emission Rate" value={`${dailyEmission.toLocaleString(undefined, { maximumFractionDigits: 0 })} FLOW`} hint="per day" />
      </div>

      {!isConfigured ? (
        <p className="card rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-300">
          Contracts aren't configured yet — set the VITE_* addresses in frontend/.env after deploying.
        </p>
      ) : !isConnected ? (
        <p className="card p-4 text-center text-sm text-slate-400">Connect your wallet to stake and earn</p>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="card p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-300">Stake / Withdraw LP</h2>
            <div className="input-shell flex-col !items-stretch gap-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Amount</span>
                <button
                  className="hover:text-accent-400"
                  onClick={() => balance.data !== undefined && setAmount(formatToken(balance.data, 18, 18))}
                >
                  Balance: {formatToken(balance.data, 18)}
                </button>
              </div>
              <input
                className="w-full bg-transparent text-2xl font-medium text-white outline-none placeholder:text-slate-600"
                placeholder="0.0"
                value={amount}
                inputMode="decimal"
                onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ""))}
              />
            </div>
            <div className="mt-4 flex gap-3">
              {needsApproval ? (
                <button
                  className="btn-primary"
                  disabled={approving}
                  onClick={() =>
                    contracts.stakingToken &&
                    contracts.staking &&
                    approve(contracts.stakingToken as Address, contracts.staking, amountWei * 10n).then(() =>
                      allowance.refetch()
                    )
                  }
                >
                  {approving ? "Approving…" : "Approve LP token"}
                </button>
              ) : (
                <>
                  <button className="btn-primary" disabled={isPending || amountWei === 0n} onClick={handleStake}>
                    Stake
                  </button>
                  <button className="btn-secondary flex-1" disabled={isPending || amountWei === 0n} onClick={handleWithdraw}>
                    Withdraw
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="card p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-300">Rewards</h2>
            <p className="text-3xl font-semibold text-white">{formatToken(earned.data, 18, 6)}</p>
            <p className="text-xs text-slate-500">FLOW earned so far</p>
            <button className="btn-primary mt-4" disabled={isPending || !earned.data || earned.data === 0n} onClick={handleClaim}>
              Claim Rewards
            </button>
          </div>
        </div>
      )}

      {status && <p className="text-sm text-slate-400">{status}</p>}
    </div>
  );
}
