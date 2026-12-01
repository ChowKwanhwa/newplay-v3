// Email-code sign-in, sessions and account deletion.
import { registrationCoin } from './coins';
import { deletionRecorded, eraseUser, recordAndErase } from './deletion.mjs';
import { sendCode, type CodePurpose, type Locale } from './email';
import { PRIVATE, digest, hmac, json, randomHex, sameHex } from './http';
import { checkOwnPassword, isPasswordAccount } from './password';

export const POLICY = '2026-11-30-v1';
export const COOKIE = '__Host-np-session';
const SESSION_TTL = 604800; // seconds
const CODE_TTL = 600_000;
const SIGNUP_TTL = 1_800_000;
const MAX_ATTEMPTS = 5;
const RESEND_GAP = 60_000;
const HOURLY_CODES = 5;

export type Env = Record<string, any>;
export type Session = { sessionId: string; userId: string; name: string; email: string };
export type Ctx = { req: Request; env: Env; dev: boolean };

export const AVATAR_KEYS = Array.from({ length: 30 }, (_, i) => 'plai-avatar-' + String(i + 1).padStart(3, '0'));

export const cookie = (value: string, age = SESSION_TTL) =>
  `${COOKIE}=${value}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Lax`;

export const normalizeNickname = (s: unknown) => (typeof s === 'string' ? s.trim().toLowerCase() : '');
export const validNickname = (s: string) => /^[a-z0-9_]{3,24}$/.test(s);

export function normalizeEmail(s: unknown) {
  if (typeof s !== 'string') return null;
  const e = s.trim().toLowerCase();
  if (e.length > 254 || !/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(e)) return null;
  return e;
}

export const localeOf = (s: unknown): Locale => (s === 'en' ? 'en' : 'zh');

function sessionToken(req: Request) {
  const pairs = (req.headers.get('cookie') || '')
    .split(';')
    .map((s) => s.trim())
    .filter((s) => s.startsWith(COOKIE + '='));
  const token = pairs.length === 1 ? pairs[0].slice(COOKIE.length + 1) : '';
  return /^[a-f0-9]{64}$/.test(token) ? token : null;
}

export async function current(ctx: Ctx, readOnly = false): Promise<Session | null> {
  const token = sessionToken(ctx.req);
  if (!token) return null;
  const row = await ctx.env.GAME_DB.prepare(
    'SELECT s.id AS sessionId,s.userId,u.name,u.email FROM session s JOIN user u ON u.id=s.userId WHERE s.tokenHash=? AND s.expiresAt>?',
  )
    .bind(await digest(token), Date.now())
    .first();
  if (!row) return null;
  if (await deletionRecorded(ctx.env.GAME_DELETIONS, row.userId)) {
    if (!readOnly) await eraseUser(ctx.env.GAME_DB, row.userId);
    return null;
  }
  return row as Session;
}

export const viewerScope = (env: Env, s: { sessionId: string }) =>
  digest(env.GAME_RATE_SECRET + '\nrank-viewer-v1\n' + s.sessionId);

export async function avatarFor(env: Env, userId: string) {
  const n = parseInt((await hmac(env.GAME_RATE_SECRET, 'newplay-game-avatar-v1\n' + userId)).slice(0, 8), 16);
  return AVATAR_KEYS[n % AVATAR_KEYS.length];
}

export async function avatarKey(env: Env, userId: string) {
  const r = await env.GAME_DB.prepare('SELECT avatarId FROM public_profile WHERE userId=?').bind(userId).first();
  return AVATAR_KEYS.includes(r?.avatarId) ? r.avatarId : AVATAR_KEYS[0];
}

export function maskEmail(email: string) {
  if (isPasswordAccount(email)) return '';
  const [name, domain] = email.split('@');
  return (name.length <= 2 ? name[0] + '*' : name.slice(0, 2) + '***') + '@' + domain;
}

export async function sessionUser(env: Env, s: { sessionId: string; userId: string; name: string; email: string }) {
  const scope = await viewerScope(env, s);
  const provider = isPasswordAccount(s.email) ? 'password' : 'email';
  return {
    authenticated: true,
    claimProof: scope,
    user: { viewerScope: scope, nickname: s.name, avatarKey: await avatarKey(env, s.userId), provider },
  };
}

export async function startSession(env: Env, userId: string, name: string, email: string) {
  if (await deletionRecorded(env.GAME_DELETIONS, userId)) return json({ error: 'account_deleted' }, 410);
  const token = randomHex(32);
  const now = Date.now();
  const sessionId = crypto.randomUUID();
  await env.GAME_DB.prepare('INSERT INTO session(id,userId,tokenHash,createdAt,expiresAt) VALUES(?,?,?,?,?)')
    .bind(sessionId, userId, await digest(token), now, now + SESSION_TTL * 1000)
    .run();
  return json(await sessionUser(env, { sessionId, userId, name, email }), 200, { ...PRIVATE, 'Set-Cookie': cookie(token) });
}

const emailHash = (env: Env, email: string) => hmac(env.GAME_RATE_SECRET, 'newplay-email-v1\n' + email);
const codeHash = (env: Env, id: string, email: string, code: string) =>
  hmac(env.GAME_RATE_SECRET, 'newplay-email-code-v1\n' + id + '\n' + email + '\n' + code);

function sixDigits() {
  const buf = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0] < 4_294_000_000) return String(buf[0] % 1_000_000).padStart(6, '0');
  }
}

/** Issues a code for `email`. Returns null on success or an error Response. */
async function issueCode(ctx: Ctx, email: string, purpose: CodePurpose, locale: Locale) {
  const { env } = ctx;
  const db = env.GAME_DB;
  const now = Date.now();
  const eh = await emailHash(env, email);
  const recent = await db
    .prepare('SELECT COUNT(*) AS n,MAX(createdAt) AS last FROM email_code WHERE emailHash=? AND createdAt>?')
    .bind(eh, now - 3_600_000)
    .first();
  if (recent?.last && now - recent.last < RESEND_GAP) {
    return json({ error: 'rate_limited', retryAfter: Math.ceil((RESEND_GAP - (now - recent.last)) / 1000) }, 429);
  }
  if ((recent?.n ?? 0) >= HOURLY_CODES) return json({ error: 'rate_limited', retryAfter: 3600 }, 429);

  const id = crypto.randomUUID();
  const code = sixDigits();
  await db.batch([
    db.prepare('DELETE FROM email_code WHERE expiresAt<?').bind(now - 86_400_000),
    db.prepare('UPDATE email_code SET consumedAt=? WHERE emailHash=? AND purpose=? AND consumedAt IS NULL').bind(now, eh, purpose),
    db
      .prepare('INSERT INTO email_code(id,emailHash,codeHash,purpose,attempts,createdAt,expiresAt) VALUES(?,?,?,?,0,?,?)')
      .bind(id, eh, await codeHash(env, id, email, code), purpose, now, now + CODE_TTL),
  ]);
  if (ctx.dev && env.GAME_EMAIL_DEV_ECHO === 'true') return json({ sent: true, resendAfter: 60, devCode: code });
  try {
    await sendCode(env, email, locale, purpose, code);
  } catch {
    // Keep the row so the per-email limit still counts it, but make it unusable.
    await db.prepare('UPDATE email_code SET consumedAt=? WHERE id=?').bind(now, id).run();
    return json({ error: 'email_unavailable' }, 503);
  }
  return null;
}

/** Checks a code and consumes it on success. */
async function checkCode(ctx: Ctx, email: string, purpose: CodePurpose, code: unknown) {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return { ok: false as const, status: 400, remaining: undefined };
  const { env } = ctx;
  const db = env.GAME_DB;
  const now = Date.now();
  const row = await db
    .prepare(
      'SELECT id,codeHash FROM email_code WHERE emailHash=? AND purpose=? AND consumedAt IS NULL AND expiresAt>? ORDER BY createdAt DESC LIMIT 1',
    )
    .bind(await emailHash(env, email), purpose, now)
    .first();
  if (!row) return { ok: false as const, status: 400, remaining: 0 };
  // Count the attempt before comparing so parallel guesses cannot exceed the limit.
  const counted = await db
    .prepare('UPDATE email_code SET attempts=attempts+1 WHERE id=? AND attempts<? AND consumedAt IS NULL RETURNING attempts')
    .bind(row.id, MAX_ATTEMPTS)
    .first();
  if (!counted) return { ok: false as const, status: 400, remaining: 0 };
  if (!sameHex(await codeHash(env, row.id, email, code), row.codeHash)) {
    return { ok: false as const, status: 400, remaining: MAX_ATTEMPTS - counted.attempts };
  }
  const used = await db.prepare('UPDATE email_code SET consumedAt=? WHERE id=? AND consumedAt IS NULL').bind(now, row.id).run();
  if (used.meta?.changes !== 1) return { ok: false as const, status: 400, remaining: 0 };
  return { ok: true as const };
}

export async function emailStart(ctx: Ctx, data: Record<string, unknown>) {
  const email = normalizeEmail(data.email);
  if (!email) return json({ error: 'invalid_email' }, 400);
  const failed = await issueCode(ctx, email, 'login', localeOf(data.locale));
  return failed ?? json({ sent: true, resendAfter: 60 });
}

export async function emailVerify(ctx: Ctx, data: Record<string, unknown>) {
  const email = normalizeEmail(data.email);
  if (!email) return json({ error: 'invalid_email' }, 400);
  const result = await checkCode(ctx, email, 'login', data.code);
  if (!result.ok) return json({ error: 'code_invalid', remaining: result.remaining }, result.status);
  const { env } = ctx;
  const user = await env.GAME_DB.prepare('SELECT id,name FROM user WHERE email=?').bind(email).first();
  if (user) return startSession(env, user.id, user.name, email);
  const token = randomHex(32);
  const now = Date.now();
  await env.GAME_DB.batch([
    env.GAME_DB.prepare('DELETE FROM email_signup WHERE expiresAt<? OR email=?').bind(now, email),
    env.GAME_DB.prepare('INSERT INTO email_signup(tokenHash,email,createdAt,expiresAt) VALUES(?,?,?,?)').bind(
      await digest(token),
      email,
      now,
      now + SIGNUP_TTL,
    ),
  ]);
  return json({ needsProfile: true, signupToken: token, emailMasked: maskEmail(email) }, 200, PRIVATE);
}

export async function createProfile(ctx: Ctx, data: Record<string, unknown>) {
  const { env } = ctx;
  const db = env.GAME_DB;
  const key = normalizeNickname(data.nickname);
  if (
    typeof data.signupToken !== 'string' ||
    !/^[a-f0-9]{64}$/.test(data.signupToken) ||
    data.adultConfirmed !== true ||
    data.policyVersion !== POLICY
  ) {
    return json({ error: 'invalid_request' }, 400);
  }
  if (!validNickname(key)) return json({ error: 'invalid_nickname' }, 400);
  const now = Date.now();
  const tokenHash = await digest(data.signupToken);
  const signup = await db.prepare('SELECT email FROM email_signup WHERE tokenHash=? AND expiresAt>?').bind(tokenHash, now).first();
  if (!signup) return json({ error: 'signup_expired' }, 401);
  if (await db.prepare('SELECT 1 AS present FROM user WHERE nicknameKey=?').bind(key).first()) {
    return json({ error: 'nickname_taken' }, 409);
  }
  const uid = crypto.randomUUID();
  const nickname = (data.nickname as string).trim();
  try {
    await db.batch([
      db
        .prepare('INSERT INTO user(id,name,nicknameKey,email,createdAt,adultConfirmedAt,acceptedPolicyVersion) VALUES(?,?,?,?,?,?,?)')
        .bind(uid, nickname, key, signup.email, now, now, POLICY),
      db.prepare('INSERT INTO account(id,userId,providerId,accountId) VALUES(?,?,?,?)').bind(crypto.randomUUID(), uid, 'email', uid),
      db
        .prepare('INSERT INTO public_profile(userId,nickname,avatarId,updatedAt) VALUES(?,?,?,?)')
        .bind(uid, nickname, await avatarFor(env, uid), now),
      registrationCoin(db, uid, now),
      db.prepare('DELETE FROM email_signup WHERE tokenHash=?').bind(tokenHash),
    ]);
  } catch {
    if (await db.prepare('SELECT 1 AS present FROM user WHERE nicknameKey=?').bind(key).first()) {
      return json({ error: 'nickname_taken' }, 409);
    }
    const existing = await db.prepare('SELECT id,name FROM user WHERE email=?').bind(signup.email).first();
    if (existing) return json({ error: 'email_registered' }, 409);
    return json({ error: 'registration_unconfirmed' }, 503);
  }
  return startSession(env, uid, nickname, signup.email);
}

export async function logout(ctx: Ctx) {
  const token = sessionToken(ctx.req);
  if (token) await ctx.env.GAME_DB.prepare('DELETE FROM session WHERE tokenHash=?').bind(await digest(token)).run();
  return json({ signedOut: true }, 200, { 'Set-Cookie': cookie('', 0) });
}

export async function deleteStart(ctx: Ctx, data: Record<string, unknown>) {
  const s = await current(ctx);
  if (!s) return json({ error: 'unauthorized' }, 401);
  // Password accounts have no mailbox; they confirm with their password instead.
  if (isPasswordAccount(s.email)) return json({ method: 'password' }, 200, PRIVATE);
  const failed = await issueCode(ctx, s.email, 'delete', localeOf(data.locale));
  return failed ?? json({ sent: true, resendAfter: 60, emailMasked: maskEmail(s.email) });
}

export async function deleteAccount(ctx: Ctx, data: Record<string, unknown>) {
  if (data.confirm !== 'DELETE GAME ACCOUNT') return json({ error: 'confirmation_required' }, 400);
  const s = await current(ctx);
  if (!s) return json({ error: 'unauthorized' }, 401);
  const { env } = ctx;
  if (isPasswordAccount(s.email)) {
    if (!(await checkOwnPassword(env, s.userId, data.password))) return json({ error: 'password_invalid' }, 400);
  } else {
    const result = await checkCode(ctx, s.email, 'delete', data.code);
    if (!result.ok) return json({ error: 'code_invalid', remaining: result.remaining }, result.status);
  }
  await recordAndErase(env.GAME_DB, env.GAME_DELETIONS, s.userId);
  await env.GAME_DB.batch([
    env.GAME_DB.prepare('DELETE FROM email_code WHERE emailHash=?').bind(await emailHash(env, s.email)),
    env.GAME_DB.prepare('DELETE FROM email_signup WHERE email=?').bind(s.email),
  ]);
  return json({ deleted: true }, 200, { 'Set-Cookie': cookie('', 0) });
}

const RENAME_GAP = 86_400_000; // one nickname change per day

/** Change nickname and/or avatar. Both live in user + public_profile and change together. */
export async function updateProfile(ctx: Ctx, data: Record<string, unknown>) {
  const s = await current(ctx);
  if (!s) return json({ error: 'unauthorized' }, 401, PRIVATE);
  const db = ctx.env.GAME_DB;
  const wantsName = data.nickname !== undefined;
  const wantsAvatar = data.avatarKey !== undefined;
  if (!wantsName && !wantsAvatar) return json({ error: 'invalid_request' }, 400);
  if (wantsAvatar && !AVATAR_KEYS.includes(data.avatarKey as string)) return json({ error: 'invalid_avatar' }, 400);

  const profile = await db.prepare('SELECT nickname,avatarId,nicknameChangedAt FROM public_profile WHERE userId=?').bind(s.userId).first();
  if (!profile) return json({ error: 'unauthorized' }, 401, PRIVATE);
  const now = Date.now();
  let nickname = profile.nickname as string;
  let renamed = false;

  if (wantsName) {
    const key = normalizeNickname(data.nickname);
    if (!validNickname(key)) return json({ error: 'invalid_nickname' }, 400);
    const next = (data.nickname as string).trim();
    if (next !== nickname) {
      const last = Number(profile.nicknameChangedAt) || 0;
      if (now - last < RENAME_GAP) {
        return json({ error: 'rename_too_soon', retryAfter: Math.ceil((last + RENAME_GAP - now) / 1000) }, 429, PRIVATE);
      }
      const taken = await db.prepare('SELECT 1 AS present FROM user WHERE nicknameKey=? AND id<>?').bind(key, s.userId).first();
      if (taken) return json({ error: 'nickname_taken' }, 409);
      nickname = next;
      renamed = true;
    }
  }
  const avatarId = wantsAvatar ? (data.avatarKey as string) : (profile.avatarId as string);
  try {
    await db.batch([
      db.prepare('UPDATE user SET name=?,nicknameKey=? WHERE id=?').bind(nickname, normalizeNickname(nickname), s.userId),
      db
        .prepare('UPDATE public_profile SET nickname=?,avatarId=?,updatedAt=?,nicknameChangedAt=CASE WHEN ? THEN ? ELSE nicknameChangedAt END WHERE userId=?')
        .bind(nickname, avatarId, now, renamed ? 1 : 0, now, s.userId),
    ]);
  } catch {
    // UNIQUE(nicknameKey) lost a race with another rename or sign-up.
    return json({ error: 'nickname_taken' }, 409);
  }
  return json(await sessionUser(ctx.env, { ...s, name: nickname }), 200, PRIVATE);
}
