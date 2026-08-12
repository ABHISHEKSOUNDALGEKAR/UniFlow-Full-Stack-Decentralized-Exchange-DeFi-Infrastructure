import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAccount, useWriteContract } from "wagmi";
import type { Address } from "viem";
import { usePools } from "@/hooks/usePools";
import { useTokens } from "@/hooks/usePools";
import { useTokenAllowance, useTokenApprove, useTokenBalance } from "@/hooks/useErc20";
import { TokenAmountInput } from "@/components/TokenAmountInput";
import { contracts, isConfigured } from "@/config/contracts";
import { routerAbi } from "@/abis";
import { formatToken, parseToken } from "@/lib/format";
import type { TokenInfo } from "@/lib/api";

function AddLiquidityCard() {
  const { data: tokens = [] } = useTokens();
  const { address, isConnected } = useAccount();
  const [tokenA, setTokenA] = useState<TokenInfo | undefined>();
  const [tokenB, setTokenB] = useState<TokenInfo | undefined>();
  const [amountA, setAmountA] = useState("");
  const [amountB, setAmountB] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  const amountAWei = useMemo(() => parseToken(amountA, tokenA?.decimals ?? 18), [amountA, tokenA]);
  const amountBWei = useMemo(() => parseToken(amountB, tokenB?.decimals ?? 18), [amountB, tokenB]);

  const balanceA = useTokenBalance(tokenA?.address as Address | undefined);
  const balanceB = useTokenBalance(tokenB?.address as Address | undefined);
  const allowanceA = useTokenAllowance(tokenA?.address as Address | undefined, contracts.router);
  const allowanceB = useTokenAllowance(tokenB?.address as Address | undefined, contracts.router);
  const { approve, isPending: approving } = useTokenApprove();
  const { writeContractAsync, isPending: submitting } = useWriteContract();

  const needsApprovalA = Boolean(allowanceA.data !== undefined && amountAWei > 0n && allowanceA.data < amountAWei);
  const needsApprovalB = Boolean(allowanceB.data !== undefined && amountBWei > 0n && allowanceB.data < amountBWei);

  async function handleAddLiquidity() {
    if (!tokenA || !tokenB || !contracts.router || !address) return;
    setStatus("Confirm in your wallet…");
    try {
      const deadline = BigInt(Math.floor(Date.now() / 1000) + 20 * 60);
      const hash = await writeContractAsync({
        address: contracts.router,
        abi: routerAbi,
        functionName: "addLiquidity",
        args: [tokenA.address as Address, tokenB.address as Address, amountAWei, amountBWei, 0n, 0n, address, deadline],
      });
      setStatus(`Liquidity added: ${hash.slice(0, 10)}…`);
      setAmountA("");
      setAmountB("");
      balanceA.refetch();
      balanceB.refetch();
    } catch (err) {
      setStatus((err as Error).message);
    }
  }

  return (
    <div className="card p-5">
      <h2 className="mb-4 text-lg font-semibold">Add Liquidity</h2>
      <div className="space-y-3">
        <TokenAmountInput
          label="Token A"
          amount={amountA}
          onAmountChange={setAmountA}
          token={tokenA}
          tokens={tokens}
          onTokenChange={setTokenA}
          balanceLabel={tokenA && balanceA.data !== undefined ? `Balance: ${formatToken(balanceA.data, tokenA.decimals)}` : undefined}
          onMax={() => tokenA && balanceA.data !== undefined && setAmountA(formatToken(balanceA.data, tokenA.decimals, 18))}
        />
        <TokenAmountInput
          label="Token B"
          amount={amountB}
          onAmountChange={setAmountB}
          token={tokenB}
          tokens={tokens}
          onTokenChange={setTokenB}
          balanceLabel={tokenB && balanceB.data !== undefined ? `Balance: ${formatToken(balanceB.data, tokenB.decimals)}` : undefined}
          onMax={() => tokenB && balanceB.data !== undefined && setAmountB(formatToken(balanceB.data, tokenB.decimals, 18))}
        />
      </div>

      <div className="mt-5 space-y-2">
        {!isConfigured ? (
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-300">
            Contracts aren't configured yet — set the VITE_* addresses in frontend/.env after deploying.
          </p>
        ) : !isConnected ? (
          <p className="rounded-xl border border-white/10 bg-base-900 p-3 text-center text-sm text-slate-400">
            Connect your wallet to add liquidity
          </p>
        ) : (
          <>
            {needsApprovalA && (
              <button
                className="btn-primary"
                disabled={approving}
                onClick={() => tokenA && approve(tokenA.address as Address, contracts.router!, amountAWei * 10n).then(() => allowanceA.refetch())}
              >
                {approving ? "Approving…" : `Approve ${tokenA?.symbol}`}
              </button>
            )}
            {!needsApprovalA && needsApprovalB && (
              <button
                className="btn-primary"
                disabled={approving}
                onClick={() => tokenB && approve(tokenB.address as Address, contracts.router!, amountBWei * 10n).then(() => allowanceB.refetch())}
              >
                {approving ? "Approving…" : `Approve ${tokenB?.symbol}`}
              </button>
            )}
            {!needsApprovalA && !needsApprovalB && (
              <button
                className="btn-primary"
                disabled={submitting || amountAWei === 0n || amountBWei === 0n}
                onClick={handleAddLiquidity}
              >
                {submitting ? "Adding…" : "Add Liquidity"}
              </button>
            )}
          </>
        )}
        {status && <p className="text-sm text-slate-400">{status}</p>}
      </div>
    </div>
  );
}

function PoolList() {
  const { data: pools = [], isLoading } = usePools();

  return (
    <div className="card overflow-hidden">
      <div className="border-b border-white/5 p-5">
        <h2 className="text-lg font-semibold">All Pools</h2>
      </div>
      {isLoading ? (
        <p className="p-5 text-sm text-slate-500">Loading pools…</p>
      ) : pools.length === 0 ? (
        <p className="p-5 text-sm text-slate-500">No pools indexed yet. Deploy contracts and seed liquidity to see them here.</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Pool</th>
              <th className="px-5 py-3">Reserves</th>
              <th className="px-5 py-3">Swaps</th>
              <th className="px-5 py-3" />
            </tr>
          </thead>
          <tbody>
            {pools.map((pool) => (
              <tr key={pool.address} className="border-t border-white/5">
                <td className="px-5 py-3 font-medium text-white">
                  {pool.token0.symbol} / {pool.token1.symbol}
                </td>
                <td className="px-5 py-3 text-slate-400">
                  {pool.reserves ? (
                    <>
                      {formatToken(pool.reserves.reserve0, pool.token0.decimals, 2)} {pool.token0.symbol} +{" "}
                      {formatToken(pool.reserves.reserve1, pool.token1.decimals, 2)} {pool.token1.symbol}
                    </>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-5 py-3 text-slate-400">{pool.swapCount}</td>
                <td className="px-5 py-3 text-right">
                  <Link to={`/analytics?pool=${pool.address}`} className="text-accent-400 hover:underline">
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function PoolPage() {
  return (
    <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
      <AddLiquidityCard />
      <PoolList />
    </div>
  );
}
