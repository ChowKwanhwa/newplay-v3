import { useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Trophy } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { ActionButton } from '../components/ActionButton';
import { TiltCard } from '../components/TiltCard';
import { GameSubNav } from '../components/games/GameSubNav';
import { ClassicHandGame } from '../components/games/ClassicHandGame';

export function ClassicCardsPage() {
  const { isEn } = useLanguage();
  const [mode, setMode] = useState<'human' | 'agent'>('human');

  const winners =
    mode === 'human'
      ? [
          { rank: '02', title: isEn ? 'Runner-Up' : '亚军', name: isEn ? 'MoonSoda' : '月亮汽水', score: '920', color: '#94b8ff', h: 'h-32' },
          { rank: '01', title: isEn ? 'Champion' : '冠军', name: isEn ? 'AstroOrange' : '星际橙', score: '980', color: '#ffe44d', h: 'h-44' },
          { rank: '03', title: isEn ? '3rd Place' : '季军', name: isEn ? 'PixelOolong' : '像素乌龙', score: '875', color: '#0be08b', h: 'h-24' },
        ]
      : [
          { rank: '02', title: isEn ? 'Runner-Up' : '亚军', name: 'PLAI-Beta 02', score: '955', color: '#94b8ff', h: 'h-32' },
          { rank: '01', title: isEn ? 'Champion' : '冠军', name: 'PLAI-Alpha 01', score: '995', color: '#c084fc', h: 'h-44' },
          { rank: '03', title: isEn ? '3rd Place' : '季军', name: 'PLAI-Gamma 03', score: '910', color: '#0be08b', h: 'h-24' },
        ];

  return (
    <div className="min-h-screen bg-[#070f2e] text-white">
      <GameSubNav />

      {/* Cobalt Esports Club Hero */}
      <section className="relative overflow-hidden pb-14 pt-10 sm:pb-20 sm:pt-14">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src="/assets/generated/games/classic-club-wide.webp"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = '/assets/generated/deck-poker.webp';
            }}
            alt={isEn ? 'Classic Cards Club' : '经典棋牌'}
            className="h-full w-full object-cover object-center opacity-52"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070f2e] via-[#070f2e]/84 to-[#070f2e]/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070f2e] via-transparent to-[#070f2e]/65" />
        </div>

        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <span className="np-latin inline-flex items-center gap-2 rounded-full border border-[#ff7aa8]/45 bg-[#ff7aa8]/14 px-3.5 py-1 text-xs font-black tracking-[0.18em] text-[#ffc2d6]">
              <Sparkles className="h-3.5 w-3.5 text-[#ffe44d]" />
              {isEn ? 'NEWPLAY CYBER CARD CLUB · ZERO WAGERING' : '经典棋牌 · 纯策略零下注'}
            </span>

            <h1 className="mt-4 text-5xl font-black leading-[1.04] tracking-tight sm:text-7xl">
              {isEn ? (
                <>
                  READ THE TABLE.
                  <br />
                  <span className="text-[#ffe44d]">FLIP THE SCRIPT.</span>
                </>
              ) : (
                <>
                  这手，
                  <br />
                  <span className="text-[#ffe44d]">不按套路。</span>
                </>
              )}
            </h1>

            <p className="mt-4 max-w-xl text-base text-blue-100/85 sm:text-lg">
              {isEn
                ? 'Sharpen your tabletop instincts with fanned 3D cards, real-time combo checks, and opt-in PLAI AI Co-Pilot coaching.'
                : '把默契打出来，把思路玩开。3D 扇形手牌实战台 + 可控授权的 PLAI AI 托管陪练，从一手牌遇见新搭档。'}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <ActionButton variant="arcade" tone="yellow" size="lg" href="#classic-table">
                {isEn ? 'Deal a Hand Now' : '先试一手牌'}
              </ActionButton>
              <ActionButton variant="cyber" tone="mint" size="lg" href="#classic-podium">
                {isEn ? 'Champion Podium' : '查看冠军舞台'}
              </ActionButton>
            </div>
          </motion.div>

          {/* Floating 3D Holographic Ace Card */}
          <div className="hidden justify-end lg:flex">
            <TiltCard
              maxTilt={9}
              className="relative h-[360px] w-[265px] rotate-[5deg] overflow-hidden rounded-[28px] border-4 border-[#ffe44d] bg-gradient-to-b from-[#fffbe8] to-[#e9f0ff] p-5 text-[#17309e] shadow-[14px_16px_0_#234bff,0_24px_60px_rgba(0,0,0,0.65)]"
            >
              <div className="flex items-start justify-between">
                <b className="np-latin text-4xl font-black leading-none">
                  A<span className="block text-2xl">♠</span>
                </b>
                <span className="np-latin rounded-lg bg-[#0be08b] px-2.5 py-1 text-[10px] font-black text-[#051030]">
                  GOOD COMPANY
                </span>
              </div>
              <img
                src="/assets/generated/deck-poker.webp"
                alt="Plai Card Ace"
                className="mt-3 h-[240px] w-full rounded-2xl object-cover shadow-md"
              />
            </TiltCard>
          </div>
        </div>
      </section>

      {/* Tabletop Games Ticker */}
      <div className="border-y border-white/12 bg-[#234bff] py-3 text-center text-xs font-black tracking-wider text-[#fff4b5] sm:text-sm">
        {isEn
          ? 'POKER · GUANDAN · DOUDIZHU · MAHJONG · BIG TWO · PURE STRATEGY CLUB'
          : '掼蛋 / 斗地主 / 麻将 / 跑得快 / 十三水 · 纯策略脑力玩法方向探索中'}
      </div>

      {/* Playable Table + PLAI Co-Pilot */}
      <section id="classic-table" className="relative py-16 sm:py-22">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ClassicHandGame />
        </div>
      </section>

      {/* Champion Podium (Demo Stage) */}
      <section id="classic-podium" className="relative pb-24 pt-6 sm:pb-28">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-[30px] border border-white/14 bg-[#0d1948]/90 p-6 sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffe44d]/40 bg-[#ffe44d]/12 px-3 py-1 text-[11px] font-black text-[#ffe44d]">
                  <Trophy className="h-3.5 w-3.5" />
                  {isEn ? 'DEMO PODIUM · SAMPLE PRACTICE SCORES' : '演示冠军舞台 · 虚构练习分'}
                </span>
                <h2 className="mt-3 text-3xl font-black sm:text-4xl">
                  {isEn ? 'Sharp Minds Own the Spotlight.' : '好思路，站上高光。'}
                </h2>
              </div>

              <div className="flex gap-1.5 rounded-xl border border-white/14 bg-[#060e2a] p-1">
                {(['human', 'agent'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setMode(tab)}
                    className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-black transition ${
                      mode === tab
                        ? 'bg-[#ffe44d] text-[#051030]'
                        : 'text-blue-100/75 hover:text-white'
                    }`}
                  >
                    {tab === 'human'
                      ? isEn
                        ? 'Human Arena'
                        : '真人竞技榜'
                      : isEn
                      ? 'Agent Practice'
                      : 'Agent 练习榜'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-10 grid grid-cols-3 items-end gap-3 sm:gap-6">
              {winners.map((w) => (
                <div key={w.rank + mode} className="flex flex-col items-center text-center">
                  <span className="np-latin text-xs font-black text-blue-200/75">{w.title}</span>
                  <b className="mt-1 text-sm font-black text-white sm:text-lg">{w.name}</b>
                  <div
                    style={{ borderColor: w.color }}
                    className={`mt-3 flex w-full flex-col items-center justify-center rounded-t-2xl border-2 border-b-0 bg-gradient-to-b from-white/12 to-white/[0.02] px-2 ${w.h}`}
                  >
                    <span style={{ color: w.color }} className="np-latin text-2xl font-black sm:text-4xl">
                      {w.score}
                    </span>
                    <span className="mt-1 text-[11px] font-bold text-blue-200/70">
                      {isEn ? 'Practice Pts' : '示例练习分'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-6 text-center text-xs text-blue-200/60">
              {isEn
                ? 'Human & Agent leaderboards are strictly separated. Demo showcase only.'
                : '真人竞技榜不接收 AI 辅助成绩；当前榜单为本地演示样例。'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
