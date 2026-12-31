import React from "react";
import { Crown, Flame, Medal, Trophy } from "lucide-react";

export interface PodiumEntry {
  rank?: number;
  nickname: string;
  score: number;
  streak?: number;
}

interface LeaderboardPodiumProps {
  podium: PodiumEntry[];
  compact?: boolean;
}

export const LeaderboardPodium: React.FC<LeaderboardPodiumProps> = ({
  podium,
  compact = false,
}) => {
  const top10 = podium.slice(0, 10);
  const runnersUp = top10.slice(3, 10);

  return (
    <div className="w-full flex flex-col items-center">
      {/* Bục vinh quang 3 bậc */}
      <div
        className={`flex items-end justify-center w-full ${
          compact ? "gap-2.5 sm:gap-4 max-w-md mb-6" : "gap-4 sm:gap-8 max-w-2xl mb-8"
        }`}
      >
        {/* Hạng 2 */}
        <div className="flex flex-col items-center flex-1 min-w-0">
          <div
            className={`font-bold text-slate-200 mb-1 truncate max-w-full ${
              compact ? "text-xs sm:text-sm" : "text-base max-w-[120px]"
            }`}
          >
            {top10[1]?.nickname || "--"}
          </div>
          <div className={`text-slate-400 mb-1.5 ${compact ? "text-[11px]" : "text-xs"}`}>
            {top10[1] ? `${top10[1].score.toLocaleString()} pts` : "--"}
          </div>
          <div
            className={`w-full bg-gradient-to-t from-slate-700 to-slate-500 rounded-t-3xl flex flex-col items-center justify-center text-white shadow-xl ${
              compact ? "h-24" : "h-40"
            }`}
          >
            <Medal className={`text-slate-300 mb-1 ${compact ? "w-5 h-5" : "w-8 h-8"}`} />
            <span className={`font-black ${compact ? "text-xl" : "text-3xl"}`}>2</span>
          </div>
        </div>

        {/* Hạng 1 */}
        <div className="flex flex-col items-center flex-1 min-w-0">
          <Crown
            className={`text-amber-400 mb-1 animate-bounce ${compact ? "w-6 h-6" : "w-10 h-10"}`}
          />
          <div
            className={`font-black text-amber-300 mb-1 truncate max-w-full ${
              compact ? "text-sm sm:text-base" : "text-xl max-w-[140px]"
            }`}
          >
            {top10[0]?.nickname || "--"}
          </div>
          <div
            className={`font-bold text-amber-400 mb-1.5 ${compact ? "text-xs" : "text-sm"}`}
          >
            {top10[0] ? `${top10[0].score.toLocaleString()} pts` : "--"}
          </div>
          <div
            className={`w-full bg-gradient-to-t from-amber-600 to-amber-400 rounded-t-3xl flex flex-col items-center justify-center text-white shadow-2xl ${
              compact ? "h-32" : "h-56"
            }`}
          >
            <Trophy className={`text-amber-100 mb-1 ${compact ? "w-6 h-6" : "w-10 h-10"}`} />
            <span className={`font-black ${compact ? "text-2xl" : "text-4xl"}`}>1</span>
          </div>
        </div>

        {/* Hạng 3 */}
        <div className="flex flex-col items-center flex-1 min-w-0">
          <div
            className={`font-bold text-slate-200 mb-1 truncate max-w-full ${
              compact ? "text-xs sm:text-sm" : "text-base max-w-[120px]"
            }`}
          >
            {top10[2]?.nickname || "--"}
          </div>
          <div className={`text-slate-400 mb-1.5 ${compact ? "text-[11px]" : "text-xs"}`}>
            {top10[2] ? `${top10[2].score.toLocaleString()} pts` : "--"}
          </div>
          <div
            className={`w-full bg-gradient-to-t from-amber-800 to-amber-700 rounded-t-3xl flex flex-col items-center justify-center text-white shadow-lg ${
              compact ? "h-20" : "h-32"
            }`}
          >
            <Medal className={`text-amber-400 mb-1 ${compact ? "w-4 h-4" : "w-7 h-7"}`} />
            <span className={`font-black ${compact ? "text-lg" : "text-2xl"}`}>3</span>
          </div>
        </div>
      </div>

      {/* Danh sách hạng 4 - 10 */}
      {runnersUp.length > 0 && (
        <div
          className={`w-full bg-slate-900/90 border border-slate-800 rounded-2xl p-3 sm:p-4 space-y-2 ${
            compact ? "max-w-md mb-6" : "max-w-2xl mb-10"
          }`}
        >
          {runnersUp.map((entry, idx) => {
            const rank = entry.rank ?? idx + 4;
            return (
              <div
                key={`${rank}-${entry.nickname}`}
                className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-slate-800/70 border border-slate-700/60"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono font-bold text-slate-400 w-7 shrink-0 text-sm">
                    #{rank}
                  </span>
                  <span className="text-slate-100 font-semibold truncate text-sm">
                    {entry.nickname}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {typeof entry.streak === "number" && entry.streak > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
                      <Flame className="w-3.5 h-3.5 fill-amber-400" />
                      {entry.streak}
                    </span>
                  )}
                  <span className="font-mono font-bold text-emerald-400 text-sm">
                    {entry.score.toLocaleString()} pts
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
