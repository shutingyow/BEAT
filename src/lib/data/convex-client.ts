import { ConvexHttpClient } from "convex/browser";

let cachedClient: ConvexHttpClient | null | undefined;

function resolveConvexUrl(): string | null {
  const raw =
    process.env.CONVEX_URL ??
    process.env.NEXT_PUBLIC_CONVEX_URL ??
    null;
  if (!raw) return null;
  return raw.replace(/\/$/, "");
}

export function getConvexClient(): ConvexHttpClient | null {
  if (cachedClient !== undefined) return cachedClient;

  const url = resolveConvexUrl();
  if (!url) {
    cachedClient = null;
    return cachedClient;
  }

  cachedClient = new ConvexHttpClient(url);
  return cachedClient;
}

export function hasConvexClient(): boolean {
  return getConvexClient() !== null;
}
