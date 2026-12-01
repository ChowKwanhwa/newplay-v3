import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Globe, Menu, X } from 'lucide-react';
import { getSiteContent } from '../data/content';
import { useLanguage, type Lang } from '../i18n/LanguageContext';
import { AppLink, useRouter } from '../router/RouterContext';
import { ActionButton } from './ActionButton';
import { AccountButton } from '../account/AccountButton';

interface NavbarProps {
  onOpenPremiere: () => void;
}

const LANG_OPTIONS: { code: Lang; label: string; short: string }[] = [
  { code: 'zh', label: '简体中文', short: '中文' },
  { code: 'en', label: 'English', short: 'EN' },
];

export function Navbar({ onOpenPremiere }: NavbarProps) {
  const { lang, setLang, isEn } = useLanguage();
  const { route } = useRouter();
  const { navItems } = getSiteContent(lang);
  const isGameRoute =
    route === '/games/' ||
    route === '/lieflat/' ||
    route === '/jump/' ||
    route === '/2048/' ||
    route === '/stack/' ||
    route === '/snake/' ||
    route === '/leaderboard/' ||
    route === '/classic/';

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const langMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setLangOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const currentLangOption = LANG_OPTIONS.find((o) => o.code === lang) ?? LANG_OPTIONS[0];

  return (
    <header
      id="top"
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'border-b border-white/10 bg-[#050b1f]/86 shadow-[0_12px_40px_rgba(3,9,30,0.56)] backdrop-blur-xl'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <AppLink
          href="/"
          aria-label={isEn ? 'NewPlay Home' : 'NewPlay 首页'}
          className="group flex items-center gap-2.5 focus-visible:rounded-lg"
        >
          <img
            src="/assets/brand/newplay-logo.svg"
            alt="NewPlay"
            width={132}
            height={38}
            className="h-8 w-auto brightness-[1.48] saturate-125 drop-shadow-[0_0_16px_rgba(92,190,255,0.52)] transition-transform duration-300 group-hover:scale-[1.04] sm:h-9"
          />
        </AppLink>

        <nav aria-label={isEn ? 'Primary Navigation' : '主导航'} className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const active =
              (item.href === '/' && route === '/') ||
              (item.href === '/games/' && isGameRoute) ||
              (item.href !== '/' && item.href !== '/games/' && item.href === route);
            return (
              <AppLink
                key={item.href + item.label}
                href={item.href}
                className={`relative rounded-lg px-3.5 py-2 text-[13px] font-bold transition-all duration-200 ${
                  active
                    ? 'bg-white/12 text-[#ffe44d]'
                    : 'text-blue-100/80 hover:bg-white/10 hover:text-[#ffe44d]'
                }`}
              >
                {item.label}
              </AppLink>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Language Switcher Dropdown (Visible on both Desktop & Mobile) */}
          <div ref={langMenuRef} className="relative">
            <button
              type="button"
              data-lang-trigger
              onClick={() => setLangOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={langOpen}
              aria-label={isEn ? 'Switch language' : '切换语言'}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-[#081234]/75 px-2.5 text-xs font-extrabold text-blue-50 backdrop-blur-md transition hover:border-[#0be08b]/70 hover:text-[#ffe44d] sm:h-10 sm:px-3"
            >
              <Globe className="h-3.5 w-3.5 text-[#0be08b]" />
              <span className="np-latin">{currentLangOption.short}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 opacity-75 transition-transform duration-200 ${
                  langOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {langOpen && (
                <motion.div
                  role="menu"
                  aria-label={isEn ? 'Language Options' : '语言选择'}
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.96 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute right-0 mt-2 w-36 overflow-hidden rounded-2xl border border-white/18 bg-[#091438]/96 p-1.5 shadow-[0_20px_50px_rgba(2,6,22,0.75)] backdrop-blur-2xl"
                >
                  {LANG_OPTIONS.map((opt) => {
                    const active = opt.code === lang;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        role="menuitemradio"
                        aria-checked={active}
                        data-lang-option={opt.code}
                        onClick={() => {
                          setLang(opt.code);
                          setLangOpen(false);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                          active
                            ? 'bg-[#234bff] text-white'
                            : 'text-blue-100/85 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {active && <Check className="h-3.5 w-3.5 text-[#ffe44d]" />}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="hidden sm:inline-flex">
            <ActionButton
              variant="ticket"
              size="sm"
              showPlay
              showArrow={false}
              magnetic={false}
              onClick={onOpenPremiere}
            >
              {isEn ? 'Premiere' : '活动预告'}
            </ActionButton>
          </div>

          <div className="hidden md:inline-flex">
            <ActionButton
              variant="cyber"
              tone="cobalt"
              size="sm"
              href="/games/"
              magnetic={false}
            >
              {isEn ? 'Explore Games' : '发现游戏'}
            </ActionButton>
          </div>

          <AccountButton />

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? (isEn ? 'Close menu' : '关闭导航') : isEn ? 'Open menu' : '打开导航'}
            aria-expanded={menuOpen}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border-2 border-white/25 bg-white/10 text-white transition hover:border-[#ffe44d] hover:text-[#ffe44d] sm:h-10 sm:w-10 lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="border-b border-white/10 bg-[#0d1842]/96 px-4 pb-5 pt-3 shadow-2xl backdrop-blur-2xl lg:hidden"
          >
            <nav className="grid grid-cols-2 gap-2.5" aria-label={isEn ? 'Mobile Navigation' : '移动端主导航'}>
              {navItems.map((item) => (
                <AppLink
                  key={item.href + item.label}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl border border-white/15 bg-white/6 px-3.5 py-2.5 text-sm font-bold text-blue-50 transition hover:border-[#0be08b] hover:bg-white/14"
                >
                  {item.label}
                </AppLink>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenPremiere();
                }}
                className="rounded-xl border border-[#ffe44d]/50 bg-[#ffe44d]/15 px-3.5 py-2.5 text-left text-sm font-extrabold text-[#ffe44d]"
              >
                {isEn ? '▶ Premiere Teaser' : '▶ 精彩活动预告'}
              </button>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
