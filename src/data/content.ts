import type { Lang } from '../i18n/LanguageContext';

export interface NavItem {
  label: string;
  href: string;
}

export interface HeroDeckCard {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  tagline: string;
  accent: string;
  glow: string;
  image: string;
  fallbackImage: string;
  targetSection: string;
  useGameFont?: boolean;
}

export interface PremiereItem {
  id: string;
  title: string;
  tab: string;
  subtitle: string;
  art: string;
  eyebrow: string;
  lead: string;
  status: string;
}

export interface MetricItem {
  index: string;
  value: string;
  prefix?: string;
  number: number;
  decimals?: number;
  suffix: string;
  title: string;
  period: string;
  cardBg: string;
  textColor: string;
  subColor: string;
}

export interface PartnerItem {
  title: string;
  desc: string;
  asset: string;
  extra?: string;
  isAwarp?: boolean;
  symbol?: string;
}

export interface GameCardItem {
  id: string;
  key: 'tower' | 'puzzle' | 'jump' | 'poker';
  label: string;
  line1: string;
  line2: string;
  desc: string;
  image: string;
  deckImage: string;
  badge: string;
  highlights: string[];
  ctaLabel: string;
  useGameFont?: boolean;
  gameDisplayTitle?: string;
}

export interface TeamRoleItem {
  role: 'CEO' | 'CTO' | 'CSO' | 'CMO';
  lead: string;
  silhouette: string;
  silhouetteMobile: string;
  bg: string;
  border: string;
  accent: string;
  answers: string[];
}

export const PREMIERE_ORIGINAL_MV =
  'https://library.newplaymarkets.online/files/motion/209a8aa989/NewPlay-%E5%93%81%E7%89%8C%E5%AE%A3%E4%BC%A0%E7%89%87MV-%E8%8B%B1%E6%96%87%E7%89%88.mp4';

const NAV_ITEMS_ZH: NavItem[] = [
  { label: '首页', href: '/' },
  { label: '好玩宇宙', href: '/games/' },
  { label: '普莱 AI Agent', href: '/studio/' },
  { label: 'NewCoin', href: '/newcoin/' },
  { label: '合作', href: '/cooperation/' },
  { label: '关于', href: '/about/' },
  { label: '节点计划', href: '/nodes/' },
];

const NAV_ITEMS_EN: NavItem[] = [
  { label: 'Home', href: '/' },
  { label: 'Play', href: '/games/' },
  { label: 'Plai AI Agent', href: '/studio/' },
  { label: 'NewCoin', href: '/newcoin/' },
  { label: 'Cooperation', href: '/cooperation/' },
  { label: 'About', href: '/about/' },
  { label: 'Nodes', href: '/nodes/' },
];

const HERO_DECK_ZH: HeroDeckCard[] = [
  {
    id: 'lieflat',
    badge: 'TOWER DEFENSE',
    title: '躺平发育',
    subtitle: '奇幻卡牌塔防 · 把想象排成你的阵容',
    tagline: '人已躺平，防线拉满。',
    accent: '#ffe04b',
    glow: 'rgba(255, 224, 75, 0.42)',
    image: '/assets/generated/deck-lieflat.webp',
    fallbackImage: '/assets/brand/game-tower.webp',
    targetSection: '#play-gallery',
    useGameFont: true,
  },
  {
    id: 'puzzle-2048',
    badge: 'PUZZLE ARCADE',
    title: '2048 · 小挑战',
    subtitle: '小小数字，大大可能',
    tagline: '想动动脑时再来，不必追分。',
    accent: '#a8f5d5',
    glow: 'rgba(11, 224, 139, 0.42)',
    image: '/assets/generated/deck-2048.webp',
    fallbackImage: '/assets/brand/game-2048.webp',
    targetSection: '#play-gallery',
  },
  {
    id: 'jump',
    badge: 'ARCADE JUMP',
    title: '普莱跳一跳',
    subtitle: '轻轻一跃，跳出日常',
    tagline: 'ONE MORE JUMP · 随手玩一局',
    accent: '#59a6ff',
    glow: 'rgba(35, 75, 255, 0.5)',
    image: '/assets/generated/deck-jump.webp',
    fallbackImage: '/assets/brand/game-jump.webp',
    targetSection: '#play-gallery',
  },
  {
    id: 'poker',
    badge: 'CARD ARENA',
    title: '德州扑克',
    subtitle: '下一手，换个思路',
    tagline: '在选择之间，发现不一样的乐趣。',
    accent: '#ff8da1',
    glow: 'rgba(237, 82, 101, 0.42)',
    image: '/assets/generated/deck-poker.webp',
    fallbackImage: '/assets/brand/game-poker.webp',
    targetSection: '#play-gallery',
  },
  {
    id: 'studio',
    badge: 'AI STUDIO',
    title: '普莱工坊',
    subtitle: '造型实验室 · 我的心情战歌',
    tagline: '把「我喜欢」，变成「很像我」。',
    accent: '#c6b8ff',
    glow: 'rgba(198, 184, 255, 0.48)',
    image: '/assets/generated/deck-studio.webp',
    fallbackImage: '/assets/brand/studio-music.webp',
    targetSection: '#workshop',
  },
];

const HERO_DECK_EN: HeroDeckCard[] = [
  {
    ...HERO_DECK_ZH[0],
    title: 'Lie Flat Defense',
    subtitle: 'Fantasy Card Tower Defense · Build Your Dream Lineup',
    tagline: 'Chill mode on, defenses maxed.',
    useGameFont: false,
  },
  {
    ...HERO_DECK_ZH[1],
    title: '2048 · Micro Challenge',
    subtitle: 'Tiny tiles, infinite flow',
    tagline: 'Play for the rhythm, zero score pressure.',
  },
  {
    ...HERO_DECK_ZH[2],
    title: 'Plai Jump',
    subtitle: 'One light leap out of the routine',
    tagline: 'ONE MORE JUMP · Quick arcade fun',
  },
  {
    ...HERO_DECK_ZH[3],
    title: 'Texas Hold\'em',
    subtitle: 'Next hand, fresh angle',
    tagline: 'Discover playful strategy in every call.',
  },
  {
    ...HERO_DECK_ZH[4],
    title: 'Plai Studio',
    subtitle: 'Style Lab · Mood Anthem',
    tagline: 'Turn "I like this" into "That\'s so me."',
  },
];

const PREMIERE_ZH: PremiereItem[] = [
  {
    id: 'mv',
    title: '普莱宣传 MV',
    tab: 'MV',
    subtitle: '查看 MV 活动预告 ↗',
    art: '/assets/brand/premiere-mv.webp',
    eyebrow: 'PLAI / MUSIC VIDEO',
    lead: '用一首歌，打开普莱的好玩世界。',
    status: '原片暂不可用',
  },
  {
    id: 'drama',
    title: 'NewPlay 短剧预告',
    tab: '短剧',
    subtitle: '预告资源待接入 ↗',
    art: '/assets/brand/premiere-drama.webp',
    eyebrow: 'NEWPLAY SHORT DRAMA',
    lead: '先看封面，预告片资源接入后即可播放。',
    status: '预告资源待接入',
  },
  {
    id: 'nodes',
    title: 'PLAI 启航节点计划',
    tab: '节点',
    subtitle: '制作中 · 敬请期待 ↗',
    art: '',
    eyebrow: 'COMING SOON',
    lead: '预告正在制作中。准备好了，就在这里与你见面。',
    status: '制作中 · 敬请期待',
  },
];

const PREMIERE_EN: PremiereItem[] = [
  {
    ...PREMIERE_ZH[0],
    title: 'Plai Official MV',
    tab: 'MV',
    subtitle: 'Watch MV premiere teaser ↗',
    lead: 'Open Plai\'s playful universe with one track.',
    status: 'Source stream standby',
  },
  {
    ...PREMIERE_ZH[1],
    title: 'NewPlay Short Drama Teaser',
    tab: 'Drama',
    subtitle: 'Teaser asset incoming ↗',
    art: '/assets/fortune/fortune-hero.webp',
    lead: 'Preview the key visual while the teaser cut is prepared.',
    status: 'Teaser asset pending',
  },
  {
    ...PREMIERE_ZH[2],
    title: 'PLAI Genesis Node Program',
    tab: 'Nodes',
    subtitle: 'In production · Stay tuned ↗',
    lead: 'The premiere reveal is in production and will debut right here.',
    status: 'In production · Coming soon',
  },
];

const MARKET_METRICS_ZH: MetricItem[] = [
  {
    index: '01',
    value: '19.3亿',
    number: 19.3,
    decimals: 1,
    suffix: '亿',
    title: '移动游戏新安装量',
    period: '东南亚 · 2025 Q1',
    cardBg: '#234bff',
    textColor: '#ffffff',
    subColor: 'rgba(255,255,255,0.8)',
  },
  {
    index: '02',
    value: '$6.25亿',
    prefix: '$',
    number: 6.25,
    decimals: 2,
    suffix: '亿',
    title: '手游内购收入',
    period: '东南亚 · 2025 Q1',
    cardBg: '#ffffff',
    textColor: '#101b42',
    subColor: '#4c5e85',
  },
  {
    index: '03',
    value: '#2',
    prefix: '#',
    number: 2,
    decimals: 0,
    suffix: '',
    title: '全球游戏下载量排名',
    period: '东南亚 · 2025 Q1',
    cardBg: '#c7b8ff',
    textColor: '#101b42',
    subColor: '#36446e',
  },
];

const MARKET_METRICS_EN: MetricItem[] = [
  {
    ...MARKET_METRICS_ZH[0],
    value: '1.93B',
    number: 1.93,
    decimals: 2,
    suffix: 'B',
    title: 'New Mobile Game Installs',
    period: 'Southeast Asia · 2025 Q1',
  },
  {
    ...MARKET_METRICS_ZH[1],
    value: '$625M',
    prefix: '$',
    number: 625,
    decimals: 0,
    suffix: 'M',
    title: 'Mobile Game IAP Revenue',
    period: 'Southeast Asia · 2025 Q1',
  },
  {
    ...MARKET_METRICS_ZH[2],
    title: 'Global Game Downloads Rank',
    period: 'Southeast Asia · 2025 Q1',
  },
];

const ECO_CORE_ZH: PartnerItem[] = [
  { title: 'Animoca Brands', desc: '战略投资 AWARP', asset: '/assets/brand/partner-animoca.webp' },
  { title: 'AWARP', desc: '生态网络', asset: '/assets/brand/partner-awarp.webp', isAwarp: true },
  { title: 'LADT', desc: '生态连接', asset: '/assets/brand/partner-ladt.webp' },
  { title: 'NewPay', desc: '支付生态伙伴', asset: '/assets/brand/partner-newpay.webp' },
];

const ECO_CORE_EN: PartnerItem[] = [
  { ...ECO_CORE_ZH[0], desc: 'Strategic Investor in AWARP' },
  { ...ECO_CORE_ZH[1], desc: 'Ecosystem Network' },
  { ...ECO_CORE_ZH[2], desc: 'Ecosystem Connector' },
  { ...ECO_CORE_ZH[3], desc: 'Payment Ecosystem Partner' },
];

const ECO_DIR_ZH: PartnerItem[] = [
  { title: 'BNB Chain', desc: '公链生态 · 合作方向', asset: '/assets/brand/partner-bnb.webp' },
  { title: 'TikTok App Portal', desc: '流量入口 · 合作方向', asset: '/assets/brand/partner-tiktok.webp' },
  {
    title: 'Tether / Circle',
    desc: 'USDT / USDC 通道规划',
    asset: '/assets/brand/partner-tether.webp',
    extra: '/assets/brand/partner-circle.webp',
  },
  { title: 'CertiK', desc: '安全审计 · 目标', asset: '/assets/brand/partner-certik.webp' },
];

const ECO_DIR_EN: PartnerItem[] = [
  { ...ECO_DIR_ZH[0], desc: 'Public Chain · Collaboration Direction' },
  { ...ECO_DIR_ZH[1], desc: 'Traffic Portal · Collaboration Direction' },
  { ...ECO_DIR_ZH[2], desc: 'USDT / USDC Rail Roadmap' },
  { ...ECO_DIR_ZH[3], desc: 'Security Audit · Target' },
];

const QUICK_PLAY_ZH = [
  { eyebrow: '随手玩一局', title: '跳一跳', icon: '↗', bg: '#bceaf9', target: '#play-gallery', gameId: 'jump' as const },
  { eyebrow: '十二星座典藏签', title: '普莱幸运签', icon: '✦', bg: '#ffe46b', target: '#agent', gameId: 'fortune' as const },
  { eyebrow: '换一种心情', title: '听点音乐', icon: '♫', bg: '#d4c9ff', target: '#workshop', gameId: 'music' as const },
];

const QUICK_PLAY_EN = [
  { eyebrow: 'Quick Round', title: 'Plai Jump', icon: '↗', bg: '#bceaf9', target: '#play-gallery', gameId: 'jump' as const },
  { eyebrow: '12-Zodiac Collector', title: 'Plai Fortune', icon: '✦', bg: '#ffe46b', target: '#agent', gameId: 'fortune' as const },
  { eyebrow: 'Shift Your Mood', title: 'Mood Music', icon: '♫', bg: '#d4c9ff', target: '#workshop', gameId: 'music' as const },
];

const GAME_CARDS_ZH: GameCardItem[] = [
  {
    id: 'lieflat',
    key: 'tower',
    label: '奇幻卡牌塔防',
    line1: '把想象，',
    line2: '排成你的阵容。',
    desc: '一张卡牌，打开一整个奇幻世界。',
    image: '/assets/brand/game-tower.webp',
    deckImage: '/assets/generated/deck-lieflat.webp',
    badge: 'TOWER DEFENSE · 躺平发育',
    highlights: ['人已躺平，防线拉满', '策略布阵与轻量爽感并存', '支持随时开局、轻松上手'],
    ctaLabel: '查看游戏玩法预览',
    useGameFont: true,
    gameDisplayTitle: '躺平发育',
  },
  {
    id: 'puzzle-2048',
    key: 'puzzle',
    label: '2048 · 自选小挑战',
    line1: '小小数字。',
    line2: '大大可能。',
    desc: '想动动脑时再来，不必追分。',
    image: '/assets/brand/game-2048.webp',
    deckImage: '/assets/generated/deck-2048.webp',
    badge: 'PUZZLE · 2048',
    highlights: ['3 分钟一局零压力思考', '清爽手感与节奏反馈', '自选目标，不必卷榜单'],
    ctaLabel: '体验 2048 预览',
  },
  {
    id: 'jump',
    key: 'jump',
    label: '跳一跳',
    line1: '轻轻一跃。',
    line2: '跳出日常。',
    desc: '试试普莱跳一跳 ↗',
    image: '/assets/brand/game-jump.webp',
    deckImage: '/assets/generated/deck-jump.webp',
    badge: 'ARCADE · ONE MORE JUMP',
    highlights: ['按住蓄力、松手起跳', '普莱陪你连跳得分', '随时随地解压一局'],
    ctaLabel: '进入跳一跳预览',
  },
  {
    id: 'poker',
    key: 'poker',
    label: '德州扑克',
    line1: '下一手，',
    line2: '换个思路。',
    desc: '在选择之间，发现不一样的乐趣。',
    image: '/assets/brand/game-poker.webp',
    deckImage: '/assets/generated/deck-poker.webp',
    badge: 'CLASSIC CARDS · 德州扑克',
    highlights: ['轻社交牌桌氛围', '快节奏策略博弈', '与同好组局开玩'],
    ctaLabel: '探索棋牌空间',
  },
];

const GAME_CARDS_EN: GameCardItem[] = [
  {
    ...GAME_CARDS_ZH[0],
    label: 'Fantasy Card TD',
    line1: 'Arrange imagination',
    line2: 'into your lineup.',
    desc: 'One card unlocks an entire fantasy arena.',
    badge: 'TOWER DEFENSE · LIE FLAT',
    highlights: [
      'Chill mode on, fortress defenses maxed',
      'Smart tactical deck meets instant arcade fun',
      'Drop in anytime, effortless to pick up',
    ],
    ctaLabel: 'Preview Gameplay',
    useGameFont: false,
    gameDisplayTitle: 'Lie Flat Defense',
  },
  {
    ...GAME_CARDS_ZH[1],
    label: '2048 · Chill Puzzle',
    line1: 'Small tiles.',
    line2: 'Big possibilities.',
    desc: 'Play whenever you crave flow—no grind.',
    badge: 'PUZZLE · 2048',
    highlights: [
      '3-minute zero-stress brain teaser',
      'Crisp tactile feel and rhythmic feedback',
      'Set your own pace, skip the leaderboard grind',
    ],
    ctaLabel: 'Preview 2048',
  },
  {
    ...GAME_CARDS_ZH[2],
    label: 'Plai Jump',
    line1: 'One light leap.',
    line2: 'Out of routine.',
    desc: 'Try Plai Jump ↗',
    badge: 'ARCADE · ONE MORE JUMP',
    highlights: [
      'Hold to charge, release to soar',
      'Chain combos with Plai cheering you on',
      'Instant mood-lift arcade round anywhere',
    ],
    ctaLabel: 'Preview Plai Jump',
  },
  {
    ...GAME_CARDS_ZH[3],
    label: 'Texas Hold\'em',
    line1: 'Next hand,',
    line2: 'fresh strategy.',
    desc: 'Find a smarter spark between every call.',
    badge: "CLASSIC CARDS · HOLD'EM",
    highlights: [
      'Warm social card-table vibe',
      'Snappy tactical decision loops',
      'Queue up effortlessly with fellow players',
    ],
    ctaLabel: 'Explore Card Arena',
  },
];

const TEAM_ROLES_ZH: TeamRoleItem[] = [
  {
    role: 'CEO',
    lead: '谁在为好玩掌舵？',
    silhouette: '/assets/brand/role-ceo.webp',
    silhouetteMobile: '/assets/brand/role-ceo-mobile.webp',
    bg: '#cbdcff',
    border: '#99b8ff',
    accent: '#234bff',
    answers: ['Elon Musk', 'Sam Altman', 'Jensen Huang', 'Others'],
  },
  {
    role: 'CTO',
    lead: '谁让想象成为现实？',
    silhouette: '/assets/brand/role-cto.webp',
    silhouetteMobile: '/assets/brand/role-cto-mobile.webp',
    bg: '#d0f6ec',
    border: '#8fe6d2',
    accent: '#079c73',
    answers: ['Steve Wozniak', 'John Carmack', 'Linus Torvalds', 'Others'],
  },
  {
    role: 'CSO',
    lead: '新的身份，敬请期待。',
    silhouette: '/assets/brand/role-cso.webp',
    silhouetteMobile: '/assets/brand/role-cso-mobile.webp',
    bg: '#ffeaa1',
    border: '#f0cf5e',
    accent: '#a97400',
    answers: [],
  },
  {
    role: 'CMO',
    lead: '谁让好玩被看见？',
    silhouette: '/assets/brand/role-cmo.webp',
    silhouetteMobile: '/assets/brand/role-cmo-mobile.webp',
    bg: '#f2d6ff',
    border: '#dfb2fa',
    accent: '#7a2ee6',
    answers: ['Steve Jobs', 'Gary Vaynerchuk', 'Seth Godin', 'Others'],
  },
];

const TEAM_ROLES_EN: TeamRoleItem[] = [
  { ...TEAM_ROLES_ZH[0], lead: 'Who steers the playground?' },
  { ...TEAM_ROLES_ZH[1], lead: 'Who turns imagination into reality?' },
  { ...TEAM_ROLES_ZH[2], lead: 'A new identity—stay tuned.' },
  { ...TEAM_ROLES_ZH[3], lead: 'Who makes fun impossible to miss?' },
];

const ADVISOR_PROFILE_ZH = [
  'OZBEAT AI 联合创始人',
  '国际数字经济与区块链 DBA 项目创办人',
  '澳大利亚区块链元宇宙学院创办人',
  '518 区块链社区创办人',
  '上海国际社区学院院长',
  'BM Intelligence Group 首席经济学家',
  '香港区块链应用与投资研究院院长',
  '澳大利亚区块链联盟首席经济学家',
];

const ADVISOR_PROFILE_EN = [
  'Co-Founder, OZBEAT AI',
  'Founder, International Digital Economy & Blockchain DBA Program',
  'Founder, Australian Blockchain & Metaverse Academy',
  'Founder, 518 Blockchain Community',
  'Dean, Shanghai International Community College',
  'Chief Economist, BM Intelligence Group',
  'President, Hong Kong Institute of Blockchain Application & Investment',
  'Chief Economist, Australian Blockchain Alliance',
];

const STUDIO_CARDS_ZH = [
  {
    key: 'fashion' as const,
    label: '造型实验室',
    line1: '不止一种，',
    line2: '是你的样子。',
    image: '/assets/brand/studio-fashion.webp',
    action: '试试造型创作 ↗',
    note: '今天的风格，你说了算。',
    bg: '#f4d3e6',
    accent: '#ff4f9a',
    swatches: ['#234bff', '#ffe44d', '#0be08b', '#c6b8ff'],
  },
  {
    key: 'music' as const,
    label: '我的心情战歌',
    line1: '把心情，',
    line2: '调到喜欢的频率。',
    image: '/assets/brand/studio-music.webp',
    action: '试试心情音乐 ↗',
    note: '这一刻，自带 BGM。',
    bg: '#ffde4d',
    accent: '#234bff',
    swatches: [],
  },
];

const STUDIO_CARDS_EN = [
  {
    ...STUDIO_CARDS_ZH[0],
    label: 'Style Lab',
    line1: 'More than one look,',
    line2: 'unmistakably you.',
    action: 'Try Style Lab ↗',
    note: 'You call today\'s aesthetic.',
  },
  {
    ...STUDIO_CARDS_ZH[1],
    label: 'Mood Anthem',
    line1: 'Tune your mood',
    line2: 'to your frequency.',
    action: 'Try Mood Music ↗',
    note: 'This moment ships with its own BGM.',
  },
];

const FOOTER_NAVS_ZH = [
  {
    title: '产品与体验',
    links: [
      { label: '好玩宇宙', href: '/games/' },
      { label: 'AI 工作室', href: '/studio/' },
      { label: 'NewCoin', href: '/newcoin/', hasIcon: true },
    ],
  },
  {
    title: '一起创造',
    links: [
      { label: '游戏开发者', href: '/cooperation/?role=game' },
      { label: '创作者与内容', href: '/cooperation/?role=creator' },
      { label: '技术与体验合作', href: '/cooperation/?role=tech' },
      { label: 'NewPay 合作', href: '/cooperation/?role=payment' },
    ],
  },
  {
    title: '认识我们',
    links: [
      { label: '关于 NewPlay', href: '/about/' },
      { label: '认识普莱', href: '/studio/' },
      { label: '节点计划', href: '/nodes/' },
    ],
  },
];

const FOOTER_NAVS_EN = [
  {
    title: 'Products',
    links: [
      { label: 'Game Universe', href: '/games/' },
      { label: 'AI Studio', href: '/studio/' },
      { label: 'NewCoin', href: '/newcoin/', hasIcon: true },
    ],
  },
  {
    title: 'Build Together',
    links: [
      { label: 'Game Developers', href: '/cooperation/?role=game' },
      { label: 'Creators & Content', href: '/cooperation/?role=creator' },
      { label: 'Tech & Experience', href: '/cooperation/?role=tech' },
      { label: 'NewPay Partnership', href: '/cooperation/?role=payment' },
    ],
  },
  {
    title: 'About Us',
    links: [
      { label: 'About NewPlay', href: '/about/' },
      { label: 'Meet Plai', href: '/studio/' },
      { label: 'Node Program', href: '/nodes/' },
    ],
  },
];

const OFFICIAL_LINKS_ZH = [
  { id: 'x' as const, label: 'X（Twitter）', href: 'https://x.com/newplayglobal' },
  { id: 'telegram' as const, label: 'Telegram', href: 'https://t.me/newplayglobal' },
  { id: 'web' as const, label: 'NewPlay 官网', href: 'https://newplay.game' },
];

const OFFICIAL_LINKS_EN = [
  { id: 'x' as const, label: 'X (Twitter)', href: 'https://x.com/newplayglobal' },
  { id: 'telegram' as const, label: 'Telegram', href: 'https://t.me/newplayglobal' },
  { id: 'web' as const, label: 'NewPlay Website', href: 'https://newplay.game' },
];

export function getSiteContent(lang: Lang) {
  const en = lang === 'en';
  return {
    navItems: en ? NAV_ITEMS_EN : NAV_ITEMS_ZH,
    heroDeckCards: en ? HERO_DECK_EN : HERO_DECK_ZH,
    premiereItems: en ? PREMIERE_EN : PREMIERE_ZH,
    marketMetrics: en ? MARKET_METRICS_EN : MARKET_METRICS_ZH,
    ecosystemCorePartners: en ? ECO_CORE_EN : ECO_CORE_ZH,
    ecosystemDirectionPartners: en ? ECO_DIR_EN : ECO_DIR_ZH,
    quickPlayLinks: en ? QUICK_PLAY_EN : QUICK_PLAY_ZH,
    gameCards: en ? GAME_CARDS_EN : GAME_CARDS_ZH,
    teamRoles: en ? TEAM_ROLES_EN : TEAM_ROLES_ZH,
    advisorProfile: en ? ADVISOR_PROFILE_EN : ADVISOR_PROFILE_ZH,
    studioCards: en ? STUDIO_CARDS_EN : STUDIO_CARDS_ZH,
    footerNavs: en ? FOOTER_NAVS_EN : FOOTER_NAVS_ZH,
    officialLinks: en ? OFFICIAL_LINKS_EN : OFFICIAL_LINKS_ZH,
  };
}

// Keep legacy exports pointing to ZH defaults for safety
export const NAV_ITEMS = NAV_ITEMS_ZH;
export const HERO_DECK_CARDS = HERO_DECK_ZH;
export const PREMIERE_ITEMS = PREMIERE_ZH;
export const MARKET_METRICS = MARKET_METRICS_ZH;
export const ECOSYSTEM_CORE_PARTNERS = ECO_CORE_ZH;
export const ECOSYSTEM_DIRECTION_PARTNERS = ECO_DIR_ZH;
export const QUICK_PLAY_LINKS = QUICK_PLAY_ZH;
export const GAME_CARDS = GAME_CARDS_ZH;
export const TEAM_ROLES = TEAM_ROLES_ZH;
export const ADVISOR_PROFILE = ADVISOR_PROFILE_ZH;
export const STUDIO_CARDS = STUDIO_CARDS_ZH;
export const FOOTER_NAVS = FOOTER_NAVS_ZH;
export const OFFICIAL_LINKS = OFFICIAL_LINKS_ZH;
