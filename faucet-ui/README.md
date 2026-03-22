# KenFaucet Frontend

React + Vite + TypeScript dApp frontend for the `KenFaucet` contract.

## Contract

- `0xA9239195571f318615BEA7Bbe468b4fE04B05F41`

## Implemented Reads

- `name()`
- `symbol()`
- `REQUEST_AMOUNT()`
- `REQUEST_COOLDOWN()`
- `owner()`
- `cap()`
- `totalSupply()`
- `balanceOf(address)`
- `lastRequestTime(address)`
- `nextRequestTime(address)`
- `timeLeft(address)`
- `faucetCanRequest(address)`

## Implemented Writes

- `requestTokens()`
- `mint(address,uint256)`
- `transfer(address,uint256)`

## Cooldown UX

- Per-user countdown based on on-chain data
- Displays precise retry text like `Retry in 11hours 12mins 15secs`
- Address-specific state so one user's cooldown never affects another user

## Run

```bash
npm install
npm run dev
```

## Environment Variables

Create `.env` in `faucet-ui/`:

```bash
VITE_APPKIT_PROJECT_ID=your_project_id
VITE_ROOTSTOCK_TESTNET_RPC_URL=your_rpc_url
VITE_KEN_FAUCET_ADDRESS=0xA9239195571f318615BEA7Bbe468b4fE04B05F41
```
