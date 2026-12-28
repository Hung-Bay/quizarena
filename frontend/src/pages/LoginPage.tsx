import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import { LogIn, Sparkles, ArrowRight, ArrowLeft, AlertCircle, Loader2, MailCheck, Eye, EyeOff } from 'lucide-react';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: { client_id: string; callback: (res: { credential: string }) => void }) => void;
          renderButton: (el: HTMLElement, options: Record<string, unknown>) => void;
        };
      };
    };
  }
}

const loginSchema = z.object({
  email: z.string().email('Email không đúng định dạng'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

export const LoginPage: React.FC = () => {
  const { login, verifyOtp, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const initialOtpChallenge =
    (location.state as { otpChallenge?: { challengeId: string; maskedEmail: string } } | null)
      ?.otpChallenge ?? null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpChallenge, setOtpChallenge] = useState<{ challengeId: string; maskedEmail: string } | null>(
    initialOtpChallenge,
  );
  const [otpCode, setOtpCode] = useState('');
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(300);
  const [errors, setErrors] = useState<{ email?: string; password?: string; general?: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const googleBtnRef = useRef<HTMLDivElement>(null);

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/dashboard';
  const googleClientId = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_GOOGLE_CLIENT_ID;

  useEffect(() => {
    if (!otpChallenge) return;
    setOtpSecondsLeft(300);
    const timer = setInterval(() => {
      setOtpSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpChallenge]);

  useEffect(() => {
    if (!googleClientId || otpChallenge || !googleBtnRef.current) return;
    const initGoogle = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return false;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (res: { credential: string }) => {
          setErrors({});
          setIsSubmitting(true);
          try {
            await loginWithGoogle(res.credential);
            navigate(from, { replace: true });
          } catch (err: any) {
            setErrors({ general: err?.message || 'Đăng nhập Google thất bại.' });
          } finally {
            setIsSubmitting(false);
          }
        },
      });
      googleBtnRef.current.innerHTML = '';
      const parentWidth = googleBtnRef.current.parentElement?.clientWidth || 300;
      const btnWidth = Math.min(320, Math.max(220, parentWidth - 8));
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'filled_black',
        size: 'large',
        width: btnWidth,
        text: 'signin_with',
        locale: 'vi',
      });
      return true;
    };

    if (!initGoogle()) {
      if (!document.querySelector('script[src="https://accounts.google.com/gsi/client"]')) {
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      const timer = setInterval(() => {
        if (initGoogle()) clearInterval(timer);
      }, 300);
      return () => clearInterval(timer);
    }
  }, [googleClientId, otpChallenge, loginWithGoogle, navigate, from]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current || isSubmitting) return;
    setErrors({});

    const validation = loginSchema.safeParse({ email, password });
    if (!validation.success) {
      const fieldErrors: { email?: string; password?: string } = {};
      validation.error.errors.forEach((err) => {
        if (err.path[0] === 'email') fieldErrors.email = err.message;
        if (err.path[0] === 'password') fieldErrors.password = err.message;
      });
      setErrors(fieldErrors);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    try {
      const res = await login(email, password);
      if (res.requiresOtp) {
        setOtpChallenge({ challengeId: res.challengeId, maskedEmail: res.maskedEmail });
        setOtpCode('');
      } else {
        navigate(from, { replace: true });
      }
    } catch (err: any) {
      setErrors({
        general: err?.message || 'Đăng nhập không thành công. Vui lòng kiểm tra lại thông tin.',
      });
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpChallenge) return;
    setErrors({});
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setErrors({ general: 'Vui lòng nhập đủ 6 chữ số xác nhận.' });
      return;
    }
    setIsSubmitting(true);
    try {
      await verifyOtp(otpChallenge.challengeId, otpCode.trim());
      navigate(from, { replace: true });
    } catch (err: any) {
      setErrors({ general: err?.message || 'Mã xác nhận không đúng hoặc đã hết hạn.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-950 text-slate-100">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl relative overflow-hidden">
        {/* Glow decoration */}
        <div className="absolute -top-20 -right-20 w-44 h-44 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-44 h-44 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center justify-between mb-4">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors py-1 px-2.5 rounded-lg hover:bg-slate-800"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Về trang chủ</span>
          </Link>
          <img src="/vite.png" alt="QuizArena" className="w-8 h-8 rounded-lg shadow-md shadow-indigo-600/30" />
        </div>

        {/* Brand header */}
        <div className="flex items-center gap-2 mb-2 text-indigo-400 font-bold tracking-wider text-sm uppercase">
          <Sparkles className="w-4 h-4" />
          <span>QuizArena Platform</span>
        </div>
        <h1 className="text-3xl font-extrabold text-white tracking-tight mb-2">Đăng Nhập Host</h1>
        <p className="text-slate-400 text-sm mb-6">
          Đăng nhập để tạo, quản lý câu hỏi và điều khiển các trận đấu trực tuyến.
        </p>

        {errors.general && (
          <div className="mb-6 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-3 text-red-400 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span>{errors.general}</span>
          </div>
        )}

        {otpChallenge ? (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-200 text-sm flex items-start gap-2.5">
              <MailCheck className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
              <span>
                Mã xác nhận 6 số đã được gửi tới <strong>{otpChallenge.maskedEmail}</strong>.{' '}
                {otpSecondsLeft > 0 ? (
                  <span className="text-indigo-300 font-mono">
                    (Hết hạn sau {Math.floor(otpSecondsLeft / 60)}:{String(otpSecondsLeft % 60).padStart(2, '0')})
                  </span>
                ) : (
                  <span className="text-red-400 font-semibold">(Mã đã hết hạn, vui lòng đăng nhập lại)</span>
                )}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
                Mã xác nhận (6 số)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="w-full px-4 py-3 text-center text-2xl font-mono tracking-[0.4em] rounded-xl bg-slate-800/80 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:border-indigo-500 focus:ring-indigo-500/20"
                autoFocus
                disabled={isSubmitting}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || otpCode.length !== 6}
              className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-600/25 disabled:opacity-50"
            >
              {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <MailCheck className="w-5 h-5" />}
              <span>{isSubmitting ? 'Đang xác nhận...' : 'Xác nhận đăng nhập'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOtpChallenge(null);
                setErrors({});
              }}
              className="w-full py-2 text-xs text-slate-400 hover:text-white transition-colors"
            >
              ← Quay lại đăng nhập
            </button>
          </form>
        ) : (
        <>
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Email
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="host@example.com"
              className={`w-full px-4 py-2.5 rounded-xl bg-slate-800/80 border text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 transition-all ${
                errors.email
                  ? 'border-red-500 focus:ring-red-500/30'
                  : 'border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/20'
              }`}
              autoComplete="email"
              disabled={isSubmitting}
            />
            {errors.email && <p className="text-xs text-red-400 mt-1">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-1.5">
              Mật khẩu
            </label>
            <div className="relative">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className={`w-full px-4 py-2.5 pr-11 rounded-xl bg-slate-800/80 border text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 transition-all ${
                  errors.password
                    ? 'border-red-500 focus:ring-red-500/30'
                    : 'border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/20'
                }`}
                autoComplete="current-password"
                disabled={isSubmitting}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-1 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 min-w-[44px] min-h-[44px] flex items-center justify-center"
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && <p className="text-xs text-red-400 mt-1">{errors.password}</p>}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white font-medium flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-600/25 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Đang xác thực...</span>
              </>
            ) : (
              <>
                <LogIn className="w-5 h-5" />
                <span>Đăng nhập</span>
              </>
            )}
          </button>
        </form>

        {googleClientId && (
          <div className="mt-4">
            <div className="relative my-3">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-800"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-slate-900 px-2 text-slate-500 font-semibold">hoặc đăng nhập nhanh</span>
              </div>
            </div>
            <div ref={googleBtnRef} className="flex justify-center min-h-[44px]" />
          </div>
        )}
        </>
        )}

        <div className="mt-6 pt-6 border-t border-slate-800/80 flex flex-col gap-3 text-center text-sm">
          <p className="text-slate-400">
            Chưa có tài khoản Host?{' '}
            <Link to="/register" className="text-indigo-400 hover:text-indigo-300 font-medium">
              Đăng ký ngay
            </Link>
          </p>

          <div className="relative my-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-800"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-slate-900 px-2 text-slate-500 font-semibold">hoặc</span>
            </div>
          </div>

          <Link
            to="/join"
            className="inline-flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700/80 text-cyan-400 text-sm font-medium transition-colors border border-slate-700"
          >
            <span>Tham gia trận đấu bằng mã PIN</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};
