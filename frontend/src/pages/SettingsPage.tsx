import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, Mail, Moon, Sun, Settings, Check, AlertCircle, Type, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/apiClient';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  FONT_OPTIONS,
  applyFont,
  applyLanguage,
  getSavedFont,
  getSavedLanguage,
  type AppFont,
  type AppLanguage,
} from '../utils/preferences';

export const SettingsPage: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [isLight, setIsLight] = useState(() => localStorage.getItem('quizarena_theme') === 'light');
  const [selectedFont, setSelectedFont] = useState<AppFont>(() => getSavedFont());
  const [selectedLang, setSelectedLang] = useState<AppLanguage>(() => getSavedLanguage());
  const [emailReport, setEmailReport] = useState<boolean>(
    Boolean((user as { email_report_enabled?: boolean } | null)?.email_report_enabled),
  );
  const [reportLanguage, setReportLanguage] = useState<'vi' | 'en'>(
    (user as { report_language?: string } | null)?.report_language === 'en' ? 'en' : 'vi',
  );
  const [isSavingPref, setIsSavingPref] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const isGoogleAccount = localStorage.getItem('quizarena_auth_provider') === 'google';
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordFeedback(null);
    if (!oldPassword) {
      setPasswordFeedback({ type: 'error', text: 'Vui lòng nhập mật khẩu hiện tại.' });
      return;
    }
    if (newPassword.length < 8 || !/\d/.test(newPassword) || !/[A-Za-z]/.test(newPassword)) {
      setPasswordFeedback({
        type: 'error',
        text: 'Mật khẩu mới phải dài ít nhất 8 ký tự và có ít nhất 1 chữ cái và 1 chữ số.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordFeedback({ type: 'error', text: 'Xác nhận mật khẩu mới không khớp.' });
      return;
    }
    setIsChangingPassword(true);
    try {
      await apiRequest('/api/v1/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }),
      });
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordFeedback({ type: 'success', text: 'Đổi mật khẩu thành công!' });
    } catch (err: unknown) {
      setPasswordFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Đổi mật khẩu thất bại. Vui lòng kiểm tra mật khẩu hiện tại.',
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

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

  useEffect(() => {
    let active = true;
    apiRequest<{ email_report_enabled?: boolean; report_language?: string }>('/api/v1/auth/me')
      .then((me) => {
        if (!active) return;
        if (typeof me?.email_report_enabled === 'boolean') {
          setEmailReport(me.email_report_enabled);
        }
        if (me?.report_language === 'en' || me?.report_language === 'vi') {
          setReportLanguage(me.report_language);
        }
      })
      .catch(() => {
        if (active && user) {
          setEmailReport(Boolean((user as { email_report_enabled?: boolean }).email_report_enabled));
          setReportLanguage(
            (user as { report_language?: string }).report_language === 'en' ? 'en' : 'vi',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleChangeReportLanguage = async (nextLang: 'vi' | 'en') => {
    if (nextLang === reportLanguage) return;
    const prevLang = reportLanguage;
    setReportLanguage(nextLang);
    setIsSavingPref(true);
    setFeedback(null);
    try {
      await apiRequest('/api/v1/auth/me/preferences', {
        method: 'PATCH',
        body: JSON.stringify({ report_language: nextLang }),
      });
      setFeedback({
        type: 'success',
        text:
          nextLang === 'en'
            ? 'Đã chuyển ngôn ngữ đánh giá trong báo cáo AI sang Tiếng Anh (English).'
            : 'Đã chuyển ngôn ngữ đánh giá trong báo cáo AI sang Tiếng Việt.',
      });
    } catch (err: unknown) {
      setReportLanguage(prevLang);
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể lưu cài đặt. Vui lòng thử lại.',
      });
    } finally {
      setIsSavingPref(false);
    }
  };

  const handleToggleEmailReport = async () => {
    const nextValue = !emailReport;
    setEmailReport(nextValue);
    setIsSavingPref(true);
    setFeedback(null);
    try {
      await apiRequest('/api/v1/auth/me/preferences', {
        method: 'PATCH',
        body: JSON.stringify({ email_report_enabled: nextValue }),
      });
      setFeedback({
        type: 'success',
        text: nextValue
          ? 'Đã bật gửi báo cáo kết quả về email sau mỗi trận đấu.'
          : 'Đã tắt gửi báo cáo kết quả về email.',
      });
    } catch (err: unknown) {
      setEmailReport(!nextValue);
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không thể lưu cài đặt. Vui lòng thử lại.',
      });
    } finally {
      setIsSavingPref(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/dashboard"
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              title="Về Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2">
              <Settings className="w-5 h-5 text-indigo-400" />
              <h1 className="font-extrabold text-lg text-white">Cài đặt</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-sm flex items-center gap-2.5 ${
              feedback.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
            }`}
          >
            {feedback.type === 'success' ? (
              <Check className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Giao diện */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-white">Giao diện</h2>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center">
                {isLight ? (
                  <Sun className="w-5 h-5 text-amber-400" />
                ) : (
                  <Moon className="w-5 h-5 text-indigo-400" />
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Chế độ Sáng / Tối</p>
                <p className="text-xs text-slate-400">
                  Hiện tại: {isLight ? 'Chế độ Sáng (Light Mode)' : 'Chế độ Tối (Dark Mode)'}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isLight}
              onClick={() => setIsLight((v) => !v)}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                isLight ? 'bg-amber-500' : 'bg-indigo-600'
              }`}
              title={isLight ? 'Chuyển sang Dark Mode' : 'Chuyển sang Light Mode'}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition duration-200 ${
                  isLight ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Phông chữ */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center">
                <Type className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Phông chữ</p>
                <p className="text-xs text-slate-400">Chọn phông chữ hiển thị cho toàn bộ trang web</p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FONT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setSelectedFont(opt.value);
                    applyFont(opt.value);
                  }}
                  style={{ fontFamily: opt.cssFamily }}
                  className={`px-3.5 py-2.5 rounded-xl border text-left text-sm transition flex items-center justify-between gap-2 ${
                    selectedFont === opt.value
                      ? 'bg-indigo-500/15 border-indigo-500 text-indigo-300 font-semibold'
                      : 'bg-slate-800/50 border-slate-700 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span>
                    {opt.label}
                    {opt.note && (
                      <span className="ml-1.5 text-[11px] font-normal text-slate-400">
                        {opt.note}
                      </span>
                    )}
                  </span>
                  {selectedFont === opt.value && <Check className="w-4 h-4 shrink-0" />}
                </button>
              ))}
            </div>
          </div>

          {/* Ngôn ngữ (Language) */}
          <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center">
                <Globe className="w-5 h-5 text-emerald-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Ngôn ngữ (Language)</p>
                <p key={selectedLang} className="text-xs text-slate-400">
                  {selectedLang === 'vi' ? 'Hiện tại: Tiếng Việt (Mặc định)' : 'Current: English'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedLang('vi');
                  applyLanguage('vi');
                }}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition ${
                  selectedLang === 'vi'
                    ? 'bg-emerald-500/15 border-emerald-500 text-emerald-400'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600'
                }`}
              >
                Tiếng Việt (Mặc định)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedLang('en');
                  applyLanguage('en');
                }}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition ${
                  selectedLang === 'en'
                    ? 'bg-emerald-500/15 border-emerald-500 text-emerald-400'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600'
                }`}
              >
                English
              </button>
            </div>
          </div>
        </section>

        {/* Thông báo Email */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-white">Thông báo</h2>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center">
                <Mail className="w-5 h-5 text-cyan-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Gửi báo cáo về email sau mỗi trận đấu
                </p>
                <p className="text-xs text-slate-400">
                  Nhận bản tóm tắt kết quả về {user?.email} khi trận đấu kết thúc.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={emailReport}
              disabled={isSavingPref}
              onClick={handleToggleEmailReport}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 disabled:opacity-50 ${
                emailReport ? 'bg-emerald-500' : 'bg-slate-700'
              }`}
              title={emailReport ? 'Tắt gửi báo cáo email' : 'Bật gửi báo cáo email'}
            >
              <span
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition duration-200 ${
                  emailReport ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center">
                <Globe className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">
                  Ngôn ngữ đánh giá trong báo cáo AI
                </p>
                <p key={reportLanguage} className="text-xs text-slate-400">
                  {reportLanguage === 'en'
                    ? 'Đánh giá AI và email báo cáo sẽ dùng Tiếng Anh (English).'
                    : 'Đánh giá AI và email báo cáo sẽ dùng Tiếng Việt.'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isSavingPref}
                onClick={() => handleChangeReportLanguage('vi')}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition disabled:opacity-50 ${
                  reportLanguage === 'vi'
                    ? 'bg-indigo-500/15 border-indigo-500 text-indigo-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600'
                }`}
              >
                Tiếng Việt
              </button>
              <button
                type="button"
                disabled={isSavingPref}
                onClick={() => handleChangeReportLanguage('en')}
                className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition disabled:opacity-50 ${
                  reportLanguage === 'en'
                    ? 'bg-indigo-500/15 border-indigo-500 text-indigo-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-600'
                }`}
              >
                English
              </button>
            </div>
          </div>
        </section>

        {/* Tài khoản */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-white">Tài khoản</h2>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-white">{user?.display_name || user?.email}</p>
              <p className="text-xs text-slate-400">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="px-4 py-2.5 rounded-xl bg-rose-600/15 hover:bg-rose-600/25 text-rose-400 border border-rose-500/30 text-sm font-semibold flex items-center justify-center gap-2 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Đăng xuất</span>
            </button>
          </div>

          {!isGoogleAccount && (
          <form onSubmit={handleChangePassword} className="pt-4 border-t border-slate-800 space-y-3">
            <h3 className="text-sm font-semibold text-white">Đổi mật khẩu</h3>
            <p className="text-xs text-slate-400">
              Mật khẩu phải dài ít nhất 8 ký tự, bao gồm chữ cái và ít nhất 1 chữ số.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Mật khẩu hiện tại"
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Mật khẩu mới"
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Xác nhận mật khẩu mới"
                className="px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>
            {passwordFeedback && (
              <p
                className={`text-xs font-medium ${
                  passwordFeedback.type === 'success' ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {passwordFeedback.text}
              </p>
            )}
            <button
              type="submit"
              disabled={isChangingPassword}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-semibold transition"
            >
              {isChangingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
            </button>
          </form>
          )}
        </section>
      </main>

      <ConfirmModal
        isOpen={showLogoutConfirm}
        title="Đăng xuất"
        message="Bạn có chắc chắn muốn đăng xuất khỏi tài khoản QuizArena?"
        confirmLabel="Đăng xuất"
        cancelLabel="Hủy"
        variant="danger"
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </div>
  );
};
