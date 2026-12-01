import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react';
import { useRef, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  className?: string;
  /** Pixels moved over the element's scroll range. Negative moves up. */
  offset?: number;
  scale?: [number, number];
}

/** Moves its content with scroll position relative to the viewport. */
export function ParallaxLayer({ children, className, offset = -120, scale }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
  const y = useTransform(smooth, [0, 1], [-offset / 2, offset / 2]);
  const s = useTransform(smooth, [0, 1], scale ?? [1, 1]);
  return (
    <motion.div ref={ref} className={className} style={reduce ? undefined : { y, scale: s }}>
      {children}
    </motion.div>
  );
}
