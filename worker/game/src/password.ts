// Nickname + password accounts. No email is attached, so a forgotten password cannot be reset.
// Hashes use PBKDF2-SHA256 at the Workers maximum of 100k iterations with a per-user salt.
import { registrationCoin } from './coins';
import { PRIVATE, digest, hex, json, sameHex } from './http';
import { POLICY, avatarFor, normalizeNickname, startSession, validNickname, type Ctx, type Env } from './auth';

const ITERATIONS = 100_000;
const SCHEME = 'pbkdf2-sha256';
const MIN_LEN = 8;
const MAX_LEN = 64;
const FAIL_WINDOW_MIN = 15; // minutes
const MAX_FAILS = 10; // per nickname per window
const SIGNUP_WINDOW_MIN = 60;
const MAX_SIGNUPS = 5; // per IP per window

/** Placeholder stored in user.email (NOT NULL UNIQUE). Has no "@", so it never matches a real address. */
export const passwordEmail = (userId: string) => 'pw:' + userId;
export const isPasswordAccount = (email: string) => email.startsWith('pw:');

export function validPassword(p: unknown, nicknameKey = ''): p is string {
  if (typeof p !== 'string') return false;
  const len = [...p].length;
  return len >= MIN_LEN && len <= MAX_LEN && p.trim() === p && p.toLowerCase() !== nicknameKey;
}

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return hex(new Uint8Array(bits));
}

const fromHex = (s: string) => new Uint8Array((s.match(/../g) ?? []).map((b) => parseInt(b, 16)));

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `${SCHEME}$${ITERATIONS}$${hex(salt)}$${await derive(password, salt, ITERATIONS)}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, iter, salt, hash] = stored.split('$');
  const iterations = Number(iter);
  if (scheme !== SCHEME || !Number.isSafeInteger(iterations) || iterations < 1 || iterations > ITERATIONS || !salt || !hash) return false;
  return sameHex(await derive(password, fromHex(salt), iterations), hash);
}

// A fixed hash to compare against when the nickname does not exist, so both paths cost the same.
const DUMMY = `${SCHEME}$${ITERATIONS}$${'00'.repeat(16)}$${'00'.repeat(32)}`;

/** Counts one hit in a fixed window; returns the count after the hit. Windows use minute numbers so service.ts cleanup applies. */
async function hit(env: Env, id: string, windowMin: number) {
  const window = Math.floor(Date.now() / 60000 / windowMin) * windowMin;
  const r = await env.GAME_DB.prepare(
    'INSERT INTO rate_limit(id,window,count) VALUES(?,?,1) ON CONFLICT(id,window) DO UPDATE SET count=count+1 RETURNING count',
  )
    .bind(id, window)
    .first();
  return Number(r?.count) || 0;
}

async function count(env: Env, id: string, windowMin: number) {
  const window = Math.floor(Date.now() / 60000 / windowMin) * windowMin;
  const r = await env.GAME_DB.prepare('SELECT count FROM rate_limit WHERE id=? AND window=?').bind(id, window).first();
  return Number(r?.count) || 0;
}

const failKey = (env: Env, key: string) => digest(env.GAME_RATE_SECRET + '\npassword-fail-v1\n' + key);
const ipKey = (ctx: Ctx) => {
  const ip = ctx.req.headers.get('CF-Connecting-IP') || (ctx.dev ? 'local' : '');
  return ip ? digest(ctx.env.GAME_RATE_SECRET + '\npassword-signup-v1\n' + ip) : null;
};

export async function passwordSignup(ctx: Ctx, data: Record<string, unknown>) {
  const { env } = ctx;
  const db = env.GAME_DB;
  if (data.adultConfirmed !== true || data.policyVersion !== POLICY) return json({ error: 'invalid_request' }, 400);
  const key = normalizeNickname(data.nickname);
  if (!validNickname(key)) return json({ error: 'invalid_nickname' }, 400);
  if (!validPassword(data.password, key)) return json({ error: 'invalid_password' }, 400);
  const ip = await ipKey(ctx);
  if (!ip) return json({ error: 'rate_limited' }, 429);
  if ((await hit(env, ip, SIGNUP_WINDOW_MIN)) > MAX_SIGNUPS) return json({ error: 'rate_limited', retryAfter: 3600 }, 429);
  if (await db.prepare('SELECT 1 AS present FROM user WHERE nicknameKey=?').bind(key).first()) {
    return json({ error: 'nickname_taken' }, 409);
  }
  const uid = crypto.randomUUID();
  const nickname = (data.nickname as string).trim();
  const now = Date.now();
  try {
    await db.batch([
      db
        .prepare('INSERT INTO user(id,name,nicknameKey,email,createdAt,adultConfirmedAt,acceptedPolicyVersion) VALUES(?,?,?,?,?,?,?)')
        .bind(uid, nickname, key, passwordEmail(uid), now, now, POLICY),
      db.prepare('INSERT INTO account(id,userId,providerId,accountId) VALUES(?,?,?,?)').bind(crypto.randomUUID(), uid, 'password', uid),
      db.prepare('INSERT INTO password_credential(userId,hash,updatedAt) VALUES(?,?,?)').bind(uid, await hashPassword(data.password), now),
      db.prepare('INSERT INTO public_profile(userId,nickname,avatarId,updatedAt) VALUES(?,?,?,?)').bind(uid, nickname, await avatarFor(env, uid), now),
      registrationCoin(db, uid, now),
    ]);
  } catch {
    // UNIQUE(nicknameKey) lost a race with another sign-up or rename.
    return json({ error: 'nickname_taken' }, 409);
  }
  return startSession(env, uid, nickname, passwordEmail(uid));
}

export async function passwordLogin(ctx: Ctx, data: Record<string, unknown>) {
  const { env } = ctx;
  const key = normalizeNickname(data.nickname);
  if (!validNickname(key) || typeof data.password !== 'string' || data.password.length > MAX_LEN * 4) {
    return json({ error: 'login_invalid' }, 400);
  }
  const fails = await failKey(env, key);
  if ((await count(env, fails, FAIL_WINDOW_MIN)) >= MAX_FAILS) {
    return json({ error: 'login_locked', retryAfter: FAIL_WINDOW_MIN * 60 }, 429, PRIVATE);
  }
  const row = await env.GAME_DB.prepare(
    'SELECT u.id,u.name,u.email,p.hash FROM user u JOIN password_credential p ON p.userId=u.id WHERE u.nicknameKey=?',
  )
    .bind(key)
    .first();
  const ok = await verifyPassword(data.password, row?.hash ?? DUMMY);
  if (!row || !ok) {
    await hit(env, fails, FAIL_WINDOW_MIN);
    return json({ error: 'login_invalid' }, 400, PRIVATE);
  }
  return startSession(env, row.id, row.name, row.email);
}

/** Password check for sensitive actions on a signed-in password account (account deletion). */
export async function checkOwnPassword(env: Env, userId: string, password: unknown) {
  if (typeof password !== 'string' || password.length > MAX_LEN * 4) return false;
  const fails = await failKey(env, 'user:' + userId);
  if ((await count(env, fails, FAIL_WINDOW_MIN)) >= MAX_FAILS) return false;
  const row = await env.GAME_DB.prepare('SELECT hash FROM password_credential WHERE userId=?').bind(userId).first();
  const ok = !!row && (await verifyPassword(password, row.hash));
  if (!ok) await hit(env, fails, FAIL_WINDOW_MIN);
  return ok;
}
