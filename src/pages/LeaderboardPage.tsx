import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Crown, LogIn } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { useAccount } from '../account/AccountContext';
import { api, avatarUrl, GAME_IDS, type BoardResponse, type BoardRow, type GameId } from '../account/api';
import { getArcadeGames, type ArcadeGame } from '../data/arcadeGames';
import { GameSubNav } from '../components/games/GameSubNav';
import { AppLink } from '../router/RouterContext';
import { RevealText } from '../motion/RevealText';

function initialGame(): GameId {
  const q = new URLSearchParams(window.location.search).get('game');
  return GAME_IDS.includes(q as GameId) ? (q as GameId) : '2048';
}

const PODIUM = [
  { place: 1, height: 'h-44 sm:h-56', color: '#ffe44d', order: 'order-2', delay: 0.25 },
  { place: 2, height: 'h-32 sm:h-40', color: '#dbe7ff', order: 'order-1', delay: 0.1 },
  { place: 3, height: 'h-24 sm:h-32', color: '#ffb27a', order: 'order-3', delay: 0.4 },
];

function Podium({ rows, game, mine }: { rows: BoardRow[]; game: ArcadeGame; mine: number }) {
  return (
    <div className="np-perspective-1200 mx-auto grid max-w-3xl grid-cols-3 items-end gap-3 sm:gap-6">
      {PODIUM.map((p) => {
        const r = rows[p.place - 1];
        return (
          <motion.div
            key={p.place + game.id}
            className={`${p.order} flex flex-col items-center`}
            initial={{ opacity: 0, y: 80, rotateX: 40 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ type: 'spring', stiffness: 160, damping: 18, delay: p.delay }}
          >
            {r ? (
              <>
                {p.place === 1 && <Crown className="mb-1 h-7 w-7 text-[#ffe44d] drop-shadow-[0_0_14px_rgba(255,228,77,0.8)]" />}
                <motion.img
                  src={avatarUrl(r.avatarKey)}
                  alt=""
                  width={88}
                  height={88}
                  className="h-16 w-16 rounded-2xl object-cover sm:h-22 sm:w-22"
                  style={{ boxShadow: `0 0 0 3px ${p.color}, 0 18px 40px ${p.color}44` }}
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 3 + p.place * 0.4, repeat: Infinity, ease: 'easeInOut' }}
                />
                <p className={`np-latin mt-3 max-w-full truncate text-sm font-black sm:text-base ${p.place - 1 === mine ? 'text-[#0be08b]' : ''}`}>
                  {r.nickname}
                </p>
                <p className="np-latin text-lg font-black sm:text-2xl" style={{ color: game.accent }}>
                  {r.score.toLocaleString()}
                </p>
              </>
            ) : (
              <div className="mb-3 h-16 w-16 rounded-2xl border-2 border-dashed border-white/15 sm:h-22 sm:w-22" />
            )}
            <div
              className={`relative mt-3 w-full ${p.height} overflow-hidden rounded-t-2xl border border-b-0 border-white/15`}
              style={{ background: `linear-gradient(180deg, ${p.color}40, ${p.color}08)` }}
            >
              <div className="np-holo-sweep pointer-events-none absolute inset-0 opacity-40" />
              <span className="np-latin absolute inset-x-0 top-3 text-center text-4xl font-black sm:text-6xl" style={{ color: p.color }}>
                {p.place}
              </span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

export function LeaderboardPage() {
  const { lang, isEn } = useLanguage();
  const { status, user, openLogin } = useAccount();
  const games = getArcadeGames(lang);
  const [gameId, setGameId] = useState<GameId>(initialGame);
  const [board, setBoard] = useState<BoardResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const game = games.find((g) => g.id === gameId)!;

  useEffect(() => {
    let alive = true;
    setBoard(null);
    setFailed(false);
    api
      .board(gameId)
      .then((b) => alive && setBoard(b))
      .catch(() => alive && setFailed(true));
    const url = new URL(window.location.href);
    url.searchParams.set('game', gameId);
    window.history.replaceState({}, '', url.pathname + url.search);
    return () => {
      alive = false;
    };
  }, [gameId, user?.viewerScope]);

  const rows = board?.rows ?? [];
  const mine = board?.viewer && board.viewer.index >= 0 ? board.viewer.index : -1;

  return (
    <div className="min-h-screen overflow-x-clip bg-[#060f2d] text-white">
      <GameSubNav />
      <section className="relative overflow-hidden pb-10 pt-16 sm:pt-24">
        <div
          className="pointer-events-none absolute inset-0 transition-[background] duration-700"
          style={{ background: `radial-gradient(70% 60% at 50% 0%, ${game.accent}30, transparent 70%)` }}
        />
        <div className="np-grid-overlay pointer-events-none absolute inset-0 opacity-[0.12]" />
        <div className="relative mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="np-latin text-xs font-black tracking-[0.35em] text-blue-100/60">NEWPLAY ARCADE · LEADERBOARD</p>
          <h1 className="mt-4 text-[clamp(2.75rem,9vw,7rem)] font-black leading-[0.95] tracking-[-0.03em]">
            <RevealText text={isEn ? 'Hall of Plai' : '普莱名人堂'} />
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-blue-100/75">
            {isEn
              ? 'Each player keeps one best score per game. Every score on the board was replayed and checked by our server.'
              : '每位玩家每款游戏只保留个人最佳。榜上的每个分数都经过服务器回放校验。'}
          </p>

          <div role="tablist" aria-label={isEn ? 'Choose game' : '选择游戏'} className="mx-auto mt-8 inline-flex flex-wrap justify-center gap-1.5 rounded-2xl border border-white/12 bg-[#081234]/70 p-1.5 backdrop-blur-xl">
            {games.map((g) => {
              const active = g.id === gameId;
              return (
                <button
                  key={g.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setGameId(g.id)}
                  className={`relative cursor-pointer rounded-xl px-4 py-2 text-sm font-black transition-colors ${active ? 'text-[#051030]' : 'text-blue-100/75 hover:text-white'}`}
                >
                  {active && (
                    <motion.span
                      layoutId="board-tab"
                      className="absolute inset-0 -z-10 rounded-xl"
                      style={{ backgroundColor: g.accent }}
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  {g.title}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="relative pb-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <AnimatePresence mode="wait">
            <motion.div key={gameId} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {board ? <Podium rows={rows} game={game} mine={mine} /> : <div className="h-72" />}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      <section className="relative pb-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          {status === 'guest' && (
            <div className="mb-5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-[#0be08b]/40 bg-[#0be08b]/10 p-4 sm:flex-row sm:items-center">
              <p className="text-sm text-blue-50">{isEn ? 'Sign in to see your own rank highlighted.' : '登录后会高亮显示你自己的排名。'}</p>
              <button type="button" onClick={openLogin} className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0be08b] px-4 py-2 text-sm font-black text-[#051030]">
                <LogIn className="h-4 w-4" /> {isEn ? 'Sign in' : '登录'}
              </button>
            </div>
          )}

          <ol className="space-y-2">
            {rows.slice(3).map((r, i) => {
              const index = i + 3;
              const me = index === mine;
              return (
                <motion.li
                  key={gameId + index}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-5%' }}
                  transition={{ duration: 0.35, delay: Math.min(i, 8) * 0.03 }}
                  className={`flex items-center gap-4 rounded-2xl border px-4 py-3 ${me ? 'border-transparent bg-white/14' : 'border-white/8 bg-white/[0.03]'}`}
                  style={me ? { boxShadow: `inset 0 0 0 1.5px ${game.accent}` } : undefined}
                >
                  <span className="np-latin w-8 text-right text-sm font-black text-blue-100/50">{index + 1}</span>
                  <img src={avatarUrl(r.avatarKey)} alt="" width={36} height={36} loading="lazy" className="h-9 w-9 rounded-xl object-cover" />
                  <span className="np-latin min-w-0 flex-1 truncate font-bold">
                    {r.nickname}
                    {me && <span className="ml-2 rounded-md bg-[#0be08b] px-1.5 py-0.5 text-[10px] font-black text-[#051030]">{isEn ? 'YOU' : '我'}</span>}
                  </span>
                  <span className="np-latin text-base font-black" style={{ color: game.accent }}>
                    {r.score.toLocaleString()}
                  </span>
                </motion.li>
              );
            })}
          </ol>

          {board && rows.length === 0 && (
            <p className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-10 text-center text-blue-100/70">
              {isEn ? 'No scores yet for this game.' : '这款游戏还没有人上榜。'}{' '}
              <AppLink href={game.route} className="font-black" style={{ color: game.accent }}>
                {isEn ? 'Play now →' : '去玩一局 →'}
              </AppLink>
            </p>
          )}
          {failed && (
            <p className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-10 text-center text-blue-100/70">
              {isEn ? 'Could not load the leaderboard. Please refresh.' : '榜单加载失败，请刷新重试。'}
            </p>
          )}
          {board && rows.length > 0 && (
            <div className="mt-8 text-center">
              <AppLink
                href={game.route}
                className="inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-base font-black text-[#051030]"
                style={{ backgroundColor: game.accent }}
              >
                {isEn ? `Play ${game.title}` : `去玩${game.title}`}
              </AppLink>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
