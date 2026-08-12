import { createConfig, http } from "wagmi";
import { sepolia } from "wagmi/chains";
import { injected } from "wagmi/connectors";
import { hardhatLocal } from "./chains";

export const wagmiConfig = createConfig({
  chains: [hardhatLocal, sepolia],
  connectors: [injected()],
  transports: {
    [hardhatLocal.id]: http(),
    [sepolia.id]: http(),
  },
});

declare module "wagmi" {
  interface Register {
    config: typeof wagmiConfig;
  }
}
