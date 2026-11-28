import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Sparkles, X } from 'lucide-react';
import type { GameCardItem } from '../data/content';
import { useLanguage } from '../i18n/LanguageContext';
import { useRouter, type AppRoute } from '../router/RouterContext';
import { ActionButton } from './ActionButton';

const GAME_ROUTE_BY_KEY: Record<GameCardItem['key'], AppRoute> = {
  tower: '/lieflat/',
  puzzle: '/2048/',
  jump: '/jump/',
  poker: '/classic/',
};

interface GamePreviewModalProps {
  game: GameCardItem | null;
  onClose: () => void;
}

export function GamePreviewModal({ game, onClose }: GamePreviewModalProps) {
  const { isEn } = useLanguage();
  const { navigate } = useRouter();

  useEffect(() => {
    if (!game) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [game, onClose]);

  return (
    <AnimatePresence>
      {game && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#04091e]/82 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="game-preview-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            data-lenis-prevent
            className="relative grid max-h-[90vh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-3xl border border-white/15 bg-[#101b42] text-white shadow-[0_28px_110px_rgba(0,0,0,0.65)] md:grid-cols-[0.95fr_1.1fr]"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close preview' : '关闭预览'}
              className="absolute right-4 top-4 z-20 flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/20 bg-[#0a1333]/80 text-white transition hover:bg-[#234bff]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative min-h-[260px] bg-[#0a1333]">
              <img
                src={game.deckImage}
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).src = game.image;
                }}
                alt={game.label}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#101b42] via-transparent to-transparent md:bg-gradient-to-r md:from-transparent md:to-[#101b42]/70" />
            </div>

            <div className="flex flex-col justify-between p-6 sm:p-8">
              <div>
                <span className="np-latin inline-flex items-center gap-1.5 rounded-lg border border-[#0be08b]/40 bg-[#0be08b]/12 px-3 py-1 text-[11px] font-bold tracking-wider text-[#a8f5d5]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {game.badge}
                </span>

                <h2
                  id="game-preview-title"
                  className={`mt-4 text-3xl font-black leading-tight sm:text-5xl ${
                    game.useGameFont ? 'np-game-title text-[#ffe04b]' : 'text-white'
                  }`}
                >
                  {game.gameDisplayTitle ?? game.label}
                </h2>
                <p className="mt-2 text-base font-bold text-blue-100">
                  {game.line1} {game.line2}
                </p>
                <p className="mt-2 text-sm text-blue-200/80">{game.desc}</p>

                <ul className="mt-5 space-y-2.5">
                  {game.highlights.map((h) => (
                    <li
                      key={h}
                      className="flex items-center gap-2 text-sm font-medium text-blue-50"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0be08b]" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-white/12 pt-5">
                <ActionButton
                  variant="arcade"
                  tone="yellow"
                  size="sm"
                  onClick={() => {
                    const targetRoute = GAME_ROUTE_BY_KEY[game.key];
                    onClose();
                    navigate(targetRoute);
                  }}
                >
                  {isEn ? 'Play Full Arcade' : '进入专属游戏页'}
                </ActionButton>
                <ActionButton
                  variant="cyber"
                  tone="mint"
                  size="sm"
                  showArrow={false}
                  onClick={onClose}
                >
                  {isEn ? 'Keep Exploring' : '继续逛首页'}
                </ActionButton>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
