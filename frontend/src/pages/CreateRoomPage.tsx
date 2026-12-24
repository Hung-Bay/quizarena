import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { ArrowLeft, FileQuestion, Globe, Loader2, Lock, PlusCircle, Search, X } from 'lucide-react';
import { apiRequest } from '../services/apiClient';
import type { components } from '../types/api';

type QuizItem = components['schemas']['QuizResponse'];

export const CreateRoomPage: React.FC = () => {
  const navigate = useNavigate();

  const [selectedQuiz, setSelectedQuiz] = useState<QuizItem | null>(null);
  const [visibility, setVisibility] = useState<'online' | 'private'>('online');
  const [roomName, setRoomName] = useState('');
  const [roomPassword, setRoomPassword] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'most_liked'>('newest');
  const pageSize = typeof window !== 'undefined' && window.innerWidth < 768 ? 6 : 12;
  const [visibleCount, setVisibleCount] = useState(pageSize);

  const { data: quizzes = [], isLoading } = useQuery<QuizItem[]>({
    queryKey: ['quizzes'],
    queryFn: () => apiRequest<QuizItem[]>('/api/v1/quizzes'),
  });

  const publishedQuizzes = quizzes.filter(
    (q) => q.status === 'published' && (q.question_count ?? 0) > 0,
  );

  const createGameMutation = useMutation({
    mutationFn: (payload: {
      quiz_id: string;
      room_name: string;
      visibility: 'online' | 'private';
      room_password?: string;
    }) =>
      apiRequest<components['schemas']['CreateGameResponse']>('/api/v1/games', {
        method: 'POST',
        body: JSON.stringify({
          quiz_id: payload.quiz_id,
          strategy_id: 'standard',
          room_name: payload.room_name,
          visibility: payload.visibility,
          room_password: payload.visibility === 'private' ? payload.room_password : undefined,
        }),
      }),
    onSuccess: (data) => {
      navigate(`/host/${data.game_id}`, { state: { pin: data.pin, gameId: data.game_id } });
    },
    onError: (err: unknown) => {
      setFormError(err instanceof Error ? err.message : 'Không thể tạo phòng đấu.');
    },
  });

  const openCreateModal = (quiz: QuizItem, mode: 'online' | 'private') => {
    setSelectedQuiz(quiz);
    setVisibility(mode);
    setRoomName(quiz.title);
    setRoomPassword('');
    setFormError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedQuiz) return;
    if (!roomName.trim()) {
      setFormError('Vui lòng nhập tên phòng.');
      return;
    }
    if (visibility === 'private' && !roomPassword.trim()) {
      setFormError('Phòng Private cần có mật khẩu.');
      return;
    }
    setFormError(null);
    createGameMutation.mutate({
      quiz_id: selectedQuiz.id,
      room_name: roomName.trim(),
      visibility,
      room_password: roomPassword.trim(),
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/lobby"
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              title="Quay lại phòng đấu"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-emerald-400" />
              <h1 className="font-extrabold text-lg text-white">Chọn Quiz Để Tạo Phòng</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
            <span className="text-sm">Đang tải bộ quiz của bạn...</span>
          </div>
        ) : publishedQuizzes.length === 0 ? (
          <div className="text-center py-20 bg-slate-900/50 border border-slate-800 rounded-3xl p-8">
            <p className="text-white font-bold text-lg mb-1">Chưa có bộ quiz nào đã xuất bản</p>
            <p className="text-slate-400 text-sm mb-5">
              Bạn cần có ít nhất 1 bộ quiz đã xuất bản (và có câu hỏi) để mở phòng đấu.
            </p>
            <Link
              to="/quizzes"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-bold"
            >
              Quản lý quiz
            </Link>
          </div>
        ) : (
          (() => {
            const q = searchQuery.trim().toLowerCase();
            const filtered = publishedQuizzes
              .filter(
                (item) =>
                  !q ||
                  item.title.toLowerCase().includes(q) ||
                  (item.description || '').toLowerCase().includes(q),
              )
              .slice()
              .sort((a, b) => {
                if (sortBy === 'most_liked') {
                  const la = (a as QuizItem & { likes_count?: number }).likes_count ?? 0;
                  const lb = (b as QuizItem & { likes_count?: number }).likes_count ?? 0;
                  return lb - la;
                }
                const ta = new Date(a.created_at || 0).getTime();
                const tb = new Date(b.created_at || 0).getTime();
                return sortBy === 'oldest' ? ta - tb : tb - ta;
              });
            const visible = filtered.slice(0, visibleCount);
            const hasMore = filtered.length > visibleCount;

            return (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setVisibleCount(pageSize);
                      }}
                      placeholder="Tìm kiếm bộ quiz để tạo phòng..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <select
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value as 'newest' | 'oldest' | 'most_liked');
                      setVisibleCount(pageSize);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="newest">Mới nhất</option>
                    <option value="oldest">Cũ nhất</option>
                    <option value="most_liked">Nhiều tim nhất</option>
                  </select>
                </div>

                {filtered.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-sm">
                    Không tìm thấy bộ quiz nào phù hợp với từ khóa &ldquo;{searchQuery}&rdquo;.
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {visible.map((quiz) => (
                        <div
                          key={quiz.id}
                          className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
                        >
                          <div>
                            <h2 className="text-base font-bold text-white line-clamp-1">{quiz.title}</h2>
                            <p className="text-xs text-slate-400 line-clamp-3 mt-1.5 min-h-[48px]">
                              {quiz.description || 'Chưa có mô tả chi tiết cho bộ câu hỏi này.'}
                            </p>
                            <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 rounded-lg">
                              <FileQuestion className="w-3.5 h-3.5" />
                              <span>{quiz.question_count ?? 0} câu hỏi</span>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-800">
                            <button
                              type="button"
                              onClick={() => openCreateModal(quiz, 'online')}
                              className="py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
                            >
                              <Globe className="w-3.5 h-3.5" />
                              <span>Mở Online</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openCreateModal(quiz, 'private')}
                              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition"
                            >
                              <Lock className="w-3.5 h-3.5 text-amber-400" />
                              <span>Mở Private</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {hasMore && (
                      <div className="flex justify-center pt-2">
                        <button
                          type="button"
                          onClick={() => setVisibleCount((prev) => prev + pageSize)}
                          className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold border border-slate-700 transition-colors"
                        >
                          Xem thêm ({filtered.length - visibleCount} bộ quiz còn lại)
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })()
        )}
      </main>

      {selectedQuiz && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
          onClick={() => !createGameMutation.isPending && setSelectedQuiz(null)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {visibility === 'online' ? 'Tạo phòng Online' : 'Tạo phòng Private'}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">{selectedQuiz.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedQuiz(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Tên phòng</label>
              <input
                type="text"
                maxLength={100}
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Nhập tên phòng đấu..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {visibility === 'private' && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Mật khẩu phòng
                </label>
                <input
                  type="password"
                  maxLength={64}
                  value={roomPassword}
                  onChange={(e) => setRoomPassword(e.target.value)}
                  placeholder="Nhập mật khẩu cho phòng private..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            )}

            {formError && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg p-2.5">
                {formError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedQuiz(null)}
                disabled={createGameMutation.isPending}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={createGameMutation.isPending}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold flex items-center gap-2 disabled:opacity-60"
              >
                {createGameMutation.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Tạo phòng</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
