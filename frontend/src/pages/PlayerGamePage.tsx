import React, { useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useGameSocket } from "../hooks/useGameSocket";
import { tokenStore } from "../services/tokenStore";
import { apiRequest } from "../services/apiClient";
import { LeaderboardPodium } from "../components/LeaderboardPodium";
import {
  Triangle,
  Diamond,
  Circle,
  Square,
  Flame,
  Trophy,
  CheckCircle2,
  XCircle,
  Loader2,
  LogOut,
  Users,
  Smile,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const STICKERS = [
  "angry.jpg",
  "hehehe.jpg",
  "huh.jpg",
  "mambo.jpg",
  "ok.jpg",
  "scare.jpg",
  "serious.webp",
];

const OPTION_STYLES = [
  {
    bg: "bg-rose-600 active:bg-rose-700 hover:bg-rose-500 text-white shadow-rose-900/40",
    border: "border-rose-400/40",
    icon: Triangle,
    label: "Đỏ",
  },
  {
    bg: "bg-sky-600 active:bg-sky-700 hover:bg-sky-500 text-white shadow-sky-900/40",
    border: "border-sky-400/40",
    icon: Diamond,
    label: "Xanh dương",
  },
  {
    bg: "bg-amber-500 active:bg-amber-600 hover:bg-amber-400 text-white shadow-amber-900/40",
    border: "border-amber-300/40",
    icon: Circle,
    label: "Vàng",
  },
  {
    bg: "bg-emerald-600 active:bg-emerald-700 hover:bg-emerald-500 text-white shadow-emerald-900/40",
    border: "border-emerald-400/40",
    icon: Square,
    label: "Xanh lá",
  },
];

export const PlayerGamePage: React.FC = () => {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const initialPin = (location.state as { pin?: string } | null)?.pin;
  const [isLeaving, setIsLeaving] = useState(false);

  const { state, playerSubmitAnswer, sendSticker } = useGameSocket(gameId || "", null, initialPin);
  const [multiSelectedIds, setMultiSelectedIds] = useState<string[]>([]);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [isStickerOpen, setIsStickerOpen] = useState(false);
  const [stickerCooldown, setStickerCooldown] = useState(0);
  const [visibleStickers, setVisibleStickers] = useState<
    Array<{
      sender_nickname: string;
      sticker_id: string;
      sent_at: number;
    }>
  >([]);

  React.useEffect(() => {
    if (stickerCooldown <= 0) return;
    const timer = window.setTimeout(() => setStickerCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(timer);
  }, [stickerCooldown]);

  React.useEffect(() => {
    if (!state.latestSticker) return;
    const incoming = state.latestSticker;
    setVisibleStickers((prev) => [...prev, incoming].slice(-3));
    const timer = window.setTimeout(() => {
      setVisibleStickers((prev) => prev.filter((s) => s.sent_at !== incoming.sent_at));
    }, 3500);
    return () => clearTimeout(timer);
  }, [state.latestSticker]);

  const handleSendSticker = (stickerId: string) => {
    if (stickerCooldown > 0) return;
    sendSticker(stickerId);
    setStickerCooldown(20);
    setIsStickerOpen(false);
  };

  const [lastTop10, setLastTop10] = useState<
    Array<{ rank: number; nickname: string; score: number; streak: number }>
  >([]);

  React.useEffect(() => {
    const lb = state.questionResult?.leaderboard || state.gameFinished?.podium;
    if (lb && lb.length > 0) {
      setLastTop10(
        lb.slice(0, 10).map((entry: any, idx: number) => ({
          rank: entry.rank ?? idx + 1,
          nickname: entry.nickname ?? "Người chơi",
          score: entry.score ?? 0,
          streak: entry.streak ?? 0,
        }))
      );
    }
  }, [state.questionResult?.leaderboard, state.gameFinished?.podium]);

  const top10Players = React.useMemo(() => {
    if (lastTop10.length > 0) return lastTop10;
    const lb = state.podium || [];
    if (lb.length > 0) {
      return lb.slice(0, 10).map((entry: any, idx: number) => ({
        rank: entry.rank ?? idx + 1,
        nickname: entry.nickname ?? "Người chơi",
        score: entry.score ?? 0,
        streak: entry.streak ?? 0,
      }));
    }
    return [...state.players]
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
      .slice(0, 10)
      .map((p, idx) => ({
        rank: idx + 1,
        nickname: p.nickname,
        score: p.score ?? 0,
        streak: 0,
      }));
  }, [lastTop10, state.podium, state.players]);

  React.useEffect(() => {
    setMultiSelectedIds([]);
  }, [state.qIndex]);

  const handleLeaveLobby = async () => {
    if (isLeaving) return;
    setIsLeaving(true);
    try {
      if (gameId) {
        const accessToken = tokenStore.getAccessToken();
        const guestToken = tokenStore.getGuestToken();
        const token = accessToken || guestToken;
        if (accessToken) {
          await apiRequest(`/api/v1/games/${gameId}/leave`, { method: "POST" });
        } else if (token) {
          await fetch(`/api/v1/games/${gameId}/leave`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
          });
        }
      }
    } catch {
      // Bỏ qua lỗi mạng khi rời phòng
    } finally {
      tokenStore.clearGuestToken();
      navigate("/join", { replace: true });
    }
  };

  // Bị kick khỏi phòng
  if (state.connectionStatus === "kicked") {
    return (
      <div className="min-h-[100dvh] bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 mb-4">
          <XCircle className="w-10 h-10" />
        </div>
        <h1 className="text-2xl font-black text-white mb-2">Đã Bị Loại</h1>
        <p className="text-slate-400 max-w-xs mb-6 text-sm">
          {state.errorMessage || "Bạn đã bị Host loại khỏi phòng đấu này."}
        </p>
        <button
          onClick={() => navigate("/join")}
          className="px-6 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm"
        >
          Trở về màn hình tham gia
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-slate-950 text-slate-100 flex flex-col justify-between select-none touch-manipulation overflow-x-hidden pb-[env(safe-area-inset-bottom)]">
      {/* 1. Header cố định */}
      <header className="px-4 py-3 bg-slate-900/80 backdrop-blur border-b border-slate-800 flex items-center justify-between z-10">
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            PIN: {state.pin || "..."}
          </span>
          {state.connectionStatus === "reconnecting" && (
            <span className="text-xs text-amber-400 flex items-center gap-1.5 animate-pulse">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang nối lại...
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          {/* Điểm & Streak */}
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 bg-amber-400/10 px-2.5 py-1 rounded-lg border border-amber-400/20">
            <Flame className="w-4 h-4 fill-amber-400" />
            <span>{state.personalStreak}</span>
          </div>

          <div className="text-sm font-black text-white bg-slate-800 px-3 py-1 rounded-lg">
            {state.personalScore.toLocaleString()} pts
          </div>
        </div>
      </header>

      {/* 2. Thanh tiến trình thời gian Monotonic */}
      {state.status === "question_active" && (
        <div className="w-full bg-slate-900 h-2 relative overflow-hidden">
          <div
            className={`h-full transition-all duration-75 ${
              state.remainingSeconds <= 5 ? "bg-rose-500" : "bg-indigo-500"
            }`}
            style={{ width: `${state.progressRatio * 100}%` }}
          />
        </div>
      )}

      {/* 3. Nội dung chính theo trạng thái trận */}
      <main className="flex-1 flex flex-col justify-center items-center p-4">
        {/* TRẠNG THÁI LOBBY */}
        {state.status === "lobby" && (
          <div className="text-center py-12 px-6 max-w-sm">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-6 shadow-inner animate-pulse">
              <Loader2 className="w-10 h-10 animate-spin" />
            </div>
            <h2 className="text-2xl font-black text-white mb-2">Đã Vào Phòng Đấu!</h2>
            <p className="text-slate-400 text-sm mb-6">
              Hãy chú ý màn hình máy chiếu của Host. Trận đấu sắp bắt đầu!
            </p>
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
              <span
                className={`w-2 h-2 rounded-full ${
                  state.connectionStatus === "connected"
                    ? "bg-emerald-500"
                    : "bg-amber-400 animate-ping"
                }`}
              />
              <span>
                {state.connectionStatus === "connected"
                  ? "Đã kết nối phòng đấu trực tiếp"
                  : !tokenStore.getGuestToken() && !tokenStore.getAccessToken()
                  ? "Phiên chơi không hợp lệ hoặc đã hết hạn. Vui lòng nhập mã PIN lại."
                  : "Đang kết nối WebSocket..."}
              </span>
            </div>

            <div className="mt-6 text-left bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-bold text-slate-300 mb-3">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-indigo-400" />
                  Người chơi trong phòng
                </span>
                <span className="text-indigo-400">{state.players.length || state.playerCount}</span>
              </div>
              {state.players.length > 0 ? (
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                  {state.players.map((p) => (
                    <span
                      key={p.id || p.nickname}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200"
                    >
                      {p.nickname}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 text-center py-2">
                  Đang cập nhật danh sách người chơi...
                </p>
              )}
            </div>

            <div className="mt-6">
              <button
                onClick={handleLeaveLobby}
                disabled={isLeaving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-rose-500/15 border border-slate-700 hover:border-rose-500/40 text-slate-300 hover:text-rose-300 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                <LogOut className="w-4 h-4" />
                <span>{isLeaving ? "Đang rời phòng..." : "Thoát phòng chờ"}</span>
              </button>
            </div>
          </div>
        )}

        {/* TRẠNG THÁI BẮT ĐẦU */}
        {state.status === "starting" && (
          <div className="text-center animate-bounce">
            <div className="text-7xl font-black text-indigo-400 mb-4">
              {state.remainingSeconds}
            </div>
            <h2 className="text-xl font-black text-white uppercase tracking-wider">
              Chuẩn Bị Sẵn Sàng!
            </h2>
          </div>
        )}

        {/* TRẠNG THÁI CÂU HỎI ĐANG CHẠY */}
        {state.status === "question_active" && state.currentQuestion && (
          <div className="w-full h-full flex flex-col justify-between py-2">
            {/* Header câu hỏi */}
            <div className="text-center mb-4">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Câu {state.qIndex} / {state.totalQuestions}
              </span>
              <h2 className="text-lg sm:text-xl font-bold text-white mt-1 break-words">
                {state.currentQuestion.content}
              </h2>
            </div>

            {/* 4 Nút màu cảm ứng lớn cho điện thoại */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-4 flex-1">
              {state.currentQuestion.options.map((opt, idx) => {
                const style = OPTION_STYLES[idx % OPTION_STYLES.length];
                const Icon = style.icon;
                const isMultiple = state.currentQuestion?.type === 'multiple';
                const isSelected = isMultiple
                  ? multiSelectedIds.includes(opt.id)
                  : state.selectedOptionId === opt.id;
                const isDisabled = state.isAnswerSubmitted;

                const handleOptionClick = () => {
                  if (isDisabled) return;
                  if (isMultiple) {
                    setMultiSelectedIds((prev) =>
                      prev.includes(opt.id) ? prev.filter((id) => id !== opt.id) : [...prev, opt.id]
                    );
                  } else {
                    playerSubmitAnswer(opt.id);
                  }
                };

                return (
                  <button
                    key={opt.id}
                    disabled={isDisabled}
                    onClick={handleOptionClick}
                    style={{ color: "#ffffff" }}
                    className={`relative rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 min-h-[68px] flex flex-row sm:flex-col items-center justify-start sm:justify-center gap-3 sm:gap-2 text-left sm:text-center transition-all shadow-lg active:scale-95 cursor-pointer border ${
                      style.bg
                    } ${style.border} ${
                      isSelected
                        ? "ring-4 ring-white scale-[1.02] z-10 brightness-110"
                        : isDisabled
                        ? "opacity-40 grayscale-[30%]"
                        : ""
                    }`}
                  >
                    <Icon className="w-7 h-7 sm:w-12 sm:h-12 shrink-0 drop-shadow" style={{ color: "#ffffff" }} />
                    <span className="text-sm sm:text-base font-bold break-words pr-6 sm:pr-0" style={{ color: "#ffffff" }}>
                      {opt.content}
                    </span>
                    {isSelected && (
                      <span className="absolute top-3 right-3 p-1 rounded-full bg-white text-slate-950 shadow">
                        <CheckCircle2 className="w-4 h-4" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Nút xác nhận cho câu hỏi nhiều đáp án */}
            {state.currentQuestion.type === 'multiple' && !state.isAnswerSubmitted && (
              <button
                type="button"
                disabled={multiSelectedIds.length === 0}
                onClick={() => playerSubmitAnswer(multiSelectedIds)}
                className="mt-4 w-full py-3.5 px-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 active:scale-[0.99] text-white font-bold text-base shadow-lg shadow-indigo-600/25 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Xác nhận đáp án ({multiSelectedIds.length} đã chọn)
              </button>
            )}

            {/* Thông báo sau khi nộp */}
            {state.isAnswerSubmitted && (
              <div className="mt-4 p-3 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-300 text-center text-xs font-bold animate-pulse">
                ✓ Đã ghi nhận câu trả lời! Đang chờ đối thủ nộp bài...
              </div>
            )}
          </div>
        )}

        {/* TRẠNG THÁI KẾT QUẢ CÂU HỎI */}
        {state.status === "question_result" && (
          <div className="text-center max-w-sm w-full py-8">
            {state.questionResult?.personal?.is_correct ? (
              <div className="p-6 rounded-3xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 mb-6">
                <CheckCircle2 className="w-16 h-16 mx-auto mb-3" />
                <h2 className="text-2xl font-black text-white mb-1">CHÍNH XÁC! 🎉</h2>
                <p className="text-emerald-300 font-bold text-lg">
                  +{state.questionResult.personal.added_score} điểm
                </p>
              </div>
            ) : (
              <div className="p-6 rounded-3xl bg-rose-500/10 border border-rose-500/30 text-rose-400 mb-6">
                <XCircle className="w-16 h-16 mx-auto mb-3" />
                <h2 className="text-2xl font-black text-white mb-1">CHƯA ĐÚNG 😢</h2>
                <p className="text-rose-300 text-sm">Cố gắng ở câu kế tiếp nhé!</p>
              </div>
            )}

            {/* Thứ hạng hiện tại */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-around">
              <div>
                <span className="text-xs text-slate-400 block">Thứ hạng</span>
                <span className="text-2xl font-black text-amber-400">
                  #{state.personalRank || "--"}
                </span>
              </div>
              <div className="h-8 w-px bg-slate-800" />
              <div>
                <span className="text-xs text-slate-400 block">Chuỗi đúng</span>
                <span className="text-2xl font-black text-rose-400 flex items-center justify-center gap-1">
                  <Flame className="w-5 h-5 fill-rose-400" />
                  {state.personalStreak}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* TRẠNG THÁI KẾT THÚC TRẬN */}
        {state.status === "finished" && (
          <div className="text-center max-w-md w-full py-8">
            <div className="w-20 h-20 mx-auto rounded-3xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-4 shadow-inner">
              <Trophy className="w-10 h-10" />
            </div>
            <h2 className="text-3xl font-black text-white mb-1">Trận Đấu Kết Thúc</h2>
            <p className="text-slate-400 text-sm mb-6">Bạn đã hoàn thành xuất sắc bài thi!</p>

            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 mb-6">
              <span className="text-xs uppercase tracking-wider text-slate-400 font-bold block mb-1">
                Thứ Hạng Chung Cuộc
              </span>
              <div className="text-5xl font-black text-amber-400 mb-2">
                {state.personalRank && state.personalRank > 0 ? `#${state.personalRank}` : "--"}
              </div>
              <div className="text-lg font-bold text-slate-200">
                Tổng điểm: {state.personalScore.toLocaleString()} pts
              </div>
            </div>

            {/* Bảng vinh danh Top 10 */}
            {(state.gameFinished?.podium || state.podium).length > 0 && (
              <div className="mb-2">
                <h3 className="text-lg font-black text-white mb-4 flex items-center justify-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-400" />
                  BẢNG VINH DANH
                </h3>
                <LeaderboardPodium
                  podium={state.gameFinished?.podium || state.podium}
                  compact
                />
              </div>
            )}

            <div className="space-y-3 w-full">
              <button
                onClick={() => navigate(`/games/${gameId}/report`)}
                className="w-full py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-base shadow-lg shadow-emerald-600/30 cursor-pointer flex items-center justify-center gap-2 transition"
              >
                <span>Xem Báo Cáo & Nhận Xét Cá Nhân</span>
              </button>
              <button
                onClick={() => navigate("/lobby")}
                className="w-full py-3.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-sm cursor-pointer transition"
              >
                Chơi Trận Khác
              </button>
              <button
                onClick={() => navigate("/")}
                className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white font-semibold text-xs cursor-pointer transition"
              >
                Về Trang Chủ
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Thẻ trượt Top 10 khi đang chơi */}
      {(state.status === "question_active" || state.status === "question_result") && (
        <div
          className={`fixed right-0 top-24 z-30 flex items-start transition-transform duration-300 ${
            isLeaderboardOpen ? "translate-x-0" : "translate-x-[calc(100%-36px)]"
          }`}
        >
          <button
            type="button"
            onClick={() => setIsLeaderboardOpen((o) => !o)}
            className="w-9 h-20 rounded-l-2xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg flex flex-col items-center justify-center gap-1 border border-r-0 border-indigo-400/40 cursor-pointer"
            title="Bảng xếp hạng Top 10"
          >
            {isLeaderboardOpen ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
            <Trophy className="w-3.5 h-3.5 text-amber-300" />
          </button>
          <div className="w-64 max-h-[65vh] overflow-y-auto bg-slate-900/95 backdrop-blur border border-r-0 border-slate-700 rounded-bl-2xl p-3 shadow-2xl">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-2 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5" />
              Top 10 Người Chơi
            </h3>
            {top10Players.length > 0 ? (
              <div className="space-y-1.5">
                {top10Players.map((p) => (
                  <div
                    key={`${p.rank}-${p.nickname}`}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/80 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-slate-400 w-5 shrink-0">
                        #{p.rank}
                      </span>
                      <span className="text-slate-100 truncate font-medium">{p.nickname}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-0.5 text-amber-400 font-semibold">
                        <Flame className="w-3 h-3" />
                        {p.streak}
                      </span>
                      <span className="font-mono font-bold text-emerald-400">
                        {p.score.toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-3 text-center">Chưa có dữ liệu điểm số.</p>
            )}
          </div>
        </div>
      )}

      {/* Toast Sticker nhận được (tối đa 3 sticker xếp chồng dọc) */}
      {visibleStickers.length > 0 && (
        <div className="fixed left-4 bottom-24 z-40 flex flex-col gap-2">
          {visibleStickers.map((sticker) => (
            <div
              key={`${sticker.sent_at}-${sticker.sticker_id}-${sticker.sender_nickname}`}
              className="bg-slate-900/95 border border-indigo-500/40 rounded-2xl p-2.5 shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-4 duration-200"
            >
              <img
                src={`/stickers/${sticker.sticker_id}`}
                alt={sticker.sticker_id}
                className="w-16 h-16 rounded-xl object-cover"
              />
              <div className="pr-1">
                <p className="text-[11px] font-bold text-indigo-300">{sticker.sender_nickname}</p>
                <p className="text-[10px] text-slate-400">đã gửi sticker</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Nút tròn đóng/mở Chat Sticker khi đang chơi */}
      {(state.status === "lobby" ||
        state.status === "starting" ||
        state.status === "question_active" ||
        state.status === "question_result") && (
        <div className="fixed right-4 bottom-14 z-40 flex flex-col items-end gap-2">
          {isStickerOpen && (
            <div className="bg-slate-900/95 backdrop-blur border border-slate-700 rounded-2xl p-3 shadow-2xl w-64">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-white">Gửi Sticker</span>
                <span className="text-[10px] text-slate-400">
                  {stickerCooldown > 0 ? `Chờ ${stickerCooldown}s` : "Mỗi 20s / lần"}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {STICKERS.map((sticker) => (
                  <button
                    key={sticker}
                    type="button"
                    disabled={stickerCooldown > 0}
                    onClick={() => handleSendSticker(sticker)}
                    className="aspect-square rounded-xl overflow-hidden border border-slate-700 hover:border-indigo-400 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer bg-slate-800"
                  >
                    <img
                      src={`/stickers/${sticker}`}
                      alt={sticker}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setIsStickerOpen((o) => !o)}
            className="relative w-12 h-12 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white shadow-xl flex items-center justify-center transition cursor-pointer"
            title="Chat Sticker"
          >
            {isStickerOpen ? <X className="w-5 h-5" /> : <Smile className="w-5 h-5" />}
            {stickerCooldown > 0 && !isStickerOpen && (
              <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black">
                {stickerCooldown}
              </span>
            )}
          </button>
        </div>
      )}

      {/* Footer nhỏ */}
      <footer className="px-4 py-2 bg-slate-950 border-t border-slate-900 text-center text-[10px] text-slate-600">
        QuizArena Live Engine · Mobile Optimized (100dvh)
      </footer>
    </div>
  );
};
