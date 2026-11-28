import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Music,
  Palette,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Wand2,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLink } from '../router/RouterContext';
import { arcadeAudio } from '../utils/arcadeAudio';
import { ActionButton } from '../components/ActionButton';
import { TiltCard } from '../components/TiltCard';

type Scene = 'music' | 'fashion';
type FlowState = 'idle' | 'quoted' | 'generating' | 'done' | 'error';

interface LedgerEntry {
  id: number;
  text: string;
  delta: string;
}

const NC_TOKEN_LOGO = '/assets/generated/polish/newcoin-token-logo.webp';

const STYLE_LOOKS = [
  {
    id: 'cobalt',
    nameZh: '电光武士潮服',
    nameEn: 'Cyber Cobalt Armor',
    accent: '#234bff',
    img: '/assets/generated/hero-samurai-plai-poster.webp',
  },
  {
    id: 'mint',
    nameZh: '霓虹薄荷冲锋衣',
    nameEn: 'Neon Mint Streetwear',
    accent: '#0be08b',
    img: '/assets/brand/studio-fashion.webp',
  },
  {
    id: 'gold',
    nameZh: '多巴胺星芒派对装',
    nameEn: 'Dopamine Gold Party Fit',
    accent: '#ffe44d',
    img: '/assets/generated/deck-studio.webp',
  },
  {
    id: 'violet',
    nameZh: '电竞黑桃牌手造型',
    nameEn: 'Esports Ace Shades',
    accent: '#c084fc',
    img: '/assets/generated/deck-poker.webp',
  },
];

const MUSIC_PRESETS = {
  zh: [
    '给今天的小小胜利，配一首轻快的薄荷电子战歌',
    '深夜躺平守夜专属 Lo-Fi 节奏，带一点星光感',
    '和朋友开黑连胜的高燃赛博合成器 BGM',
  ],
  en: [
    'An upbeat neon-mint electro anthem for today\'s little victory',
    'Cozy midnight lo-fi synth groove with sparkling stardust vibes',
    'High-energy cyberpunk arcade soundtrack for a winning streak',
  ],
};

const FASHION_PRESETS = {
  zh: [
    '电光钴蓝机能夹克 + 荧光黄潮鞋，街头未来感拉满',
    '霓虹薄荷透明风衣 + 发光耳机，轻盈多巴胺配色',
    '赛博紫反光墨镜 + 潮流卫衣，电竞派对焦点造型',
  ],
  en: [
    'Electric cobalt tech bomber + dopamine yellow kicks, future streetwear',
    'Translucent neon-mint windbreaker + glowing studio headphones',
    'Cyber-violet mirror shades + oversized hoodie for arena spotlight',
  ],
};

export function StudioPage() {
  const { lang, isEn } = useLanguage();
  const [scene, setScene] = useState<Scene>('music');
  const [prompt, setPrompt] = useState(() => MUSIC_PRESETS[lang][0]);
  const [flow, setFlow] = useState<FlowState>('idle');
  const [statusMsg, setStatusMsg] = useState('');
  const [balance, setBalance] = useState(40);
  const [reserved, setReserved] = useState(0);
  const [lookIdx, setLookIdx] = useState(0);
  const [playingTrack, setPlayingTrack] = useState(false);
  const [ledger, setLedger] = useState<LedgerEntry[]>([
    {
      id: 1,
      text: isEn ? 'Welcome Studio Credit' : '新用户创作初始额度',
      delta: '+40 NC',
    },
  ]);

  const melodyTimerRef = useRef<number | null>(null);
  const genTimerRef = useRef<number | null>(null);
  const price = scene === 'music' ? 8 : 12;

  useEffect(() => {
    setPrompt(scene === 'music' ? MUSIC_PRESETS[lang][0] : FASHION_PRESETS[lang][0]);
    setFlow('idle');
    setStatusMsg('');
    stopTrack();
  }, [scene, lang]);

  useEffect(() => {
    return () => {
      if (melodyTimerRef.current) window.clearInterval(melodyTimerRef.current);
      if (genTimerRef.current) window.clearTimeout(genTimerRef.current);
    };
  }, []);

  function stopTrack() {
    if (melodyTimerRef.current) {
      window.clearInterval(melodyTimerRef.current);
      melodyTimerRef.current = null;
    }
    setPlayingTrack(false);
  }

  function togglePlayTrack() {
    if (playingTrack) {
      stopTrack();
      return;
    }
    setPlayingTrack(true);
    let step = 0;
    const scale = [2, 4, 8, 16, 8, 32, 16, 64];
    arcadeAudio.playMerge(scale[0]);
    melodyTimerRef.current = window.setInterval(() => {
      step += 1;
      arcadeAudio.playMerge(scale[step % scale.length]);
      if (step >= 15) {
        stopTrack();
      }
    }, 290);
  }

  function handleQuote() {
    arcadeAudio.playClick();
    if (!prompt.trim()) {
      setFlow('error');
      setStatusMsg(isEn ? 'Enter a mood or style spark first!' : '先写一句你的心情或造型灵感吧！');
      return;
    }
    if (balance < price) {
      setFlow('error');
      arcadeAudio.playFail();
      setStatusMsg(
        isEn
          ? `Insufficient NC balance (${balance} < ${price} NC). Top up your preview credits below.`
          : `当前 NC 余额不足（${balance} < ${price} NC），可在下方补充创作额度。`
      );
      return;
    }
    setFlow('quoted');
    setStatusMsg(
      isEn
        ? `Quote locked: ${price} NC will be reserved upon confirmation and settled once your creation finishes.`
        : `报价已确认：点击确认后将预占 ${price} NC，作品生成完成后自动结算。`
    );
  }

  function handleConfirm() {
    if (balance < price) {
      handleQuote();
      return;
    }
    arcadeAudio.playClick();
    setFlow('generating');
    setBalance((b) => b - price);
    setReserved(price);
    setStatusMsg(
      isEn
        ? 'PLAI Agent is tuning frequencies and crafting your track...'
        : '普莱 AI Agent 正在调频创作你的专属作品...'
    );

    genTimerRef.current = window.setTimeout(() => {
      setReserved(0);
      setFlow('done');
      arcadeAudio.playWin();
      if (scene === 'fashion') {
        setLookIdx((i) => (i + 1) % STYLE_LOOKS.length);
      }
      setLedger((prev) => [
        {
          id: Date.now(),
          text:
            scene === 'music'
              ? isEn
                ? 'Mood Anthem Synthesis'
                : '心情战歌创作'
              : isEn
              ? 'Plai Style Look Remix'
              : '普莱潮流造型生成',
          delta: `-${price} NC`,
        },
        ...prev,
      ]);
      setStatusMsg(
        scene === 'music'
          ? isEn
            ? 'Your mood anthem is ready! Hit Play below to audition the live synth.'
            : '你的专属心情战歌已生成！点击下方「播放作品」即可实时试听！'
          : isEn
          ? 'Fresh Plai streetwear look unlocked! Tap swatches to remix more palettes.'
          : '全新普莱潮流造型已解锁！点击色卡可继续自由混搭！'
      );
    }, 900);
  }

  function resetAccount() {
    arcadeAudio.playCoin();
    stopTrack();
    setBalance(40);
    setReserved(0);
    setFlow('idle');
    setStatusMsg(isEn ? 'Studio balance refreshed to 40 NC.' : '账户额度已刷新为 40 NC。');
    setLedger([
      {
        id: Date.now(),
        text: isEn ? 'Refreshed Studio Credits' : '补充创作额度',
        delta: '+40 NC',
      },
    ]);
  }

  const activeLook = STYLE_LOOKS[lookIdx];

  return (
    <div className="min-h-screen bg-[#060d26] text-white">
      {/* Sub-header Bar with 3D NC Token Logo */}
      <div className="sticky top-16 z-40 border-b border-white/10 bg-[#060e2a]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6 lg:px-8">
          <AppLink
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-extrabold text-blue-100 transition hover:border-[#ffe44d] hover:text-[#ffe44d]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isEn ? 'Home' : '返回首页'}</span>
          </AppLink>
          <span className="np-latin text-xs font-black tracking-widest text-[#a8f5d5]">
            PLAI AI AGENT · STUDIO
          </span>
          <a
            href="#studio-ledger"
            className="np-latin inline-flex items-center gap-2 rounded-xl border border-[#ffe44d]/45 bg-[#ffe44d]/14 px-3 py-1 text-xs font-black text-[#ffe44d]"
          >
            <img
              src={NC_TOKEN_LOGO}
              alt="NC"
              className="h-5 w-5 rounded-full object-cover ring-1 ring-[#ffe44d]/60"
            />
            <span data-studio-balance>{balance}</span> NC
          </a>
        </div>
      </div>

      {/* Looping Video Hero */}
      <section className="relative overflow-hidden pb-14 pt-12 sm:pb-20 sm:pt-16">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <video
            autoPlay
            muted
            loop
            playsInline
            poster="/assets/generated/pages/studio-ai-hero.webp"
            className="h-full w-full object-cover object-center opacity-75"
          >
            <source src="/assets/generated/pages/studio-ai-loop.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-r from-[#060d26] via-[#060d26]/92 via-42% to-[#060d26]/18" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060d26] via-transparent to-[#060d26]/60" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl"
          >
            <span className="np-latin inline-flex items-center gap-2 rounded-full border border-[#c6b8ff]/50 bg-[#c6b8ff]/16 px-3.5 py-1 text-xs font-black tracking-[0.18em] text-[#e4dcff]">
              <Sparkles className="h-3.5 w-3.5 text-[#ffe44d]" />
              {isEn ? 'PLAI AI AGENT · CREATIVE STUDIO' : '普莱 AI Agent · 创作工作室'}
            </span>

            <h1 className="mt-5 text-5xl font-black leading-[1.04] tracking-tight sm:text-7xl">
              {isEn ? (
                <>
                  TURN YOUR MOOD
                  <br />
                  <span className="np-hero-gradient-latin">INTO ART & SOUND.</span>
                </>
              ) : (
                <>
                  让你的心情，
                  <br />
                  <span className="np-hero-gradient-latin">有自己的作品。</span>
                </>
              )}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-blue-100/85 sm:text-lg">
              {isEn
                ? 'Start with a single spark. Co-create signature mood anthems and streetwear Plai looks powered by Plai AI Agent and transparent NC settlement.'
                : '从一句灵感开始，和普莱共创专属心情战歌与潮流造型。所见即所得的透明 NC 计费与实时声波试听，让每次表达都有回响。'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <ActionButton variant="arcade" tone="yellow" size="lg" href="#studio-console">
                {isEn ? 'Launch Creative Deck' : '立即开启创作台'}
              </ActionButton>
              <ActionButton variant="cyber" tone="mint" size="lg" href="/newcoin/">
                {isEn ? 'Explore NewCoin' : '了解 NewCoin 生态'}
              </ActionButton>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Main Interactive Studio Deck */}
      <section id="studio-console" className="relative py-10 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:px-8">
          {/* Left Interactive Prompt & Quote Console */}
          <div className="rounded-[30px] border-2 border-[#234bff]/50 bg-gradient-to-br from-[#0e1a4a] via-[#101c52] to-[#091236] p-6 shadow-[0_26px_80px_rgba(3,9,32,0.7)] sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="np-latin text-xs font-black tracking-widest text-[#0be08b]">
                {isEn ? 'PLAI AI CREATIVE DECK' : '普莱 AI 创作控制台'}
              </span>
              <span className="np-latin inline-flex items-center gap-1.5 rounded-full border border-[#0be08b]/40 bg-[#0be08b]/12 px-3 py-1 text-[11px] font-black text-[#a8f5d5]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#0be08b]" />
                {isEn ? 'ENGINE ONLINE' : 'AI 引擎就绪'}
              </span>
            </div>

            {/* Scene Tabs */}
            <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl border border-white/12 bg-[#060e2a] p-1.5">
              {(
                [
                  { id: 'music', icon: Music, zh: '心情音乐', en: 'Mood Music' },
                  { id: 'fashion', icon: Palette, zh: '普莱造型', en: 'Plai Style' },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = scene === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-studio-scene={tab.id}
                    onClick={() => {
                      arcadeAudio.playClick();
                      setScene(tab.id);
                    }}
                    className={`relative flex cursor-pointer items-center justify-center gap-2 rounded-xl py-3 text-sm font-black transition ${
                      active ? 'text-[#051030]' : 'text-blue-100/80 hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="studio-scene-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-[#ffe44d]"
                      />
                    )}
                    <Icon className="relative z-10 h-4 w-4" />
                    <span className="relative z-10">{isEn ? tab.en : tab.zh}</span>
                  </button>
                );
              })}
            </div>

            {/* Prompt Input + Quick Vibe Presets */}
            <div className="mt-6">
              <label htmlFor="studio-prompt" className="block text-sm font-black text-white">
                {isEn ? 'What vibe are we creating today?' : '这次想表达什么灵感？'}
              </label>
              <textarea
                id="studio-prompt"
                rows={3}
                maxLength={240}
                value={prompt}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  if (flow !== 'idle') setFlow('idle');
                }}
                className="mt-2.5 w-full rounded-2xl border border-white/18 bg-[#071030] p-4 text-sm font-semibold text-white placeholder:text-blue-200/45 focus:border-[#0be08b] focus:outline-none"
              />

              <div className="mt-3 flex flex-wrap gap-2">
                {(scene === 'music' ? MUSIC_PRESETS[lang] : FASHION_PRESETS[lang]).map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      arcadeAudio.playClick();
                      setPrompt(preset);
                      setFlow('idle');
                    }}
                    className="cursor-pointer rounded-xl border border-white/14 bg-white/[0.05] px-3 py-1.5 text-left text-[11px] font-bold text-blue-100 transition hover:border-[#0be08b] hover:text-[#a8f5d5]"
                  >
                    ✦ {preset.slice(0, isEn ? 32 : 16)}...
                  </button>
                ))}
              </div>
            </div>

            {/* Transparent Quote Bar with 3D NC Token Logo */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ffe44d]/35 bg-[#071030]/90 px-4 py-3.5">
              <span className="text-xs font-bold text-blue-200/80">
                {isEn
                  ? 'Prompt → Instant Quote → Confirm → Live Output'
                  : '输入灵感 → 透明报价 → 确认预占 → 即刻生成作品'}
              </span>
              <div className="flex items-center gap-2">
                <img
                  src={NC_TOKEN_LOGO}
                  alt="NewCoin"
                  className="h-7 w-7 rounded-full object-cover ring-2 ring-[#ffe44d]/60"
                />
                <strong className="np-latin text-2xl font-black text-[#ffe44d]">
                  {price} NC
                </strong>
              </div>
            </div>

            {/* Live Status Box */}
            <div
              data-studio-status
              aria-live="polite"
              className={`mt-5 rounded-2xl border p-4 text-sm font-bold leading-relaxed ${
                flow === 'done'
                  ? 'border-[#0be08b]/50 bg-[#0be08b]/14 text-[#a8f5d5]'
                  : flow === 'error'
                  ? 'border-[#ff7aa8]/50 bg-[#ff7aa8]/14 text-[#ffc2d6]'
                  : 'border-white/12 bg-white/[0.04] text-blue-100'
              }`}
            >
              {statusMsg ||
                (isEn
                  ? 'Describe your mood or look, check the transparent NC quote, then launch creation.'
                  : '写下你的想法，获取透明 NC 报价后即可一键开启创作。')}
            </div>

            {/* Action Buttons */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {flow === 'quoted' ? (
                <>
                  <ActionButton
                    variant="arcade"
                    tone="mint"
                    size="md"
                    showArrow={false}
                    onClick={handleConfirm}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Wand2 className="h-4 w-4" />
                      {isEn ? `Confirm Creation (${price} NC)` : `确认并开始创作（${price} NC）`}
                    </span>
                  </ActionButton>
                  <button
                    type="button"
                    onClick={() => {
                      setFlow('idle');
                      setStatusMsg('');
                    }}
                    className="cursor-pointer rounded-2xl border border-white/20 bg-white/8 px-4 py-2.5 text-xs font-black text-blue-100 hover:text-white"
                  >
                    {isEn ? 'Cancel' : '取消'}
                  </button>
                </>
              ) : (
                <ActionButton
                  variant="arcade"
                  tone="yellow"
                  size="md"
                  showArrow={false}
                  disabled={flow === 'generating'}
                  onClick={handleQuote}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4" />
                    {flow === 'generating'
                      ? isEn
                        ? 'Creating...'
                        : '正在创作中...'
                      : isEn
                      ? 'Get Instant Quote'
                      : '获取创作报价'}
                  </span>
                </ActionButton>
              )}

              {scene === 'music' && flow === 'done' && (
                <button
                  type="button"
                  data-studio-play
                  onClick={togglePlayTrack}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border-2 border-[#0be08b] bg-[#0be08b]/20 px-4 py-2.5 text-xs font-black text-[#a8f5d5] transition hover:bg-[#0be08b] hover:text-[#051030]"
                >
                  {playingTrack ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {playingTrack
                    ? isEn
                      ? 'Stop Track'
                      : '停止播放'
                    : isEn
                    ? 'Play Track'
                    : '播放生成作品'}
                </button>
              )}
            </div>
          </div>

          {/* Right Live Preview Stage */}
          <TiltCard
            maxTilt={4}
            className="flex flex-col justify-between overflow-hidden rounded-[30px] border border-white/14 bg-gradient-to-b from-[#13225e] to-[#081134] p-6 shadow-[0_26px_80px_rgba(3,9,32,0.65)] sm:p-8"
          >
            <div>
              <span className="np-latin text-[11px] font-black tracking-widest text-[#ffe44d]">
                {scene === 'music'
                  ? isEn
                    ? 'LIVE AUDIO SPECTRUM'
                    : '心情频率实时可视化'
                  : isEn
                  ? 'PLAI STYLE LOOKBOOK'
                  : '普莱潮玩造型预览'}
              </span>
              <h3 className="mt-1.5 text-2xl font-black text-white">
                {scene === 'music'
                  ? isEn
                    ? 'Your Inspiration Found Its Frequency.'
                    : '你的灵感，正在找到频率。'
                  : isEn
                  ? activeLook.nameEn
                  : activeLook.nameZh}
              </h3>

              <div className="relative mt-5 overflow-hidden rounded-2xl border border-white/15 bg-[#060e2a]">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={scene === 'music' ? 'music' : activeLook.id}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.03 }}
                    transition={{ duration: 0.3 }}
                    src={scene === 'music' ? '/assets/brand/studio-music.webp' : activeLook.img}
                    alt="Plai Studio Preview"
                    className="aspect-[16/11] w-full object-cover"
                  />
                </AnimatePresence>

                {scene === 'music' && (
                  <div className="absolute inset-x-4 bottom-4 flex h-12 items-end gap-1.5 rounded-xl border border-white/15 bg-[#060e2a]/85 px-4 py-2.5 backdrop-blur-md">
                    {[35, 68, 48, 92, 58, 84, 42, 76, 60, 88, 52, 70].map((h, i) => (
                      <span
                        key={i}
                        className={`flex-1 rounded-full transition-all ${
                          playingTrack ? 'np-eq-bar bg-[#0be08b]' : 'bg-[#59d2ff]/55'
                        }`}
                        style={{
                          height: `${h}%`,
                          ['--eq-delay' as string]: `${-i * 0.12}s`,
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              {scene === 'fashion' && (
                <div className="mt-4 flex flex-wrap items-center gap-2.5">
                  {STYLE_LOOKS.map((lk, idx) => (
                    <button
                      key={lk.id}
                      type="button"
                      onClick={() => {
                        arcadeAudio.playClick();
                        setLookIdx(idx);
                      }}
                      className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-black transition ${
                        idx === lookIdx
                          ? 'border-white bg-white/18 text-white'
                          : 'border-white/14 bg-white/5 text-blue-200 hover:border-white/35'
                      }`}
                    >
                      <span
                        style={{ backgroundColor: lk.accent }}
                        className="h-3.5 w-3.5 rounded-full"
                      />
                      <span>{isEn ? lk.nameEn.split(' ')[0] : lk.nameZh.slice(0, 4)}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-white/12 pt-4">
              <span className="text-xs font-semibold text-blue-200/75">
                {scene === 'music'
                  ? isEn
                    ? 'Interactive Synth Audition'
                    : '实时音频合成试听'
                  : isEn
                  ? 'Tap swatches to remix outfits'
                  : '点击色卡自由切换潮玩皮肤'}
              </span>
              {scene === 'music' && (
                <button
                  type="button"
                  onClick={togglePlayTrack}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#ffe44d] px-3.5 py-2 text-xs font-black text-[#051030]"
                >
                  {playingTrack ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  {playingTrack ? (isEn ? 'Stop' : '暂停') : isEn ? 'Audition' : '立即试听'}
                </button>
              )}
            </div>
          </TiltCard>
        </div>
      </section>

      {/* NC Account Ledger */}
      <section id="studio-ledger" className="relative pb-24 pt-10 sm:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 rounded-[30px] border border-white/14 bg-[#0b163d]/90 p-6 sm:p-10 lg:grid-cols-[0.95fr_1.05fr]">
            <div>
              <span className="np-latin text-xs font-black tracking-widest text-[#0be08b]">
                TRANSPARENCY FIRST
              </span>
              <h2 className="mt-2 text-3xl font-black sm:text-4xl">
                {isEn ? 'Crystal Clear Rules Before You Create.' : '先说清楚，再一起创造。'}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-blue-100/80">
                {isEn
                  ? 'Every creation shows an upfront NC quote before reservation and logs cleanly into your account ledger.'
                  : '每一次创作在确认前都会展示清晰的 NC 报价，预占与结算全流程记录在案，消费清晰可查。'}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <ActionButton variant="cyber" tone="mint" size="sm" href="/newcoin/">
                  {isEn ? 'Explore NewCoin Ecosystem' : '走进 NewCoin 生态机制'}
                </ActionButton>
                <button
                  type="button"
                  onClick={resetAccount}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-white/8 px-3.5 py-2 text-xs font-black text-blue-100 hover:border-[#ffe44d] hover:text-[#ffe44d]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {isEn ? 'Refresh 40 NC' : '重置 40 NC 额度'}
                </button>
              </div>
              <p className="mt-5 text-[11px] text-blue-200/50">
                {isEn
                  ? 'Note: Local browser preview session. No real-money charge or on-chain transfer occurs.'
                  : '注：当前为浏览器本地体验会话，不涉及真实扣款或链上资产划转。'}
              </p>
            </div>

            <div className="rounded-2xl border border-white/12 bg-[#060e2a] p-5">
              <div className="flex items-end justify-between border-b border-white/10 pb-4">
                <div>
                  <span className="text-xs font-bold text-blue-200/70">
                    {isEn ? 'ACCOUNT NC BALANCE' : '当前账户 NC 余额'}
                  </span>
                  <div className="mt-2 flex items-center gap-3">
                    <img
                      src={NC_TOKEN_LOGO}
                      alt="NC Token"
                      className="h-12 w-12 rounded-2xl object-cover ring-2 ring-[#ffe44d]/55"
                    />
                    <div className="flex items-baseline gap-2">
                      <strong className="np-latin text-5xl font-black text-[#ffe44d]">{balance}</strong>
                      <span className="np-latin text-base font-black text-blue-100">NC</span>
                    </div>
                  </div>
                </div>
                <span className="np-latin rounded-xl border border-white/12 bg-white/5 px-3 py-1.5 text-xs font-bold text-blue-200">
                  {isEn ? `Reserved: ${reserved} NC` : `预占：${reserved} NC`}
                </span>
              </div>

              <div className="mt-4">
                <span className="text-xs font-black tracking-wider text-[#a8f5d5]">
                  {isEn ? 'NC LEDGER' : '实时积分流水'}
                </span>
                <ul className="mt-3 max-h-44 space-y-2 overflow-y-auto pr-1 text-xs">
                  {ledger.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border border-white/8 bg-white/[0.03] px-3.5 py-2.5"
                    >
                      <span className="font-semibold text-blue-100">{item.text}</span>
                      <b
                        className={`np-latin font-black ${
                          item.delta.startsWith('+') ? 'text-[#0be08b]' : 'text-[#ffe44d]'
                        }`}
                      >
                        {item.delta}
                      </b>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
