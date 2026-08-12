const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000/api";

export interface TokenInfo {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
}

export interface PoolSummary {
  address: string;
  token0: TokenInfo;
  token1: TokenInfo;
  createdBlock: number;
  createdTx: string;
  createdAt: number;
  reserves: { reserve0: string; reserve1: string; asOfBlock: number; asOfTimestamp: number } | null;
  swapCount: number;
  volume24h: { amount0In: number; amount1In: number };
}

export interface SwapRecord {
  id: number;
  pair_address: string;
  sender: string;
  recipient: string;
  amount0_in: string;
  amount1_in: string;
  amount0_out: string;
  amount1_out: string;
  block_number: number;
  tx_hash: string;
  timestamp: number;
}

export interface ProtocolStats {
  totalPairs: number;
  totalTokens: number;
  totalSwaps: number;
  totalLiquidityEvents: number;
  lastIndexedBlock: number;
  network: string | null;
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`);
  if (!res.ok) {
    throw new Error(`Request to ${path} failed with ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  pools: () => getJson<{ pools: PoolSummary[] }>("/pools"),
  pool: (address: string) => getJson<{ pool: PoolSummary }>(`/pools/${address}`),
  swaps: (address: string, limit = 20) => getJson<{ swaps: SwapRecord[] }>(`/pools/${address}/swaps?limit=${limit}`),
  chart: (address: string, rangeHours = 168) =>
    getJson<{ bucketSeconds: number; volume: any[]; reserves: any[] }>(
      `/pools/${address}/chart?rangeHours=${rangeHours}`
    ),
  tokens: () => getJson<{ tokens: TokenInfo[] }>("/tokens"),
  stats: () => getJson<ProtocolStats>("/stats"),
};
