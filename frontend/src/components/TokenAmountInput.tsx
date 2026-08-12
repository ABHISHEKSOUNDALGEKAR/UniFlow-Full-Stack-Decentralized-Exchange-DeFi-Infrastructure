import type { TokenInfo } from "@/lib/api";

interface Props {
  label: string;
  amount: string;
  onAmountChange?: (value: string) => void;
  readOnly?: boolean;
  token?: TokenInfo;
  tokens: TokenInfo[];
  onTokenChange: (token: TokenInfo) => void;
  balanceLabel?: string;
  onMax?: () => void;
}

export function TokenAmountInput({
  label,
  amount,
  onAmountChange,
  readOnly,
  token,
  tokens,
  onTokenChange,
  balanceLabel,
  onMax,
}: Props) {
  return (
    <div className="input-shell flex-col !items-stretch gap-2">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{label}</span>
        {balanceLabel && (
          <button className="hover:text-accent-400" onClick={onMax} type="button">
            {balanceLabel}
          </button>
        )}
      </div>
      <div className="flex items-center gap-3">
        <input
          className="w-full bg-transparent text-2xl font-medium text-white outline-none placeholder:text-slate-600"
          placeholder="0.0"
          value={amount}
          readOnly={readOnly}
          inputMode="decimal"
          onChange={(e) => onAmountChange?.(e.target.value.replace(/[^0-9.]/g, ""))}
        />
        <select
          className="shrink-0 rounded-lg border border-white/10 bg-base-800 px-3 py-2 text-sm font-semibold text-white outline-none"
          value={token?.address ?? ""}
          onChange={(e) => {
            const next = tokens.find((t) => t.address === e.target.value);
            if (next) onTokenChange(next);
          }}
        >
          {!token && <option value="">Select</option>}
          {tokens.map((t) => (
            <option key={t.address} value={t.address}>
              {t.symbol}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
