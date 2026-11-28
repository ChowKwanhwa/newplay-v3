import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCcw, Sparkles, Trophy, Undo2 } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { arcadeAudio } from '../../utils/arcadeAudio';
import { ActionButton } from '../ActionButton';

type Grid = number[][];
type Dir = 'up' | 'down' | 'left' | 'right';

const BEST_KEY = 'np_2048_best';

function emptyGrid(): Grid {
  return Array.from({ length: 4 }, () => [0, 0, 0, 0]);
}

function cloneGrid(g: Grid): Grid {
  return g.map((r) => [...r]);
}

function spawnTile(g: Grid): Grid {
  const next = cloneGrid(g);
  const empties: [number, number][] = [];
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      if (next[r][c] === 0) empties.push([r, c]);
    }
  }
  if (empties.length === 0) return next;
  const [rr, cc] = empties[Math.floor(Math.random() * empties.length)];
  next[rr][cc] = Math.random() < 0.88 ? 2 : 4;
  return next;
}

function initBoard(): Grid {
  return spawnTile(spawnTile(emptyGrid()));
}

function slideLine(line: number[]): { line: number[]; gained: number; maxMerged: number } {
  const filtered = line.filter((v) => v !== 0);
  const res: number[] = [];
  let gained = 0;
  let maxMerged = 0;
  let i = 0;
  while (i < filtered.length) {
    if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
      const merged = filtered[i] * 2;
      res.push(merged);
      gained += merged;
      maxMerged = Math.max(maxMerged, merged);
      i += 2;
    } else {
      res.push(filtered[i]);
      i += 1;
    }
  }
  while (res.length < 4) res.push(0);
  return { line: res, gained, maxMerged };
}

function moveGrid(grid: Grid, dir: Dir): { next: Grid; moved: boolean; gained: number; maxMerged: number } {
  const next = emptyGrid();
  let gained = 0;
  let maxMerged = 0;

  for (let i = 0; i < 4; i += 1) {
    let raw: number[] = [];
    if (dir === 'left') raw = [grid[i][0], grid[i][1], grid[i][2], grid[i][3]];
    if (dir === 'right') raw = [grid[i][3], grid[i][2], grid[i][1], grid[i][0]];
    if (dir === 'up') raw = [grid[0][i], grid[1][i], grid[2][i], grid[3][i]];
    if (dir === 'down') raw = [grid[3][i], grid[2][i], grid[1][i], grid[0][i]];

    const { line, gained: g, maxMerged: mm } = slideLine(raw);
    gained += g;
    maxMerged = Math.max(maxMerged, mm);

    for (let j = 0; j < 4; j += 1) {
      if (dir === 'left') next[i][j] = line[j];
      if (dir === 'right') next[i][3 - j] = line[j];
      if (dir === 'up') next[j][i] = line[j];
      if (dir === 'down') next[3 - j][i] = line[j];
    }
  }

  let moved = false;
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      if (next[r][c] !== grid[r][c]) moved = true;
    }
  }
  return { next, moved, gained, maxMerged };
}

function hasMovesAvailable(g: Grid): boolean {
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      if (g[r][c] === 0) return true;
      if (r < 3 && g[r][c] === g[r + 1][c]) return true;
      if (c < 3 && g[r][c] === g[r][c + 1]) return true;
    }
  }
  return false;
}

const TILE_STYLES: Record<number, string> = {
  0: 'bg-[#081235]/80 border-white/8 text-transparent',
  2: 'bg-gradient-to-br from-[#dcecff] to-[#a9d5ff] border-[#7cc0ff] text-[#071845] shadow-[0_6px_18px_rgba(124,192,255,0.28)]',
  4: 'bg-gradient-to-br from-[#a8f5d5] to-[#54eab0] border-[#0be08b] text-[#052445] shadow-[0_6px_20px_rgba(11,224,139,0.32)]',
  8: 'bg-gradient-to-br from-[#59d2ff] to-[#2388ff] border-[#8ce2ff] text-white shadow-[0_8px_22px_rgba(35,136,255,0.4)]',
  16: 'bg-gradient-to-br from-[#375bff] to-[#1e37d6] border-[#7fa2ff] text-white shadow-[0_8px_24px_rgba(35,75,255,0.5)]',
  32: 'bg-gradient-to-br from-[#8b5cf6] to-[#6236e0] border-[#c4b5fd] text-white shadow-[0_8px_26px_rgba(139,92,246,0.5)]',
  64: 'bg-gradient-to-br from-[#ec4899] to-[#be185d] border-[#f9a8d4] text-white shadow-[0_8px_28px_rgba(236,72,153,0.55)]',
  128: 'bg-gradient-to-br from-[#ff9f43] to-[#ff6b2b] border-[#ffd494] text-white shadow-[0_8px_30px_rgba(255,159,67,0.55)]',
  256: 'bg-gradient-to-br from-[#ffe44d] to-[#f5b700] border-[#fff5a8] text-[#0b1335] shadow-[0_10px_32px_rgba(255,228,77,0.6)]',
  512: 'bg-gradient-to-br from-[#0be08b] via-[#3cf2b2] to-[#ffe44d] border-white text-[#061335] shadow-[0_10px_36px_rgba(11,224,139,0.65)]',
  1024: 'bg-gradient-to-br from-[#ff5ea8] via-[#a855f7] to-[#38bdf8] border-white text-white shadow-[0_12px_40px_rgba(168,85,247,0.7)]',
  2048: 'bg-gradient-to-br from-[#fff5a8] via-[#ffe44d] to-[#ff9f43] border-white text-[#051030] shadow-[0_0_45px_rgba(255,228,77,0.9)]',
};

export function Plai2048Game() {
  const { isEn } = useLanguage();
  const [grid, setGrid] = useState<Grid>(() => initBoard());
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number>(() => {
    try {
      return Number(window.localStorage.getItem(BEST_KEY) || '0');
    } catch {
      return 0;
    }
  });
  const [history, setHistory] = useState<{ grid: Grid; score: number }[]>([]);
  const [over, setOver] = useState(false);
  const [won2048, setWon2048] = useState(false);
  const [coachLine, setCoachLine] = useState('');
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const performMove = useCallback(
    (dir: Dir) => {
      if (over) return;
      const { next, moved, gained, maxMerged } = moveGrid(grid, dir);
      if (!moved) return;

      setHistory((prev) => [...prev.slice(-9), { grid: cloneGrid(grid), score }]);
      const spawned = spawnTile(next);
      const nextScore = score + gained;
      setGrid(spawned);
      setScore(nextScore);

      if (maxMerged > 0) {
        arcadeAudio.playMerge(maxMerged);
      } else {
        arcadeAudio.playClick();
      }

      if (nextScore > best) {
        setBest(nextScore);
        try {
          window.localStorage.setItem(BEST_KEY, String(nextScore));
        } catch {
          // ignore
        }
      }

      if (maxMerged >= 2048 && !won2048) {
        setWon2048(true);
        arcadeAudio.playWin();
        setCoachLine(
          isEn
            ? 'LEGENDARY 2048 UNLOCKED!! Keep sliding for infinity!'
            : '神级 2048 达成！！你可以继续向 4096 冲刺！'
        );
      } else if (maxMerged >= 128) {
        setCoachLine(
          isEn
            ? `Boom! Blazing ${maxMerged} crystal forged — keep your biggest cube anchored in a corner!`
            : `漂亮！合出高能 ${maxMerged} 晶格，记得把最大方块稳在角落哦！`
        );
      } else if (gained >= 16) {
        setCoachLine(
          isEn
            ? `Nice combo! +${gained} points — silky flow!`
            : `丝滑连合 +${gained} 分，节奏越来越顺手啦！`
        );
      }

      if (!hasMovesAvailable(spawned)) {
        setOver(true);
        arcadeAudio.playFail();
        setCoachLine(
          isEn
            ? 'Board locked! Tap Undo to rescue the last move or start a fresh run.'
            : '棋盘满啦！可以点「撤销上一步」救场，或者开新局再战！'
        );
      }
    },
    [grid, score, best, over, won2048, isEn]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        performMove('up');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        performMove('down');
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        performMove('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        performMove('right');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [performMove]);

  function handleUndo() {
    if (history.length === 0) return;
    arcadeAudio.playClick();
    const prev = history[history.length - 1];
    setGrid(prev.grid);
    setScore(prev.score);
    setHistory((h) => h.slice(0, -1));
    setOver(false);
  }

  function handleReset() {
    arcadeAudio.playClick();
    setGrid(initBoard());
    setScore(0);
    setHistory([]);
    setOver(false);
    setWon2048(false);
    setCoachLine(
      isEn
        ? 'Fresh crystal grid ready! Use Arrow keys, WASD, or swipe.'
        : '全新晶格棋盘已就绪！方向键、WASD 或手指滑动即可合并。'
    );
  }

  const maxTile = Math.max(...grid.flat());

  return (
    <div className="grid items-start gap-7 lg:grid-cols-[1.15fr_0.85fr]">
      {/* Left Neon 4x4 Board */}
      <div className="relative rounded-[30px] border-2 border-[#0be08b]/40 bg-gradient-to-b from-[#0d1a4c] to-[#081134] p-5 shadow-[0_28px_85px_rgba(3,9,32,0.7)] sm:p-7">
        {/* Top Scores & Buttons */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="rounded-2xl border border-white/14 bg-[#060e2a] px-4 py-2">
              <span className="block text-[10px] font-extrabold text-blue-200/70">
                {isEn ? 'SCORE' : '当前分'}
              </span>
              <strong data-2048-score className="np-latin text-2xl font-black text-[#ffe44d]">
                {score}
              </strong>
            </div>
            <div className="rounded-2xl border border-[#0be08b]/30 bg-[#060e2a] px-4 py-2">
              <span className="flex items-center gap-1 text-[10px] font-extrabold text-[#a8f5d5]">
                <Trophy className="h-3 w-3" />
                {isEn ? 'BEST' : '最高分'}
              </span>
              <strong className="np-latin text-2xl font-black text-[#0be08b]">{best}</strong>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-2048-undo
              disabled={history.length === 0}
              onClick={handleUndo}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/20 bg-white/8 px-3.5 py-2.5 text-xs font-black text-white transition hover:border-[#ffe44d] hover:text-[#ffe44d] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Undo2 className="h-4 w-4" />
              {isEn ? 'Undo' : '撤销'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#ffe44d] px-3.5 py-2.5 text-xs font-black text-[#051030] transition hover:bg-[#ffef82]"
            >
              <RotateCcw className="h-4 w-4" />
              {isEn ? 'New' : '新开局'}
            </button>
          </div>
        </div>

        {/* 4x4 Interactive Grid with Touch Swipe */}
        <div
          data-2048-board
          onTouchStart={(e) => {
            const t = e.touches[0];
            touchStartRef.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={(e) => {
            if (!touchStartRef.current) return;
            const t = e.changedTouches[0];
            const dx = t.clientX - touchStartRef.current.x;
            const dy = t.clientY - touchStartRef.current.y;
            touchStartRef.current = null;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
            if (Math.abs(dx) > Math.abs(dy)) {
              performMove(dx > 0 ? 'right' : 'left');
            } else {
              performMove(dy > 0 ? 'down' : 'up');
            }
          }}
          className="relative grid grid-cols-4 gap-2.5 rounded-2xl border border-white/12 bg-[#050c24] p-3 touch-none sm:gap-3 sm:p-4"
        >
          {grid.flat().map((val, idx) => (
            <motion.div
              key={`${idx}-${val}`}
              initial={val > 0 ? { scale: 0.82 } : false}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 460, damping: 24 }}
              className={`np-latin flex aspect-square items-center justify-center rounded-2xl border-2 font-black select-none ${
                val >= 1024
                  ? 'text-xl sm:text-3xl'
                  : val >= 128
                  ? 'text-2xl sm:text-4xl'
                  : 'text-3xl sm:text-5xl'
              } ${TILE_STYLES[val] ?? TILE_STYLES[2048]}`}
            >
              {val > 0 ? val : ''}
            </motion.div>
          ))}

          {over && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-2xl bg-[#050c24]/88 p-6 text-center backdrop-blur-md">
              <span className="np-latin rounded-full bg-[#ff7aa8]/20 px-3 py-1 text-xs font-black text-[#ff7aa8]">
                {isEn ? 'NO MOVES LEFT' : '棋盘已满'}
              </span>
              <h4 className="mt-2 text-3xl font-black text-white">
                {isEn ? `Final Score: ${score}` : `本局得分：${score}`}
              </h4>
              <div className="mt-4 flex gap-3">
                <ActionButton variant="arcade" tone="mint" size="sm" showArrow={false} onClick={handleUndo}>
                  {isEn ? 'Undo Move' : '撤销救场'}
                </ActionButton>
                <ActionButton variant="arcade" tone="yellow" size="sm" showArrow={false} onClick={handleReset}>
                  {isEn ? 'Play Again' : '再来一局'}
                </ActionButton>
              </div>
            </div>
          )}
        </div>

        {/* Mobile / Click D-Pad Helper */}
        <div className="mt-5 flex items-center justify-between gap-4">
          <p className="text-xs text-blue-200/75">
            {isEn
              ? 'Arrows / WASD / Swipe anywhere on the board'
              : '键盘方向键 / WASD / 手机滑动棋盘均可操作'}
          </p>
          <div className="flex items-center gap-1.5">
            {(
              [
                ['left', ArrowLeft],
                ['up', ArrowUp],
                ['down', ArrowDown],
                ['right', ArrowRight],
              ] as const
            ).map(([dir, Icon]) => (
              <button
                key={dir}
                type="button"
                data-2048-dir={dir}
                onClick={() => performMove(dir)}
                aria-label={`Move ${dir}`}
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-white/18 bg-white/8 text-blue-100 transition hover:border-[#0be08b] hover:bg-[#0be08b] hover:text-[#051030]"
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Reactive Plai Coach Card */}
      <aside className="flex flex-col gap-5 rounded-[30px] border border-white/14 bg-gradient-to-b from-[#101e56] to-[#081236] p-6 shadow-[0_24px_70px_rgba(3,9,32,0.55)]">
        <div className="flex items-center gap-4">
          <motion.img
            animate={{ y: [0, -6, 0] }}
            transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}
            src="/assets/brand/plai-agent-transparent.png"
            alt="Plai Coach"
            className="h-24 w-24 shrink-0 object-contain drop-shadow-[0_12px_28px_rgba(11,224,139,0.4)]"
          />
          <div>
            <span className="np-latin inline-flex items-center gap-1 rounded-full bg-[#0be08b]/18 px-2.5 py-0.5 text-[10px] font-black text-[#a8f5d5]">
              <Sparkles className="h-3 w-3" />
              {isEn ? 'PLAI LIVE COACH' : '普莱实时陪玩搭子'}
            </span>
            <p className="mt-2 text-sm font-bold leading-relaxed text-white">
              {coachLine ||
                (isEn
                  ? 'Slide matching neon cubes together! Anchor your highest cube in a corner for effortless combos.'
                  : '把相同霓虹数字块滑到一起合并！小技巧：把最大数字稳在角落，连击更丝滑哦！')}
            </p>
          </div>
        </div>

        {/* Milestone Progress */}
        <div className="rounded-2xl border border-white/12 bg-[#071030]/85 p-5">
          <div className="flex items-center justify-between text-xs font-black text-blue-100">
            <span>{isEn ? 'HIGHEST CUBE THIS RUN' : '本局最高晶格'}</span>
            <span className="np-latin text-base text-[#ffe44d]">{maxTile}</span>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {[64, 256, 512, 2048].map((m) => {
              const unlocked = maxTile >= m;
              return (
                <div
                  key={m}
                  className={`np-latin rounded-xl border py-2 text-center text-xs font-black transition ${
                    unlocked
                      ? 'border-[#ffe44d] bg-[#ffe44d]/20 text-[#ffe44d]'
                      : 'border-white/10 bg-white/5 text-blue-200/45'
                  }`}
                >
                  {m}
                </div>
              );
            })}
          </div>
        </div>

        {/* Color Ramp Showcase */}
        <div className="rounded-2xl border border-white/12 bg-[#071030]/75 p-5">
          <h4 className="text-xs font-black tracking-wider text-[#a8f5d5]">
            {isEn ? 'NEON CRYSTAL SPECTRUM' : '霓虹晶格进化阶梯'}
          </h4>
          <div className="mt-3 flex flex-wrap gap-2">
            {[2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048].map((n) => (
              <span
                key={n}
                className={`np-latin rounded-lg border px-2.5 py-1 text-xs font-black ${TILE_STYLES[n]}`}
              >
                {n}
              </span>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
