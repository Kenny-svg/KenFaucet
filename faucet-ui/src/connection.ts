import { createAppKit } from "@reown/appkit/react";
import { EthersAdapter } from "@reown/appkit-adapter-ethers";
import { liskSepolia as rawLisk, type AppKitNetwork } from "@reown/appkit/networks";


// 1. Get projectId
const projectId = import.meta.env.VITE_APPKIT_PROJECT_ID;

export const liskSepoliaTestnet:AppKitNetwork = {
  ...rawLisk,
  id: 4202,
  chainNamespace: "eip155",
  caipNetworkId: "eip155:4202",
};

// 2. Set the networks
const networks:[AppKitNetwork, ...AppKitNetwork[]] = [
  liskSepoliaTestnet,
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
  defaultNetwork: liskSepoliaTestnet,
  enableEIP6963: true,
  features: {
    analytics: true,
    allWallets: true,
    email: false,
    socials: [],
  },
});

appkit.switchNetwork(liskSepoliaTestnet);