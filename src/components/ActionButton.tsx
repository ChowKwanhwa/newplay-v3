import { type ReactNode, useRef } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { ArrowUpRight, Play } from 'lucide-react';
import { AppLink } from '../router/RouterContext';

export type ButtonVariant = 'arcade' | 'cyber' | 'ticket' | 'sticker';
export type ButtonTone = 'yellow' | 'cobalt' | 'mint' | 'lavender' | 'white' | 'dark';

interface ActionButtonProps {
  children: ReactNode;
  variant?: ButtonVariant;
  tone?: ButtonTone;
  size?: 'sm' | 'md' | 'lg';
  href?: string;
  onClick?: () => void;
  showArrow?: boolean;
  showPlay?: boolean;
  magnetic?: boolean;
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'px-4 py-2 text-xs',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-7 py-3.5 text-base',
};

const ARCADE_STYLES: Record<ButtonTone, { cls: string; shadow: string; glow: string }> = {
  yellow: {
    cls: 'bg-[#ffe44d] text-[#05289c] hover:bg-[#ffed78]',
    shadow: '#234bff',
    glow: 'rgba(255, 228, 77, 0.42)',
  },
  cobalt: {
    cls: 'bg-[#234bff] text-white border-white/20 hover:bg-[#335cff]',
    shadow: '#0be08b',
    glow: 'rgba(35, 75, 255, 0.48)',
  },
  mint: {
    cls: 'bg-[#0be08b] text-[#05289c] hover:bg-[#3bf0a8]',
    shadow: '#05289c',
    glow: 'rgba(11, 224, 139, 0.42)',
  },
  lavender: {
    cls: 'bg-[#c6b8ff] text-[#101b42] hover:bg-[#d8ceff]',
    shadow: '#234bff',
    glow: 'rgba(198, 184, 255, 0.45)',
  },
  white: {
    cls: 'bg-white text-[#05289c] hover:bg-[#ffe44d]',
    shadow: '#0a1333',
    glow: 'rgba(255, 255, 255, 0.35)',
  },
  dark: {
    cls: 'bg-[#101b42] text-white border-[#0be08b]/60 hover:bg-[#192b66]',
    shadow: '#0be08b',
    glow: 'rgba(11, 224, 139, 0.32)',
  },
};

const CYBER_STYLES: Record<ButtonTone, { cls: string; fill: string }> = {
  mint: {
    cls: 'bg-[#0c1a47]/80 text-[#a8f5d5] border border-[#0be08b]/55 hover:text-[#05289c] shadow-[0_8px_28px_rgba(11,224,139,0.2)]',
    fill: '#0be08b',
  },
  lavender: {
    cls: 'bg-[#0c1a47]/80 text-[#e0d7ff] border border-[#c6b8ff]/55 hover:text-[#101b42] shadow-[0_8px_28px_rgba(198,184,255,0.2)]',
    fill: '#c6b8ff',
  },
  cobalt: {
    cls: 'bg-[#234bff] text-white border border-[#7fa2ff]/60 hover:text-[#05289c] shadow-[0_10px_30px_rgba(35,75,255,0.45)]',
    fill: '#ffe44d',
  },
  yellow: {
    cls: 'bg-[#0c1a47]/85 text-[#ffe44d] border border-[#ffe44d]/60 hover:text-[#05289c]',
    fill: '#ffe44d',
  },
  white: {
    cls: 'bg-white/10 text-white border border-white/30 hover:text-[#0a1333] backdrop-blur-md',
    fill: '#ffffff',
  },
  dark: {
    cls: 'bg-[#101b42] text-white border border-white/25 hover:text-[#0a1333]',
    fill: '#a8f5d5',
  },
};

const STICKER_STYLES: Record<ButtonTone, { cls: string; shadow: string }> = {
  yellow: {
    cls: 'bg-[#ffe44d] text-[#101b42] hover:bg-[#101b42] hover:text-[#ffe44d]',
    shadow: '#234bff',
  },
  cobalt: {
    cls: 'bg-[#234bff] text-white hover:bg-[#ffe44d] hover:text-[#05289c]',
    shadow: '#0a1333',
  },
  mint: {
    cls: 'bg-[#a8f5d5] text-[#05289c] hover:bg-[#05289c] hover:text-[#a8f5d5]',
    shadow: '#05289c',
  },
  lavender: {
    cls: 'bg-[#c6b8ff] text-[#101b42] hover:bg-[#234bff] hover:text-white',
    shadow: '#101b42',
  },
  white: {
    cls: 'bg-white text-[#101b42] hover:bg-[#234bff] hover:text-white',
    shadow: '#101b42',
  },
  dark: {
    cls: 'bg-[#101b42] text-white hover:bg-[#ffe44d] hover:text-[#05289c]',
    shadow: '#0be08b',
  },
};

function ArrowSwap() {
  return (
    <span className="np-arrow-slot shrink-0" aria-hidden="true">
      <ArrowUpRight className="h-4 w-4" />
      <ArrowUpRight className="h-4 w-4" />
    </span>
  );
}

export function ActionButton({
  children,
  variant = 'arcade',
  tone = 'yellow',
  size = 'md',
  href,
  onClick,
  showArrow = true,
  showPlay = false,
  magnetic = true,
  className = '',
  ariaLabel,
  disabled = false,
}: ActionButtonProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 260, damping: 18, mass: 0.4 });
  const y = useSpring(rawY, { stiffness: 260, damping: 18, mass: 0.4 });

  function handlePointerMove(e: React.PointerEvent) {
    if (!magnetic || disabled || e.pointerType !== 'mouse') return;
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.26;
    rawX.set(Math.max(-10, Math.min(10, dx)));
    rawY.set(Math.max(-8, Math.min(8, dy)));
  }

  function handlePointerLeave() {
    rawX.set(0);
    rawY.set(0);
  }

  const innerContent = (
    <>
      {showPlay && (
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#ffe44d] text-[#05289c] transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">
          <Play className="h-3.5 w-3.5 translate-x-[0.5px] fill-current" />
        </span>
      )}
      <span className="relative z-10 font-extrabold tracking-tight">{children}</span>
      {showArrow && <ArrowSwap />}
    </>
  );

  if (variant === 'ticket') {
    const body = (
      <span className="np-btn-ticket-wrap group">
        <span
          className={`inline-flex items-center gap-2.5 rounded-[12.5px] bg-[#0b1538]/95 font-extrabold text-white backdrop-blur-md transition-colors group-hover:bg-[#112054] ${SIZE_CLASSES[size]} ${className}`}
        >
          {innerContent}
        </span>
      </span>
    );
    return (
      <motion.div
        ref={wrapRef}
        style={magnetic ? { x, y } : undefined}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="inline-flex"
      >
        {href ? (
          <AppLink href={href} aria-label={ariaLabel} onClick={onClick} className="inline-flex">
            {body}
          </AppLink>
        ) : (
          <button
            type="button"
            disabled={disabled}
            aria-label={ariaLabel}
            onClick={onClick}
            className="inline-flex cursor-pointer disabled:opacity-50"
          >
            {body}
          </button>
        )}
      </motion.div>
    );
  }

  let variantClass = '';
  let styleVars: Record<string, string> = {};

  if (variant === 'arcade') {
    const cfg = ARCADE_STYLES[tone];
    variantClass = `np-btn-arcade ${cfg.cls}`;
    styleVars = { '--arcade-shadow': cfg.shadow, '--arcade-glow': cfg.glow };
  } else if (variant === 'cyber') {
    const cfg = CYBER_STYLES[tone];
    variantClass = `np-btn-cyber ${cfg.cls}`;
    styleVars = { '--cyber-fill': cfg.fill };
  } else {
    const cfg = STICKER_STYLES[tone];
    variantClass = `np-btn-sticker ${cfg.cls}`;
    styleVars = { '--sticker-shadow': cfg.shadow };
  }

  const baseClass = `group inline-flex items-center justify-center gap-2 font-extrabold cursor-pointer disabled:opacity-50 ${SIZE_CLASSES[size]} ${variantClass} ${className}`;

  return (
    <motion.div
      ref={wrapRef}
      style={magnetic ? { x, y } : undefined}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="inline-flex"
    >
      {href ? (
        <AppLink href={href} aria-label={ariaLabel} onClick={onClick} style={styleVars} className={baseClass}>
          {innerContent}
        </AppLink>
      ) : (
        <button
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          onClick={onClick}
          style={styleVars}
          className={baseClass}
        >
          {innerContent}
        </button>
      )}
    </motion.div>
  );
}
