import { useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { useLanguage } from '../i18n/LanguageContext';

const CHAPTERS = [
  { id: 'top', zh: '首屏', en: 'Hero' },
  { id: 'intro', zh: '认识', en: 'Intro' },
  { id: 'market', zh: '市场', en: 'Market' },
  { id: 'ecosystem', zh: '生态', en: 'Eco' },
  { id: 'play-gallery', zh: '宇宙', en: 'Play' },
  { id: 'agent', zh: 'Agent', en: 'Agent' },
  { id: 'team', zh: '小队', en: 'Team' },
  { id: 'workshop', zh: '工坊', en: 'Studio' },
];

export function ScrollProgressDock() {
  const { isEn } = useLanguage();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });
  const [activeId, setActiveId] = useState('top');

  useEffect(() => {
    const elements = CHAPTERS.map((c) => document.getElementById(c.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      { rootMargin: '-32% 0px -48% 0px', threshold: [0.05, 0.2, 0.5] }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      <motion.div
        aria-hidden="true"
        style={{ scaleX }}
        className="pointer-events-none fixed left-0 right-0 top-0 z-[90] h-[3px] origin-left bg-gradient-to-r from-[#234bff] via-[#0be08b] to-[#ffe44d] shadow-[0_0_16px_rgba(11,224,139,0.8)]"
      />

      <nav
        aria-label={isEn ? 'Section navigation' : '章节滚动导航'}
        className="fixed right-4 top-1/2 z-[60] hidden -translate-y-1/2 flex-col items-end gap-1.5 rounded-2xl border border-white/15 bg-[#0a1333]/65 p-2 shadow-[0_14px_40px_rgba(0,0,0,0.35)] backdrop-blur-xl xl:flex"
      >
        {CHAPTERS.map((chapter) => {
          const isActive = activeId === chapter.id;
          return (
            <a
              key={chapter.id}
              href={`#${chapter.id}`}
              className="group flex items-center gap-2 rounded-xl px-2 py-1 text-[11px] font-bold transition-colors"
            >
              <span
                className={`transition-all duration-200 ${
                  isActive
                    ? 'translate-x-0 text-[#ffe44d] opacity-100'
                    : 'translate-x-1 text-blue-100/75 opacity-0 group-hover:translate-x-0 group-hover:opacity-100'
                }`}
              >
                {isEn ? chapter.en : chapter.zh}
              </span>
              <span
                className={`block rounded-full transition-all duration-300 ${
                  isActive
                    ? 'h-5 w-2 bg-[#0be08b] shadow-[0_0_12px_#0be08b]'
                    : 'h-2 w-2 bg-white/35 group-hover:scale-125 group-hover:bg-white'
                }`}
              />
            </a>
          );
        })}
      </nav>
    </>
  );
}
