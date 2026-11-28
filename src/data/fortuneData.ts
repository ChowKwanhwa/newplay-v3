import type { Lang } from '../i18n/LanguageContext';

export interface ZodiacSign {
  id: number;
  name: string;
  fullName: string;
  en: string;
  dates: string;
  element: string;
  elementKey: 'fire' | 'earth' | 'air' | 'water';
  elementColor: string;
  icon: string;
  poster: string;
  view: string;
  motto: string;
}

export interface FortuneActionStep {
  num: string;
  heading: string;
  detail: string;
}

export interface FortuneTopic {
  id: number;
  name: string;
  label: string;
  title: string;
  verse: string;
  interpretation: string;
  actions: FortuneActionStep[];
  followUps: {
    question: string;
    answer: string;
  }[];
}

const ZODIAC_ZH: ZodiacSign[] = [
  {
    id: 0,
    name: '白羊',
    fullName: '白羊座',
    en: 'ARIES',
    dates: '03.21–04.19',
    element: '火象',
    elementKey: 'fire',
    elementColor: '#FFA6AD',
    icon: '/assets/fortune/zodiac-0.svg',
    poster: '/assets/fortune/plai-zodiac-0.webp',
    motto: '先开一局，再说！',
    view: '借用白羊的「启动」意象：先做一个可撤回的尝试，不必把第一步变成一生的决定。今天的关键不是冲得快，而是知道自己为何开始。',
  },
  {
    id: 1,
    name: '金牛',
    fullName: '金牛座',
    en: 'TAURUS',
    dates: '04.20–05.20',
    element: '土象',
    elementKey: 'earth',
    elementColor: '#FFE44D',
    icon: '/assets/fortune/zodiac-1.svg',
    poster: '/assets/fortune/plai-zodiac-1.webp',
    motto: '慢慢养成，也很上头。',
    view: '借用金牛的「笃定」意象：给稳定的节奏留一点新空间，不用急着追赶别人，把质感握在自己手里。',
  },
  {
    id: 2,
    name: '双子',
    fullName: '双子座',
    en: 'GEMINI',
    dates: '05.21–06.21',
    element: '风象',
    elementKey: 'air',
    elementColor: '#A8F5D5',
    icon: '/assets/fortune/zodiac-2.svg',
    poster: '/assets/fortune/plai-zodiac-2.webp',
    motto: '换个角度，玩法翻倍。',
    view: '借用双子的「灵动」意象：让好奇成为提问的起点，两个看似不相关的念头碰在一起，往往就是今天的惊喜。',
  },
  {
    id: 3,
    name: '巨蟹',
    fullName: '巨蟹座',
    en: 'CANCER',
    dates: '06.22–07.22',
    element: '水象',
    elementKey: 'water',
    elementColor: '#9CC4FF',
    icon: '/assets/fortune/zodiac-3.svg',
    poster: '/assets/fortune/plai-zodiac-3.webp',
    motto: '温柔守护，内心有光。',
    view: '借用巨蟹的「共鸣」意象：先辨认自己的感受，再回应世界。温柔地照顾好内心秩序，你自然拥有向外的力量。',
  },
  {
    id: 4,
    name: '狮子',
    fullName: '狮子座',
    en: 'LEO',
    dates: '07.23–08.22',
    element: '火象',
    elementKey: 'fire',
    elementColor: '#FFA6AD',
    icon: '/assets/fortune/zodiac-4.svg',
    poster: '/assets/fortune/plai-zodiac-4.webp',
    motto: '开场，就要发光。',
    view: '借用狮子的「光彩」意象：不必用完美表现证明自己的价值，真诚地站在自己的舞台中央，就已经足够耀眼。',
  },
  {
    id: 5,
    name: '处女',
    fullName: '处女座',
    en: 'VIRGO',
    dates: '08.23–09.22',
    element: '土象',
    elementKey: 'earth',
    elementColor: '#FFE44D',
    icon: '/assets/fortune/zodiac-5.svg',
    poster: '/assets/fortune/plai-zodiac-5.webp',
    motto: '细节拉满，游刃有余。',
    view: '借用处女的「精微」意象：把细节变成支持，而不是压力。先完成一个干净利落的小版本，再慢慢雕琢。',
  },
  {
    id: 6,
    name: '天秤',
    fullName: '天秤座',
    en: 'LIBRA',
    dates: '09.23–10.23',
    element: '风象',
    elementKey: 'air',
    elementColor: '#A8F5D5',
    icon: '/assets/fortune/zodiac-6.svg',
    poster: '/assets/fortune/plai-zodiac-6.webp',
    motto: '保持优雅，玩出平衡。',
    view: '借用天秤的「平衡」意象：照顾别人时，也留意自己的声音。真正的优雅，是在体面与自我之间找到舒服的支点。',
  },
  {
    id: 7,
    name: '天蝎',
    fullName: '天蝎座',
    en: 'SCORPIO',
    dates: '10.24–11.22',
    element: '水象',
    elementKey: 'water',
    elementColor: '#9CC4FF',
    icon: '/assets/fortune/zodiac-7.svg',
    poster: '/assets/fortune/plai-zodiac-7.webp',
    motto: '越深入，越好玩。',
    view: '借用天蝎的「深邃」意象：把强烈的念头写下来，慢慢看清。直觉已经替你指出了方向，下一步只需沉稳落地。',
  },
  {
    id: 8,
    name: '射手',
    fullName: '射手座',
    en: 'SAGITTARIUS',
    dates: '11.23–12.21',
    element: '火象',
    elementKey: 'fire',
    elementColor: '#FFA6AD',
    icon: '/assets/fortune/zodiac-8.svg',
    poster: '/assets/fortune/plai-zodiac-8.webp',
    motto: '向着好奇，自由出发。',
    view: '借用射手的「远行」意象：让探索从身边一件小事开始，带着玩心迈出去，沿途比终点更容易遇到灵感。',
  },
  {
    id: 9,
    name: '摩羯',
    fullName: '摩羯座',
    en: 'CAPRICORN',
    dates: '12.22–01.19',
    element: '土象',
    elementKey: 'earth',
    elementColor: '#FFE44D',
    icon: '/assets/fortune/zodiac-9.svg',
    poster: '/assets/fortune/plai-zodiac-9.webp',
    motto: '稳步攀登，轻装前行。',
    view: '借用摩羯的「攀登」意象：目标之外，也看见一路的努力。你已经走得比想象中更远，今天允许自己轻装前行。',
  },
  {
    id: 10,
    name: '水瓶',
    fullName: '水瓶座',
    en: 'AQUARIUS',
    dates: '01.20–02.18',
    element: '风象',
    elementKey: 'air',
    elementColor: '#A8F5D5',
    icon: '/assets/fortune/zodiac-10.svg',
    poster: '/assets/fortune/plai-zodiac-10.webp',
    motto: '打破常规，自成一派。',
    view: '借用水瓶的「前卫」意象：给不一样的想法一个试验的机会，不必急着让所有人理解，先让它有趣地运转起来。',
  },
  {
    id: 11,
    name: '双鱼',
    fullName: '双鱼座',
    en: 'PISCES',
    dates: '02.19–03.20',
    element: '水象',
    elementKey: 'water',
    elementColor: '#9CC4FF',
    icon: '/assets/fortune/zodiac-11.svg',
    poster: '/assets/fortune/plai-zodiac-11.webp',
    motto: '把心情，玩成旋律。',
    view: '借用双鱼的「星梦」意象：让想象找到一个小小的现实出口，哪怕只是一句话、一段旋律，也能点亮今天。',
  },
];

const ZODIAC_EN: ZodiacSign[] = [
  {
    ...ZODIAC_ZH[0],
    name: 'Aries',
    fullName: 'Aries',
    element: 'Fire',
    poster: '/assets/fortune/en/plai-zodiac-en-0.webp',
    motto: 'Jump in first, figure it out loud.',
    view: 'Channel Aries\' ignition energy: take one reversible first step instead of turning today into a lifetime verdict. Momentum beats perfection.',
  },
  {
    ...ZODIAC_ZH[1],
    name: 'Taurus',
    fullName: 'Taurus',
    element: 'Earth',
    poster: '/assets/fortune/en/plai-zodiac-en-1.webp',
    motto: 'Slow build, unforgettable groove.',
    view: 'Channel Taurus\' steady rhythm: leave a little room for fresh curiosity inside your routine. You set the craft and pace.',
  },
  {
    ...ZODIAC_ZH[2],
    name: 'Gemini',
    fullName: 'Gemini',
    element: 'Air',
    poster: '/assets/fortune/en/plai-zodiac-en-2.webp',
    motto: 'Switch angles, double the fun.',
    view: 'Channel Gemini\'s spark: let curiosity ask the first question. Two seemingly unrelated ideas colliding today may be your best plot twist.',
  },
  {
    ...ZODIAC_ZH[3],
    name: 'Cancer',
    fullName: 'Cancer',
    element: 'Water',
    poster: '/assets/fortune/en/plai-zodiac-en-3.webp',
    motto: 'Soft heart, luminous inner orbit.',
    view: 'Channel Cancer\'s resonance: notice how you feel before answering the world. Caring for your inner calm is what powers your next move.',
  },
  {
    ...ZODIAC_ZH[4],
    name: 'Leo',
    fullName: 'Leo',
    element: 'Fire',
    poster: '/assets/fortune/en/plai-zodiac-en-4.webp',
    motto: 'Step on stage and shine.',
    view: 'Channel Leo\'s radiance: you don\'t need flawless proof to deserve the spotlight. Showing up authentically already lights up the room.',
  },
  {
    ...ZODIAC_ZH[5],
    name: 'Virgo',
    fullName: 'Virgo',
    element: 'Earth',
    poster: '/assets/fortune/en/plai-zodiac-en-5.webp',
    motto: 'Crisp details, effortless flow.',
    view: 'Channel Virgo\'s precision: let details support you rather than pressure you. Ship a clean miniature version first, then refine with joy.',
  },
  {
    ...ZODIAC_ZH[6],
    name: 'Libra',
    fullName: 'Libra',
    element: 'Air',
    poster: '/assets/fortune/en/plai-zodiac-en-6.webp',
    motto: 'Graceful balance, playful poise.',
    view: 'Channel Libra\'s harmony: while holding space for others, tune into your own voice too. Real elegance is finding your comfortable fulcrum.',
  },
  {
    ...ZODIAC_ZH[7],
    name: 'Scorpio',
    fullName: 'Scorpio',
    element: 'Water',
    poster: '/assets/fortune/en/plai-zodiac-en-7.webp',
    motto: 'The deeper you go, the better it plays.',
    view: 'Channel Scorpio\'s depth: write down the strongest intuition pulling at you. You already sense the direction—now ground it calmly.',
  },
  {
    ...ZODIAC_ZH[8],
    name: 'Sagittarius',
    fullName: 'Sagittarius',
    element: 'Fire',
    poster: '/assets/fortune/en/plai-zodiac-en-8.webp',
    motto: 'Aim for wonder, travel light.',
    view: 'Channel Sagittarius\' horizon: start exploring with one tiny playful detour today. The best discoveries happen along the way, not just at the finish.',
  },
  {
    ...ZODIAC_ZH[9],
    name: 'Capricorn',
    fullName: 'Capricorn',
    element: 'Earth',
    poster: '/assets/fortune/en/plai-zodiac-en-9.webp',
    motto: 'Climb steady, carry less weight.',
    view: 'Channel Capricorn\'s summit spirit: pause to notice how far you have already climbed. Give yourself permission to move lighter today.',
  },
  {
    ...ZODIAC_ZH[10],
    name: 'Aquarius',
    fullName: 'Aquarius',
    element: 'Air',
    poster: '/assets/fortune/en/plai-zodiac-en-10.webp',
    motto: 'Break the template, invent your lane.',
    view: 'Channel Aquarius\' future wave: give an unusual idea a safe sandbox test. Not everyone needs to get it on day one—just let it spin.',
  },
  {
    ...ZODIAC_ZH[11],
    name: 'Pisces',
    fullName: 'Pisces',
    element: 'Water',
    poster: '/assets/fortune/en/plai-zodiac-en-11.webp',
    motto: 'Turn every mood into a melody.',
    view: 'Channel Pisces\' stardust: give your imagination one tiny real-world doorway—a sentence, a beat, or a sketch is enough to illuminate today.',
  },
];

const TOPICS_ZH: FortuneTopic[] = [
  {
    id: 0,
    name: '向前一步',
    label: '勇气与选择',
    title: '微光也是出发',
    verse: '不必等整片天空亮起。你愿意迈出的那一步，本身就有光。',
    interpretation:
      '当一个计划迟迟没有开始，你可能不是缺少勇气，而是把「开始」和「必须成功」绑在了一起。这张签邀请你把目标缩小：不是今天证明自己能走多远，而是给想法一个接触现实的机会。选择可以被修正，尝试也允许不完美。把注意力从结果的想象，移回你现在真正能控制的一小步。',
    actions: [
      {
        num: '01',
        heading: '把第一步缩到十分钟',
        detail:
          '只做一个最小动作：打开草稿、写三行提纲，或列出第一件待办。时间到了就可以停，不用立刻完成整个计划。',
      },
      {
        num: '02',
        heading: '给试错留一个出口',
        detail:
          '写下这次尝试的边界，例如「今天只试一个版本」。提前允许调整，别让一次尝试变成对自己的最终评价。',
      },
      {
        num: '03',
        heading: '留下真实的小证据',
        detail:
          '结束时记一句「我实际做了什么」。不急着评好坏，明天再根据发生的事实决定要不要继续。',
      },
    ],
    followUps: [
      {
        question: '如果我还是不敢开始呢？',
        answer:
          '如果不用一次做到最好，你愿意先尝试哪一步？把门槛降到「闭着眼也能做 3 分钟」的大小，就是最好的出发。',
      },
      {
        question: '怎么判断是否继续？',
        answer: '结束时记一句「我实际做了什么」。不急着评好坏，明天再根据发生的事实决定要不要继续。',
      },
    ],
  },
  {
    id: 1,
    name: '找回灵感',
    label: '创作与表达',
    title: '灵感，正在另一条路上',
    verse: '给熟悉的世界，留一个陌生的角度。',
    interpretation:
      '没有新点子，不代表你失去了创造力。有时候，是输入过于相似，或太早要求自己交出成品。让好奇先走一步，允许一个还不成熟的小念头留下来，它会在你放松的瞬间自然生长。',
    actions: [
      {
        num: '01',
        heading: '换一条观察路径',
        detail: '观察身边一件平常忽略的小事，记下三个有趣的细节或颜色组合。',
      },
      {
        num: '02',
        heading: '先留草稿不评审',
        detail: '用一句话、一张草图或一段旋律记录它，不追求完整。',
      },
      {
        num: '03',
        heading: '留白后再回头看',
        detail: '暂时不修改，隔一会儿再回来看看，新鲜感会替你做出选择。',
      },
    ],
    followUps: [
      {
        question: '怎样打破思维惯性？',
        answer: '最近哪件小事让你多看了一眼？试着把它当成故事或作品的第一句开头。',
      },
      {
        question: '觉得点子不够酷怎么办？',
        answer: '先不修改、不评价，把三个半成品放在一起拼贴，惊喜往往诞生在混搭里。',
      },
    ],
  },
  {
    id: 2,
    name: '靠近彼此',
    label: '关系与沟通',
    title: '好好听见，也会被听见',
    verse: '不是每段距离，都需要很大的跨越。',
    interpretation:
      '关系中的靠近，有时从放下猜测开始。用具体、温和的表达说清自己的感受，也给对方留出回应的空间。理解不等于同意，边界与关心可以同时存在。',
    actions: [
      {
        num: '01',
        heading: '明确最想传递的心意',
        detail: '想一想：你真正希望对方知道的是什么？把最核心的一句先理清楚。',
      },
      {
        num: '02',
        heading: '用温和具体的句式',
        detail: '试着用“我感到……我希望……”说一句话，少一点假设，多一点坦诚。',
      },
      {
        num: '03',
        heading: '留出认真倾听的空档',
        detail: '问一个开放问题，然后认真听完，不急着立刻给结论或答案。',
      },
    ],
    followUps: [
      {
        question: '怕说出来会让气氛变怪？',
        answer: '如果少一点猜测、多一句真诚的询问，这段对话往往比想象中更轻松也更温暖。',
      },
      {
        question: '对方没有马上回应呢？',
        answer: '给彼此一点消化空间，温和表达本身就已经拉近了距离。',
      },
    ],
  },
  {
    id: 3,
    name: '慢一点也好',
    label: '休息与节奏',
    title: '留一格空白，给自己',
    verse: '暂停，不是离开。是让下一步，更像自己。',
    interpretation:
      '你不必把每一分钟都安排满。给身体和注意力一些恢复的空间，是照顾自己的节奏，而不是落后于谁。先分清什么是今天真正重要的，什么可以稍后再做。',
    actions: [
      {
        num: '01',
        heading: '给感官三分钟松绑',
        detail: '让屏幕休息几分钟，喝口水，看看窗外远处的光线变化。',
      },
      {
        num: '02',
        heading: '主动延后一件琐事',
        detail: '把今天的一件非必要小事延后，给自己留出一段不被催促的空档。',
      },
      {
        num: '03',
        heading: '享受十分钟纯粹愉悦',
        detail: '选一个让你放松的小动作——听一首歌或玩一局轻游戏，给它十分钟。',
      },
    ],
    followUps: [
      {
        question: '停下来会有愧疚感怎么办？',
        answer: '如果今天可以少承担一点，你最想先放下什么？充好电再出发，节奏才真正属于你。',
      },
      {
        question: '怎么快速找回松弛感？',
        answer: '选一个毫无功利心的小动作，专心享受十分钟，大脑会自动帮你重启灵感。',
      },
    ],
  },
];

const TOPICS_EN: FortuneTopic[] = [
  {
    id: 0,
    name: 'Step Forward',
    label: 'Courage & Choice',
    title: 'Even a Spark Begins the Journey',
    verse: 'You don\'t need the whole sky lit. The single step you dare to take already carries light.',
    interpretation:
      'When a plan sits untouched, it is rarely a lack of courage—it is usually because "starting" got tangled with "having to succeed." Shrink the goal today: give your idea a low-stakes brush with reality. Choices can be edited, and first drafts are allowed to be messy.',
    actions: [
      {
        num: '01',
        heading: 'Shrink Step One to 10 Minutes',
        detail:
          'Do only the tiniest move: open the draft, jot three bullet lines, or list the first task. Stop when the timer rings.',
      },
      {
        num: '02',
        heading: 'Build an Easy Exit for Trial & Error',
        detail:
          'Write down your boundary—"just testing one draft today"—so one experiment never becomes a final verdict on you.',
      },
      {
        num: '03',
        heading: 'Save One Honest Receipt',
        detail:
          'Log one sentence on what you actually did. Skip judging it tonight; let tomorrow decide the next step.',
      },
    ],
    followUps: [
      {
        question: 'What if I still hesitate to begin?',
        answer:
          'Lower the bar until it feels almost laughably easy—something you can finish in 3 minutes. That tiny doorway is your real launchpad.',
      },
      {
        question: 'How do I know whether to keep going?',
        answer:
          'Look at the concrete trace you left today, not the imagined outcome. Decide tomorrow with fresh eyes.',
      },
    ],
  },
  {
    id: 1,
    name: 'Find Your Spark',
    label: 'Creation & Expression',
    title: 'Inspiration Waits Down a Side Street',
    verse: 'Offer the familiar world one wonderfully unfamiliar angle.',
    interpretation:
      'Running low on fresh ideas never means your creativity vanished. Often your inputs became too similar—or you judged the seed too early. Let curiosity lead and let half-baked ideas breathe.',
    actions: [
      {
        num: '01',
        heading: 'Change Your Observation Lens',
        detail: 'Spot one everyday detail you usually walk past and note three textures or color pairings.',
      },
      {
        num: '02',
        heading: 'Capture Without Critiquing',
        detail: 'Record it in one line, one quick doodle, or a hummed riff—zero polish required.',
      },
      {
        num: '03',
        heading: 'Revisit After a Breather',
        detail: 'Step away and look again later; fresh distance will immediately highlight what glows.',
      },
    ],
    followUps: [
      {
        question: 'How do I break mental autopilot?',
        answer:
          'Pick the last tiny thing that made you look twice and treat it as the opening line of a brand-new game or story.',
      },
      {
        question: 'What if my idea feels unpolished?',
        answer:
          'Remix three half-finished sparks together without editing—magic almost always lives in unexpected mashups.',
      },
    ],
  },
  {
    id: 2,
    name: 'Closer Together',
    label: 'Connection & Dialogue',
    title: 'Listen Deeply, Be Heard Warmly',
    verse: 'Not every distance asks for a giant leap.',
    interpretation:
      'Closeness often starts when we put down guesswork. Sharing your feeling concretely and gently leaves room for the other person to answer honestly. Warmth and healthy boundaries belong together.',
    actions: [
      {
        num: '01',
        heading: 'Clarify Your Core Message',
        detail: 'Ask yourself what single truth you genuinely hope they understand first.',
      },
      {
        num: '02',
        heading: 'Speak Gently and Concretely',
        detail: 'Try framing one sentence with "I feel… and I hope…"—less guessing, more clarity.',
      },
      {
        num: '03',
        heading: 'Hold Space to Listen',
        detail: 'Ask one open-ended question and listen all the way through without rushing to solve it.',
      },
    ],
    followUps: [
      {
        question: 'What if speaking up feels awkward?',
        answer:
          'Replacing silent guesswork with one sincere question almost always makes the air lighter and warmer than expected.',
      },
      {
        question: 'What if they don\'t reply right away?',
        answer:
          'Give both sides room to digest; speaking with kindness has already shortened the distance.',
      },
    ],
  },
  {
    id: 3,
    name: 'Slow Down',
    label: 'Rest & Rhythm',
    title: 'Leave One Blank Square for Yourself',
    verse: 'Pausing is not quitting—it makes the next move unmistakably yours.',
    interpretation:
      'Not every minute has to be optimized. Giving your mind and body space to recharge honors your rhythm instead of falling behind. Separate what truly matters today from what can happily wait.',
    actions: [
      {
        num: '01',
        heading: 'Unplug Your Senses for 3 Minutes',
        detail: 'Step away from screens, sip water, and watch the distant light outside your window.',
      },
      {
        num: '02',
        heading: 'Postpone One Non-Essential Chore',
        detail: 'Intentionally move one minor task to tomorrow and reclaim an unhurried pocket of time.',
      },
      {
        num: '03',
        heading: 'Enjoy 10 Minutes of Pure Play',
        detail: 'Pick one zero-pressure joy—a track, a quick mini-game—and savor it completely.',
      },
    ],
    followUps: [
      {
        question: 'What if resting makes me feel guilty?',
        answer:
          'Ask what single load you can set down today. Starting recharged is how you keep the rhythm genuinely yours.',
      },
      {
        question: 'How can I unwind quickly?',
        answer:
          'Commit ten minutes to something with zero productivity goal; your brain will quietly reboot your spark.',
      },
    ],
  },
];

export function getFortuneData(lang: Lang) {
  return {
    signs: lang === 'en' ? ZODIAC_EN : ZODIAC_ZH,
    topics: lang === 'en' ? TOPICS_EN : TOPICS_ZH,
  };
}
