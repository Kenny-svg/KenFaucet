import { useEffect, useMemo, useState } from 'react';
import { REQUEST_COOLDOWN_SECONDS, STORAGE_KEY } from '../lib/constants';
import { normalizeUser } from '../lib/addresses';

export type LastRequestByUser = Record<string, number>;

function readStorage(): LastRequestByUser {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as LastRequestByUser;
    return parsed ?? {};
  } catch {
    return {};
  }
}

export function usePerUserCooldown(activeUser: string, nowMs: number) {
  const [lastRequestByUser, setLastRequestByUser] = useState<LastRequestByUser>(() => readStorage());

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lastRequestByUser));
  }, [lastRequestByUser]);

  const normalizedUser = normalizeUser(activeUser);
  const nowSeconds = Math.floor(nowMs / 1000);

  const lastRequestAt = useMemo(() => {
    return lastRequestByUser[normalizedUser] ?? 0;
  }, [lastRequestByUser, normalizedUser]);

  const nextAllowedAt = lastRequestAt === 0 ? 0 : lastRequestAt + REQUEST_COOLDOWN_SECONDS;
  const cooldownSecondsLeft = nextAllowedAt > nowSeconds ? nextAllowedAt - nowSeconds : 0;
  const canRequest = normalizedUser.length > 0 && cooldownSecondsLeft === 0;

  const markRequestForActiveUser = () => {
    if (!normalizedUser) return;

    setLastRequestByUser((prev) => ({
      ...prev,
      [normalizedUser]: nowSeconds
    }));
  };

  return {
    normalizedUser,
    lastRequestAt,
    nextAllowedAt,
    cooldownSecondsLeft,
    canRequest,
    markRequestForActiveUser
  };
}
