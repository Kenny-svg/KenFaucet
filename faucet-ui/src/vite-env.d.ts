/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APPKIT_PROJECT_ID: string;
  readonly VITE_ROOTSTOCK_TESTNET_RPC_URL: string;
  readonly VITE_KEN_FAUCET_ADDRESS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
