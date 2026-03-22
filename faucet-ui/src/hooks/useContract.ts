import { useCallback, useMemo, useState } from 'react';
import { Contract, formatUnits, parseUnits } from 'ethers';
import { useAppKitAccount } from '@reown/appkit/react';
import { KEN_FAUCET_ABI } from '../ABI/KenFaucet';
import { KEN_FAUCET_ADDRESS } from '../constants/contract';
import useRunners from './useRunner';
import { normalizeUser } from '../lib/addresses';

type GlobalReads = {
  name: string;
  symbol: string;
  decimals: number;
  owner: string;
  requestAmount: string;
  requestCooldown: number;
  cap: string;
  totalSupply: string;
};

type UserReads = {
  balance: string;
  lastRequestTime: number;
  nextRequestTime: number;
  timeLeft: number;
  canRequest: boolean;
};

const DEFAULT_GLOBAL_READS: GlobalReads = {
  name: '-',
  symbol: '-',
  decimals: 18,
  owner: '-',
  requestAmount: '0',
  requestCooldown: 24 * 60 * 60,
  cap: '0',
  totalSupply: '0'
};

const DEFAULT_USER_READS: UserReads = {
  balance: '0',
  lastRequestTime: 0,
  nextRequestTime: 0,
  timeLeft: 0,
  canRequest: true
};

export function useKenFaucetContract() {
  const { signer, readOnlyProvider } = useRunners();
  const { address } = useAppKitAccount();

  const [globalReads, setGlobalReads] = useState<GlobalReads>(DEFAULT_GLOBAL_READS);
  const [userReadsByAddress, setUserReadsByAddress] = useState<Record<string, UserReads>>({});
  const [isReading, setIsReading] = useState(false);
  const [isWriting, setIsWriting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const readContract = useMemo(() => {
    if (!readOnlyProvider) return null;
    return new Contract(KEN_FAUCET_ADDRESS, KEN_FAUCET_ABI, readOnlyProvider);
  }, [readOnlyProvider]);

  const writeContract = useMemo(() => {
    if (!signer) return null;
    return new Contract(KEN_FAUCET_ADDRESS, KEN_FAUCET_ABI, signer);
  }, [signer]);

  const refreshGlobalReads = useCallback(async () => {
    if (!readContract) return;
    setIsReading(true);
    setError(null);

    try {
      const [
        name,
        symbol,
        decimals,
        owner,
        requestAmount,
        requestCooldown,
        cap,
        totalSupply
      ] = await Promise.all([
        readContract.name(),
        readContract.symbol(),
        readContract.decimals(),
        readContract.owner(),
        readContract.REQUEST_AMOUNT(),
        readContract.REQUEST_COOLDOWN(),
        readContract.cap(),
        readContract.totalSupply()
      ]);

      const d = Number(decimals);

      setGlobalReads({
        name,
        symbol,
        decimals: d,
        owner,
        requestAmount: formatUnits(requestAmount, d),
        requestCooldown: Number(requestCooldown),
        cap: formatUnits(cap, d),
        totalSupply: formatUnits(totalSupply, d)
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Failed to read contract data.';
      setError(message);
    } finally {
      setIsReading(false);
    }
  }, [readContract]);

  const refreshUserReads = useCallback(
    async (user: string) => {
      if (!readContract) return;
      const normalized = normalizeUser(user);
      if (!normalized) return;

      setIsReading(true);
      setError(null);

      try {
        const [balance, lastRequestTime, nextRequestTime, timeLeft, canRequest] = await Promise.all([
          readContract.balanceOf(normalized),
          readContract.lastRequestTime(normalized),
          readContract.nextRequestTime(normalized),
          readContract.timeLeft(normalized),
          readContract.faucetCanRequest(normalized)
        ]);

        setUserReadsByAddress((prev) => ({
          ...prev,
          [normalized]: {
            balance: formatUnits(balance, globalReads.decimals),
            lastRequestTime: Number(lastRequestTime),
            nextRequestTime: Number(nextRequestTime),
            timeLeft: Number(timeLeft),
            canRequest
          }
        }));
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Failed to read user data.';
        setError(message);
      } finally {
        setIsReading(false);
      }
    },
    [readContract, globalReads.decimals]
  );

  const requestTokens = useCallback(async () => {
    if (!writeContract || !address) {
      throw new Error('Connect wallet to request tokens.');
    }

    setIsWriting(true);
    setError(null);

    try {
      const tx = await writeContract.requestTokens();
      await tx.wait();

      await Promise.all([refreshGlobalReads(), refreshUserReads(address)]);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'requestTokens failed.';
      setError(message);
      throw e;
    } finally {
      setIsWriting(false);
    }
  }, [writeContract, address, refreshGlobalReads, refreshUserReads]);

  const mintTokens = useCallback(
    async (to: string, amount: string) => {
      if (!writeContract) {
        throw new Error('Connect wallet to mint tokens.');
      }

      setIsWriting(true);
      setError(null);

      try {
        const parsedAmount = parseUnits(amount, globalReads.decimals);
        const tx = await writeContract.mint(normalizeUser(to), parsedAmount);
        await tx.wait();

        await Promise.all([refreshGlobalReads(), refreshUserReads(to)]);
      } catch (e) {
        const message = e instanceof Error ? e.message : 'mint failed.';
        setError(message);
        throw e;
      } finally {
        setIsWriting(false);
      }
    },
    [writeContract, globalReads.decimals, refreshGlobalReads, refreshUserReads]
  );

  const transferTokens = useCallback(
    async (to: string, amount: string) => {
      if (!writeContract || !address) {
        throw new Error('Connect wallet to transfer tokens.');
      }

      setIsWriting(true);
      setError(null);

      try {
        const parsedAmount = parseUnits(amount, globalReads.decimals);
        const tx = await writeContract.transfer(normalizeUser(to), parsedAmount);
        await tx.wait();

        await Promise.all([refreshGlobalReads(), refreshUserReads(address), refreshUserReads(to)]);
      } catch (e) {
        const message = e instanceof Error ? e.message : 'transfer failed.';
        setError(message);
        throw e;
      } finally {
        setIsWriting(false);
      }
    },
    [writeContract, address, globalReads.decimals, refreshGlobalReads, refreshUserReads]
  );

  const currentUserReads = useMemo(() => {
    if (!address) return DEFAULT_USER_READS;
    return userReadsByAddress[normalizeUser(address)] ?? DEFAULT_USER_READS;
  }, [address, userReadsByAddress]);

  return {
    contractAddress: KEN_FAUCET_ADDRESS,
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
  };
}
