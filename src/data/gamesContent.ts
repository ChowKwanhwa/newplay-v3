import type { Lang } from '../i18n/LanguageContext';
import type { AppRoute } from '../router/RouterContext';

export interface HubGameCard {
  id: string;
  route: AppRoute;
  category: 'strategy' | 'casual' | 'puzzle';
  categoryLabel: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  desc: string;
  cta: string;
  accent: string;
  badge: string;
  image: string;
  fallbackImage: string;
  useGameFont?: boolean;
  stats: string;
}

export function getHubGames(lang: Lang): HubGameCard[] {
  if (lang === 'en') {
    return [
      {
        id: 'lieflat',
        route: '/lieflat/',
        category: 'strategy',
        categoryLabel: 'Strategy',
        eyebrow: 'MIDNIGHT DORM DEFENSE · PvE',
        title: 'Lie Flat Defense',
        subtitle: 'Stay Cozied Up. Max Out Your Defenses.',
        desc: 'Sprint into a dorm, claim an empty bed, generate coins while snoozing, reinforce your vault door, and deploy plasma turrets against midnight ghosts.',
        cta: 'Enter Dorm Lab',
        accent: '#ffe04b',
        badge: 'FLAGSHIP',
        image: '/assets/generated/games/lieflat-dorm-wide.webp',
        fallbackImage: '/assets/generated/deck-lieflat.webp',
        stats: 'Live Tactical Sandbox · 3 Night Waves',
      },
      {
        id: 'classic',
        route: '/classic/',
        category: 'strategy',
        categoryLabel: 'Strategy',
        eyebrow: 'NEWPLAY CYBER CARD CLUB',
        title: 'Classic Cards Club',
        subtitle: 'Read the Table. Flip the Script.',
        desc: 'Sharp poker & classic tabletop combo practice with 3D fanned cards, instant hand evaluation, and opt-in PLAI AI Co-Pilot takeover controls.',
        cta: 'Hit the Felt',
        accent: '#ff7aa8',
        badge: 'AI CO-PILOT',
        image: '/assets/generated/games/classic-club-wide.webp',
        fallbackImage: '/assets/generated/deck-poker.webp',
        stats: 'Pure Strategy · Zero Wagering',
      },
      {
        id: 'jump',
        route: '/jump/',
        category: 'casual',
        categoryLabel: 'Casual',
        eyebrow: 'ONE MORE JUMP · ARCADE',
        title: 'Plai Sky Jump',
        subtitle: 'Hold to Charge. Leap Into the Neon Sky.',
        desc: 'Feel the rhythmic bounce across glowing cyber-islands. Hit dead-center bullseyes for blazing combo multipliers and push your personal best.',
        cta: 'Play Sky Jump',
        accent: '#59d2ff',
        badge: '60FPS CANVAS',
        image: '/assets/generated/games/jump-sky-wide.webp',
        fallbackImage: '/assets/generated/deck-jump.webp',
        stats: 'Hold / Spacebar · Endless Combos',
      },
      {
        id: '2048',
        route: '/2048/',
        category: 'puzzle',
        categoryLabel: 'Puzzle',
        eyebrow: 'NEON CRYSTAL PUZZLE',
        title: 'Plai 2048',
        subtitle: 'Tiny Cubes. Blazing Golden Merges.',
        desc: 'Slide crystalline neon tiles with silky spring physics, undo tricky moves, and chase the glowing 2048 cube with live Plai hype reactions.',
        cta: 'Play Neon 2048',
        accent: '#0be08b',
        badge: 'SWIPE & KEYS',
        image: '/assets/generated/games/puzzle-2048-wide.webp',
        fallbackImage: '/assets/generated/deck-2048.webp',
        stats: 'Undo Ready · Live Plai Coach',
      },
    ];
  }

  return [
    {
      id: 'lieflat',
      route: '/lieflat/',
      category: 'strategy',
      categoryLabel: '策略',
      eyebrow: '宿舍生存塔防 · PvE',
      title: '躺平发育',
      subtitle: '人已躺平，防线拉满。',
      desc: '熄灯前冲进宿舍抢占空床，躺下狂产金币与电力，升级防盗门并部署等离子炮塔，守住午夜三波幽灵攻势。',
      cta: '进入战术实验室',
      accent: '#ffe04b',
      badge: '旗舰主打',
      image: '/assets/generated/games/lieflat-dorm-wide.webp',
      fallbackImage: '/assets/generated/deck-lieflat.webp',
      useGameFont: true,
      stats: '实时宿舍沙盘 · 三波午夜防守',
    },
    {
      id: 'classic',
      route: '/classic/',
      category: 'strategy',
      categoryLabel: '策略',
      eyebrow: 'NEWPLAY 电竞牌桌俱乐部',
      title: '经典棋牌',
      subtitle: '这手，不按套路。',
      desc: '把默契打出来，把思路玩开。3D 扇形手牌实战台 + 可明确授权、随时接管的 PLAI AI 托管陪练控制台。',
      cta: '进入霓虹牌桌',
      accent: '#ff7aa8',
      badge: 'AI 托管陪练',
      image: '/assets/generated/games/classic-club-wide.webp',
      fallbackImage: '/assets/generated/deck-poker.webp',
      stats: '纯策略脑力场 · 零下注',
    },
    {
      id: 'jump',
      route: '/jump/',
      category: 'casual',
      categoryLabel: '休闲',
      eyebrow: 'ONE MORE JUMP · 节奏街机',
      title: '普莱跳一跳',
      subtitle: '轻轻一跃，跳出日常。',
      desc: '按住蓄力、松开起跳！脚踏发光浮空岛，精准命中靶心触发金色连击倍增光环，丝滑刷新你的最高纪录。',
      cta: '立即开跳',
      accent: '#59d2ff',
      badge: '60FPS 物理引擎',
      image: '/assets/generated/games/jump-sky-wide.webp',
      fallbackImage: '/assets/generated/deck-jump.webp',
      stats: '鼠标 / 触屏 / 空格 · 无尽连击',
    },
    {
      id: '2048',
      route: '/2048/',
      category: 'puzzle',
      categoryLabel: '益智',
      eyebrow: '晶格霓虹数字挑战',
      title: '普莱 2048',
      subtitle: '小小数字，大大可能。',
      desc: '丝滑方向键与手势滑动合成晶莹霓虹方块，支持随时撤销上一步，还有普莱搭子实时为你合出高分呐喊助威。',
      cta: '开局合成',
      accent: '#0be08b',
      badge: '支持撤销',
      image: '/assets/generated/games/puzzle-2048-wide.webp',
      fallbackImage: '/assets/generated/deck-2048.webp',
      stats: '键盘 / 滑屏 · 普莱实时陪玩',
    },
  ];
}
