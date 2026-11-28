import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import { ChevronDown, Sparkles, X } from 'lucide-react';
import { getSiteContent, type TeamRoleItem } from '../data/content';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLink } from '../router/RouterContext';
import { ActionButton } from './ActionButton';
import { TiltCard } from './TiltCard';

const FASHION_THEMES = [
  { hex: '#234bff', zh: '赛博电光蓝', en: 'Cyber Cobalt', bg: '#dce7ff', badgeBg: '#234bff', badgeText: '#ffffff' },
  { hex: '#ffe44d', zh: '多巴胺荧光黄', en: 'Dopamine Yellow', bg: '#fff3ba', badgeBg: '#101b42', badgeText: '#ffe44d' },
  { hex: '#0be08b', zh: '清透薄荷系', en: 'Neon Mint', bg: '#d4faec', badgeBg: '#05289c', badgeText: '#a8f5d5' },
  { hex: '#c6b8ff', zh: '迷幻霓虹紫', en: 'Hyper Lavender', bg: '#efe4ff', badgeBg: '#5b28e8', badgeText: '#ffffff' },
] as const;

const MUSIC_MOODS = [
  { id: 'hype', zh: '⚡ 燃系开黑', en: '⚡ Hype Squad', speed: '0.68s', barA: '#234bff', barB: '#ff5d2a', bg: '#ffde4d' },
  { id: 'breeze', zh: '🌊 轻快出逃', en: '🌊 Breezy Escape', speed: '1.05s', barA: '#079c73', barB: '#234bff', bg: '#d3fbe8' },
  { id: 'chill', zh: '🌙 深夜松弛', en: '🌙 Late-Night Chill', speed: '1.55s', barA: '#5f3bff', barB: '#ff4f9a', bg: '#e4d9ff' },
] as const;

export function TeamWorkshopFooter() {
  const { lang, isEn } = useLanguage();
  const { teamRoles, advisorProfile, studioCards, footerNavs, officialLinks } = getSiteContent(lang);

  const [activeRoleKey, setActiveRoleKey] = useState<TeamRoleItem['role'] | null>(null);
  const [quizStage, setQuizStage] = useState<'register' | 'question' | 'answer'>('register');
  const [chosen, setChosen] = useState<number>(-1);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [fashionThemeIdx, setFashionThemeIdx] = useState(0);
  const [musicMoodIdx, setMusicMoodIdx] = useState(0);
  const [legalDialog, setLegalDialog] = useState<'terms' | 'privacy' | null>(null);

  const teamRef = useRef<HTMLElement>(null);
  const finaleRef = useRef<HTMLElement>(null);

  const { scrollYProgress: teamScroll } = useScroll({
    target: teamRef,
    offset: ['start end', 'center center'],
  });
  const cardSpread0 = useTransform(teamScroll, [0, 1], [36, 0]);
  const cardSpread1 = useTransform(teamScroll, [0, 1], [14, 0]);
  const cardSpread2 = useTransform(teamScroll, [0, 1], [-14, 0]);
  const cardSpread3 = useTransform(teamScroll, [0, 1], [-36, 0]);
  const cardSpreads = [cardSpread0, cardSpread1, cardSpread2, cardSpread3];

  const { scrollYProgress: finaleScroll } = useScroll({
    target: finaleRef,
    offset: ['start end', 'end end'],
  });
  const ringScale = useTransform(finaleScroll, [0, 1], [0.72, 1.15]);
  const finaleTitleScale = useTransform(finaleScroll, [0, 0.85], [0.9, 1]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveRoleKey(null);
        setLegalDialog(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function openQuiz(role: TeamRoleItem) {
    setActiveRoleKey(role.role);
    setQuizStage('register');
    setChosen(-1);
  }

  const activeRole = activeRoleKey ? teamRoles.find((r) => r.role === activeRoleKey) ?? null : null;
  const currentFashion = FASHION_THEMES[fashionThemeIdx];
  const currentMusic = MUSIC_MOODS[musicMoodIdx];

  return (
    <>
      {/* 06 · Core Team */}
      <section
        id="team"
        ref={teamRef}
        className="relative overflow-hidden bg-[#f2f5ff] py-20 text-[#10214b] sm:py-28"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold tracking-wider text-[#234bff]">
            {isEn ? 'Core Team · Plai Squad' : 'Core Team · 普莱小队'}
          </p>
          <div className="mt-3 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <h2 className="text-4xl font-black leading-[1.12] tracking-tight sm:text-6xl lg:text-[68px]">
              {isEn ? (
                <>
                  Four Plais,
                  <br />
                  One Endless Curiosity.
                </>
              ) : (
                <>
                  四个普莱，
                  <br />
                  同一颗好奇心。
                </>
              )}
            </h2>
            <div className="max-w-md">
              <b className="np-latin block text-lg font-bold leading-snug text-[#234bff] sm:text-xl">
                Guess right, Plai give u a surprise!
                <br />
                Pretty fun, huh?
              </b>
              <p className="mt-3 text-sm leading-relaxed text-[#3a4b74]">
                {isEn ? (
                  <>
                    Sign up and guess the secret identities behind the four.
                    <br />
                    Nail the answer to unlock NewCoin reward eligibility.
                  </>
                ) : (
                  <>
                    注册后，猜猜这四位的幕后身份。
                    <br />
                    选对答案，解锁 NewCoin 奖励资格。
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:items-end">
            {teamRoles.map((item, idx) => (
              <motion.div
                key={item.role}
                style={{
                  x: cardSpreads[idx],
                  backgroundColor: item.bg,
                  borderColor: item.border,
                }}
                whileHover={{ y: -12, rotate: 0, scale: 1.02 }}
                transition={{ type: 'spring', stiffness: 260, damping: 22 }}
                className={`np-holo-sweep group relative flex flex-col justify-between overflow-hidden rounded-[26px] border-2 p-4 shadow-[0_14px_34px_rgba(16,33,75,0.08)] will-change-transform transition-shadow hover:shadow-[0_26px_55px_rgba(35,75,255,0.22)] sm:p-6 ${
                  item.role === 'CTO'
                    ? 'lg:min-h-[468px] lg:rotate-[1.5deg]'
                    : item.role === 'CSO'
                    ? 'lg:min-h-[498px] lg:-rotate-[1.5deg]'
                    : 'lg:min-h-[480px]'
                }`}
              >
                <div className="relative mx-auto my-2 flex h-44 w-full items-center justify-center sm:h-60">
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-[#080d1d] transition-transform duration-500 group-hover:scale-105"
                    style={{
                      WebkitMask: `url(${item.silhouette}) center / contain no-repeat`,
                      mask: `url(${item.silhouette}) center / contain no-repeat`,
                    }}
                  />
                  <span className="np-latin relative z-10 text-6xl font-black text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)] transition-transform duration-300 group-hover:scale-125 group-hover:text-[#ffe44d] sm:text-7xl">
                    ?
                  </span>
                </div>

                <div>
                  <h3 className="np-latin text-lg font-black sm:text-2xl">
                    NewPlay {item.role}
                  </h3>
                  <p className="mt-1.5 text-xs font-medium text-[#2c3f6b] sm:text-sm">
                    {item.lead}
                  </p>
                  <div
                    className="mt-4"
                    data-plai-hint={
                      item.role === 'CSO'
                        ? isEn
                          ? 'Coming soon!'
                          : '敬请期待!'
                        : isEn
                        ? 'Guess who?'
                        : '猜猜 TA?'
                    }
                  >
                    <ActionButton
                      variant="sticker"
                      tone="white"
                      size="sm"
                      magnetic={false}
                      onClick={() => openQuiz(item)}
                      className="w-full justify-between"
                    >
                      {item.role === 'CSO'
                        ? isEn
                          ? 'Reveal Soon'
                          : '身份即将揭晓'
                        : isEn
                        ? 'Guess Who'
                        : '猜猜 TA 是谁'}
                    </ActionButton>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 07 · AI Music Advisor Dr Robert Lee */}
      <section className="relative overflow-hidden bg-[#f4f0ff] py-16 text-[#10214b] sm:py-24">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-10 h-80 w-44 rotate-[17deg] bg-[#234bff]"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="np-latin text-xs font-extrabold tracking-[0.18em] text-[#3153cf]">
            EXPERTISE / AI MUSIC
          </p>
          <div className="mt-3 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="text-4xl font-black leading-[1.15] tracking-tight sm:text-5xl lg:text-[54px]">
              {isEn ? (
                <>
                  Playful Inspiration,
                  <br />
                  Backed by Pro Sound.
                </>
              ) : (
                <>
                  让好玩的灵感，
                  <br />
                  接上专业的声音。
                </>
              )}
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-[#3d4d73] sm:text-base">
              {isEn ? (
                <>
                  Technical advisory guidance powering
                  <br className="hidden sm:inline" />
                  richer interactive AI music experiences.
                </>
              ) : (
                <>
                  技术顾问支持，
                  <br className="hidden sm:inline" />
                  让音乐创作连接更丰富的体验。
                </>
              )}
            </p>
          </div>

          <motion.article
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6 }}
            className="mt-10 grid gap-8 rounded-[28px] bg-[#101b42] p-6 text-white shadow-[0_24px_70px_rgba(16,27,66,0.22)] md:grid-cols-[240px_1fr] md:p-10"
          >
            <div className="flex flex-col items-start">
              <img
                src="/assets/brand/advisor-robert-lee.webp"
                alt="Dr Robert Lee"
                loading="lazy"
                className="h-64 w-full rounded-2xl object-cover object-top shadow-lg md:h-80"
              />
              <a
                href="https://auaimusic.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#a8bee5] underline-offset-4 hover:text-white hover:underline"
              >
                {isEn ? 'View public organization bio ↗' : '查看机构公开介绍 ↗'}
              </a>
            </div>

            <div className="flex flex-col justify-between">
              <div>
                <h3 className="np-latin text-3xl font-bold sm:text-4xl">Dr Robert Lee</h3>
                <p className="mt-2 text-base font-bold text-[#d6ff79]">
                  {isEn ? 'AI Music Technical Advisor' : 'AI 音乐技术顾问'}
                </p>
                <p className="mt-2 text-sm text-blue-100/80">
                  {isEn
                    ? 'Co-Founder, Australia AI Music Alliance · Co-Founder, OZBEAT AI'
                    : '澳大利亚 AI 音乐联盟联合创始人 · OZBEAT AI 联合创始人'}
                </p>

                <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4">
                  <strong className="text-sm font-bold text-white">
                    {isEn
                      ? 'Professor, Ph.D. in Economics · AI & Digital Economy'
                      : '教授、经济学博士 · AI 与数字经济'}
                  </strong>
                  <p className="mt-1.5 text-sm leading-relaxed text-blue-100/80">
                    {isEn
                      ? 'Provides technical advisory support in AI music, bringing deep industry perspective to creative experiences and product ecosystems.'
                      : '以顾问形式提供 AI 音乐方向的技术支持，为创作体验与产品生态带来专业视角。'}
                  </p>
                </div>

                <div className="mt-5">
                  <ActionButton
                    variant="cyber"
                    tone="yellow"
                    size="sm"
                    showArrow={false}
                    magnetic={false}
                    onClick={() => setAdvisorOpen((v) => !v)}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {advisorOpen
                        ? isEn
                          ? 'Hide Public Profile'
                          : '收起公开履历'
                        : isEn
                        ? 'View Public Profile'
                        : '展开公开履历'}
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-300 ${
                          advisorOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </span>
                  </ActionButton>
                </div>

                <AnimatePresence initial={false}>
                  {advisorOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.32 }}
                      className="overflow-hidden"
                    >
                      <h4 className="np-latin mt-5 text-xs font-bold tracking-[0.14em] text-[#d6ff79]">
                        {isEn ? 'PUBLIC PROFILE' : '公开履历 / PUBLIC PROFILE'}
                      </h4>
                      <ul className="mt-2.5 grid gap-1.5 pl-4 text-sm text-blue-100/85 sm:grid-cols-2">
                        {advisorProfile.map((line) => (
                          <li key={line} className="list-disc">
                            {line}
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#c6adff] px-5 py-4 text-[#14264b]">
                <div>
                  <strong className="np-latin text-2xl font-black sm:text-3xl">AI × MUSIC</strong>
                  <p className="mt-0.5 text-xs font-semibold">
                    {isEn
                      ? 'Co-exploring AI music creation & content ecosystem collaborations along our product roadmap.'
                      : '共探 AI 音乐创作与内容生态合作，按具体产品计划推进。'}
                  </p>
                </div>
                <div className="flex h-10 items-end gap-1">
                  {Array.from({ length: 16 }, (_, i) => (
                    <span
                      key={i}
                      className="np-eq-bar w-1.5 rounded-full bg-[#234bff]"
                      style={{
                        height: `${35 + ((i * 23) % 65)}%`,
                        ['--eq-delay' as string]: `${-i * 0.1}s`,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </motion.article>
        </div>
      </section>

      {/* 08 · Plai Studio / Workshop */}
      <section
        id="workshop"
        className="relative overflow-hidden bg-[#eef3fa] py-20 text-[#10214b] sm:py-28"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-bold tracking-wider text-[#234bff]">
            {isEn ? 'Plai Studio' : '普莱工坊'}
          </p>
          <div className="mt-3 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="text-4xl font-black leading-[1.12] tracking-tight sm:text-6xl lg:text-[68px]">
              {isEn ? (
                <>
                  What's Your Spark
                  <br />
                  Wearing Today?
                </>
              ) : (
                <>
                  你的灵感，
                  <br />
                  今天穿什么？
                </>
              )}
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-[#3a4b74] sm:text-base">
              {isEn ? (
                <>
                  Switch up your look, tune your mood.
                  <br />
                  Turn "I like this" into "That's so me."
                </>
              ) : (
                <>
                  换个造型，换首心情。
                  <br />
                  把「我喜欢」，变成「很像我」。
                </>
              )}
            </p>
          </div>

          <div className="mt-14 grid gap-8 md:grid-cols-2 md:items-start">
            {studioCards.map((card, idx) => {
              const isFashion = card.key === 'fashion';
              const dynamicBg = isFashion ? currentFashion.bg : currentMusic.bg;

              return (
                <motion.div
                  key={card.key}
                  initial={{ opacity: 0, y: 36 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.65, delay: idx * 0.12 }}
                  className={card.key === 'music' ? 'md:-mt-8' : ''}
                >
                  <TiltCard
                    maxTilt={5}
                    className={`rounded-[26px] shadow-[0_22px_55px_rgba(16,33,75,0.14)] ${
                      isFashion ? 'md:-rotate-[1.5deg]' : 'md:rotate-[1.5deg]'
                    }`}
                  >
                    <article
                      style={{ backgroundColor: dynamicBg }}
                      className="overflow-hidden rounded-[26px] border-2 border-[#101b42]/12 text-[#14264b] transition-colors duration-500"
                    >
                      <div className="p-6 pb-5 sm:p-8 sm:pb-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-block rounded-lg bg-white/75 px-3 py-1 text-xs font-extrabold">
                            {card.label}
                          </span>
                          {isFashion ? (
                            <span
                              style={{
                                backgroundColor: currentFashion.badgeBg,
                                color: currentFashion.badgeText,
                              }}
                              className="rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition-colors duration-300"
                            >
                              {isEn
                                ? `Swatch: ${currentFashion.en}`
                                : `当前色卡：${currentFashion.zh}`}
                            </span>
                          ) : (
                            <span className="rounded-lg bg-[#101b42] px-2.5 py-1 text-[11px] font-extrabold text-[#ffe44d]">
                              {isEn
                                ? `Channel: ${currentMusic.en}`
                                : `当前频道：${currentMusic.zh}`}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-4 text-3xl font-black leading-[1.12] tracking-tight sm:text-5xl">
                          {card.line1}
                          <br />
                          {card.line2}
                        </h3>
                      </div>

                      <div className="relative overflow-hidden">
                        <img
                          src={card.image}
                          alt={card.label}
                          loading="lazy"
                          className="aspect-[16/10] w-full object-cover transition-transform duration-700 hover:scale-105"
                        />
                        <div className="absolute bottom-4 right-4">
                          <ActionButton
                            variant="sticker"
                            tone={isFashion ? 'yellow' : 'cobalt'}
                            size="sm"
                            href="#top"
                            magnetic={false}
                          >
                            {card.action.replace(' ↗', '')}
                          </ActionButton>
                        </div>
                      </div>

                      <div className="flex flex-col gap-4 px-6 py-5 sm:px-8">
                        <div className="flex flex-wrap items-center justify-between gap-4">
                          <p className="text-sm font-bold">{card.note}</p>

                          {isFashion ? (
                            <div
                              className="flex items-center gap-2.5"
                              aria-label={isEn ? 'Switch style color palette' : '点击切换灵感色卡'}
                            >
                              {FASHION_THEMES.map((theme, tIdx) => (
                                <button
                                  key={theme.hex}
                                  type="button"
                                  onClick={() => setFashionThemeIdx(tIdx)}
                                  aria-label={
                                    isEn ? `Select swatch: ${theme.en}` : `切换色卡：${theme.zh}`
                                  }
                                  aria-pressed={fashionThemeIdx === tIdx}
                                  style={{ backgroundColor: theme.hex }}
                                  className={`h-7 w-7 cursor-pointer rounded-full border-2 transition-transform ${
                                    fashionThemeIdx === tIdx
                                      ? 'scale-125 border-[#101b42] ring-2 ring-white'
                                      : 'border-white hover:scale-110'
                                  }`}
                                />
                              ))}
                            </div>
                          ) : (
                            <div className="flex h-8 items-end gap-1" aria-hidden="true">
                              {Array.from({ length: 14 }, (_, i) => (
                                <span
                                  key={i}
                                  className="np-eq-bar w-1.5 rounded-full transition-colors duration-300"
                                  style={{
                                    height: `${32 + Math.abs(Math.sin(i * 1.9 + musicMoodIdx)) * 68}%`,
                                    backgroundColor: i % 3 === 0 ? currentMusic.barB : currentMusic.barA,
                                    ['--eq-delay' as string]: `${-i * 0.12}s`,
                                    ['--eq-speed' as string]: currentMusic.speed,
                                  }}
                                />
                              ))}
                            </div>
                          )}
                        </div>

                        {!isFashion && (
                          <div
                            className="flex flex-wrap gap-2"
                            role="group"
                            aria-label={isEn ? 'Switch mood channel' : '切换心情频率'}
                          >
                            {MUSIC_MOODS.map((mood, mIdx) => (
                              <button
                                key={mood.id}
                                type="button"
                                onClick={() => setMusicMoodIdx(mIdx)}
                                aria-pressed={musicMoodIdx === mIdx}
                                className={`cursor-pointer rounded-xl border-2 px-3 py-1.5 text-xs font-extrabold transition ${
                                  musicMoodIdx === mIdx
                                    ? 'border-[#101b42] bg-[#101b42] text-[#ffe44d] shadow-[3px_3px_0_#234bff]'
                                    : 'border-[#101b42]/20 bg-white/70 text-[#101b42] hover:border-[#101b42]'
                                }`}
                              >
                                {isEn ? mood.en : mood.zh}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </article>
                  </TiltCard>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 09 · Brand Finale */}
      <section
        ref={finaleRef}
        className="relative flex min-h-[480px] flex-col items-center justify-center overflow-hidden bg-[#234bff] px-4 py-20 text-center text-white sm:min-h-[560px]"
      >
        <div
          aria-hidden="true"
          className="np-spin-slow pointer-events-none absolute -left-16 top-10 h-44 w-44 rounded-[32%] bg-[#ffe44d]/25 blur-[2px] sm:h-64 sm:w-64"
        />
        <motion.div
          aria-hidden="true"
          style={{ scale: ringScale }}
          className="np-spin-slow pointer-events-none absolute -bottom-24 -right-20 h-72 w-72 rounded-full border-[22px] border-[#0be08b]/35 will-change-transform sm:h-[420px] sm:w-[420px]"
        />

        <motion.div
          style={{ scale: finaleTitleScale }}
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.65 }}
          className="relative z-10 max-w-4xl will-change-transform"
        >
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/12 px-4 py-1 text-xs font-extrabold backdrop-blur-sm">
            <Sparkles className="h-3.5 w-3.5 text-[#ffe44d]" />
            {isEn ? 'Joy is contagious.' : '好玩，会传染。'}
          </span>

          <h2 className="mt-7 text-4xl font-black leading-[1.06] tracking-tight sm:text-7xl lg:text-[88px]">
            {isEn ? (
              <>
                Bring Your Spark.
                <br />
                Let's Play the Next Round.
              </>
            ) : (
              <>
                带上你的灵感。
                <br />
                下一场，一起玩。
              </>
            )}
          </h2>

          <div className="mt-10 flex justify-center">
            <ActionButton variant="arcade" tone="yellow" size="lg" href="#top">
              <span className="np-latin">NewPlay, Play New.</span>
            </ActionButton>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="bg-[#d5e7fe] py-16 text-[#3f5275]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <div>
              <a href="#top" aria-label={isEn ? 'NewPlay Home' : 'NewPlay 首页'}>
                <img
                  src="/assets/brand/newplay-logo.svg"
                  alt="NewPlay"
                  width={142}
                  height={42}
                  className="h-9 w-auto"
                />
              </a>
              <h3 className="np-latin mt-5 text-xl font-bold text-[#12234c]">
                NewPlay, Play New.
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed">
                {isEn ? (
                  <>
                    A digital entertainment space for Southeast Asia's next generation.
                    <br />
                    Start with a mini-game and unlock infinite play.
                  </>
                ) : (
                  <>
                    面向东盟年轻人的数字娱乐新空间。
                    <br />
                    从小游戏开始，发现更多好玩。
                  </>
                )}
              </p>

              <div className="mt-5">
                <ActionButton
                  variant="sticker"
                  tone="cobalt"
                  size="sm"
                  href="#play-gallery"
                  magnetic={false}
                >
                  {isEn ? 'Discover Your Next Play' : '发现你的下一份好玩'}
                </ActionButton>
              </div>

              <nav
                aria-label={isEn ? 'Official NewPlay Social Links' : 'NewPlay 官方链接'}
                className="mt-6 flex items-center gap-3"
              >
                {officialLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={link.label}
                    title={link.label}
                    data-plai-hint={
                      link.id === 'x'
                        ? isEn
                          ? 'Follow X!'
                          : '关注 X!'
                        : link.id === 'telegram'
                        ? isEn
                          ? 'Join TG!'
                          : '进社群!'
                        : isEn
                        ? 'Visit site!'
                        : '访问官网!'
                    }
                    style={{ ['--sticker-shadow' as string]: '#101b42' }}
                    className="np-btn-sticker inline-flex h-11 w-11 items-center justify-center bg-white text-[#101b42] hover:bg-[#234bff] hover:text-white"
                  >
                    {link.id === 'x' && (
                      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] fill-current" aria-hidden="true">
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                    )}
                    {link.id === 'telegram' && (
                      <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] fill-current" aria-hidden="true">
                        <path d="M21.944 4.107c.294-1.23-.462-1.714-1.267-1.412L2.52 9.696c-1.238.497-1.22 1.188-.224 1.495l4.647 1.45 10.793-6.809c.509-.308.976-.142.592.198l-8.742 7.89-.33 4.922c.483 0 .695-.221.966-.483l2.318-2.254 4.822 3.561c.889.49 1.528.238 1.749-.824l3.833-14.735z" />
                      </svg>
                    )}
                    {link.id === 'web' && (
                      <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] fill-none stroke-current" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="9.5" />
                        <path d="M2.5 12h19" />
                        <path d="M12 2.5a14.5 14.5 0 0 1 0 19 14.5 14.5 0 0 1 0-19Z" />
                      </svg>
                    )}
                  </a>
                ))}
              </nav>
            </div>

            {footerNavs.map((col) => (
              <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3">
                <h3 className="text-sm font-extrabold text-[#12234c]">{col.title}</h3>
                {col.links.map((link) => (
                  <AppLink
                    key={link.label}
                    href={link.href}
                    className="inline-flex items-center gap-1.5 text-sm font-medium transition hover:text-[#234bff]"
                  >
                    {'hasIcon' in link && link.hasIcon && (
                      <img
                        src="/assets/brand/newcoin-icon.svg"
                        alt=""
                        className="h-4 w-4"
                      />
                    )}
                    <span>{link.label}</span>
                  </AppLink>
                ))}
              </nav>
            ))}
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-4 border-t border-[#12234c]/15 pt-6 text-xs text-[#546583]">
            <span className="np-latin mr-auto">© 2026 NewPlay. Play New.</span>
            <button
              type="button"
              onClick={() => setLegalDialog('terms')}
              className="cursor-pointer font-semibold hover:text-[#234bff] hover:underline"
            >
              {isEn ? 'Terms & Notice' : '使用与权益提示'}
            </button>
            <button
              type="button"
              onClick={() => setLegalDialog('privacy')}
              className="cursor-pointer font-semibold hover:text-[#234bff] hover:underline"
            >
              {isEn ? 'Data & Privacy' : '数据与隐私说明'}
            </button>
          </div>
        </div>
      </footer>

      {/* Core Team Quiz Modal */}
      <AnimatePresence>
        {activeRole && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveRoleKey(null)}
            data-lenis-prevent
            className="fixed inset-0 z-[80] flex items-center justify-center bg-[#06102d]/75 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              onClick={(e) => e.stopPropagation()}
              data-lenis-prevent
              className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-3xl border-2 border-[#10214b]/15 bg-[#f2f5ff] p-6 text-[#10214b] shadow-2xl sm:p-8"
            >
              <button
                type="button"
                onClick={() => setActiveRoleKey(null)}
                aria-label={isEn ? 'Close' : '关闭'}
                className="absolute right-5 top-5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-[#10214b]/20 bg-white text-[#10214b] transition hover:bg-[#234bff] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>

              {activeRole.role === 'CSO' ? (
                <div>
                  <p className="np-latin text-xs font-extrabold tracking-wider text-[#234bff]">
                    CORE TEAM / NewPlay CSO
                  </p>
                  <h3 className="mt-3 text-3xl font-black leading-tight">
                    {isEn ? (
                      <>
                        A New Identity,
                        <br />
                        Coming Soon.
                      </>
                    ) : (
                      <>
                        新的身份，
                        <br />
                        即将揭晓。
                      </>
                    )}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#3a4b74]">
                    {isEn ? (
                      <>
                        Let's keep a little mystery on this one.
                        <br />
                        Come back to guess once the role drops.
                      </>
                    ) : (
                      <>
                        这一题，先留一点悬念。
                        <br />
                        角色更新后，再来猜猜 TA 是谁。
                      </>
                    )}
                  </p>
                  <strong className="mt-5 block text-sm font-extrabold">
                    {isEn ? 'Identity quiz not open yet' : '身份竞猜暂未开放'}
                  </strong>
                  <div className="mt-5">
                    <ActionButton
                      variant="arcade"
                      tone="cobalt"
                      size="sm"
                      href="#play-gallery"
                      onClick={() => setActiveRoleKey(null)}
                    >
                      {isEn ? 'Explore Other Fun First' : '先去看看其他好玩'}
                    </ActionButton>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-xs font-extrabold text-[#234bff]">
                    {isEn ? 'Core Team · Identity Challenge' : 'Core Team · 身份挑战'}
                  </p>
                  <h3 className="mt-2 text-2xl font-black sm:text-3xl">
                    {isEn
                      ? `Who is NewPlay's ${activeRole.role}?`
                      : `猜猜 NewPlay ${activeRole.role} 是谁？`}
                  </h3>
                  <p className="mt-1 text-sm text-[#43557e]">
                    {isEn ? 'Pick the closest match.' : '选一个你觉得最像的答案。'}
                  </p>

                  <div className="my-5 grid grid-cols-2 gap-2.5">
                    {activeRole.answers.map((name, i) => (
                      <button
                        key={name}
                        type="button"
                        disabled={quizStage !== 'question'}
                        onClick={() => {
                          setChosen(i);
                          setQuizStage('answer');
                        }}
                        className={`cursor-pointer rounded-xl border-2 p-3 text-left text-sm font-bold transition ${
                          chosen === i
                            ? 'border-[#234bff] bg-[#dbe6ff] shadow-[3px_3px_0_#234bff]'
                            : 'border-[#c4d0f0] bg-white hover:border-[#234bff]'
                        } disabled:cursor-default disabled:opacity-75`}
                      >
                        <b className="np-latin mr-1.5 text-[#234bff]">
                          {String.fromCharCode(65 + i)}
                        </b>
                        {name}
                      </button>
                    ))}
                  </div>

                  <div className="rounded-2xl bg-[#dfe9ff] p-4" aria-live="polite">
                    <strong className="block text-base font-black text-[#10214b]">
                      {quizStage === 'register'
                        ? isEn
                          ? 'Register first to unlock the quiz.'
                          : '先注册，再来解锁答案。'
                        : quizStage === 'question'
                        ? isEn
                          ? 'Spot this Plai to discover a surprise.'
                          : '认出这位普莱，发现惊喜。'
                        : chosen === 3
                        ? isEn
                          ? 'Spot on—it\'s Plai!'
                          : '答对了，是普莱！'
                        : isEn
                        ? 'So close—try another guess?'
                        : '差一点，再猜猜？'}
                    </strong>
                    <p className="mt-1 text-xs leading-relaxed text-[#394b76]">
                      {quizStage === 'register'
                        ? isEn
                          ? 'Preview the post-registration quiz state below.'
                          : '先看看注册后的竞猜效果。'
                        : quizStage === 'question'
                        ? isEn
                          ? 'Registered participants who answer right unlock reward eligibility.'
                          : '注册后参与，选对答案可解锁奖励资格。'
                        : chosen === 3
                        ? isEn
                          ? 'Reward eligibility preview unlocked. Final NC distribution is server-verified.'
                          : '已解锁奖励资格预览。正式 NC 发放由服务端确认。'
                        : isEn
                        ? `${activeRole.answers[chosen]} isn't the answer. Follow the clues and try again.`
                        : `${activeRole.answers[chosen]} 不是这题的答案。线索还在，再选一次试试。`}
                    </p>
                  </div>

                  {quizStage !== 'question' && (
                    <div className="mt-4">
                      <ActionButton
                        variant="arcade"
                        tone="cobalt"
                        size="sm"
                        showArrow={false}
                        onClick={() => {
                          setChosen(-1);
                          setQuizStage('question');
                        }}
                      >
                        {quizStage === 'register'
                          ? isEn
                            ? 'Preview Registered Mode'
                            : '预览已注册状态'
                          : isEn
                          ? 'Guess Again ↻'
                          : '再猜一次 ↻'}
                      </ActionButton>
                    </div>
                  )}

                  <p className="mt-4 text-[11px] text-[#55668c]">
                    {isEn
                      ? 'Interactive preview only—no real account is created. Public names are playful quiz options, not real titles.'
                      : '交互预览，不创建真实账号。趣味角色竞猜，人物选项不代表真实任职。'}
                  </p>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Legal Notice Modal */}
      <AnimatePresence>
        {legalDialog && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLegalDialog(null)}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-[#06102d]/75 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-3xl bg-white p-6 text-[#10214b] shadow-2xl sm:p-7"
            >
              <button
                type="button"
                onClick={() => setLegalDialog(null)}
                aria-label={isEn ? 'Close' : '关闭'}
                className="absolute right-4 top-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-[#eef2ff]"
              >
                <X className="h-4 w-4" />
              </button>
              <h3 className="text-xl font-black">
                {legalDialog === 'terms'
                  ? isEn
                    ? 'Terms & Notice'
                    : '使用与权益提示'
                  : isEn
                  ? 'Data & Privacy'
                  : '数据与隐私说明'}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-[#42537b]">
                {legalDialog === 'terms'
                  ? isEn
                    ? 'This site is a NewPlay brand experience showcase. Interactive quizzes, zodiac fortune cards, and teasers are front-end previews and do not involve live payments or on-chain transactions.'
                    : '本站点为 NewPlay 品牌体验展示页。页面中的竞猜互动、幸运签与活动预告均为前端交互演示，不涉及真实支付或链上代币交易。'
                  : isEn
                  ? 'All animations, language preferences, and saved fortune cards run locally in your browser without collecting or uploading personal data.'
                  : '当前页面仅在浏览器本地运行动画、语言偏好与收藏状态，不采集、上传或存储个人敏感信息与真实账户数据。'}
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
