import type { Lang } from '../i18n/LanguageContext';
import type { AppRoute } from '../router/RouterContext';
import type { GameId } from '../account/api';

export interface ArcadeGame {
  id: GameId;
  route: AppRoute;
  frameSrc: string;
  /** Tall games get a portrait frame on desktop. */
  aspect: 'portrait' | 'square';
  accent: string;
  accent2: string;
  image: string;
  kicker: string;
  title: string;
  headline: [string, string];
  intro: string;
  controls: string;
  steps: { title: string; body: string }[];
  points: { title: string; body: string };
  scoreLabel: string;
}

const COMMON_POINTS_ZH = '游戏积分记在账号里，可在账号页查看，不可兑换、不可转让。';
const COMMON_POINTS_EN = 'Game points stay in your account and show on your account page. They cannot be redeemed or transferred.';

export function getArcadeGames(lang: Lang): ArcadeGame[] {
  const en = lang === 'en';
  return [
    {
      id: '2048',
      route: '/2048/',
      frameSrc: '/play/2048',
      aspect: 'square',
      accent: '#0be08b',
      accent2: '#a8f5d5',
      image: '/assets/generated/games/puzzle-2048-wide.webp',
      kicker: en ? 'PUZZLE · 4×4' : '益智 · 4×4 棋盘',
      title: en ? 'Plai 2048' : '普莱 2048',
      headline: en ? ['SLIDE.', 'MERGE. 2048.'] : ['滑一下，', '合到 2048。'],
      intro: en
        ? 'Slide the board, merge equal tiles and chase a bigger cube. One step of undo is always there when a move goes wrong.'
        : '推动棋盘，让相同数字合在一起，冲击更大的方块。走错一步可以撤销上一步。',
      controls: en ? 'Arrow keys · WASD · Swipe' : '方向键 · WASD · 手机滑动',
      steps: en
        ? [
            { title: 'Merge once per move', body: 'Equal neighbours merge once each move. [2,2,2,2] to the left becomes [4,4], worth 8 points.' },
            { title: 'New tile every move', body: 'Each move that changes the board drops a new tile: a 2 (90%) or a 4 (10%). Moves that change nothing do not count.' },
            { title: 'Undo one step', body: 'Undo restores the last board, score and move. It works once in a row and is off after the run is submitted.' },
            { title: 'Game over', body: 'The run ends when the board is full and no neighbours match. Reaching 2048 does not end the run.' },
          ]
        : [
            { title: '每次移动只合一次', body: '相邻的相同数字每次移动只合成一次。[2,2,2,2] 向左变成 [4,4]，加 8 分。' },
            { title: '有效移动才出新块', body: '棋盘有变化才算一步，并随机出现一个 2（90%）或 4（10%）。没有变化的方向不计步。' },
            { title: '撤销上一步', body: '撤销会还原上一步的棋盘、分数和步数，只能连续用一次；成绩提交后不能再撤销。' },
            { title: '结束条件', body: '棋盘填满且横竖都没有可合并的相邻格时结束。合出 2048 后可以继续玩。' },
          ],
      points: en
        ? { title: 'Game points', body: `Signed-in runs earn points the first time a run reaches 256 / 512 / 1024 / 2048: 1 / 2 / 3 / 4 points, up to 10 per run. ${COMMON_POINTS_EN}` }
        : { title: '游戏积分', body: `登录后每局首次合出 256 / 512 / 1024 / 2048，分别得 1 / 2 / 3 / 4 积分，每局最多 10。${COMMON_POINTS_ZH}` },
      scoreLabel: en ? 'Score' : '分数',
    },
    {
      id: 'jump',
      route: '/jump/',
      frameSrc: '/play/jump',
      aspect: 'portrait',
      accent: '#59d2ff',
      accent2: '#b8ecff',
      image: '/assets/generated/games/jump-sky-wide.webp',
      kicker: en ? 'ARCADE · HOLD & RELEASE' : '节奏街机 · 按住蓄力',
      title: en ? 'Plai Jump' : '普莱跳一跳',
      headline: en ? ['HOLD.', 'LET GO. LAND.'] : ['按住蓄力，', '松手起跳。'],
      intro: en
        ? 'Hold to charge, release to jump. Land on the next platform, hit the centre for combo points and save one free revive per run.'
        : '按住蓄力、松开起跳，稳稳落上下一个平台。踩中中心能叠连击，每局有一次免费复活。',
      controls: en ? 'Mouse · Touch · Space' : '鼠标 · 触屏 · 空格键',
      steps: en
        ? [
            { title: 'Charge up to 1.2 s', body: 'Longer holds jump farther. A full 1.2-second charge reaches the maximum distance.' },
            { title: 'Centre combos', body: 'A normal landing is +1. Centre landings in a row add combo points, up to +32 per jump.' },
            { title: 'Special platforms', body: 'Every 6th platform is a NewCoin platform. Springs, surprises and a hidden rocket are mixed in.' },
            { title: 'One free revive', body: 'After a miss you can revive once on the last platform you stood on. Your score stays.' },
          ]
        : [
            { title: '最长蓄力 1.2 秒', body: '按得越久跳得越远，蓄满 1.2 秒达到最远距离。' },
            { title: '中心连击', body: '普通落台 +1；连续踩中中心会累加连击分，单次最多 +32。' },
            { title: '特殊平台', body: '每第 6 个台是 NewCoin 台，路上还有弹簧、惊喜台和隐藏的火箭彩蛋。' },
            { title: '一次免费复活', body: '失误后可以在最后站稳的平台复活一次，分数保留。' },
          ],
      points: en
        ? { title: 'Game points', body: `Signed in, a NewCoin platform gives 2 points, or 3 on a centre landing. Surprise platforms can add more. ${COMMON_POINTS_EN}` }
        : { title: '游戏积分', body: `登录后落稳 NewCoin 台得 2 积分，踩中中心得 3 积分；惊喜台还有额外积分。${COMMON_POINTS_ZH}` },
      scoreLabel: en ? 'Score' : '分数',
    },
    {
      id: 'stack',
      route: '/stack/',
      frameSrc: '/play/stack/',
      aspect: 'portrait',
      accent: '#ffb547',
      accent2: '#ffe0a8',
      image: '/assets/generated/games/stack-tower-wide.webp',
      kicker: en ? 'TIMING · STACK' : '时机挑战 · 叠塔',
      title: en ? 'Plai Stack' : '普莱叠塔',
      headline: en ? ['DROP.', 'STACK. HIGHER.'] : ['看准时机，', '一层层叠高。'],
      intro: en
        ? 'Tap to drop the moving block. Whatever hangs over is cut away, so every miss makes the tower narrower. Line it up perfectly to keep the full width.'
        : '点击放下移动中的方块，没对齐的部分会被切掉，塔面越叠越窄。完美对齐可以保住整块宽度。',
      controls: en ? 'Click · Tap · Space' : '鼠标点击 · 触屏 · 空格键',
      steps: en
        ? [
            { title: 'One layer, one point', body: 'Each block that lands on the tower is +1 layer. Perfect drops in a row only change the sound and effects.' },
            { title: 'Perfect drops', body: 'Land within 4 units of the block below and the new block snaps to full width with no cut.' },
            { title: 'It speeds up', body: 'Each layer moves a little faster, from a 2.42-second swing down to a minimum of 1.16 seconds.' },
            { title: 'Game over', body: 'The run ends when a block misses the tower completely.' },
          ]
        : [
            { title: '一层一分', body: '每成功叠上一层加 1 分。连续完美只改变音效和特效，不额外加分。' },
            { title: '完美对齐', body: '和下一层的偏差在 4 个单位以内会自动吸附，整块保留、不切边。' },
            { title: '越来越快', body: '层数越高移动越快，摆动周期从 2.42 秒逐步缩短到最快 1.16 秒。' },
            { title: '结束条件', body: '方块和塔顶完全没有重叠时结束。' },
          ],
      points: en
        ? { title: 'Game points', body: `Signed-in runs earn 1 / 2 / 3 / 4 points when a run reaches 10 / 20 / 35 / 50 layers. ${COMMON_POINTS_EN}` }
        : { title: '游戏积分', body: `登录后单局达到 10 / 20 / 35 / 50 层，分别得 1 / 2 / 3 / 4 积分。${COMMON_POINTS_ZH}` },
      scoreLabel: en ? 'Layers' : '层数',
    },
    {
      id: 'snake',
      route: '/snake/',
      frameSrc: '/play/snake/',
      aspect: 'portrait',
      accent: '#c38bff',
      accent2: '#e6d1ff',
      image: '/assets/generated/games/snake-arena-wide.webp',
      kicker: en ? 'ARENA · 8 AI RIVALS' : '对抗竞技 · 8 条 AI 同场',
      title: en ? 'Plai Snake' : '普莱贪吃蛇',
      headline: en ? ['CUT IN.', 'GROW. SURVIVE.'] : ['截住对手，', '吃掉残骸。'],
      intro: en
        ? 'Share an open arena with 8 AI snakes. Steer your body into their path, absorb what is left and grow. You are out when your head hits another snake.'
        : '和 8 条 AI 蛇同场竞技。用身体挡住对手的去路，吸收它们留下的残骸让自己变长；你的蛇头撞上其他蛇身就会出局。',
      controls: en ? 'Mouse · Touch · Hold to boost' : '鼠标 · 触屏 · 按住加速',
      steps: en
        ? [
            { title: 'Steer and boost', body: 'Point to turn. Hold to boost when you need to get ahead of a rival.' },
            { title: 'Cut them off', body: 'When an AI snake runs into your body it breaks into food you can absorb.' },
            { title: 'Armor pickups', body: 'Armor protects you for a short time. A shield also covers you right after spawning.' },
            { title: 'Result', body: 'After the run you see your score, takedowns and survival time, then the leaderboard.' },
          ]
        : [
            { title: '转向与加速', body: '朝哪里指，蛇就往哪里转；需要抢位时按住加速。' },
            { title: '截击 AI', body: 'AI 蛇撞上你的身体会化成残骸，靠近就能吸收变长。' },
            { title: '铠甲道具', body: '铠甲能短时间保护你；刚出生时也有短暂护盾。' },
            { title: '结算', body: '结束后显示本局分数、击杀数和存活时间，随后可以查看排行榜。' },
          ],
      points: en
        ? { title: 'Game points', body: `Signed-in runs are replayed on our server. Coins you pick up are credited as points when the run is confirmed. ${COMMON_POINTS_EN}` }
        : { title: '游戏积分', body: `登录后的对局由服务器重新计算，局内拾取的金币在结算确认后计入积分。${COMMON_POINTS_ZH}` },
      scoreLabel: en ? 'Score' : '分数',
    },
  ];
}

export function getArcadeGame(lang: Lang, id: GameId) {
  return getArcadeGames(lang).find((g) => g.id === id)!;
}
