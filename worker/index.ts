import { gameService } from './game/src/service';
import { BASE, json } from './game/src/http';

const LEGACY_PREFIXES = [
  '/fortune',
  '/payment',
  '/information',
  '/_astro/',
  '/assets/games/',
  '/assets/business/',
  '/assets/home/',
  '/fonts/noto-sc-site.woff2',
  '/fonts/qingke-site.woff2',
  '/fonts/site-glyphs.css',
  '/fonts.css',
  '/sitemap.xml',
  '/robots.txt',
];

function isLegacyPath(pathname: string) {
  return LEGACY_PREFIXES.some((prefix) => {
    if (prefix.endsWith('/') || prefix.includes('.')) {
      return pathname === prefix || pathname.startsWith(prefix);
    }
    return pathname === prefix || pathname.startsWith(prefix + '/');
  });
}

const STATIC_PREFIXES = ['/assets/', '/fonts/'];
const STATIC_FILE = /\.(?:webp|png|jpe?g|gif|svg|avif|mp4|webm|mp3|wav|ogg|woff2?|ttf|otf|css|js|mjs|json|map|ico)$/i;

/** Paths that must be a real file, never the SPA shell. Game frames under /play/ load without .html. */
function isStaticPath(pathname: string) {
  return STATIC_PREFIXES.some((p) => pathname.startsWith(p)) || STATIC_FILE.test(pathname);
}

export default {
  async fetch(request: Request, env: Record<string, any>) {
    const url = new URL(request.url);

    // Canonical redirect: www.newplay.game -> newplay.game
    if (url.hostname === 'www.newplay.game') {
      url.hostname = 'newplay.game';
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 308);
    }

    // Game accounts, leaderboards and points (same-origin API).
    if (url.pathname === BASE || url.pathname.startsWith(BASE + '/')) {
      return gameService(request, env);
    }
    if (url.pathname.startsWith('/api/')) {
      return json({ error: 'not_found' }, 404);
    }

    // Preserve remaining legacy routes (/fortune, /payment, /information) via LEGACY_SITE
    // All 5 game pages + /studio, /newcoin, /cooperation, /about, /nodes are served natively by newplay-v2 SPA!
    if (env.LEGACY_SITE && isLegacyPath(url.pathname)) {
      return env.LEGACY_SITE.fetch(request);
    }

    const res: Response = await env.ASSETS.fetch(request);
    // A missing static file falls back to index.html; with the year-long immutable cache on
    // /assets/* that HTML would stick in browsers as a broken image. Return a real 404 instead.
    if (isStaticPath(url.pathname) && (res.headers.get('content-type') ?? '').startsWith('text/html')) {
      return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
    }
    return res;
  },
};
