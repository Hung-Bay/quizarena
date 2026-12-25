import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';
import { AiGenerateModal } from '../components/AiGenerateModal';
import { ConfirmModal } from '../components/ConfirmModal';
import {
  ArrowLeft,
  PlusCircle,
  Sparkles,
  Edit,
  Trash2,
  FileQuestion,
  Layers,
  AlertCircle,
  Loader2,
  PackageOpen,
  Globe,
  Plus,
  Check,
  X,
  Search,
  Heart,
} from 'lucide-react';
import type { components } from '../types/api';

type QuizItem = components['schemas']['QuizResponse'];

export const QuizListPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [isPublicModalOpen, setIsPublicModalOpen] = useState(false);
  const [quizToDelete, setQuizToDelete] = useState<QuizItem | null>(null);
  const [expandedPublicQuiz, setExpandedPublicQuiz] = useState<QuizItem | null>(null);
  const [mySearchQuery, setMySearchQuery] = useState('');
  const [mySortBy, setMySortBy] = useState<'newest' | 'oldest' | 'most_liked'>('newest');
  const pageSize = typeof window !== 'undefined' && window.innerWidth < 768 ? 6 : 12;
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [publicSearch, setPublicSearch] = useState('');
  const [cloningQuizId, setCloningQuizId] = useState<string | null>(null);
  const [clonedQuizIds, setClonedQuizIds] = useState<Set<string>>(new Set());
  const [publicError, setPublicError] = useState<string | null>(null);
  const [likesState, setLikesState] = useState<Record<string, { count: number; liked: boolean }>>({});

  const handleToggleLike = async (quizId: string, currentCount: number, currentLiked: boolean) => {
    try {
      const res = await apiRequest<{ likes_count: number; is_liked: boolean }>(
        `/api/v1/quizzes/${quizId}/like`,
        { method: 'POST' },
      );
      setLikesState((prev) => ({
        ...prev,
        [quizId]: { count: res.likes_count, liked: res.is_liked },
      }));
    } catch {
      setLikesState((prev) => ({
        ...prev,
        [quizId]: { count: currentCount, liked: currentLiked },
      }));
    }
  };
  const [actionError, setActionError] = useState<string | null>(null);

  const isHostOrAdmin = Boolean(
    user?.roles?.some((r) => ['HOST', 'ADMIN'].includes(String(r).toUpperCase())),
  );

  // Lấy danh sách Quiz
  const { data: quizzes, isLoading, error } = useQuery<QuizItem[]>({
    queryKey: ['quizzes'],
    queryFn: () => apiRequest<QuizItem[]>('/api/v1/quizzes'),
    enabled: isHostOrAdmin,
  });

  // Lấy danh sách Quiz Public từ các tài khoản khác
  const {
    data: publicQuizzes,
    isLoading: isLoadingPublic,
    error: publicLoadError,
  } = useQuery<QuizItem[]>({
    queryKey: ['public-quizzes'],
    queryFn: () => apiRequest<QuizItem[]>('/api/v1/quizzes/public?limit=50'),
    enabled: isPublicModalOpen,
  });

  const handleClonePublicQuiz = async (quizId: string) => {
    setCloningQuizId(quizId);
    setPublicError(null);
    try {
      await apiRequest(`/api/v1/quizzes/${quizId}/clone`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setClonedQuizIds((prev) => new Set(prev).add(quizId));
      await queryClient.invalidateQueries({ queryKey: ['quizzes'] });
    } catch (err: any) {
      setPublicError(err?.message || 'Không thể sao chép bộ Quiz này về thư viện.');
    } finally {
      setCloningQuizId(null);
    }
  };

  const filteredPublicQuizzes = (publicQuizzes || []).filter((q) => {
    if (user?.id && q.owner_id === user.id) return false;
    const kw = publicSearch.trim().toLowerCase();
    if (!kw) return true;
    return (
      q.title.toLowerCase().includes(kw) ||
      (q.description || '').toLowerCase().includes(kw)
    );
  });

  const deleteQuizMutation = useMutation({
    mutationFn: (quizId: string) =>
      apiRequest(`/api/v1/quizzes/${quizId}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['quizzes'] }),
    onError: (err: any) => {
      setActionError(err?.message || 'Không thể xóa bộ Quiz này.');
    },
  });

  const handleImportFromAi = async (
    questions: any[],
    quizTitle?: string,
    quizId?: string,
    unselectedQuestionIds?: string[]
  ) => {
    try {
      // Nếu worker đã tạo sẵn bản nháp Quiz với tiêu đề & mô tả do AI sinh, dùng luôn bản nháp đó
      if (quizId) {
        if (unselectedQuestionIds && unselectedQuestionIds.length > 0) {
          for (const qid of unselectedQuestionIds) {
            await apiRequest(`/api/v1/quizzes/${quizId}/questions/${qid}`, {
              method: 'DELETE',
            });
          }
        }
        await queryClient.invalidateQueries({ queryKey: ['quizzes'] });
        navigate(`/quizzes/${quizId}/edit`);
        return;
      }

      // Fallback nếu chưa có quizId
      const newQuiz = await apiRequest<components['schemas']['QuizDetailResponse']>('/api/v1/quizzes', {
        method: 'POST',
        body: JSON.stringify({
          title: quizTitle || 'Bộ Quiz Sinh Bằng AI',
          description: `Được tạo tự động bằng AI (${questions.length} câu hỏi).`,
          visibility: 'private',
        }),
      });

      // Thêm từng câu hỏi vào Quiz
      for (const q of questions) {
        await apiRequest(`/api/v1/quizzes/${newQuiz.id}/questions`, {
          method: 'POST',
          body: JSON.stringify({
            content: q.content,
            type: q.type,
            time_limit_s: q.time_limit_s,
            points: q.points,
            topic: q.topic,
            explanation: q.explanation,
            options: q.options,
          }),
        });
      }

      await queryClient.invalidateQueries({ queryKey: ['quizzes'] });
      navigate(`/quizzes/${newQuiz.id}/edit`);
    } catch (err: any) {
      setActionError(err?.message || 'Lỗi khi lưu bộ câu hỏi AI vào hệ thống.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 transition"
              title="Quay lại Trang chủ"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <Link to="/" className="flex items-center gap-3 hover:opacity-90 transition-opacity">
              <img src="/vite.png" alt="QuizArena" className="w-10 h-10 rounded-xl shadow-lg shadow-indigo-600/30" />
              <div>
                <span className="font-extrabold text-lg text-white tracking-tight">Thư Viện Quiz</span>
                <span className="hidden sm:inline-block ml-2 text-xs text-slate-400">
                  Quản lý & Soạn thảo
                </span>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <button
              disabled={!isHostOrAdmin}
              onClick={() => {
                if (!isHostOrAdmin) return;
                setPublicError(null);
                setIsPublicModalOpen(true);
              }}
              title={isHostOrAdmin ? 'Kho Quiz Public' : 'Cần quyền Host'}
              className={`py-2 px-3.5 rounded-xl bg-slate-800 text-white text-sm font-semibold flex items-center gap-2 border border-slate-700 transition-colors ${
                isHostOrAdmin ? 'hover:bg-slate-700' : 'opacity-40 cursor-not-allowed'
              }`}
            >
              <Globe className="w-4 h-4 text-emerald-400" />
              <span className="hidden sm:inline">Kho Quiz Public</span>
            </button>
            <button
              disabled={!isHostOrAdmin}
              onClick={() => {
                if (!isHostOrAdmin) return;
                setIsAiModalOpen(true);
              }}
              title={isHostOrAdmin ? 'Sinh bằng AI' : 'Cần quyền Host'}
              className={`py-2 px-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/20 transition-all ${
                isHostOrAdmin
                  ? 'hover:from-indigo-500 hover:to-cyan-500'
                  : 'opacity-40 cursor-not-allowed grayscale'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Sinh bằng AI</span>
            </button>
            {isHostOrAdmin ? (
              <Link
                to="/quizzes/new"
                title="Soạn mới"
                className="py-2 px-3 sm:px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold flex items-center gap-2 border border-slate-700 transition-colors"
              >
                <PlusCircle className="w-4 h-4 text-indigo-400" />
                <span className="hidden sm:inline">Soạn Mới</span>
              </Link>
            ) : (
              <button
                disabled
                title="Cần quyền Host"
                className="py-2 px-3 sm:px-3.5 rounded-xl bg-slate-800 text-white text-sm font-semibold flex items-center gap-2 border border-slate-700 opacity-40 cursor-not-allowed"
              >
                <PlusCircle className="w-4 h-4 text-slate-400" />
                <span className="hidden sm:inline">Soạn Mới</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {actionError && (
          <div className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-start justify-between text-red-400 text-sm">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{actionError}</span>
            </div>
            <button onClick={() => setActionError(null)} className="text-slate-400 hover:text-white">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}

        {!isHostOrAdmin || (error as { status?: number } | null)?.status === 403 ? (
          <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center text-amber-300 flex flex-col items-center gap-3 max-w-md mx-auto">
            <AlertCircle className="w-8 h-8 text-amber-400" />
            <p className="font-semibold">Bạn không có quyền để tạo quiz hoặc mở phòng đấu.</p>
            <Link
              to="/dashboard"
              className="mt-1 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium transition-colors"
            >
              Về Trang Chủ
            </Link>
          </div>
        ) : isLoading ? (
          <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-500" />
            <p className="text-sm">Đang tải danh sách Quiz...</p>
          </div>
        ) : error ? (
          <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 text-center text-red-400">
            Không thể tải danh sách Quiz. Vui lòng thử lại sau.
          </div>
        ) : !quizzes || quizzes.length === 0 ? (
          /* Empty state */
          <div className="py-20 flex flex-col items-center justify-center text-center max-w-md mx-auto">
            <div className="w-16 h-16 rounded-3xl bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-500 mb-4 shadow-inner">
              <PackageOpen className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-white mb-1">Trống không</h3>
            <p className="text-sm text-slate-400 mb-6">
              Chưa có bộ quiz nào. Bạn có thể tự soạn câu hỏi thủ công hoặc sử dụng Gemini AI để tạo tự động từ chủ đề hoặc tài liệu.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setIsAiModalOpen(true)}
                className="py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm flex items-center gap-2 shadow-lg shadow-indigo-600/25"
              >
                <Sparkles className="w-4 h-4" />
                Sinh bằng AI
              </button>
              <Link
                to="/quizzes/new"
                className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm border border-slate-700"
              >
                Tạo thủ công
              </Link>
            </div>
          </div>
        ) : (
          /* Quizzes Grid */
          (() => {
            const q = mySearchQuery.trim().toLowerCase();
            const filtered = quizzes
              .filter((item) =>
                !q ||
                item.title.toLowerCase().includes(q) ||
                (item.description || '').toLowerCase().includes(q),
              )
              .slice()
              .sort((a, b) => {
                if (mySortBy === 'most_liked') {
                  const la = (a as QuizItem & { likes_count?: number }).likes_count ?? 0;
                  const lb = (b as QuizItem & { likes_count?: number }).likes_count ?? 0;
                  return lb - la;
                }
                const ta = new Date(a.created_at || 0).getTime();
                const tb = new Date(b.created_at || 0).getTime();
                return mySortBy === 'oldest' ? ta - tb : tb - ta;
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
                      value={mySearchQuery}
                      onChange={(e) => {
                        setMySearchQuery(e.target.value);
                        setVisibleCount(pageSize);
                      }}
                      placeholder="Tìm kiếm bộ quiz của bạn..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                  <select
                    value={mySortBy}
                    onChange={(e) => {
                      setMySortBy(e.target.value as 'newest' | 'oldest' | 'most_liked');
                      setVisibleCount(pageSize);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-sm text-slate-200 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="newest">Mới nhất</option>
                    <option value="oldest">Cũ nhất</option>
                    <option value="most_liked">Nhiều tim nhất</option>
                  </select>
                </div>

                {filtered.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-sm">
                    Không tìm thấy bộ quiz nào phù hợp với từ khóa &ldquo;{mySearchQuery}&rdquo;.
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {visible.map((quiz) => {
                        const isPublished = quiz.status === 'published';
                        const likesCount = (quiz as QuizItem & { likes_count?: number }).likes_count ?? 0;

                        return (
                          <div
                            key={quiz.id}
                            className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-3xl p-6 flex flex-col justify-between transition-all group shadow-lg"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-3">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide uppercase border ${
                                    isPublished
                                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                      : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                                  }`}
                                >
                                  {isPublished ? 'Đã Xuất Bản' : 'Bản Nháp'}
                                </span>
                                <span className="text-xs text-slate-500 flex items-center gap-1 font-mono">
                                  <Layers className="w-3.5 h-3.5" />
                                  v{quiz.version}
                                </span>
                              </div>

                              <h3 className="text-lg font-bold text-white mb-1.5 group-hover:text-indigo-400 transition-colors line-clamp-1">
                                {quiz.title}
                              </h3>
                              <p className="text-xs text-slate-400 line-clamp-2 mb-4 min-h-[32px]">
                                {quiz.description || 'Chưa có mô tả chi tiết cho bộ câu hỏi này.'}
                              </p>

                              <div className="flex items-center flex-wrap gap-3 text-xs text-slate-400 mb-6 py-2 px-3 rounded-xl bg-slate-800/40 border border-slate-700/40">
                                <span className="flex items-center gap-1.5 font-medium text-slate-300">
                                  <FileQuestion className="w-4 h-4 text-indigo-400" />
                                  {quiz.question_count || 0} câu hỏi
                                </span>
                                <span className="text-slate-600">•</span>
                                <span className="capitalize">{quiz.visibility}</span>
                                {quiz.visibility === 'public' && (
                                  <>
                                    <span className="text-slate-600">•</span>
                                    <span className="inline-flex items-center gap-1 text-rose-400 font-semibold">
                                      <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
                                      {likesCount}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between gap-2">
                              <Link
                                to={`/quizzes/${quiz.id}/edit`}
                                className="py-2 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                              >
                                <Edit className="w-3.5 h-3.5 text-indigo-400" />
                                <span>Xem / Sửa</span>
                              </Link>

                              <button
                                onClick={() => setQuizToDelete(quiz)}
                                disabled={deleteQuizMutation.isPending && deleteQuizMutation.variables === quiz.id}
                                className="p-2 rounded-xl bg-slate-800 hover:bg-red-600/20 text-slate-400 hover:text-red-400 transition-colors disabled:opacity-50"
                                title="Xóa bộ quiz"
                              >
                                {deleteQuizMutation.isPending && deleteQuizMutation.variables === quiz.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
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

      {/* AI Generate Modal */}
      <AiGenerateModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
        onImportQuestions={handleImportFromAi}
      />

      {/* Public Quizzes Modal */}
      {isPublicModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-3xl max-h-[85vh] bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Kho Quiz Public</h2>
                  <p className="text-xs text-slate-400">
                    Các bộ Quiz công khai từ người dùng khác. Bấm + để thêm về thư viện của bạn.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsPublicModalOpen(false)}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search bar */}
            <div className="pt-4">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={publicSearch}
                  onChange={(e) => setPublicSearch(e.target.value)}
                  placeholder="Tìm theo tên hoặc mô tả bộ quiz..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-800/70 border border-slate-700 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto py-4 space-y-3">
              {publicError && (
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center gap-2 text-red-400 text-xs">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{publicError}</span>
                </div>
              )}

              {isLoadingPublic ? (
                <div className="py-14 flex flex-col items-center justify-center text-slate-400 gap-2">
                  <Loader2 className="w-7 h-7 animate-spin text-emerald-400" />
                  <p className="text-xs">Đang tải danh sách Quiz Public...</p>
                </div>
              ) : publicLoadError ? (
                <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/20 text-center text-red-400 text-sm">
                  Không thể tải danh sách Quiz Public.
                </div>
              ) : filteredPublicQuizzes.length === 0 ? (
                <div className="py-14 flex flex-col items-center justify-center text-center text-slate-400">
                  <PackageOpen className="w-10 h-10 text-slate-600 mb-2" />
                  <p className="text-sm font-medium text-slate-300">Chưa có bộ Quiz Public nào khác</p>
                </div>
              ) : (
                filteredPublicQuizzes.map((pq) => {
                  const isCloning = cloningQuizId === pq.id;
                  const isCloned = clonedQuizIds.has(pq.id);
                  return (
                    <div
                      key={pq.id}
                      className="p-4 rounded-2xl bg-slate-800/50 border border-slate-700/70 hover:border-slate-600 flex items-center justify-between gap-4 transition-all"
                    >
                      <div
                        className="min-w-0 flex-1 cursor-pointer"
                        onClick={() => setExpandedPublicQuiz(pq)}
                        title="Bấm để xem đầy đủ tên và mô tả"
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-bold text-white text-sm truncate hover:text-indigo-400 transition-colors">{pq.title}</h3>
                          <span className="px-2 py-0.5 text-[10px] rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold flex-shrink-0">
                            {pq.question_count || 0} câu
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 line-clamp-2">
                          {pq.description || 'Không có mô tả chi tiết.'}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        {(() => {
                          const pqAny = pq as QuizItem & { likes_count?: number; is_liked?: boolean };
                          const st = likesState[pq.id];
                          const count = st ? st.count : (pqAny.likes_count ?? 0);
                          const liked = st ? st.liked : Boolean(pqAny.is_liked);
                          return (
                            <button
                              type="button"
                              onClick={() => handleToggleLike(pq.id, count, liked)}
                              title="Thích bộ quiz này"
                              className={`h-10 px-2.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold border transition-all ${
                                liked
                                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-500'
                                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-rose-500/40 hover:text-rose-500'
                              }`}
                            >
                              <Heart className={`w-4 h-4 ${liked ? 'fill-rose-500 text-rose-500' : ''}`} />
                              <span>{count}</span>
                            </button>
                          );
                        })()}

                        <button
                          type="button"
                          onClick={() => handleClonePublicQuiz(pq.id)}
                          disabled={isCloning || isCloned}
                          title={isCloned ? 'Đã thêm vào thư viện của bạn' : 'Thêm về thư viện của tôi'}
                          className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${
                            isCloned
                              ? 'bg-emerald-600/20 border border-emerald-500/40 text-emerald-400 cursor-default'
                              : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/25 disabled:opacity-50'
                          }`}
                        >
                          {isCloning ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : isCloned ? (
                            <Check className="w-4 h-4" />
                          ) : (
                            <Plus className="w-5 h-5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(quizToDelete)}
        title="Xóa bộ quiz"
        message={
          quizToDelete
            ? `Xóa bộ quiz "${quizToDelete.title}"? Nếu bộ quiz này đã có dữ liệu trận đấu, bạn sẽ không thể tạo trận mới từ bộ quiz này nữa, nhưng lịch sử và báo cáo của các trận đã diễn ra vẫn được giữ lại.`
            : ''
        }
        confirmLabel="Xóa"
        cancelLabel="Hủy"
        variant="danger"
        isLoading={Boolean(quizToDelete && deleteQuizMutation.isPending && deleteQuizMutation.variables === quizToDelete.id)}
        onConfirm={() => {
          if (quizToDelete) {
            deleteQuizMutation.mutate(quizToDelete.id, {
              onSettled: () => setQuizToDelete(null),
            });
          }
        }}
        onCancel={() => setQuizToDelete(null)}
      />

      {expandedPublicQuiz && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          onClick={() => setExpandedPublicQuiz(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5 min-w-0">
                <h3 className="text-lg font-extrabold text-white break-words">
                  {expandedPublicQuiz.title}
                </h3>
                <span className="inline-block px-2.5 py-0.5 text-xs rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                  {expandedPublicQuiz.question_count || 0} câu
                </span>
              </div>
              <button
                type="button"
                onClick={() => setExpandedPublicQuiz(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 shrink-0"
                aria-label="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed break-words">
              {expandedPublicQuiz.description || 'Không có mô tả chi tiết.'}
            </p>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setExpandedPublicQuiz(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-semibold border border-slate-700"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
