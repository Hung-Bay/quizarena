import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { applyFont, applyLanguage, getSavedFont, getSavedLanguage } from './utils/preferences';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { JoinPage } from './pages/JoinPage';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/LandingPage';

const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const QuizListPage = lazy(() => import('./pages/QuizListPage').then((m) => ({ default: m.QuizListPage })));
const QuizEditorPage = lazy(() => import('./pages/QuizEditorPage').then((m) => ({ default: m.QuizEditorPage })));
const HostGamePage = lazy(() => import('./pages/HostGamePage').then((m) => ({ default: m.HostGamePage })));
const PlayerGamePage = lazy(() => import('./pages/PlayerGamePage').then((m) => ({ default: m.PlayerGamePage })));
const AdminPage = lazy(() => import('./pages/AdminPage').then((m) => ({ default: m.AdminPage })));
const GameReportPage = lazy(() => import('./pages/GameReportPage').then((m) => ({ default: m.GameReportPage })));
const HistoryPage = lazy(() => import('./pages/HistoryPage').then((m) => ({ default: m.HistoryPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const LobbyPage = lazy(() => import('./pages/LobbyPage').then((m) => ({ default: m.LobbyPage })));
const CreateRoomPage = lazy(() => import('./pages/CreateRoomPage').then((m) => ({ default: m.CreateRoomPage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export const App: React.FC = () => {
  useEffect(() => {
    const savedTheme = localStorage.getItem('quizarena_theme');
    document.documentElement.classList.toggle('light', savedTheme === 'light');
    applyFont(getSavedFont());
    applyLanguage(getSavedLanguage());
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Suspense
            fallback={
              <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
                Đang tải...
              </div>
            }
          >
            <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/join" element={<JoinPage />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/lobby"
              element={
                <ProtectedRoute>
                  <LobbyPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/games/create"
              element={
                <ProtectedRoute>
                  <CreateRoomPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/quizzes"
              element={
                <ProtectedRoute>
                  <QuizListPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/quizzes/new"
              element={
                <ProtectedRoute>
                  <QuizEditorPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/quizzes/:id/edit"
              element={
                <ProtectedRoute>
                  <QuizEditorPage />
                </ProtectedRoute>
              }
            />

            {/* Live Game Engine Routes */}
            <Route path="/play/:gameId" element={<PlayerGamePage />} />
            <Route path="/games/:gameId/play" element={<PlayerGamePage />} />

            {/* Post-game AI Report & Feedback */}
            <Route
              path="/games/:gameId/report"
              element={
                <ProtectedRoute>
                  <GameReportPage />
                </ProtectedRoute>
              }
            />

            {/* Match History */}
            <Route
              path="/history"
              element={
                <ProtectedRoute>
                  <HistoryPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/me/games"
              element={
                <ProtectedRoute>
                  <HistoryPage />
                </ProtectedRoute>
              }
            />

            <Route
              path="/host/:gameId"
              element={
                <ProtectedRoute>
                  <HostGamePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/games/:gameId/host"
              element={
                <ProtectedRoute>
                  <HostGamePage />
                </ProtectedRoute>
              }
            />

            {/* Admin Management & Dashboard */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRoles={['ADMIN']}>
                  <AdminPage />
                </ProtectedRoute>
              }
            />

            {/* Landing & 404 fallback */}
            <Route path="/" element={<LandingPage />} />
            <Route
              path="*"
              element={
                <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 text-center">
                  <h1 className="text-5xl font-black text-indigo-400 mb-2">404</h1>
                  <p className="text-slate-400 mb-6">Trang bạn tìm không tồn tại.</p>
                  <a
                    href="/"
                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors"
                  >
                    Về Trang Chủ
                  </a>
                </main>
              }
            />
          </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
