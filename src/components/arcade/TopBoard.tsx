import { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Trophy } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { useAccount } from '../../account/AccountContext';
import { api, avatarUrl, type BoardResponse, type GameId } from '../../account/api';
import { AppLink } from '../../router/RouterContext';

interface Props {
  gameId: GameId;
  accent: string;
  limit?: number;
  scoreLabel: string;
}

/** Live top-N leaderboard for one game. Refreshes on focus and every 20 seconds. */
export function TopBoard({ gameId, accent, limit = 5, scoreLabel }: Props) {
  const { isEn } = useLanguage();
  const { user } = useAccount();
  const [board, setBoard] = useState<BoardResponse | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    api
      .board(gameId)
      .then((b) => {
        setBoard(b);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, [gameId]);

  useEffect(() => {
    load();
    const timer = window.setInterval(() => document.visibilityState === 'visible' && load(), 20000);
    window.addEventListener('focus', load);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', load);
    };
  }, [load, user?.viewerScope]);

  const rows = board?.rows.slice(0, limit) ?? [];
  const mine = board?.viewer && board.viewer.index >= 0 ? board.viewer.index : -1;

  return (
    <div className="relative overflow-hidden rounded-[26px] border border-white/12 bg-[#081234]/70 p-5 backdrop-blur-xl sm:p-6">
      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full blur-3xl" style={{ background: accent, opacity: 0.22 }} />
      <div className="relative flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-lg font-black">
          <Trophy className="h-5 w-5" style={{ color: accent }} />
          {isEn ? `Top ${limit}` : `实时 Top ${limit}`}
        </h3>
        <span className="np-latin flex items-center gap-1.5 text-[10px] font-black tracking-[0.2em] text-blue-100/60">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: accent }} /> LIVE
        </span>
      </div>

      <ol className="relative mt-4 space-y-2">
        {rows.map((r, i) => (
          <motion.li
            key={r.nickname + i}
            initial={{ opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.06, duration: 0.4 }}
            className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${i === mine ? 'bg-white/14 ring-1' : 'bg-white/[0.04]'}`}
            style={i === mine ? { boxShadow: `inset 0 0 0 1px ${accent}` } : undefined}
          >
            <span className={`np-latin w-6 text-center text-sm font-black ${i < 3 ? '' : 'text-blue-100/50'}`} style={i < 3 ? { color: ['#ffe44d', '#dbe7ff', '#ffb27a'][i] } : undefined}>
              {i + 1}
            </span>
            <img src={avatarUrl(r.avatarKey)} alt="" width={32} height={32} className="h-8 w-8 rounded-lg object-cover" />
            <span className="np-latin min-w-0 flex-1 truncate text-sm font-bold">{r.nickname}</span>
            <span className="np-latin text-sm font-black" style={{ color: accent }}>
              {r.score.toLocaleString()}
            </span>
          </motion.li>
        ))}
        {board && rows.length === 0 && (
          <li className="rounded-2xl bg-white/[0.04] px-4 py-6 text-center text-sm text-blue-100/70">
            {isEn ? 'No scores yet. Be the first on the board.' : '还没有人上榜，来拿第一名吧。'}
          </li>
        )}
        {failed && !board && (
          <li className="rounded-2xl bg-white/[0.04] px-4 py-6 text-center text-sm text-blue-100/60">
            {isEn ? 'Leaderboard is loading slowly. It will retry soon.' : '榜单加载慢了点，稍后会自动重试。'}
          </li>
        )}
        {!board && !failed &&
          Array.from({ length: limit }, (_, i) => <li key={i} className="h-[52px] animate-pulse rounded-2xl bg-white/[0.05]" />)}
      </ol>

      <div className="relative mt-4 flex items-center justify-between text-xs text-blue-100/60">
        <span>{isEn ? `Ranked by best ${scoreLabel.toLowerCase()}` : `按个人最佳${scoreLabel}排名`}</span>
        <AppLink href={`/leaderboard/?game=${gameId}`} className="font-black hover:text-white" style={{ color: accent }}>
          {isEn ? 'Full board →' : '完整榜单 →'}
        </AppLink>
      </div>
    </div>
  );
}
