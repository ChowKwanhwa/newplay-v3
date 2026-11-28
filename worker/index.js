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

function isLegacyPath(pathname) {
  return LEGACY_PREFIXES.some((prefix) => {
    if (prefix.endsWith('/') || prefix.includes('.')) {
      return pathname === prefix || pathname.startsWith(prefix);
    }
    return pathname === prefix || pathname.startsWith(prefix + '/');
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Canonical redirect: www.newplay.game -> newplay.game
    if (url.hostname === 'www.newplay.game') {
      url.hostname = 'newplay.game';
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 308);
    }

    // Preserve remaining legacy routes (/fortune, /payment, /information) via LEGACY_SITE
    // All 5 game pages + /studio, /newcoin, /cooperation, /about, /nodes are served natively by newplay-v2 SPA!
    if (env.LEGACY_SITE && isLegacyPath(url.pathname)) {
      return env.LEGACY_SITE.fetch(request);
    }

    return env.ASSETS.fetch(request);
  },
};
