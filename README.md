# KenFaucet

KenFaucet is an ERC20 faucet token project with:
- Solidity contract (`src/KenFaucet.sol`) built with Foundry
- React + Vite + TypeScript frontend (`faucet-ui/`)
- On-chain cooldown UX per user address

## Live Contract

- `0xA9239195571f318615BEA7Bbe468b4fE04B05F41`

## Smart Contract Summary

`KenFaucet` extends `ERC20Capped` and `Ownable2Step`.

Key behavior:
- `REQUEST_AMOUNT = 1_000 ether`
- `REQUEST_COOLDOWN = 24 hours`
- Per-user cooldown via `mapping(address => uint256) lastRequestTime`
- Reverts with `KenFaucet__Wait24Hours(nextAllowedTime)` when user requests too early

Main functions:
- `requestTokens()`
- `mint(address to, uint256 amount)` (owner-only)
- `timeLeft(address user)`
- `nextRequestTime(address user)`
- `faucetCanRequest(address user)`

## Frontend Summary

Frontend path: `faucet-ui/`

Integrated reads include:
- `name()`
- `symbol()`
- `REQUEST_AMOUNT()`
- `REQUEST_COOLDOWN()`
- `owner()`
- plus `cap()`, `totalSupply()`, `balanceOf()`, `lastRequestTime()`, `nextRequestTime()`, `timeLeft()`, `faucetCanRequest()`

Integrated writes include:
- `requestTokens()`
- `mint(address,uint256)`
- `transfer(address,uint256)`

Cooldown UX:
- Shows exact retry countdown: `Retry in Xhours Ymins Zsecs`
- Uses per-address reads so one user's cooldown state does not interfere with another user

## Foundry Setup

```bash
forge build
forge test
```

## Frontend Setup

```bash
cd faucet-ui
npm install
npm run dev
```

## Required Frontend Env

Create `faucet-ui/.env`:

```bash
VITE_APPKIT_PROJECT_ID=your_project_id
VITE_ROOTSTOCK_TESTNET_RPC_URL=your_rpc_url
VITE_KEN_FAUCET_ADDRESS=0xA9239195571f318615BEA7Bbe468b4fE04B05F41
```
