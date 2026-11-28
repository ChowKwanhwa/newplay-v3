import { motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { ActionButton } from '../components/ActionButton';
import { GameSubNav } from '../components/games/GameSubNav';
import { PlaiJumpGame } from '../components/games/PlaiJumpGame';

export function PlaiJumpPage() {
  const { isEn } = useLanguage();

  return (
    <div className="min-h-screen bg-[#061030] text-white">
      <GameSubNav />

      {/* Bold Electric-Cyan & Cobalt Hero */}
      <section className="relative overflow-hidden pb-12 pt-10 sm:pb-16 sm:pt-14">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src="/assets/generated/games/jump-sky-wide.webp"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = '/assets/generated/deck-jump.webp';
            }}
            alt={isEn ? 'Plai Sky Jump' : '普莱跳一跳'}
            className="h-full w-full object-cover object-center opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#061030] via-[#061030]/82 to-[#061030]/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#061030] via-transparent to-[#061030]/60" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl"
          >
            <span className="np-latin inline-flex items-center gap-2 rounded-full border border-[#59d2ff]/45 bg-[#59d2ff]/14 px-3.5 py-1 text-xs font-black tracking-[0.18em] text-[#bae6fd]">
              <Sparkles className="h-3.5 w-3.5 text-[#ffe44d]" />
              {isEn ? 'ONE MORE JUMP · ARCADE' : '普莱跳一跳 · 节奏街机'}
            </span>

            <h1 className="mt-4 text-5xl font-black leading-[1.05] tracking-tight sm:text-7xl">
              {isEn ? (
                <>
                  LEAP ABOVE
                  <br />
                  <span className="np-hero-gradient-latin">THE ORDINARY.</span>
                </>
              ) : (
                <>
                  轻轻一跃，
                  <br />
                  <span className="np-hero-gradient-latin">跳出日常。</span>
                </>
              )}
            </h1>

            <p className="mt-4 max-w-lg text-base text-blue-100/85 sm:text-lg">
              {isEn
                ? 'Hold to compress, release to soar across neon cyber-islands. Land inside the golden center ring for blazing Perfect combo multipliers.'
                : '按住蓄力、松开起跳！脚踏漂浮霓虹浮岛，精准命中中央金圈即可叠加翻倍 Perfect 连击！'}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <ActionButton variant="arcade" tone="yellow" size="md" href="#jump-arena">
                {isEn ? 'Jump Right In' : '立刻开跳'}
              </ActionButton>
              <ActionButton variant="cyber" tone="mint" size="md" href="/2048/">
                {isEn ? 'Try Neon 2048 Next' : '换局普莱 2048'}
              </ActionButton>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Playable 60fps Jump Console */}
      <section id="jump-arena" className="relative pb-24 pt-4 sm:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <PlaiJumpGame />
        </div>
      </section>
    </div>
  );
}
