import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, Search, Sparkles, Zap } from 'lucide-react';
import { getHubGames } from '../data/gamesContent';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLink } from '../router/RouterContext';
import { arcadeAudio } from '../utils/arcadeAudio';
import { ActionButton } from '../components/ActionButton';
import { TiltCard } from '../components/TiltCard';
import { GameSubNav } from '../components/games/GameSubNav';
import { MemoryMatchGame } from '../components/games/MemoryMatchGame';

interface GamesHubPageProps {
  onOpenFortune: () => void;
}

type FilterKey = 'all' | 'strategy' | 'casual' | 'puzzle';

export function GamesHubPage({ onOpenFortune }: GamesHubPageProps) {
  const { lang, isEn } = useLanguage();
  const games = useMemo(() => getHubGames(lang), [lang]);

  const [filter, setFilter] = useState<FilterKey>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return games.filter((g) => {
      if (filter !== 'all' && g.category !== filter) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.subtitle.toLowerCase().includes(q) ||
        g.desc.toLowerCase().includes(q) ||
        g.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [games, filter, query]);

  const filterTabs: { key: FilterKey; label: string }[] = isEn
    ? [
        { key: 'all', label: `All (${games.length})` },
        { key: 'strategy', label: 'Strategy' },
        { key: 'casual', label: 'Casual' },
        { key: 'puzzle', label: 'Puzzle' },
      ]
    : [
        { key: 'all', label: `全部玩法 (${games.length})` },
        { key: 'strategy', label: '策略' },
        { key: 'casual', label: '休闲' },
        { key: 'puzzle', label: '益智' },
      ];

  return (
    <div className="min-h-screen bg-[#060d26] text-white">
      <GameSubNav />

      {/* Cinematic Video Hero */}
      <section className="relative overflow-hidden pb-16 pt-12 sm:pb-24 sm:pt-16">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <video
            autoPlay
            muted
            loop
            playsInline
            poster="/assets/generated/games/hub-universe-hero.webp"
            className="h-full w-full object-cover object-center opacity-75"
          >
            <source src="/assets/generated/games/hub-universe-loop.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-r from-[#050b1f] via-[#050b1f]/94 via-42% to-[#050b1f]/18" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#060d26] via-transparent to-[#050b1f]/60" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="max-w-2xl"
          >
            <span className="np-latin inline-flex items-center gap-2 rounded-full border border-[#0be08b]/45 bg-[#0be08b]/14 px-3.5 py-1 text-xs font-black tracking-[0.18em] text-[#a8f5d5]">
              <Sparkles className="h-3.5 w-3.5" />
              {isEn ? 'NEWPLAY GAME UNIVERSE' : 'NEWPLAY 好玩宇宙'}
            </span>

            <h1 className="mt-5 text-5xl font-black leading-[1.03] tracking-[-0.04em] sm:text-7xl lg:text-[84px]">
              {isEn ? (
                <>
                  NEXT ROUND.
                  <br />
                  <span className="np-hero-gradient-latin">NEW WORLD.</span>
                </>
              ) : (
                <>
                  <span className="np-home-zh">下一局，</span>
                  <br />
                  <span className="np-hero-gradient-latin np-home-zh">换个世界。</span>
                </>
              )}
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-blue-100/85 sm:text-lg">
              {isEn
                ? 'Zero grind, pure arcade chemistry. Every single game world below is instantly playable right in your browser—jump in with Plai.'
                : '不必擅长，喜欢就玩。以下 4 大潮流游戏世界全部内置高能可玩体验，点开即刻与普莱开局！'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <ActionButton variant="arcade" tone="yellow" size="lg" href="/lieflat/">
                {isEn ? 'Play Lie Flat Defense' : '开玩《躺平发育》'}
              </ActionButton>
              <ActionButton variant="cyber" tone="mint" size="lg" href="#hub-catalog">
                {isEn ? 'Browse All Worlds' : '探索全部世界'}
              </ActionButton>
            </div>
          </motion.div>

          {/* 3 Tactile Pop-Sticker Quick Launch Pills */}
          <div className="mt-12 grid gap-4 sm:grid-cols-3">
            {[
              {
                eyebrow: isEn ? 'INSTANT ARCADE' : '随手来一局',
                title: isEn ? 'Plai Sky Jump' : '普莱跳一跳',
                mark: '↗',
                bg: '#8ee8ff',
                href: '/jump/',
                action: null as null | (() => void),
              },
              {
                eyebrow: isEn ? 'DAILY SPARK' : '给今天一点好运',
                title: isEn ? 'Zodiac Fortune' : '12 星座幸运签',
                mark: '✦',
                bg: '#ffe44d',
                href: null as null | string,
                action: onOpenFortune,
              },
              {
                eyebrow: isEn ? 'CRYSTAL PUZZLE' : '动动脑秒上手',
                title: isEn ? 'Neon 2048' : '普莱 2048',
                mark: '⚡',
                bg: '#c9bcff',
                href: '/2048/',
                action: null as null | (() => void),
              },
            ].map((pill, idx) => {
              const inner = (
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + idx * 0.08 }}
                  whileHover={{ y: -5, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  style={{
                    backgroundColor: pill.bg,
                    boxShadow: '0 6px 0 #040a24, 0 18px 36px rgba(3,9,32,0.45)',
                  }}
                  className="group flex h-full items-center justify-between rounded-[22px] border-2 border-[#051030] px-6 py-5 text-left text-[#0a163b]"
                >
                  <div>
                    <span className="np-latin block text-[11px] font-black tracking-wider opacity-75">
                      {pill.eyebrow}
                    </span>
                    <strong className="mt-1 block text-2xl font-black tracking-tight">
                      {pill.title}
                    </strong>
                  </div>
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#0a163b] bg-white text-xl font-black shadow-[3px_3px_0_#0a163b] transition-transform group-hover:-rotate-6 group-hover:scale-110">
                    {pill.mark}
                  </span>
                </motion.div>
              );

              return pill.href ? (
                <AppLink
                  key={pill.title}
                  href={pill.href}
                  onClick={() => arcadeAudio.playClick()}
                  data-plai-hint={isEn ? 'Play now!' : '秒开!'}
                  className="block"
                >
                  {inner}
                </AppLink>
              ) : (
                <button
                  key={pill.title}
                  type="button"
                  onClick={() => {
                    arcadeAudio.playClick();
                    pill.action?.();
                  }}
                  data-plai-hint={isEn ? 'Draw fortune!' : '抽签!'}
                  className="w-full cursor-pointer text-left"
                >
                  {inner}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Catalog Grid with Search & Spring Tabs */}
      <section id="hub-catalog" className="relative py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-extrabold tracking-widest text-[#0be08b]">
                {isEn ? 'FROM FAMILIAR TO ELECTRIC' : '从熟悉，到新鲜。'}
              </p>
              <h2 className="mt-2 text-3xl font-black tracking-tight sm:text-5xl">
                {isEn ? 'Pick Your Arena.' : '每一种好玩，都有自己的主场。'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-blue-200/70" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={isEn ? 'Search games...' : '搜索游戏或玩法...'}
                  aria-label={isEn ? 'Search games' : '搜索游戏'}
                  className="h-10 w-52 rounded-xl border border-white/18 bg-[#0b163d] pl-10 pr-3.5 text-xs font-bold text-white placeholder:text-blue-200/50 focus:border-[#0be08b] focus:outline-none sm:w-60"
                />
              </label>

              <div
                role="tablist"
                aria-label={isEn ? 'Game category filter' : '游戏分类筛选'}
                className="flex items-center gap-1 rounded-xl border border-white/14 bg-[#0b163d]/90 p-1"
              >
                {filterTabs.map((t) => {
                  const active = filter === t.key;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        arcadeAudio.playClick();
                        setFilter(t.key);
                      }}
                      className={`relative cursor-pointer rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                        active ? 'text-[#051030]' : 'text-blue-100/80 hover:text-white'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="hub-filter-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 -z-0 rounded-lg bg-[#ffe44d]"
                        />
                      )}
                      <span className="relative z-10">{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="mt-10 rounded-3xl border border-white/12 bg-[#0b163d]/60 p-12 text-center">
              <p className="text-base font-bold text-blue-100">
                {isEn ? 'No games match your filter.' : '没有找到符合条件的游戏。'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilter('all');
                  setQuery('');
                }}
                className="mt-4 cursor-pointer rounded-xl bg-[#ffe44d] px-4 py-2 text-xs font-black text-[#051030]"
              >
                {isEn ? 'Reset Filters' : '重置筛选'}
              </button>
            </div>
          ) : (
            <div className="mt-10 grid gap-7 md:grid-cols-2">
              {filtered.map((game, idx) => (
                <motion.div
                  key={game.id}
                  layout
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.48, delay: idx * 0.06 }}
                >
                  <TiltCard
                    maxTilt={4.5}
                    className="group h-full overflow-hidden rounded-[28px] border border-white/14 bg-[#0d1943] shadow-[0_24px_65px_rgba(2,7,25,0.6)]"
                  >
                    <AppLink
                      href={game.route}
                      onClick={() => arcadeAudio.playClick()}
                      data-plai-hint={isEn ? 'Enter world!' : '进入主场!'}
                      className="flex h-full flex-col"
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#070f2e]">
                        <img
                          src={game.image}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = game.fallbackImage;
                          }}
                          alt={game.title}
                          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-107"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0d1943] via-[#0d1943]/20 to-transparent" />
                        <div className="absolute left-4 top-4 flex items-center gap-2">
                          <span
                            style={{ backgroundColor: game.accent }}
                            className="np-latin rounded-lg px-2.5 py-1 text-[11px] font-black text-[#061030] shadow-md"
                          >
                            {game.badge}
                          </span>
                          <span className="rounded-lg border border-white/20 bg-[#060f2e]/75 px-2.5 py-1 text-[11px] font-bold text-blue-100 backdrop-blur-md">
                            {game.categoryLabel}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-6 sm:p-7">
                        <div>
                          <span className="np-latin text-[11px] font-extrabold tracking-widest text-[#a8f5d5]">
                            {game.eyebrow}
                          </span>
                          <h3
                            className={`mt-2 text-3xl font-black tracking-tight sm:text-4xl ${
                              game.useGameFont ? 'np-game-title text-[#ffe04b]' : 'text-white'
                            }`}
                          >
                            {game.title}
                          </h3>
                          <p className="mt-1.5 text-base font-extrabold text-blue-100">
                            {game.subtitle}
                          </p>
                          <p className="mt-2.5 text-sm leading-relaxed text-blue-200/80">
                            {game.desc}
                          </p>
                        </div>

                        <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-200/75">
                            <Zap className="h-3.5 w-3.5 text-[#ffe44d]" />
                            {game.stats}
                          </span>
                          <span
                            style={{ backgroundColor: game.accent }}
                            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#051030] px-4 py-2 text-xs font-black text-[#051030] shadow-[3px_3px_0_#234bff] transition-transform group-hover:-translate-y-0.5"
                          >
                            {game.cta}
                            <ArrowUpRight className="h-4 w-4" />
                          </span>
                        </div>
                      </div>
                    </AppLink>
                  </TiltCard>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Embedded Playable 30s Flash Memory Match */}
      <section className="relative py-12 pb-24 sm:py-16 sm:pb-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <MemoryMatchGame />
        </div>
      </section>
    </div>
  );
}
