import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { Coins, LogIn, LogOut, Pencil, Trash2, Trophy } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useAccount } from '../account/AccountContext';
import { api, avatarUrl, errorText, type AccountSummary } from '../account/api';
import { getArcadeGames } from '../data/arcadeGames';
import { AppLink, useRouter } from '../router/RouterContext';
import { RevealText } from '../motion/RevealText';
import { ProfileEditor } from '../account/ProfileEditor';

function DeleteAccount({ onDeleted, passwordAccount }: { onDeleted: () => void; passwordAccount: boolean }) {
  const { isEn, lang } = useLanguage();
  const [stage, setStage] = useState<'idle' | 'code' | 'password'>('idle');
  const [masked, setMasked] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function start() {
    setError('');
    if (passwordAccount) {
      setStage('password');
      return;
    }
    setBusy(true);
    try {
      const r = await api.deleteStart(lang);
      if (r.method === 'password') {
        setStage('password');
        return;
      }
      setMasked(r.emailMasked ?? '');
      setDevCode(r.devCode ?? null);
      setStage('code');
    } catch (e) {
      setError(errorText(e, isEn));
    } finally {
      setBusy(false);
    }
  }

  async function confirm(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.deleteAccount(stage === 'password' ? { password } : { code });
      onDeleted();
    } catch (err) {
      setError(errorText(err, isEn));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-[26px] border border-[#ff7aa8]/30 bg-[#ff7aa8]/[0.06] p-6">
      <h3 className="flex items-center gap-2 text-lg font-black text-[#ffb3cb]">
        <Trash2 className="h-5 w-5" /> {isEn ? 'Delete account' : '注销账号'}
      </h3>
      <p className="mt-2 text-sm leading-relaxed text-blue-100/75">
        {isEn
          ? `Deleting removes your nickname, ${passwordAccount ? 'password' : 'email'}, scores and game points right away. Your scores leave every leaderboard. This cannot be undone.`
          : `注销后会立即删除昵称、${passwordAccount ? '密码' : '邮箱'}、成绩和游戏积分，你的成绩也会从所有排行榜上移除。注销后无法恢复。`}
      </p>
      {stage === 'idle' ? (
        <button
          type="button"
          disabled={busy}
          onClick={start}
          className="mt-4 cursor-pointer rounded-xl border border-[#ff7aa8]/60 px-4 py-2.5 text-sm font-black text-[#ffb3cb] transition hover:bg-[#ff7aa8]/15 disabled:opacity-50"
        >
          {passwordAccount ? (isEn ? 'Delete my account' : '注销账号') : isEn ? 'Email me a confirmation code' : '发送注销确认码'}
        </button>
      ) : stage === 'password' ? (
        <form onSubmit={confirm} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            type="password"
            autoComplete="current-password"
            maxLength={64}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={isEn ? 'Enter your password' : '输入密码确认'}
            aria-label={isEn ? 'Password' : '密码'}
            className="np-latin w-full rounded-xl border border-white/15 bg-[#060f2d] px-4 py-2.5 text-white outline-none focus:border-[#ff7aa8] sm:w-56"
          />
          <button
            type="submit"
            disabled={busy || password.length === 0}
            className="cursor-pointer rounded-xl bg-[#ff4f87] px-4 py-2.5 text-sm font-black text-white disabled:opacity-50"
          >
            {isEn ? 'Delete permanently' : '确认永久注销'}
          </button>
        </form>
      ) : (
        <form onSubmit={confirm} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="000000"
            aria-label={isEn ? 'Confirmation code' : '注销确认码'}
            className="np-latin w-full rounded-xl border border-white/15 bg-[#060f2d] px-4 py-2.5 text-center text-xl tracking-[0.5em] text-white outline-none focus:border-[#ff7aa8] sm:w-48"
          />
          <button
            type="submit"
            disabled={busy || code.length !== 6}
            className="cursor-pointer rounded-xl bg-[#ff4f87] px-4 py-2.5 text-sm font-black text-white disabled:opacity-50"
          >
            {isEn ? 'Delete permanently' : '确认永久注销'}
          </button>
          <span className="text-xs text-blue-100/60">
            {isEn ? `Code sent to ${masked}` : `确认码已发送至 ${masked}`}
            {devCode && <span className="np-latin ml-2 text-[#ffe44d]">DEV {devCode}</span>}
          </span>
        </form>
      )}
      <p role="alert" className="mt-2 min-h-5 text-sm font-bold text-[#ff8fb3]">{error}</p>
    </div>
  );
}

export function AccountPage() {
  const { lang, isEn } = useLanguage();
  const { status, user, logout, openLogin, notifyDeleted } = useAccount();
  const { navigate } = useRouter();
  const [summary, setSummary] = useState<AccountSummary | null>(null);
  const [reminded, setReminded] = useState<boolean | null>(null);
  const [editing, setEditing] = useState(false);
  const games = getArcadeGames(lang);

  useEffect(() => {
    if (status !== 'user') return;
    api.summary().then(setSummary).catch(() => setSummary(null));
    api.nodeReminderStatus().then((r) => setReminded(r.reminded)).catch(() => setReminded(null));
  }, [status, user?.viewerScope]);

  const passwordAccount = user?.provider === 'password';

  if (status === 'loading') return <div className="min-h-screen bg-[#060f2d]" />;

  if (status === 'guest' || !user) {
    return (
      <div className="grid min-h-[80svh] place-items-center bg-[#060f2d] px-4 text-center text-white">
        <div>
          <h1 className="text-4xl font-black sm:text-6xl">{isEn ? 'Your player card' : '我的玩家名片'}</h1>
          <p className="mx-auto mt-4 max-w-md text-blue-100/75">
            {isEn ? 'Sign in to see your best scores, ranks and game points.' : '登录后查看你的个人最佳、排名和游戏积分。'}
          </p>
          <button type="button" onClick={openLogin} className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-[#0be08b] px-6 py-3.5 font-black text-[#051030]">
            <LogIn className="h-4 w-4" /> {isEn ? 'Sign in' : '登录'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#060f2d] pb-24 text-white">
      <section className="relative overflow-hidden pb-12 pt-16 sm:pt-24">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_20%_0%,rgba(35,75,255,0.35),transparent_70%)]" />
        <div className="relative mx-auto flex max-w-6xl flex-col gap-8 px-4 sm:px-6 md:flex-row md:items-end md:justify-between lg:px-8">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label={isEn ? 'Change avatar' : '更换头像'}
              className="group relative shrink-0 cursor-pointer rounded-[28px]"
            >
              <motion.img
                key={user.avatarKey}
                initial={{ scale: 0.6, rotate: -12, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 220, damping: 16 }}
                src={avatarUrl(user.avatarKey)}
                alt=""
                width={112}
                height={112}
                className="h-24 w-24 rounded-[28px] object-cover ring-4 ring-[#0be08b]/60 sm:h-28 sm:w-28"
              />
              <span className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full bg-[#0be08b] text-[#051030] shadow-lg transition group-hover:scale-110">
                <Pencil className="h-4 w-4" />
              </span>
            </button>
            <div>
              <p className="np-latin text-xs font-black tracking-[0.3em] text-[#a8f5d5]">PLAYER CARD</p>
              <h1 className="np-latin mt-1 text-4xl font-black sm:text-6xl">
                <RevealText key={user.nickname} text={user.nickname} by="word" />
              </h1>
              {summary?.emailMasked && <p className="mt-1 text-sm text-blue-100/60">{summary.emailMasked}</p>}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-[#ffe44d]/40 bg-[#ffe44d]/10 px-5 py-3">
              <p className="text-xs font-bold text-[#ffe44d]/80">{isEn ? 'Game points' : '游戏积分'}</p>
              <p className="np-latin flex items-center gap-2 text-3xl font-black text-[#ffe44d]">
                <Coins className="h-6 w-6" /> {summary?.balance ?? '—'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              aria-expanded={editing}
              className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-2xl border border-[#0be08b]/50 bg-[#0be08b]/10 px-4 text-sm font-black text-[#a8f5d5] hover:text-white"
            >
              <Pencil className="h-4 w-4" /> {isEn ? 'Edit profile' : '编辑资料'}
            </button>
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate('/games/');
              }}
              className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-2xl border border-white/20 px-4 text-sm font-black text-blue-100 hover:text-white"
            >
              <LogOut className="h-4 w-4" /> {isEn ? 'Sign out' : '退出登录'}
            </button>
          </div>
        </div>
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <ProfileEditor open={editing} onClose={() => setEditing(false)} />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-black">{isEn ? 'My best scores' : '我的个人最佳'}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {games.map((g, i) => {
            const s = summary?.games.find((x) => x.gameId === g.id);
            return (
              <motion.div
                key={g.id}
                initial={{ opacity: 0, y: 30, rotateY: -20 }}
                whileInView={{ opacity: 1, y: 0, rotateY: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                className="relative overflow-hidden rounded-[24px] border border-white/12 bg-[#081234]/70 p-5"
              >
                <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full blur-2xl" style={{ background: g.accent, opacity: 0.25 }} />
                <p className="text-sm font-black" style={{ color: g.accent }}>{g.title}</p>
                <p className="np-latin mt-3 text-4xl font-black">{s?.bestScore != null ? s.bestScore.toLocaleString() : '—'}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-blue-100/65">
                  <Trophy className="h-3.5 w-3.5" />
                  {s?.rank != null ? (isEn ? `Rank #${s.rank}` : `第 ${s.rank} 名`) : isEn ? 'Not ranked yet' : '还没有上榜'}
                </p>
                <AppLink href={g.route} className="mt-4 inline-block text-sm font-black hover:text-white" style={{ color: g.accent }}>
                  {isEn ? 'Play →' : '去玩 →'}
                </AppLink>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          <div className="rounded-[26px] border border-white/12 bg-white/[0.04] p-6">
            <h3 className="text-lg font-black">{isEn ? 'Genesis Nodes reminder' : '创世节点提醒'}</h3>
            <p className="mt-2 text-sm leading-relaxed text-blue-100/70">
              {reminded
                ? isEn
                  ? 'You are on the reminder list. We will email you when node details are published.'
                  : '你已预约提醒，节点信息公布时我们会发邮件通知你。'
                : passwordAccount
                  ? isEn
                    ? 'Reminders are sent by email, so they need an account created with an email code.'
                    : '节点提醒通过邮件发送，需要使用邮箱验证码注册的账号预约。'
                  : isEn
                    ? 'Not on the reminder list yet.'
                    : '还没有预约提醒。'}
            </p>
            <AppLink href="/nodes/" className="mt-4 inline-block text-sm font-black text-[#59d2ff] hover:text-white">
              {isEn ? 'Go to Genesis Nodes →' : '前往节点页 →'}
            </AppLink>
          </div>
          <DeleteAccount
            passwordAccount={passwordAccount}
            onDeleted={() => {
              notifyDeleted();
              navigate('/games/');
            }}
          />
        </div>
        <p className="mt-6 text-xs text-blue-100/50">
          {isEn ? 'Game points cannot be redeemed or transferred. ' : '游戏积分不可兑换、不可转让。'}
          <AppLink href="/privacy/" className="underline underline-offset-2 hover:text-white">
            {isEn ? 'Privacy Notice' : '隐私说明'}
          </AppLink>
        </p>
      </section>
    </div>
  );
}
