import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowDown, Coins, Gamepad2, LogIn, Trophy } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLink } from '../router/RouterContext';
import { GameSubNav } from '../components/games/GameSubNav';
import { GameFrame } from '../components/arcade/GameFrame';
import { TopBoard } from '../components/arcade/TopBoard';
import { RevealText } from '../motion/RevealText';
import { VelocityMarquee } from '../motion/VelocityMarquee';
import { useAccount } from '../account/AccountContext';
import { getArcadeGame, getArcadeGames, type ArcadeGame } from '../data/arcadeGames';
import type { GameId } from '../account/api';

function Hero({ game }: { game: ArcadeGame }) {
  const { isEn } = useLanguage();
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const p = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.3 });
  const bgScale = useTransform(p, [0, 1], [1.08, 1.35]);
  const bgY = useTransform(p, [0, 1], ['0%', '18%']);
  const textY = useTransform(p, [0, 1], ['0%', '-40%']);
  const fade = useTransform(p, [0, 0.7], [1, 0]);

  return (
    <section ref={ref} className="relative flex min-h-[34svh] items-end overflow-hidden pb-8 pt-10 sm:min-h-[52svh] sm:pb-14 sm:pt-20">
      <motion.div className="pointer-events-none absolute inset-0" style={reduce ? undefined : { scale: bgScale, y: bgY }}>
        <img
          src={game.image}
          onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
          alt=""
          className="h-full w-full object-cover opacity-60"
        />
      </motion.div>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060f2d] via-[#060f2d]/55 to-[#060f2d]/30" />
      <div
        className="pointer-events-none absolute inset-0 mix-blend-screen"
        style={{ background: `radial-gradient(60% 50% at 80% 20%, ${game.accent}33, transparent 70%)` }}
      />
      <div className="np-grid-overlay pointer-events-none absolute inset-0 opacity-[0.14]" />

      <motion.div
        className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8"
        style={reduce ? undefined : { y: textY, opacity: fade }}
      >
        <motion.span
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="np-latin inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-[11px] font-black tracking-[0.22em]"
          style={{ borderColor: game.accent + '66', background: game.accent + '1f', color: game.accent2 }}
        >
          <Gamepad2 className="h-3.5 w-3.5" /> {game.kicker}
        </motion.span>

        <h1 className="mt-4 text-[clamp(2.4rem,8.5vw,7.5rem)] font-black leading-[0.92] tracking-[-0.03em]">
          <RevealText text={game.headline[0]} className="block" />
          <span className="block" style={{ color: game.accent, filter: `drop-shadow(0 0 36px ${game.accent}55)` }}>
            <RevealText text={game.headline[1]} delay={0.15} />
          </span>
        </h1>

        <div className="mt-5 grid gap-4 sm:mt-8 sm:gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.35 }}
            className="hidden max-w-xl text-base leading-relaxed text-blue-100/85 sm:block sm:text-lg"
          >
            {game.intro}
            <span className="np-latin mt-3 block text-xs font-black tracking-[0.18em] text-blue-100/55">{game.controls}</span>
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.45 }}
            className="flex flex-wrap gap-3"
          >
            <button
              type="button"
              onClick={() => document.getElementById('play')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="group inline-flex cursor-pointer items-center gap-2 rounded-2xl px-6 py-3.5 text-base font-black text-[#051030] shadow-[0_14px_40px_rgba(0,0,0,0.35)] transition hover:-translate-y-0.5"
              style={{ backgroundColor: game.accent }}
            >
              {isEn ? 'Play now' : '马上开玩'}
              <ArrowDown className="h-4 w-4 transition group-hover:translate-y-0.5" />
            </button>
            <AppLink
              href={`/leaderboard/?game=${game.id}`}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/5 px-5 py-3.5 text-base font-black text-white backdrop-blur-md transition hover:border-white/50"
            >
              <Trophy className="h-4 w-4" /> {isEn ? 'Leaderboard' : '排行榜'}
            </AppLink>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}

function AccountCard({ game }: { game: ArcadeGame }) {
  const { isEn } = useLanguage();
  const { status, user, balance, openLogin } = useAccount();
  if (status === 'user' && user) {
    return (
      <div className="rounded-[26px] border border-white/12 bg-white/[0.04] p-5">
        <p className="text-xs font-bold text-blue-100/60">{isEn ? 'Playing as' : '当前玩家'}</p>
        <div className="mt-2 flex items-center justify-between gap-3">
          <span className="np-latin truncate text-lg font-black">{user.nickname}</span>
          <span className="np-latin inline-flex items-center gap-1.5 rounded-lg bg-[#ffe44d]/14 px-2.5 py-1 text-sm font-black text-[#ffe44d]">
            <Coins className="h-4 w-4" /> {balance ?? '—'}
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-blue-100/60">
          {isEn ? 'Finished runs are submitted and checked automatically.' : '每局结束后自动提交，服务器校验后更新榜单。'}
        </p>
      </div>
    );
  }
  return (
    <div className="rounded-[26px] border p-5" style={{ borderColor: game.accent + '55', background: game.accent + '12' }}>
      <p className="text-base font-black">{isEn ? 'Play first, save later' : '先玩，再保存成绩'}</p>
      <p className="mt-1.5 text-sm leading-relaxed text-blue-100/75">
        {game.id === 'snake'
          ? isEn
            ? 'Guests can play freely. Sign in before a run to enter the leaderboard.'
            : '游客可以直接试玩；开局前登录，成绩才会进入排行榜。'
          : isEn
            ? 'Guests can play right away. Sign in at the end of a run to save it to the leaderboard.'
            : '游客可以直接开玩，一局结束后登录即可把这局成绩存进排行榜。'}
      </p>
      <button
        type="button"
        onClick={openLogin}
        className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-black text-[#051030]"
        style={{ backgroundColor: game.accent }}
      >
        <LogIn className="h-4 w-4" /> {isEn ? 'Sign in' : '登录'}
      </button>
    </div>
  );
}

function Arena({ game }: { game: ArcadeGame }) {
  return (
    <section id="arena" className="relative scroll-mt-[140px] pb-10 pt-2 sm:py-16">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:px-8">
        <motion.div
          id="play"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="scroll-mt-[140px] pb-16"
        >
          <GameFrame src={game.frameSrc} title={game.title} accent={game.accent} aspect={game.aspect} />
        </motion.div>
        <div className="space-y-4 lg:sticky lg:top-32 lg:self-start">
          <TopBoard gameId={game.id} accent={game.accent} scoreLabel={game.scoreLabel} />
          <AccountCard game={game} />
          <div className="rounded-[26px] border border-white/12 bg-white/[0.04] p-5">
            <p className="flex items-center gap-2 text-base font-black">
              <Coins className="h-4 w-4 text-[#ffe44d]" /> {game.points.title}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-blue-100/70">{game.points.body}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Rules: a sticky title on the left, cards that light up as each scrolls through the middle. */
function Rules({ game }: { game: ArcadeGame }) {
  const { isEn } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 70%', 'end 60%'] });
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 28 });

  return (
    <section className="relative py-20 sm:py-28">
      <div ref={ref} className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:px-8">
        <div className="lg:sticky lg:top-36 lg:self-start">
          <p className="np-latin text-xs font-black tracking-[0.3em]" style={{ color: game.accent }}>
            HOW TO PLAY
          </p>
          <h2 className="mt-3 text-4xl font-black leading-tight sm:text-6xl">
            <RevealText text={isEn ? 'Rules in four moves' : '四步看懂玩法'} />
          </h2>
          <div className="mt-8 hidden h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-white/10 lg:block">
            <motion.div className="h-full origin-left rounded-full" style={{ scaleX: bar, background: game.accent }} />
          </div>
        </div>
        <ol className="space-y-5">
          {game.steps.map((s, i) => (
            <motion.li
              key={s.title}
              initial={{ opacity: 0.25, x: 40, filter: 'blur(6px)' }}
              whileInView={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
              viewport={{ margin: '-35% 0px -35% 0px' }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="group relative overflow-hidden rounded-[26px] border border-white/12 bg-[#081234]/70 p-6 backdrop-blur-xl sm:p-8"
            >
              <span
                className="np-latin pointer-events-none absolute -right-2 -top-6 text-[8rem] font-black leading-none opacity-[0.08]"
                style={{ color: game.accent }}
              >
                0{i + 1}
              </span>
              <p className="np-latin text-xs font-black tracking-[0.25em]" style={{ color: game.accent }}>
                STEP 0{i + 1}
              </p>
              <h3 className="mt-2 text-2xl font-black">{s.title}</h3>
              <p className="mt-2 max-w-lg leading-relaxed text-blue-100/75">{s.body}</p>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function MoreGames({ current }: { current: GameId }) {
  const { lang, isEn } = useLanguage();
  const others = getArcadeGames(lang).filter((g) => g.id !== current);
  return (
    <section className="relative pb-24 pt-6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-black sm:text-3xl">{isEn ? 'Next game' : '再来一款'}</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {others.map((g, i) => (
            <motion.div
              key={g.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08, duration: 0.5 }}
            >
              <AppLink
                href={g.route}
                className="group relative block h-44 overflow-hidden rounded-[24px] border border-white/12"
              >
                <img
                  src={g.image}
                  alt=""
                  onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = 'none')}
                  className="absolute inset-0 h-full w-full object-cover opacity-60 transition duration-700 group-hover:scale-110 group-hover:opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#060f2d] via-[#060f2d]/40 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-5">
                  <p className="np-latin text-[10px] font-black tracking-[0.2em]" style={{ color: g.accent }}>
                    {g.kicker}
                  </p>
                  <p className="mt-1 text-xl font-black">{g.title} →</p>
                </div>
              </AppLink>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ArcadeGamePage({ gameId }: { gameId: GameId }) {
  const { lang } = useLanguage();
  const game = getArcadeGame(lang, gameId);
  return (
    <div id={`arcade-${game.id}`} className="min-h-screen overflow-x-clip bg-[#060f2d] text-white">
      <GameSubNav />
      <Hero game={game} />
      <Arena game={game} />
      <VelocityMarquee
        items={[game.title, 'NEWPLAY ARCADE', game.controls, 'LEADERBOARD', game.kicker]}
        className="np-latin border-y border-white/10 bg-[#050b22] py-4 text-2xl font-black uppercase tracking-tight text-white/80 sm:text-4xl"
      />
      <Rules game={game} />
      <MoreGames current={game.id} />
    </div>
  );
}
