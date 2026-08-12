import { useEffect, useMemo, useState } from "react";
import { useAccount, useWriteContract } from "wagmi";
import type { Address } from "viem";
import { useTokens } from "@/hooks/usePools";
import { useTokenAllowance, useTokenApprove, useTokenBalance } from "@/hooks/useErc20";
import { useSwapQuote } from "@/hooks/useSwapQuote";
import { TokenAmountInput } from "@/components/TokenAmountInput";
import { contracts, isConfigured } from "@/config/contracts";
import { routerAbi } from "@/abis";
import { formatToken, parseToken } from "@/lib/format";
import type { TokenInfo } from "@/lib/api";

const SLIPPAGE_BPS = 50n; // 0.5%
const DEADLINE_SECONDS = 20 * 60;

export function SwapPage() {
  const { data: tokens = [] } = useTokens();
  const { address, isConnected } = useAccount();

  const [tokenIn, setTokenIn] = useState<TokenInfo | undefined>();
  const [tokenOut, setTokenOut] = useState<TokenInfo | undefined>();
  const [amountIn, setAmountIn] = useState("");
  const [status, setStatus] = useState<{ kind: "idle" | "pending" | "success" | "error"; message?: string }>({
    kind: "idle",
  });

  useEffect(() => {
    if (!tokenIn && tokens.length > 0) setTokenIn(tokens[0]);
    if (!tokenOut && tokens.length > 1) setTokenOut(tokens[1]);
  }, [tokens, tokenIn, tokenOut]);

  const amountInWei = useMemo(() => parseToken(amountIn, tokenIn?.decimals ?? 18), [amountIn, tokenIn]);
  const path = tokenIn && tokenOut ? [tokenIn.address as Address, tokenOut.address as Address] : undefined;

  const quote = useSwapQuote(amountInWei, path);
  const amountOutWei = quote.data && quote.data.length > 1 ? quote.data[quote.data.length - 1] : 0n;
  const amountOutMin = amountOutWei > 0n ? (amountOutWei * (10_000n - SLIPPAGE_BPS)) / 10_000n : 0n;

  const balance = useTokenBalance(tokenIn?.address as Address | undefined);
  const allowance = useTokenAllowance(tokenIn?.address as Address | undefined, contracts.router);
  const { approve, isPending: approving } = useTokenApprove();
  const { writeContractAsync, isPending: swapping } = useWriteContract();

  const needsApproval = Boolean(
    contracts.router && amountInWei > 0n && allowance.data !== undefined && allowance.data < amountInWei
  );

  async function handleApprove() {
    if (!tokenIn?.address || !contracts.router) return;
    setStatus({ kind: "pending", message: "Approving…" });
    try {
      await approve(tokenIn.address as Address, contracts.router, amountInWei * 10n); // headroom for repeated swaps
      await allowance.refetch();
      setStatus({ kind: "idle" });
    } catch (err) {
      setStatus({ kind: "error", message: (err as Error).message });
    }
  }

  async function handleSwap() {
    if (!path || !contracts.router || !address) return;
    setStatus({ kind: "pending", message: "Confirm the swap in your wallet…" });
    try {
      const deadline = BigInt(Math.floor(Date.now() / 1000) + DEADLINE_SECONDS);
      const hash = await writeContractAsync({
        address: contracts.router,
        abi: routerAbi,
        functionName: "swapExactTokensForTokens",
        args: [amountInWei, amountOutMin, path, address, deadline],
      });
      setStatus({ kind: "success", message: `Swap submitted: ${hash.slice(0, 10)}…` });
      setAmountIn("");
      balance.refetch();
    } catch (err) {
      setStatus({ kind: "error", message: (err as Error).message });
    }
  }

  function flip() {
    const a = tokenIn;
    setTokenIn(tokenOut);
    setTokenOut(a);
    setAmountIn("");
  }

  const disabled = !isConnected || !isConfigured || amountInWei === 0n || !tokenIn || !tokenOut;

  return (
    <div className="mx-auto max-w-md">
      <div className="card p-5 shadow-glow">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="text-lg font-semibold">Swap</h1>
          <span className="pill">0.30% fee</span>
        </div>

        <TokenAmountInput
          label="You pay"
          amount={amountIn}
          onAmountChange={setAmountIn}
          token={tokenIn}
          tokens={tokens}
          onTokenChange={setTokenIn}
          balanceLabel={
            tokenIn && balance.data !== undefined
              ? `Balance: ${formatToken(balance.data, tokenIn.decimals)}`
              : undefined
          }
          onMax={() => tokenIn && balance.data !== undefined && setAmountIn(formatToken(balance.data, tokenIn.decimals, 18))}
        />

        <div className="my-1 flex justify-center">
          <button
            type="button"
            onClick={flip}
            className="grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-base-800 text-slate-400 hover:text-white"
            aria-label="Flip tokens"
          >
            ↓
          </button>
        </div>

        <TokenAmountInput
          label="You receive"
          amount={tokenOut ? formatToken(amountOutWei, tokenOut.decimals, 8) : ""}
          readOnly
          token={tokenOut}
          tokens={tokens}
          onTokenChange={setTokenOut}
        />

        {amountOutWei > 0n && tokenOut && (
          <p className="mt-3 text-xs text-slate-400">
            Minimum received (0.5% slippage): {formatToken(amountOutMin, tokenOut.decimals, 6)} {tokenOut.symbol}
          </p>
        )}

        <div className="mt-5">
          {!isConfigured ? (
            <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-300">
              Contracts aren't configured yet — set the VITE_* addresses in frontend/.env after deploying.
            </p>
          ) : !isConnected ? (
            <p className="rounded-xl border border-white/10 bg-base-900 p-3 text-center text-sm text-slate-400">
              Connect your wallet to swap
            </p>
          ) : needsApproval ? (
            <button className="btn-primary" onClick={handleApprove} disabled={approving}>
              {approving ? "Approving…" : `Approve ${tokenIn?.symbol}`}
            </button>
          ) : (
            <button className="btn-primary" onClick={handleSwap} disabled={disabled || swapping}>
              {swapping ? "Swapping…" : "Swap"}
            </button>
          )}
        </div>

        {status.kind !== "idle" && status.message && (
          <p
            className={`mt-3 text-sm ${
              status.kind === "error" ? "text-red-400" : status.kind === "success" ? "text-emerald-400" : "text-slate-400"
            }`}
          >
            {status.message}
          </p>
        )}
      </div>
    </div>
  );
}
