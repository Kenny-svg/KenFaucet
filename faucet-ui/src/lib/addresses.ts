export function normalizeUser(user: string): string {
  return user.trim().toLowerCase();
}

export function isLikelyAddress(user: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(user.trim());
}

export function shortAddress(address: string): string {
  if (address.length < 12) return address;
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}
