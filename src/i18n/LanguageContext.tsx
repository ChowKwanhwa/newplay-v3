import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang = 'zh' | 'en';

const STORAGE_KEY = 'newplay_v2_lang';

function detectInitialLang(): Lang {
  if (typeof window === 'undefined') return 'zh';

  // 1. Explicit URL query override (?lang=en or ?lang=zh)
  try {
    const param = new URLSearchParams(window.location.search).get('lang')?.toLowerCase();
    if (param === 'en' || param === 'zh') return param;
  } catch {
    // ignore URL parse errors
  }

  // 2. Persisted user selection
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {
    // ignore storage access errors
  }

  // 3. Browser / OS system language detection
  const langs: string[] = [];
  if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
    langs.push(...navigator.languages);
  }
  if (navigator.language) {
    langs.push(navigator.language);
  }
  const primary = (langs[0] || 'zh').toLowerCase();
  return primary.startsWith('zh') ? 'zh' : 'en';
}

interface LanguageContextValue {
  lang: Lang;
  setLang: (next: Lang) => void;
  isEn: boolean;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'zh',
  setLang: () => {},
  isEn: false,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => detectInitialLang());

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage quota errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, isEn: lang === 'en' }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
