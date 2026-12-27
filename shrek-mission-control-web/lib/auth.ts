// Passcode session helpers. Uses Web Crypto only, so it runs in the proxy and in route handlers.
export const SESSION_COOKIE = "amv_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

const enc = new TextEncoder();

function toB64Url(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64Url(value: string): Uint8Array | null {
  try {
    const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((value.length + 3) % 4);
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

async function hmac(key: string, data: string): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, enc.encode(data)));
}

function safeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// Changing the passcode changes the signing key, which signs everyone out.
const signingKey = (secret: string, passcode: string) => `${secret}:${passcode}`;

export async function passcodeMatches(input: string, expected: string, secret: string): Promise<boolean> {
  // Compare fixed-length HMACs so timing doesn't depend on how much of the passcode was right.
  const [a, b] = await Promise.all([hmac(secret, `pc:${input}`), hmac(secret, `pc:${expected}`)]);
  return safeEqual(a, b);
}

export async function createSessionToken(secret: string, passcode: string): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payload = toB64Url(enc.encode(JSON.stringify({ exp, v: 1 })));
  const sig = toB64Url(await hmac(signingKey(secret, passcode), payload));
  return `${payload}.${sig}`;
}

export async function verifySessionToken(token: string, secret: string, passcode: string): Promise<boolean> {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const given = fromB64Url(sig);
  if (!given) return false;
  const expected = await hmac(signingKey(secret, passcode), payload);
  if (!safeEqual(given, expected)) return false;
  const raw = fromB64Url(payload);
  if (!raw) return false;
  try {
    const data = JSON.parse(new TextDecoder().decode(raw)) as { exp?: number };
    return typeof data.exp === "number" && data.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(value)));
  return Array.from(digest).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  return next;
}
