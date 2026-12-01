import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Maximize2, Minimize2, RotateCw } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface Props {
  src: string;
  title: string;
  accent: string;
  aspect: 'portrait' | 'square';
}

/** Same-origin iframe that runs an original game. Login requests from the game reach AccountProvider. */
export function GameFrame({ src, title, accent, aspect }: Props) {
  const { isEn } = useLanguage();
  const wrap = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [full, setFull] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const onChange = () => setFull(document.fullscreenElement === wrap.current || document.body.classList.contains('np-game-full'));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && exitFull();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function enterFull() {
    const el = wrap.current;
    if (el?.requestFullscreen) {
      el.requestFullscreen().catch(() => pseudoFull(true));
    } else {
      pseudoFull(true);
    }
    frame.current?.focus();
    frame.current?.contentWindow?.postMessage({ np: 'focus' }, window.location.origin);
  }

  function pseudoFull(on: boolean) {
    document.body.classList.toggle('np-game-full', on);
    setFull(on);
  }

  function exitFull() {
    if (document.fullscreenElement) void document.exitFullscreen();
    pseudoFull(false);
  }

  // The frame fills the viewport below the sticky navbar and game sub-nav (about 140px together).
  const size =
    aspect === 'portrait'
      ? 'h-[clamp(480px,calc(100svh-148px),920px)] w-full max-w-[560px]'
      : 'h-[clamp(480px,calc(100svh-148px),860px)] w-full max-w-[720px]';

  return (
    <div
      ref={wrap}
      data-full={full || undefined}
      className={`group relative mx-auto ${size} data-[full]:fixed data-[full]:inset-0 data-[full]:z-[140] data-[full]:h-[100svh] data-[full]:max-w-none data-[full]:bg-[#020617]`}
    >
      <div
        className="pointer-events-none absolute -inset-[2px] rounded-[30px] opacity-80 blur-[1px] group-data-[full]:hidden"
        style={{ background: `conic-gradient(from 140deg, ${accent}, #234bff, transparent 40%, ${accent})` }}
      />
      <div className="relative h-full overflow-hidden rounded-[28px] bg-[#020617] shadow-[0_40px_120px_rgba(2,6,23,0.8)] group-data-[full]:rounded-none">
        <iframe
          key={nonce}
          ref={frame}
          data-np-game
          src={src}
          title={title}
          allow="fullscreen; autoplay; vibrate"
          onLoad={() => setLoaded(true)}
          onMouseEnter={() => frame.current?.contentWindow?.postMessage({ np: 'focus' }, window.location.origin)}
          className="h-full w-full border-0"
        />
        <AnimatePresence>
          {!loaded && (
            <motion.div
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 grid place-items-center bg-[#050b1f]"
            >
              <div className="flex flex-col items-center gap-4">
                <span className="h-12 w-12 animate-spin rounded-full border-4 border-white/10" style={{ borderTopColor: accent }} />
                <span className="np-latin text-xs font-black tracking-[0.3em] text-blue-100/60">LOADING</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="absolute -bottom-14 left-1/2 flex -translate-x-1/2 gap-2 group-data-[full]:bottom-4 group-data-[full]:left-auto group-data-[full]:right-4 group-data-[full]:translate-x-0">
        <button
          type="button"
          onClick={() => {
            setLoaded(false);
            setNonce((n) => n + 1);
          }}
          aria-label={isEn ? 'Reload game' : '重新载入游戏'}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-white/15 bg-[#081234]/85 px-3 text-xs font-extrabold text-blue-100 backdrop-blur-md transition hover:text-white"
        >
          <RotateCw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{isEn ? 'Reload' : '重新载入'}</span>
        </button>
        <button
          type="button"
          onClick={() => (full ? exitFull() : enterFull())}
          aria-label={full ? (isEn ? 'Exit full screen' : '退出全屏') : isEn ? 'Full screen' : '全屏游玩'}
          className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-xs font-black text-[#051030] transition hover:brightness-110"
          style={{ backgroundColor: accent }}
        >
          {full ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          {full ? (isEn ? 'Exit' : '退出全屏') : isEn ? 'Full screen' : '全屏游玩'}
        </button>
      </div>
    </div>
  );
}
