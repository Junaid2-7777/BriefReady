import { createHmac, randomBytes } from 'node:crypto';
import { isIP, SocketAddress } from 'node:net';

const WINDOW_MS = 60_000;

function normalizedAddress(address: string | undefined): string {
  if (!address) return 'unknown-client';
  const version = isIP(address);
  if (version === 4) return address;
  if (version !== 6) return 'unknown-client';

  const canonical = new SocketAddress({ address, family: 'ipv6' }).address;
  if (canonical.startsWith('::ffff:')) {
    const mapped = canonical.slice(7);
    if (isIP(mapped) === 4) return mapped;
  }
  return canonical;
}

export function createReviewLimiter(instanceLimit: number, clientLimit: number) {
  const key = randomBytes(32);
  const starts: { at: number; client: string | null }[] = [];
  const clientCounts = new Map<string, number>();

  return function reserve(peer: { address?: string } | null, now: number):
    { scope: 'client' | 'instance'; retryAfter: number } | null {
    while (starts[0] && starts[0].at <= now - WINDOW_MS) {
      const { client } = starts.shift()!;
      if (client === null) continue;
      const remaining = clientCounts.get(client)! - 1;
      if (remaining === 0) clientCounts.delete(client);
      else clientCounts.set(client, remaining);
    }

    // An internal repair counts as another provider start, but is part of the same client review.
    const client = peer === null ? null : createHmac('sha256', key).update(normalizedAddress(peer.address)).digest('base64url');
    const count = client === null ? 0 : clientCounts.get(client) ?? 0;
    const secondsUntilExpiry = (at: number) => Math.max(1, Math.ceil((at + WINDOW_MS - now) / 1_000));
    if (count >= clientLimit) {
      const oldestForClient = starts.find((entry) => entry.client === client)!;
      return { scope: 'client', retryAfter: secondsUntilExpiry(oldestForClient.at) };
    }
    if (starts.length >= instanceLimit) {
      return { scope: 'instance', retryAfter: secondsUntilExpiry(starts[0]!.at) };
    }

    // Only accepted starts allocate a slot, so address state shares the instance's hard bound.
    starts.push({ at: now, client });
    if (client !== null) clientCounts.set(client, count + 1);
    return null;
  };
}
