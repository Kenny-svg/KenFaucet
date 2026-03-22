import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useAppKit, useAppKitAccount } from '@reown/appkit/react';
import './connection';
import { formatAddress } from './util';
import { isLikelyAddress, normalizeUser } from './lib/addresses';
import { useNow } from './hooks/useNow';
import { formatDateTime, formatDuration } from './lib/time';
import { useKenFaucetContract } from './hooks/useContract';

function formatNumber(value: string): string {
  const parsed = Number(value);
  if (Number.isNaN(parsed)) return value;
  return parsed.toLocaleString(undefined, { maximumFractionDigits: 4 });
}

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

  const handleRefresh = () => {
    void refreshGlobalReads();
    if (effectiveUser && isLikelyAddress(effectiveUser)) {
      void refreshUserReads(effectiveUser);
    }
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
    <main className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">Ken Ecosystem</p>
          <h1>Ken Faucet</h1>
          <p className="subtitle">Secure token faucet with per-user on-chain cooldown tracking.</p>
        </div>

        <button className="connect-btn" onClick={handleConnectWallet}>
          {address ? formatAddress(address) : 'Connect Wallet'}
        </button>
      </header>

      <section className="panel">
        <div className="stats-grid">
          <article className="stat-card">
            <p>Token</p>
            <strong>
              {globalReads.name} ({globalReads.symbol})
            </strong>
          </article>
          <article className="stat-card">
            <p>Request Amount</p>
            <strong>{formatNumber(globalReads.requestAmount)}</strong>
          </article>
          <article className="stat-card">
            <p>Cooldown</p>
            <strong>{Math.floor(globalReads.requestCooldown / 3600)} hours</strong>
          </article>
          <article className="stat-card">
            <p>Total Supply / Cap</p>
            <strong>
              {formatNumber(globalReads.totalSupply)} / {formatNumber(globalReads.cap)}
            </strong>
          </article>
        </div>

        <div className="lookup-row">
          <label htmlFor="targetUser">Lookup User</label>
          <div className="row-inline">
            <input
              id="targetUser"
              value={targetUser}
              onChange={(e) => setTargetUser(e.target.value)}
              placeholder={address ?? '0x...'}
            />
            <button type="button" onClick={handleRefresh} className="secondary-btn">
              Refresh
            </button>
          </div>
        </div>

        <div className="cooldown-box">
          {effectiveUser && isLikelyAddress(effectiveUser) && countdownSeconds > 0 && (
            <>
              <p className="warn">Retry in {formatDuration(countdownSeconds)}</p>
              <p className="meta">Next request: {formatDateTime(effectiveReads.nextRequestTime)}</p>
            </>
          )}

          {effectiveUser && isLikelyAddress(effectiveUser) && countdownSeconds === 0 && (
            <p className="ok">Eligible now to claim faucet tokens.</p>
          )}

          {!effectiveUser && <p className="meta">Connect a wallet or enter an address to view user cooldown.</p>}
        </div>

        <div className="read-row">
          <span>Owner: {globalReads.owner !== '-' ? formatAddress(globalReads.owner) : '-'}</span>
          <span>User Balance: {formatNumber(effectiveReads.balance)}</span>
          <span>Last Request: {effectiveReads.lastRequestTime || 0}</span>
          <span>Contract: {formatAddress(contractAddress)}</span>
        </div>
      </section>

      <section className="panel actions-grid">
        <article className="action-card">
          <h2>Request Tokens</h2>
          <p className="meta">Claim faucet tokens to your connected wallet.</p>
          <button
            type="button"
            onClick={handleRequestTokens}
            disabled={!address || currentUserCountdownSeconds > 0 || isWriting}
          >
            Claim Faucet Tokens
          </button>
        </article>

        <article className="action-card">
          <h2>Mint Tokens</h2>
          <p className="meta">Owner-only: mint tokens to a recipient wallet.</p>
          <form onSubmit={handleMint} className="stack">
            <input
              value={mintTo}
              onChange={(e) => setMintTo(e.target.value)}
              placeholder="Recipient address"
            />
            <input
              value={mintAmount}
              onChange={(e) => setMintAmount(e.target.value)}
              placeholder="Amount"
            />
            <button type="submit" disabled={!address || isWriting}>
              Mint Tokens
            </button>
          </form>
        </article>

        <article className="action-card">
          <h2>Transfer Tokens</h2>
          <p className="meta">Send tokens from your connected wallet to another wallet.</p>
          <form onSubmit={handleTransfer} className="stack">
            <input
              value={transferTo}
              onChange={(e) => setTransferTo(e.target.value)}
              placeholder="Recipient address"
            />
            <input
              value={transferAmount}
              onChange={(e) => setTransferAmount(e.target.value)}
              placeholder="Amount"
            />
            <button type="submit" disabled={!address || isWriting}>
              Send Tokens
            </button>
          </form>
        </article>
      </section>

      <section className="panel feedback-panel">
        {isReading && <p>Reading contract data...</p>}
        {isWriting && <p>Waiting for transaction confirmation...</p>}
        {txMessage && <p>{txMessage}</p>}
        {error && <p className="warn">{error}</p>}
      </section>
    </main>
  );
}
