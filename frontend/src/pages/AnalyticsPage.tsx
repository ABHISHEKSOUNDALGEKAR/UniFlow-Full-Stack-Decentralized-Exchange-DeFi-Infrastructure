import { useEffect, useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { usePool, usePoolChart, usePoolSwaps, usePools, useProtocolStats } from "@/hooks/usePools";
import { StatTile } from "@/components/StatTile";
import { formatToken, shortenAddress, timeAgo } from "@/lib/format";

export function AnalyticsPage() {
  const [params, setParams] = useSearchParams();
  const { data: pools = [] } = usePools();
  const stats = useProtocolStats();

  const selected = params.get("pool") ?? undefined;
  useEffect(() => {
    if (!selected && pools.length > 0) {
      setParams({ pool: pools[0].address }, { replace: true });
    }
  }, [selected, pools, setParams]);

  const pool = usePool(selected);
  const chart = usePoolChart(selected);
  const swaps = usePoolSwaps(selected, 15);

  const chartData = useMemo(() => {
    if (!chart.data || !pool.data) return [];
    return chart.data.reserves.map((r: any) => {
      const reserve0 = Number(r.reserve0) / 10 ** pool.data!.token0.decimals;
      const reserve1 = Number(r.reserve1) / 10 ** pool.data!.token1.decimals;
      return {
        time: new Date(r.bucket * 1000).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit" }),
        price: reserve1 > 0 ? reserve0 / reserve1 : 0,
      };
    });
  }, [chart.data, pool.data]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Analytics</h1>
        <p className="mt-1 text-sm text-slate-400">Live protocol activity indexed straight from the chain.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <StatTile label="Total Pools" value={String(stats.data?.totalPairs ?? 0)} />
        <StatTile label="Total Tokens" value={String(stats.data?.totalTokens ?? 0)} />
        <StatTile label="Total Swaps" value={String(stats.data?.totalSwaps ?? 0)} />
        <StatTile label="Last Indexed Block" value={String(stats.data?.lastIndexedBlock ?? "—")} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {pools.map((p) => (
          <button
            key={p.address}
            className={`pill ${selected === p.address ? "border-accent-500 text-white" : ""}`}
            onClick={() => setParams({ pool: p.address })}
          >
            {p.token0.symbol}/{p.token1.symbol}
          </button>
        ))}
      </div>

      {pool.data && (
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              {pool.data.token0.symbol} / {pool.data.token1.symbol}
            </h2>
            <span className="text-xs text-slate-500">{shortenAddress(pool.data.address)}</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7c5cff" stopOpacity={0.6} />
                    <stop offset="95%" stopColor="#7c5cff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#26264a" />
                <XAxis dataKey="time" stroke="#64748b" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} width={70} domain={["auto", "auto"]} />
                <Tooltip
                  contentStyle={{ background: "#141425", border: "1px solid #26264a", borderRadius: 8, fontSize: 12 }}
                />
                <Area type="monotone" dataKey="price" stroke="#9b8bff" fill="url(#priceGradient)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {pool.data && (
        <div className="card overflow-hidden">
          <div className="border-b border-white/5 p-5">
            <h2 className="text-lg font-semibold">Recent Swaps</h2>
          </div>
          {swaps.data && swaps.data.length > 0 ? (
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Time</th>
                  <th className="px-5 py-3">Amount In</th>
                  <th className="px-5 py-3">Amount Out</th>
                  <th className="px-5 py-3">Wallet</th>
                </tr>
              </thead>
              <tbody>
                {swaps.data.map((s) => {
                  const in0 = BigInt(s.amount0_in) > 0n;
                  const amountIn = in0 ? s.amount0_in : s.amount1_in;
                  const amountOut = in0 ? s.amount1_out : s.amount0_out;
                  const tokenInSym = in0 ? pool.data!.token0.symbol : pool.data!.token1.symbol;
                  const tokenOutSym = in0 ? pool.data!.token1.symbol : pool.data!.token0.symbol;
                  const decIn = in0 ? pool.data!.token0.decimals : pool.data!.token1.decimals;
                  const decOut = in0 ? pool.data!.token1.decimals : pool.data!.token0.decimals;
                  return (
                    <tr key={s.id} className="border-t border-white/5">
                      <td className="px-5 py-3 text-slate-400">{timeAgo(s.timestamp)}</td>
                      <td className="px-5 py-3">
                        {formatToken(amountIn, decIn, 4)} {tokenInSym}
                      </td>
                      <td className="px-5 py-3">
                        {formatToken(amountOut, decOut, 4)} {tokenOutSym}
                      </td>
                      <td className="px-5 py-3 text-slate-400">{shortenAddress(s.recipient)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="p-5 text-sm text-slate-500">No swaps recorded for this pool yet.</p>
          )}
        </div>
      )}
    </div>
  );
}
