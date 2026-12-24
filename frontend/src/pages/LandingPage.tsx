import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { Gamepad2, Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between py-2">
        <div className="flex items-center gap-3">
          <img src="/vite.svg" alt="QuizArena" className="w-12 h-12 rounded-xl shadow-lg shadow-indigo-600/30" />
          <span
            className="font-bold text-3xl sm:text-4xl text-white tracking-wide leading-none"
            style={{ fontFamily: "'Chiller', cursive" }}
          >
            QuizArena
          </span>
        </div>
        <Link
          to={isAuthenticated ? '/dashboard' : '/login'}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-sm font-semibold text-slate-200 transition-colors"
        >
          {isAuthenticated ? 'Vào Dashboard' : 'Đăng nhập Host'}
        </Link>
      </header>

      <main className="max-w-3xl w-full mx-auto my-auto py-12 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold mb-6">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Đấu trường Trí tuệ Thời gian thực</span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight mb-4">
          Thi đấu trực tuyến,{' '}
          <span className="bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
            tạo quiz bằng AI
          </span>
        </h1>
        <p className="text-slate-400 text-sm sm:text-base max-w-xl mx-auto mb-10">
          Tham gia phòng đấu ngay bằng mã PIN không cần tài khoản, hoặc đăng nhập để soạn bộ câu hỏi và tổ chức trận đấu trực tiếp.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto">
          <Link
            to="/join"
            className="p-6 rounded-2xl bg-gradient-to-br from-amber-500/15 to-orange-600/10 border border-amber-500/30 hover:border-amber-400/60 transition-all text-left group"
          >
            <div className="w-11 h-11 rounded-xl bg-amber-500/20 flex items-center justify-center text-amber-400 mb-3">
              <Gamepad2 className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-white mb-1 flex items-center justify-between">
              <span>Tham gia bằng Mã PIN</span>
              <ArrowRight className="w-4 h-4 text-amber-400 group-hover:translate-x-1 transition-transform" />
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Dành cho người chơi. Nhập mã PIN 6 số để vào phòng thi đấu ngay.
            </p>
          </Link>

          <Link
            to={isAuthenticated ? '/dashboard' : '/login'}
            className="p-6 rounded-2xl bg-gradient-to-br from-indigo-500/15 to-cyan-600/10 border border-indigo-500/30 hover:border-indigo-400/60 transition-all text-left group"
          >
            <div className="w-11 h-11 rounded-xl bg-indigo-500/20 flex items-center justify-center text-indigo-400 mb-3">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-white mb-1 flex items-center justify-between">
              <span>Dành cho Host</span>
              <ArrowRight className="w-4 h-4 text-indigo-400 group-hover:translate-x-1 transition-transform" />
            </h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Tạo quiz thủ công hoặc bằng AI, mở phòng đấu và xem báo cáo.
            </p>
          </Link>
        </div>
      </main>

      <footer className="text-center text-xs text-slate-600 py-2">
        QuizArena Platform
      </footer>
    </div>
  );
};
