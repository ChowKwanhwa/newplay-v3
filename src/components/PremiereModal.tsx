import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Pause, Play, RefreshCw, X, Sparkles } from 'lucide-react';
import { getSiteContent } from '../data/content';
import { useLanguage } from '../i18n/LanguageContext';
import { ActionButton } from './ActionButton';

const OFFICIAL_MOTION_REEL =
  'https://library.newplaymarkets.online/files/motion/35de3dc90b/NewPlay-logo-motion-v2.mp4';

interface PremiereModalProps {
  open: boolean;
  initialIndex?: number;
  onClose: () => void;
}

export function PremiereModal({ open, initialIndex = 0, onClose }: PremiereModalProps) {
  const { lang, isEn } = useLanguage();
  const { premiereItems } = getSiteContent(lang);

  const [index, setIndex] = useState(initialIndex);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playingReel, setPlayingReel] = useState(false);

  useEffect(() => {
    if (open) {
      setIndex(initialIndex);
      setFailed(false);
      setPlayingReel(false);
    }
  }, [open, initialIndex]);

  useEffect(() => {
    if (!open || paused || failed || index === 2 || playingReel) return;
    const id = window.setInterval(() => {
      setIndex((curr) => (curr === 0 ? 1 : 0));
    }, 6500);
    return () => window.clearInterval(id);
  }, [open, paused, failed, index, playingReel]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const current = premiereItems[index] ?? premiereItems[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#04091e]/80 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="premiere-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            data-lenis-prevent
            className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto overscroll-contain rounded-3xl border border-white/15 bg-[#101b42] p-6 text-white shadow-[0_28px_120px_rgba(0,0,0,0.65)] sm:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="np-latin text-xs font-bold tracking-[0.18em] text-[#c9ff79]">
                  NEWPLAY / PREMIERE ROOM
                </p>
                <h2 id="premiere-modal-title" className="mt-1.5 text-2xl font-black sm:text-4xl">
                  {isEn ? 'Premiere Teasers' : '精彩活动预告'}
                </h2>
                <p className="mt-1 text-sm text-blue-100/75">
                  {isEn ? 'First look at what drops next.' : '下一场好玩，先睹为快。'}
                </p>
              </div>
              <ActionButton
                variant="sticker"
                tone="yellow"
                size="sm"
                showArrow={false}
                magnetic={false}
                onClick={onClose}
              >
                <span className="inline-flex items-center gap-1.5">
                  {isEn ? 'Back Home' : '返回首页'} <X className="h-3.5 w-3.5" />
                </span>
              </ActionButton>
            </div>

            {failed ? (
              <div className="my-8 rounded-2xl border border-white/10 bg-white/5 p-8 text-center">
                <h3 className="text-2xl font-bold">
                  {isEn ? 'Temporarily offline—the fun keeps rolling.' : '暂时没有连上，好玩不散场。'}
                </h3>
                <p className="mt-2 text-sm text-blue-100/75">
                  {isEn ? 'Retry the stream or explore other previews.' : '可以重试，或先看看其他内容。'}
                </p>
                <div className="mt-5 flex justify-center">
                  <ActionButton
                    variant="arcade"
                    tone="yellow"
                    size="sm"
                    showArrow={false}
                    onClick={() => {
                      setFailed(false);
                      setPlayingReel(false);
                      setIndex(0);
                    }}
                  >
                    <span className="inline-flex items-center gap-2">
                      <RefreshCw className="h-4 w-4" />
                      {isEn ? 'Reload' : '重新加载'}
                    </span>
                  </ActionButton>
                </div>
              </div>
            ) : (
              <div className="my-6 grid items-center gap-6 md:grid-cols-[1.28fr_1fr]">
                <div
                  className="relative flex aspect-[16/10] items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br from-[#234bff] via-[#1c2f7a] to-[#0a1333] bg-cover bg-center"
                  style={
                    !playingReel && current.art
                      ? { backgroundImage: `url(${current.art})` }
                      : undefined
                  }
                >
                  {index === 0 && playingReel ? (
                    <video
                      src={OFFICIAL_MOTION_REEL}
                      poster={current.art}
                      controls
                      autoPlay
                      playsInline
                      className="h-full w-full bg-black object-contain"
                    />
                  ) : !current.art ? (
                    <div className="p-6 text-center">
                      <Sparkles className="mx-auto mb-3 h-9 w-9 text-[#ffe44d]" />
                      <strong className="text-xl font-black leading-snug sm:text-2xl">
                        {isEn ? (
                          <>
                            PLAI Genesis Nodes
                            <br />
                            Coming Soon.
                          </>
                        ) : (
                          <>
                            PLAI 启航节点计划
                            <br />
                            Coming Soon · 敬请期待
                          </>
                        )}
                      </strong>
                    </div>
                  ) : null}
                </div>

                <div>
                  <p className="np-latin text-xs font-bold tracking-[0.14em] text-[#c9ff79]">
                    {current.eyebrow}
                  </p>
                  <h3 className="mt-2 text-2xl font-black leading-tight sm:text-3xl">
                    {current.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-blue-100/80">{current.lead}</p>

                  {index === 0 && (
                    <div className="mt-5 space-y-3">
                      <p className="text-xs text-blue-200/75" role="status">
                        {playingReel
                          ? isEn
                            ? 'Playing official NewPlay brand motion reel (full MV master pending upload).'
                            : '正在播放官方品牌动效片花（完整版宣传 MV 原片待上传接入）。'
                          : isEn
                          ? 'Watch the live official brand motion reel right here while the full MV master is queued.'
                          : '点击即刻播放官方品牌动效片花（完整版 MV 原片待接入）。'}
                      </p>
                      <ActionButton
                        variant="arcade"
                        tone="mint"
                        size="sm"
                        showArrow={false}
                        onClick={() => setPlayingReel((v) => !v)}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Play className="h-4 w-4 fill-current" />
                          {playingReel
                            ? isEn
                              ? 'Back to Poster'
                              : '返回封面海报'
                            : isEn
                            ? 'Play Official Motion Reel'
                            : '播放官方品牌片花'}
                        </span>
                      </ActionButton>
                    </div>
                  )}

                  {index === 1 && (
                    <span className="mt-5 inline-block rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold text-blue-100">
                      {isEn ? 'Teaser asset pending' : '预告片待接入'}
                    </span>
                  )}

                  {index === 2 && (
                    <div className="mt-5">
                      <ActionButton
                        variant="arcade"
                        tone="yellow"
                        size="sm"
                        href="/nodes/"
                        onClick={onClose}
                      >
                        {isEn ? 'Explore Node Program' : '查看节点计划'}
                      </ActionButton>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="grid gap-2.5 sm:grid-cols-3">
              {premiereItems.map((item, i) => {
                const active = i === index && !failed;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setFailed(false);
                      setPlayingReel(false);
                      setIndex(i);
                    }}
                    className={`cursor-pointer rounded-2xl border-2 p-3.5 text-left transition ${
                      active
                        ? 'border-[#ffe44d] bg-[#234bff] text-white shadow-[0_6px_0_#091442]'
                        : 'border-white/12 bg-white/6 text-blue-100/85 hover:border-white/30 hover:bg-white/12'
                    }`}
                  >
                    <span className="np-latin block text-[11px] font-bold opacity-70">0{i + 1}</span>
                    <strong className="mt-1 block text-sm font-bold">{item.title}</strong>
                    <span className="mt-0.5 block text-[11px] opacity-75">{item.status}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                disabled={index === 2 || failed}
                onClick={() => setPaused((p) => !p)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-white/8 px-4 py-2 text-xs font-bold text-white transition hover:border-[#0be08b] hover:bg-white/14 disabled:opacity-40"
              >
                {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
                <span>
                  {paused
                    ? isEn
                      ? 'Resume Preview Rotation'
                      : '继续封面轮播'
                    : isEn
                    ? 'Pause Preview Rotation'
                    : '暂停封面轮播'}
                </span>
              </button>
              {!failed && index !== 2 && (
                <button
                  type="button"
                  onClick={() => setFailed(true)}
                  className="cursor-pointer text-xs text-blue-200/75 underline-offset-4 hover:text-white hover:underline"
                >
                  {isEn ? 'Playback issue? Preview retry state' : '播放遇到问题？查看重试状态'}
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
