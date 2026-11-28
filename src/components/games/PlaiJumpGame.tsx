import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, Flame, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { arcadeAudio } from '../../utils/arcadeAudio';
import { ActionButton } from '../ActionButton';

interface Platform {
  x: number;
  y: number;
  w: number;
  color: string;
  sideColor: string;
  glow: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const BEST_KEY = 'np_plai_jump_best';
const PALETTES = [
  { color: '#234bff', sideColor: '#10278a', glow: '#59a6ff' },
  { color: '#0be08b', sideColor: '#067d4d', glow: '#a8f5d5' },
  { color: '#ffe44d', sideColor: '#b89408', glow: '#fff3a3' },
  { color: '#8b5cf6', sideColor: '#4c26a8', glow: '#d8b4fe' },
  { color: '#38bdf8', sideColor: '#0c6b96', glow: '#bae6fd' },
];

export function PlaiJumpGame() {
  const { isEn } = useLanguage();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const plaiImgRef = useRef<HTMLImageElement | null>(null);

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [chargePct, setChargePct] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusLine, setStatusLine] = useState('');
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(window.localStorage.getItem(BEST_KEY) || '0');
    } catch {
      return 0;
    }
  });

  // Mutable 60fps simulation state
  const stateRef = useRef({
    platforms: [] as Platform[],
    plaiX: 110,
    plaiY: 270,
    plaiScaleY: 1,
    cameraX: 0,
    targetCameraX: 0,
    charging: false,
    charge: 0,
    jumping: false,
    jumpT: 0,
    jumpFromX: 110,
    jumpFromY: 270,
    jumpToX: 110,
    jumpToY: 270,
    jumpPeak: 90,
    falling: false,
    fallVy: 0,
    score: 0,
    combo: 0,
    particles: [] as Particle[],
    floats: [] as FloatText[],
    ripples: [] as { x: number; y: number; r: number; life: number; color: string }[],
    over: false,
  });

  const makeNextPlatform = useCallback((prev: Platform): Platform => {
    const pal = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const gap = 95 + Math.random() * 115;
    const w = Math.max(66, 98 - Math.min(24, stateRef.current.score * 0.12));
    const y = 240 + Math.random() * 55;
    return {
      x: prev.x + prev.w / 2 + gap + w / 2,
      y,
      w,
      ...pal,
    };
  }, []);

  const resetGame = useCallback(() => {
    arcadeAudio.playClick();
    const first: Platform = { x: 110, y: 275, w: 96, ...PALETTES[0] };
    const second: Platform = { x: 295, y: 255, w: 92, ...PALETTES[1] };
    const third: Platform = { x: 475, y: 270, w: 88, ...PALETTES[2] };
    const s = stateRef.current;
    s.platforms = [first, second, third];
    s.plaiX = first.x;
    s.plaiY = first.y;
    s.plaiScaleY = 1;
    s.cameraX = 0;
    s.targetCameraX = 0;
    s.charging = false;
    s.charge = 0;
    s.jumping = false;
    s.falling = false;
    s.fallVy = 0;
    s.score = 0;
    s.combo = 0;
    s.particles = [];
    s.floats = [];
    s.ripples = [];
    s.over = false;
    setScore(0);
    setCombo(0);
    setChargePct(0);
    setGameOver(false);
    setStatusLine(
      isEn
        ? 'Hold button, canvas, or Spacebar to charge—release to land on the next neon island!'
        : '按住画布、按钮或空格键蓄力，松开让普莱精准跳上下一座发光浮空岛！'
    );
  }, [isEn]);

  useEffect(() => {
    const img = new Image();
    img.src = '/assets/brand/plai-intro-transparent.png';
    img.onload = () => {
      plaiImgRef.current = img;
    };
    resetGame();
  }, [resetGame]);

  const startCharge = useCallback(() => {
    const s = stateRef.current;
    if (s.over || s.jumping || s.falling) return;
    s.charging = true;
  }, []);

  const releaseCharge = useCallback(() => {
    const s = stateRef.current;
    if (!s.charging || s.over || s.jumping) return;
    s.charging = false;
    const power = Math.max(12, s.charge);
    const jumpDist = 60 + power * 2.55;
    s.jumping = true;
    s.jumpT = 0;
    s.jumpFromX = s.plaiX;
    s.jumpFromY = s.plaiY;
    s.jumpToX = s.plaiX + jumpDist;
    // Target height interpolates toward next platform's height
    const nextPlat = s.platforms[1];
    s.jumpToY = nextPlat ? nextPlat.y : s.plaiY;
    s.jumpPeak = Math.min(s.jumpFromY, s.jumpToY) - (78 + power * 0.72);
    s.charge = 0;
    setChargePct(0);
    arcadeAudio.playJumpLaunch(power);

    // Launch particles
    for (let i = 0; i < 10; i += 1) {
      s.particles.push({
        x: s.plaiX,
        y: s.plaiY,
        vx: (Math.random() - 0.5) * 4,
        vy: -Math.random() * 3.5,
        life: 1,
        color: i % 2 === 0 ? '#0be08b' : '#ffe44d',
        size: 3 + Math.random() * 3,
      });
    }
  }, []);

  // Spacebar support
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
        e.preventDefault();
        startCharge();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        releaseCharge();
      }
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [startCharge, releaseCharge]);

  // 60fps Canvas Render & Physics Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const s = stateRef.current;

      // Update charge
      if (s.charging && !s.jumping && !s.over) {
        s.charge = Math.min(100, s.charge + dt * 96);
        s.plaiScaleY = 1 - (s.charge / 100) * 0.34;
        setChargePct(Math.round(s.charge));
      } else if (!s.jumping) {
        s.plaiScaleY += (1 - s.plaiScaleY) * 0.25;
      }

      // Update jump arc
      if (s.jumping) {
        s.jumpT = Math.min(1, s.jumpT + dt * 2.35);
        const t = s.jumpT;
        s.plaiX = s.jumpFromX + (s.jumpToX - s.jumpFromX) * t;
        // Quadratic Bezier vertical arc
        const inv = 1 - t;
        s.plaiY = inv * inv * s.jumpFromY + 2 * inv * t * s.jumpPeak + t * t * s.jumpToY;
        s.plaiScaleY = 1 + Math.sin(t * Math.PI) * 0.16;

        if (t >= 1) {
          s.jumping = false;
          s.plaiScaleY = 0.78;
          // Evaluate landing
          const landedIdx = s.platforms.findIndex(
            (p) => Math.abs(s.plaiX - p.x) <= p.w * 0.54
          );

          if (landedIdx === -1) {
            s.falling = true;
            s.fallVy = 2;
            s.over = true;
            setGameOver(true);
            arcadeAudio.playFail();
            setStatusLine(
              isEn
                ? 'Splash into the neon clouds! Hit Play Again for another run.'
                : '差一点点掉进云海啦！点击再来一局冲更高连击！'
            );
          } else if (landedIdx >= 1) {
            const targetPlat = s.platforms[landedIdx];
            const distFromCenter = Math.abs(s.plaiX - targetPlat.x);
            const perfect = distFromCenter <= 16;
            const nextCombo = perfect ? s.combo + 1 : 0;
            const gain = perfect ? 10 * (nextCombo + 1) : 10;
            s.combo = nextCombo;
            s.score += gain;
            setScore(s.score);
            setCombo(nextCombo);
            arcadeAudio.playLand(perfect, nextCombo);

            setBest((prev) => {
              const nextBest = Math.max(prev, s.score);
              try {
                window.localStorage.setItem(BEST_KEY, String(nextBest));
              } catch {
                // ignore
              }
              return nextBest;
            });

            s.ripples.push({
              x: s.plaiX,
              y: targetPlat.y,
              r: 6,
              life: 1,
              color: perfect ? '#ffe44d' : '#0be08b',
            });
            s.floats.push({
              x: s.plaiX,
              y: targetPlat.y - 68,
              text: perfect ? `PERFECT +${gain}!` : `+${gain}`,
              color: perfect ? '#ffe44d' : '#a8f5d5',
              life: 1,
            });
            for (let i = 0; i < (perfect ? 18 : 8); i += 1) {
              s.particles.push({
                x: s.plaiX,
                y: targetPlat.y,
                vx: (Math.random() - 0.5) * 6,
                vy: -1 - Math.random() * 4.5,
                life: 1,
                color: perfect ? '#ffe44d' : targetPlat.glow,
                size: 3 + Math.random() * 3.5,
              });
            }

            // Shift platforms and spawn next
            s.platforms = s.platforms.slice(landedIdx);
            while (s.platforms.length < 4) {
              s.platforms.push(makeNextPlatform(s.platforms[s.platforms.length - 1]));
            }
            s.targetCameraX = s.platforms[0].x - 115;

            setStatusLine(
              perfect
                ? isEn
                  ? `BULLSEYE x${nextCombo}! +${gain} points!`
                  : `精准正中靶心 ${nextCombo} 连击！+${gain} 分！`
                : isEn
                ? `Clean landing! +${gain} points — aim for the golden center ring!`
                : `稳稳落地 +${gain} 分！瞄准中央金圈可触发翻倍连击！`
            );
          } else {
            // Landed back on same platform
            arcadeAudio.playClick();
            setStatusLine(
              isEn
                ? 'Hold a bit longer to reach the next island!'
                : '蓄力再多按一小会儿，就能跳到下一块浮岛啦！'
            );
          }
        }
      }

      // Falling animation
      if (s.falling) {
        s.fallVy += 26 * dt;
        s.plaiY += s.fallVy;
      }

      // Smooth camera pan
      s.cameraX += (s.targetCameraX - s.cameraX) * 0.1;

      // Update particles / floats / ripples
      s.particles = s.particles
        .map((p) => ({ ...p, x: p.x + p.vx, y: p.y + p.vy, vy: p.vy + 0.15, life: p.life - dt * 1.8 }))
        .filter((p) => p.life > 0);
      s.floats = s.floats
        .map((f) => ({ ...f, y: f.y - dt * 42, life: f.life - dt * 1.15 }))
        .filter((f) => f.life > 0);
      s.ripples = s.ripples
        .map((r) => ({ ...r, r: r.r + dt * 110, life: r.life - dt * 1.7 }))
        .filter((r) => r.life > 0);

      // Draw
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const W = canvas.width;
          const H = canvas.height;

          // Sky gradient
          const grad = ctx.createLinearGradient(0, 0, 0, H);
          grad.addColorStop(0, '#071030');
          grad.addColorStop(0.58, '#0f225c');
          grad.addColorStop(1, '#1b387a');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, W, H);

          // Parallax stars
          ctx.fillStyle = 'rgba(168, 245, 213, 0.45)';
          for (let i = 0; i < 28; i += 1) {
            const sx = ((i * 97 - s.cameraX * 0.18) % W + W) % W;
            const sy = 22 + ((i * 43) % 150);
            ctx.fillRect(sx, sy, (i % 3) + 1.2, (i % 3) + 1.2);
          }

          // Parallax clouds
          ctx.fillStyle = 'rgba(130, 195, 255, 0.12)';
          for (let i = 0; i < 4; i += 1) {
            const cx = ((i * 220 - s.cameraX * 0.25) % (W + 180) + (W + 180)) % (W + 180) - 90;
            ctx.beginPath();
            ctx.ellipse(cx, 85 + (i % 2) * 34, 65, 18, 0, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.save();
          ctx.translate(-s.cameraX, 0);

          // Draw platforms
          s.platforms.forEach((p, idx) => {
            const left = p.x - p.w / 2;
            // Glow aura
            ctx.fillStyle = p.glow + '28';
            ctx.beginPath();
            ctx.ellipse(p.x, p.y + 18, p.w * 0.62, 16, 0, 0, Math.PI * 2);
            ctx.fill();

            // 3D block side
            ctx.fillStyle = p.sideColor;
            ctx.beginPath();
            ctx.roundRect(left, p.y, p.w, 34, 12);
            ctx.fill();

            // Top surface
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.roundRect(left, p.y - 10, p.w, 24, 10);
            ctx.fill();

            // Golden bullseye center ring on next platform
            if (idx === 1) {
              ctx.strokeStyle = '#ffe44d';
              ctx.lineWidth = 2.5;
              ctx.beginPath();
              ctx.ellipse(p.x, p.y + 2, 14, 5.5, 0, 0, Math.PI * 2);
              ctx.stroke();
            }
          });

          // Ripples
          s.ripples.forEach((r) => {
            ctx.strokeStyle = r.color;
            ctx.globalAlpha = Math.max(0, r.life);
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(r.x, r.y + 2, r.r, r.r * 0.36, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = 1;
          });

          // Charge energy ring under Plai
          if (s.charging) {
            ctx.strokeStyle = '#ffe44d';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(s.plaiX, s.plaiY + 2, 18 + s.charge * 0.3, 8 + s.charge * 0.1, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Plai sprite with squash & stretch
          const img = plaiImgRef.current;
          const baseSize = 78;
          const drawH = baseSize * s.plaiScaleY;
          const drawW = baseSize * (2 - s.plaiScaleY);
          if (img) {
            ctx.drawImage(img, s.plaiX - drawW / 2, s.plaiY - drawH + 8, drawW, drawH);
          } else {
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(s.plaiX, s.plaiY - 26, 22, 0, Math.PI * 2);
            ctx.fill();
          }

          // Particles
          s.particles.forEach((p) => {
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          });

          // Floating score text
          s.floats.forEach((f) => {
            ctx.globalAlpha = Math.max(0, f.life);
            ctx.font = '900 18px "NewPlay Space", sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = f.color;
            ctx.fillText(f.text, f.x, f.y);
            ctx.globalAlpha = 1;
          });

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isEn, makeNextPlatform]);

  function copyChallenge() {
    const text = isEn
      ? `I just scored ${best} in NewPlay Plai Sky Jump! Can you beat my streak? https://newplay.game/jump/`
      : `我在 NewPlay《普莱跳一跳》跳出了 ${best} 分！来试试你能超过我吗？https://newplay.game/jump/`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(true);
    arcadeAudio.playClick();
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="grid gap-7 lg:grid-cols-[1.45fr_0.85fr]">
      {/* Left Interactive Canvas Console */}
      <div className="relative overflow-hidden rounded-[30px] border-2 border-[#59d2ff]/40 bg-[#0a153a] p-5 shadow-[0_26px_80px_rgba(3,10,36,0.65)] sm:p-7">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="np-latin text-[11px] font-black tracking-widest text-[#59d2ff]">
              60FPS PHYSICS ARCADE
            </span>
            <h3 className="text-xl font-black text-white sm:text-2xl">
              {isEn ? 'How Far Can Plai Leap?' : '这次能跳多远？'}
            </h3>
          </div>
          <div className="flex items-center gap-3">
            {combo >= 1 && (
              <span className="np-latin inline-flex items-center gap-1 rounded-xl border border-[#ffe44d]/50 bg-[#ffe44d]/18 px-3 py-1 text-xs font-black text-[#ffe44d]">
                <Flame className="h-3.5 w-3.5" />
                {combo}x PERFECT
              </span>
            )}
            <div className="rounded-2xl border border-white/15 bg-[#060e29] px-4 py-1.5 text-right">
              <span className="block text-[10px] font-bold text-blue-200/70">
                {isEn ? 'SCORE' : '当前得分'}
              </span>
              <strong data-jump-score className="np-latin text-3xl font-black leading-none text-[#ffe44d]">
                {score}
              </strong>
            </div>
          </div>
        </div>

        {/* Interactive Canvas Stage */}
        <div
          onPointerDown={(e) => {
            e.preventDefault();
            startCharge();
          }}
          onPointerUp={releaseCharge}
          onPointerLeave={releaseCharge}
          onPointerCancel={releaseCharge}
          className="relative cursor-pointer select-none overflow-hidden rounded-2xl border-2 border-white/15 touch-none"
        >
          <canvas
            ref={canvasRef}
            width={680}
            height={340}
            className="block h-auto w-full"
          />

          {gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#060e2a]/84 p-5 text-center backdrop-blur-sm">
              <span className="np-latin rounded-full bg-[#ff7aa8]/20 px-3 py-1 text-xs font-black text-[#ff7aa8]">
                {isEn ? 'MISSED LANDING' : '掉进霓虹云海啦'}
              </span>
              <p className="mt-2 text-3xl font-black text-white">
                {isEn ? `Score: ${score}` : `本局得分：${score}`}
              </p>
              <div className="mt-4">
                <ActionButton variant="arcade" tone="yellow" size="md" showArrow={false} onClick={resetGame}>
                  {isEn ? 'Jump Again' : '再来一局'}
                </ActionButton>
              </div>
            </div>
          )}
        </div>

        {/* Power Charge Gauge */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-blue-200/80">
            <span>{isEn ? 'JUMP CHARGE POWER' : '跳跃蓄力能量条'}</span>
            <span className="np-latin text-[#ffe44d]">{chargePct}%</span>
          </div>
          <div className="h-3.5 w-full overflow-hidden rounded-full border border-white/15 bg-[#060e29]">
            <div
              className="h-full rounded-full transition-all duration-75"
              style={{
                width: `${chargePct}%`,
                background: 'linear-gradient(90deg, #59d2ff 0%, #0be08b 55%, #ffe44d 100%)',
              }}
            />
          </div>
        </div>

        {/* Controls */}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-jump-charge-btn
            onPointerDown={(e) => {
              e.preventDefault();
              startCharge();
            }}
            onPointerUp={releaseCharge}
            onPointerLeave={releaseCharge}
            className="np-btn-arcade flex-1 cursor-pointer select-none rounded-2xl bg-[#ffe44d] px-6 py-3.5 text-center text-sm font-black text-[#05289c] touch-none sm:text-base"
            style={{
              ['--arcade-shadow' as string]: '#234bff',
              ['--arcade-glow' as string]: 'rgba(255,228,77,0.4)',
            }}
          >
            {isEn ? 'HOLD TO CHARGE · RELEASE TO JUMP' : '按住蓄力 · 松开起跳（支持空格键）'}
          </button>

          <button
            type="button"
            onClick={resetGame}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl border border-white/20 bg-white/8 px-4 py-3.5 text-xs font-extrabold text-white transition hover:border-[#0be08b] hover:text-[#0be08b]"
          >
            <RotateCcw className="h-4 w-4" />
            {isEn ? 'Reset' : '重开'}
          </button>
        </div>

        <p data-jump-status className="mt-4 flex items-center gap-2 text-xs font-bold text-[#a8f5d5] sm:text-sm">
          <Sparkles className="h-4 w-4 shrink-0 text-[#ffe44d]" />
          <span>{statusLine}</span>
        </p>
      </div>

      {/* Right Personal Best & Demo Leaderboard */}
      <aside className="flex flex-col justify-between rounded-[30px] border border-white/14 bg-gradient-to-b from-[#0e1b4d] to-[#081134] p-6 shadow-[0_24px_70px_rgba(3,9,32,0.55)]">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#0be08b]/40 bg-[#0be08b]/12 px-3 py-1 text-[11px] font-black text-[#a8f5d5]">
            <Trophy className="h-3.5 w-3.5" />
            {isEn ? 'LOCAL BEST & DEMO BOARD' : '本机纪录 · 示例榜'}
          </span>

          <div className="mt-5 rounded-2xl border border-[#ffe44d]/35 bg-[#071030]/90 p-5">
            <p className="text-xs font-bold text-blue-200/75">
              {isEn ? 'YOUR LOCAL HIGH SCORE' : '你的本机最高分'}
            </p>
            <strong className="np-latin mt-1 block text-5xl font-black text-[#ffe44d]">
              {best}
            </strong>
            <p className="mt-1 text-xs text-blue-200/70">
              {best > 0
                ? isEn
                  ? 'Saved automatically in this browser.'
                  : '已自动保存在当前浏览器本地。'
                : isEn
                ? 'Take your first leap to set a record!'
                : '跳出第一跃，立刻刷新你的纪录！'}
            </p>
          </div>

          <h4 className="mt-6 text-sm font-black tracking-wider text-blue-100">
            {isEn ? 'SAMPLE BENCHMARKS' : '示例挑战标杆'}
          </h4>
          <ol className="mt-3 space-y-2.5">
            {[
              { name: isEn ? 'SkyHopper A' : '示例玩家 A', pts: 180 },
              { name: isEn ? 'NeonBounce B' : '示例玩家 B', pts: 120 },
              { name: isEn ? 'CloudRider C' : '示例玩家 C', pts: 80 },
              { name: isEn ? 'MintJumper D' : '示例玩家 D', pts: 40 },
            ].map((row, idx) => (
              <li
                key={row.name}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                  best >= row.pts
                    ? 'border-[#0be08b]/45 bg-[#0be08b]/12 text-[#a8f5d5]'
                    : 'border-white/10 bg-white/[0.04] text-blue-100'
                }`}
              >
                <span>
                  #{idx + 1} · {row.name}
                </span>
                <b className="np-latin text-base font-black text-[#ffe44d]">{row.pts}</b>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
          <button
            type="button"
            onClick={copyChallenge}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-xs font-black text-white transition hover:border-[#ffe44d] hover:text-[#ffe44d]"
          >
            {copied ? <Check className="h-4 w-4 text-[#0be08b]" /> : <Copy className="h-4 w-4" />}
            {copied
              ? isEn
                ? 'Challenge Copied!'
                : '挑战战书已复制！'
              : isEn
              ? 'Copy Challenge Invite'
              : '复制成绩挑战好友'}
          </button>
          <p className="text-[11px] leading-relaxed text-blue-200/60">
            {isEn
              ? 'Local playable arcade mode · Sample benchmarks are offline placeholders only.'
              : '本地实时可玩街机模式 · 示例榜仅作趣味对照，不上传个人成绩。'}
          </p>
        </div>
      </aside>
    </div>
  );
}
