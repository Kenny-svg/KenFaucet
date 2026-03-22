import { createAppKit } from "@reown/appkit/react";
import { EthersAdapter } from "@reown/appkit-adapter-ethers";
import { celoSepolia as rawLisk, type AppKitNetwork } from "@reown/appkit/networks";


// 1. Get projectId
const projectId = import.meta.env.VITE_APPKIT_PROJECT_ID;

export const celoSepoliaTestnet:AppKitNetwork = {
  ...rawLisk,
  id: 11142220,
  chainNamespace: "eip155",
  caipNetworkId: "eip155:11142220",
};

// 2. Set the networks
const networks:[AppKitNetwork, ...AppKitNetwork[]] = [
  celoSepoliaTestnet,
];

// 3. Create a metadata object - optional
const metadata = {
  name: "Ken Faucet",
  description: "An onchain faucet app",
  url: "https://mywebsite.com",
  icons: ["https://avatars.mywebsite.com/"],
};

// 4. Create a AppKit instance
export const appkit = createAppKit({
  adapters: [new EthersAdapter()],
  networks,
  metadata,
  projectId,
  allowUnsupportedChain: false,
  allWallets: "SHOW",
  defaultNetwork: celoSepoliaTestnet,
  enableEIP6963: true,
  features: {
    analytics: true,
    allWallets: true,
    email: false,
    socials: [],
  },
});

appkit.switchNetwork(celoSepoliaTestnet);