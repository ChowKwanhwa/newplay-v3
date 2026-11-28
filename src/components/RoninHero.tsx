import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useMotionTemplate, useMotionValue, useScroll, useSpring, useTransform } from 'motion/react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { getSiteContent, type HeroDeckCard } from '../data/content';
import { getFortuneData } from '../data/fortuneData';
import { useLanguage } from '../i18n/LanguageContext';
import { ActionButton } from './ActionButton';

interface RoninHeroProps {
  onOpenPremiere: () => void;
  onOpenFortune: (signId?: number) => void;
  onSelectDeckCard: (card: HeroDeckCard) => void;
}

function getCircularOffset(index: number, active: number, length: number): number {
  let diff = index - active;
  if (diff > length / 2) diff -= length;
  if (diff < -length / 2) diff += length;
  return diff;
}

const FEATURED_SIGN_IDS = [0, 4, 7, 11] as const;

export function RoninHero({ onOpenPremiere, onOpenFortune, onSelectDeckCard }: RoninHeroProps) {
  const { lang, isEn } = useLanguage();
  const { heroDeckCards } = getSiteContent(lang);
  const { signs } = getFortuneData(lang);

  const [active, setActive] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [viewportWidth, setViewportWidth] = useState(1440);
  const [videoReady, setVideoReady] = useState(false);
  const [imgFallbacks, setImgFallbacks] = useState<Record<string, boolean>>({});
  const videoRef = useRef<HTMLVideoElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const dragStartX = useRef<number | null>(null);
  const wheelLockRef = useRef<number>(0);

  const count = heroDeckCards.length;

  // Scroll-choreographed depth parallax across Hero
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });
  const bgScale = useTransform(scrollYProgress, [0, 1], [1, 1.1]);
  const bgY = useTransform(scrollYProgress, [0, 1], [0, 72]);
  const copyY = useTransform(scrollYProgress, [0, 0.7], [0, -52]);
  const copyOpacity = useTransform(scrollYProgress, [0, 0.55], [1, 0.22]);
  const deckY = useTransform(scrollYProgress, [0, 0.65], [14, -24]);

  // High-responsiveness mouse-tracking 2.5D Samurai Plai backdrop & elemental spotlight
  const mouseNx = useMotionValue(0);
  const mouseNy = useMotionValue(0);
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(36);
  const smoothNx = useSpring(mouseNx, { stiffness: 120, damping: 20 });
  const smoothNy = useSpring(mouseNy, { stiffness: 120, damping: 20 });
  const smoothSpotX = useSpring(spotX, { stiffness: 130, damping: 22 });
  const smoothSpotY = useSpring(spotY, { stiffness: 130, damping: 22 });
  const heroBgMouseX = useTransform(smoothNx, [-0.5, 0.5], [-30, 30]);
  const heroBgMouseY = useTransform(smoothNy, [-0.5, 0.5], [-18, 18]);
  const heroBgRotate = useTransform(smoothNx, [-0.5, 0.5], [-2.4, 2.4]);
  const liveAura = useMotionTemplate`radial-gradient(640px circle at ${smoothSpotX}% ${smoothSpotY}%, rgba(11, 224, 139, 0.22), rgba(56, 182, 255, 0.16) 36%, rgba(255, 200, 71, 0.08) 56%, transparent 76%)`;

  function handleHeroPointerMove(e: React.PointerEvent<HTMLElement>) {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    mouseNx.set(px - 0.5);
    mouseNy.set(py - 0.5);
    spotX.set(px * 100);
    spotY.set(py * 100);
  }

  function handleHeroPointerLeave() {
    mouseNx.set(0);
    mouseNy.set(0);
    spotX.set(50);
    spotY.set(36);
  }

  useEffect(() => {
    const update = () => setViewportWidth(window.innerWidth);
    update();
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, []);

  // Pause background video when offscreen or reduced-motion is enabled
  useEffect(() => {
    const video = videoRef.current;
    const section = sectionRef.current;
    if (!video || !section) return;

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncPlayback = (visible: boolean) => {
      if (mq.matches || !visible || document.hidden) {
        video.pause();
      } else {
        video.play().catch(() => {});
      }
    };

    let visible = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        syncPlayback(visible);
      },
      { threshold: 0.05 }
    );
    observer.observe(section);

    const onVis = () => syncPlayback(visible);
    const onMq = () => syncPlayback(visible);
    document.addEventListener('visibilitychange', onVis);
    mq.addEventListener('change', onMq);

    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      mq.removeEventListener('change', onMq);
    };
  }, []);

  const step = useCallback(
    (delta: number) => {
      setActive((prev) => (prev + delta + count) % count);
    },
    [count]
  );

  // Ronin-style smooth auto-rotation
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (isPaused || mq.matches) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) step(1);
    }, 3900);
    return () => window.clearInterval(timer);
  }, [isPaused, step]);

  const isMobile = viewportWidth < 640;
  const isTablet = viewportWidth >= 640 && viewportWidth < 1024;
  const cardW = isMobile ? 236 : isTablet ? 304 : 360;
  const cardH = isMobile ? 368 : isTablet ? 474 : 560;
  const stepX = isMobile ? 164 : isTablet ? 228 : 272;

  const activeCard = heroDeckCards[active] ?? heroDeckCards[0];

  function handlePointerDown(e: React.PointerEvent) {
    dragStartX.current = e.clientX;
    setIsPaused(true);
  }

  function handlePointerUp(e: React.PointerEvent) {
    if (dragStartX.current !== null) {
      const dx = e.clientX - dragStartX.current;
      if (Math.abs(dx) > 42) {
        step(dx < 0 ? 1 : -1);
      }
    }
    dragStartX.current = null;
    setIsPaused(false);
  }

  function handleWheel(e: React.WheelEvent) {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 22) {
      const now = Date.now();
      if (now - wheelLockRef.current > 420) {
        wheelLockRef.current = now;
        step(e.deltaX > 0 ? 1 : -1);
      }
    }
  }

  return (
    <section
      ref={sectionRef}
      onPointerMove={handleHeroPointerMove}
      onPointerLeave={handleHeroPointerLeave}
      aria-labelledby="home-title"
      className="relative -mt-16 w-full overflow-x-clip bg-gradient-to-b from-[#050b1f] via-[#060d26] to-[#0a1333] pb-16 pt-16 sm:pb-24"
    >
      {/* Layer 1: Scroll + Mouse 2.5D Parallax Cyber-Samurai Plai Video Stage (Full Face Exposed Above Minimalist Title!) */}
      <motion.div
        style={{ scale: bgScale, y: bgY }}
        className="pointer-events-none absolute inset-x-0 top-0 flex justify-center overflow-hidden will-change-transform"
      >
        <motion.div
          style={{
            x: isMobile ? 0 : heroBgMouseX,
            y: isMobile ? 0 : heroBgMouseY,
            rotate: isMobile ? 0 : heroBgRotate,
          }}
          className="ronin-video-mask relative mt-[52px] h-[340px] w-full will-change-transform sm:mt-[38px] sm:h-[460px] sm:w-[96%] md:mt-[24px] md:h-[580px] md:w-[92%] lg:mt-[14px] lg:h-[670px] lg:w-[86%] lg:max-w-[1360px]"
        >
          <img
            src="/assets/generated/hero-samurai-plai-poster.webp"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = '/assets/generated/hero-plai-poster.webp';
            }}
            alt=""
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full object-cover object-[center_32%] transition-opacity duration-700 ${
              videoReady ? 'opacity-0' : 'opacity-95'
            }`}
          />
          <video
            ref={videoRef}
            className={`h-full w-full object-cover object-[center_32%] transition-opacity duration-700 ${
              videoReady ? 'opacity-95' : 'opacity-0'
            }`}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            poster="/assets/generated/hero-samurai-plai-poster.webp"
            onCanPlay={() => setVideoReady(true)}
            aria-hidden="true"
          >
            <source src="/assets/generated/hero-samurai-plai-loop.mp4" type="video/mp4" />
          </video>

          <div className="absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-[#050b1f]/75 to-transparent sm:h-16" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#060d26] via-[#060d26]/90 to-transparent sm:h-40 md:h-48" />
        </motion.div>
      </motion.div>

      {/* Cohesive Elemental Ambient Glow (Left Lightning/Mint + Right Fire/Water) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] sm:h-[760px]"
        style={{
          background:
            'radial-gradient(480px circle at 18% 30%, rgba(11, 224, 139, 0.14), rgba(35, 75, 255, 0.14) 45%, transparent 72%), radial-gradient(480px circle at 82% 32%, rgba(255, 178, 56, 0.12), rgba(56, 182, 255, 0.13) 48%, transparent 74%)',
        }}
      />

      {/* Edge blend + Lower-Third Readability Veil (Keeps Samurai Plai's Face 100% Bright & Unobstructed!) */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,#050b1f_0%,transparent_10%,transparent_90%,#050b1f_100%)] md:bg-[linear-gradient(90deg,#050b1f_0%,#050b1f_4%,transparent_16%,transparent_84%,#050b1f_96%,#050b1f_100%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(5,11,31,0.06)_0%,rgba(5,11,31,0.04)_28%,rgba(6,13,38,0.58)_46%,rgba(8,16,44,0.88)_64%,#0a1333_94%)]" />

      <motion.div
        aria-hidden="true"
        style={{ background: liveAura }}
        className="pointer-events-none absolute inset-0 opacity-70"
      />
      <motion.div
        aria-hidden="true"
        animate={{
          background: `radial-gradient(640px circle at 50% 66%, ${activeCard.glow}, rgba(35, 75, 255, 0.14) 44%, transparent 74%)`,
        }}
        transition={{ duration: 0.7 }}
        className="pointer-events-none absolute inset-0 opacity-40"
      />

      {/* Layer 2: Minimalist Western-AAA Hero Copy Lockup Positioned Below Samurai Plai's Face */}
      <motion.div
        style={{ y: copyY, opacity: copyOpacity }}
        className="relative z-10 mx-auto max-w-5xl px-4 pb-8 pt-[152px] text-center will-change-transform sm:px-6 sm:pb-10 sm:pt-[225px] md:pb-12 md:pt-[275px] lg:pt-[310px]"
      >
        {/* Ultra-Clean Minimalist Primary Brand Display: NewPlay / Play New. */}
        <motion.h1
          id="home-title"
          aria-label={
            isEn
              ? 'NewPlay, Play New. Digital Playground for the Next Gen.'
              : 'NewPlay，Play New。年轻人的数字娱乐空间。'
          }
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="ronin-hero-title-shadow mx-auto max-w-4xl"
        >
          <span className="np-home-title-latin np-hero-gradient-latin block text-[54px] leading-[1.0] tracking-[-0.035em] sm:text-[74px] md:text-[88px] lg:text-[102px]">
            NewPlay
          </span>
          <span className="np-latin mt-1.5 inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.34em] text-[#a8f5d5]/95 sm:mt-2 sm:text-[13px] md:text-[14px]">
            <span className="h-px w-6 bg-gradient-to-r from-transparent to-[#0be08b]/80 sm:w-9" />
            <span>PLAY NEW.</span>
            <span className="h-px w-6 bg-gradient-to-l from-transparent to-[#0be08b]/80 sm:w-9" />
          </span>
        </motion.h1>

        {/* Refined Compact Sub-Headline (Approved Fonts & Markers, Scaled Down Below Main Mark) */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
          className="mt-3.5 sm:mt-4"
        >
          {isEn ? (
            <p className="np-home-title-latin text-[16px] leading-[1.4] tracking-[-0.01em] text-white sm:text-[20px] md:text-[23px]">
              <span className="np-marker np-marker-yellow">Digital Playground</span>{' '}
              <span className="np-marker np-marker-mint">for the</span>{' '}
              <span className="np-hero-gradient-ending">Next Gen.</span>
            </p>
          ) : (
            <p className="np-home-title-zh text-[19px] leading-[1.35] tracking-[-0.01em] sm:text-[23px] md:text-[27px]">
              <span className="np-marker np-marker-yellow">年轻人的</span>
              <span className="np-marker np-marker-mint">数字娱乐</span>
              <span className="np-hero-gradient-ending">空间。</span>
            </p>
          )}
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-3 max-w-xl text-[12px] font-medium leading-relaxed text-blue-100/80 drop-shadow-[0_2px_12px_rgba(4,10,28,0.95)] sm:text-sm md:text-[15px]"
        >
          {isEn
            ? 'AI Agent + GameFi + SocialFi · Jump into a new world and play in your own style.'
            : 'AI Agent + GameFi + SocialFi · 跳进一个新世界，普莱陪你玩出自己的风格。'}
        </motion.p>

        {/* Bold Multi-Style Action Bar */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="mt-5 flex flex-wrap items-center justify-center gap-2.5 sm:mt-6 sm:gap-3.5"
        >
          <ActionButton variant="arcade" tone="yellow" size="md" href="#play-gallery">
            {isEn ? 'Explore Games' : '发现游戏'}
          </ActionButton>
          <ActionButton variant="cyber" tone="mint" size="md" href="#workshop">
            {isEn ? 'AI Create' : 'AI 创作'}
          </ActionButton>
          <ActionButton variant="cyber" tone="lavender" size="md" href="#ecosystem">
            {isEn ? 'Connect' : '连接同好'}
          </ActionButton>
          <ActionButton
            variant="ticket"
            size="md"
            showPlay
            showArrow={false}
            onClick={onOpenPremiere}
          >
            {isEn ? 'NewPlay Premiere Teaser' : 'NewPlay 精彩活动预告'}
          </ActionButton>
        </motion.div>

        {/* Signature Hero Spotlight Card: Luxury 12-Zodiac Plai Fortune Entry */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-8 max-w-[860px] sm:mt-10"
        >
          <div className="np-fortune-spotlight-wrap shadow-[0_24px_75px_rgba(3,9,32,0.72),0_0_48px_rgba(255,166,173,0.18)]">
            <div
              data-hero-fortune-card
              data-plai-hint={isEn ? 'Draw Zodiac Card!' : '抽星座幸运签!'}
              onClick={() => onOpenFortune(0)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenFortune(0);
                }
              }}
              className="group relative flex cursor-pointer flex-col items-center gap-5 overflow-hidden rounded-[24.5px] bg-gradient-to-r from-[#0a1438]/96 via-[#121f54]/94 to-[#0d1946]/96 px-5 py-5 text-left backdrop-blur-xl transition-colors hover:via-[#162766]/96 sm:flex-row sm:justify-between sm:px-7 sm:py-5"
            >
              {/* Celestial Ambient Glow & Spinning Astrolabe Watermark */}
              <img
                src="/assets/fortune/fortune-orbit.svg"
                alt=""
                aria-hidden="true"
                className="np-orbit-spin pointer-events-none absolute -right-12 -top-14 h-52 w-52 opacity-20"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-10 bottom-0 h-32 w-48 rounded-full bg-[#ffa6ad]/18 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-24 top-0 h-28 w-44 rounded-full bg-[#ffe44d]/14 blur-3xl"
              />

              {/* Left: 3-Card Fanned Official 12-Zodiac Plai Collector Deck (Language-Matched!) */}
              <div className="relative flex h-[106px] w-[132px] shrink-0 items-center justify-center sm:h-[116px] sm:w-[144px]">
                <img
                  src={signs[7].poster}
                  alt=""
                  aria-hidden="true"
                  className="absolute left-1 top-2 h-[92px] w-[54px] -rotate-[14deg] rounded-xl border border-white/25 object-cover shadow-[0_10px_24px_rgba(0,0,0,0.55)] transition-transform duration-500 ease-out group-hover:-translate-x-2.5 group-hover:-rotate-[20deg] sm:h-[100px] sm:w-[58px]"
                />
                <img
                  src={signs[11].poster}
                  alt=""
                  aria-hidden="true"
                  className="absolute right-1 top-2 h-[92px] w-[54px] rotate-[14deg] rounded-xl border border-white/25 object-cover shadow-[0_10px_24px_rgba(0,0,0,0.55)] transition-transform duration-500 ease-out group-hover:translate-x-2.5 group-hover:rotate-[20deg] sm:h-[100px] sm:w-[58px]"
                />
                <div className="relative z-10 h-[104px] w-[62px] overflow-hidden rounded-xl border-2 border-[#ffe44d]/85 bg-[#08112e] shadow-[0_14px_34px_rgba(255,166,173,0.42)] transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:scale-105 sm:h-[112px] sm:w-[66px]">
                  <img
                    src={signs[4].poster}
                    alt={isEn ? 'Plai 12-Zodiac Collector Card' : '普莱十二星座典藏签卡'}
                    className="h-full w-full object-cover"
                  />
                  <div className="np-holo-foil pointer-events-none absolute inset-0 opacity-25 mix-blend-screen" />
                </div>
              </div>

              {/* Center: Luxury Editorial Copy + Quick Zodiac Sign Pills */}
              <div className="relative z-10 min-w-0 flex-1 text-center sm:text-left">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#ffa6ad]/40 bg-[#ffa6ad]/14 px-2.5 py-0.5 text-[10px] font-black tracking-[0.16em] text-[#ffd1d6]">
                  <Sparkles className="h-3 w-3 text-[#ffe44d]" />
                  <span className="np-latin">
                    {isEn ? '12-ZODIAC COLLECTOR EDITION' : '十二星座限定典藏 · 热门体验'}
                  </span>
                </div>

                <h2 className="mt-2 text-lg font-black tracking-tight text-white sm:text-2xl">
                  {isEn ? (
                    <>
                      Plai Zodiac Fortune{' '}
                      <span className="bg-gradient-to-r from-[#ffe44d] via-[#ffa6ad] to-[#a8f5d5] bg-clip-text text-transparent">
                        ✦ Draw Today's Star Card
                      </span>
                    </>
                  ) : (
                    <>
                      普莱幸运签{' '}
                      <span className="bg-gradient-to-r from-[#ffe44d] via-[#ffa6ad] to-[#a8f5d5] bg-clip-text text-transparent">
                        ✦ 抽取你的十二星座签
                      </span>
                    </>
                  )}
                </h2>

                <p className="mt-1 text-xs leading-relaxed text-blue-100/78 sm:text-[13px]">
                  {isEn
                    ? '12 bespoke collector Plai zodiac cards × personalized starlight guidance & 3D foil keepsake.'
                    : '12 款普莱十二星座限定典藏卡 × 专属星象分层解读，支持 3D 全息赏玩与高清签图下载。'}
                </p>

                {/* Quick-pick zodiac shortcuts */}
                <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                  {FEATURED_SIGN_IDS.map((sid) => {
                    const s = signs[sid];
                    return (
                      <button
                        key={sid}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenFortune(sid);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-bold text-blue-50 transition hover:border-[#ffa6ad] hover:bg-[#ffa6ad] hover:text-[#08102d]"
                      >
                        <img
                          src={s.icon}
                          alt=""
                          className="h-3 w-3 brightness-0 invert transition group-hover:opacity-100"
                        />
                        <span>{s.name}</span>
                      </button>
                    );
                  })}
                  <span className="px-1.5 text-[11px] font-semibold text-[#ffa6ad]/90">
                    {isEn ? '+8 more signs' : '+全部 12 星座'}
                  </span>
                </div>
              </div>

              {/* Right: Tactile Gold-Rose Entry Button */}
              <div className="relative z-10 shrink-0">
                <span className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#ffe44d] via-[#ffc6a5] to-[#ffa6ad] px-5 py-3 text-xs font-black text-[#08102d] shadow-[0_12px_32px_rgba(255,166,173,0.42)] transition-transform duration-300 group-hover:scale-105 sm:px-6 sm:py-3.5 sm:text-sm">
                  <span>{isEn ? 'Draw Fortune' : '开启幸运签'}</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* Subtle Elemental Energy Horizon separating Samurai Backdrop and Coverflow Deck */}
      <div aria-hidden="true" className="relative z-10 mx-auto mb-3 flex max-w-4xl items-center justify-center px-8">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-[#38b6ff]/45 to-transparent" />
        <div className="absolute h-2 w-24 rounded-full bg-[#0be08b]/25 blur-md" />
      </div>

      {/* Layer 3: Scroll-Rising 5-Card Layered 3D Coverflow Showcase */}
      <motion.div
        style={{ y: deckY }}
        className="relative z-10 mx-auto w-full max-w-[1320px] px-2 will-change-transform sm:px-4"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label={isEn ? 'NewPlay Featured Experiences Carousel' : 'NewPlay 精选体验轮播'}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') step(-1);
            if (e.key === 'ArrowRight') step(1);
          }}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          onPointerCancel={() => {
            dragStartX.current = null;
            setIsPaused(false);
          }}
          className="ronin-carousel-mask relative mx-auto w-full max-w-[1280px] select-none overflow-hidden focus:outline-none"
          style={{ height: cardH + 56 }}
        >
          {heroDeckCards.map((card, i) => {
            const offset = getCircularOffset(i, active, count);
            const abs = Math.abs(offset);
            const x = offset * stepX;
            const scale = abs === 0 ? 1 : abs === 1 ? 0.87 : 0.74;
            const opacity = abs === 0 ? 1 : abs === 1 ? 0.78 : 0.4;
            const zIndex = 100 - abs;
            const src = imgFallbacks[card.id] ? card.fallbackImage : card.image;

            return (
              <motion.div
                key={card.id}
                initial={false}
                animate={{
                  x,
                  y: '-50%',
                  scale,
                  opacity,
                  zIndex,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 245,
                  damping: 27,
                  mass: 0.92,
                }}
                style={{
                  width: cardW,
                  height: cardH,
                  marginLeft: -cardW / 2,
                  zIndex,
                }}
                className="absolute left-1/2 top-1/2"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (offset !== 0) {
                      setActive(i);
                    } else {
                      onSelectDeckCard(card);
                    }
                  }}
                  aria-label={`${card.title} - ${card.subtitle}`}
                  className={`np-holo-sweep group relative block h-full w-full cursor-pointer overflow-hidden rounded-[26px] border text-left transition-shadow duration-500 ${
                    offset === 0
                      ? 'border-white/30 shadow-[0_24px_75px_rgba(0,0,0,0.65)]'
                      : 'border-white/15 shadow-[0_14px_40px_rgba(0,0,0,0.45)]'
                  }`}
                  style={
                    offset === 0
                      ? {
                          boxShadow: `0 24px 80px rgba(4, 10, 32, 0.72), 0 0 0 1px rgba(255,255,255,0.22), 0 0 46px ${card.glow}`,
                        }
                      : undefined
                  }
                >
                  <img
                    src={src}
                    onError={() =>
                      setImgFallbacks((prev) => ({ ...prev, [card.id]: true }))
                    }
                    alt={card.title}
                    draggable={false}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />

                  <div className="absolute inset-0 bg-gradient-to-b from-[#060c24]/45 via-transparent via-45% to-[#060c24]/92" />

                  <div className="relative flex h-full flex-col justify-between p-5 sm:p-6">
                    <div className="flex justify-center">
                      <span className="np-latin inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#0a1333]/55 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-50 backdrop-blur-md">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: card.accent }}
                        />
                        {card.badge}
                      </span>
                    </div>

                    <div>
                      <h3
                        className={`text-2xl font-black tracking-tight sm:text-3xl ${
                          card.useGameFont ? 'np-game-title text-[#ffe04b]' : 'text-white'
                        }`}
                      >
                        {card.title}
                      </h3>
                      <p className="mt-1.5 text-xs font-medium text-blue-100/85 sm:text-sm">
                        {card.subtitle}
                      </p>

                      {offset === 0 && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.3 }}
                          className="mt-4 flex items-center justify-between border-t border-white/15 pt-3"
                        >
                          <span className="text-[11px] font-semibold text-[#a8f5d5]">
                            {card.tagline}
                          </span>
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#ffe44d] text-[#05289c] shadow-[0_3px_0_#234bff] transition-transform duration-300 group-hover:scale-110">
                            <ArrowUpRight className="h-4 w-4" />
                          </span>
                        </motion.div>
                      )}
                    </div>
                  </div>
                </button>
              </motion.div>
            );
          })}

          <button
            type="button"
            onClick={() => step(-1)}
            aria-label={isEn ? 'Previous experience card' : '上一张体验卡片'}
            className="np-btn-sticker absolute left-3 top-1/2 z-[110] hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center bg-[#0d1a46]/90 text-white hover:bg-[#ffe44d] hover:text-[#05289c] md:inline-flex"
            style={{ ['--sticker-shadow' as string]: '#0be08b' }}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label={isEn ? 'Next experience card' : '下一张体验卡片'}
            className="np-btn-sticker absolute right-3 top-1/2 z-[110] hidden h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center bg-[#0d1a46]/90 text-white hover:bg-[#ffe44d] hover:text-[#05289c] md:inline-flex"
            style={{ ['--sticker-shadow' as string]: '#0be08b' }}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center gap-5">
          <div className="flex items-center justify-center gap-2" role="tablist" aria-label={isEn ? 'Carousel indicators' : '轮播指示器'}>
            {heroDeckCards.map((card, i) => {
              const isCurrent = i === active;
              return (
                <button
                  key={card.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={isEn ? `Go to card ${i + 1}: ${card.title}` : `切换到第 ${i + 1} 张：${card.title}`}
                  onClick={() => setActive(i)}
                  className={`h-2.5 cursor-pointer rounded-full border transition-all duration-300 ${
                    isCurrent
                      ? 'w-8 border-[#0be08b] bg-[#0be08b] shadow-[0_0_12px_rgba(11,224,139,0.65)]'
                      : 'w-2.5 border-white/30 bg-transparent hover:border-white/70'
                  }`}
                />
              );
            })}
          </div>

          <ActionButton variant="cyber" tone="cobalt" size="md" href="#play-gallery">
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#ffe44d]" />
              {isEn ? 'Explore All Games' : '探索全部游戏'}
            </span>
          </ActionButton>

          <div className="mt-1 flex items-center gap-3 text-xs text-blue-200/60">
            <a href="#intro" className="transition hover:text-[#ffe44d]">
              {isEn ? 'Scroll to unlock your next round ↓' : '向下滚动，打开下一局 ↓'}
            </a>
            <span>·</span>
            <span className="np-latin">NewPlay, Play New.</span>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
