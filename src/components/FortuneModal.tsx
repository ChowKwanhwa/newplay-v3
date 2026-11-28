import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  RotateCcw,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { getFortuneData } from '../data/fortuneData';
import { useLanguage } from '../i18n/LanguageContext';
import { FortuneSharePanel } from './FortuneSharePanel';

interface FortuneModalProps {
  open: boolean;
  initialSignId?: number;
  onClose: () => void;
}

interface SavedFortune {
  signId: number;
  topicId: number;
  savedAt: string;
}

const STORAGE_KEY = 'newplay_v2_saved_fortunes';

const ELEMENT_PALETTES = {
  fire: { core: '#ff8a3d', glow: 'rgba(255, 138, 61, 0.65)', ring: '#ffe44d' },
  earth: { core: '#ffe44d', glow: 'rgba(255, 228, 77, 0.62)', ring: '#0be08b' },
  air: { core: '#0be08b', glow: 'rgba(11, 224, 139, 0.65)', ring: '#7be6ff' },
  water: { core: '#38b6ff', glow: 'rgba(56, 182, 255, 0.68)', ring: '#c6b8ff' },
} as const;

const BURST_PARTICLES = Array.from({ length: 36 }, (_, i) => {
  const angle = (Math.PI * 2 * i) / 36 + (i % 3) * 0.08;
  const radius = 140 + (i % 5) * 58;
  const colors = ['#ffe44d', '#ffa6ad', '#0be08b', '#38b6ff', '#c6b8ff', '#ffffff'];
  return {
    id: i,
    tx: Math.round(Math.cos(angle) * radius),
    ty: Math.round(Math.sin(angle) * radius),
    size: 7 + (i % 4) * 4,
    color: colors[i % colors.length],
    delay: (i % 6) * 0.025,
    rot: (i % 2 === 0 ? 1 : -1) * (180 + (i % 4) * 90),
  };
});

const INWARD_STREAMS = Array.from({ length: 18 }, (_, i) => {
  const angle = (Math.PI * 2 * i) / 18;
  return {
    id: i,
    sx: Math.round(Math.cos(angle) * 260),
    sy: Math.round(Math.sin(angle) * 210),
    deg: Math.round((angle * 180) / Math.PI),
    delay: (i % 6) * 0.09,
  };
});

function readSaved(): SavedFortune[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function FortuneModal({ open, initialSignId = 0, onClose }: FortuneModalProps) {
  const { lang, isEn } = useLanguage();
  const { signs, topics } = getFortuneData(lang);

  const [step, setStep] = useState<'select' | 'drawing' | 'result'>('select');
  const [drawPhase, setDrawPhase] = useState<'charge' | 'burst'>('charge');
  const [signId, setSignId] = useState<number>(initialSignId);
  const [topicId, setTopicId] = useState<number>(0);
  const [whisper, setWhisper] = useState('');
  const [activeFollowUp, setActiveFollowUp] = useState<number | null>(null);
  const [savedList, setSavedList] = useState<SavedFortune[]>(() => readSaved());
  const [showSavedDrawer, setShowSavedDrawer] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0 });
  const [revealKey, setRevealKey] = useState(0);

  const timersRef = useRef<number[]>([]);

  function clearDrawTimers() {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }

  useEffect(() => {
    if (!open) {
      clearDrawTimers();
      return;
    }
    setSignId(initialSignId);
    setStep('select');
    setDrawPhase('charge');
    setActiveFollowUp(null);
    setShowSavedDrawer(false);
    setShareOpen(false);
    setCopied(false);
    return () => clearDrawTimers();
  }, [open, initialSignId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (shareOpen) setShareOpen(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, shareOpen]);

  const sign = signs[signId] ?? signs[0];
  const topic = topics[topicId] ?? topics[0];
  const palette = useMemo(
    () => ELEMENT_PALETTES[sign.elementKey] ?? ELEMENT_PALETTES.fire,
    [sign.elementKey]
  );
  const isSaved = savedList.some((s) => s.signId === sign.id && s.topicId === topic.id);

  function startDraw() {
    clearDrawTimers();
    setActiveFollowUp(null);
    setCopied(false);
    setShareOpen(false);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setRevealKey((k) => k + 1);
      setStep('result');
      return;
    }
    setDrawPhase('charge');
    setStep('drawing');
    const t1 = window.setTimeout(() => {
      setDrawPhase('burst');
    }, 880);
    const t2 = window.setTimeout(() => {
      setRevealKey((k) => k + 1);
      setStep('result');
    }, 1520);
    timersRef.current = [t1, t2];
  }

  function skipDraw() {
    clearDrawTimers();
    setRevealKey((k) => k + 1);
    setStep('result');
  }

  function toggleSave() {
    if (isSaved) return;
    const next = [
      {
        signId: sign.id,
        topicId: topic.id,
        savedAt: new Date().toLocaleDateString(isEn ? 'en-US' : 'zh-CN'),
      },
      ...savedList,
    ].slice(0, 12);
    setSavedList(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota
    }
  }

  function handleCopySummary() {
    const text = isEn
      ? [
          `[Plai Zodiac Fortune · ${sign.fullName} / ${topic.name}]`,
          topic.title,
          topic.verse,
          '',
          `PLAI Theme Reading: ${topic.interpretation}`,
          `${sign.fullName} Starlight Perspective: ${sign.view}`,
          '',
          ...topic.actions.map((a) => `${a.num} ${a.heading}: ${a.detail}`),
        ].join('\n')
      : [
          `【普莱幸运签 · ${sign.fullName} / ${topic.name}】`,
          topic.title,
          topic.verse,
          '',
          `PLAI 的主题解读：${topic.interpretation}`,
          `${sign.fullName}的灵感视角：${sign.view}`,
          '',
          ...topic.actions.map((a) => `${a.num} ${a.heading}：${a.detail}`),
        ].join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  async function handleDownloadCard() {
    if (downloading) return;
    setDownloading(true);
    try {
      const res = await fetch(sign.poster);
      if (!res.ok) throw new Error('poster fetch failed');
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = isEn
        ? `Plai-Zodiac-Fortune-${sign.en}.webp`
        : `普莱星座幸运签-${sign.fullName}.webp`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1200);
    } catch {
      handleCopySummary();
    } finally {
      setDownloading(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="fortune-modal-title"
          data-lenis-prevent
          className="fixed inset-0 z-[150] flex items-center justify-center bg-[#03081B]/88 p-2.5 backdrop-blur-2xl sm:p-5"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            data-lenis-prevent
            className="relative flex max-h-[90vh] w-full max-w-[1060px] flex-col overflow-hidden rounded-[32px] border border-white/15 bg-gradient-to-b from-[#0B1437] via-[#091230] to-[#060C24] text-white shadow-[0_36px_120px_rgba(0,0,0,0.82)]"
          >
            {/* Celestial Aura Glows */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#234BFF]/30 blur-[100px]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#FFA6AD]/22 blur-[110px]"
            />

            {/* Top Modal Header Bar */}
            <div className="relative z-20 flex items-center justify-between gap-3 border-b border-white/10 bg-[#070E28]/80 px-5 py-3.5 backdrop-blur-xl sm:px-7">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/fortune/fortune-wordmark.svg"
                  alt="NewPlay"
                  className="h-5 w-auto opacity-95 sm:h-6"
                />
                <span className="h-4 w-px bg-white/15" />
                <span className="np-latin text-[11px] font-bold tracking-[0.15em] text-[#FFA6AD] sm:text-xs">
                  {isEn ? '12-ZODIAC COLLECTOR × PLAI' : '十二星座典藏 × PLAI 解读'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {step === 'result' && (
                  <button
                    type="button"
                    data-fortune-share-trigger
                    onClick={() => setShareOpen(true)}
                    aria-label={isEn ? 'Share fortune card' : '分享幸运签'}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#ffe44d]/50 bg-gradient-to-r from-[#ffe44d]/20 to-[#ffa6ad]/20 px-3 py-1.5 text-xs font-extrabold text-[#ffe44d] transition hover:border-[#ffe44d] hover:bg-[#ffe44d] hover:text-[#08102d]"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{isEn ? 'Share' : '分享'}</span>
                  </button>
                )}

                {savedList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowSavedDrawer((v) => !v)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                      showSavedDrawer
                        ? 'border-[#FFA6AD] bg-[#FFA6AD] text-[#08102D]'
                        : 'border-white/15 bg-white/6 text-white/85 hover:border-[#FFA6AD]/60 hover:text-white'
                    }`}
                  >
                    <BookmarkCheck className="h-3.5 w-3.5" />
                    <span>
                      {isEn ? `Saved (${savedList.length})` : `我的收藏 (${savedList.length})`}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label={isEn ? 'Close Plai Fortune' : '关闭普莱幸运签'}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/8 text-white transition hover:border-[#FFA6AD] hover:bg-[#FFA6AD] hover:text-[#08102D]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Saved Collection Overlay Drawer */}
            <AnimatePresence>
              {showSavedDrawer && (
                <motion.div
                  initial={{ opacity: 0, y: -12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  className="relative z-20 border-b border-white/12 bg-[#0D1A47]/95 px-5 py-4 backdrop-blur-xl sm:px-7"
                >
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#FFA6AD]">
                      {isEn ? 'Saved Zodiac Fortune Cards' : '已收藏的十二星座幸运签'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSavedDrawer(false)}
                      className="cursor-pointer text-xs text-white/60 hover:text-white"
                    >
                      {isEn ? 'Collapse' : '收起'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {savedList.map((item, idx) => {
                      const s = signs[item.signId] ?? signs[0];
                      const t = topics[item.topicId] ?? topics[0];
                      return (
                        <button
                          key={`${item.signId}-${item.topicId}-${idx}`}
                          type="button"
                          onClick={() => {
                            setSignId(item.signId);
                            setTopicId(item.topicId);
                            setShowSavedDrawer(false);
                            setStep('result');
                          }}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-[#FFA6AD] hover:bg-white/14"
                        >
                          <img src={s.icon} alt="" className="h-4 w-4 brightness-0 invert" />
                          <span>{s.fullName}</span>
                          <span className="text-white/40">·</span>
                          <span className="text-[#FFA6AD]">{t.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Scrollable Content Stage */}
            <div
              data-lenis-prevent
              data-fortune-scroll
              className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain touch-pan-y"
            >
              <AnimatePresence mode="wait">
                {/* STEP 1: 12-ZODIAC ASTROLABE PICKER */}
                {step === 'select' && (
                  <motion.div
                    key="select"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.25 }}
                  >
                    <div className="relative overflow-hidden border-b border-white/10 bg-[#081234]">
                      <img
                        src="/assets/fortune/fortune-hero.webp"
                        alt={isEn ? 'Plai 3D Zodiac Astrolabe' : '普莱幸运签 3D 星环签机'}
                        className="h-[185px] w-full object-cover object-right opacity-85 sm:h-[220px]"
                      />
                      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#08102D] via-[#08102D]/82 to-transparent" />
                      <img
                        src="/assets/fortune/fortune-orbit.svg"
                        alt=""
                        aria-hidden="true"
                        className="np-orbit-spin pointer-events-none absolute -right-10 -top-12 h-56 w-56 opacity-25"
                      />

                      <div className="absolute inset-0 flex flex-col justify-center px-5 sm:px-8">
                        <span className="np-latin text-[11px] font-bold tracking-[0.22em] text-[#FFA6AD]">
                          {isEn ? 'PLAI 12-ZODIAC FORTUNE' : 'PLAI ZODIAC FORTUNE · 普莱幸运签'}
                        </span>
                        <h2
                          id="fortune-modal-title"
                          className="mt-1.5 text-2xl font-black tracking-tight text-white sm:text-4xl"
                        >
                          {isEn ? 'A Spark of Starlight for Today.' : '给今天，一点星光。'}
                        </h2>
                        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-blue-100/82 sm:text-sm">
                          {isEn
                            ? 'Pick your zodiac sign and mood to unlock your collector Plai star card and layered reading.'
                            : '不问注定，一起找找下一步的灵感。选定你的星座与此刻心情，开启专属 12 星座典藏签与分层解读。'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-7 p-5 sm:p-7 lg:grid-cols-[1.22fr_0.78fr]">
                      <div>
                        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="np-latin flex h-6 w-6 items-center justify-center rounded-full bg-[#FFA6AD] text-xs font-black text-[#08102D]">
                              1
                            </span>
                            <h3 className="text-sm font-black tracking-wide text-white sm:text-base">
                              {isEn ? 'Choose Your Zodiac Sign' : '选择你的星座'}
                            </h3>
                          </div>
                          <span className="np-latin rounded-full border border-white/12 bg-white/6 px-3 py-0.5 text-[11px] font-bold text-[#FFA6AD]">
                            {sign.fullName} · {sign.dates} · {sign.element}
                          </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                          {signs.map((item) => {
                            const selected = item.id === signId;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                data-zodiac-id={item.id}
                                onClick={() => setSignId(item.id)}
                                className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border px-2 py-3 text-center transition-all duration-200 ${
                                  selected
                                    ? '-translate-y-0.5 border-[#FFA6AD] bg-gradient-to-b from-[#FFA6AD] to-[#FF8F9A] text-[#08102D] shadow-[0_12px_30px_rgba(255,166,173,0.4)]'
                                    : 'border-white/12 bg-white/[0.04] text-white/85 hover:border-white/30 hover:bg-white/[0.09]'
                                }`}
                              >
                                <span
                                  className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full"
                                  style={{
                                    backgroundColor: selected ? '#08102D' : item.elementColor,
                                    opacity: selected ? 0.65 : 0.8,
                                  }}
                                />
                                <img
                                  src={item.icon}
                                  alt={item.fullName}
                                  className={`h-7 w-7 object-contain transition-transform duration-200 group-hover:scale-110 ${
                                    selected ? 'brightness-0' : 'brightness-0 invert opacity-90'
                                  }`}
                                />
                                <span className="mt-1.5 text-sm font-black">{item.name}</span>
                                <span
                                  className={`np-latin mt-0.5 text-[9px] font-bold tracking-wider ${
                                    selected ? 'text-[#08102D]/75' : 'text-white/45'
                                  }`}
                                >
                                  {item.dates}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="mt-4 flex items-center gap-3.5 rounded-2xl border border-white/14 bg-white/[0.05] p-3">
                          <div className="h-20 w-12 shrink-0 overflow-hidden rounded-xl border border-[#FFA6AD]/40 bg-[#081235] shadow-md">
                            <img
                              src={sign.poster}
                              alt={`Plai · ${sign.fullName}`}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="text-xs leading-relaxed text-blue-100/85">
                            <span className="font-black text-[#FFA6AD]">
                              {isEn
                                ? `${sign.fullName} Plai Starlight Note: `
                                : `${sign.fullName}普莱星象提示：`}
                            </span>
                            {sign.view}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col justify-between gap-5">
                        <div>
                          <div className="mb-3.5 flex items-center gap-2">
                            <span className="np-latin flex h-6 w-6 items-center justify-center rounded-full bg-[#234BFF] text-xs font-black text-white">
                              2
                            </span>
                            <h3 className="text-sm font-black tracking-wide text-white sm:text-base">
                              {isEn ? 'Pick Your Mood Theme' : '选一个此刻的主题'}
                            </h3>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5">
                            {topics.map((t) => {
                              const active = t.id === topicId;
                              return (
                                <button
                                  key={t.id}
                                  type="button"
                                  onClick={() => setTopicId(t.id)}
                                  className={`flex cursor-pointer flex-col items-start rounded-2xl border p-3.5 text-left transition-all duration-200 ${
                                    active
                                      ? 'border-[#5A7CFF] bg-[#234BFF] text-white shadow-[0_12px_30px_rgba(35,75,255,0.42)]'
                                      : 'border-white/12 bg-white/[0.04] text-white/85 hover:border-white/30 hover:bg-white/[0.09]'
                                  }`}
                                >
                                  <span className="text-sm font-black">{t.name}</span>
                                  <span
                                    className={`mt-1 text-[11px] font-medium ${
                                      active ? 'text-blue-100' : 'text-white/55'
                                    }`}
                                  >
                                    {t.label}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          <div className="mt-5">
                            <div className="mb-2 flex items-center justify-between">
                              <label
                                htmlFor="plai-whisper-input"
                                className="flex items-center gap-2 text-xs font-bold text-white/80"
                              >
                                <span className="np-latin flex h-5 w-5 items-center justify-center rounded-full bg-white/12 text-[10px] font-black text-[#A8F5D5]">
                                  3
                                </span>
                                {isEn ? 'Leave a Private Note (Optional)' : '留一句心里的话（可选）'}
                              </label>
                              <span className="np-latin text-[10px] text-white/45">
                                {whisper.length}/80
                              </span>
                            </div>
                            <textarea
                              id="plai-whisper-input"
                              rows={2}
                              maxLength={80}
                              value={whisper}
                              onChange={(e) => setWhisper(e.target.value)}
                              placeholder={
                                isEn
                                  ? 'e.g., I want to launch a new side project but keep hesitating.'
                                  : '例如：我想开始一个新计划，却一直没迈出第一步。'
                              }
                              className="w-full resize-none rounded-2xl border border-white/14 bg-[#070E28]/80 px-3.5 py-2.5 text-xs leading-relaxed text-white placeholder:text-white/35 focus:border-[#FFA6AD] focus:outline-none"
                            />
                          </div>
                        </div>

                        <button
                          type="button"
                          data-fortune-draw-btn
                          onClick={startDraw}
                          className="group inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#FFA6AD] via-[#FFBFC5] to-[#FFE44D] px-6 py-4 text-sm font-black text-[#08102D] shadow-[0_16px_42px_rgba(255,166,173,0.42)] transition hover:-translate-y-0.5 active:scale-[0.98] sm:text-base"
                        >
                          <Sparkles className="h-4 w-4 transition group-hover:rotate-12" />
                          <span>
                            {isEn
                              ? `Reveal My ${sign.fullName} Fortune Card ↗`
                              : `开启我的 ${sign.fullName} 幸运签 ↗`}
                          </span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* STEP 2: EXPLOSIVE AAA GACHA SUPERNOVA DRAW VFX */}
                {step === 'drawing' && (
                  <motion.div
                    key="drawing"
                    data-fortune-vfx-stage={drawPhase}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="relative flex min-h-[540px] flex-col items-center justify-center overflow-hidden px-6 py-16 text-center"
                  >
                    {/* Elemental Nebula Backdrop */}
                    <motion.div
                      animate={
                        drawPhase === 'burst'
                          ? { scale: [1, 2.4], opacity: [0.95, 0.35] }
                          : { scale: [0.85, 1.35, 1.05], opacity: [0.45, 0.9, 0.75] }
                      }
                      transition={{ duration: drawPhase === 'burst' ? 0.55 : 0.88, ease: 'easeOut' }}
                      style={{
                        background: `radial-gradient(circle, ${palette.glow} 0%, rgba(35,75,255,0.38) 45%, transparent 72%)`,
                      }}
                      className="pointer-events-none absolute h-[520px] w-[520px] rounded-full blur-2xl"
                    />

                    {/* Phase A: 18 Imploding Starlight Energy Streams */}
                    {drawPhase === 'charge' && (
                      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
                        {INWARD_STREAMS.map((st) => (
                          <motion.span
                            key={st.id}
                            initial={{ x: st.sx, y: st.sy, opacity: 0, scaleX: 1.8 }}
                            animate={{ x: 0, y: 0, opacity: [0, 1, 0.9, 0], scaleX: 0.25 }}
                            transition={{
                              duration: 0.72,
                              delay: st.delay,
                              ease: [0.45, 0, 0.85, 0.6],
                              repeat: Infinity,
                            }}
                            style={{
                              rotate: `${st.deg}deg`,
                              background: `linear-gradient(90deg, transparent, ${palette.ring}, #ffffff)`,
                            }}
                            className="absolute h-[3px] w-20 rounded-full shadow-[0_0_12px_#ffe44d]"
                          />
                        ))}
                      </div>
                    )}

                    {/* Phase B: 12 Rotating Sunburst Rays + Dual Shockwaves + 36 Exploding Stardust Shards + White-Gold Flash Peak */}
                    {drawPhase === 'burst' && (
                      <>
                        {/* 12 Sunburst Light Beams */}
                        <motion.div
                          initial={{ scale: 0.2, opacity: 0, rotate: 0 }}
                          animate={{ scale: 1.55, opacity: [0, 1, 0.7], rotate: 38 }}
                          transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
                          className="pointer-events-none absolute flex items-center justify-center"
                        >
                          {Array.from({ length: 12 }, (_, idx) => (
                            <span
                              key={idx}
                              style={{
                                transform: `rotate(${idx * 30}deg)`,
                                background: `linear-gradient(to top, transparent, ${palette.ring} 45%, #ffffff 100%)`,
                              }}
                              className="absolute h-[420px] w-[14px] origin-bottom -translate-y-1/2 rounded-full opacity-55 blur-[2px]"
                            />
                          ))}
                        </motion.div>

                        {/* Dual Expanding Shockwave Rings */}
                        <motion.div
                          initial={{ scale: 0.18, opacity: 1 }}
                          animate={{ scale: 3.1, opacity: 0 }}
                          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                          style={{ borderColor: '#ffe44d' }}
                          className="pointer-events-none absolute h-52 w-52 rounded-full border-[5px] shadow-[0_0_55px_#ffe44d]"
                        />
                        <motion.div
                          initial={{ scale: 0.12, opacity: 1 }}
                          animate={{ scale: 2.5, opacity: 0 }}
                          transition={{ duration: 0.52, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                          style={{ borderColor: palette.core }}
                          className="pointer-events-none absolute h-48 w-48 rounded-full border-[4px] shadow-[0_0_45px_#0be08b]"
                        />

                        {/* 36 High-Velocity Exploding Star Particles */}
                        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
                          {BURST_PARTICLES.map((p) => (
                            <motion.span
                              key={p.id}
                              initial={{ x: 0, y: 0, scale: 0.3, opacity: 1, rotate: 0 }}
                              animate={{
                                x: p.tx,
                                y: p.ty,
                                scale: [0.4, 1.35, 0],
                                opacity: [1, 1, 0],
                                rotate: p.rot,
                              }}
                              transition={{
                                duration: 0.62,
                                delay: p.delay,
                                ease: [0.16, 1, 0.3, 1],
                              }}
                              style={{
                                width: p.size,
                                height: p.size,
                                backgroundColor: p.color,
                                boxShadow: `0 0 14px ${p.color}`,
                                clipPath:
                                  'polygon(50% 0%, 64% 36%, 100% 50%, 64% 64%, 50% 100%, 36% 64%, 0% 50%, 36% 36%)',
                              }}
                              className="absolute block"
                            />
                          ))}
                        </div>

                        {/* Blinding Golden-White Flash Peak */}
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: [0, 0.82, 0] }}
                          transition={{ duration: 0.56, times: [0, 0.28, 1] }}
                          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,#ffffff_0%,#ffe44d_35%,rgba(255,166,173,0.4)_68%,transparent_100%)]"
                        />
                      </>
                    )}

                    {/* Centerpiece 3D Charging Celestial Card Back + Counter-Rotating Astrolabes */}
                    <div className="relative flex h-72 w-72 items-center justify-center">
                      <motion.img
                        src="/assets/fortune/fortune-orbit.svg"
                        alt=""
                        animate={{ rotate: 360, scale: drawPhase === 'burst' ? 1.55 : 1 }}
                        transition={{
                          rotate: { duration: 1.8, ease: 'linear', repeat: Infinity },
                          scale: { duration: 0.45 },
                        }}
                        className="absolute inset-0 h-full w-full opacity-90"
                      />
                      <motion.img
                        src="/assets/fortune/fortune-orbit.svg"
                        alt=""
                        animate={{ rotate: -360, scale: drawPhase === 'burst' ? 1.8 : 0.76 }}
                        transition={{
                          rotate: { duration: 1.3, ease: 'linear', repeat: Infinity },
                          scale: { duration: 0.45 },
                        }}
                        className="absolute inset-0 h-full w-full opacity-55"
                      />

                      <motion.div
                        animate={
                          drawPhase === 'burst'
                            ? { scale: [1.1, 1.48, 0.2], rotateY: [0, 180], opacity: [1, 1, 0] }
                            : { rotateY: [0, 360], scale: [0.92, 1.08] }
                        }
                        transition={{
                          duration: drawPhase === 'burst' ? 0.55 : 0.88,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className={`relative z-10 flex h-48 w-32 flex-col items-center justify-center overflow-hidden rounded-[22px] border-2 border-[#ffe44d] bg-gradient-to-b from-[#1a2f7a] via-[#101c4f] to-[#08102d] shadow-[0_0_65px_rgba(255,228,77,0.65)] ${
                          drawPhase === 'charge' ? 'np-charge-shake' : ''
                        }`}
                      >
                        <img
                          src="/assets/fortune/fortune-art.webp"
                          alt=""
                          className="absolute inset-0 h-full w-full object-cover opacity-45 mix-blend-screen"
                        />
                        <div className="relative z-10 flex flex-col items-center">
                          <img
                            src={sign.icon}
                            alt={sign.fullName}
                            className="h-14 w-14 brightness-0 invert drop-shadow-[0_0_18px_#ffe44d]"
                          />
                          <span className="np-latin mt-2 text-xs font-black tracking-[0.2em] text-[#ffe44d]">
                            {sign.en}
                          </span>
                        </div>
                      </motion.div>
                    </div>

                    <div className="np-latin relative z-10 mt-4 text-xs font-black tracking-[0.28em] text-[#ffe44d]">
                      {drawPhase === 'burst'
                        ? isEn
                          ? `✦ ${sign.en} STARLIGHT UNLEASHED! ✦`
                          : `✦ ${sign.fullName} 星芒绽放！ ✦`
                        : `CHARGING ${sign.en} STARLIGHT...`}
                    </div>
                    <p className="relative z-10 mt-2 text-lg font-black text-white">
                      {isEn
                        ? `Plai is summoning your ${sign.fullName} "${topic.name}" card`
                        : `普莱正在为你召唤 ${sign.fullName}「${topic.name}」典藏幸运签`}
                    </p>

                    <button
                      type="button"
                      onClick={skipDraw}
                      className="relative z-10 mt-5 cursor-pointer rounded-full border border-white/20 bg-white/8 px-4 py-1.5 text-[11px] font-bold text-blue-100/80 transition hover:border-[#ffe44d] hover:text-white"
                    >
                      {isEn ? 'Skip Reveal →' : '跳过演出 →'}
                    </button>
                  </motion.div>
                )}

                {/* STEP 3: 3D FLIP COLLECTOR POSTER + HOLO GLARE + EDITORIAL READING */}
                {step === 'result' && (
                  <motion.div
                    key={`result-${revealKey}`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.3 }}
                    className="relative grid grid-cols-1 gap-7 p-5 sm:p-7 lg:grid-cols-[310px_1fr]"
                  >
                    {/* Celebratory Post-Reveal Ambient Stardust */}
                    <div aria-hidden="true" className="pointer-events-none absolute left-36 top-40 z-30">
                      {BURST_PARTICLES.slice(0, 14).map((p) => (
                        <motion.span
                          key={p.id}
                          initial={{ x: 0, y: 0, scale: 1, opacity: 0.95 }}
                          animate={{ x: p.tx * 0.85, y: p.ty * 0.85, scale: 0, opacity: 0 }}
                          transition={{ duration: 0.85, delay: p.delay, ease: [0.16, 1, 0.3, 1] }}
                          style={{
                            width: p.size,
                            height: p.size,
                            backgroundColor: p.color,
                            clipPath:
                              'polygon(50% 0%, 64% 36%, 100% 50%, 64% 64%, 50% 100%, 36% 64%, 0% 50%, 36% 36%)',
                          }}
                          className="absolute block"
                        />
                      ))}
                    </div>

                    {/* LEFT COLUMN: 3D Flip + Tilt Official Plai 12-Zodiac Collector Poster */}
                    <div className="flex flex-col items-center lg:sticky lg:top-4 lg:self-start">
                      <div
                        onMouseMove={(e) => {
                          const r = e.currentTarget.getBoundingClientRect();
                          const nx = (e.clientX - r.left) / r.width - 0.5;
                          const ny = (e.clientY - r.top) / r.height - 0.5;
                          setCardTilt({ rx: -ny * 10, ry: nx * 12 });
                        }}
                        onMouseLeave={() => setCardTilt({ rx: 0, ry: 0 })}
                        className="np-perspective-1200 w-full max-w-[295px]"
                      >
                        <motion.div
                          initial={{ rotateY: 165, scale: 0.72, opacity: 0 }}
                          animate={{
                            rotateY: cardTilt.ry,
                            rotateX: cardTilt.rx,
                            scale: 1,
                            opacity: 1,
                          }}
                          transition={{ type: 'spring', stiffness: 190, damping: 18 }}
                          className="relative overflow-hidden rounded-[26px] border-2 border-[#ffe44d]/55 bg-[#091233] shadow-[0_28px_72px_rgba(2,7,26,0.78),0_0_45px_rgba(255,166,173,0.28)]"
                        >
                          <img
                            data-fortune-result-poster
                            src={sign.poster}
                            alt={`NewPlay Plai Zodiac Card · ${sign.fullName}`}
                            className="aspect-[9/16] w-full object-cover"
                          />
                          <div className="np-holo-foil pointer-events-none absolute inset-0 opacity-20 mix-blend-screen" />
                          {/* One-shot diagonal holographic flash glare on card reveal */}
                          <div className="np-holo-glare pointer-events-none absolute inset-y-0 left-0 w-2/3 bg-gradient-to-r from-transparent via-white/75 to-transparent mix-blend-overlay" />
                        </motion.div>
                      </div>

                      {/* Collector Actions including prominent Share Button */}
                      <div className="mt-4 grid w-full max-w-[330px] grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={toggleSave}
                          className={`inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border py-2.5 text-[11px] font-bold transition ${
                            isSaved
                              ? 'border-[#0BE08B]/50 bg-[#0BE08B]/15 text-[#A8F5D5]'
                              : 'border-white/16 bg-white/6 text-white hover:border-[#FFA6AD] hover:bg-white/12'
                          }`}
                        >
                          {isSaved ? (
                            <BookmarkCheck className="h-3.5 w-3.5" />
                          ) : (
                            <Bookmark className="h-3.5 w-3.5" />
                          )}
                          <span>
                            {isSaved
                              ? isEn
                                ? 'Saved'
                                : '已收藏'
                              : isEn
                              ? 'Save'
                              : '收藏'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={handleDownloadCard}
                          className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl border border-white/16 bg-white/6 py-2.5 text-[11px] font-bold text-white transition hover:border-[#FFA6AD] hover:bg-white/12"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>
                            {downloading
                              ? isEn
                                ? 'Saving'
                                : '保存中'
                              : isEn
                              ? 'Download'
                              : '下载图'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShareOpen(true)}
                          className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#ffe44d] to-[#ffa6ad] py-2.5 text-[11px] font-black text-[#08102d] shadow-[0_6px_20px_rgba(255,166,173,0.38)] transition hover:brightness-105"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          <span>{isEn ? 'Share' : '去分享'}</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleCopySummary}
                        className="mt-2.5 inline-flex w-full max-w-[330px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/8 py-2.5 text-xs font-bold text-white/85 transition hover:bg-white/14 hover:text-white"
                      >
                        {copied ? (
                          <Check className="h-4 w-4 text-[#0BE08B]" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                        <span>
                          {copied
                            ? isEn
                              ? 'Reading Copied!'
                              : '已复制完整解读摘要'
                            : isEn
                            ? 'Copy Full Reading'
                            : '复制完整解读摘要'}
                        </span>
                      </button>
                    </div>

                    {/* RIGHT COLUMN: PLAI Layered Interpretation */}
                    <motion.div
                      initial={{ opacity: 0, x: 18 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.45, delay: 0.14 }}
                      className="flex flex-col justify-between gap-6"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold tracking-[0.18em] text-[#FFA6AD]">
                            {isEn
                              ? `READING · ${sign.fullName} / ${topic.label}`
                              : `签文 · ${sign.fullName} / ${topic.label}`}
                          </span>
                          <span className="np-latin rounded-full border border-white/12 bg-white/6 px-3 py-0.5 text-[11px] font-bold text-[#B7C7E8]">
                            {sign.en} · {sign.element}
                          </span>
                        </div>

                        <h3 className="mt-2 text-2xl font-black tracking-tight text-white sm:text-4xl">
                          {topic.title}
                        </h3>
                        <p className="mt-2.5 text-base font-medium leading-relaxed text-[#E3ECFF]">
                          {topic.verse}
                        </p>

                        {whisper.trim() && (
                          <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#FFA6AD]/30 bg-[#FFA6AD]/10 px-3.5 py-1 text-xs text-[#FFD6DA]">
                            <span>
                              {isEn
                                ? `Your note: "${whisper.trim()}"`
                                : `你的心愿记录：“${whisper.trim()}”`}
                            </span>
                          </div>
                        )}

                        <div className="mt-6 border-t border-white/10 pt-5">
                          <h4 className="text-sm font-black text-white">
                            {isEn ? 'PLAI Theme Reading' : 'PLAI 的主题解读'}
                          </h4>
                          <p className="mt-2.5 text-sm leading-7 text-blue-100/82">
                            {topic.interpretation}
                          </p>

                          <div className="mt-4 rounded-r-2xl border-l-[3px] border-[#3B6BFF] bg-white/[0.04] px-4 py-3.5">
                            <div className="flex items-center gap-2 text-xs font-black text-[#A8C4FF]">
                              <img src={sign.icon} alt="" className="h-4 w-4 brightness-0 invert" />
                              <span>
                                {isEn
                                  ? `${sign.fullName} Starlight Perspective`
                                  : `${sign.fullName}的灵感视角`}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs leading-relaxed text-white/85 sm:text-[13px]">
                              {sign.view}
                            </p>
                          </div>
                        </div>

                        <div className="mt-6 border-t border-white/10 pt-5">
                          <h4 className="text-sm font-black text-white">
                            {isEn ? "Bring Today's Spark to Life" : '把灵感落到今天'}
                          </h4>
                          <div className="mt-3.5 space-y-3">
                            {topic.actions.map((stepItem) => (
                              <div key={stepItem.num} className="flex items-start gap-3.5">
                                <span className="np-latin mt-0.5 text-xs font-black text-[#FFA6AD]">
                                  {stepItem.num}
                                </span>
                                <div>
                                  <div className="text-sm font-bold text-white">
                                    {stepItem.heading}
                                  </div>
                                  <p className="mt-0.5 text-xs leading-relaxed text-blue-100/72">
                                    {stepItem.detail}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="mt-6 border-t border-white/10 pt-5">
                          <h4 className="text-sm font-black text-white">
                            {isEn ? 'Go One Step Deeper with PLAI' : '和 PLAI 再想一步'}
                          </h4>
                          <div className="mt-3 flex flex-wrap gap-2">
                            {topic.followUps.map((f, idx) => {
                              const picked = activeFollowUp === idx;
                              return (
                                <button
                                  key={f.question}
                                  type="button"
                                  onClick={() => setActiveFollowUp(idx)}
                                  className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                                    picked
                                      ? 'border-[#FFA6AD] bg-[#FFA6AD] text-[#08102D]'
                                      : 'border-white/15 bg-white/[0.05] text-white/85 hover:border-[#FFA6AD]/60 hover:bg-white/10'
                                  }`}
                                >
                                  {f.question}
                                </button>
                              );
                            })}
                          </div>

                          <AnimatePresence mode="wait">
                            {activeFollowUp !== null && (
                              <motion.div
                                key={activeFollowUp}
                                initial={{ opacity: 0, y: 6 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0 }}
                                className="mt-3 rounded-2xl border border-[#FFA6AD]/28 bg-[#12225A]/80 px-4 py-3 text-xs leading-relaxed text-[#FFF0F2]"
                              >
                                <span className="font-black text-[#FFA6AD]">
                                  {isEn ? 'PLAI says: ' : 'PLAI 回应：'}
                                </span>
                                {topic.followUps[activeFollowUp].answer}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>

                      {/* Bottom Action Bar */}
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                        <button
                          type="button"
                          onClick={() => setStep('select')}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/18 bg-white/6 px-4 py-2 text-xs font-bold text-white transition hover:border-[#FFA6AD] hover:text-[#FFA6AD]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>{isEn ? 'Switch Sign / Draw Again' : '换个星座 / 重新抽签'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShareOpen(true)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-[#ffe44d] to-[#ffa6ad] px-5 py-2 text-xs font-black text-[#08102D] shadow-lg transition hover:brightness-105"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          <span>{isEn ? 'Share Card & Quote ↗' : '分享签图与签语 ↗'}</span>
                        </button>
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Social Media Share Modal Overlay */}
            <FortuneSharePanel
              open={shareOpen}
              sign={sign}
              topic={topic}
              onClose={() => setShareOpen(false)}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
