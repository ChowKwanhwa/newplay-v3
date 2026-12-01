import { motion, useReducedMotion } from 'motion/react';
import type { ElementType } from 'react';

interface Props {
  text: string;
  as?: ElementType;
  className?: string;
  delay?: number;
  /** Split by character (CJK-friendly) or by word. */
  by?: 'char' | 'word';
}

/** Masked rise-in reveal, triggered once when scrolled into view. */
export function RevealText({ text, as: Tag = 'span', className, delay = 0, by }: Props) {
  const reduce = useReducedMotion();
  const mode = by ?? (/[一-鿿]/.test(text) ? 'char' : 'word');
  const parts = mode === 'char' ? Array.from(text) : text.split(/(\s+)/);
  if (reduce) return <Tag className={className}>{text}</Tag>;
  return (
    <Tag className={className} aria-label={text}>
      {parts.map((p, i) =>
        /^\s+$/.test(p) ? (
          <span key={i}> </span>
        ) : (
          <span key={i} aria-hidden="true" className="inline-block overflow-hidden pb-[0.08em] align-bottom">
            <motion.span
              className="inline-block will-change-transform"
              initial={{ y: '110%', rotate: 6 }}
              whileInView={{ y: '0%', rotate: 0 }}
              viewport={{ once: true, margin: '-8% 0px' }}
              transition={{ duration: 0.7, delay: delay + i * 0.035, ease: [0.16, 1, 0.3, 1] }}
            >
              {p}
            </motion.span>
          </span>
        ),
      )}
    </Tag>
  );
}
