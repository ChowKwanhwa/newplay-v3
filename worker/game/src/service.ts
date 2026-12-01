// NewPlay game service: same-origin JSON API under /api/game/v1.
// Accounts sign in with an email code or with nickname + password.
import { handleAuthority } from '../snake/authority';
import { rewardEnabled } from '../rank/rewards-2048';
import { handleRank as handleGuestRank } from '../rank/guest-rank';
import { handleRank } from '../rank/rank';
import { handleStack } from '../stack/service';
import { handleSnake } from '../snake/service';
import { playerSummary } from './player-summary';
import { coinSnapshot } from './coins';
import { deletionStore } from './deletion-store.mjs';
import { deletionRecorded, eraseUser } from './deletion.mjs';
import { BASE, PRIVATE, body, digest, exact, json, keys } from './http';
import { isPasswordAccount, passwordLogin, passwordSignup } from './password';
import {
  createProfile,
  current,
  deleteAccount,
  deleteStart,
  emailStart,
  emailVerify,
  logout,
  updateProfile,
  maskEmail,
  normalizeNickname,
  sessionUser,
  validNickname,
  viewerScope,
  type Ctx,
  type Env,
} from './auth';

const METHODS = new Map<string, 'GET' | 'POST'>([
  ['/auth/email/start', 'POST'],
  ['/auth/email/verify', 'POST'],
  ['/auth/profile', 'POST'],
  ['/auth/logout', 'POST'],
  ['/auth/password/signup', 'POST'],
  ['/auth/password/login', 'POST'],
  ['/auth/username', 'GET'],
  ['/session', 'GET'],
  ['/coins/balance', 'GET'],
  ['/account/summary', 'GET'],
  ['/account/profile', 'POST'],
  ['/account/delete/start', 'POST'],
  ['/account/delete', 'POST'],
  ['/nodes/reminder', 'POST'],
  ['/nodes/reminder/status', 'GET'],
  ['/rank/guest/start', 'POST'],
  ['/rank/guest/claim', 'POST'],
  ['/rank/start', 'POST'],
  ['/rank/submit', 'POST'],
  ['/rank/list', 'GET'],
  ['/rank/personal', 'GET'],
  ['/stack/start', 'POST'],
  ['/stack/submit', 'POST'],
  ['/stack/list', 'GET'],
  ['/stack/personal', 'GET'],
  ['/snake/authority/prepare', 'POST'],
  ['/snake/authority/start', 'POST'],
  ['/snake/authority/current', 'GET'],
  ['/snake/authority/receipt', 'GET'],
  ['/snake/authority/resume', 'POST'],
  ['/snake/authority/pause', 'POST'],
  ['/snake/authority/recover', 'POST'],
  ['/snake/authority/reserve', 'POST'],
  ['/snake/authority/activate', 'POST'],
  ['/snake/authority/cancel', 'POST'],
  ['/snake/authority/advance', 'POST'],
  ['/snake/authority/ack', 'POST'],
  ['/snake/authority/close', 'POST'],
  ['/snake/start', 'POST'],
  ['/snake/submit', 'POST'],
  ['/snake/list', 'GET'],
]);

const ACCOUNT_POSTS = [
  '/auth/email/start',
  '/auth/email/verify',
  '/auth/profile',
  '/auth/logout',
  '/auth/password/signup',
  '/auth/password/login',
  '/account/profile',
  '/account/delete/start',
  '/account/delete',
  '/nodes/reminder',
];
const QUERY_PATHS =['/rank/list', '/rank/personal', '/auth/username', '/snake/authority/receipt'];
const AUTH_PATHS = (p: string) => p.startsWith('/auth/') || p.startsWith('/account/delete') || p === '/account/profile';
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/;

/** The only origin this service answers on. Read from env so beta and production differ. */
export function origin(env: Env) {
  const o = env.GAME_ORIGIN || '';
  if (/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}$/.test(o) || LOCAL.test(o)) return o;
  throw Error('service_unconfigured');
}

const viewerFor = (ctx: Ctx, readOnly = true) => async () => {
  const s = await current(ctx, readOnly);
  return s ? { userId: s.userId, sessionId: s.sessionId, scope: await viewerScope(ctx.env, s) } : null;
};

async function filterDeletedRows(env: Env, rows: any[]) {
  if (!rows.length) return [];
  const omitted = (
    await env.GAME_DELETION_DB.prepare('SELECT userId FROM deletion_record WHERE userId IN (SELECT value FROM json_each(?))')
      .bind(JSON.stringify(rows.map((r) => r.userId)))
      .all()
  ).results;
  const masked = new Set(omitted.map((r: any) => r.userId));
  return rows.filter((r) => !masked.has(r.userId));
}

async function limited(ctx: Ctx, path: string) {
  const { req, env } = ctx;
  const source = req.headers.get('CF-Connecting-IP') || (ctx.dev ? 'local' : null);
  if (!source) return true;
  const bucket = Math.floor(Date.now() / 60000);
  const kind = path === '/rank/guest/start' ? 'guest-jump-start' : AUTH_PATHS(path) ? 'auth' : 'api';
  const identity = await digest(env.GAME_RATE_SECRET + '\n' + source + '\n' + kind);
  const max = kind === 'api' ? 100 : 10;
  if (Math.random() < 0.01) await env.GAME_DB.prepare('DELETE FROM rate_limit WHERE window<?').bind(bucket - 120).run();
  const r = await env.GAME_DB.prepare(
    'INSERT INTO rate_limit(id,window,count) VALUES(?,?,1) ON CONFLICT(id,window) DO UPDATE SET count=count+1 RETURNING count',
  )
    .bind(identity, bucket)
    .first();
  return r.count > max;
}

function snakeWallet(env: Env) {
  if (env.GAME_SNAKE_BALANCE_ENABLED !== 'true') return {};
  const authority = env.GAME_SNAKE_AUTHORITY_ENABLED === 'true';
  // Paid escape is removed: the wallet never spends, authority runs only credit pickups.
  return { snakeWallet: { balance: true, spend: false, pickups: authority, protocol: 'snake-authority-v2', reserveAtLiveTick: true } };
}

const SNAKE_READ_ONLY = [
  '/snake/authority/current',
  '/snake/authority/receipt',
  '/snake/authority/resume',
  '/snake/authority/recover',
  '/snake/authority/ack',
  '/snake/authority/cancel',
  '/snake/authority/close',
];

function gate(env: Env, path: string, rewards2048: boolean, guestJump: boolean) {
  if (path.startsWith('/snake/') && env.GAME_SNAKE_ENABLED !== 'true') return 'not_available';
  if (
    path.startsWith('/snake/authority/') &&
    (env.GAME_SNAKE_BALANCE_ENABLED !== 'true' || (!SNAKE_READ_ONLY.includes(path) && env.GAME_SNAKE_AUTHORITY_ENABLED !== 'true'))
  ) {
    return 'not_available';
  }
  if (path.startsWith('/stack/') && env.GAME_STACK_ENABLED !== 'true') return 'not_available';
  if (path.startsWith('/rank/guest/') && !guestJump && !rewards2048) return 'not_available';
  return null;
}

async function routeAccount(ctx: Ctx, path: string, url: URL): Promise<Response | null> {
  const { req, env } = ctx;
  if (path === '/auth/username') {
    if ([...url.searchParams.keys()].some((k) => k !== 'nickname') || url.searchParams.getAll('nickname').length !== 1) {
      return json({ error: 'invalid_request' }, 400);
    }
    const key = normalizeNickname(url.searchParams.get('nickname'));
    if (!validNickname(key)) return json({ error: 'invalid_nickname' }, 400);
    const found = await env.GAME_DB.prepare('SELECT 1 AS present FROM user WHERE nicknameKey=?').bind(key).first();
    return json({ available: !found });
  }
  if (path === '/session') {
    const s = await current(ctx);
    const base = { ...snakeWallet(env), ...(rewardEnabled(env) ? { rewards2048: true } : {}) };
    return json(s ? { ...base, ...(await sessionUser(env, s)) } : { ...base, authenticated: false }, 200, PRIVATE);
  }
  if (path === '/coins/balance') {
    const s = await current(ctx);
    if (!s) return json({ error: 'unauthorized' }, 401);
    return json({ ...(await coinSnapshot(env.GAME_DB, s.userId)), viewerScope: await viewerScope(env, s) }, 200, PRIVATE);
  }
  if (path === '/account/summary') {
    const s = await current(ctx, true);
    if (!s) return json({ error: 'unauthorized' }, 401, PRIVATE);
    const summary = await playerSummary(env, s.userId, await viewerScope(env, s), (rows) => filterDeletedRows(env, rows));
    return json({ ...summary, emailMasked: maskEmail(s.email) }, 200, PRIVATE);
  }
  if (path === '/nodes/reminder/status') {
    const s = await current(ctx, true);
    if (!s) return json({ error: 'unauthorized' }, 401, PRIVATE);
    const r = await env.GAME_DB.prepare('SELECT 1 AS present FROM node_reminder WHERE userId=?').bind(s.userId).first();
    return json({ reminded: !!r }, 200, PRIVATE);
  }
  if (req.method !== 'POST' || !ACCOUNT_POSTS.includes(path)) return null;

  const data = await body(req, 2048);
  if (path === '/auth/email/start') {
    if (!keys(data, ['email'], ['locale'])) return json({ error: 'invalid_request' }, 400);
    return emailStart(ctx, data);
  }
  if (path === '/auth/email/verify') {
    if (!exact(data, ['email', 'code'])) return json({ error: 'invalid_request' }, 400);
    return emailVerify(ctx, data);
  }
  if (path === '/auth/profile') {
    if (!exact(data, ['signupToken', 'nickname', 'adultConfirmed', 'policyVersion'])) return json({ error: 'invalid_request' }, 400);
    return createProfile(ctx, data);
  }
  if (path === '/auth/password/signup') {
    if (!exact(data, ['nickname', 'password', 'adultConfirmed', 'policyVersion'])) return json({ error: 'invalid_request' }, 400);
    return passwordSignup(ctx, data);
  }
  if (path === '/auth/password/login') {
    if (!exact(data, ['nickname', 'password'])) return json({ error: 'invalid_request' }, 400);
    return passwordLogin(ctx, data);
  }
  if (path === '/auth/logout') {
    if (!exact(data, [])) return json({ error: 'invalid_request' }, 400);
    return logout(ctx);
  }
  if (path === '/account/profile') {
    if (!keys(data, [], ['nickname', 'avatarKey'])) return json({ error: 'invalid_request' }, 400);
    return updateProfile(ctx, data);
  }
  if (path === '/account/delete/start') {
    if (!keys(data, [], ['locale'])) return json({ error: 'invalid_request' }, 400);
    return deleteStart(ctx, data);
  }
  if (path === '/account/delete') {
    if (!(exact(data, ['code', 'confirm']) || exact(data, ['password', 'confirm']))) return json({ error: 'confirmation_required' }, 400);
    return deleteAccount(ctx, data);
  }
  if (path === '/nodes/reminder') {
    if (!exact(data, ['enabled']) || typeof data.enabled !== 'boolean') return json({ error: 'invalid_request' }, 400);
    const s = await current(ctx);
    if (!s) return json({ error: 'unauthorized' }, 401);
    // Reminders go out by email, which password accounts do not have.
    if (data.enabled && isPasswordAccount(s.email)) return json({ error: 'email_required' }, 409);
    await (data.enabled
      ? env.GAME_DB.prepare('INSERT INTO node_reminder(userId,createdAt) VALUES(?,?) ON CONFLICT(userId) DO NOTHING').bind(s.userId, Date.now())
      : env.GAME_DB.prepare('DELETE FROM node_reminder WHERE userId=?').bind(s.userId)
    ).run();
    return json({ reminded: data.enabled }, 200, PRIVATE);
  }
  return null;
}

async function routeGames(ctx: Ctx, path: string, url: URL, rewards2048: boolean, guestJump: boolean, guestInput?: any) {
  const { req, env } = ctx;
  if (path.startsWith('/snake/')) {
    const handler = path.startsWith('/snake/authority/') ? handleAuthority : handleSnake;
    return (handler as (p: string, c: any) => Promise<Response>)(path, {
      query: url.searchParams,
      deferredStarts: env.GAME_SNAKE_DEFERRED_START_ENABLED === 'true',
      combatStarts: env.GAME_SNAKE_COMBAT_START_ENABLED === 'true',
      movementStarts: env.GAME_SNAKE_MOVEMENT_START_ENABLED === 'true',
      secret: env.GAME_RATE_SECRET,
      db: env.GAME_DB,
      input: (limit: number) => body(req, limit),
      viewer: viewerFor(ctx),
      filterRows: (rows: any[]) => filterDeletedRows(env, rows),
    });
  }
  if (path.startsWith('/stack/')) {
    return handleStack(req, path, {
      db: env.GAME_DB,
      input: (limit: number) => body(req, limit),
      viewer: viewerFor(ctx),
      filterRows: (rows: any[]) => filterDeletedRows(env, rows),
    });
  }
  const mapped = new URL(req.url);
  mapped.pathname = '/api' + path;
  const allowedOrigin = origin(env);
  if (path.startsWith('/rank/guest/')) {
    const auth = {
      rewards2048,
      guestJump,
      allowedOrigin,
      viewer: async () => {
        const s = await current(ctx, true);
        return s ? { userId: s.userId, scope: await viewerScope(env, s) } : null;
      },
      api: {
        getSession: async () => {
          const s = await current(ctx, true);
          return s ? { user: { id: s.userId }, sessionId: s.sessionId, claimProof: await viewerScope(env, s) } : null;
        },
      },
    };
    const data = guestInput ?? (await body(req, 200000));
    const forwarded = new Request(mapped, { method: req.method, headers: req.headers, body: JSON.stringify(data) });
    return (await handleGuestRank(forwarded, env.GAME_DB, auth)) || json({ error: 'not_found' }, 404);
  }
  if (path.startsWith('/rank/')) {
    const auth = {
      rewards2048,
      allowedOrigin,
      viewer: async () => {
        const s = await current(ctx);
        return s ? { userId: s.userId, scope: await viewerScope(env, s) } : null;
      },
      api: {
        getSession: async () => {
          const s = await current(ctx);
          return s ? { user: { id: s.userId }, sessionId: s.sessionId } : null;
        },
      },
      filterRankRows: async (rows: any[]) => {
        const alive: any[] = [];
        for (const r of rows) {
          if (await deletionRecorded(env.GAME_DELETIONS, r.userId)) await eraseUser(env.GAME_DB, r.userId);
          else alive.push(r);
        }
        return alive;
      },
    };
    const data = req.method === 'POST' ? await body(req, 200000) : null;
    const forwarded = new Request(mapped, { method: req.method, headers: req.headers, ...(data ? { body: JSON.stringify(data) } : {}) });
    return (await handleRank(forwarded, env.GAME_DB, auth)) || json({ error: 'not_found' }, 404);
  }
  return json({ error: 'not_found' }, 404);
}

async function serviceCore(req: Request, env: Env): Promise<Response> {
  const expected = origin(env);
  const url = new URL(req.url);
  const path = url.pathname.slice(BASE.length);
  if (!url.pathname.startsWith(BASE + '/') || !METHODS.has(path)) return json({ error: 'not_found' }, 404);
  if (url.origin !== expected) return json({ error: 'wrong_origin' }, 400);
  if (!env.GAME_DB?.prepare || typeof env.GAME_RATE_SECRET !== 'string' || env.GAME_RATE_SECRET.length < 32) {
    return json({ error: 'service_unavailable' }, 503);
  }
  // Same-origin only: no CORS, cross-site requests rejected, writes need a matching Origin.
  const o = req.headers.get('Origin');
  if (req.headers.get('Sec-Fetch-Site') === 'cross-site' || (o !== null && o !== expected) || (req.method !== 'GET' && o !== expected)) {
    return json({ error: 'forbidden' }, 403);
  }
  if (req.method !== METHODS.get(path)) return json({ error: 'method_not_allowed' }, 405);

  const ctx: Ctx = { req, env, dev: LOCAL.test(expected) };
  const rewards2048 = rewardEnabled(env);
  const guestJump = env.GAME_GUEST_JUMP_ENABLED === 'true';
  const closed = gate(env, path, rewards2048, guestJump);
  if (closed) return json({ error: closed }, 404);
  if (!QUERY_PATHS.includes(path) && url.search) return json({ error: 'invalid_query' }, 400);
  if (
    ['/rank/list', '/rank/personal'].includes(path) &&
    (url.searchParams.getAll('gameId').length > 1 || [...url.searchParams.keys()].some((k) => k !== 'gameId'))
  ) {
    return json({ error: 'invalid_query' }, 400);
  }
  if (env.GAME_RESET_LOCK === 'true' && req.method !== 'GET') return json({ error: 'maintenance' }, 503);

  // When only one guest game is enabled, classify the body before spending a rate-limit slot.
  let guestInput: any;
  if (path.startsWith('/rank/guest/') && rewards2048 !== guestJump) {
    guestInput = await body(req, 200000);
    const is2048 = path.endsWith('/start') ? guestInput.gameId === '2048' : Object.hasOwn(guestInput, 'directions');
    if (is2048 ? !rewards2048 : !guestJump) return json({ error: 'not_available' }, 404);
  }
  if (path !== '/snake/authority/receipt' && (await limited(ctx, path))) return json({ error: 'rate_limited' }, 429);

  const account = await routeAccount(ctx, path, url);
  if (account) return account;
  return routeGames(ctx, path, url, rewards2048, guestJump, guestInput);
}

export async function gameService(req: Request, rawEnv: Env): Promise<Response> {
  try {
    if (rawEnv.GAME_DB_ID && rawEnv.GAME_DB_ID === rawEnv.GAME_DELETION_DB_ID) return json({ error: 'service_unavailable' }, 503);
    const env = { ...rawEnv, GAME_DELETIONS: deletionStore(rawEnv) };
    return await serviceCore(req, env);
  } catch (e: any) {
    if (e?.status) return json({ error: 'invalid_request' }, e.status);
    console.error('game_service_error', e?.message || e);
    return json({ error: 'service_unavailable' }, 503);
  }
}
