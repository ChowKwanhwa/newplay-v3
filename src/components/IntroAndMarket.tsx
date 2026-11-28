import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react';
import { getSiteContent, type MetricItem } from '../data/content';
import { useLanguage } from '../i18n/LanguageContext';
import { ActionButton } from './ActionButton';
import { TiltCard } from './TiltCard';

function CountUpMetric({
  item,
  index,
  scrollOffset,
}: {
  item: MetricItem;
  index: number;
  scrollOffset: ReturnType<typeof useTransform<number, number>>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });
  const [display, setDisplay] = useState(item.value);

  useEffect(() => {
    setDisplay(item.value);
    if (!inView) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplay(item.value);
      return;
    }
    const duration = 1100;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = item.number * eased;
      const formatted =
        item.decimals && item.decimals > 0
          ? current.toFixed(item.decimals)
          : String(Math.max(1, Math.round(current)));
      setDisplay(`${item.prefix ?? ''}${formatted}${item.suffix}`);
      if (t < 1) raf = requestAnimationFrame(tick);
      else setDisplay(item.value);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, item]);

  return (
    <motion.div style={{ y: scrollOffset }} className="will-change-transform">
      <TiltCard maxTilt={6} className="rounded-[24px]">
        <motion.article
          ref={ref}
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.65, delay: index * 0.1, ease: [0.22, 1, 0.36, 1] }}
          style={{ backgroundColor: item.cardBg, color: item.textColor }}
          className="relative flex min-h-[225px] flex-col justify-between overflow-hidden rounded-[24px] border-2 border-[#101b42]/12 p-6 shadow-[0_18px_45px_rgba(16,27,66,0.16)]"
        >
          <div className="flex items-center justify-between">
            <span className="np-latin text-xs font-extrabold tracking-[0.14em] opacity-75">
              {item.index}
            </span>
            <span
              className="h-3 w-3 rounded-full"
              style={{
                backgroundColor: index === 0 ? '#ffe44d' : index === 1 ? '#234bff' : '#0be08b',
              }}
            />
          </div>
          <div>
            <h3 className="np-latin text-4xl font-bold leading-none tracking-tight sm:text-5xl lg:text-[58px]">
              {display}
            </h3>
            <p className="mt-3 text-lg font-extrabold">{item.title}</p>
            <p className="mt-1.5 text-xs font-medium" style={{ color: item.subColor }}>
              {item.period}
            </p>
          </div>
        </motion.article>
      </TiltCard>
    </motion.div>
  );
}

type EcoFilter = 'all' | 'core' | 'direction';

export function IntroAndMarket() {
  const { lang, isEn } = useLanguage();
  const { marketMetrics, ecosystemCorePartners, ecosystemDirectionPartners } = getSiteContent(lang);

  const introRef = useRef<HTMLElement>(null);
  const marketRef = useRef<HTMLElement>(null);
  const [ecoFilter, setEcoFilter] = useState<EcoFilter>('all');

  const { scrollYProgress: introScroll } = useScroll({
    target: introRef,
    offset: ['start end', 'end start'],
  });
  const introMx = useMotionValue(0);
  const introMy = useMotionValue(0);
  const smoothIntroMx = useSpring(introMx, { stiffness: 140, damping: 18 });
  const smoothIntroMy = useSpring(introMy, { stiffness: 140, damping: 18 });

  const plaiMouseX = useTransform(smoothIntroMx, [-0.5, 0.5], [-44, 44]);
  const plaiMouseY = useTransform(smoothIntroMy, [-0.5, 0.5], [-28, 28]);
  const plaiMouseRot = useTransform(smoothIntroMx, [-0.5, 0.5], [-8, 8]);
  const playPosterMouseX = useTransform(smoothIntroMx, [-0.5, 0.5], [26, -26]);
  const makePosterMouseX = useTransform(smoothIntroMx, [-0.5, 0.5], [-34, 34]);
  const meetPosterMouseX = useTransform(smoothIntroMx, [-0.5, 0.5], [30, -30]);

  function handleIntroPointerMove(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    introMx.set((e.clientX - rect.left) / rect.width - 0.5);
    introMy.set((e.clientY - rect.top) / rect.height - 0.5);
  }

  function handleIntroPointerLeave() {
    introMx.set(0);
    introMy.set(0);
  }

  const plaiY = useTransform(introScroll, [0, 1], [54, -56]);
  const slashX = useTransform(introScroll, [0, 1], [-44, 52]);
  const playCardY = useTransform(introScroll, [0, 1], [28, -32]);
  const playCardRot = useTransform(introScroll, [0, 1], [-9, -3]);
  const makeCardY = useTransform(introScroll, [0, 1], [60, -24]);
  const makeCardRot = useTransform(introScroll, [0, 1], [8, 2]);
  const meetCardY = useTransform(introScroll, [0, 1], [82, -16]);
  const meetCardRot = useTransform(introScroll, [0, 1], [-9, -3]);

  const { scrollYProgress: marketScroll } = useScroll({
    target: marketRef,
    offset: ['start end', 'end start'],
  });
  const tickerX = useTransform(marketScroll, [0, 1], [40, -340]);
  const metricY0 = useTransform(marketScroll, [0, 1], [34, -18]);
  const metricY1 = useTransform(marketScroll, [0, 1], [12, -38]);
  const metricY2 = useTransform(marketScroll, [0, 1], [52, -12]);
  const metricYs = [metricY0, metricY1, metricY2];

  const coreHeading = isEn ? 'Ecosystem Network' : '生态连接';
  const dirHeading = isEn ? 'Collaboration Directions' : '生态合作方向与专业服务';

  const ecoGroups =
    ecoFilter === 'all'
      ? [
          { heading: coreHeading, items: ecosystemCorePartners },
          { heading: dirHeading, items: ecosystemDirectionPartners },
        ]
      : ecoFilter === 'core'
      ? [{ heading: coreHeading, items: ecosystemCorePartners }]
      : [{ heading: dirHeading, items: ecosystemDirectionPartners }];

  return (
    <div id="intro" className="overflow-x-clip">
      {/* 01 · Intro */}
      <section
        ref={introRef}
        onPointerMove={handleIntroPointerMove}
        onPointerLeave={handleIntroPointerLeave}
        className="relative overflow-hidden bg-[#101b42] py-16 text-white sm:py-24"
      >
        <motion.div
          aria-hidden="true"
          style={{ x: slashX }}
          className="pointer-events-none absolute -bottom-24 -right-12 -top-24 left-[36%] rotate-[17deg] bg-gradient-to-r from-[#234bff] via-[#5d42f5] to-[#172b70] opacity-90 will-change-transform"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 right-[8%] -top-16 left-[82%] rotate-[20deg] bg-[#c6b8ff]/85"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 right-[42%] bg-gradient-to-r from-[#101b42] via-[#101b42]/90 to-transparent"
        />

        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            <span className="inline-block rounded-lg border border-[#b9c9ff]/35 bg-white/8 px-3.5 py-1 text-xs font-extrabold tracking-wide text-[#b9c9ff]">
              {isEn ? 'Meet NewPlay' : '认识 NewPlay'}
            </span>
            <h2 className="mt-5 text-4xl font-black leading-[1.14] tracking-tight sm:text-6xl lg:text-[68px]">
              {isEn ? (
                <>
                  The Next Gen of Play,
                  <br />
                  Beyond One Round.
                </>
              ) : (
                <>
                  好玩的下一代，
                  <br />
                  不止下一局。
                </>
              )}
            </h2>
            <p className="mt-6 text-base leading-loose text-blue-100/85 sm:text-lg">
              {isEn ? 'NewPlay is a next-gen' : 'NewPlay 是一个新一代'}
              <br />
              <strong className="np-latin text-xl font-black text-[#ffe367] sm:text-2xl">
                AI Agent + GameFi + SocialFi
              </strong>
              <br />
              {isEn
                ? 'entertainment ecosystem where play and imagination spark together.'
                : '泛娱乐生态，让好玩与灵感一起发生。'}
            </p>

            <nav aria-label={isEn ? 'Meet NewPlay' : '认识 NewPlay'} className="mt-8 flex flex-col items-start gap-3.5">
              <ActionButton variant="sticker" tone="mint" size="sm" href="#play-gallery">
                {isEn ? 'Start a round, spark instant joy.' : '开一局，快乐就有了。'}
              </ActionButton>
              <ActionButton variant="sticker" tone="yellow" size="sm" href="#agent">
                {isEn ? 'Let Plai catch every wild idea.' : '让普莱接住你的灵感。'}
              </ActionButton>
              <ActionButton variant="sticker" tone="lavender" size="sm" href="#ecosystem">
                {isEn ? 'Keep the fun going with your crew.' : '和同好，把好玩接下去。'}
              </ActionButton>
            </nav>
          </motion.div>

          {/* Scroll + Mouse 2.5D Exploded Poster Collage */}
          <div className="relative mx-auto h-[440px] w-full max-w-[580px] sm:h-[540px]">
            <motion.a
              href="#play-gallery"
              data-plai-hint={isEn ? 'Play now!' : '来一局!'}
              style={{ x: playPosterMouseX, y: playCardY, rotate: playCardRot }}
              whileHover={{ scale: 1.03 }}
              className="absolute left-[14%] top-[3%] z-10 flex h-[74%] w-[74%] flex-col justify-between rounded-[22px] border-2 border-white/25 bg-[#3f5cff] p-6 text-[#e9f1ff] shadow-[0_24px_60px_rgba(4,10,36,0.48)] transition-shadow hover:shadow-[0_30px_80px_rgba(35,75,255,0.55)] sm:p-8"
            >
              <div>
                <b className="np-latin block text-[76px] font-black leading-[0.95] tracking-[-0.06em] sm:text-[118px]">
                  PLAY
                </b>
                <span className="np-latin mt-3 block text-sm font-bold tracking-wider opacity-85">
                  GameFi
                </span>
              </div>
              <span className="inline-flex w-fit items-center gap-1 rounded-lg border border-white/30 bg-[#0a1333]/35 px-3 py-1.5 text-xs font-extrabold backdrop-blur-sm">
                {isEn ? 'Enter Play Universe ↗' : '进入好玩宇宙 ↗'}
              </span>
            </motion.a>

            <motion.div
              style={{ y: plaiY }}
              className="pointer-events-none absolute left-[40%] top-[16%] z-[25] h-[78%] w-[52%]"
            >
              <motion.img
                data-intro-plai
                style={{ x: plaiMouseX, y: plaiMouseY, rotate: plaiMouseRot }}
                src="/assets/brand/plai-intro-transparent.png"
                alt={isEn ? 'NewPlay Plai' : 'NewPlay 普莱'}
                loading="lazy"
                className="h-full w-full object-contain drop-shadow-[0_26px_42px_rgba(6,13,44,0.6)] will-change-transform"
              />
            </motion.div>

            <motion.a
              href="#workshop"
              data-plai-hint={isEn ? 'Style it!' : '玩出自己!'}
              style={{ x: makePosterMouseX, y: makeCardY, rotate: makeCardRot }}
              whileHover={{ scale: 1.05 }}
              className="absolute bottom-[5%] left-0 z-30 w-[56%] rounded-2xl border-2 border-[#101b42] bg-[#ffe367] p-4 text-[#14234a] shadow-[6px_6px_0_#0a1333,0_18px_40px_rgba(6,12,38,0.42)] sm:p-5"
            >
              <b className="np-latin block text-xl font-black leading-tight tracking-tight sm:text-3xl">
                MAKE IT YOURS
              </b>
              <span className="mt-1.5 block text-[11px] font-bold sm:text-xs">
                {isEn ? 'AI Agent · Music & Style, Made Yours' : 'AI Agent · 音乐与造型，玩出自己'}
              </span>
            </motion.a>

            <motion.a
              href="#ecosystem"
              data-plai-hint={isEn ? 'Find friends!' : '找同好!'}
              style={{ x: meetPosterMouseX, y: meetCardY, rotate: meetCardRot }}
              whileHover={{ scale: 1.05 }}
              className="absolute bottom-0 right-0 z-30 w-[44%] rounded-2xl border-2 border-[#101b42] bg-[#c6b8ff] p-4 text-[#14234a] shadow-[6px_6px_0_#0a1333,0_18px_40px_rgba(6,12,38,0.42)] sm:p-5"
            >
              <b className="np-latin block text-base font-black leading-tight tracking-tight sm:text-xl">
                MEET YOUR PEOPLE
              </b>
              <span className="mt-1.5 block text-[11px] font-bold">
                {isEn ? 'SocialFi · Where Vibes Meet' : 'SocialFi · 让同好相遇'}
              </span>
            </motion.a>
          </div>
        </div>
      </section>

      {/* 02 · Southeast Asia Market */}
      <section
        id="market"
        ref={marketRef}
        className="relative overflow-hidden bg-[#f5ff9c] py-16 text-[#101b42] sm:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-12 h-72 w-28 rotate-[15deg] bg-[#234bff] sm:w-36"
        />

        <div aria-hidden="true" className="mb-10 overflow-hidden border-y-2 border-[#101b42]/15 py-2.5">
          <motion.div
            style={{ x: tickerX }}
            className="np-latin flex w-max items-center gap-8 whitespace-nowrap text-sm font-black uppercase tracking-[0.2em] text-[#101b42]/70 will-change-transform"
          >
            {Array.from({ length: 4 }, (_, i) => (
              <span key={i} className="inline-flex items-center gap-8">
                <span>SOUTHEAST ASIA</span>
                <span className="text-[#234bff]">✦</span>
                <span>{isEn ? '1.93B INSTALLS' : '19.3亿 INSTALLS'}</span>
                <span className="text-[#234bff]">✦</span>
                <span>{isEn ? '$625M IAP REVENUE' : '$6.25亿 IAP REVENUE'}</span>
                <span className="text-[#234bff]">✦</span>
                <span>#2 GLOBAL DOWNLOADS</span>
                <span className="text-[#234bff]">✦</span>
              </span>
            ))}
          </motion.div>
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="np-latin text-xs font-extrabold tracking-[0.18em] text-[#234bff]">
            NEXT PLAY / SOUTHEAST ASIA
          </p>
          <div className="mt-3 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="text-4xl font-black leading-[1.15] tracking-tight sm:text-5xl lg:text-[54px]">
              {isEn ? (
                <>
                  The Next Gen's Next Round
                  <br />
                  Starts Right Here.
                </>
              ) : (
                <>
                  年轻人的下一局，
                  <br />
                  就在这里。
                </>
              )}
            </h2>
            <p className="max-w-md text-sm font-medium leading-relaxed text-[#253661] sm:text-base">
              {isEn ? (
                <>
                  Enter through effortless mini-games, leave stories through creation,
                  <br className="hidden sm:inline" />
                  and keep the joy rolling with fellow players.
                </>
              ) : (
                <>
                  从轻量游戏进入，用创作留下故事，
                  <br className="hidden sm:inline" />
                  让同好把快乐接下去。
                </>
              )}
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {marketMetrics.map((item, i) => (
              <CountUpMetric
                key={item.index + lang}
                item={item}
                index={i}
                scrollOffset={metricYs[i]}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 03 · Ecosystem */}
      <section
        id="ecosystem"
        className="relative overflow-hidden bg-[#0e183c] py-16 text-white sm:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 top-24 h-96 w-96 rounded-full bg-[#234bff]/18 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 bottom-12 h-80 w-80 rounded-full bg-[#0be08b]/12 blur-[110px]"
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="np-latin text-xs font-extrabold tracking-[0.18em] text-[#a7bfff]">
            CONNECTED FOR THE NEXT PLAY
          </p>
          <div className="mt-3 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <h2 className="text-4xl font-black leading-[1.15] tracking-tight sm:text-5xl lg:text-[54px]">
                {isEn ? (
                  <>
                    A Bigger Playground,
                    <br />
                    Built Together.
                  </>
                ) : (
                  <>
                    好玩的世界，
                    <br />
                    一起撑大点。
                  </>
                )}
              </h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-blue-100/80 sm:text-base">
                {isEn
                  ? 'Animoca Brands strategically invests in AWARP, connecting the LADT and NewPay ecosystem network.'
                  : 'Animoca Brands 战略投资 AWARP，连接 LADT 与 NewPay 的生态网络。'}
              </p>
            </div>

            <div
              role="tablist"
              aria-label={isEn ? 'Filter ecosystem partners' : '生态伙伴分组筛选'}
              className="inline-flex w-fit items-center gap-1 rounded-2xl border border-white/15 bg-[#08102b]/85 p-1.5 backdrop-blur-md"
            >
              {(
                [
                  ['all', isEn ? 'All (8)' : '全部生态 (8)'],
                  ['core', isEn ? 'Network (4)' : '生态连接 (4)'],
                  ['direction', isEn ? 'Roadmap (4)' : '合作方向 (4)'],
                ] as const
              ).map(([key, label]) => {
                const active = ecoFilter === key;
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setEcoFilter(key)}
                    className={`relative cursor-pointer rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors sm:px-4 ${
                      active ? 'text-[#05289c]' : 'text-blue-100/75 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="eco-filter-pill"
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-xl bg-[#ffe44d] shadow-[0_4px_16px_rgba(255,228,77,0.35)]"
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={ecoFilter + lang}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28 }}
            >
              {ecoGroups.map((group) => (
                <div key={group.heading} className="mt-10">
                  <h3 className="mb-4 text-sm font-bold text-[#a7bfff]">{group.heading}</h3>
                  <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
                    {group.items.map((partner, idx) => (
                      <motion.div
                        key={partner.title}
                        initial={{ opacity: 0, y: 18 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.15 }}
                        transition={{ duration: 0.4, delay: idx * 0.04 }}
                      >
                        <TiltCard
                          maxTilt={6}
                          className="flex h-full min-h-[154px] flex-col justify-between rounded-2xl border-2 border-white/15 bg-white p-4 text-[#14264b] shadow-[0_12px_34px_rgba(3,9,30,0.32)] sm:p-5"
                        >
                          <div className="relative mx-auto mb-3 flex h-14 w-full max-w-[190px] items-center justify-center overflow-hidden">
                            {partner.asset ? (
                              partner.extra ? (
                                <div className="flex w-full items-center justify-center gap-3">
                                  <img
                                    src={partner.asset}
                                    alt=""
                                    loading="lazy"
                                    className="h-11 w-[46%] object-contain"
                                  />
                                  <img
                                    src={partner.extra}
                                    alt=""
                                    loading="lazy"
                                    className="h-11 w-[46%] object-contain"
                                  />
                                </div>
                              ) : partner.isAwarp ? (
                                <img
                                  src={partner.asset}
                                  alt=""
                                  loading="lazy"
                                  className="absolute -left-[14.3%] -top-[179%] h-[472%] w-[274%] max-w-none object-fill"
                                />
                              ) : (
                                <img
                                  src={partner.asset}
                                  alt=""
                                  loading="lazy"
                                  className="h-full w-full object-contain"
                                />
                              )
                            ) : (
                              <span className="text-4xl font-black text-[#234bff]">
                                {partner.symbol}
                              </span>
                            )}
                          </div>
                          <div>
                            <b className="block text-sm font-extrabold text-[#101b42]">
                              {partner.title}
                            </b>
                            <p className="mt-0.5 text-[11px] font-medium text-[#52627e]">
                              {partner.desc}
                            </p>
                          </div>
                        </TiltCard>
                      </motion.div>
                    ))}
                  </div>
                </div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}
