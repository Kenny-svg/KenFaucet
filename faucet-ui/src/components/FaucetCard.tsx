import { FormEvent } from 'react';
import { REQUEST_AMOUNT_TOKENS } from '../lib/constants';
import { formatDateTime, formatDuration } from '../lib/time';

type FaucetCardProps = {
  userInput: string;
  onUserInputChange: (value: string) => void;
  canRequest: boolean;
  cooldownSecondsLeft: number;
  nextAllowedAt: number;
  isValidAddress: boolean;
  onRequest: () => void;
};

export default function FaucetCard({
  userInput,
  onUserInputChange,
  canRequest,
  cooldownSecondsLeft,
  nextAllowedAt,
  isValidAddress,
  onRequest
}: FaucetCardProps) {
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isValidAddress) return;
    onRequest();
  };

  return (
    <div className="card">
      <h1>Ken Faucet</h1>
      <p className="subtitle">Request {REQUEST_AMOUNT_TOKENS.toLocaleString()} KEN every 24 hours.</p>

      <form onSubmit={onSubmit} className="stack">
        <label htmlFor="wallet">Wallet Address </label>
        <input
          id="wallet"
          value={userInput}
          onChange={(e) => onUserInputChange(e.target.value)}
          placeholder="0x..."
          autoComplete="off"
        />

        <button type="submit" disabled={!isValidAddress || !canRequest}>
          {canRequest ? 'Request Tokens (UI Mock)' : 'Cooldown Active'}
        </button>
      </form>

      <div className="status">
        {!isValidAddress && userInput.length > 0 && <p className="warn">Enter a valid EVM address.</p>}

        {isValidAddress && canRequest && (
          <p className="ok">Eligible now. User can request tokens.</p>
        )}

        {isValidAddress && !canRequest && cooldownSecondsLeft > 0 && (
          <>
            <p className="warn">Retry in {formatDuration(cooldownSecondsLeft)}</p>
            <p className="meta">Next request time: {formatDateTime(nextAllowedAt)}</p>
          </>
        )}
      </div>
    </div>
  );
}
