import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, PlusCircle, Play, Shield, User, Sparkles, Gamepad2, Lock, Sun, Moon } from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isLight, setIsLight] = useState(() => localStorage.getItem('quizarena_theme') === 'light');

  useEffect(() => {
    const root = document.documentElement;
    if (isLight) {
      root.classList.add('light');
      localStorage.setItem('quizarena_theme', 'light');
    } else {
      root.classList.remove('light');
      localStorage.setItem('quizarena_theme', 'dark');
    }
  }, [isLight]);

  const isHostOrAdmin = Boolean(
    user?.roles?.some((r) => ['HOST', 'ADMIN'].includes(String(r).toUpperCase())),
  );
  const isAdmin = Boolean(
    user?.roles?.some((r) => String(r).toUpperCase() === 'ADMIN'),
  );

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 hover:opacity-90 transition-opacity">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-indigo-600/30">
              Q
            </div>
            <span className="font-extrabold text-lg text-white tracking-tight">QuizArena</span>
          </Link>

          <div className="flex items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => setIsLight((v) => !v)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition"
              title={isLight ? 'Chuyển sang Dark Mode' : 'Chuyển sang Light Mode'}
              aria-label="Chuyển đổi giao diện Sáng/Tối"
            >
              {isLight ? <Moon className="w-4 h-4 text-indigo-400" /> : <Sun className="w-4 h-4 text-amber-400" />}
            </button>
            <Link
              to="/join"
              className="p-2 sm:px-3 sm:py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-amber-600/20 hover:from-amber-500/30 hover:to-amber-600/30 text-amber-300 border border-amber-500/30 text-xs font-bold flex items-center gap-1.5 transition"
              title="Tham gia trận đấu bằng mã PIN"
            >
              <Gamepad2 className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Vào phòng đấu</span>
            </Link>

            <div className="hidden sm:flex items-center gap-2 text-sm text-slate-400 bg-slate-800/60 px-3 py-1.5 rounded-xl border border-slate-700/60">
              <User className="w-4 h-4 text-indigo-400" />
              <span className="font-medium text-slate-200">{user?.display_name || user?.email}</span>
            </div>

            {user?.roles?.includes('ADMIN') && (
              <Link
                to="/admin"
                className="px-2 py-1.5 text-xs font-bold rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30 transition flex items-center gap-1"
                title="Trang Quản trị Hệ thống"
              >
                <Shield className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden sm:inline">ADMIN PANEL</span>
                <span className="sm:hidden">ADMIN</span>
              </Link>
            )}

            <button
              onClick={handleLogout}
              className="p-2 sm:px-3 sm:py-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors flex items-center gap-2 text-sm"
              title="Đăng xuất"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Chào mừng trở lại, {user?.display_name || 'Host'}! 👋
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Quản lý bộ đề trắc nghiệm, tạo phòng thi đấu và xem báo cáo thống kê AI.
          </p>
        </div>

        {/* Action cards 2x2 trên máy tính, 1 cột trên mobile */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <Link to="/join" className="block bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-amber-500/50 transition-all group">
            <div className="w-12 h-12 rounded-xl bg-amber-600/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-4 group-hover:scale-105 transition-transform">
              <Gamepad2 className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-white mb-2">Tham Gia Trận Đấu</h2>
            <p className="text-slate-400 text-sm mb-4">
              Nhập mã PIN 6 số hoặc quét mã QR để tham gia phòng thi đấu của Host.
            </p>
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-amber-400 hover:text-amber-300">
              Nhập PIN tham gia &rarr;
            </span>
          </Link>

          {isHostOrAdmin ? (
            <Link to="/quizzes/new" className="block bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-indigo-500/50 transition-all group">
              <div className="w-12 h-12 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4 group-hover:scale-105 transition-transform">
                <PlusCircle className="w-6 h-6" />
              </div>
              <h2 className="text-lg font-bold text-white mb-2">Soạn Quiz Mới</h2>
              <p className="text-slate-400 text-sm mb-4">
                Tạo câu hỏi thủ công hoặc sử dụng AI để sinh câu hỏi từ chủ đề hoặc tài liệu.
              </p>
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-400 hover:text-indigo-300">
                Bắt đầu soạn câu hỏi &rarr;
              </span>
            </Link>
          ) : (
            <div className="relative bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 opacity-60 cursor-not-allowed select-none">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-500">
                  <Lock className="w-6 h-6" />
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 text-slate-400 border border-slate-700">
                  <Lock className="w-3 h-3" /> Cần quyền Host
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-300 mb-2">Soạn Quiz Mới</h2>
              <p className="text-slate-500 text-sm mb-4">
                Tạo câu hỏi thủ công hoặc sử dụng AI để sinh câu hỏi từ chủ đề hoặc tài liệu.
              </p>
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500">
                Đã khóa (Chưa có quyền Host)
              </span>
            </div>
          )}

          <Link to="/quizzes" className="block bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-emerald-500/50 transition-all group">
            <div className="w-12 h-12 rounded-xl bg-emerald-600/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4 group-hover:scale-105 transition-transform">
              <Play className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-white mb-2">Mở Phòng Đấu Live</h2>
            <p className="text-slate-400 text-sm mb-4">
              Khởi tạo phòng đấu thời gian thực với mã PIN và mã QR để người chơi tham gia.
            </p>
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-400 hover:text-emerald-300">
              Chọn Quiz để Host &rarr;
            </span>
          </Link>

          <Link to="/history" className="block bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-cyan-500/50 transition-all group">
            <div className="w-12 h-12 rounded-xl bg-cyan-600/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 mb-4 group-hover:scale-105 transition-transform">
              <Sparkles className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-white mb-2">Lịch Sử & Báo Cáo AI</h2>
            <p className="text-slate-400 text-sm mb-4">
              Xem nhận xét tự động theo chủ đề, phát hiện lỗ hổng kiến thức và câu hỏi bẫy.
            </p>
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-400 hover:text-cyan-300">
              Xem lịch sử trận đấu &rarr;
            </span>
          </Link>
        </div>

        {/* User Info & Security Status */}
        {isAdmin ? (
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <Shield className="w-5 h-5 text-indigo-400" />
              <h3 className="font-semibold text-white">Trạng Thái An Ninh Phiên Làm Việc</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
              <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/50">
                <span className="text-slate-400 block text-xs">Vị trí Access Token</span>
                <span className="font-mono text-emerald-400 font-medium">In-Memory Only (An Toàn)</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/50">
                <span className="text-slate-400 block text-xs">Cơ chế Refresh Token</span>
                <span className="font-mono text-indigo-400 font-medium">HttpOnly Cookie + Single-Flight</span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-800/50 border border-slate-700/50">
                <span className="text-slate-400 block text-xs">Vai trò hệ thống</span>
                <span className="font-mono text-cyan-400 font-medium">
                  {user?.roles?.join(', ') || 'PLAYER'}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <User className="w-5 h-5 text-cyan-400 shrink-0" />
              <span className="text-sm text-slate-300">Bạn đang là vai trò</span>
            </div>
            <span className="font-mono text-sm text-cyan-400 font-semibold">
              {user?.roles?.join(', ') || 'PLAYER'}
            </span>
          </div>
        )}
      </main>
    </div>
  );
};
