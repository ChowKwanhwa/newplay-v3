import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Gamepad2, Music, Play, Sparkles, Users } from 'lucide-react';
import { getSiteContent } from '../data/content';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLink } from '../router/RouterContext';
import { ActionButton } from '../components/ActionButton';
import { TiltCard } from '../components/TiltCard';

interface AboutPageProps {
  onOpenPremiere: () => void;
}

export function AboutPage({ onOpenPremiere }: AboutPageProps) {
  const { lang, isEn } = useLanguage();
  const { advisorProfile } = getSiteContent(lang);
  const [expandedBio, setExpandedBio] = useState(false);

  const pillars = isEn
    ? [
        {
          icon: Gamepad2,
          tag: '01 · GAMES',
          title: 'Next Round, Fresh Imagination.',
          desc: 'Jump straight into instant arcade hits—Dorm Tower Defense, Cyber Cards, Sky Jump, and Neon 2048—zero grind, pure flow.',
          cta: 'Enter Game Universe',
          href: '/games/',
          accent: '#ffe44d',
          img: '/assets/generated/games/lieflat-dorm-wide.webp',
        },
        {
          icon: Music,
          tag: '02 · MUSIC & AI STUDIO',
          title: 'Give Every Mood Its Own Frequency.',
          desc: 'Start with a single thought and co-create neon anthems and bold streetwear Plai looks with transparent studio flows.',
          cta: 'Open Plai AI Studio',
          href: '/studio/',
          accent: '#0be08b',
          img: '/assets/generated/pages/studio-ai-hero.webp',
        },
        {
          icon: Users,
          tag: '03 · COMMUNITY & CO-CREATION',
          title: 'Where Kindred Spirits Meet.',
          desc: 'Turn creations into conversations and team up with developers, artists, and tech partners across Southeast Asia & beyond.',
          cta: 'Explore Cooperation',
          href: '/cooperation/',
          accent: '#c084fc',
          img: '/assets/generated/pages/coop-hero-wide.webp',
        },
      ]
    : [
        {
          icon: Gamepad2,
          tag: '01 · 游戏宇宙',
          title: '下一局，换个脑洞。',
          desc: '轻量进入，发现熟悉玩法的新可能。2048、跳一跳、叠塔、贪吃蛇、躺平发育与脑力竞技，打开即玩、轻松上头。',
          cta: '进入好玩宇宙',
          href: '/games/',
          accent: '#ffe44d',
          img: '/assets/generated/games/lieflat-dorm-wide.webp',
        },
        {
          icon: Music,
          tag: '02 · 音乐 / AI 创作',
          title: '让心情，有自己的频率。',
          desc: '从一句想法开始，把属于自己的风格带出来。听见灵感，也让灵感在普莱 AI 工作室被看见。',
          cta: '走进普莱 AI 工作室',
          href: '/studio/',
          accent: '#0be08b',
          img: '/assets/generated/pages/studio-ai-hero.webp',
        },
        {
          icon: Users,
          tag: '03 · 社群 / 共创',
          title: '同频的人，在这里相遇。',
          desc: '让作品成为话题，让同好一起创造。连接东南亚与全球的游戏开发者、创作者与生态伙伴。',
          cta: '一起创造合作',
          href: '/cooperation/',
          accent: '#c084fc',
          img: '/assets/generated/pages/coop-hero-wide.webp',
        },
      ];

  return (
    <div className="min-h-screen bg-[#060d26] text-white">
      {/* Sub-header Bar */}
      <div className="sticky top-16 z-40 border-b border-white/10 bg-[#060e2a]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6 lg:px-8">
          <AppLink
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-extrabold text-blue-100 transition hover:border-[#ffe44d] hover:text-[#ffe44d]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isEn ? 'Home' : '返回首页'}</span>
          </AppLink>
          <span className="np-latin text-xs font-black tracking-widest text-[#ffe44d]">
            ABOUT NEWPLAY · PLAY NEW.
          </span>
          <AppLink
            href="/games/"
            className="text-xs font-extrabold text-[#a8f5d5] transition hover:text-[#ffe44d]"
          >
            {isEn ? 'Play Games ↗' : '去玩游戏 ↗'}
          </AppLink>
        </div>
      </div>

      {/* Manifesto Hero */}
      <section className="relative overflow-hidden pb-16 pt-12 sm:pb-24 sm:pt-16">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src="/assets/generated/pages/about-hero-wide.webp"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = '/assets/generated/hero-samurai-plai-poster.webp';
            }}
            alt="About NewPlay"
            className="h-full w-full object-cover object-center opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060d26] via-[#060d26]/90 via-44% to-[#060d26]/18" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060d26] via-transparent to-[#060d26]/60" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="max-w-2xl"
          >
            <span className="np-latin inline-flex items-center gap-2 rounded-full border border-[#ffe44d]/45 bg-[#ffe44d]/14 px-3.5 py-1 text-xs font-black tracking-[0.18em] text-[#ffe44d]">
              <Sparkles className="h-3.5 w-3.5" />
              NEWPLAY, PLAY NEW.
            </span>

            <h1 className="mt-5 text-5xl font-black leading-[1.03] tracking-tight sm:text-7xl lg:text-[84px]">
              {isEn ? (
                <>
                  WE PLAY
                  <br />
                  <span className="np-hero-gradient-latin">SOMETHING NEW.</span>
                </>
              ) : (
                <>
                  我们，
                  <br />
                  <span className="np-hero-gradient-latin">玩点新的。</span>
                </>
              )}
            </h1>

            <p className="mt-5 text-lg font-extrabold text-white sm:text-2xl">
              {isEn
                ? 'Next-Gen AI Agent + GameFi + SocialFi Entertainment Ecosystem'
                : '新一代 AI Agent + GameFi + SocialFi 泛娱乐生态'}
            </p>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-blue-100/85">
              {isEn
                ? 'From playful companionship inside games to co-creating music, style, and community—every spark of curiosity unlocks a fresh world.'
                : '从游戏里的陪伴，到音乐、AI 创作与社群共创。让每一次好奇，都有全新的打开方式。'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <ActionButton
                variant="arcade"
                tone="yellow"
                size="lg"
                showPlay
                showArrow={false}
                onClick={onOpenPremiere}
              >
                {isEn ? 'Watch Brand MV Film' : '观看普莱品牌宣传 MV'}
              </ActionButton>
              <ActionButton variant="cyber" tone="mint" size="lg" href="/games/">
                {isEn ? 'Enter Game Universe' : '探索好玩宇宙'}
              </ActionButton>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Kinetic Yellow Ribbon */}
      <div className="border-y-2 border-[#060d26] bg-[#ffe44d] py-3.5 text-center text-sm font-black tracking-wide text-[#071133] sm:text-base">
        {isEn
          ? 'LEAVE BOREDOM IN THE LAST ROUND  ✦  PLAY NEW.  ✦  YOUR NEXT SPARK STARTS NOW'
          : '把无聊，留在上一局。  ✦  Play New.  ✦  下一段好玩，正在开场。'}
      </div>

      {/* Brand Film Stage */}
      <section className="relative py-16 sm:py-22">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-extrabold tracking-widest text-[#0be08b]">
                {isEn ? 'ONE FILM · ONE NEW WORLD OPENING' : '一部影片 · 一次新世界的开场'}
              </p>
              <h2 className="mt-2 text-3xl font-black sm:text-5xl">
                {isEn ? 'See the Playground Come Alive.' : '好玩，先看见。'}
              </h2>
            </div>
            <p className="max-w-sm text-sm text-blue-200/80">
              {isEn
                ? 'Step inside Plai\'s universe where games, music, and electric creativity collide.'
                : '走进普莱的世界，看游戏、音乐与天马行空的灵感如何相遇。'}
            </p>
          </div>

          <button
            type="button"
            data-about-film
            onClick={onOpenPremiere}
            className="group relative mt-8 block w-full cursor-pointer overflow-hidden rounded-[28px] border-2 border-white/15 bg-[#0a1438] text-left shadow-[0_26px_80px_rgba(2,6,24,0.65)]"
          >
            <img
              src="/assets/brand/mv-poster.jpg"
              alt="NewPlay Brand MV"
              className="aspect-[16/8.5] w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060d26]/90 via-[#060d26]/20 to-transparent" />
            <div className="absolute bottom-5 left-5 flex items-center gap-4 rounded-2xl border-2 border-[#051030] bg-[#ffe44d] px-5 py-3.5 text-[#051030] shadow-[6px_6px_0_#234bff] transition-transform group-hover:-translate-y-1 sm:bottom-8 sm:left-8">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#051030] text-[#ffe44d]">
                <Play className="h-5 w-5 translate-x-0.5 fill-current" />
              </span>
              <div>
                <b className="block text-sm font-black sm:text-base">
                  {isEn ? 'Play Official Plai MV' : '播放普莱官方宣传 MV'}
                </b>
                <span className="text-[11px] font-bold opacity-80">
                  {isEn ? 'Open Premiere Theater ↗' : '打开沉浸影院弹窗 ↗'}
                </span>
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* 3 Pillars Showcase */}
      <section className="relative py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-extrabold tracking-widest text-[#ffe44d]">
            {isEn ? 'MORE THAN ONE WAY TO PLAY' : '好玩，不止一种形状'}
          </p>
          <h2 className="mt-2 text-3xl font-black sm:text-5xl">
            {isEn ? 'Play. Create. Connect.' : '从一局游戏，走向创作与相遇。'}
          </h2>

          <div className="mt-10 grid gap-7 md:grid-cols-3">
            {pillars.map((p) => {
              const Icon = p.icon;
              return (
                <TiltCard
                  key={p.tag}
                  maxTilt={4.5}
                  className="flex flex-col overflow-hidden rounded-[28px] border border-white/14 bg-[#0d1948] shadow-[0_22px_60px_rgba(2,7,25,0.55)]"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-[#060e2a]">
                    <img src={p.img} alt={p.title} className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0d1948] via-transparent to-transparent" />
                    <span
                      style={{ backgroundColor: p.accent }}
                      className="absolute left-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl text-[#051030] shadow-md"
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-6">
                    <div>
                      <span className="np-latin text-[11px] font-black tracking-widest text-[#a8f5d5]">
                        {p.tag}
                      </span>
                      <h3 className="mt-2 text-2xl font-black text-white">{p.title}</h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-blue-200/80">{p.desc}</p>
                    </div>
                    <div className="mt-6 border-t border-white/10 pt-4">
                      <ActionButton variant="cyber" tone="mint" size="sm" href={p.href}>
                        {p.cta}
                      </ActionButton>
                    </div>
                  </div>
                </TiltCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* Advisor Highlight + Brand Outro */}
      <section className="relative pb-24 pt-12 sm:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 rounded-[30px] border border-white/14 bg-gradient-to-br from-[#0f1d54] to-[#081134] p-6 sm:p-10 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="flex items-center gap-5">
              <img
                src="/assets/brand/advisor-robert-lee.webp"
                alt="Dr Robert Lee"
                className="h-28 w-28 rounded-2xl border-2 border-[#ffe44d]/60 object-cover sm:h-36 sm:w-36"
              />
              <div>
                <span className="np-latin rounded-full bg-[#ffe44d]/18 px-3 py-1 text-[10px] font-black text-[#ffe44d]">
                  {isEn ? 'TECHNICAL & ECOSYSTEM ADVISOR' : '技术与生态顾问'}
                </span>
                <h3 className="np-latin mt-2 text-2xl font-black text-white sm:text-3xl">
                  Dr Robert Lee
                </h3>
                <button
                  type="button"
                  onClick={() => setExpandedBio((v) => !v)}
                  className="mt-2 cursor-pointer text-xs font-extrabold text-[#a8f5d5] hover:text-[#ffe44d]"
                >
                  {expandedBio
                    ? isEn
                      ? 'Hide Full Bio ↑'
                      : '收起完整履历 ↑'
                    : isEn
                    ? 'View Full Credentials ↓'
                    : '展开完整履历 ↓'}
                </button>
              </div>
            </div>

            <ul className="grid gap-2 text-xs font-semibold text-blue-100/85 sm:grid-cols-2 sm:text-sm">
              {(expandedBio ? advisorProfile : advisorProfile.slice(0, 4)).map((line) => (
                <li
                  key={line}
                  className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5"
                >
                  ✦ {line}
                </li>
              ))}
            </ul>
          </div>

          {/* Outro Banner */}
          <div className="mt-12 rounded-[30px] border-2 border-[#ffe44d] bg-gradient-to-r from-[#234bff] via-[#1c3ad6] to-[#11237a] p-8 text-center shadow-[0_24px_70px_rgba(35,75,255,0.45)] sm:p-12">
            <span className="np-latin text-xs font-black tracking-[0.22em] text-[#ffe44d]">
              NEWPLAY, PLAY NEW.
            </span>
            <h2 className="mt-3 text-4xl font-black text-white sm:text-6xl">
              {isEn ? 'Leave Boredom in the Last Round.' : '把无聊，留在上一局。'}
            </h2>
            <div className="mt-7 flex flex-wrap justify-center gap-3.5">
              <ActionButton variant="arcade" tone="yellow" size="lg" href="/games/">
                {isEn ? 'Discover Your Next Play' : '发现你的下一份好玩'}
              </ActionButton>
              <ActionButton variant="cyber" tone="white" size="lg" href="/cooperation/">
                {isEn ? 'Partner With Us' : '与我们合作共创'}
              </ActionButton>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
