import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckSquare,
  Copy,
  Download,
  Sparkles,
  Square,
} from 'lucide-react';
import { getSiteContent } from '../data/content';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLink } from '../router/RouterContext';
import { arcadeAudio } from '../utils/arcadeAudio';
import { ActionButton } from '../components/ActionButton';
import { TiltCard } from '../components/TiltCard';

type CoopRoleKey = 'game' | 'creator' | 'tech' | 'payment';

interface CoopTrack {
  key: CoopRoleKey;
  num: string;
  accent: string;
  image: string;
  tagZh: string;
  tagEn: string;
  nameZh: string;
  nameEn: string;
  headingZh: string;
  headingEn: string;
  introZh: string;
  introEn: string;
  materialsZh: string[];
  materialsEn: string[];
}

const COOP_TRACKS: CoopTrack[] = [
  {
    key: 'game',
    num: '01',
    accent: '#ffe44d',
    image: '/assets/generated/polish/coop-card-game.webp',
    tagZh: 'ARCADE & WEB3',
    tagEn: 'ARCADE & WEB3',
    nameZh: '游戏开发者',
    nameEn: 'Game Developers',
    headingZh: '让好游戏，遇见新玩家。',
    headingEn: 'Bring Great Games to New Players.',
    introZh: '从可玩的演示开始，讨论内容适配、平台接入与持续联合运营。',
    introEn: 'Start with a playable build to align onboarding, platform fit, and live-ops growth.',
    materialsZh: ['玩法说明与可玩演示', '设备与语言适配情况', '内容版权与授权范围', '测试与运营安排'],
    materialsEn: ['Gameplay pitch & playable demo', 'Device & localization readiness', 'IP ownership & licensing scope', 'QA testing & live-ops schedule'],
  },
  {
    key: 'creator',
    num: '02',
    accent: '#0be08b',
    image: '/assets/generated/polish/coop-card-creator.webp',
    tagZh: 'MUSIC · IP · DRAMA',
    tagEn: 'MUSIC · IP · DRAMA',
    nameZh: '内容创作者',
    nameEn: 'Content Creators',
    headingZh: '让你的作品，遇见同好。',
    headingEn: 'Connect Your Creations With Kindred Fans.',
    introZh: '从一个作品样例开始，讨论音乐、潮玩视觉、短剧共创与发布排期。',
    introEn: 'Begin with a signature sample to map co-creation drops, rights, and community launches.',
    materialsZh: ['代表作品与内容方向', '创作排期与交付形式', '作品版权与授权范围', '目标受众与发布渠道'],
    materialsEn: ['Signature portfolio & creative focus', 'Production timeline & deliverables', 'Copyright & usage permissions', 'Target audience & distribution channels'],
  },
  {
    key: 'tech',
    num: '03',
    accent: '#59d2ff',
    image: '/assets/generated/polish/coop-card-tech.webp',
    tagZh: 'AI AGENT & INFRA',
    tagEn: 'AI AGENT & INFRA',
    nameZh: '技术伙伴',
    nameEn: 'Tech Partners',
    headingZh: '把技术，变成好玩的体验。',
    headingEn: 'Turn Frontier Tech Into Playful Magic.',
    introZh: '从可验证的功能原型出发，一起对齐 AI Agent、渲染、接口与安全测试。',
    introEn: 'Start from verifiable prototypes to scope AI Agent APIs, rendering, security, and integration.',
    materialsZh: ['技术方案与功能演示', '接口与集成说明', '数据范围与安全要求', '测试环境与支持安排'],
    materialsEn: ['Architecture overview & live demo', 'API & SDK integration specs', 'Data boundaries & security standards', 'Sandbox & engineering support'],
  },
  {
    key: 'payment',
    num: '04',
    accent: '#c084fc',
    image: '/assets/generated/polish/coop-card-payment.webp',
    tagZh: 'NEWPAY GLOBAL',
    tagEn: 'NEWPAY GLOBAL',
    nameZh: '支付伙伴',
    nameEn: 'Payment Partners',
    headingZh: '一起探索 NewPay 合作。',
    headingEn: 'Co-Build Seamless NewPay Rails.',
    introZh: '梳理支持地区、合规资质、通道与结算能力，明确业务和数据边界。',
    introEn: 'Map supported regions, licensing compliance, settlement rails, and risk-control boundaries.',
    materialsZh: ['支持地区与服务资质', '通道与结算说明', '接口文档与测试环境', '数据边界与风控安排'],
    materialsEn: ['Supported regions & licenses', 'Payment rails & settlement terms', 'API documentation & sandbox', 'Data privacy & risk-control framework'],
  },
];

const STAGES_ZH = ['有想法，准备探索', '已有样例，准备讨论', '已具备方案，准备验证'];
const STAGES_EN = ['Early concept, exploring fit', 'Working sample ready to discuss', 'Full proposal ready to validate'];

export function CooperationPage() {
  const { lang, isEn } = useLanguage();
  const { ecosystemCorePartners, ecosystemDirectionPartners } = getSiteContent(lang);
  const allPartners = [...ecosystemCorePartners, ...ecosystemDirectionPartners];

  const [activeKey, setActiveKey] = useState<CoopRoleKey>(() => {
    if (typeof window === 'undefined') return 'game';
    const param = new URLSearchParams(window.location.search).get('role');
    if (param === 'game' || param === 'creator' || param === 'tech' || param === 'payment') {
      return param;
    }
    return 'game';
  });
  const [stageIdx, setStageIdx] = useState(0);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [generatedText, setGeneratedText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const track = COOP_TRACKS.find((t) => t.key === activeKey) ?? COOP_TRACKS[0];
  const materials = isEn ? track.materialsEn : track.materialsZh;
  const stages = isEn ? STAGES_EN : STAGES_ZH;

  useEffect(() => {
    setChecked({});
    setGeneratedText(null);
  }, [activeKey, lang]);

  function selectRole(k: CoopRoleKey) {
    arcadeAudio.playClick();
    setActiveKey(k);
    try {
      const u = new URL(window.location.href);
      u.searchParams.set('role', k);
      window.history.replaceState({}, '', u.toString());
    } catch {
      // ignore
    }
  }

  function toggleMat(label: string) {
    arcadeAudio.playClick();
    setChecked((prev) => ({ ...prev, [label]: !prev[label] }));
    setGeneratedText(null);
  }

  const readyCount = materials.filter((m) => checked[m]).length;
  const readinessPct = Math.round((readyCount / materials.length) * 100);

  function generateChecklist() {
    arcadeAudio.playMatch(2);
    const title = isEn ? track.nameEn : track.nameZh;
    const stageLabel = stages[stageIdx];
    const lines = [
      `NewPlay Cooperation Brief · ${title}`,
      `${isEn ? 'Current Stage' : '当前阶段'}: ${stageLabel}`,
      `${isEn ? 'Readiness' : '准备度'}: ${readinessPct}%`,
      '',
      ...materials.map((m) => `${checked[m] ? '[✓]' : '[ ]'} ${m}`),
    ];
    setGeneratedText(lines.join('\n'));
  }

  function copyChecklist() {
    if (!generatedText) return;
    navigator.clipboard?.writeText(generatedText).catch(() => {});
    arcadeAudio.playClick();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  function downloadChecklist() {
    if (!generatedText) return;
    const blob = new Blob([generatedText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `newplay-cooperation-${track.key}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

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
          <span className="np-latin text-xs font-black tracking-widest text-[#0be08b]">
            NEWPLAY · COOPERATION LAB
          </span>
          <AppLink
            href="/about/"
            className="text-xs font-extrabold text-blue-200 transition hover:text-[#ffe44d]"
          >
            {isEn ? 'About Us ↗' : '关于 NewPlay ↗'}
          </AppLink>
        </div>
      </div>

      {/* Hero + Bespoke 3D Editorial Partner Cards */}
      <section className="relative overflow-hidden pb-14 pt-12 sm:pb-20 sm:pt-16">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src="/assets/generated/pages/coop-hero-wide.webp"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = '/assets/generated/games/hub-universe-hero.webp';
            }}
            alt={isEn ? 'NewPlay Cooperation' : 'NewPlay 生态合作'}
            className="h-full w-full object-cover object-center opacity-48"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060d28] via-[#060d28]/90 via-45% to-[#060d28]/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060d28] via-transparent to-[#060d28]/60" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl"
          >
            <span className="np-latin inline-flex items-center gap-2 rounded-full border border-[#0be08b]/45 bg-[#0be08b]/14 px-3.5 py-1 text-xs font-black tracking-[0.18em] text-[#a8f5d5]">
              <Sparkles className="h-3.5 w-3.5 text-[#ffe44d]" />
              {isEn ? 'BUILD THE NEXT PLAYGROUND TOGETHER' : '把你的擅长，带到下一场好玩'}
            </span>

            <h1 className="mt-5 text-5xl font-black leading-[1.04] tracking-tight sm:text-7xl">
              {isEn ? (
                <>
                  YOU BRING THE SPARK.
                  <br />
                  <span className="text-[#ffe44d]">WE PLAY IT LIVE.</span>
                </>
              ) : (
                <>
                  你带来可能。
                  <br />
                  <span className="text-[#ffe44d]">我们一起把它玩出来。</span>
                </>
              )}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-blue-100/85 sm:text-lg">
              {isEn
                ? 'Games, content, frontier tech, and NewPay rails—pick your partnership track below and generate a tailored readiness checklist in seconds.'
                : '游戏、内容、技术与支付，每一种合作都有不同起点。选一条赛道，即刻生成属于你的合作准备清单。'}
            </p>
          </motion.div>

          {/* 4 Bespoke 3D Collectible Editorial Track Cards */}
          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {COOP_TRACKS.map((item) => {
              const active = item.key === activeKey;
              return (
                <TiltCard
                  key={item.key}
                  maxTilt={5.5}
                  className="h-full"
                >
                  <motion.button
                    type="button"
                    data-coop-tab={item.key}
                    onClick={() => selectRole(item.key)}
                    whileHover={{ y: -5 }}
                    whileTap={{ scale: 0.98 }}
                    style={
                      active
                        ? {
                            borderColor: item.accent,
                            boxShadow: `0 8px 0 #040a24, 0 20px 55px ${item.accent}40`,
                          }
                        : {
                            boxShadow: '0 6px 0 #040a24, 0 18px 40px rgba(2,6,22,0.55)',
                          }
                    }
                    className={`group relative flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-[26px] border-2 text-left transition-colors ${
                      active
                        ? 'bg-[#12225e]'
                        : 'border-white/15 bg-[#0b163e]/95 hover:border-white/40'
                    }`}
                  >
                    {/* Full-bleed Visionary 3D Collectible Visual */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#060e2a]">
                      <img
                        src={item.image}
                        alt={isEn ? item.nameEn : item.nameZh}
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0b163e] via-[#0b163e]/15 to-transparent" />
                      <span
                        style={{ backgroundColor: item.accent }}
                        className="np-latin absolute left-3.5 top-3.5 rounded-lg px-2.5 py-1 text-[11px] font-black text-[#051030] shadow-md"
                      >
                        {item.num}
                      </span>
                      {active && (
                        <span className="np-latin absolute right-3.5 top-3.5 rounded-lg border border-white/30 bg-[#051030]/80 px-2.5 py-1 text-[10px] font-black text-[#ffe44d] backdrop-blur-md">
                          {isEn ? 'SELECTED' : '当前选中'}
                        </span>
                      )}
                    </div>

                    {/* Editorial Copy Bar */}
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <span
                          style={{ color: item.accent }}
                          className="np-latin block text-[10px] font-black tracking-[0.18em]"
                        >
                          {isEn ? item.tagEn : item.tagZh}
                        </span>
                        <b className="mt-1.5 block text-xl font-black tracking-tight text-white">
                          {isEn ? item.nameEn : item.nameZh}
                        </b>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                        <span className="text-xs font-bold text-blue-200/75">
                          {active
                            ? isEn
                              ? 'Viewing track'
                              : '正在查看路径'
                            : isEn
                            ? 'Switch track'
                            : '切换赛道'}
                        </span>
                        <span
                          style={{
                            backgroundColor: active ? item.accent : 'rgba(255,255,255,0.1)',
                            color: active ? '#051030' : '#ffffff',
                          }}
                          className="flex h-8 w-8 items-center justify-center rounded-xl transition-transform group-hover:rotate-6 group-hover:scale-110"
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </span>
                      </div>
                    </div>
                  </motion.button>
                </TiltCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* Track Roadmap + Interactive Checklist Builder */}
      <section className="relative py-10 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:px-8">
          {/* Left Path & 3 Steps */}
          <div className="flex flex-col justify-between rounded-[30px] border border-white/14 bg-gradient-to-b from-[#0f1d52] to-[#081236] p-6 sm:p-9">
            <div>
              <span className="np-latin text-xs font-black tracking-widest text-[#0be08b]">
                {isEn ? 'PARTNERSHIP ROADMAP' : '合作推进路径'}
              </span>
              <h2 className="mt-2 text-3xl font-black leading-tight sm:text-4xl">
                {isEn ? track.headingEn : track.headingZh}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-blue-100/80 sm:text-base">
                {isEn ? track.introEn : track.introZh}
              </p>

              <ol className="mt-8 space-y-5">
                {(isEn
                  ? [
                      ['01', 'Align Vision & Scope', 'Clarify audience fit, creative/technical boundaries, and compliance requirements.'],
                      ['02', 'Focused Pilot Test', 'Review a playable build, sample drop, or sandbox integration together.'],
                      ['03', 'Confirm Joint Launch', 'Lock milestones, responsibilities, live-ops cadence, and co-marketing.'],
                    ]
                  : [
                      ['01', '认识彼此', '对齐目标受众、核心内容与合规/数据边界。'],
                      ['02', '小范围验证', '先看可玩演示、作品样例或沙箱联调，再定适配细节。'],
                      ['03', '明确下一步上线', '共同确认职责分工、排期交付与联合宣发节奏。'],
                    ]
                ).map(([num, title, desc]) => (
                  <li key={num} className="flex items-start gap-4">
                    <span className="np-latin flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#ffe44d]/45 bg-[#ffe44d]/15 text-sm font-black text-[#ffe44d]">
                      {num}
                    </span>
                    <div>
                      <h3 className="text-base font-black text-white">{title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-blue-200/80 sm:text-sm">
                        {desc}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <p className="mt-8 border-t border-white/10 pt-4 text-[11px] leading-relaxed text-blue-200/60">
              {isEn
                ? 'This tool builds a local preparation checklist only and does not represent formal contract acceptance.'
                : '本页为本地合作准备工具，不代表正式签约、受理或承诺；涉及支付资质与数据边界需双方正式确认。'}
            </p>
          </div>

          {/* Right Interactive Checklist Builder */}
          <div className="rounded-[30px] border-2 border-[#ffe44d]/40 bg-[#0b163d] p-6 shadow-[0_24px_75px_rgba(3,9,32,0.65)] sm:p-9">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-2xl font-black text-white">
                {isEn ? 'Build Your Prep Checklist' : '先整理一份准备清单'}
              </h3>
              <span className="np-latin rounded-xl border border-[#0be08b]/45 bg-[#0be08b]/14 px-3 py-1 text-xs font-black text-[#a8f5d5]">
                {readinessPct}% {isEn ? 'READY' : '就绪'}
              </span>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#234bff] via-[#0be08b] to-[#ffe44d] transition-all duration-300"
                style={{ width: `${readinessPct}%` }}
              />
            </div>

            <div className="mt-6">
              <label htmlFor="coop-stage" className="block text-xs font-black text-blue-200">
                {isEn ? 'CURRENT PROJECT STAGE' : '你目前的阶段'}
              </label>
              <select
                id="coop-stage"
                value={stageIdx}
                onChange={(e) => {
                  setStageIdx(Number(e.target.value));
                  setGeneratedText(null);
                }}
                className="mt-2 w-full rounded-xl border border-white/18 bg-[#060e2a] px-3.5 py-3 text-sm font-bold text-white focus:border-[#0be08b] focus:outline-none"
              >
                {stages.map((s, i) => (
                  <option key={s} value={i}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-6">
              <span className="block text-xs font-black text-blue-200">
                {isEn ? 'MATERIALS YOU ALREADY HAVE READY' : '勾选你已准备好的材料'}
              </span>
              <div className="mt-3 space-y-2.5">
                {materials.map((m) => {
                  const isOn = Boolean(checked[m]);
                  return (
                    <button
                      key={m}
                      type="button"
                      data-coop-check
                      onClick={() => toggleMat(m)}
                      className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-bold transition ${
                        isOn
                          ? 'border-[#0be08b] bg-[#0be08b]/14 text-white'
                          : 'border-white/12 bg-white/[0.03] text-blue-100 hover:border-white/30'
                      }`}
                    >
                      {isOn ? (
                        <CheckSquare className="h-5 w-5 shrink-0 text-[#0be08b]" />
                      ) : (
                        <Square className="h-5 w-5 shrink-0 text-blue-300/55" />
                      )}
                      <span>{m}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6">
              <ActionButton
                variant="arcade"
                tone="yellow"
                size="md"
                showArrow={false}
                className="w-full"
                onClick={generateChecklist}
              >
                {isEn ? 'Generate Local Checklist' : '一键生成本地准备清单'}
              </ActionButton>
            </div>

            {generatedText && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                data-coop-result
                className="mt-5 rounded-2xl border border-[#0be08b]/45 bg-[#060e2a] p-4"
              >
                <pre className="whitespace-pre-wrap font-mono text-xs leading-relaxed text-[#a8f5d5]">
                  {generatedText}
                </pre>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={copyChecklist}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0be08b] px-3.5 py-2 text-xs font-black text-[#051030]"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? (isEn ? 'Copied!' : '已复制！') : isEn ? 'Copy Text' : '复制清单'}
                  </button>
                  <button
                    type="button"
                    onClick={downloadChecklist}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-white/8 px-3.5 py-2 text-xs font-black text-white hover:border-[#ffe44d] hover:text-[#ffe44d]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {isEn ? 'Download .txt' : '下载清单'}
                  </button>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      </section>

      {/* 8-Partner Ecosystem Network */}
      <section className="relative pb-24 pt-10 sm:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-black sm:text-3xl">
            {isEn ? 'Ecosystem Network & Collaboration Directions' : '生态连接与合作方向'}
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {allPartners.map((p) => (
              <div
                key={p.title}
                className="flex flex-col justify-between rounded-2xl border border-white/12 bg-[#0d1948]/85 p-5"
              >
                <div className="flex h-11 items-center gap-2">
                  <img
                    src={p.asset}
                    alt={p.title}
                    className="max-h-9 max-w-[110px] object-contain"
                  />
                  {p.extra && (
                    <img src={p.extra} alt="" className="max-h-8 max-w-[54px] object-contain" />
                  )}
                </div>
                <div className="mt-4">
                  <b className="block text-sm font-black text-white">{p.title}</b>
                  <span className="text-xs text-blue-200/75">{p.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
