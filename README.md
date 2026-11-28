# NewPlay v2 Website

Official NewPlay v2 marketing site & interactive web playground (`https://newplay.game`), built with Vite 6, React 19, TypeScript, Tailwind CSS v4, Framer Motion (`motion`), Lenis smooth scrolling, and Cloudflare Workers Assets.

## Routes Included

- `/` — Midnight Electric-Blue Landing Page (Cyber-Samurai Plai Hero, 5-Card 3D Coverflow, 12-Zodiac Fortune Modal + Canvas Share Poster, Full ZH/EN Bilingual)
- `/games/` — Game Universe Hub + playable 30s Neon Memory Match
- `/lieflat/` — Lie Flat Defense flagship page + real-time playable Midnight Dorm Tactical Lab
- `/jump/` — Plai Sky Jump + 60fps HTML5 Canvas endless arcade
- `/2048/` — Plai 2048 + neon crystal 4x4 puzzle with Undo & Plai live coach
- `/classic/` — Classic Cards Club + 3D fanned hand table & PLAI AI Co-Pilot
- `/studio/` — Plai AI Studio (Mood Music synth + Plai Style lookbook + NC ledger)
- `/newcoin/` — NewCoin Ecosystem (Points & Token dual-track + interactive estimator)
- `/cooperation/` — Cooperation Lab (4 partner tracks + local readiness checklist builder)
- `/about/` — Brand Manifesto, MV Premiere Theater, 3 Pillars & Advisor profile
- `/nodes/` — PLAI Genesis Nodes Coming Soon reveal page

## Local Development

```bash
npm install
npm run dev      # http://127.0.0.1:5178/
npm run build    # tsc -b && vite build
npm run preview  # http://127.0.0.1:4178/
```

## Deploy to Cloudflare Workers

```bash
npx wrangler login
npm run deploy
```

> Note: `worker/index.js` uses Cloudflare Service Binding `LEGACY_SITE -> newplay-website` to preserve legacy routes (`/fortune/`, `/payment/`, `/information/`).
