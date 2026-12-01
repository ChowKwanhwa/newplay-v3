// Shared HTTP and crypto helpers for the game service.
export const BASE = '/api/game/v1';

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      ...headers,
    },
  });

export const PRIVATE = { 'Cache-Control': 'private, no-store, max-age=0', Vary: 'Cookie, Origin' };

export const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

export const randomHex = (n: number) => hex(crypto.getRandomValues(new Uint8Array(n)));

export async function digest(text: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return hex(new Uint8Array(bytes));
}

const keyCache = new Map<string, Promise<CryptoKey>>();
function hmacKey(secret: string) {
  let key = keyCache.get(secret);
  if (!key) {
    key = crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    keyCache.set(secret, key);
  }
  return key;
}

export async function hmacBytes(secret: string, text: string) {
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), new TextEncoder().encode(text));
  return new Uint8Array(sig);
}

export const hmac = async (secret: string, text: string) => hex(await hmacBytes(secret, text));

/** Constant-time comparison of two equal-length hex strings. */
export function sameHex(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export type HttpError = { status: number };

/** Reads a JSON object body with a byte limit. Throws {status} on bad input. */
export async function body(req: Request, limit: number): Promise<Record<string, unknown>> {
  if (req.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') throw { status: 415 } as HttpError;
  const reader = req.body?.getReader();
  if (!reader) throw { status: 400 } as HttpError;
  let total = 0;
  const chunks: Uint8Array[] = [];
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    if (total > limit) {
      await reader.cancel();
      throw { status: 413 } as HttpError;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let p = 0;
  for (const c of chunks) {
    bytes.set(c, p);
    p += c.length;
  }
  let result: unknown;
  try {
    result = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    throw { status: 400 } as HttpError;
  }
  if (!result || typeof result !== 'object' || Array.isArray(result)) throw { status: 400 } as HttpError;
  return result as Record<string, unknown>;
}

/** True when the object has exactly the required keys plus any of the optional ones. */
export function keys(data: Record<string, unknown>, required: string[], optional: string[] = []) {
  const present = Object.keys(data);
  return required.every((k) => present.includes(k)) && present.every((k) => required.includes(k) || optional.includes(k));
}

export const exact = (data: Record<string, unknown>, required: string[]) => keys(data, required);
