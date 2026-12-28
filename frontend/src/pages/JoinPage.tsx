import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { z } from 'zod';
import { apiRequest } from '../services/apiClient';
import { tokenStore } from '../services/tokenStore';
import { useAuth } from '../context/AuthContext';
import { Gamepad2, ArrowRight, ArrowLeft, AlertCircle, Loader2, Lock, X } from 'lucide-react';
import type { components } from '../types/api';

const joinSchema = z.object({
  pin: z.string().length(6, 'Mã PIN gồm chính xác 6 chữ số').regex(/^\d+$/, 'Mã PIN chỉ chứa chữ số'),
  nickname: z.string().min(1, 'Vui lòng nhập biệt danh').max(20, 'Biệt danh tối đa 20 ký tự'),
});

export const JoinPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [pin, setPin] = useState(searchParams.get('pin') || '');
  const [nameMode, setNameMode] = useState<'account' | 'custom'>(user?.display_name ? 'account' : 'custom');
  const [nickname, setNickname] = useState('');
  const [errors, setErrors] = useState<{ pin?: string; nickname?: string; general?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [roomPassword, setRoomPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    const pinParam = searchParams.get('pin');
    if (pinParam) {
      setPin(pinParam);
    }
  }, [searchParams]);

  useEffect(() => {
    if (user?.display_name && !nickname) {
      setNameMode('account');
    }
  }, [user?.display_name]);

  const effectiveNickname =
    user?.display_name && nameMode === 'account' ? user.display_name.slice(0, 20) : nickname.trim();

  const attemptJoin = async (password?: string) => {
    if (submittingRef.current || isSubmitting) return;
    setErrors({});
    setPasswordError(null);

    const validation = joinSchema.safeParse({ pin: pin.trim(), nickname: effectiveNickname });
    if (!validation.success) {
      const fieldErrors: { pin?: string; nickname?: string } = {};
      validation.error.errors.forEach((err) => {
        if (err.path[0] === 'pin') fieldErrors.pin = err.message;
        if (err.path[0] === 'nickname') fieldErrors.nickname = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const response = await apiRequest<components['schemas']['JoinGameResponse']>('/api/v1/games/join', {
        method: 'POST',
        body: JSON.stringify({
          pin: pin.trim(),
          nickname: effectiveNickname,
          room_password: password ? password.trim() : undefined,
        }),
      });

      if (response.type === 'guest') {
        tokenStore.setGuestToken(response.token);
      } else {
        tokenStore.clearGuestToken();
      }

      setShowPasswordModal(false);
      navigate(`/play/${response.game_id}`, {
        state: {
          playerId: response.player_id,
          nickname: response.nickname,
          pin: pin.trim(),
        },
      });
    } catch (err: any) {
      const msg: string = err?.message || 'Không thể tham gia phòng. Kiểm tra lại mã PIN hoặc phòng đã kết thúc.';
      if (msg.toLowerCase().includes('mật khẩu')) {
        if (showPasswordModal) {
          setPasswordError(msg);
        } else {
          setShowPasswordModal(true);
          setRoomPassword('');
          setPasswordError(null);
        }
      } else {
        setErrors({ general: msg });
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await attemptJoin();
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomPassword.trim()) {
      setPasswordError('Vui lòng nhập mật khẩu phòng.');
      return;
    }
    await attemptJoin(roomPassword);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col justify-center items-center p-4 bg-slate-950 text-slate-100">
      <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-36 h-36 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-36 h-36 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors py-1 px-2 rounded-lg hover:bg-slate-800"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại</span>
          </button>
          <Link
            to="/"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-300 hover:text-white"
          >
            <img src="/vite.png" alt="QuizArena" className="w-7 h-7 rounded-lg" />
            <span
              className="font-bold text-2xl tracking-wide leading-none"
              style={{ fontFamily: "'Chiller', cursive" }}
            >
              QuizArena
            </span>
          </Link>
        </div>

        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-3 shadow-inner">
            <Gamepad2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">Vào Trận Đấu</h1>
          <p className="text-slate-400 text-xs mt-1">
            Nhập mã PIN hiển thị trên màn hình của Host để bắt đầu.
          </p>
        </div>

        {errors.general && (
          <div className="mb-5 p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-2.5 text-red-400 text-xs">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>{errors.general}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="join-pin" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
              Mã PIN (6 số)
            </label>
            <input
              id="join-pin"
              name="pin"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
              placeholder="123456"
              className={`w-full text-center text-2xl font-mono tracking-widest font-bold py-3 px-4 rounded-xl bg-slate-800/80 border text-cyan-300 placeholder-slate-600 focus:outline-none focus:ring-2 transition-all ${
                errors.pin
                  ? 'border-red-500 focus:ring-red-500/30'
                  : 'border-slate-700 focus:border-cyan-500 focus:ring-cyan-500/20'
              }`}
              disabled={isSubmitting}
            />
            {errors.pin && <p className="text-xs text-red-400 mt-1">{errors.pin}</p>}
          </div>

          {user?.display_name ? (
            <div className="space-y-2">
              <p className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                Tên hiển thị trong trận
              </p>
              <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-700 bg-slate-800/50 cursor-pointer">
                <input
                  type="radio"
                  name="joinNameMode"
                  checked={nameMode === 'account'}
                  onChange={() => setNameMode('account')}
                />
                <div className="text-xs">
                  <span className="font-semibold text-white">Dùng tên tài khoản: </span>
                  <span className="text-indigo-400 font-bold">{user.display_name}</span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-700 bg-slate-800/50 cursor-pointer">
                <input
                  type="radio"
                  name="joinNameMode"
                  className="mt-1"
                  checked={nameMode === 'custom'}
                  onChange={() => setNameMode('custom')}
                />
                <div className="flex-1">
                  <span className="text-xs font-semibold text-white">Tự đặt biệt danh</span>
                  <input
                    id="join-nickname"
                    name="nickname"
                    type="text"
                    value={nickname}
                    onFocus={() => setNameMode('custom')}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="VD: Siêu Trí Tuệ"
                    maxLength={20}
                    className={`mt-1.5 w-full text-center py-2 px-3 rounded-lg bg-slate-900 border text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 transition-all ${
                      errors.nickname
                        ? 'border-red-500 focus:ring-red-500/30'
                        : 'border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/20'
                    }`}
                    disabled={isSubmitting}
                  />
                </div>
              </label>
              {errors.nickname && <p className="text-xs text-red-400 mt-1">{errors.nickname}</p>}
            </div>
          ) : (
            <div>
              <label htmlFor="join-nickname" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1">
                Biệt danh của bạn
              </label>
              <input
                id="join-nickname"
                name="nickname"
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="VD: Siêu Trí Tuệ"
                maxLength={20}
                className={`w-full text-center py-2.5 px-4 rounded-xl bg-slate-800/80 border text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 transition-all ${
                  errors.nickname
                    ? 'border-red-500 focus:ring-red-500/30'
                    : 'border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/20'
                }`}
                disabled={isSubmitting}
              />
              {errors.nickname && <p className="text-xs text-red-400 mt-1">{errors.nickname}</p>}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-4 py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 active:opacity-90 text-white font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-600/25 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Đang kết nối...</span>
              </>
            ) : (
              <>
                <span>Tham Gia Ngay</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>
      </div>

      {/* Pop-up nhập mật khẩu phòng Private */}
      {showPasswordModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
          onClick={() => !isSubmitting && setShowPasswordModal(false)}
        >
          <form
            onSubmit={handlePasswordSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">Phòng cần mật khẩu</h2>
                  <p className="text-xs text-slate-400">PIN: {pin}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="password"
              autoFocus
              value={roomPassword}
              onChange={(e) => setRoomPassword(e.target.value)}
              placeholder="Nhập mật khẩu phòng..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />

            {passwordError && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg p-2.5">
                {passwordError}
              </p>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                disabled={isSubmitting}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold flex items-center gap-2 disabled:opacity-60"
              >
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Vào phòng</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
