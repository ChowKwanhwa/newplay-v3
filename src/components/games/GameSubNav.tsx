import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Gamepad2, Volume2, VolumeX } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { AppLink, useRouter, type AppRoute } from '../../router/RouterContext';
import { arcadeAudio } from '../../utils/arcadeAudio';

interface GameTab {
  route: AppRoute;
  labelZh: string;
  labelEn: string;
  accent: string;
  badge: string;
}

const GAME_TABS: GameTab[] = [
  { route: '/games/', labelZh: '好玩宇宙', labelEn: 'Hub', accent: '#0be08b', badge: 'HUB' },
  { route: '/2048/', labelZh: '普莱 2048', labelEn: '2048', accent: '#0be08b', badge: '2048' },
  { route: '/jump/', labelZh: '普莱跳一跳', labelEn: 'Jump', accent: '#59d2ff', badge: 'JUMP' },
  { route: '/stack/', labelZh: '普莱叠塔', labelEn: 'Stack', accent: '#ffb547', badge: 'STACK' },
  { route: '/snake/', labelZh: '普莱贪吃蛇', labelEn: 'Snake', accent: '#c38bff', badge: 'SNAKE' },
  { route: '/leaderboard/', labelZh: '排行榜', labelEn: 'Leaderboard', accent: '#ffe44d', badge: 'RANK' },
  { route: '/lieflat/', labelZh: '躺平发育', labelEn: 'Lie Flat', accent: '#ffe04b', badge: 'TD' },
  { route: '/classic/', labelZh: '脑力竞技', labelEn: 'Brain Sports', accent: '#ff7aa8', badge: 'CARDS' },
];

export function GameSubNav() {
  const { route } = useRouter();
  const { isEn } = useLanguage();
  const [muted, setMuted] = useState(() => arcadeAudio.isMuted());
  const navRef = useRef<HTMLElement>(null);

  // On narrow screens the tab strip scrolls; keep the current game's tab visible.
  useEffect(() => {
    const nav = navRef.current;
    const tab = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !tab) return;
    nav.scrollLeft = tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2;
  }, [route]);

  return (
    <div className="sticky top-16 z-40 border-b border-white/10 bg-[#060e2a]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        <AppLink
          href="/"
          data-plai-hint={isEn ? 'Back Home' : '回首页'}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-extrabold text-blue-100 transition hover:border-[#ffe44d]/70 hover:text-[#ffe44d]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{isEn ? 'Home' : '返回首页'}</span>
        </AppLink>

        <nav
          ref={navRef}
          aria-label={isEn ? 'Game Worlds Navigation' : '游戏世界导航'}
          className="flex flex-1 items-center gap-1.5 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:justify-center"
        >
          <Gamepad2 className="mr-1 hidden h-4 w-4 shrink-0 text-[#0be08b] md:block" />
          {GAME_TABS.map((tab) => {
            const active = route === tab.route;
            return (
              <AppLink
                key={tab.route}
                href={tab.route}
                aria-current={active ? 'page' : undefined}
                onClick={() => arcadeAudio.playClick()}
                className={`relative inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black transition-colors sm:px-3.5 ${
                  active ? 'text-[#051030]' : 'text-blue-100/80 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="game-subnav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    style={{ backgroundColor: tab.accent }}
                    className="absolute inset-0 -z-10 rounded-xl shadow-[0_0_24px_rgba(11,224,139,0.35)]"
                  />
                )}
                <span>{isEn ? tab.labelEn : tab.labelZh}</span>
              </AppLink>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={() => setMuted(arcadeAudio.toggleMute())}
          aria-label={muted ? (isEn ? 'Unmute Arcade SFX' : '开启街机音效') : isEn ? 'Mute Arcade SFX' : '静音街机音效'}
          title={muted ? (isEn ? 'Sound Off' : '音效已静音') : isEn ? 'Arcade SFX On' : '街机音效已开启'}
          className={`inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-extrabold transition ${
            muted
              ? 'border-white/15 bg-white/5 text-blue-200/70 hover:text-white'
              : 'border-[#0be08b]/50 bg-[#0be08b]/15 text-[#a8f5d5] hover:bg-[#0be08b]/25'
          }`}
        >
          {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          <span className="np-latin hidden sm:inline">{muted ? 'SFX OFF' : 'SFX ON'}</span>
        </button>
      </div>
    </div>
  );
}
