import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Flame, RotateCcw, Sparkles, Timer, Trophy } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { arcadeAudio } from '../../utils/arcadeAudio';
import { ActionButton } from '../ActionButton';

interface MatchTile {
  uid: number;
  symbol: string;
  color: string;
  bg: string;
  flipped: boolean;
  matched: boolean;
}

const SYMBOL_SPECS = [
  { symbol: '✦', color: '#ffe44d', bg: 'from-[#2a235e] to-[#1a1540]' },
  { symbol: '⚡', color: '#0be08b', bg: 'from-[#0d3b3e] to-[#0a2335]' },
  { symbol: '◆', color: '#59d2ff', bg: 'from-[#0f2f63] to-[#0a1d44]' },
  { symbol: '▲', color: '#ff7aa8', bg: 'from-[#4a1842] to-[#260f30]' },
  { symbol: '★', color: '#ffbe44', bg: 'from-[#422a12] to-[#24160c]' },
  { symbol: '♠', color: '#c6b8ff', bg: 'from-[#281f5c] to-[#141038]' },
  { symbol: '●', color: '#45f5c6', bg: 'from-[#0c3f36] to-[#08222a]' },
  { symbol: '♥', color: '#ff5e8c', bg: 'from-[#4d142c] to-[#280c1c]' },
];

const TOTAL_TIME = 30;
const BEST_KEY = 'np_match30_best_time';

function createShuffledDeck(): MatchTile[] {
  const doubled = [...SYMBOL_SPECS, ...SYMBOL_SPECS];
  for (let i = doubled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled.map((item, idx) => ({
    uid: idx,
    symbol: item.symbol,
    color: item.color,
    bg: item.bg,
    flipped: false,
    matched: false,
  }));
}

export function MemoryMatchGame() {
  const { isEn } = useLanguage();
  const [tiles, setTiles] = useState<MatchTile[]>(() => createShuffledDeck());
  const [status, setStatus] = useState<'idle' | 'playing' | 'won' | 'lost'>('idle');
  const [timeLeft, setTimeLeft] = useState<number>(TOTAL_TIME);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [moves, setMoves] = useState(0);
  const [bestTime, setBestTime] = useState<number | null>(() => {
    try {
      const raw = window.localStorage.getItem(BEST_KEY);
      return raw ? Number(raw) : null;
    } catch {
      return null;
    }
  });

  const selectedRef = useRef<number[]>([]);
  const lockRef = useRef(false);

  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = Math.max(0, +(prev - 0.1).toFixed(1));
        if (next <= 0) {
          setStatus('lost');
          arcadeAudio.playFail();
        }
        return next;
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [status]);

  function startNewGame() {
    arcadeAudio.playClick();
    selectedRef.current = [];
    lockRef.current = false;
    setTiles(createShuffledDeck());
    setTimeLeft(TOTAL_TIME);
    setScore(0);
    setCombo(0);
    setMoves(0);
    setStatus('playing');
  }

  function handleTileClick(uid: number) {
    if (lockRef.current) return;
    if (status === 'won' || status === 'lost') return;

    // Auto-start on first tile tap
    if (status === 'idle') {
      setStatus('playing');
    }

    const clicked = tiles.find((t) => t.uid === uid);
    if (!clicked || clicked.flipped || clicked.matched) return;

    arcadeAudio.playCardFlip();
    const updated = tiles.map((t) => (t.uid === uid ? { ...t, flipped: true } : t));
    setTiles(updated);

    const nextSelected = [...selectedRef.current, uid];
    selectedRef.current = nextSelected;

    if (nextSelected.length === 2) {
      setMoves((m) => m + 1);
      lockRef.current = true;
      const [firstId, secondId] = nextSelected;
      const a = updated.find((t) => t.uid === firstId);
      const b = updated.find((t) => t.uid === secondId);

      if (a && b && a.symbol === b.symbol) {
        const nextCombo = combo + 1;
        setCombo(nextCombo);
        setScore((s) => s + 100 * nextCombo);
        arcadeAudio.playMatch(nextCombo);

        window.setTimeout(() => {
          setTiles((curr) => {
            const after = curr.map((t) =>
              t.uid === firstId || t.uid === secondId ? { ...t, matched: true } : t
            );
            const allMatched = after.every((t) => t.matched);
            if (allMatched) {
              setStatus('won');
              arcadeAudio.playWin();
              const elapsed = +(TOTAL_TIME - timeLeft).toFixed(1);
              setBestTime((prevBest) => {
                const better = prevBest === null || elapsed < prevBest ? elapsed : prevBest;
                try {
                  window.localStorage.setItem(BEST_KEY, String(better));
                } catch {
                  // ignore
                }
                return better;
              });
            }
            return after;
          });
          selectedRef.current = [];
          lockRef.current = false;
        }, 260);
      } else {
        setCombo(0);
        window.setTimeout(() => {
          setTiles((curr) =>
            curr.map((t) =>
              t.uid === firstId || t.uid === secondId ? { ...t, flipped: false } : t
            )
          );
          selectedRef.current = [];
          lockRef.current = false;
        }, 620);
      }
    }
  }

  const matchedPairs = tiles.filter((t) => t.matched).length / 2;
  const pct = (timeLeft / TOTAL_TIME) * 100;

  return (
    <div className="relative overflow-hidden rounded-[28px] border-2 border-[#ffe44d]/40 bg-gradient-to-br from-[#0e1a48] via-[#131d52] to-[#0b1334] p-5 shadow-[0_26px_80px_rgba(3,8,28,0.65)] sm:p-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#ffe44d]/15 blur-[80px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-[#0be08b]/15 blur-[80px]"
      />

      <div className="relative z-10 grid items-center gap-8 lg:grid-cols-[0.95fr_1.05fr]">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ffe44d]/45 bg-[#ffe44d]/14 px-3 py-1 text-[11px] font-black tracking-wider text-[#ffe44d]">
            <Sparkles className="h-3.5 w-3.5" />
            {isEn ? '30-SECOND FLASH MATCH' : '30 秒闪电配对挑战'}
          </span>
          <h3 className="mt-4 text-3xl font-black leading-[1.1] tracking-tight text-white sm:text-5xl">
            {isEn ? (
              <>
                Flip Fast.
                <br />
                <span className="text-[#ffe44d]">Chain the Combos.</span>
              </>
            ) : (
              <>
                给好奇心，
                <br />
                <span className="text-[#ffe44d]">30 秒极速开翻。</span>
              </>
            )}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-blue-100/80 sm:text-base">
            {isEn
              ? 'Tap any two tiles to start the clock immediately. Consecutive matches ignite streak multipliers!'
              : '点击任意牌面即刻开局！连续翻出相同霓虹符号，触发连击倍率与爆裂星光。'}
          </p>

          {/* HUD Stats */}
          <div className="mt-6 grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-white/12 bg-[#081132]/85 p-3">
              <div className="flex items-center gap-1 text-[11px] font-bold text-blue-200/70">
                <Timer className="h-3.5 w-3.5 text-[#59d2ff]" />
                <span>{isEn ? 'TIME' : '倒计时'}</span>
              </div>
              <p
                data-match-timer
                className={`np-latin mt-1 text-2xl font-black ${
                  timeLeft <= 8 && status === 'playing' ? 'text-[#ff6a95]' : 'text-white'
                }`}
              >
                {timeLeft.toFixed(1)}s
              </p>
            </div>
            <div className="rounded-2xl border border-white/12 bg-[#081132]/85 p-3">
              <div className="flex items-center gap-1 text-[11px] font-bold text-blue-200/70">
                <Flame className="h-3.5 w-3.5 text-[#ffe44d]" />
                <span>{isEn ? 'SCORE' : '得分'}</span>
              </div>
              <p data-match-score className="np-latin mt-1 text-2xl font-black text-[#ffe44d]">
                {score}
              </p>
            </div>
            <div className="rounded-2xl border border-white/12 bg-[#081132]/85 p-3">
              <div className="flex items-center gap-1 text-[11px] font-bold text-blue-200/70">
                <Trophy className="h-3.5 w-3.5 text-[#0be08b]" />
                <span>{isEn ? 'BEST' : '最快通关'}</span>
              </div>
              <p className="np-latin mt-1 text-2xl font-black text-[#0be08b]">
                {bestTime !== null ? `${bestTime.toFixed(1)}s` : '--'}
              </p>
            </div>
          </div>

          {/* Neon Progress Bar */}
          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full border border-white/12 bg-[#070e29]">
            <div
              className="h-full rounded-full transition-all duration-100"
              style={{
                width: `${pct}%`,
                background:
                  pct > 30
                    ? 'linear-gradient(90deg, #0be08b, #59d2ff, #ffe44d)'
                    : 'linear-gradient(90deg, #ff4d7d, #ff964f)',
              }}
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <ActionButton
              variant="arcade"
              tone="yellow"
              size="md"
              showArrow={false}
              onClick={startNewGame}
            >
              <span className="inline-flex items-center gap-1.5">
                <RotateCcw className="h-4 w-4" />
                {status === 'idle'
                  ? isEn
                    ? 'Start 30s Challenge'
                    : '开始 30 秒挑战'
                  : isEn
                  ? 'Restart Round'
                  : '重新洗牌开局'}
              </span>
            </ActionButton>
            {combo >= 2 && status === 'playing' && (
              <motion.span
                key={combo}
                initial={{ scale: 0.6, rotate: -8 }}
                animate={{ scale: 1, rotate: 0 }}
                className="np-latin rounded-xl border border-[#ffe44d]/50 bg-[#ffe44d]/20 px-3 py-1.5 text-xs font-black text-[#ffe44d]"
              >
                {combo}x COMBO!
              </motion.span>
            )}
          </div>
        </div>

        {/* 4x4 Interactive Card Grid */}
        <div className="relative">
          <div
            data-match-grid
            className="grid grid-cols-4 gap-2.5 sm:gap-3"
          >
            {tiles.map((tile) => {
              const revealed = tile.flipped || tile.matched;
              return (
                <motion.button
                  key={tile.uid}
                  type="button"
                  data-match-tile={tile.uid}
                  data-plai-hint={isEn ? 'Flip!' : '翻开!'}
                  onClick={() => handleTileClick(tile.uid)}
                  whileHover={!revealed ? { y: -3, scale: 1.03 } : undefined}
                  whileTap={!revealed ? { scale: 0.94 } : undefined}
                  animate={{
                    rotateY: revealed ? 180 : 0,
                    scale: tile.matched ? [1, 1.09, 1] : 1,
                  }}
                  transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                  style={{ transformStyle: 'preserve-3d' }}
                  aria-label={
                    revealed
                      ? `${tile.symbol}`
                      : isEn
                      ? `Hidden tile ${tile.uid + 1}`
                      : `未翻开卡牌 ${tile.uid + 1}`
                  }
                  className={`relative aspect-square cursor-pointer rounded-2xl border-2 transition-shadow ${
                    tile.matched
                      ? 'border-[#0be08b] shadow-[0_0_24px_rgba(11,224,139,0.45)]'
                      : revealed
                      ? 'border-[#ffe44d]'
                      : 'border-white/18 hover:border-[#59d2ff]/70'
                  }`}
                >
                  {/* Card Back */}
                  <span
                    style={{ backfaceVisibility: 'hidden' }}
                    className="absolute inset-0 flex flex-col items-center justify-center rounded-[14px] bg-gradient-to-br from-[#1b2e74] via-[#132258] to-[#0b153c]"
                  >
                    <span className="np-latin text-lg font-black text-[#59d2ff]/75 sm:text-xl">
                      NP
                    </span>
                    <span className="mt-0.5 h-1 w-6 rounded-full bg-[#0be08b]/50" />
                  </span>

                  {/* Card Front */}
                  <span
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                      color: tile.color,
                    }}
                    className={`absolute inset-0 flex items-center justify-center rounded-[14px] bg-gradient-to-br text-3xl font-black sm:text-4xl ${tile.bg}`}
                  >
                    {tile.symbol}
                  </span>
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence>
            {(status === 'won' || status === 'lost') && (
              <motion.div
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-2xl border-2 border-[#ffe44d]/50 bg-[#071030]/92 p-6 text-center backdrop-blur-md"
              >
                <span className="np-latin rounded-full bg-[#ffe44d]/18 px-3 py-1 text-xs font-black text-[#ffe44d]">
                  {status === 'won'
                    ? isEn
                      ? 'ALL PAIRS CLEARED!'
                      : '全部配对成功！'
                    : isEn
                    ? 'TIME UP!'
                    : '时间到！'}
                </span>
                <h4 className="mt-3 text-3xl font-black text-white">
                  {status === 'won'
                    ? isEn
                      ? `Cleared in ${(TOTAL_TIME - timeLeft).toFixed(1)}s`
                      : `仅用 ${(TOTAL_TIME - timeLeft).toFixed(1)} 秒通关`
                    : isEn
                    ? `${matchedPairs} / 8 Pairs Matched`
                    : `已完成 ${matchedPairs} / 8 组`}
                </h4>
                <p className="mt-1.5 text-sm font-semibold text-blue-200">
                  {isEn
                    ? `Final Score: ${score} · Moves: ${moves}`
                    : `本局得分：${score} · 翻牌次数：${moves}`}
                </p>
                <div className="mt-5">
                  <ActionButton variant="arcade" tone="mint" size="md" showArrow={false} onClick={startNewGame}>
                    {isEn ? 'Play Again' : '再来一局'}
                  </ActionButton>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
