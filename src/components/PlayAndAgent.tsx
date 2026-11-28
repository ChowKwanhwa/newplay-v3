import { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionTemplate, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { getSiteContent, type GameCardItem } from '../data/content';
import { useLanguage } from '../i18n/LanguageContext';
import { ActionButton } from './ActionButton';
import { TiltCard } from './TiltCard';

interface PlayAndAgentProps {
  onSelectGame: (game: GameCardItem) => void;
  onOpenFortune: () => void;
}

const AGENT_PROMPTS = {
  zh: {
    game: {
      tag: 'PLAI · 游戏搭子模式',
      line: '「想轻松动脑？我陪你开一局 2048，连击策略我都帮你盯好了！」',
    },
    music: {
      tag: 'PLAI · 心情 DJ 模式',
      line: '「已捕捉到你的频率 ♫ 正在为你调配一首带薄荷气泡感的专属 BGM！」',
    },
    style: {
      tag: 'PLAI · 潮流造型模式',
      line: '「今天换电光蓝还是多巴胺黄？把『我喜欢』直接穿在身上！」',
    },
  },
  en: {
    game: {
      tag: 'PLAI · CO-OP GAMING MODE',
      line: '"Craving a quick brain teaser? Let\'s drop into 2048—I\'ve got your combo radar covered!"',
    },
    music: {
      tag: 'PLAI · MOOD DJ MODE',
      line: '"Locked onto your vibe ♫ Mixing a sparkling neon-mint BGM track tailored for right now!"',
    },
    style: {
      tag: 'PLAI · STYLE LAB MODE',
      line: '"Electric cobalt or dopamine yellow today? Let\'s wear what feels unmistakably like you!"',
    },
  },
} as const;

export function PlayAndAgent({ onSelectGame, onOpenFortune }: PlayAndAgentProps) {
  const { lang, isEn } = useLanguage();
  const { gameCards, quickPlayLinks } = getSiteContent(lang);

  const galleryRef = useRef<HTMLElement>(null);
  const agentRef = useRef<HTMLElement>(null);

  const { scrollYProgress: galleryScroll } = useScroll({
    target: galleryRef,
    offset: ['start end', 'end start'],
  });
  const leftColY = useTransform(galleryScroll, [0, 1], [24, -24]);
  const rightColY = useTransform(galleryScroll, [0, 1], [68, -44]);

  const { scrollYProgress: agentScroll } = useScroll({
    target: agentRef,
    offset: ['start end', 'end start'],
  });
  const watermarkX = useTransform(agentScroll, [0, 1], [-80, 90]);
  const cueLeftX = useTransform(agentScroll, [0, 0.45], [-60, 0]);
  const cueRightX = useTransform(agentScroll, [0, 0.45], [60, 0]);
  const plaiScale = useTransform(agentScroll, [0, 0.45, 1], [0.9, 1.03, 0.98]);

  const [agentMood, setAgentMood] = useState<'game' | 'music' | 'style'>('game');

  const agentMx = useMotionValue(0);
  const agentMy = useMotionValue(0);
  const agentSpotX = useMotionValue(50);
  const agentSpotY = useMotionValue(50);
  const smoothAgentMx = useSpring(agentMx, { stiffness: 150, damping: 18 });
  const smoothAgentMy = useSpring(agentMy, { stiffness: 150, damping: 18 });
  const smoothAgentSpotX = useSpring(agentSpotX, { stiffness: 140, damping: 22 });
  const smoothAgentSpotY = useSpring(agentSpotY, { stiffness: 140, damping: 22 });

  const agentPlaiX = useTransform(smoothAgentMx, [-0.5, 0.5], [-54, 54]);
  const agentPlaiY = useTransform(smoothAgentMy, [-0.5, 0.5], [-32, 32]);
  const agentPlaiRot = useTransform(smoothAgentMx, [-0.5, 0.5], [-9, 9]);
  const cue1MouseX = useTransform(smoothAgentMx, [-0.5, 0.5], [38, -38]);
  const cue1MouseY = useTransform(smoothAgentMy, [-0.5, 0.5], [26, -26]);
  const cue2MouseX = useTransform(smoothAgentMx, [-0.5, 0.5], [-42, 42]);
  const cue2MouseY = useTransform(smoothAgentMy, [-0.5, 0.5], [30, -30]);
  const cue3MouseX = useTransform(smoothAgentMx, [-0.5, 0.5], [44, -44]);
  const cue3MouseY = useTransform(smoothAgentMy, [-0.5, 0.5], [-28, 28]);
  const agentSpotlight = useMotionTemplate`radial-gradient(560px circle at ${smoothAgentSpotX}% ${smoothAgentSpotY}%, rgba(11, 224, 139, 0.3), rgba(35, 75, 255, 0.22) 45%, transparent 74%)`;

  function handleAgentMove(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    agentMx.set(px - 0.5);
    agentMy.set(py - 0.5);
    agentSpotX.set(px * 100);
    agentSpotY.set(py * 100);
  }

  function handleAgentLeave() {
    agentMx.set(0);
    agentMy.set(0);
    agentSpotX.set(50);
    agentSpotY.set(50);
  }

  const activePrompt = AGENT_PROMPTS[lang][agentMood];

  return (
    <>
      {/* 04 · Play Universe */}
      <section
        id="play-gallery"
        ref={galleryRef}
        className="relative overflow-hidden bg-[#0b1638] py-20 text-[#f5f8ff] sm:py-28"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-10 h-[420px] w-[420px] rounded-full bg-[#234bff]/20 blur-[140px]"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold tracking-wider text-[#a8f5d5]">
            {isEn ? 'Play doesn\'t have to be sweaty.' : '好玩，不必很厉害。'}
          </p>
          <div className="mt-3 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="text-4xl font-black leading-[1.12] tracking-[-0.04em] sm:text-6xl lg:text-[70px]">
              {isEn ? (
                <>
                  Take a Breather.
                  <br />
                  Just Have Fun.
                </>
              ) : (
                <>
                  休息一下，
                  <br />
                  开心就好。
                </>
              )}
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-blue-100/80 sm:text-base">
              {isEn ? (
                <>
                  No grinding, nothing to prove.
                  <br />
                  Pick what sparks your mood and jump in.
                </>
              ) : (
                <>
                  不用闯关，也不用证明什么。
                  <br />
                  挑一个喜欢的，轻松开始。
                </>
              )}
            </p>
          </div>

          {/* 3 Tactile Pop-Sticker Quick-Play Cards */}
          <nav
            aria-label={isEn ? 'Quick play entries' : '休闲体验入口'}
            className="mt-10 grid gap-4 sm:mt-14 md:grid-cols-3"
          >
            {quickPlayLinks.map((item, idx) => (
              <motion.button
                key={item.gameId}
                type="button"
                data-plai-hint={
                  item.gameId === 'fortune'
                    ? isEn
                      ? 'Zodiac Fortune!'
                      : '抽星座幸运签!'
                    : item.gameId === 'jump'
                    ? isEn
                      ? 'Jump in!'
                      : '跳一跳!'
                    : isEn
                    ? 'Mood Music!'
                    : '听点音乐!'
                }
                onClick={() => {
                  if (item.gameId === 'jump') {
                    const jumpCard = gameCards.find((g) => g.id === 'jump');
                    if (jumpCard) onSelectGame(jumpCard);
                  } else if (item.gameId === 'fortune') {
                    onOpenFortune();
                  } else {
                    document.querySelector('#workshop')?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                whileHover={{ y: -6, scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                style={{
                  backgroundColor: item.bg,
                  boxShadow: '0 6px 0 rgba(4, 10, 36, 0.85), 0 18px 36px rgba(3, 9, 32, 0.35)',
                }}
                className="group flex min-h-[118px] w-full cursor-pointer flex-col justify-center gap-2 rounded-[22px] border-2 border-[#0a1333] p-6 text-left text-[#14234a] sm:min-h-[138px] sm:p-7"
              >
                <span className="text-xs font-extrabold opacity-75">{item.eyebrow}</span>
                <div className="flex w-full items-center justify-between">
                  <b className="text-2xl font-black tracking-tight sm:text-3xl">
                    {item.title}
                  </b>
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#14234a] bg-white text-xl font-black shadow-[3px_3px_0_#14234a] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110">
                    {item.icon}
                  </span>
                </div>
              </motion.button>
            ))}
          </nav>

          {/* 4 Asymmetric Editorial 3D Bento Game Cards */}
          <div className="mt-14 grid grid-cols-1 gap-7 md:grid-cols-12 md:gap-8">
            {gameCards.map((game, idx) => {
              const isRight = game.key === 'puzzle' || game.key === 'poker';
              const spanClass =
                game.key === 'tower'
                  ? 'md:col-span-8 md:h-[580px]'
                  : game.key === 'puzzle'
                  ? 'md:col-span-4 md:mt-10 md:h-[520px]'
                  : game.key === 'jump'
                  ? 'md:col-span-7 md:h-[520px]'
                  : 'md:col-span-5 md:mt-10 md:h-[520px]';

              const isLight = game.key === 'jump' || game.key === 'poker';
              const shapeClass =
                game.key === 'puzzle'
                  ? 'rounded-t-[170px] rounded-b-2xl bg-[#46588c]'
                  : 'rounded-[22px]';

              return (
                <motion.div
                  key={game.id}
                  style={{ y: isRight ? rightColY : leftColY }}
                  initial={{ opacity: 0, y: 36 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.16 }}
                  transition={{ duration: 0.65, delay: idx * 0.08, ease: [0.22, 1, 0.36, 1] }}
                  className={`h-[430px] will-change-transform sm:h-[480px] ${spanClass}`}
                >
                  <TiltCard
                    maxTilt={5}
                    className={`group h-full w-full border border-white/12 shadow-[0_22px_58px_rgba(3,9,30,0.48)] ${shapeClass}`}
                  >
                    <button
                      type="button"
                      data-plai-hint={isEn ? 'Play now!' : '来一局!'}
                      onClick={() => onSelectGame(game)}
                      className={`relative block h-full w-full cursor-pointer overflow-hidden text-left ${shapeClass}`}
                    >
                      <img
                        src={game.image}
                        alt={game.label}
                        loading="lazy"
                        className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-108 ${
                          game.key === 'puzzle'
                            ? 'top-auto h-[62%]'
                            : game.key === 'poker'
                            ? 'top-auto h-[80%]'
                            : ''
                        }`}
                      />

                      {game.key === 'tower' && (
                        <div className="absolute inset-0 bg-gradient-to-t from-[#060f28]/95 via-[#060f28]/25 to-[#060f28]/45" />
                      )}
                      {game.key === 'puzzle' && (
                        <div className="absolute inset-0 bg-gradient-to-b from-[#2f4178] via-[#2f4178]/85 via-38% to-transparent" />
                      )}
                      {game.key === 'jump' && (
                        <div className="absolute inset-0 bg-gradient-to-b from-[#d8f1ff]/80 via-transparent to-[#071940]/40" />
                      )}
                      {game.key === 'poker' && (
                        <div className="absolute inset-0 bg-gradient-to-b from-[#dceaf5] via-[#dceaf5]/35 to-transparent" />
                      )}

                      <div
                        className={`relative flex h-full flex-col justify-between p-6 sm:p-8 ${
                          isLight ? 'text-[#101e3c]' : 'text-white'
                        } ${game.key === 'puzzle' ? 'items-center text-center' : ''}`}
                      >
                        <div className={game.key === 'tower' ? 'mb-4 mt-auto' : ''}>
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-extrabold ${
                              isLight
                                ? 'bg-[#101e3c]/12 text-[#101e3c]'
                                : 'bg-white/14 text-[#a8f5d5] backdrop-blur-md'
                            }`}
                          >
                            {game.label}
                          </span>
                          <h3 className="mt-3 text-3xl font-black leading-[1.12] tracking-tight sm:text-5xl">
                            {game.line1}
                            <br />
                            {game.line2}
                          </h3>
                        </div>

                        <div
                          className={`flex items-center justify-between gap-3 ${
                            game.key === 'puzzle' ? 'w-full justify-center' : ''
                          }`}
                        >
                          <span
                            className={
                              game.key === 'jump'
                                ? 'inline-flex items-center gap-1 rounded-xl border-2 border-[#101e3c] bg-[#ffe44d] px-4 py-2 text-xs font-extrabold text-[#101e3c] shadow-[3px_3px_0_#101e3c] transition-transform group-hover:-translate-y-0.5'
                                : `text-sm font-semibold ${
                                    isLight ? 'text-[#1b2e59]' : 'text-blue-100/90'
                                  }`
                            }
                          >
                            {game.desc}
                          </span>

                          {game.key !== 'puzzle' && (
                            <span
                              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110 ${
                                isLight
                                  ? 'border-[#101e3c] bg-[#101e3c] text-[#ffe44d]'
                                  : 'border-[#0a1333] bg-[#ffe44d] text-[#05289c] shadow-[3px_3px_0_#234bff]'
                              }`}
                            >
                              <ArrowUpRight className="h-4 w-4" />
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  </TiltCard>
                </motion.div>
              );
            })}
          </div>

          <div className="mt-16 flex flex-wrap items-center gap-5 border-t border-white/12 pt-8">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#0a1333] bg-[#ffe44d] text-[#05289c] shadow-[4px_4px_0_#234bff]">
              <Sparkles className="h-7 w-7" />
            </span>
            <b className="text-xl font-black leading-snug sm:text-2xl">
              {isEn ? (
                <>
                  Every spark of fun carries
                  <br />
                  Plai's imagination.
                </>
              ) : (
                <>
                  每一种好玩，
                  <br />
                  都有普莱的想象力。
                </>
              )}
            </b>
            <div className="ml-auto flex flex-wrap items-center gap-3">
              <ActionButton variant="arcade" tone="yellow" size="md" href="/games/">
                {isEn ? 'Enter Game Universe' : '进入好玩宇宙'}
              </ActionButton>
              <ActionButton variant="cyber" tone="mint" size="md" href="#agent">
                {isEn ? 'Meet Your AI Buddy' : '认识你的 AI 搭子'}
              </ActionButton>
            </div>
          </div>
        </div>
      </section>

      {/* 05 · Plai AI Agent */}
      <section
        id="agent"
        ref={agentRef}
        onPointerMove={handleAgentMove}
        onPointerLeave={handleAgentLeave}
        className="relative overflow-hidden bg-gradient-to-b from-[#09122b] via-[#1d2268] to-[#0f3860] py-20 text-white sm:py-28"
      >
        <motion.div
          aria-hidden="true"
          style={{ background: agentSpotlight }}
          className="pointer-events-none absolute inset-0 z-0"
        />
        <div
          aria-hidden="true"
          className="np-aurora pointer-events-none absolute -left-[18%] top-[18%] h-[420px] w-[75%] rounded-full bg-gradient-to-r from-[#0be08b]/32 via-[#28b7ff]/38 to-transparent blur-[95px]"
        />
        <div
          aria-hidden="true"
          className="np-aurora pointer-events-none absolute -right-[15%] bottom-[10%] h-[460px] w-[80%] rounded-full bg-gradient-to-l from-[#8358ff]/42 via-[#234bff]/32 to-transparent blur-[110px]"
          style={{ animationDelay: '-4s' }}
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold tracking-wider text-[#a8f5d5]">
            {isEn ? 'Plai AI Agent' : '普莱 AI Agent'}
          </p>
          <div className="mt-3 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="text-4xl font-black leading-[1.1] tracking-tight sm:text-6xl lg:text-[78px]">
              {isEn ? (
                <>
                  One Plai,
                  <br />
                  Infinite Possibilities.
                </>
              ) : (
                <>
                  一个普莱，
                  <br />
                  无限种可能。
                </>
              )}
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-blue-100/85 sm:text-base">
              {isEn ? (
                <>
                  <span className="hidden sm:inline">
                    Your playful co-pilot inside games,
                    <br />
                    and your wildest creative partner.
                  </span>
                  <span className="sm:hidden">Games, music, style—follow the spark.</span>
                </>
              ) : (
                <>
                  <span className="hidden sm:inline">
                    游戏里的灵感搭子，
                    <br />
                    也是你天马行空的共创伙伴。
                  </span>
                  <span className="sm:hidden">游戏、音乐、造型，跟着灵感走。</span>
                </>
              )}
            </p>
          </div>

          {/* Interactive Live Speech Bubble */}
          <div className="mx-auto mt-8 flex justify-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={agentMood + lang}
                initial={{ opacity: 0, y: 12, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 320, damping: 26 }}
                aria-live="polite"
                className="max-w-xl rounded-2xl border border-[#0be08b]/45 bg-[#0a1333]/80 px-5 py-3.5 text-center shadow-[0_14px_40px_rgba(0,0,0,0.35)] backdrop-blur-xl"
              >
                <span className="np-latin block text-[10px] font-extrabold tracking-[0.18em] text-[#ffe44d]">
                  {activePrompt.tag} ·{' '}
                  {isEn ? 'MOVE CURSOR & CLICK CARDS TO INTERACT' : '移动鼠标与点击下方卡片互动'}
                </span>
                <p className="mt-1 text-sm font-bold text-white sm:text-base">
                  {activePrompt.line}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Centerpiece Stage */}
          <div className="relative mx-auto mt-4 flex h-[430px] max-w-5xl items-center justify-center sm:h-[600px]">
            <motion.strong
              aria-hidden="true"
              style={{ x: watermarkX }}
              className="np-latin pointer-events-none select-none text-[130px] font-black leading-none tracking-[-0.06em] text-white/[0.08] will-change-transform sm:text-[260px] lg:text-[320px]"
            >
              PLAI
            </motion.strong>

            <motion.div
              style={{ scale: plaiScale }}
              className="pointer-events-none absolute z-20 flex h-[84%] items-center justify-center"
            >
              <motion.img
                data-agent-plai
                src="/assets/brand/plai-agent-transparent.png"
                alt={isEn ? 'Plai AI Agent' : '普莱 AI Agent'}
                loading="lazy"
                style={{ x: agentPlaiX, y: agentPlaiY, rotate: agentPlaiRot }}
                className="np-float h-full w-auto object-contain drop-shadow-[0_28px_60px_rgba(3,10,36,0.65)] will-change-transform"
              />
            </motion.div>

            {/* Orbiting Cue 1: 2048 */}
            <motion.div style={{ x: cueLeftX }} className="absolute left-[2%] top-[22%] z-30 sm:left-[7%]">
              <motion.button
                type="button"
                data-plai-hint={isEn ? 'Chat with me!' : '点我聊聊!'}
                onClick={() => setAgentMood('game')}
                style={{ x: cue1MouseX, y: cue1MouseY }}
                whileHover={{ scale: 1.09, rotate: -5 }}
                whileTap={{ scale: 0.96 }}
                className={`flex h-[112px] w-[112px] -rotate-[11deg] cursor-pointer flex-col justify-between rounded-[22px] border-2 bg-[#ffe367] p-3.5 text-left text-[#14234a] shadow-[6px_6px_0_#0a1333,0_18px_42px_rgba(4,10,36,0.45)] will-change-transform sm:h-[156px] sm:w-[156px] sm:p-5 ${
                  agentMood === 'game' ? 'border-white ring-4 ring-[#ffe367]/45' : 'border-[#0a1333]'
                }`}
              >
                <b className="np-latin text-2xl font-black sm:text-4xl">2048</b>
                <span className="text-xs font-extrabold sm:text-sm">
                  {isEn ? 'Smart Moves' : '玩出新招'}
                </span>
              </motion.button>
            </motion.div>

            {/* Orbiting Cue 2: Music Equalizer */}
            <motion.div style={{ x: cueRightX }} className="absolute right-[2%] top-[20%] z-30 sm:right-[4%]">
              <motion.button
                type="button"
                data-plai-hint={isEn ? 'Listen!' : '听听看!'}
                onClick={() => setAgentMood('music')}
                style={{ x: cue2MouseX, y: cue2MouseY }}
                whileHover={{ scale: 1.09, rotate: 4 }}
                whileTap={{ scale: 0.96 }}
                className={`flex h-[112px] w-[138px] rotate-[8deg] cursor-pointer flex-col justify-between rounded-[22px] border-2 bg-[#bdadfa] p-3.5 text-left text-[#14234a] shadow-[6px_6px_0_#0a1333,0_18px_42px_rgba(4,10,36,0.45)] will-change-transform sm:h-[146px] sm:w-[196px] sm:p-5 ${
                  agentMood === 'music' ? 'border-white ring-4 ring-[#bdadfa]/45' : 'border-[#0a1333]'
                }`}
              >
                <div className="flex h-10 w-full items-end gap-1.5 sm:h-14">
                  {[28, 42, 54, 34, 62, 38, 52, 32, 46].map((h, i) => (
                    <span
                      key={i}
                      className="np-eq-bar flex-1 rounded-full bg-[#243266]"
                      style={{
                        height: `${h}%`,
                        ['--eq-delay' as string]: `${-i * 0.14}s`,
                      }}
                    />
                  ))}
                </div>
                <span className="text-xs font-extrabold sm:text-sm">
                  {isEn ? 'Hear the Spark' : '听见灵感'}
                </span>
              </motion.button>
            </motion.div>

            {/* Orbiting Cue 3: Style Expression */}
            <motion.div style={{ x: cueRightX }} className="absolute bottom-[8%] right-[4%] z-30 sm:right-[6%]">
              <motion.button
                type="button"
                data-plai-hint={isEn ? 'Switch look!' : '换个造型!'}
                onClick={() => setAgentMood('style')}
                style={{ x: cue3MouseX, y: cue3MouseY }}
                whileHover={{ scale: 1.09, rotate: -3 }}
                whileTap={{ scale: 0.96 }}
                className={`flex h-[108px] w-[124px] -rotate-[7deg] cursor-pointer flex-col justify-between rounded-[22px] border-2 bg-[#8de9e6] p-3.5 text-left text-[#14234a] shadow-[6px_6px_0_#0a1333,0_18px_42px_rgba(4,10,36,0.45)] will-change-transform sm:h-[142px] sm:w-[166px] sm:p-5 ${
                  agentMood === 'style' ? 'border-white ring-4 ring-[#8de9e6]/45' : 'border-[#0a1333]'
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="h-5 w-5 rounded-full bg-[#234bff]" />
                  <span className="h-5 w-5 rounded-full bg-[#ffe44d]" />
                  <span className="h-5 w-5 rounded-full bg-[#ff5ea8]" />
                </div>
                <span className="text-xs font-extrabold sm:text-sm">
                  {isEn ? 'Own Your Style' : '表达自己'}
                </span>
              </motion.button>
            </motion.div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-5 border-t border-white/15 pt-8 sm:flex-row sm:items-center">
            <p className="text-2xl font-black leading-snug sm:text-3xl">
              {isEn ? (
                <>
                  More than a chat buddy.
                  <br />
                  Plai brings your wildest ideas to play.
                </>
              ) : (
                <>
                  不止陪你聊聊。
                  <br />
                  更陪你，把想法玩出来。
                </>
              )}
            </p>
            <ActionButton variant="arcade" tone="mint" size="md" href="/studio/">
              {isEn ? 'Enter Plai Studio' : '走进普莱工坊'}
            </ActionButton>
          </div>
        </div>
      </section>
    </>
  );
}
