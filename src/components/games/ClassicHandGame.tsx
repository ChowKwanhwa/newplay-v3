import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Bot, CheckCircle2, Flame, Hand, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { arcadeAudio } from '../../utils/arcadeAudio';
import { ActionButton } from '../ActionButton';

interface PlayingCard {
  rank: number; // 2..14
  label: string;
  suit: '♠' | '♥' | '♣' | '♦';
  red: boolean;
}

type Mission = 'pair' | 'straight' | 'flush';

function rankLabel(r: number): string {
  if (r === 11) return 'J';
  if (r === 12) return 'Q';
  if (r === 13) return 'K';
  if (r === 14) return 'A';
  return String(r);
}

function dealHandForMission(mission: Mission): PlayingCard[] {
  const suits: ('♠' | '♥' | '♣' | '♦')[] = ['♠', '♥', '♣', '♦'];
  const cards: PlayingCard[] = [];

  if (mission === 'pair') {
    const pairRank = 3 + Math.floor(Math.random() * 10);
    cards.push({ rank: pairRank, label: rankLabel(pairRank), suit: '♠', red: false });
    cards.push({ rank: pairRank, label: rankLabel(pairRank), suit: '♥', red: true });
    const used = new Set([pairRank]);
    while (cards.length < 6) {
      const r = 2 + Math.floor(Math.random() * 12);
      if (used.has(r)) continue;
      used.add(r);
      const s = suits[cards.length % 4];
      cards.push({ rank: r, label: rankLabel(r), suit: s, red: s === '♥' || s === '♦' });
    }
  } else if (mission === 'straight') {
    const start = 3 + Math.floor(Math.random() * 7);
    for (let i = 0; i < 4; i += 1) {
      const s = suits[(i + 1) % 4];
      cards.push({ rank: start + i, label: rankLabel(start + i), suit: s, red: s === '♥' || s === '♦' });
    }
    const extra1 = start > 3 ? 2 : 14;
    const extra2 = start + 5 <= 14 ? start + 5 : 2;
    cards.push({ rank: extra1, label: rankLabel(extra1), suit: '♣', red: false });
    cards.push({ rank: extra2, label: rankLabel(extra2), suit: '♦', red: true });
  } else {
    const targetSuit = suits[Math.floor(Math.random() * 4)];
    const otherSuit = suits[(suits.indexOf(targetSuit) + 1) % 4];
    const used = new Set<number>();
    while (cards.length < 4) {
      const r = 2 + Math.floor(Math.random() * 13);
      if (used.has(r)) continue;
      used.add(r);
      cards.push({
        rank: r,
        label: rankLabel(r),
        suit: targetSuit,
        red: targetSuit === '♥' || targetSuit === '♦',
      });
    }
    while (cards.length < 6) {
      const r = 2 + Math.floor(Math.random() * 13);
      cards.push({
        rank: r,
        label: rankLabel(r),
        suit: otherSuit,
        red: otherSuit === '♥' || otherSuit === '♦',
      });
    }
  }

  return cards.sort((a, b) => a.rank - b.rank);
}

function findOptimalIndices(hand: PlayingCard[], mission: Mission): number[] {
  if (mission === 'pair') {
    for (let i = 0; i < hand.length; i += 1) {
      for (let j = i + 1; j < hand.length; j += 1) {
        if (hand[i].rank === hand[j].rank) return [i, j];
      }
    }
  } else if (mission === 'straight') {
    for (let i = 0; i < hand.length; i += 1) {
      const seq = [i];
      let prevRank = hand[i].rank;
      for (let j = i + 1; j < hand.length; j += 1) {
        if (hand[j].rank === prevRank + 1) {
          seq.push(j);
          prevRank = hand[j].rank;
        }
      }
      if (seq.length >= 3) return seq.slice(0, 3);
    }
  } else {
    const bySuit: Record<string, number[]> = {};
    hand.forEach((c, idx) => {
      bySuit[c.suit] = [...(bySuit[c.suit] ?? []), idx];
    });
    const best = Object.values(bySuit).find((arr) => arr.length >= 3);
    if (best) return best.slice(0, 3);
  }
  return [0, 1];
}

export function ClassicHandGame() {
  const { isEn } = useLanguage();
  const [mission, setMission] = useState<Mission>('pair');
  const [hand, setHand] = useState<PlayingCard[]>(() => dealHandForMission('pair'));
  const [selected, setSelected] = useState<number[]>([]);
  const [round, setRound] = useState(1);
  const [streak, setStreak] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [feedbackTone, setFeedbackTone] = useState<'neutral' | 'ok' | 'err'>('neutral');

  // PLAI AI Agent Co-Pilot state
  const [agentActive, setAgentActive] = useState(false);
  const [agentLog, setAgentLog] = useState<string>('');
  const agentTimersRef = useRef<number[]>([]);

  const clearAgentTimers = useCallback(() => {
    agentTimersRef.current.forEach((id) => window.clearTimeout(id));
    agentTimersRef.current = [];
  }, []);

  const stopAgent = useCallback(
    (reason: string) => {
      clearAgentTimers();
      setAgentActive(false);
      setAgentLog(reason);
    },
    [clearAgentTimers]
  );

  // Auto-pause Agent on tab hide / window blur (matches NewPlay ethical AI contract)
  useEffect(() => {
    const onBlur = () => {
      if (agentActive) {
        stopAgent(
          isEn
            ? 'Paused automatically on window blur. Re-authorize to resume.'
            : '窗口切后台/失焦已自动暂停托管，回来后不会自动继续。'
        );
      }
    };
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('blur', onBlur);
      clearAgentTimers();
    };
  }, [agentActive, stopAgent, clearAgentTimers, isEn]);

  const dealNewRound = useCallback(
    (nextMission: Mission = mission) => {
      clearAgentTimers();
      setAgentActive(false);
      arcadeAudio.playCardFlip();
      setMission(nextMission);
      setHand(dealHandForMission(nextMission));
      setSelected([]);
      setRound((r) => r + 1);
      setFeedbackTone('neutral');
      setFeedback(
        nextMission === 'pair'
          ? isEn
            ? 'Find and select 2 cards with the exact same rank.'
            : '找出两张点数相同的牌组成对子。'
          : nextMission === 'straight'
          ? isEn
            ? 'Select 3+ cards with consecutive ranks (e.g. 4-5-6).'
            : '选出至少 3 张连续、不重复点数的牌组成顺子。'
          : isEn
          ? 'Select 3+ cards sharing the exact same suit.'
          : '选出至少 3 张相同花色的牌组成同花。'
      );
    },
    [mission, clearAgentTimers, isEn]
  );

  const toggleCard = useCallback((idx: number) => {
    arcadeAudio.playCardFlip();
    setSelected((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  }, []);

  // Keyboard 1-6 selection
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key >= '1' && e.key <= '6') {
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        toggleCard(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleCard]);

  const evaluateCombo = useCallback(
    (indices: number[]) => {
      const picked = indices.map((i) => hand[i]).filter(Boolean);
      let ok = false;

      if (mission === 'pair') {
        ok = picked.length === 2 && picked[0].rank === picked[1].rank;
      } else if (mission === 'straight') {
        if (picked.length >= 3) {
          const sorted = [...picked].sort((a, b) => a.rank - b.rank);
          ok = sorted.every((c, idx) => idx === 0 || c.rank === sorted[idx - 1].rank + 1);
        }
      } else {
        ok = picked.length >= 3 && picked.every((c) => c.suit === picked[0].suit);
      }

      if (ok) {
        const nextStreak = streak + 1;
        setStreak(nextStreak);
        setFeedbackTone('ok');
        arcadeAudio.playMatch(nextStreak);
        setFeedback(
          isEn
            ? `CLEAN PLAY! Combo valid · Streak x${nextStreak}! Ready for the next hand.`
            : `漂亮出牌！牌型验证通过 · 已连胜 ${nextStreak} 局！`
        );
      } else {
        setStreak(0);
        setFeedbackTone('err');
        arcadeAudio.playFail();
        setFeedback(
          isEn
            ? 'Not quite a valid combo for this mission—adjust your cards or let PLAI demonstrate.'
            : '当前组合不符合本局目标，调整一下手牌或授权 PLAI 示范一招！'
        );
      }
      return ok;
    },
    [hand, mission, streak, isEn]
  );

  function authorizeAgent() {
    if (agentActive) return;
    arcadeAudio.playClick();
    setAgentActive(true);
    setSelected([]);
    setAgentLog(
      isEn
        ? 'Authorized for Round #' + round + ' · Scanning 6 visible cards...'
        : `已授权第 ${round} 演示局 · 正在扫描 6 张公开手牌...`
    );

    const optimal = findOptimalIndices(hand, mission);
    optimal.forEach((cardIdx, step) => {
      const tid = window.setTimeout(() => {
        arcadeAudio.playCardFlip();
        setSelected((prev) => (prev.includes(cardIdx) ? prev : [...prev, cardIdx]));
        const card = hand[cardIdx];
        setAgentLog(
          isEn
            ? `PLAI selected ${card.suit}${card.label} (${step + 1}/${optimal.length})...`
            : `PLAI 选中了 ${card.suit}${card.label}（${step + 1}/${optimal.length}）...`
        );
      }, 450 * (step + 1));
      agentTimersRef.current.push(tid);
    });

    const finalTid = window.setTimeout(() => {
      evaluateCombo(optimal);
      setAgentActive(false);
      setAgentLog(
        isEn
          ? 'Combo verified & completed! Agent automatically stood down—next round requires fresh authorization.'
          : '本局托管已完成并自动退出！下一局如需陪练请重新授权。'
      );
    }, 450 * (optimal.length + 1) + 250);
    agentTimersRef.current.push(finalTid);
  }

  const missionTabs: { key: Mission; label: string }[] = isEn
    ? [
        { key: 'pair', label: 'Pair' },
        { key: 'straight', label: 'Straight' },
        { key: 'flush', label: 'Flush' },
      ]
    : [
        { key: 'pair', label: '对子' },
        { key: 'straight', label: '顺子' },
        { key: 'flush', label: '同花' },
      ];

  return (
    <div className="space-y-8">
      {/* Main Playable Card Table */}
      <div className="grid overflow-hidden rounded-[30px] border-2 border-[#234bff]/55 bg-[#0a153c] shadow-[0_28px_85px_rgba(3,9,32,0.72)] lg:grid-cols-[1.45fr_0.95fr]">
        {/* Left Cobalt Esports Felt Table */}
        <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#1d3fc9] via-[#17309e] to-[#0d1c63] p-6 sm:p-8">
          <div className="flex items-center justify-between text-xs font-bold text-blue-100/85">
            <span>{isEn ? 'YOUR HAND · VISIBLE ONLY TO YOU' : '你的手牌 · 仅本人可见'}</span>
            <span className="np-latin inline-flex items-center gap-1 rounded-full bg-[#ffe44d]/20 px-3 py-1 text-[11px] font-black text-[#ffe44d]">
              <Flame className="h-3.5 w-3.5" />
              {isEn ? `STREAK ${streak}` : `连胜 ${streak}`}
            </span>
          </div>

          <div className="my-6 text-center">
            <p className="np-latin text-3xl font-black tracking-tight text-white/25 sm:text-5xl">
              PLAY YOUR HAND.
            </p>
            <p className="mt-1 text-sm font-black text-[#ffe44d]">
              {mission === 'pair'
                ? isEn
                  ? 'MISSION: PICK A MATCHING PAIR'
                  : '当前目标：找出一对相同点数'
                : mission === 'straight'
                ? isEn
                  ? 'MISSION: PICK A 3+ CARD STRAIGHT'
                  : '当前目标：找出 3 张以上连续顺子'
                : isEn
                ? 'MISSION: PICK A 3+ CARD FLUSH'
                : '当前目标：找出 3 张以上同花色'}
            </p>
          </div>

          {/* 6 Fanned 3D Playing Cards */}
          <div
            data-classic-hand
            className="mx-auto flex w-full max-w-xl items-end justify-center gap-1.5 py-4 sm:gap-2.5"
          >
            {hand.map((card, idx) => {
              const isPicked = selected.includes(idx);
              const rot = (idx - 2.5) * 3.8;
              return (
                <motion.button
                  key={`${round}-${idx}`}
                  type="button"
                  data-classic-card={idx}
                  aria-pressed={isPicked}
                  onClick={() => toggleCard(idx)}
                  whileHover={{ y: -14, scale: 1.06 }}
                  whileTap={{ scale: 0.96 }}
                  animate={{
                    y: isPicked ? -22 : 0,
                    rotate: isPicked ? 0 : rot,
                  }}
                  transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                  className={`relative flex aspect-[2/3] w-[15.5%] min-w-[48px] cursor-pointer flex-col items-center justify-between rounded-xl border-2 p-2 shadow-[0_10px_25px_rgba(4,9,32,0.5)] sm:rounded-2xl sm:p-2.5 ${
                    isPicked
                      ? 'border-[#ffe44d] bg-[#fff5b8] ring-4 ring-[#ffe44d]/45'
                      : 'border-[#0f1d52] bg-[#fffdf4]'
                  } ${card.red ? 'text-[#e51d47]' : 'text-[#0c1840]'}`}
                >
                  <span className="np-latin self-start text-xs font-black leading-none sm:text-base">
                    {card.label}
                  </span>
                  <span className="text-2xl leading-none sm:text-4xl">{card.suit}</span>
                  <span className="np-latin self-end text-[10px] font-black opacity-60 sm:text-xs">
                    {idx + 1}
                  </span>
                </motion.button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between text-xs font-bold text-blue-100/80">
            <span>{isEn ? 'Keys 1–6 to toggle cards' : '支持键盘 1–6 快捷选牌'}</span>
            <span data-classic-count className="np-latin text-[#ffe44d]">
              {isEn ? `${selected.length} SELECTED` : `已选 ${selected.length} 张`}
            </span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-col justify-between bg-[#0b153c] p-6 sm:p-8">
          <div>
            <span className="np-latin text-[11px] font-black tracking-widest text-[#0be08b]">
              ROUND #{String(round).padStart(2, '0')}
            </span>
            <h3 className="mt-1 text-2xl font-black text-white">
              {isEn ? 'Lock In Your Combo' : '选好这一手'}
            </h3>

            <div className="mt-4 flex flex-wrap gap-2">
              {missionTabs.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => dealNewRound(t.key)}
                  className={`cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-black transition ${
                    mission === t.key
                      ? 'border-[#ffe44d] bg-[#ffe44d] text-[#051030]'
                      : 'border-white/18 bg-white/6 text-blue-100 hover:border-white/40'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="mt-5 space-y-2.5">
              <ActionButton
                variant="arcade"
                tone="mint"
                size="md"
                showArrow={false}
                className="w-full"
                onClick={() => evaluateCombo(selected)}
              >
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  {isEn ? 'Check My Combo' : '检查我的组合'}
                </span>
              </ActionButton>

              <button
                type="button"
                onClick={() => dealNewRound(mission)}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-white/18 bg-white/8 px-4 py-3 text-xs font-black text-white transition hover:border-[#ffe44d] hover:text-[#ffe44d]"
              >
                <RefreshCw className="h-4 w-4" />
                {isEn ? 'Deal Fresh Hand' : '重新发一手牌'}
              </button>
            </div>

            <div
              data-classic-feedback
              className={`mt-5 rounded-2xl border p-4 text-xs font-bold leading-relaxed sm:text-sm ${
                feedbackTone === 'ok'
                  ? 'border-[#0be08b]/50 bg-[#0be08b]/14 text-[#a8f5d5]'
                  : feedbackTone === 'err'
                  ? 'border-[#ff7aa8]/50 bg-[#ff7aa8]/14 text-[#ffc2d6]'
                  : 'border-white/12 bg-white/[0.04] text-blue-100'
              }`}
            >
              {feedback ||
                (isEn
                  ? 'Pick two matching ranks for a Pair, or switch tabs to practice Straights & Flushes!'
                  : '点选两张相同点数试试「对子」，或切换顺子/同花任务！')}
            </div>
          </div>

          <p className="mt-5 border-t border-white/10 pt-3 text-[11px] text-blue-200/60">
            {isEn
              ? 'Pure strategy hand-practice · No matchmaking, wagering, or real assets.'
              : '纯策略本地手牌练习 · 无下注、无资产扣除、不提交外部成绩。'}
          </p>
        </div>
      </div>

      {/* PLAI AI Agent Co-Pilot Console */}
      <div className="rounded-[30px] border-2 border-[#ffe44d]/45 bg-gradient-to-br from-[#141f57] via-[#101847] to-[#091134] p-6 shadow-[0_24px_75px_rgba(3,9,32,0.65)] sm:p-8">
        <div className="grid items-center gap-7 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="flex items-center gap-4">
            <img
              src="/assets/brand/plai-agent-transparent.png"
              alt="PLAI Co-Pilot"
              className="h-28 w-28 shrink-0 object-contain drop-shadow-[0_14px_30px_rgba(255,228,77,0.35)] sm:h-36 sm:w-36"
            />
            <div>
              <span className="np-latin inline-flex items-center gap-1.5 rounded-full bg-[#ffe44d]/18 px-3 py-1 text-[11px] font-black text-[#ffe44d]">
                <Bot className="h-3.5 w-3.5" />
                PLAI AI CO-PILOT
              </span>
              <h3 className="mt-2 text-2xl font-black text-white sm:text-3xl">
                {isEn ? 'Your Co-Pilot. Your Call.' : '你的搭档，不替你做主。'}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-blue-100/80 sm:text-sm">
                {isEn
                  ? '① Explicit Authorize → ② Single-Round Assist → ③ Instant Takeover anytime.'
                  : '① 明确授权 → ② 仅本局托管 → ③ 随时一键接管；默认关闭，失焦即停。'}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-white/14 bg-[#071030]/90 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-200">
                <ShieldCheck className="h-4 w-4 text-[#0be08b]" />
                {isEn ? 'ROUND CONTROL STATUS' : '本局控制权状态'}
              </span>
              <span
                data-agent-status
                className={`np-latin rounded-lg px-2.5 py-1 text-[11px] font-black ${
                  agentActive
                    ? 'bg-[#0be08b] text-[#051030]'
                    : 'bg-white/10 text-blue-100'
                }`}
              >
                {agentActive
                  ? isEn
                    ? 'AUTHORIZED · ACTIVE'
                    : '已授权 · 执行中'
                  : isEn
                  ? 'STANDBY · OFF'
                  : '未授权 · 已关闭'}
              </span>
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              <ActionButton
                variant="arcade"
                tone="yellow"
                size="sm"
                showArrow={false}
                disabled={agentActive}
                onClick={authorizeAgent}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" />
                  {isEn ? 'Authorize PLAI This Round' : '授权 PLAI 示范本局'}
                </span>
              </ActionButton>

              {agentActive && (
                <button
                  type="button"
                  data-agent-takeover
                  onClick={() =>
                    stopAgent(
                      isEn
                        ? 'Manual control restored immediately!'
                        : '你已接管控制权，PLAI 立即停止操作。'
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#ff7aa8] bg-[#ff7aa8]/20 px-4 py-2 text-xs font-black text-[#ffc2d6] transition hover:bg-[#ff7aa8] hover:text-[#051030]"
                >
                  <Hand className="h-4 w-4" />
                  {isEn ? 'Take Over Now' : '我来接管'}
                </button>
              )}
            </div>

            <p data-agent-log className="mt-4 rounded-xl bg-white/[0.04] px-3.5 py-2.5 text-xs font-bold text-[#a8f5d5]">
              {agentLog ||
                (isEn
                  ? 'Standby: zero actions executed until you explicitly click Authorize.'
                  : '未授权：尚未执行任何动作，点击上方按钮即可观看 PLAI 拆牌示范。')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
