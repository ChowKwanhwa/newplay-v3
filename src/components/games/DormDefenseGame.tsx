import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BedDouble,
  Coins,
  Crosshair,
  RotateCcw,
  Shield,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { arcadeAudio } from '../../utils/arcadeAudio';
import { ActionButton } from '../ActionButton';

type Phase = 'ready' | 'corridor' | 'sleeping' | 'victory' | 'breached';

interface GridPos {
  x: number;
  y: number;
}

const GRID_W = 5;
const GRID_H = 4;
const BED_POS: GridPos = { x: 4, y: 1 };
const DOOR_POS: GridPos = { x: 0, y: 1 };

export function DormDefenseGame() {
  const { isEn } = useLanguage();

  const [phase, setPhase] = useState<Phase>('ready');
  const [plaiPos, setPlaiPos] = useState<GridPos>({ x: 1, y: 3 });
  const [coins, setCoins] = useState(0);
  const [energy, setEnergy] = useState(0);
  const [bedLv, setBedLv] = useState(1);
  const [doorLv, setDoorLv] = useState(1);
  const [doorHp, setDoorHp] = useState(100);
  const [doorMaxHp, setDoorMaxHp] = useState(100);
  const [turrets, setTurrets] = useState<number[]>([0, 0, 0]); // levels 0..3
  const [wave, setWave] = useState(1);
  const [ghostHp, setGhostHp] = useState(90);
  const [ghostMaxHp, setGhostMaxHp] = useState(90);
  const [laserFlash, setLaserFlash] = useState(false);
  const [doorShake, setDoorShake] = useState(false);
  const [coinPop, setCoinPop] = useState<number | null>(null);
  const [advisorNote, setAdvisorNote] = useState<string>('');

  const bedCost = bedLv * 28;
  const doorCost = doorLv * 32;
  const repairCost = 18;
  const activeTurretCount = turrets.filter((t) => t > 0).length;
  const totalDps = turrets.reduce((sum, lv) => sum + lv * 9, 0);

  const startGame = useCallback(() => {
    arcadeAudio.playClick();
    setPhase('corridor');
    setPlaiPos({ x: 1, y: 3 });
    setCoins(24);
    setEnergy(10);
    setBedLv(1);
    setDoorLv(1);
    setDoorHp(100);
    setDoorMaxHp(100);
    setTurrets([0, 0, 0]);
    setWave(1);
    setGhostHp(90);
    setGhostMaxHp(90);
    setAdvisorNote(
      isEn
        ? 'Lights out soon! Move Plai to the glowing empty bed at top-right.'
        : '熄灯倒计时！快操控普莱冲到右上角的发光空床躺下！'
    );
  }, [isEn]);

  const movePlai = useCallback(
    (dx: number, dy: number) => {
      if (phase !== 'corridor') return;
      arcadeAudio.playClick();
      setPlaiPos((prev) => {
        const nx = Math.max(0, Math.min(GRID_W - 1, prev.x + dx));
        const ny = Math.max(0, Math.min(GRID_H - 1, prev.y + dy));
        if (nx === BED_POS.x && ny === BED_POS.y) {
          setPhase('sleeping');
          arcadeAudio.playCoin();
          setAdvisorNote(
            isEn
              ? 'Tucked in! Coins are flowing—place your first Plasma Turret before the ghost knocks!'
              : '已上床躺平！金币狂飙中，先部署第一座等离子炮塔并留意门血量！'
          );
        }
        return { x: nx, y: ny };
      });
    },
    [phase, isEn]
  );

  // Keyboard WASD / Arrows for corridor movement
  useEffect(() => {
    if (phase !== 'corridor') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        movePlai(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        movePlai(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        movePlai(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        movePlai(1, 0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, movePlai]);

  // Real-time game tick while sleeping (economy + ghost attacks + turret laser fire)
  useEffect(() => {
    if (phase !== 'sleeping') return;
    const id = window.setInterval(() => {
      const coinGain = bedLv * 8 + 4;
      const energyGain = bedLv * 3 + 2;
      setCoins((c) => c + coinGain);
      setEnergy((e) => e + energyGain);
      setCoinPop(coinGain);
      window.setTimeout(() => setCoinPop(null), 500);

      // Ghost knocks on door
      const incomingDmg = Math.max(4, wave * 9 - doorLv * 2);
      setDoorShake(true);
      window.setTimeout(() => setDoorShake(false), 260);
      setDoorHp((hp) => {
        const nextHp = Math.max(0, hp - incomingDmg);
        if (nextHp <= 0) {
          setPhase('breached');
          arcadeAudio.playFail();
        } else if (nextHp < doorMaxHp * 0.42) {
          setAdvisorNote(
            isEn
              ? 'Door armor below 40%! Repair or upgrade the Vault Door right now!'
              : '警报：防盗门血量告急！建议立刻紧急修复或升级房门！'
          );
        }
        return nextHp;
      });

      // Turrets shoot laser at ghost
      if (totalDps > 0) {
        setLaserFlash(true);
        arcadeAudio.playLaser();
        window.setTimeout(() => setLaserFlash(false), 280);
        setGhostHp((ghp) => {
          const nextGhost = ghp - totalDps;
          if (nextGhost <= 0) {
            if (wave >= 3) {
              setPhase('victory');
              arcadeAudio.playWin();
              return 0;
            }
            const nextWave = wave + 1;
            const nextMax = nextWave === 2 ? 170 : 270;
            setWave(nextWave);
            setGhostMaxHp(nextMax);
            setCoins((c) => c + 45);
            arcadeAudio.playMatch(nextWave);
            setAdvisorNote(
              isEn
                ? `Wave ${wave} repelled! +45 bonus coins—Wave ${nextWave} Shadow Boss incoming!`
                : `第 ${wave} 波幽灵已击退！奖励 +45 金币，第 ${nextWave} 波更强攻势来袭！`
            );
            return nextMax;
          }
          return nextGhost;
        });
      }
    }, 1150);

    return () => window.clearInterval(id);
  }, [phase, bedLv, doorLv, doorMaxHp, totalDps, wave, isEn]);

  function upgradeBed() {
    if (phase !== 'sleeping' || coins < bedCost || bedLv >= 5) return;
    arcadeAudio.playCoin();
    setCoins((c) => c - bedCost);
    setBedLv((lv) => lv + 1);
  }

  function upgradeDoor() {
    if (phase !== 'sleeping' || coins < doorCost || doorLv >= 5) return;
    arcadeAudio.playMatch(2);
    setCoins((c) => c - doorCost);
    setDoorLv((lv) => lv + 1);
    setDoorMaxHp((m) => {
      const next = m + 55;
      setDoorHp(next);
      return next;
    });
  }

  function repairDoor() {
    if (phase !== 'sleeping' || coins < repairCost || doorHp >= doorMaxHp) return;
    arcadeAudio.playClick();
    setCoins((c) => c - repairCost);
    setDoorHp((hp) => Math.min(doorMaxHp, hp + 45));
  }

  function upgradeTurret(slot: number) {
    if (phase !== 'sleeping') return;
    const lv = turrets[slot];
    if (lv >= 3) return;
    const costCoins = lv === 0 ? 22 : lv * 34;
    const costEnergy = lv === 0 ? 8 : lv * 14;
    if (coins < costCoins || energy < costEnergy) return;
    arcadeAudio.playLaser();
    setCoins((c) => c - costCoins);
    setEnergy((e) => e - costEnergy);
    setTurrets((prev) => prev.map((v, i) => (i === slot ? v + 1 : v)));
  }

  const distToBed = Math.abs(plaiPos.x - BED_POS.x) + Math.abs(plaiPos.y - BED_POS.y);

  return (
    <div className="relative overflow-hidden rounded-[30px] border-2 border-[#a855f7]/45 bg-gradient-to-br from-[#130d38] via-[#171248] to-[#0a0f2e] p-5 shadow-[0_28px_90px_rgba(5,4,25,0.75)] sm:p-8">
      {/* Top Telemetry Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/12 pb-5">
        <div className="flex items-center gap-3">
          <span className="np-latin rounded-xl bg-[#ffe04b] px-3 py-1 text-xs font-black text-[#120b34]">
            NIGHT SHIFT
          </span>
          <h3 className="text-xl font-black text-white sm:text-2xl">
            {isEn ? 'Midnight Dorm Tactical Lab' : '午夜宿舍战术实验室'}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            data-dorm-coins
            className="np-latin inline-flex items-center gap-1.5 rounded-xl border border-[#ffe04b]/45 bg-[#ffe04b]/14 px-3 py-1.5 text-sm font-black text-[#ffe04b]"
          >
            <Coins className="h-4 w-4" />
            {coins}
          </span>
          <span className="np-latin inline-flex items-center gap-1.5 rounded-xl border border-[#0be08b]/45 bg-[#0be08b]/14 px-3 py-1.5 text-sm font-black text-[#0be08b]">
            <Zap className="h-4 w-4" />
            {energy}
          </span>
          <span className="np-latin rounded-xl border border-[#c084fc]/45 bg-[#a855f7]/18 px-3 py-1.5 text-xs font-black text-[#e9d5ff]">
            WAVE {wave} / 3
          </span>
        </div>
      </div>

      {/* Main Two-Column Arena */}
      <div className="mt-6 grid gap-6 lg:grid-cols-[1.25fr_0.9fr]">
        {/* Interactive Isometric-Style Dorm Floor */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#8b5cf6]/35 bg-[#090826] p-4 sm:p-6">
          {/* Ghost Boss Bar */}
          <div className="mb-4 flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#140e3c]/85 px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <span className="text-xl" aria-hidden="true">
                👾
              </span>
              <div>
                <p className="text-xs font-black text-[#e9d5ff]">
                  {isEn ? `Shadow Ghost · Wave ${wave}` : `午夜游荡幽灵 · 第 ${wave} 波`}
                </p>
                <p className="np-latin text-[11px] font-bold text-purple-200/75">
                  HP {Math.max(0, ghostHp)} / {ghostMaxHp} · DPS {totalDps}/s
                </p>
              </div>
            </div>
            <div className="h-2.5 w-32 overflow-hidden rounded-full bg-white/10 sm:w-44">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#ff4d8d] to-[#a855f7] transition-all duration-300"
                style={{ width: `${Math.max(0, (ghostHp / ghostMaxHp) * 100)}%` }}
              />
            </div>
          </div>

          {/* 5x4 Interactive Room Grid */}
          <div className="relative grid grid-cols-5 gap-2 sm:gap-2.5">
            {/* Neon Laser Beam Overlay */}
            <AnimatePresence>
              {laserFlash && (
                <motion.div
                  initial={{ opacity: 0, scaleX: 0.2 }}
                  animate={{ opacity: 1, scaleX: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="pointer-events-none absolute left-[12%] top-[34%] z-30 h-1.5 w-[66%] origin-right rounded-full bg-gradient-to-l from-[#0be08b] via-[#59f3ff] to-[#ffe04b] shadow-[0_0_22px_#0be08b]"
                />
              )}
            </AnimatePresence>

            {Array.from({ length: GRID_W * GRID_H }).map((_, idx) => {
              const x = idx % GRID_W;
              const y = Math.floor(idx / GRID_W);
              const isBed = x === BED_POS.x && y === BED_POS.y;
              const isDoor = x === DOOR_POS.x && y === DOOR_POS.y;
              const isPlai = plaiPos.x === x && plaiPos.y === y;
              const turretSlot =
                y === 0 && x >= 1 && x <= 3 ? x - 1 : -1;
              const turretLv = turretSlot >= 0 ? turrets[turretSlot] : 0;

              return (
                <motion.button
                  key={`${x}-${y}`}
                  type="button"
                  onClick={() => {
                    if (phase === 'corridor') {
                      if (Math.abs(x - plaiPos.x) + Math.abs(y - plaiPos.y) === 1) {
                        movePlai(x - plaiPos.x, y - plaiPos.y);
                      } else if (isBed) {
                        // Quick jump straight into bed on click
                        setPlaiPos(BED_POS);
                        setPhase('sleeping');
                        arcadeAudio.playCoin();
                      }
                    } else if (phase === 'sleeping' && turretSlot >= 0) {
                      upgradeTurret(turretSlot);
                    }
                  }}
                  animate={isDoor && doorShake ? { x: [-4, 4, -3, 3, 0] } : undefined}
                  transition={{ duration: 0.25 }}
                  className={`relative flex aspect-square flex-col items-center justify-center rounded-2xl border-2 p-1 text-center transition ${
                    isBed
                      ? 'border-[#ffe04b] bg-gradient-to-br from-[#3b1f7a] to-[#231254] shadow-[0_0_24px_rgba(255,224,75,0.28)]'
                      : isDoor
                      ? 'border-[#0be08b] bg-gradient-to-br from-[#123d42] to-[#0a2335]'
                      : turretSlot >= 0
                      ? 'cursor-pointer border-[#59d2ff]/45 bg-[#112154]/80 hover:border-[#0be08b]'
                      : 'border-white/10 bg-[#11153e]/70'
                  }`}
                >
                  {isDoor && (
                    <>
                      <Shield className="h-5 w-5 text-[#0be08b] sm:h-6 sm:w-6" />
                      <span className="np-latin mt-0.5 text-[10px] font-black text-[#a8f5d5]">
                        Lv.{doorLv}
                      </span>
                      <div className="mt-1 h-1.5 w-[80%] overflow-hidden rounded-full bg-black/50">
                        <div
                          className="h-full bg-[#0be08b] transition-all"
                          style={{ width: `${(doorHp / doorMaxHp) * 100}%` }}
                        />
                      </div>
                    </>
                  )}

                  {isBed && (
                    <>
                      <BedDouble className="h-5 w-5 text-[#ffe04b] sm:h-6 sm:w-6" />
                      <span className="np-latin text-[10px] font-black text-[#ffe04b]">
                        {phase === 'sleeping' ? `Zzz Lv.${bedLv}` : isEn ? 'BED' : '空床'}
                      </span>
                      <AnimatePresence>
                        {coinPop && phase === 'sleeping' && (
                          <motion.span
                            initial={{ opacity: 1, y: 0 }}
                            animate={{ opacity: 0, y: -22 }}
                            exit={{ opacity: 0 }}
                            className="np-latin pointer-events-none absolute -top-2 text-xs font-black text-[#ffe04b]"
                          >
                            +{coinPop}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </>
                  )}

                  {turretSlot >= 0 && (
                    <>
                      <Crosshair
                        className={`h-5 w-5 sm:h-6 sm:w-6 ${
                          turretLv > 0 ? 'text-[#0be08b]' : 'text-blue-300/45'
                        }`}
                      />
                      <span className="np-latin mt-0.5 text-[10px] font-black text-blue-100">
                        {turretLv > 0 ? `T${turretSlot + 1} Lv.${turretLv}` : isEn ? '+TURRET' : '+建炮塔'}
                      </span>
                    </>
                  )}

                  {isPlai && phase !== 'ready' && (
                    <motion.img
                      layoutId="dorm-plai-sprite"
                      src="/assets/brand/plai-intro-transparent.png"
                      alt="Plai"
                      className="pointer-events-none absolute inset-1 z-20 m-auto h-[84%] w-[84%] object-contain drop-shadow-[0_6px_14px_rgba(11,224,139,0.55)]"
                    />
                  )}
                </motion.button>
              );
            })}
          </div>

          {/* PLAI Advisor Strip */}
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-[#0be08b]/35 bg-[#0d1c47]/80 px-4 py-3">
            <Sparkles className="h-4 w-4 shrink-0 text-[#ffe04b]" />
            <p data-dorm-status className="text-xs font-bold text-blue-50 sm:text-sm">
              {advisorNote ||
                (isEn
                  ? 'Press Start Shift, run to the golden bed, then build plasma turrets to survive 3 Midnight Waves!'
                  : '点击「开始守夜」，移动普莱躺上发光空床，攒金币升级门并建炮塔守住 3 波攻势！')}
            </p>
          </div>

          {/* Victory / Breached Overlay */}
          <AnimatePresence>
            {(phase === 'victory' || phase === 'breached') && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#080720]/90 p-6 text-center backdrop-blur-md"
              >
                <span
                  className={`np-latin rounded-full px-3.5 py-1 text-xs font-black ${
                    phase === 'victory'
                      ? 'bg-[#0be08b]/20 text-[#0be08b]'
                      : 'bg-[#ff4d8d]/20 text-[#ff7aa8]'
                  }`}
                >
                  {phase === 'victory'
                    ? isEn
                      ? 'DAWN REACHED · VICTORY!'
                      : '天亮了 · 守夜成功！'
                    : isEn
                    ? 'DOOR BREACHED!'
                    : '防盗门被攻破！'}
                </span>
                <h4 className="mt-3 text-3xl font-black text-white">
                  {phase === 'victory'
                    ? isEn
                      ? 'Cozy Bed. Unbreakable Defense.'
                      : '躺得安稳，防线拉满！'
                    : isEn
                    ? 'Ghost Slipped Inside!'
                    : '差一点就守住了！'}
                </h4>
                <p className="mt-2 text-sm text-blue-200">
                  {isEn
                    ? `Bed Lv.${bedLv} · Door Lv.${doorLv} · ${activeTurretCount} Turrets Active`
                    : `床铺 Lv.${bedLv} · 房门 Lv.${doorLv} · 部署炮塔 ${activeTurretCount} 座`}
                </p>
                <div className="mt-5">
                  <ActionButton variant="arcade" tone="yellow" size="md" showArrow={false} onClick={startGame}>
                    <span className="inline-flex items-center gap-1.5">
                      <RotateCcw className="h-4 w-4" />
                      {isEn ? 'Play Next Night' : '再来一夜'}
                    </span>
                  </ActionButton>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Tactical Control Panel */}
        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-white/12 bg-[#0d143d]/90 p-5">
          {phase === 'ready' && (
            <div className="my-auto py-6 text-center">
              <span className="np-latin text-xs font-black tracking-widest text-[#ffe04b]">
                READY TO LIE FLAT?
              </span>
              <h4 className="mt-2 text-2xl font-black text-white">
                {isEn ? 'Step 1: Claim the Empty Bed' : '第一步：熄灯前抢占空床'}
              </h4>
              <p className="mt-2 text-sm text-blue-200/80">
                {isEn
                  ? 'Use WASD / Arrow Keys or the tactile D-pad below, then build your defense.'
                  : '用方向键 / WASD 或下方虚拟手柄移动普莱上床，躺平开始发育。'}
              </p>
              <div className="mt-6">
                <ActionButton
                  variant="arcade"
                  tone="yellow"
                  size="lg"
                  showArrow={false}
                  onClick={startGame}
                >
                  {isEn ? 'Start Night Shift' : '开始游戏'}
                </ActionButton>
              </div>
            </div>
          )}

          {phase === 'corridor' && (
            <div className="flex flex-1 flex-col items-center justify-center gap-5">
              <div className="text-center">
                <span className="np-latin rounded-full bg-[#ffe04b]/18 px-3 py-1 text-[11px] font-black text-[#ffe04b]">
                  {isEn ? `${distToBed} STEPS TO BED` : `距离空床还有 ${distToBed} 步`}
                </span>
                <h4 className="mt-2 text-xl font-black text-white">
                  {isEn ? 'Move Plai to the Golden Bed' : '移动普莱到发光空床'}
                </h4>
              </div>

              {/* Arcade D-Pad */}
              <div className="grid grid-cols-3 gap-2">
                <span />
                <button
                  type="button"
                  data-dorm-move="up"
                  onClick={() => movePlai(0, -1)}
                  aria-label="Up"
                  className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl border-2 border-[#ffe04b]/50 bg-[#1a2260] text-[#ffe04b] transition hover:bg-[#ffe04b] hover:text-[#0c1033]"
                >
                  <ArrowUp className="h-5 w-5" />
                </button>
                <span />
                <button
                  type="button"
                  data-dorm-move="left"
                  onClick={() => movePlai(-1, 0)}
                  aria-label="Left"
                  className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl border-2 border-[#ffe04b]/50 bg-[#1a2260] text-[#ffe04b] transition hover:bg-[#ffe04b] hover:text-[#0c1033]"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  data-dorm-move="down"
                  onClick={() => movePlai(0, 1)}
                  aria-label="Down"
                  className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl border-2 border-[#ffe04b]/50 bg-[#1a2260] text-[#ffe04b] transition hover:bg-[#ffe04b] hover:text-[#0c1033]"
                >
                  <ArrowDown className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  data-dorm-move="right"
                  onClick={() => movePlai(1, 0)}
                  aria-label="Right"
                  className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-xl border-2 border-[#ffe04b]/50 bg-[#1a2260] text-[#ffe04b] transition hover:bg-[#ffe04b] hover:text-[#0c1033]"
                >
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>

              <button
                type="button"
                data-dorm-quickbed
                onClick={() => {
                  setPlaiPos(BED_POS);
                  setPhase('sleeping');
                  arcadeAudio.playCoin();
                }}
                className="cursor-pointer rounded-xl border border-[#0be08b]/45 bg-[#0be08b]/14 px-4 py-2 text-xs font-extrabold text-[#a8f5d5] transition hover:bg-[#0be08b] hover:text-[#051030]"
              >
                {isEn ? '⚡ Dash Directly to Bed' : '⚡ 一键冲刺上床'}
              </button>
            </div>
          )}

          {(phase === 'sleeping' || phase === 'victory' || phase === 'breached') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black tracking-wider text-[#a8f5d5]">
                  {isEn ? 'LIVE UPGRADES' : '实时防线升级'}
                </span>
                <button
                  type="button"
                  onClick={startGame}
                  className="cursor-pointer text-xs font-bold text-blue-300 hover:text-[#ffe04b]"
                >
                  {isEn ? 'Reset' : '重开'}
                </button>
              </div>

              {/* Bed Upgrade */}
              <button
                type="button"
                data-dorm-upgrade-bed
                disabled={phase !== 'sleeping' || coins < bedCost || bedLv >= 5}
                onClick={upgradeBed}
                className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-[#ffe04b]/35 bg-[#1b174f] px-4 py-3 text-left transition hover:border-[#ffe04b] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <div className="flex items-center gap-3">
                  <BedDouble className="h-5 w-5 text-[#ffe04b]" />
                  <div>
                    <b className="block text-sm font-black text-white">
                      {isEn ? `Upgrade Bed (Lv.${bedLv})` : `升级床铺 (Lv.${bedLv})`}
                    </b>
                    <span className="text-[11px] text-blue-200/75">
                      {isEn ? `+${bedLv * 8 + 4} coins / tick` : `每秒产出 +${bedLv * 8 + 4} 金币`}
                    </span>
                  </div>
                </div>
                <span className="np-latin rounded-lg bg-[#ffe04b] px-2.5 py-1 text-xs font-black text-[#0b1030]">
                  {bedLv >= 5 ? 'MAX' : `${bedCost} 🪙`}
                </span>
              </button>

              {/* Door Upgrade & Repair */}
              <div className="grid grid-cols-[1fr_auto] gap-2">
                <button
                  type="button"
                  data-dorm-upgrade-door
                  disabled={phase !== 'sleeping' || coins < doorCost || doorLv >= 5}
                  onClick={upgradeDoor}
                  className="flex cursor-pointer items-center justify-between rounded-2xl border border-[#0be08b]/35 bg-[#10294a] px-4 py-3 text-left transition hover:border-[#0be08b] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <div className="flex items-center gap-2.5">
                    <Shield className="h-5 w-5 text-[#0be08b]" />
                    <div>
                      <b className="block text-sm font-black text-white">
                        {isEn ? `Vault Door Lv.${doorLv}` : `加固防盗门 Lv.${doorLv}`}
                      </b>
                      <span className="np-latin text-[11px] text-blue-200/75">
                        HP {doorHp}/{doorMaxHp}
                      </span>
                    </div>
                  </div>
                  <span className="np-latin rounded-lg bg-[#0be08b] px-2.5 py-1 text-xs font-black text-[#051030]">
                    {doorLv >= 5 ? 'MAX' : `${doorCost} 🪙`}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={phase !== 'sleeping' || coins < repairCost || doorHp >= doorMaxHp}
                  onClick={repairDoor}
                  title={isEn ? 'Emergency Repair' : '紧急修门'}
                  className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-white/18 bg-white/8 px-3 text-[11px] font-black text-[#ffe04b] transition hover:bg-white/16 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Wrench className="h-4 w-4" />
                  <span className="np-latin mt-0.5">{repairCost}🪙</span>
                </button>
              </div>

              {/* 3 Plasma Turret Slots */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                {turrets.map((lv, idx) => {
                  const cCost = lv === 0 ? 22 : lv * 34;
                  const eCost = lv === 0 ? 8 : lv * 14;
                  const canBuy = phase === 'sleeping' && lv < 3 && coins >= cCost && energy >= eCost;
                  return (
                    <button
                      key={idx}
                      type="button"
                      data-dorm-turret={idx}
                      disabled={!canBuy}
                      onClick={() => upgradeTurret(idx)}
                      className="flex cursor-pointer flex-col items-center rounded-2xl border border-[#59d2ff]/35 bg-[#101e52] p-2.5 text-center transition hover:border-[#59d2ff] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Crosshair className={`h-4 w-4 ${lv > 0 ? 'text-[#0be08b]' : 'text-[#59d2ff]'}`} />
                      <b className="mt-1 text-xs font-black text-white">
                        {lv === 0
                          ? isEn
                            ? `Turret ${idx + 1}`
                            : `炮塔位 ${idx + 1}`
                          : `Lv.${lv}`}
                      </b>
                      <span className="np-latin mt-0.5 text-[10px] font-bold text-[#a8f5d5]">
                        {lv >= 3 ? 'MAX' : `${cCost}🪙 ${eCost}⚡`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <p className="border-t border-white/10 pt-3 text-[11px] text-blue-200/60">
            {isEn
              ? 'Local playable tactical sandbox · No real rewards or server score submission.'
              : '本地实时可玩战术沙盘 · 数值为演示规则，不扣费不提交外部成绩。'}
          </p>
        </div>
      </div>
    </div>
  );
}
