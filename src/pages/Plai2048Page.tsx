import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { ActionButton } from '../components/ActionButton';
import { GameSubNav } from '../components/games/GameSubNav';
import { Plai2048Game } from '../components/games/Plai2048Game';

export function Plai2048Page() {
  const { isEn } = useLanguage();

  return (
    <div className="min-h-screen bg-[#060f2d] text-white">
      <GameSubNav />

      {/* Crystal Neon Hero */}
      <section className="relative overflow-hidden pb-12 pt-10 sm:pb-16 sm:pt-14">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src="/assets/generated/games/puzzle-2048-wide.webp"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = '/assets/generated/deck-2048.webp';
            }}
            alt={isEn ? 'Plai 2048' : '普莱 2048'}
            className="h-full w-full object-cover object-center opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060f2d] via-[#060f2d]/84 to-[#060f2d]/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060f2d] via-transparent to-[#060f2d]/60" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl"
          >
            <span className="np-latin inline-flex items-center gap-2 rounded-full border border-[#0be08b]/45 bg-[#0be08b]/14 px-3.5 py-1 text-xs font-black tracking-[0.18em] text-[#a8f5d5]">
              <Sparkles className="h-3.5 w-3.5 text-[#ffe44d]" />
              {isEn ? 'NEON CRYSTAL PUZZLE · 2048' : '普莱 2048 · 霓虹晶格挑战'}
            </span>

            <h1 className="mt-4 text-5xl font-black leading-[1.05] tracking-tight sm:text-7xl">
              {isEn ? (
                <>
                  TINY CUBES.
                  <br />
                  <span className="np-hero-gradient-latin">GOLDEN MERGES.</span>
                </>
              ) : (
                <>
                  小小数字，
                  <br />
                  <span className="np-hero-gradient-latin">大大可能。</span>
                </>
              )}
            </h1>

            <p className="mt-4 max-w-lg text-base text-blue-100/85 sm:text-lg">
              {isEn
                ? 'Slide luminous crystal tiles with spring physics, undo tricky turns anytime, and fuse your way up to the radiant 2048 cube.'
                : '想动动脑时随时开一局！方向键或滑屏丝滑合成发光晶格，支持随时撤销上一步，向耀眼 2048 进发。'}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <ActionButton variant="arcade" tone="mint" size="md" href="#puzzle-arena">
                {isEn ? 'Start Merging' : '立刻开局合成'}
              </ActionButton>
              <ActionButton variant="cyber" tone="lavender" size="md" href="/classic/">
                {isEn ? 'Hit Classic Cards' : '去经典棋牌打一手'}
              </ActionButton>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Playable 2048 Console */}
      <section id="puzzle-arena" className="relative pb-24 pt-4 sm:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Plai2048Game />
        </div>
      </section>
    </div>
  );
}
