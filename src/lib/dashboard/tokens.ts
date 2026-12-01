import crypto from "crypto";
import { deflateSync, inflateSync } from "zlib";
import { api } from "../../../convex/_generated/api";
import { compactDashboardPayload } from "@/lib/dashboard/compact-payload";
import { getConvexClient } from "@/lib/data/convex-client";
import type { DashboardPayload } from "@/lib/data/types";

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const TOKEN_VERSION = 2;
/** Keep full URL under Telegram's 4096 char limit (base URL + path + token) */
const MAX_TOKEN_LENGTH = 3600;
const SHORT_TOKEN_BYTES = 9;
const MAX_SHORT_TOKEN_ATTEMPTS = 3;

interface TokenEnvelope {
  v: number;
  exp: number;
  payload: DashboardPayload;
}

function getSigningSecret(): string {
  const secret =
    process.env.BEAT_DASHBOARD_SECRET ??
    // Legacy name, still honoured so existing deployments keep working.
    process.env.PULSE_DASHBOARD_SECRET ??
    process.env.TELEGRAM_BOT_TOKEN ??
    process.env.OPENAI_API_KEY;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Dashboard token signing requires BEAT_DASHBOARD_SECRET, TELEGRAM_BOT_TOKEN, or OPENAI_API_KEY",
      );
    }
    return "beat-local-dev-secret";
  }
  return secret;
}

function sign(data: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(data)
    .digest("base64url");
}

function verifySignature(data: string, signature: string): boolean {
  const expected = sign(data);
  if (expected.length !== signature.length) return false;
  return crypto.timingSafeEqual(
    Buffer.from(expected),
    Buffer.from(signature),
  );
}

function generateShortTokenId(): string {
  return crypto.randomBytes(SHORT_TOKEN_BYTES).toString("base64url");
}

/** Stateless tokens always contain a signature segment separated by `.` */
export function isStatelessDashboardToken(token: string): boolean {
  return token.includes(".");
}

function encodeStatelessToken(payload: DashboardPayload): string {
  const envelope: TokenEnvelope = {
    v: TOKEN_VERSION,
    exp: Date.now() + TOKEN_TTL_MS,
    payload,
  };

  const compressed = deflateSync(Buffer.from(JSON.stringify(envelope), "utf-8"));
  const data = compressed.toString("base64url");
  const signature = sign(data);
  return `${data}.${signature}`;
}

function decodeStatelessToken(token: string): DashboardPayload | null {
  const dotIndex = token.indexOf(".");
  if (dotIndex === -1) return null;

  const data = token.slice(0, dotIndex);
  const signature = token.slice(dotIndex + 1);
  if (!data || !signature) return null;
  if (!verifySignature(data, signature)) return null;

  try {
    const inflated = inflateSync(Buffer.from(data, "base64url"));
    const envelope = JSON.parse(inflated.toString("utf-8")) as TokenEnvelope;

    if (envelope.v !== TOKEN_VERSION) return null;
    if (envelope.exp <= Date.now()) return null;
    return envelope.payload;
  } catch {
    return null;
  }
}

function buildTokenWithCompaction(payload: DashboardPayload): string {
  const tiers = [
    compactDashboardPayload(payload),
    compactDashboardPayload(payload, {
      maxChartPoints: 8,
      maxTableRows: 8,
    }),
    compactDashboardPayload(payload, {
      maxCharts: 1,
      maxChartPoints: 6,
      maxTableRows: 6,
      maxMetrics: 4,
    }),
    compactDashboardPayload(payload, {
      maxCharts: 1,
      maxChartPoints: 5,
      maxTables: 0,
      maxMetrics: 3,
    }),
  ];

  for (const compacted of tiers) {
    const token = encodeStatelessToken(compacted);
    if (token.length <= MAX_TOKEN_LENGTH) {
      return token;
    }
  }

  return encodeStatelessToken(
    compactDashboardPayload(payload, {
      maxCharts: 1,
      maxChartPoints: 4,
      maxTables: 0,
      maxMetrics: 2,
    }),
  );
}

async function createStoredDashboardToken(
  payload: DashboardPayload,
): Promise<string | null> {
  const convex = getConvexClient();
  if (!convex) return null;

  const compacted = compactDashboardPayload(payload);
  const payloadJson = JSON.stringify(compacted);
  const expiresAt = Date.now() + TOKEN_TTL_MS;

  for (let attempt = 0; attempt < MAX_SHORT_TOKEN_ATTEMPTS; attempt++) {
    const tokenId = generateShortTokenId();
    try {
      await convex.mutation(api.dashboardLinks.store, {
        tokenId,
        payloadJson,
        expiresAt,
      });
      return tokenId;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Dashboard store failed";
      if (!message.includes("collision") || attempt === MAX_SHORT_TOKEN_ATTEMPTS - 1) {
        console.warn("Convex dashboard token store failed:", message);
        return null;
      }
    }
  }

  return null;
}

async function resolveStoredDashboardToken(
  tokenId: string,
): Promise<DashboardPayload | null> {
  const convex = getConvexClient();
  if (!convex) return null;

  try {
    const row = await convex.query(api.dashboardLinks.getByTokenId, { tokenId });
    if (!row) return null;
    return JSON.parse(row.payloadJson) as DashboardPayload;
  } catch {
    return null;
  }
}

export function getAppBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ?? "http://localhost:3000"
  );
}

/** Short path for Telegram-friendly dashboard links. */
export function buildDashboardUrl(token: string): string {
  return `${getAppBaseUrl()}/d/${token}`;
}

/**
 * Prefer a short Convex-backed token (~12 chars). Falls back to stateless
 * compressed+HMAC tokens when Convex is unavailable.
 */
export async function createDashboardToken(
  payload: DashboardPayload,
): Promise<string> {
  const stored = await createStoredDashboardToken(payload);
  if (stored) return stored;
  return buildTokenWithCompaction(payload);
}

/** Resolve short stored tokens or legacy stateless tokens. */
export async function resolveDashboardToken(
  token: string,
): Promise<DashboardPayload | null> {
  if (isStatelessDashboardToken(token)) {
    return decodeStatelessToken(token);
  }
  return resolveStoredDashboardToken(token);
}

/** @deprecated Use resolveDashboardToken for async resolution. */
export function getDashboardToken(token: string): DashboardPayload | null {
  if (!isStatelessDashboardToken(token)) return null;
  return decodeStatelessToken(token);
}
