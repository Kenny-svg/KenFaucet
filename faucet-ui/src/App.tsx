import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useAppKit, useAppKitAccount } from '@reown/appkit/react';
import './connection';
import { formatAddress } from './util';
import { isLikelyAddress, normalizeUser } from './lib/addresses';
import { useNow } from './hooks/useNow';
import { formatDateTime, formatDuration } from './lib/time';
import { useKenFaucetContract } from './hooks/useContract';

export default function App() {
  const { open } = useAppKit();
  const { address } = useAppKitAccount();
  const nowMs = useNow(1000);
  const nowSeconds = Math.floor(nowMs / 1000);

  const [targetUser, setTargetUser] = useState('');
  const [mintTo, setMintTo] = useState('');
  const [mintAmount, setMintAmount] = useState('');
  const [transferTo, setTransferTo] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [txMessage, setTxMessage] = useState('');

  const {
    contractAddress,
    globalReads,
    currentUserReads,
    userReadsByAddress,
    isReading,
    isWriting,
    error,
    refreshGlobalReads,
    refreshUserReads,
    requestTokens,
    mintTokens,
    transferTokens
  } = useKenFaucetContract();

  const effectiveUser = useMemo(() => {
    if (targetUser.trim().length > 0) return normalizeUser(targetUser);
    if (address) return normalizeUser(address);
    return '';
  }, [targetUser, address]);

  const effectiveReads = useMemo(() => {
    if (!effectiveUser) return currentUserReads;
    return userReadsByAddress[effectiveUser] ?? currentUserReads;
  }, [effectiveUser, userReadsByAddress, currentUserReads]);

  const countdownSeconds = useMemo(() => {
    if (!effectiveReads.nextRequestTime) return 0;
    return Math.max(0, effectiveReads.nextRequestTime - nowSeconds);
  }, [effectiveReads.nextRequestTime, nowSeconds]);

  const currentUserCountdownSeconds = useMemo(() => {
    if (!currentUserReads.nextRequestTime) return 0;
    return Math.max(0, currentUserReads.nextRequestTime - nowSeconds);
  }, [currentUserReads.nextRequestTime, nowSeconds]);

  useEffect(() => {
    void refreshGlobalReads();
  }, [refreshGlobalReads]);

  useEffect(() => {
    if (!effectiveUser || !isLikelyAddress(effectiveUser)) return;
    void refreshUserReads(effectiveUser);
  }, [effectiveUser, refreshUserReads]);

  const handleConnectWallet = () => {
    open();
  };

  const handleRequestTokens = async () => {
    setTxMessage('');
    try {
      await requestTokens();
      if (address) {
        await refreshUserReads(address);
      }
      setTxMessage('requestTokens successful.');
    } catch {
      setTxMessage('requestTokens failed.');
    }
  };

  const handleMint = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTxMessage('');

    if (!isLikelyAddress(mintTo) || Number(mintAmount) <= 0) {
      setTxMessage('Mint form invalid.');
      return;
    }

    try {
      await mintTokens(mintTo, mintAmount);
      await refreshUserReads(mintTo);
      setTxMessage('mint successful.');
    } catch {
      setTxMessage('mint failed.');
    }
  };

  const handleTransfer = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTxMessage('');

    if (!isLikelyAddress(transferTo) || Number(transferAmount) <= 0) {
      setTxMessage('Transfer form invalid.');
      return;
    }

    try {
      await transferTokens(transferTo, transferAmount);
      if (address) {
        await refreshUserReads(address);
      }
      await refreshUserReads(transferTo);
      setTxMessage('transfer successful.');
    } catch {
      setTxMessage('transfer failed.');
    }
  };

  return (
    <main>
      <button onClick={handleConnectWallet} style={{ width: '25%' }}>
        {address ? formatAddress(address) : 'Connect Wallet'}
      </button>

      <div className="card">
        <h1>Ken Faucet Integrated UI</h1>
        <p className="subtitle">Contract: {contractAddress}</p>

        <div className="stack">
          <label htmlFor="targetUser">Lookup user address (optional)</label>
          <input
            id="targetUser"
            value={targetUser}
            onChange={(e) => setTargetUser(e.target.value)}
            placeholder={address ?? '0x...'}
          />
        </div>

        <div className="status">
          <p>
            Read 1 `name`: <strong>{globalReads.name}</strong>
          </p>
          <p>
            Read 2 `symbol`: <strong>{globalReads.symbol}</strong>
          </p>
          <p>
            Read 3 `REQUEST_AMOUNT`: <strong>{globalReads.requestAmount}</strong>
          </p>
          <p>
            Read 4 `REQUEST_COOLDOWN`: <strong>{globalReads.requestCooldown} sec</strong>
          </p>
          <p>
            Read 5 `owner`: <strong>{globalReads.owner}</strong>
          </p>
          <p>
            Extra reads `cap/totalSupply`: <strong>{globalReads.cap}</strong> / <strong>{globalReads.totalSupply}</strong>
          </p>
          <p>
            User reads `balance/lastRequestTime`: <strong>{effectiveReads.balance}</strong> / <strong>{effectiveReads.lastRequestTime}</strong>
          </p>

          {effectiveUser && isLikelyAddress(effectiveUser) && countdownSeconds > 0 && (
            <>
              <p className="warn">Retry in {formatDuration(countdownSeconds)}</p>
              <p className="meta">Next request time: {formatDateTime(effectiveReads.nextRequestTime)}</p>
            </>
          )}

          {effectiveUser && isLikelyAddress(effectiveUser) && countdownSeconds === 0 && (
            <p className="ok">Eligible now for requestTokens.</p>
          )}

          {isReading && <p>Reading contract...</p>}
          {isWriting && <p>Waiting for transaction confirmation...</p>}
          {txMessage && <p>{txMessage}</p>}
          {error && <p className="warn">{error}</p>}
        </div>

        <div className="stack" style={{ marginTop: 18 }}>
          <button type="button" onClick={handleRequestTokens} disabled={!address || currentUserCountdownSeconds > 0 || isWriting}>
            requestTokens()
          </button>
        </div>
      </div>

      <div className="card">
        <h2>mint(address to, uint256 amount)</h2>
        <form onSubmit={handleMint} className="stack">
          <input
            value={mintTo}
            onChange={(e) => setMintTo(e.target.value)}
            placeholder="Recipient address"
          />
          <input
            value={mintAmount}
            onChange={(e) => setMintAmount(e.target.value)}
            placeholder="Amount in token units"
          />
          <button type="submit" disabled={!address || isWriting}>
            mint()
          </button>
        </form>
      </div>

      <div className="card">
        <h2>transfer(address to, uint256 amount)</h2>
        <form onSubmit={handleTransfer} className="stack">
          <input
            value={transferTo}
            onChange={(e) => setTransferTo(e.target.value)}
            placeholder="Recipient address"
          />
          <input
            value={transferAmount}
            onChange={(e) => setTransferAmount(e.target.value)}
            placeholder="Amount in token units"
          />
          <button type="submit" disabled={!address || isWriting}>
            transfer()
          </button>
        </form>
      </div>
    </main>
  );
}
