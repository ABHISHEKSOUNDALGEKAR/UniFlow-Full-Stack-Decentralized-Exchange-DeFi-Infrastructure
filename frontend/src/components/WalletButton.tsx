import { useAccount, useConnect, useDisconnect } from "wagmi";
import { shortenAddress } from "@/lib/format";

export function WalletButton() {
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending, error } = useConnect();
  if (error) console.error("[wagmi connect error]", error);
  const { disconnect } = useDisconnect();

  if (isConnected && address) {
    return (
      <button className="btn-secondary flex items-center gap-2" onClick={() => disconnect()}>
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        {shortenAddress(address)}
      </button>
    );
  }

  const injectedConnector = connectors.find((c) => c.id === "injected") ?? connectors[0];

  return (
    <button
      className="btn-secondary"
      disabled={isPending || !injectedConnector}
      onClick={() => injectedConnector && connect({ connector: injectedConnector })}
    >
      {isPending ? "Connecting…" : "Connect Wallet"}
    </button>
  );
}
