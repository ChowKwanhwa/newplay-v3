import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import Lenis from 'lenis';
import { Navbar } from './components/Navbar';
import { RoninHero } from './components/RoninHero';
import { IntroAndMarket } from './components/IntroAndMarket';
import { PlayAndAgent } from './components/PlayAndAgent';
import { TeamWorkshopFooter } from './components/TeamWorkshopFooter';
import { PremiereModal } from './components/PremiereModal';
import { GamePreviewModal } from './components/GamePreviewModal';
import { FortuneModal } from './components/FortuneModal';
import { ScrollProgressDock } from './components/ScrollProgressDock';
import { PlaiCursorCompanion } from './components/PlaiCursorCompanion';
import { GamesHubPage } from './pages/GamesHubPage';
import { LieFlatPage } from './pages/LieFlatPage';
import { PlaiJumpPage } from './pages/PlaiJumpPage';
import { Plai2048Page } from './pages/Plai2048Page';
import { ClassicCardsPage } from './pages/ClassicCardsPage';
import { StudioPage } from './pages/StudioPage';
import { NewCoinPage } from './pages/NewCoinPage';
import { CooperationPage } from './pages/CooperationPage';
import { AboutPage } from './pages/AboutPage';
import { NodesPage } from './pages/NodesPage';
import { getSiteContent, type HeroDeckCard } from './data/content';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { RouterProvider, useRouter, type AppRoute } from './router/RouterContext';

const ROUTE_TITLES: Record<AppRoute, { zh: string; en: string }> = {
  '/': { zh: 'NewPlay · 年轻人的数字娱乐空间', en: 'NewPlay · Digital Playground for the Next Gen' },
  '/games/': { zh: '好玩宇宙 · NewPlay', en: 'Game Universe · NewPlay' },
  '/lieflat/': { zh: '躺平发育 · NewPlay', en: 'Lie Flat Defense · NewPlay' },
  '/jump/': { zh: '普莱跳一跳 · NewPlay', en: 'Plai Sky Jump · NewPlay' },
  '/2048/': { zh: '普莱 2048 · NewPlay', en: 'Plai 2048 · NewPlay' },
  '/classic/': { zh: '经典棋牌 · NewPlay', en: 'Classic Cards Club · NewPlay' },
  '/studio/': { zh: '普莱 AI 工作室 · NewPlay', en: 'Plai AI Studio · NewPlay' },
  '/newcoin/': { zh: 'NewCoin 生态 · NewPlay', en: 'NewCoin Ecosystem · NewPlay' },
  '/cooperation/': { zh: '合作 · 一起创造 · NewPlay', en: 'Cooperation · NewPlay' },
  '/about/': { zh: '关于 NewPlay · Play New.', en: 'About NewPlay · Play New.' },
  '/nodes/': { zh: '节点计划 · Coming Soon · NewPlay', en: 'Genesis Nodes · Coming Soon · NewPlay' },
};

function NewPlayShell() {
  const { lang, isEn } = useLanguage();
  const { route } = useRouter();
  const { gameCards } = getSiteContent(lang);

  const [premiereOpen, setPremiereOpen] = useState(false);
  const [fortuneOpen, setFortuneOpen] = useState(false);
  const [fortuneSignId, setFortuneSignId] = useState<number>(0);
  const [previewGameId, setPreviewGameId] = useState<string | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const entry = ROUTE_TITLES[route] ?? ROUTE_TITLES['/'];
    document.title = isEn ? entry.en : entry.zh;
  }, [route, isEn]);

  useEffect(() => {
    lenisRef.current?.scrollTo(0, { immediate: true });
  }, [route]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({
      duration: 1.08,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;
    let rafId = 0;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenisRef.current = null;
      lenis.destroy();
    };
  }, []);

  useEffect(() => {
    const anyModalOpen = premiereOpen || fortuneOpen || Boolean(previewGameId);
    if (anyModalOpen) {
      lenisRef.current?.stop();
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      lenisRef.current?.start();
    }
    return () => {
      document.body.style.overflow = '';
      lenisRef.current?.start();
    };
  }, [premiereOpen, fortuneOpen, previewGameId]);

  function openFortune(signId = 0) {
    setFortuneSignId(signId);
    setFortuneOpen(true);
  }

  function handleSelectDeckCard(card: HeroDeckCard) {
    const matched = gameCards.find((g) => g.id === card.id);
    if (matched) {
      setPreviewGameId(matched.id);
      return;
    }
    const target = document.querySelector(card.targetSection);
    target?.scrollIntoView({ behavior: 'smooth' });
  }

  const activePreviewGame = previewGameId
    ? gameCards.find((g) => g.id === previewGameId) ?? null
    : null;

  return (
    <div className="min-h-screen bg-[#0a1333] text-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-xl focus:bg-[#ffe44d] focus:px-4 focus:py-2 focus:font-bold focus:text-[#0a1333]"
      >
        {isEn ? 'Skip to main content' : '跳至主要内容'}
      </a>

      {route === '/' && <ScrollProgressDock />}
      <PlaiCursorCompanion />
      <Navbar onOpenPremiere={() => setPremiereOpen(true)} />

      <main id="main-content">
        <AnimatePresence mode="wait">
          <motion.div
            key={route}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            {route === '/' && (
              <>
                <RoninHero
                  onOpenPremiere={() => setPremiereOpen(true)}
                  onOpenFortune={openFortune}
                  onSelectDeckCard={handleSelectDeckCard}
                />
                <IntroAndMarket />
                <PlayAndAgent
                  onSelectGame={(game) => setPreviewGameId(game.id)}
                  onOpenFortune={() => openFortune(0)}
                />
                <TeamWorkshopFooter />
              </>
            )}
            {route === '/games/' && <GamesHubPage onOpenFortune={() => openFortune(0)} />}
            {route === '/lieflat/' && <LieFlatPage />}
            {route === '/jump/' && <PlaiJumpPage />}
            {route === '/2048/' && <Plai2048Page />}
            {route === '/classic/' && <ClassicCardsPage />}
            {route === '/studio/' && <StudioPage />}
            {route === '/newcoin/' && <NewCoinPage />}
            {route === '/cooperation/' && <CooperationPage />}
            {route === '/about/' && <AboutPage onOpenPremiere={() => setPremiereOpen(true)} />}
            {route === '/nodes/' && <NodesPage />}
          </motion.div>
        </AnimatePresence>
      </main>

      <PremiereModal open={premiereOpen} onClose={() => setPremiereOpen(false)} />
      <FortuneModal
        open={fortuneOpen}
        initialSignId={fortuneSignId}
        onClose={() => setFortuneOpen(false)}
      />
      <GamePreviewModal game={activePreviewGame} onClose={() => setPreviewGameId(null)} />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <RouterProvider>
        <NewPlayShell />
      </RouterProvider>
    </LanguageProvider>
  );
}
