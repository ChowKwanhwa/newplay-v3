import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useInView,
  useTransform,
  useVelocity,
} from 'motion/react';
import { useRef } from 'react';

interface Props {
  items: string[];
  className?: string;
  /** Base speed in percent of one copy per second. */
  speed?: number;
}

const wrap = (min: number, max: number, v: number) => {
  const r = max - min;
  return ((((v - min) % r) + r) % r) + min;
};

/** Endless ticker that speeds up and reverses with scroll velocity. */
export function VelocityMarquee({ items, className, speed = 4 }: Props) {
  const reduce = useReducedMotion();
  const base = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const factor = useTransform(velocity, [-1000, 0, 1000], [-5, 0, 5], { clamp: false });
  const direction = useRef(1);
  const box = useRef<HTMLDivElement>(null);
  const onScreen = useInView(box);
  const x = useTransform(base, (v) => `${wrap(-50, 0, v)}%`);

  useAnimationFrame((_, delta) => {
    if (reduce || !onScreen) return;
    let move = direction.current * speed * (delta / 1000);
    const f = factor.get();
    if (f < 0) direction.current = -1;
    else if (f > 0) direction.current = 1;
    move += direction.current * move * Math.abs(f);
    base.set(base.get() + move);
  });

  const row = items.map((t, i) => (
    <span key={i} className="mx-6 inline-flex items-center gap-6">
      {t}
      <span aria-hidden="true" className="inline-block h-2 w-2 rotate-45 bg-current opacity-60" />
    </span>
  ));
  return (
    <div ref={box} className={`overflow-hidden whitespace-nowrap ${className ?? ''}`} aria-hidden="true">
      <motion.div className="inline-flex" style={{ x }}>
        <span className="inline-flex">{row}</span>
        <span className="inline-flex">{row}</span>
      </motion.div>
    </div>
  );
}
