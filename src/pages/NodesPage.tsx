import { motion } from 'motion/react';
import { ArrowLeft, Cpu, Orbit, ShieldCheck, Sparkles } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLink } from '../router/RouterContext';
import { ActionButton } from '../components/ActionButton';

export function NodesPage() {
  const { isEn } = useLanguage();

  const highlights = isEn
    ? [
        {
          icon: Orbit,
          title: 'Genesis Ecosystem Access',
          desc: 'Early co-builder identity across games, Plai AI Agent drops, and seasonal clubs.',
          accent: '#ffe44d',
        },
        {
          icon: Cpu,
          title: 'Transparent Architecture',
          desc: 'Clear participation rules, technical milestones, and regional compliance published upfront.',
          accent: '#0be08b',
        },
        {
          icon: ShieldCheck,
          title: 'Community-First Rollout',
          desc: 'Launching in phases—official details and opening schedule will debut right here.',
          accent: '#59d2ff',
        },
      ]
    : [
        {
          icon: Orbit,
          title: '启航生态身份',
          desc: '面向游戏、普莱 AI Agent 与潮流社群的核心共创节点体系正在打磨中。',
          accent: '#ffe44d',
        },
        {
          icon: Cpu,
          title: '透明规则与技术里程碑',
          desc: '节点机制、参与路径与合规边界将在正式开启前完整公布。',
          accent: '#0be08b',
        },
        {
          icon: ShieldCheck,
          title: '分阶段社区揭晓',
          desc: '一切准备就绪后将第一时间在此开放，敬请期待。',
          accent: '#59d2ff',
        },
      ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#050b21] text-white">
      {/* Sub-header Bar */}
      <div className="sticky top-16 z-40 border-b border-white/10 bg-[#050b21]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6 lg:px-8">
          <AppLink
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-extrabold text-blue-100 transition hover:border-[#ffe44d] hover:text-[#ffe44d]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isEn ? 'Home' : '返回首页'}</span>
          </AppLink>
          <span className="np-latin text-xs font-black tracking-widest text-[#ffe44d]">
            PLAI GENESIS NODES · COMING SOON
          </span>
          <AppLink
            href="/games/"
            className="text-xs font-extrabold text-[#a8f5d5] transition hover:text-[#ffe44d]"
          >
            {isEn ? 'Play Games ↗' : '去玩游戏 ↗'}
          </AppLink>
        </div>
      </div>

      {/* Epic Coming Soon Full-Stage Hero */}
      <section className="relative flex min-h-[calc(100vh-112px)] items-center py-16 sm:py-24">
        {/* Background Visionary 16:9 Art + Ambient Aurora */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src="/assets/generated/polish/nodes-coming-soon.webp"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = '/assets/generated/pages/newcoin-hero-wide.webp';
            }}
            alt="PLAI Genesis Nodes Coming Soon"
            className="h-full w-full object-cover object-center opacity-72"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#050b21] via-[#050b21]/90 via-44% to-[#050b21]/18" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#050b21] via-transparent to-[#050b21]/60" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="max-w-2xl"
          >
            <span className="np-latin inline-flex items-center gap-2 rounded-full border border-[#ffe44d]/50 bg-[#ffe44d]/15 px-4 py-1.5 text-xs font-black tracking-[0.2em] text-[#ffe44d]">
              <Sparkles className="h-3.5 w-3.5" />
              {isEn ? 'PLAI GENESIS NODE PROGRAM' : 'PLAI 启航节点计划'}
            </span>

            <h1
              data-nodes-heading
              className="np-latin mt-6 text-6xl font-black leading-[0.98] tracking-[-0.04em] sm:text-8xl"
            >
              COMING
              <br />
              <span className="np-hero-gradient-latin">SOON.</span>
            </h1>

            <p className="mt-5 text-xl font-black text-white sm:text-2xl">
              {isEn
                ? 'A new orbital chapter is powering up.'
                : '全新启航节点正在蓄能，即将正式揭晓。'}
            </p>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-blue-100/80 sm:text-base">
              {isEn
                ? 'We are crafting the PLAI Genesis Node architecture with care. Official rules, milestones, and community reveal timing will launch right here.'
                : '我们正在精心打磨 PLAI 启航节点计划的生态机制与体验细节。正式规则与开启时间将第一时间在本页揭晓，敬请期待！'}
            </p>

            {/* Pulsing Live Status Pill */}
            <div className="mt-7 inline-flex items-center gap-3 rounded-2xl border border-[#0be08b]/40 bg-[#08153d]/85 px-4 py-3 backdrop-blur-xl">
              <span className="relative flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0be08b] opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-[#0be08b]" />
              </span>
              <span className="np-latin text-xs font-black tracking-wider text-[#a8f5d5]">
                {isEn ? 'STATUS · IN PRODUCTION · STAY TUNED' : '当前状态 · 筹备制作中 · 敬请期待'}
              </span>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <ActionButton variant="arcade" tone="yellow" size="lg" href="/games/">
                {isEn ? 'Play in Game Universe' : '先去好玩宇宙开局'}
              </ActionButton>
              <ActionButton variant="cyber" tone="mint" size="lg" href="/newcoin/">
                {isEn ? 'Explore NewCoin' : '了解 NewCoin 生态'}
              </ActionButton>
            </div>
          </motion.div>

          {/* 3 Sleek Glass Preview Pillars */}
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {highlights.map((h) => {
              const Icon = h.icon;
              return (
                <div
                  key={h.title}
                  className="rounded-2xl border border-white/12 bg-[#091438]/78 p-5 backdrop-blur-xl"
                >
                  <span
                    style={{ backgroundColor: `${h.accent}22`, color: h.accent }}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/12"
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <h2 className="mt-3.5 text-base font-black text-white">{h.title}</h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-blue-200/75">{h.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
