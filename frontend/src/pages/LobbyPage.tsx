import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Gamepad2,
  KeyRound,
  Loader2,
  PlusCircle,
  RefreshCw,
  Search,
  Shuffle,
  Users,
  X,
  AlertCircle,
} from 'lucide-react';
import { apiRequest } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { tokenStore } from '../services/tokenStore';

interface LobbyRoom {
  game_id: string;
  pin: string;
  room_name: string;
  quiz_title: string;
  visibility: string;
  player_count: number;
  total_questions: number;
  created_at: string;
}

export const LobbyPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [selectedRoom, setSelectedRoom] = useState<LobbyRoom | null>(null);
  const [nameMode, setNameMode] = useState<'account' | 'custom'>('account');
  const [customName, setCustomName] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [randomError, setRandomError] = useState<string | null>(null);
  const [isPickingRandom, setIsPickingRandom] = useState(false);

  const isHostOrAdmin = Boolean(
    user?.roles?.some((r) => ['HOST', 'ADMIN'].includes(String(r).toUpperCase())),
  );

  const {
    data: rooms = [],
    isLoading,
    refetch,
    isFetching,
  } = useQuery<LobbyRoom[]>({
    queryKey: ['lobbyRooms'],
    queryFn: () => apiRequest<LobbyRoom[]>('/api/v1/games/lobby'),
    refetchInterval: 5000,
  });

  const filteredRooms = rooms.filter((r) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return r.room_name.toLowerCase().includes(q) || r.quiz_title.toLowerCase().includes(q);
  });

  const openJoinModal = (room: LobbyRoom) => {
    setSelectedRoom(room);
    setNameMode(user?.display_name ? 'account' : 'custom');
    setCustomName('');
    setJoinError(null);
  };

  const handleRandomMatch = async () => {
    setRandomError(null);
    setIsPickingRandom(true);
    try {
      const room = await apiRequest<LobbyRoom>('/api/v1/games/random');
      openJoinModal(room);
    } catch (err: unknown) {
      setRandomError(
        err instanceof Error ? err.message : 'Hiện chưa có phòng đấu online nào đang chờ.',
      );
    } finally {
      setIsPickingRandom(false);
    }
  };

  const handleConfirmJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoom) return;
    const nickname =
      nameMode === 'account' && user?.display_name
        ? user.display_name.slice(0, 20)
        : customName.trim();

    if (nickname.length < 2 || nickname.length > 20) {
      setJoinError('Tên hiển thị phải từ 2 đến 20 ký tự.');
      return;
    }

    setIsJoining(true);
    setJoinError(null);
    try {
      const res = await apiRequest<{
        token: string;
        game_id: string;
        player_id: string;
        nickname: string;
        type: 'guest' | 'player';
      }>('/api/v1/games/join', {
        method: 'POST',
        body: JSON.stringify({ pin: selectedRoom.pin, nickname }),
      });
      if (res.type === 'guest') {
        tokenStore.setGuestToken(res.token);
      } else {
        tokenStore.clearGuestToken();
      }
      navigate(`/play/${res.game_id}`, {
        state: { nickname: res.nickname, playerId: res.player_id },
      });
    } catch (err: unknown) {
      setJoinError(err instanceof Error ? err.message : 'Không thể vào phòng đấu.');
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              title="Về Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2">
              <Gamepad2 className="w-5 h-5 text-amber-400" />
              <h1 className="font-extrabold text-lg text-white">Phòng Đấu Trực Tuyến</h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/join"
              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs sm:text-sm font-semibold border border-slate-700 flex items-center gap-1.5 transition"
            >
              <KeyRound className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Nhập mã PIN</span>
            </Link>
            {isHostOrAdmin && (
              <Link
                to="/games/create"
                className="py-2 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/20 transition"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Tạo phòng</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm kiếm tên phòng đấu..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          <button
            type="button"
            onClick={handleRandomMatch}
            disabled={isPickingRandom}
            className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 disabled:opacity-60 transition"
          >
            {isPickingRandom ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Shuffle className="w-4 h-4" />
            )}
            <span>Tìm trận random</span>
          </button>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="py-2.5 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-sm font-semibold flex items-center justify-center gap-1.5 transition"
            title="Làm mới danh sách phòng"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            <span className="sm:hidden">Làm mới</span>
          </button>
        </div>

        {randomError && (
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{randomError}</span>
          </div>
        )}

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-amber-400" />
            <span className="text-sm">Đang tải danh sách phòng đấu...</span>
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="text-center py-20 bg-slate-900/50 border border-slate-800 rounded-3xl p-8">
            <Gamepad2 className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <h2 className="text-lg font-bold text-white mb-1">Chưa có phòng online nào đang chờ</h2>
            <p className="text-sm text-slate-400 mb-5">
              Hãy tạo phòng mới hoặc nhập mã PIN để tham gia phòng riêng tư.
            </p>
            <div className="flex items-center justify-center gap-3">
              <Link
                to="/join"
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold border border-slate-700"
              >
                Nhập mã PIN
              </Link>
              {isHostOrAdmin && (
                <Link
                  to="/games/create"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold"
                >
                  Tạo phòng ngay
                </Link>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredRooms.map((room) => (
              <div
                key={room.game_id}
                className="bg-slate-900 border border-slate-800 hover:border-amber-500/40 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      ONLINE
                    </span>
                    <span className="text-xs text-slate-400 flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-amber-400" />
                      {room.player_count} người chơi
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white line-clamp-1">{room.room_name}</h3>
                  <p className="text-xs text-slate-400 line-clamp-1 mt-1">
                    Bộ đề: {room.quiz_title} • {room.total_questions} câu
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openJoinModal(room)}
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition"
                >
                  Vào phòng
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Pop-up chọn tên trước khi vào phòng */}
      {selectedRoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
          onClick={() => !isJoining && setSelectedRoom(null)}
        >
          <form
            onSubmit={handleConfirmJoin}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">Vào phòng: {selectedRoom.room_name}</h2>
                <p className="text-xs text-slate-400 mt-0.5">{selectedRoom.quiz_title}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRoom(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              {user?.display_name && (
                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-700 bg-slate-800/50 cursor-pointer">
                  <input
                    type="radio"
                    name="nameMode"
                    checked={nameMode === 'account'}
                    onChange={() => setNameMode('account')}
                  />
                  <div>
                    <p className="text-sm font-semibold text-white">Dùng tên tài khoản</p>
                    <p className="text-xs text-indigo-400">{user.display_name}</p>
                  </div>
                </label>
              )}

              <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-700 bg-slate-800/50 cursor-pointer">
                <input
                  type="radio"
                  name="nameMode"
                  className="mt-1"
                  checked={nameMode === 'custom'}
                  onChange={() => setNameMode('custom')}
                />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-white">Nhập tên khác</p>
                  <input
                    type="text"
                    maxLength={20}
                    value={customName}
                    onFocus={() => setNameMode('custom')}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Biệt danh (2–20 ký tự)"
                    className="mt-2 w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                  />
                </div>
              </label>
            </div>

            {joinError && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg p-2.5">
                {joinError}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedRoom(null)}
                disabled={isJoining}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isJoining}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold flex items-center gap-2 disabled:opacity-60"
              >
                {isJoining && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Vào</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
