/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string;
  readonly VITE_CHAIN_ID: string;
  readonly VITE_RPC_URL: string;
  readonly VITE_FACTORY_ADDRESS: string;
  readonly VITE_ROUTER_ADDRESS: string;
  readonly VITE_WETH_ADDRESS: string;
  readonly VITE_FLOW_TOKEN_ADDRESS: string;
  readonly VITE_STAKING_ADDRESS: string;
  readonly VITE_STAKING_TOKEN_ADDRESS: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
