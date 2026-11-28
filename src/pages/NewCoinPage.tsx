import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, Coins, Compass, Gamepad2, Music, Pause, Play, Sparkles, Users } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLink } from '../router/RouterContext';
import { arcadeAudio } from '../utils/arcadeAudio';
import { ActionButton } from '../components/ActionButton';
import { TiltCard } from '../components/TiltCard';

export function NewCoinPage() {
  const { isEn } = useLanguage();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [motionPaused, setMotionPaused] = useState(false);
  const [roleIdx, setRoleIdx] = useState(0);

  // Interactive Demo NC Scenario Estimator (purely educational/mock)
  const [simGames, setSimGames] = useState(3);
  const [simMusic, setSimMusic] = useState(2);
  const [simLooks, setSimLooks] = useState(1);
  const simTotal = simGames * 4 + simMusic * 8 + simLooks * 12;

  function toggleHeroMotion() {
    const next = !motionPaused;
    setMotionPaused(next);
    if (videoRef.current) {
      if (next) videoRef.current.pause();
      else videoRef.current.play().catch(() => {});
    }
  }

  const tracks = isEn
    ? [
        {
          id: 'points',
          badge: 'IN-PLATFORM CONSUMPTION LEDGER',
          title: 'NewCoin Points (NC)',
          headline: 'Powering every game & creative session with crystal-clear records.',
          accent: '#234bff',
          logo: '/assets/generated/polish/newcoin-points-logo.webp',
          items: [
            { icon: '↗', name: 'Games & Platform Services', desc: 'Covers lightweight arcade passes and platform service utilities.' },
            { icon: '♫', name: 'Creative Flow Pricing', desc: 'Mood music, Plai style looks, and studio tools show upfront quotes before confirmation.' },
            { icon: '≡', name: 'Transparent Settlement', desc: 'Consumption and task entries stay cleanly itemized—zero surprise charges.' },
          ],
          ctaLabel: 'Try Plai AI Studio',
          ctaHref: '/studio/',
        },
        {
          id: 'token',
          badge: 'ECOSYSTEM CIRCULATION DESIGN',
          title: 'NewCoin Token',
          headline: 'Connecting active participation and long-term ecosystem growth.',
          accent: '#0be08b',
          logo: '/assets/generated/polish/newcoin-token-logo.webp',
          items: [
            { icon: '⇄', name: 'Ecosystem Circulation', desc: 'Strictly separated from in-app consumption points; designed for broader ecosystem rails.' },
            { icon: '✧', name: 'Merit-Based Alignment', desc: 'Evaluated against real product usage and meaningful community contributions.' },
            { icon: '⌁', name: 'Phased Rollout', desc: 'Scope, eligibility, and regional rules expand transparently alongside product milestones.' },
          ],
          ctaLabel: 'Explore Partner Roles',
          ctaHref: '#nc-roles',
        },
      ]
    : [
        {
          id: 'points',
          badge: '平台内的消费记录',
          title: 'NewCoin 积分（NC）',
          headline: '走进游戏与平台服务，让每一次消费有迹可循。',
          accent: '#234bff',
          logo: '/assets/generated/polish/newcoin-points-logo.webp',
          items: [
            { icon: '↗', name: '游戏与服务体验', desc: '承接轻量游戏与平台服务等场景的透明消耗。' },
            { icon: '♫', name: '创作也有自己的节奏', desc: '音乐、造型与内容工具均先看示例报价，确认后再执行。' },
            { icon: '≡', name: '记录清楚，体验更轻松', desc: '消费与任务结算分别记录、清晰可查。' },
          ],
          ctaLabel: '走进普莱 AI 工作室',
          ctaHref: '/studio/',
        },
        {
          id: 'token',
          badge: '生态中的流通机制',
          title: 'NewCoin Token',
          headline: '让参与与连接，拥有走向生态的可能。',
          accent: '#0be08b',
          logo: '/assets/generated/polish/newcoin-token-logo.webp',
          items: [
            { icon: '⇄', name: '面向资产流通', desc: '与平台消费积分严格区分，承接生态中的流通方向。' },
            { icon: '✧', name: '连接生态奖励', desc: '结合真实业务与有效参与，按公布规则逐步评估。' },
            { icon: '⌁', name: '随产品一起生长', desc: '服务范围与参与方式随研发与生态进展分阶段公布。' },
          ],
          ctaLabel: '了解三大参与角色',
          ctaHref: '#nc-roles',
        },
      ];

  const roles = isEn
    ? [
        {
          name: 'Player',
          icon: Gamepad2,
          tag: 'FOR PLAYERS',
          title: 'From one quick match to finding your own groove.',
          copy: 'Jump into instant arcade games with zero grind. Plai guides you seamlessly from gameplay into music, fortune cards, and new worlds.',
          cta: 'Enter Game Universe',
          href: '/games/',
          image: '/assets/generated/games/hub-universe-hero.webp',
        },
        {
          name: 'Creator',
          icon: Music,
          tag: 'FOR CREATORS',
          title: 'Turn a fleeting spark into something unmistakably yours.',
          copy: 'From neon mood anthems to streetwear Plai looks, test transparent creative flows and express your style inside Plai Studio.',
          cta: 'Create in Plai Studio',
          href: '/studio/',
          image: '/assets/generated/pages/studio-ai-hero.webp',
        },
        {
          name: 'Community Partner',
          icon: Users,
          tag: 'FOR COMMUNITY & PARTNERS',
          title: 'Bring kindred spirits together around play.',
          copy: 'Build clubs, co-create content drops, or integrate games, tech, and NewPay rails across Southeast Asia and global communities.',
          cta: 'Explore Cooperation',
          href: '/cooperation/',
          image: '/assets/generated/pages/coop-hero-wide.webp',
        },
      ]
    : [
        {
          name: '我是玩家',
          icon: Gamepad2,
          tag: '玩家的下一份好玩',
          title: '从想玩一局，到找到自己的风格。',
          copy: '从轻量游戏出发，探索内容与平台服务。普莱围绕玩法提供陪伴，让每一次体验都有继续探索的入口。',
          cta: '探索好玩宇宙',
          href: '/games/',
          image: '/assets/generated/games/hub-universe-hero.webp',
        },
        {
          name: '我是创作者',
          icon: Music,
          tag: '创作者的下一份好玩',
          title: '把一份灵感，变成自己的作品。',
          copy: '从心情音乐到普莱造型，跟着透明清晰的创作流程，把天马行空的想法变成可分享的作品。',
          cta: '和普莱开启创作',
          href: '/studio/',
          image: '/assets/generated/pages/studio-ai-hero.webp',
        },
        {
          name: '我是社群伙伴',
          icon: Users,
          tag: '社群伙伴的下一份好玩',
          title: '让同频的人，在这里相遇。',
          copy: '围绕游戏、音乐与潮流作品找到同伴，一起探索内容共创、游戏发行与生态合作路径。',
          cta: '探索合作路径',
          href: '/cooperation/',
          image: '/assets/generated/pages/coop-hero-wide.webp',
        },
      ];

  const activeRole = roles[roleIdx];

  return (
    <div className="min-h-screen bg-[#060d28] text-white">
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
          <span className="np-latin inline-flex items-center gap-1.5 text-xs font-black tracking-widest text-[#ffe44d]">
            <Coins className="h-3.5 w-3.5" />
            NEWCOIN ECOSYSTEM
          </span>
          <button
            type="button"
            onClick={toggleHeroMotion}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/18 bg-white/8 px-3 py-1.5 text-[11px] font-extrabold text-blue-100 transition hover:border-[#0be08b] hover:text-[#0be08b]"
          >
            {motionPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
            <span>{motionPaused ? (isEn ? 'Resume' : '继续动效') : isEn ? 'Pause Motion' : '暂停动效'}</span>
          </button>
        </div>
      </div>

      {/* Golden-Mint Orbital Looping Video Hero */}
      <section className="relative overflow-hidden pb-16 pt-12 sm:pb-24 sm:pt-16">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <video
            ref={videoRef}
            autoPlay
            muted
            loop
            playsInline
            poster="/assets/generated/pages/newcoin-hero-wide.webp"
            className="h-full w-full object-cover object-center opacity-78"
          >
            <source src="/assets/generated/pages/newcoin-hero-loop.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-r from-[#060d28] via-[#060d28]/92 via-42% to-[#060d28]/16" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060d28] via-transparent to-[#060d28]/60" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="max-w-2xl"
          >
            <div className="inline-flex items-center gap-2.5 rounded-full border border-[#ffe44d]/45 bg-[#ffe44d]/14 px-3.5 py-1.5">
              <img
                src="/assets/generated/polish/newcoin-token-logo.webp"
                alt="NewCoin"
                className="h-6 w-6 rounded-full object-cover ring-1 ring-[#ffe44d]/60"
              />
              <span className="np-latin text-xs font-black tracking-[0.16em] text-[#ffe44d]">
                NEWCOIN · {isEn ? 'ECOSYSTEM ARCHITECTURE' : '生态机制规划'}
              </span>
            </div>

            <h1 className="mt-5 text-5xl font-black leading-[1.04] tracking-tight sm:text-7xl">
              {isEn ? (
                <>
                  FUN THAT GOES
                  <br />
                  <span className="np-hero-gradient-latin">BEYOND ONE MATCH.</span>
                </>
              ) : (
                <>
                  让好玩，
                  <br />
                  <span className="np-hero-gradient-latin">不止于这一局。</span>
                </>
              )}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-blue-100/85 sm:text-lg">
              {isEn
                ? 'From a quick arcade round to a custom mood anthem and a global community. NewCoin bridges transparent in-app utility and long-term ecosystem design.'
                : '从一局游戏，到一首战歌，再到与你同频的人。NewCoin 连接 NewPlay 的消费场景与生态机制，让好玩在更多地方发生。'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <ActionButton variant="arcade" tone="yellow" size="lg" href="#nc-mechanism">
                {isEn ? 'Explore Dual-Track Design' : '探索双轨机制'}
              </ActionButton>
              <ActionButton variant="cyber" tone="mint" size="lg" href="#nc-roles">
                {isEn ? 'See Your Role' : '看看三大角色'}
              </ActionButton>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Dual-Track Mechanism (Points vs Token) */}
      <section id="nc-mechanism" className="relative py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-extrabold tracking-widest text-[#0be08b]">
                {isEn ? 'TWO CLEAR TRACKS · ONE NEWPLAY WORLD' : '两种角色 · 同一个 NewPlay 世界'}
              </p>
              <h2 className="mt-2 text-3xl font-black sm:text-5xl">
                {isEn ? 'Clear Boundaries by Design.' : '体验与生态，各有清楚的路径。'}
              </h2>
            </div>
            <p className="max-w-md text-sm text-blue-200/80">
              {isEn
                ? 'NewCoin is never a blurred balance. In-platform NC Points and Ecosystem Token serve distinct roles.'
                : 'NewCoin 不是一个混在一起的余额。消费积分与流通 Token 各自承接不同用途、独立记账。'}
            </p>
          </div>

          <div className="mt-10 grid items-stretch gap-6 lg:grid-cols-[1fr_auto_1fr]">
            {tracks.map((tr, i) => (
              <div key={tr.id} className="contents">
                <TiltCard
                  maxTilt={3.5}
                  className={`flex flex-col justify-between rounded-[28px] border-2 p-7 shadow-[0_24px_65px_rgba(2,7,25,0.55)] ${
                    i === 0
                      ? 'border-[#234bff]/55 bg-gradient-to-br from-[#122463] to-[#0b153c]'
                      : 'border-[#0be08b]/50 bg-gradient-to-br from-[#0b3347] to-[#091932]'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-4">
                      <div
                        className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border-2 shadow-[0_10px_28px_rgba(0,0,0,0.45)] ${
                          i === 0 ? 'border-[#59d2ff]/60' : 'border-[#ffe44d]/65'
                        }`}
                      >
                        <img
                          src={tr.logo}
                          alt={tr.title}
                          className="h-full w-full scale-110 object-cover"
                        />
                      </div>
                      <div>
                        <span className="text-[11px] font-bold text-blue-200/75">{tr.badge}</span>
                        <h3 className="text-2xl font-black text-white">{tr.title}</h3>
                      </div>
                    </div>

                    <p className="mt-5 text-lg font-extrabold leading-snug text-[#ffe44d]">
                      {tr.headline}
                    </p>

                    <ul className="mt-6 space-y-4">
                      {tr.items.map((item) => (
                        <li key={item.name} className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sm font-black text-[#a8f5d5]">
                            {item.icon}
                          </span>
                          <div>
                            <b className="block text-sm font-black text-white">{item.name}</b>
                            <p className="mt-0.5 text-xs leading-relaxed text-blue-200/80">
                              {item.desc}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7 border-t border-white/12 pt-5">
                    <ActionButton
                      variant="cyber"
                      tone={i === 0 ? 'yellow' : 'mint'}
                      size="sm"
                      href={tr.ctaHref}
                    >
                      {tr.ctaLabel}
                    </ActionButton>
                  </div>
                </TiltCard>

                {i === 0 && (
                  <div className="flex items-center justify-center">
                    <span className="np-latin rounded-2xl border border-[#ffe44d]/45 bg-[#ffe44d]/15 px-4 py-2 text-xs font-black tracking-widest text-[#ffe44d]">
                      {isEn ? 'SEPARATE ≠' : '各司其职 ≠'}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>

          <p className="mt-5 text-center text-xs text-blue-200/65">
            {isEn
              ? 'Points do not automatically equal Token and do not constitute open conversion, withdrawal, or yield promises.'
              : '两种机制分别记录与说明。消费积分不自动等于 Token，本页不提供 Token 购买、兑换、提现或收益承诺。'}
          </p>
        </div>
      </section>

      {/* Interactive Demo NC Scenario Simulator */}
      <section className="relative py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 rounded-[30px] border-2 border-[#ffe44d]/35 bg-gradient-to-br from-[#101c52] to-[#081134] p-6 sm:p-10 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <span className="np-latin inline-flex items-center gap-1.5 rounded-full bg-[#ffe44d]/16 px-3 py-1 text-[11px] font-black text-[#ffe44d]">
                <Sparkles className="h-3.5 w-3.5" />
                {isEn ? 'INTERACTIVE DEMO NC ESTIMATOR' : '互动示例：我的玩法与创作消耗估算'}
              </span>
              <h3 className="mt-3 text-3xl font-black sm:text-4xl">
                {isEn ? 'Plan a Play + Create Session' : '算一算你的趣味体验组合'}
              </h3>
              <p className="mt-2 text-sm text-blue-200/80">
                {isEn
                  ? 'Slide to preview how transparent Demo NC quotes add up across arcade passes, mood music, and style lab.'
                  : '拖动滑块预览游戏、心情音乐与造型创作的示例 NC 消耗结构（仅供体验流程示意，非正式定价）。'}
              </p>

              <div className="mt-6 space-y-4">
                {[
                  {
                    label: isEn ? 'Arcade Sessions (4 NC each)' : '游戏体验场次（4 示例NC / 次）',
                    val: simGames,
                    set: setSimGames,
                    max: 10,
                  },
                  {
                    label: isEn ? 'Mood Music Tracks (8 NC each)' : '心情战歌创作（8 示例NC / 首）',
                    val: simMusic,
                    set: setSimMusic,
                    max: 8,
                  },
                  {
                    label: isEn ? 'Plai Style Looks (12 NC each)' : '普莱造型定制（12 示例NC / 套）',
                    val: simLooks,
                    set: setSimLooks,
                    max: 6,
                  },
                ].map((row) => (
                  <div key={row.label}>
                    <div className="flex justify-between text-xs font-bold text-blue-100">
                      <span>{row.label}</span>
                      <span className="np-latin text-[#ffe44d]">{row.val}x</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={row.max}
                      value={row.val}
                      onChange={(e) => {
                        arcadeAudio.playClick();
                        row.set(Number(e.target.value));
                      }}
                      className="mt-1.5 w-full accent-[#0be08b]"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-3xl border border-white/14 bg-[#060e2a] p-8 text-center">
              <Compass className="h-9 w-9 text-[#0be08b]" />
              <span className="mt-3 text-xs font-bold text-blue-200/75">
                {isEn ? 'ESTIMATED SESSION DEMO QUOTE' : '本组合示例预估消耗'}
              </span>
              <strong data-nc-sim-total className="np-latin mt-2 text-6xl font-black text-[#ffe44d]">
                {simTotal}
              </strong>
              <span className="np-latin text-xs font-black tracking-widest text-[#a8f5d5]">
                {isEn ? 'DEMO NC POINTS' : '示例 NC 积分'}
              </span>
              <div className="mt-6">
                <ActionButton variant="arcade" tone="mint" size="md" href="/studio/">
                  {isEn ? 'Test Live in Studio' : '去工作室试算实操'}
                </ActionButton>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 3-Role Switcher */}
      <section id="nc-roles" className="relative pb-24 pt-12 sm:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-extrabold tracking-widest text-[#ffe44d]">
                {isEn ? 'BUILT FOR EVERY KIND OF PASSION' : '随着产品与生态推进'}
              </p>
              <h2 className="mt-2 text-3xl font-black sm:text-5xl">
                {isEn ? 'Where Do You Jump In?' : '让不同的热爱，在同一个世界相遇。'}
              </h2>
            </div>

            <div className="flex flex-wrap gap-2 rounded-2xl border border-white/14 bg-[#0b163d] p-1.5">
              {roles.map((r, idx) => {
                const Icon = r.icon;
                const active = idx === roleIdx;
                return (
                  <button
                    key={r.name}
                    type="button"
                    data-nc-role-tab={idx}
                    onClick={() => {
                      arcadeAudio.playClick();
                      setRoleIdx(idx);
                    }}
                    className={`relative flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-black transition ${
                      active ? 'text-[#051030]' : 'text-blue-100/80 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="nc-role-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-[#ffe44d]"
                      />
                    )}
                    <Icon className="relative z-10 h-4 w-4" />
                    <span className="relative z-10">{r.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={roleIdx + (isEn ? 'en' : 'zh')}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28 }}
              className="mt-8 grid items-center gap-8 overflow-hidden rounded-[30px] border border-white/14 bg-gradient-to-br from-[#0e1b4d] to-[#081134] p-6 sm:p-10 lg:grid-cols-[1fr_1.05fr]"
            >
              <div>
                <span className="np-latin rounded-full border border-[#0be08b]/40 bg-[#0be08b]/12 px-3 py-1 text-[11px] font-black text-[#a8f5d5]">
                  {activeRole.tag}
                </span>
                <h3 className="mt-4 text-3xl font-black leading-tight sm:text-4xl">
                  {activeRole.title}
                </h3>
                <p className="mt-4 text-sm leading-relaxed text-blue-100/85 sm:text-base">
                  {activeRole.copy}
                </p>
                <div className="mt-7">
                  <ActionButton variant="arcade" tone="yellow" size="md" href={activeRole.href}>
                    {activeRole.cta}
                  </ActionButton>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-white/14 bg-[#060e2a]">
                <img
                  src={activeRole.image}
                  alt={activeRole.name}
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}
