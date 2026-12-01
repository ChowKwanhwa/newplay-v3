import { createContext, useCallback, useContext, useEffect, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react';

export type AppRoute =
  | '/'
  | '/games/'
  | '/lieflat/'
  | '/jump/'
  | '/2048/'
  | '/classic/'
  | '/studio/'
  | '/newcoin/'
  | '/cooperation/'
  | '/about/'
  | '/nodes/'
  | '/stack/'
  | '/snake/'
  | '/leaderboard/'
  | '/account/'
  | '/privacy/';

const ROUTE_MAP: Record<string, AppRoute> = {
  '/': '/',
  '/games': '/games/',
  '/games/': '/games/',
  '/lieflat': '/lieflat/',
  '/lieflat/': '/lieflat/',
  '/jump': '/jump/',
  '/jump/': '/jump/',
  '/2048': '/2048/',
  '/2048/': '/2048/',
  '/classic': '/classic/',
  '/classic/': '/classic/',
  '/studio': '/studio/',
  '/studio/': '/studio/',
  '/newcoin': '/newcoin/',
  '/newcoin/': '/newcoin/',
  '/cooperation': '/cooperation/',
  '/cooperation/': '/cooperation/',
  '/about': '/about/',
  '/about/': '/about/',
  '/nodes': '/nodes/',
  '/nodes/': '/nodes/',
  '/stack': '/stack/',
  '/stack/': '/stack/',
  '/snake': '/snake/',
  '/snake/': '/snake/',
  '/leaderboard': '/leaderboard/',
  '/leaderboard/': '/leaderboard/',
  '/account': '/account/',
  '/account/': '/account/',
  '/privacy': '/privacy/',
  '/privacy/': '/privacy/',
};

export function normalizeRoute(pathname: string): AppRoute {
  const clean = pathname.split('?')[0].split('#')[0] || '/';
  return ROUTE_MAP[clean] ?? '/';
}

export function isSpaPath(href: string): boolean {
  if (!href || href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:') || href.startsWith('#')) {
    return false;
  }
  const clean = href.split('?')[0].split('#')[0];
  return clean in ROUTE_MAP;
}

interface RouterContextValue {
  route: AppRoute;
  navigate: (to: string, opts?: { hash?: string }) => void;
}

const RouterContext = createContext<RouterContextValue>({
  route: '/',
  navigate: () => {},
});

export function RouterProvider({ children }: { children: ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined' ? normalizeRoute(window.location.pathname) : '/'
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string, opts?: { hash?: string }) => {
    if (typeof window === 'undefined') return;

    if (to.startsWith('#')) {
      if (route !== '/') {
        const search = window.location.search;
        window.history.pushState({}, '', '/' + search + to);
        setRoute('/');
        window.setTimeout(() => {
          document.querySelector(to)?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else {
        document.querySelector(to)?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }

    const [pathAndQuery, hashFromTo] = to.split('#');
    const [pathPart, queryFromTo] = pathAndQuery.split('?');
    const targetHash = opts?.hash ?? (hashFromTo ? `#${hashFromTo}` : '');
    const normalized = normalizeRoute(pathPart);

    // Merge active ?lang=... with any query params supplied in `to`
    const nextParams = new URLSearchParams(queryFromTo || '');
    const currentLang = new URLSearchParams(window.location.search).get('lang');
    if (currentLang && !nextParams.has('lang')) {
      nextParams.set('lang', currentLang);
    }
    const qs = nextParams.toString();
    const nextUrl = normalized + (qs ? `?${qs}` : '') + targetHash;

    if (window.location.pathname + window.location.search + window.location.hash !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }

    setRoute(normalized);

    if (targetHash) {
      window.setTimeout(() => {
        document.querySelector(targetHash)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [route]);

  return (
    <RouterContext.Provider value={{ route, navigate }}>
      {children}
    </RouterContext.Provider>
  );
}

export function useRouter() {
  return useContext(RouterContext);
}

interface AppLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
}

export function AppLink({ href, onClick, children, ...rest }: AppLinkProps) {
  const { navigate } = useRouter();

  function handleClick(e: MouseEvent<HTMLAnchorElement>) {
    onClick?.(e);
    if (e.defaultPrevented) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

    if (href.startsWith('#') || isSpaPath(href)) {
      e.preventDefault();
      navigate(href);
    }
  }

  return (
    <a href={href} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
