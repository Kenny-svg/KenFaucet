export function secondsLeft(nextAllowedAt: number, nowSeconds: number): number {
  return Math.max(0, nextAllowedAt - nowSeconds);
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  return `${hours}hours ${mins}mins ${secs}secs`;
}

export function formatDateTime(unixSeconds: number): string {
  return new Date(unixSeconds * 1000).toLocaleString();
}
