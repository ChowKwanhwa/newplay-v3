// Same-origin client for the game account API. Mirrors the original game client:
// 12 s timeout, credentials included, JSON only.
const BASE = '/api/game/v1';
export const POLICY_VERSION = '2026-11-30-v1';

export type GameId = '2048' | 'jump' | 'stack' | 'snake';
export const GAME_IDS: GameId[] = ['2048', 'jump', 'stack', 'snake'];

export interface SessionUser {
  viewerScope: string;
  nickname: string;
  avatarKey: string;
  provider?: 'email' | 'password';
}

export interface SessionResponse {
  authenticated: boolean;
  user?: SessionUser;
}

export interface CoinBalance {
  balance: number;
  available: number;
}

export interface BoardRow {
  nickname: string;
  score: number;
  avatarKey: string;
  bestCombo?: number | null;
}

export interface BoardResponse {
  rows: BoardRow[];
  viewer?: { index: number; scope?: string };
}

export interface SummaryGame {
  gameId: GameId;
  bestScore: number | null;
  rank: number | null;
  rankStatus: string;
}

export interface AccountSummary {
  balance: number;
  games: SummaryGame[];
  emailMasked: string;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    public detail: Record<string, unknown> = {},
  ) {
    super(code);
  }
}

async function call<T>(path: string, data?: unknown): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);
  try {
    const r = await fetch(BASE + path, {
      method: data === undefined ? 'GET' : 'POST',
      credentials: 'include',
      redirect: 'error',
      headers: { Accept: 'application/json', ...(data === undefined ? {} : { 'Content-Type': 'application/json' }) },
      ...(data === undefined ? {} : { body: JSON.stringify(data) }),
      signal: controller.signal,
    });
    let body: Record<string, unknown>;
    try {
      body = await r.json();
    } catch {
      throw new ApiError(r.status, 'bad_response');
    }
    if (!r.ok) throw new ApiError(r.status, String(body.error || 'error'), body);
    return body as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(0, 'network');
  } finally {
    window.clearTimeout(timer);
  }
}

export const api = {
  session: () => call<SessionResponse>('/session'),
  coins: () => call<CoinBalance>('/coins/balance'),
  summary: () => call<AccountSummary>('/account/summary'),
  emailStart: (email: string, locale: string) => call<{ sent: boolean; resendAfter: number; devCode?: string }>('/auth/email/start', { email, locale }),
  emailVerify: (email: string, code: string) =>
    call<SessionResponse & { needsProfile?: boolean; signupToken?: string; emailMasked?: string }>('/auth/email/verify', { email, code }),
  username: (nickname: string) => call<{ available: boolean }>('/auth/username?nickname=' + encodeURIComponent(nickname)),
  profile: (signupToken: string, nickname: string) =>
    call<SessionResponse>('/auth/profile', { signupToken, nickname, adultConfirmed: true, policyVersion: POLICY_VERSION }),
  updateProfile: (changes: { nickname?: string; avatarKey?: string }) => call<SessionResponse>('/account/profile', changes),
  passwordLogin: (nickname: string, password: string) => call<SessionResponse>('/auth/password/login', { nickname, password }),
  passwordSignup: (nickname: string, password: string) =>
    call<SessionResponse>('/auth/password/signup', { nickname, password, adultConfirmed: true, policyVersion: POLICY_VERSION }),
  logout: () => call<{ signedOut: boolean }>('/auth/logout', {}),
  deleteStart: (locale: string) =>
    call<{ method?: 'password'; sent?: boolean; resendAfter?: number; emailMasked?: string; devCode?: string }>('/account/delete/start', { locale }),
  deleteAccount: (proof: { code: string } | { password: string }) =>
    call<{ deleted: boolean }>('/account/delete', { ...proof, confirm: 'DELETE GAME ACCOUNT' }),
  nodeReminder: (enabled: boolean) => call<{ reminded: boolean }>('/nodes/reminder', { enabled }),
  nodeReminderStatus: () => call<{ reminded: boolean }>('/nodes/reminder/status'),
  board: (gameId: GameId) =>
    gameId === '2048' || gameId === 'jump'
      ? call<BoardResponse>('/rank/list?gameId=' + gameId)
      : call<BoardResponse>('/' + gameId + '/list'),
};

const AVATAR = /^plai-avatar-(00[1-9]|0[12][0-9]|030)$/;
export const AVATAR_KEYS = Array.from({ length: 30 }, (_, i) => 'plai-avatar-' + String(i + 1).padStart(3, '0'));
export const avatarUrl = (key?: string) =>
  '/play/assets/game-avatars/' + (key && AVATAR.test(key) ? key : 'plai-avatar-001') + '.webp';

export function errorText(e: unknown, isEn: boolean): string {
  const code = e instanceof ApiError ? e.code : 'network';
  const zh: Record<string, string> = {
    invalid_email: '邮箱格式不对，请检查一下。',
    rate_limited: '操作太频繁了，请稍后再试。',
    code_invalid: '验证码不正确或已过期。',
    email_unavailable: '邮件暂时发不出去，请稍后再试。',
    invalid_nickname: '昵称需要 3–24 位，只能用小写字母、数字和下划线。',
    nickname_taken: '这个昵称已经有人用了，换一个吧。',
    signup_expired: '验证已过期，请重新获取验证码。',
    email_registered: '这个邮箱已经注册过，请直接登录。',
    unauthorized: '登录已失效，请重新登录。',
    rename_too_soon: '昵称每 24 小时只能改一次，请明天再试。',
    invalid_avatar: '请选择列表里的头像。',
    invalid_password: '密码需要 8–64 位，首尾不能有空格，也不能和昵称相同。',
    login_invalid: '昵称或密码不正确。',
    login_locked: '密码错误次数太多，请 15 分钟后再试。',
    password_invalid: '密码不正确。',
    email_required: '节点提醒通过邮件发送，请用邮箱验证码注册的账号预约。',
    network: '网络连接失败，请检查网络后重试。',
  };
  const en: Record<string, string> = {
    invalid_email: 'That email address does not look right.',
    rate_limited: 'Too many attempts. Please wait a moment.',
    code_invalid: 'The code is wrong or has expired.',
    email_unavailable: 'We could not send the email. Please try again later.',
    invalid_nickname: 'Use 3–24 lowercase letters, numbers or underscores.',
    nickname_taken: 'That nickname is taken. Try another one.',
    signup_expired: 'Verification expired. Please request a new code.',
    email_registered: 'This email already has an account. Please sign in.',
    unauthorized: 'Your session has ended. Please sign in again.',
    rename_too_soon: 'You can change your nickname once every 24 hours.',
    invalid_avatar: 'Please pick one of the listed avatars.',
    invalid_password: 'Use 8–64 characters with no leading or trailing spaces, different from your nickname.',
    login_invalid: 'Wrong nickname or password.',
    login_locked: 'Too many wrong passwords. Try again in 15 minutes.',
    password_invalid: 'That password is not correct.',
    email_required: 'Reminders are sent by email. Use an account created with an email code.',
    network: 'Network error. Check your connection and retry.',
  };
  const table = isEn ? en : zh;
  return table[code] ?? (isEn ? 'Something went wrong. Please try again.' : '出了点问题，请稍后再试。');
}
