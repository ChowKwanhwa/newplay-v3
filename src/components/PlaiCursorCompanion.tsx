import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface BurstParticle {
  id: number;
  x: number;
  y: number;
  dx: number;
  dy: number;
  color: string;
  size: number;
}

const BURST_COLORS = ['#ffe44d', '#0be08b', '#234bff', '#c6b8ff', '#ffffff'];

export function PlaiCursorCompanion() {
  const { isEn } = useLanguage();
  const [eligible, setEligible] = useState(false);
  const [enabled, setEnabled] = useState(true);
  const [visible, setVisible] = useState(false);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [hint, setHint] = useState<string>('');
  const [bursts, setBursts] = useState<BurstParticle[]>([]);

  const rawX = useMotionValue(-120);
  const rawY = useMotionValue(-120);
  const rawTilt = useMotionValue(0);

  const springX = useSpring(rawX, { stiffness: 175, damping: 20, mass: 0.65 });
  const springY = useSpring(rawY, { stiffness: 175, damping: 20, mass: 0.65 });
  const springTilt = useSpring(rawTilt, { stiffness: 220, damping: 18 });

  const lastXRef = useRef<number | null>(null);
  const tiltResetTimer = useRef<number>(0);
  const burstIdRef = useRef(0);

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setEligible(finePointer.matches && !reducedMotion.matches);
    sync();
    finePointer.addEventListener('change', sync);
    reducedMotion.addEventListener('change', sync);
    return () => {
      finePointer.removeEventListener('change', sync);
      reducedMotion.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!eligible || !enabled) {
      setVisible(false);
      return;
    }

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      setVisible(true);
      rawX.set(e.clientX + 26);
      rawY.set(e.clientY + 20);

      if (lastXRef.current !== null) {
        const vx = e.clientX - lastXRef.current;
        if (Math.abs(vx) > 2) {
          setFacing(vx < 0 ? -1 : 1);
          rawTilt.set(Math.max(-16, Math.min(16, vx * 0.65)));
          window.clearTimeout(tiltResetTimer.current);
          tiltResetTimer.current = window.setTimeout(() => rawTilt.set(0), 140);
        }
      }
      lastXRef.current = e.clientX;

      const target = e.target as HTMLElement | null;
      const hinted = target?.closest<HTMLElement>('[data-plai-hint]')?.dataset.plaiHint;
      if (hinted) {
        setHint(hinted);
      } else if (target?.closest('a, button')) {
        setHint(isEn ? 'Click!' : '点这里!');
      } else {
        setHint('');
      }
    };

    const onPointerLeave = () => setVisible(false);

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const baseId = ++burstIdRef.current * 10;
      const nextParticles: BurstParticle[] = Array.from({ length: 7 }, (_, i) => {
        const angle = (Math.PI * 2 * i) / 7 + (Math.random() - 0.5) * 0.45;
        const dist = 24 + Math.random() * 28;
        return {
          id: baseId + i,
          x: e.clientX,
          y: e.clientY,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist,
          color: BURST_COLORS[i % BURST_COLORS.length],
          size: 6 + Math.round(Math.random() * 5),
        };
      });
      setBursts((prev) => [...prev.slice(-21), ...nextParticles]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((p) => p.id < baseId || p.id >= baseId + 7));
      }, 540);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('pointerdown', onPointerDown);
      window.clearTimeout(tiltResetTimer.current);
    };
  }, [eligible, enabled, isEn, rawX, rawY, rawTilt]);

  if (!eligible) return null;

  return (
    <>
      {enabled && (
        <motion.div
          data-plai-companion
          aria-hidden="true"
          style={{
            x: springX,
            y: springY,
            rotate: springTilt,
          }}
          animate={{ opacity: visible ? 1 : 0, scale: visible ? 1 : 0.6 }}
          transition={{ opacity: { duration: 0.2 }, scale: { duration: 0.22 } }}
          className="pointer-events-none fixed left-0 top-0 z-[95] select-none will-change-transform"
        >
          <div className="relative flex items-center justify-center">
            <div className="absolute h-12 w-12 rounded-full bg-gradient-to-tr from-[#234bff]/45 via-[#0be08b]/40 to-[#ffe44d]/40 blur-md" />

            <motion.div
              animate={{ scaleX: facing }}
              transition={{ type: 'spring', stiffness: 320, damping: 24 }}
              className="np-float relative h-12 w-12"
            >
              <img
                src="/assets/brand/plai-intro-transparent.png"
                alt=""
                draggable={false}
                className="h-full w-full object-contain drop-shadow-[0_6px_14px_rgba(6,16,58,0.55)]"
              />
            </motion.div>

            <AnimatePresence>
              {hint && (
                <motion.span
                  key={hint}
                  initial={{ opacity: 0, y: 6, scale: 0.85 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.85 }}
                  transition={{ duration: 0.16 }}
                  className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-[#0a1333] bg-[#ffe44d] px-2 py-0.5 text-[10px] font-black text-[#05289c] shadow-[2px_2px_0_#234bff]"
                >
                  {hint}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}

      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[94] overflow-hidden">
        {bursts.map((p) => (
          <motion.span
            key={p.id}
            initial={{ x: p.x - p.size / 2, y: p.y - p.size / 2, scale: 1, opacity: 1, rotate: 0 }}
            animate={{
              x: p.x + p.dx - p.size / 2,
              y: p.y + p.dy - p.size / 2,
              scale: 0,
              opacity: 0,
              rotate: 160,
            }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            style={{
              width: p.size,
              height: p.size,
              backgroundColor: p.color,
              clipPath: 'polygon(50% 0%, 63% 37%, 100% 50%, 63% 63%, 50% 100%, 37% 63%, 0% 50%, 37% 37%)',
            }}
            className="absolute block"
          />
        ))}
      </div>

      <button
        type="button"
        onClick={() => setEnabled((v) => !v)}
        aria-pressed={enabled}
        data-plai-hint={
          enabled ? (isEn ? 'Take a break' : '休息一下') : isEn ? 'Wake Plai!' : '叫醒普莱!'
        }
        className="fixed bottom-4 right-4 z-[70] hidden cursor-pointer items-center gap-2 rounded-xl border border-white/20 bg-[#0a1333]/82 px-3 py-2 text-[11px] font-extrabold text-blue-50 shadow-[0_10px_30px_rgba(0,0,0,0.4)] backdrop-blur-xl transition hover:-translate-y-0.5 hover:border-[#0be08b] md:inline-flex"
      >
        <Sparkles className={`h-3.5 w-3.5 ${enabled ? 'text-[#ffe44d]' : 'text-blue-200/40'}`} />
        <span>{isEn ? 'Plai Buddy' : '普莱跟随'}</span>
        <span
          className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${
            enabled ? 'bg-[#0be08b] text-[#05289c]' : 'bg-white/15 text-blue-200/70'
          }`}
        >
          {enabled ? 'ON' : 'OFF'}
        </span>
      </button>
    </>
  );
}
