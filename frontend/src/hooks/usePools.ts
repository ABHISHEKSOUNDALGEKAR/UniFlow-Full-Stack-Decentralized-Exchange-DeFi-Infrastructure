import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function usePools() {
  return useQuery({
    queryKey: ["pools"],
    queryFn: () => api.pools().then((r) => r.pools),
    refetchInterval: 15_000,
  });
}

export function usePool(address?: string) {
  return useQuery({
    queryKey: ["pool", address],
    queryFn: () => api.pool(address as string).then((r) => r.pool),
    enabled: Boolean(address),
    refetchInterval: 15_000,
  });
}

export function usePoolSwaps(address?: string, limit = 20) {
  return useQuery({
    queryKey: ["pool-swaps", address, limit],
    queryFn: () => api.swaps(address as string, limit).then((r) => r.swaps),
    enabled: Boolean(address),
    refetchInterval: 10_000,
  });
}

export function usePoolChart(address?: string, rangeHours = 168) {
  return useQuery({
    queryKey: ["pool-chart", address, rangeHours],
    queryFn: () => api.chart(address as string, rangeHours),
    enabled: Boolean(address),
    refetchInterval: 30_000,
  });
}

export function useProtocolStats() {
  return useQuery({
    queryKey: ["protocol-stats"],
    queryFn: () => api.stats(),
    refetchInterval: 20_000,
  });
}

export function useTokens() {
  return useQuery({
    queryKey: ["tokens"],
    queryFn: () => api.tokens().then((r) => r.tokens),
    refetchInterval: 30_000,
  });
}
