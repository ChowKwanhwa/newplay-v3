import { useState } from 'react';
import { motion } from 'motion/react';
import { BedDouble, Crosshair, Shield, Sparkles, Trophy } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { ActionButton } from '../components/ActionButton';
import { TiltCard } from '../components/TiltCard';
import { GameSubNav } from '../components/games/GameSubNav';
import { DormDefenseGame } from '../components/games/DormDefenseGame';

export function LieFlatPage() {
  const { isEn } = useLanguage();
  const [league, setLeague] = useState<'human' | 'agent'>('human');

  const rules = isEn
    ? [
        {
          num: '01',
          tag: 'BED / ECONOMY CORE',
          title: 'Find a Bed First.',
          desc: 'Sprint to an empty bunk before lights-out. Snoozing generates steady gold and lightning—upgrade your bed to accelerate your economy.',
          icon: BedDouble,
          accent: '#ffe04b',
        },
        {
          num: '02',
          tag: 'DOOR / SURVIVAL LINE',
          title: 'Hold the Vault Door.',
          desc: 'Your armored door absorbs every midnight knock. Reinforce and emergency-repair it before shadows slip past your perimeter.',
          icon: Shield,
          accent: '#0be08b',
        },
        {
          num: '03',
          tag: 'TOWER / COUNTERFIRE',
          title: 'Light Up the Turrets.',
          desc: 'Deploy plasma turrets across empty floor tiles and pair them with energy cores to shred incoming waves until dawn.',
          icon: Crosshair,
          accent: '#59d2ff',
        },
      ]
    : [
        {
          num: '01',
          tag: 'BED / 资源核心',
          title: '先找床，再发育。',
          desc: '熄灯前冲进空房间上床躺平。睡眠持续产出金币与电力，升级床铺让资源滚雪球式飙升。',
          icon: BedDouble,
          accent: '#ffe04b',
        },
        {
          num: '02',
          tag: 'DOOR / 生存底线',
          title: '门，别让它破。',
          desc: '防盗门是午夜最后一道防线。随时升级与紧急修复房门血量，拖住幽灵每一轮拍门攻势。',
          icon: Shield,
          accent: '#0be08b',
        },
        {
          num: '03',
          tag: 'TOWER / 反击时刻',
          title: '塔，把压力打回去。',
          desc: '在空地部署多座等离子炮塔并持续升级，全自动激光齐射将午夜幽灵彻底挡在门外。',
          icon: Crosshair,
          accent: '#59d2ff',
        },
      ];

  const podium =
    league === 'human'
      ? [
          { rank: '02', name: isEn ? 'NightOwl_B' : '夜猫选手B', time: '09:21', h: 'h-32', color: '#94b8ff' },
          { rank: '01', name: isEn ? 'DreamWalker_A' : '梦游选手A', time: '09:48', h: 'h-44', color: '#ffe04b' },
          { rank: '03', name: isEn ? 'DoorKeeper_C' : '守门选手C', time: '08:56', h: 'h-24', color: '#0be08b' },
        ]
      : [
          { rank: '02', name: isEn ? 'PLAI Pod 02' : 'PLAI 练习舱 02', time: '11:12', h: 'h-32', color: '#94b8ff' },
          { rank: '01', name: isEn ? 'PLAI Pod 01' : 'PLAI 练习舱 01', time: '12:04', h: 'h-44', color: '#c084fc' },
          { rank: '03', name: isEn ? 'PLAI Pod 03' : 'PLAI 练习舱 03', time: '10:38', h: 'h-24', color: '#0be08b' },
        ];

  return (
    <div className="min-h-screen bg-[#080722] text-white">
      <GameSubNav />

      {/* Flagship Cyber-Purple Looping Video Hero */}
      <section className="relative overflow-hidden pb-16 pt-12 sm:pb-24 sm:pt-16">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <video
            autoPlay
            muted
            loop
            playsInline
            poster="/assets/generated/games/lieflat-dorm-wide.webp"
            className="h-full w-full object-cover object-center opacity-82"
          >
            <source src="/assets/generated/games/lieflat-dorm-loop.mp4" type="video/mp4" />
          </video>
          <div className="absolute inset-0 bg-gradient-to-r from-[#080722] via-[#080722]/90 via-40% to-[#080722]/15" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#080722] via-transparent to-[#080722]/55" />
        </div>

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="max-w-xl"
          >
            <span className="np-latin inline-flex items-center gap-2 rounded-full border border-[#ffe04b]/45 bg-[#ffe04b]/14 px-3.5 py-1 text-xs font-black tracking-[0.18em] text-[#ffe04b]">
              <Sparkles className="h-3.5 w-3.5" />
              {isEn ? 'DORM SURVIVAL TOWER DEFENSE · PvE' : '宿舍生存塔防 · PvE'}
            </span>

            {/* Approved ZCOOL KuaiLe Regular (#FFE04B) for 躺平发育 */}
            <h1
              data-lieflat-title
              className={`mt-4 text-6xl font-normal leading-[1.08] text-[#ffe04b] drop-shadow-[0_12px_36px_rgba(255,224,75,0.32)] sm:text-8xl ${
                isEn ? 'np-latin font-black tracking-tight' : 'np-game-title'
              }`}
            >
              {isEn ? 'LIE FLAT' : '躺平发育'}
            </h1>

            <h2 className="mt-3 text-3xl font-black leading-tight text-white sm:text-5xl">
              {isEn ? (
                <>
                  Stay Cozied Up.
                  <br />
                  Max Out Your Defenses.
                </>
              ) : (
                <>
                  人已躺平，
                  <br />
                  防线拉满。
                </>
              )}
            </h2>

            <p className="mt-4 text-base leading-relaxed text-purple-100/85 sm:text-lg">
              {isEn
                ? 'Dash into the midnight dorm, claim an empty bed, rack up coins while snoozing, and fortify your room with plasma turrets.'
                : '开始游戏，跑进宿舍找空床。躺下攒资源，升门、建塔守住这一夜。'}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <ActionButton variant="arcade" tone="mint" size="lg" href="#dorm-lab">
                {isEn ? 'Launch Dorm Lab' : '立即开局守夜'}
              </ActionButton>
              <ActionButton variant="cyber" tone="yellow" size="lg" href="#dorm-rules">
                {isEn ? 'Survival Rules' : '先看生存法则'}
              </ActionButton>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Kinetic Yellow Ticker */}
      <div className="overflow-hidden border-y-2 border-[#080722] bg-[#ffe04b] py-3 text-[#0c0a2a]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-6 gap-y-1 px-4 text-xs font-black tracking-wider sm:text-sm">
          {(isEn
            ? ['START SHIFT ↗', 'FIND EMPTY BED ↗', 'SNOOZE FOR COINS ↗', 'UPGRADE DOOR & TURRETS']
            : ['开始游戏 ↗', '移动找空床 ↗', '上床产金币 ↗', '升门建塔守住午夜']
          ).map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      </div>

      {/* Playable Interactive Dorm Tactical Lab */}
      <section id="dorm-lab" className="relative py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="np-latin text-xs font-black tracking-widest text-[#0be08b]">
                NIGHT SHIFT · INTERACTIVE SANDBOX
              </p>
              <h2 className="mt-2 text-3xl font-black sm:text-5xl">
                {isEn ? 'This Dorm Is Mine to Defend.' : '这一间，我来守。'}
              </h2>
            </div>
            <p className="max-w-md text-sm text-purple-100/75">
              {isEn
                ? 'Live playable defense loop: move Plai to bed, earn real-time coins & energy, upgrade defenses, and blast 3 shadow waves.'
                : '实时可玩午夜防线：操控普莱躺平产币，实时升级床铺、加固防盗门并架起等离子炮塔击退三波幽灵！'}
            </p>
          </div>
          <DormDefenseGame />
        </div>
      </section>

      {/* 3D Survival Rules */}
      <section id="dorm-rules" className="relative py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-extrabold tracking-widest text-[#ffe04b]">
            {isEn ? 'SURVIVAL RULES' : '生存法则 · 资源花在刀刃上'}
          </p>
          <h2 className="mt-2 text-3xl font-black sm:text-5xl">
            {isEn ? 'Run to Bed. Wake Up Rich.' : '先跑，找空床。躺下，才发育。'}
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {rules.map((r) => {
              const Icon = r.icon;
              return (
                <TiltCard
                  key={r.num}
                  maxTilt={5}
                  className="rounded-3xl border border-white/14 bg-gradient-to-b from-[#17124a] to-[#0d0d32] p-7 shadow-[0_20px_50px_rgba(3,4,20,0.5)]"
                >
                  <div className="flex items-center justify-between">
                    <span className="np-latin text-3xl font-black opacity-35">{r.num}</span>
                    <span
                      style={{ backgroundColor: r.accent }}
                      className="flex h-11 w-11 items-center justify-center rounded-2xl text-[#080722]"
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                  </div>
                  <p className="np-latin mt-5 text-[11px] font-black tracking-widest text-[#a8f5d5]">
                    {r.tag}
                  </p>
                  <h3 className="mt-2 text-2xl font-black text-white">{r.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-purple-100/80">{r.desc}</p>
                </TiltCard>
              );
            })}
          </div>
        </div>
      </section>

      {/* Night Survival Podium (Clearly Labeled Demo Board) */}
      <section className="relative pb-24 pt-12 sm:pb-28">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-[30px] border border-white/14 bg-[#100d38]/90 p-6 sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffe04b]/40 bg-[#ffe04b]/12 px-3 py-1 text-[11px] font-black text-[#ffe04b]">
                  <Trophy className="h-3.5 w-3.5" />
                  {isEn ? 'DEMO LEADERBOARD · SAMPLE DATA' : '演示榜单 · 虚构布局样例'}
                </span>
                <h2 className="mt-3 text-3xl font-black sm:text-4xl">
                  {isEn ? "Tonight's Survival Board" : '今夜生存榜'}
                </h2>
              </div>

              <div className="flex gap-1.5 rounded-xl border border-white/14 bg-[#080722] p-1">
                {(['human', 'agent'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setLeague(tab)}
                    className={`cursor-pointer rounded-lg px-4 py-2 text-xs font-black transition ${
                      league === tab
                        ? 'bg-[#ffe04b] text-[#080722]'
                        : 'text-purple-100/75 hover:text-white'
                    }`}
                  >
                    {tab === 'human'
                      ? isEn
                        ? 'Human Arena'
                        : '真人挑战'
                      : isEn
                      ? 'Agent Practice'
                      : 'Agent 练习'}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-10 grid grid-cols-3 items-end gap-3 sm:gap-6">
              {podium.map((p) => (
                <div key={p.rank + league} className="flex flex-col items-center text-center">
                  <span className="np-latin text-xs font-black text-purple-200/70">#{p.rank}</span>
                  <b className="mt-1 text-sm font-black text-white sm:text-lg">{p.name}</b>
                  <div
                    style={{ borderColor: p.color }}
                    className={`mt-3 flex w-full flex-col items-center justify-center rounded-t-2xl border-2 border-b-0 bg-gradient-to-b from-white/12 to-white/[0.02] px-2 ${p.h}`}
                  >
                    <span style={{ color: p.color }} className="np-latin text-2xl font-black sm:text-3xl">
                      {p.time}
                    </span>
                    <span className="mt-1 text-[11px] font-bold text-purple-200/75">
                      {isEn ? 'Survived' : '守夜时长'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-6 text-center text-xs text-purple-200/60">
              {isEn
                ? 'Human & Agent leaderboards remain strictly separated. Sample display data only.'
                : '真人榜与 Agent 练习榜独立分榜展示。当前为演示样例，不代表真实联网成绩。'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
