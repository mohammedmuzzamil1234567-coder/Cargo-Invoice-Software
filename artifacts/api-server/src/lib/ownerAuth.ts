import crypto from "node:crypto";

export const OWNER_USER_ID = "owner:muzz";
export const SESSION_COOKIE_NAME = "qafila_session";
export const SESSION_TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

const DEFAULT_OWNER_USERNAME = "Muzz";
// Salted scrypt hash stored server-side only (never exposed to the browser)
const DEFAULT_OWNER_PASSWORD_HASH =
  "scrypt:a79f035a7a9d4e1c7b5f27563e2358f8:e65bd97707e828904f384cf4be304af38a57025f24914226e10ff3af1a20775bc41988f71153b89e6dee039eaf1c22a4e3ab77d5ef1a52c70701f8d2ff8c6824";

export function getOwnerUsername(): string {
  return process.env.OWNER_USERNAME?.trim() || DEFAULT_OWNER_USERNAME;
}

function getOwnerPasswordHash(): string {
  return process.env.OWNER_PASSWORD_HASH?.trim() || DEFAULT_OWNER_PASSWORD_HASH;
}

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret) return secret;
  return crypto
    .createHash("sha256")
    .update(`qafila-session-fallback:${getOwnerPasswordHash()}`)
    .digest("hex");
}

function verifyScryptHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;
  const [, salt, expectedHex] = parts;
  const expected = Buffer.from(expectedHex, "hex");
  const derived = crypto.scryptSync(password, salt, expected.length);
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function verifyOwnerCredentials(
  username: string,
  password: string,
): boolean {
  const expectedUsername = getOwnerUsername();
  const normalizedInput = username.trim().toLowerCase();
  const normalizedExpected = expectedUsername.toLowerCase();
  const usernameMatches = normalizedInput === normalizedExpected;
  // Always run scrypt so response timing does not leak username validity
  const passwordMatches = verifyScryptHash(password, getOwnerPasswordHash());
  return usernameMatches && passwordMatches;
}

interface SessionPayload {
  uid: string;
  usr: string;
  exp: number;
}

export function createSessionToken(username: string): string {
  const payload: SessionPayload = {
    uid: OWNER_USER_ID,
    usr: username,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(
  token: string | undefined,
): { userId: string; username: string } | null {
  if (!token || typeof token !== "string") return null;
  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0) return null;

  const encodedPayload = token.slice(0, dotIndex);
  const providedSig = token.slice(dotIndex + 1);
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(encodedPayload)
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    ) as Partial<SessionPayload>;
    if (
      payload.uid !== OWNER_USER_ID ||
      typeof payload.usr !== "string" ||
      typeof payload.exp !== "number" ||
      payload.exp <= Date.now()
    ) {
      return null;
    }
    return { userId: payload.uid, username: payload.usr };
  } catch {
    return null;
  }
}

// ── Sliding-window login attempt throttling ──────────────────────────────────
const MAX_FAILED_ATTEMPTS = 5;
const THROTTLE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const failedAttemptsByKey = new Map<string, number[]>();

function pruneAttempts(key: string, now: number): number[] {
  const existing = failedAttemptsByKey.get(key) ?? [];
  const recent = existing.filter((ts) => now - ts < THROTTLE_WINDOW_MS);
  if (recent.length === 0) {
    failedAttemptsByKey.delete(key);
  } else {
    failedAttemptsByKey.set(key, recent);
  }
  return recent;
}

export function checkLoginThrottle(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const recent = pruneAttempts(key, now);
  if (recent.length >= MAX_FAILED_ATTEMPTS) {
    const oldest = recent[0];
    const retryAfterMs = Math.max(1000, THROTTLE_WINDOW_MS - (now - oldest));
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordLoginFailure(key: string): void {
  const now = Date.now();
  const recent = pruneAttempts(key, now);
  recent.push(now);
  failedAttemptsByKey.set(key, recent);
  // Bound map size if many unique IPs probe the endpoint
  if (failedAttemptsByKey.size > 1000) {
    for (const entryKey of failedAttemptsByKey.keys()) {
      pruneAttempts(entryKey, now);
      if (failedAttemptsByKey.size <= 500) break;
    }
  }
}

export function clearLoginFailures(key: string): void {
  failedAttemptsByKey.delete(key);
}
