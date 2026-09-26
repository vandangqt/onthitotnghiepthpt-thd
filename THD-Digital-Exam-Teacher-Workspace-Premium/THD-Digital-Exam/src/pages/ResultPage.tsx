import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Trophy,
  CheckCircle2,
  XCircle,
  Clock,
  RotateCcw,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Award,
  BookOpen,
  Share2,
  Printer,
  Sparkles,
} from 'lucide-react';
import { Exam, ExamResult, Question } from '../types/exam';
import { MathText } from '../components/MathText';
import { formatVietnameseTitle } from '../utils/examUtils';

interface ResultPageProps {
  exam: Exam;
  result: ExamResult;
  onRetakeExam: () => void;
  onBackToHome: () => void;
}

export const ResultPage: React.FC<ResultPageProps> = ({
  exam,
  result,
  onRetakeExam,
  onBackToHome,
}) => {
  const [filterPart, setFilterPart] = useState<'all' | 1 | 2 | 3>('all');
  const [expandedExplanations, setExpandedExplanations] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // Fire celebratory confetti if score >= 7.0
    if (result.totalScore >= 7.0) {
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
        });
      } catch (e) {
        console.error(e);
      }
    }
  }, [result.totalScore]);

  const toggleExplanation = (questionId: string) => {
    setExpandedExplanations((prev) => ({
      ...prev,
      [questionId]: !prev[questionId],
    }));
  };

  const expandAll = () => {
    const all: Record<string, boolean> = {};
    exam.questions.forEach((q) => {
      all[q.id] = true;
    });
    setExpandedExplanations(all);
  };

  const collapseAll = () => {
    setExpandedExplanations({});
  };

  const filteredQuestions = exam.questions.filter((q) => {
    if (filterPart === 'all') return true;
    return q.section === filterPart;
  });

  // Calculate score rating
  const getRating = (score: number) => {
    if (score >= 9.0) return { label: 'Xuất sắc', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' };
    if (score >= 8.0) return { label: 'Giỏi', color: 'text-blue-700 bg-blue-50 border-blue-200' };
    if (score >= 6.5) return { label: 'Khá', color: 'text-indigo-700 bg-indigo-50 border-indigo-200' };
    if (score >= 5.0) return { label: 'Trung bình', color: 'text-amber-700 bg-amber-50 border-amber-200' };
    return { label: 'Cần ôn luyện thêm', color: 'text-rose-700 bg-rose-50 border-rose-200' };
  };

  const rating = getRating(result.totalScore);

  const formatSeconds = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m} phút ${sec} giây`;
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Navigation Bar */}
        <div className="flex items-center justify-between">
          <button
            onClick={onBackToHome}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-blue-600 bg-white border border-slate-200 rounded-xl transition cursor-pointer shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Về trang chủ</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>In kết quả</span>
            </button>
            <button
              onClick={onRetakeExam}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition cursor-pointer shadow-xs"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Làm lại đề này</span>
            </button>
          </div>
        </div>

        {/* 1. Score Summary Banner */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-6 sm:p-10 relative">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-6 relative z-10 text-center sm:text-left">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-medium text-blue-200 mb-2">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Kết quả bài thi chính thức</span>
                </div>
                <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-white">
                  {formatVietnameseTitle(result.examTitle)}
                </h1>
                <p className="text-xs sm:text-sm text-blue-200 mt-1">
                  Thí sinh: <strong>{result.studentName}</strong> • SBD: <strong>{result.sbd}</strong> • Thời gian nộp: {result.submittedAt}
                </p>
              </div>

              {/* Total Score Circle */}
              <div className="flex flex-col items-center shrink-0">
                <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-white/10 backdrop-blur-md border-4 border-amber-400/80 flex flex-col items-center justify-center shadow-2xl">
                  <span className="text-3xl sm:text-4xl font-black text-amber-300 tracking-tight">
                    {result.totalScore.toFixed(2)}
                  </span>
                  <span className="text-[11px] font-semibold text-white/80">
                    Thang điểm 10
                  </span>
                </div>
                <span className={`mt-2 text-xs font-semibold px-3 py-1 rounded-full border ${rating.color}`}>
                  Xếp loại: {rating.label}
                </span>
              </div>
            </div>
          </div>

          {/* Section Breakdown Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-100 bg-slate-50/50 p-4 sm:p-6 text-center">
            {/* Section 1 */}
            <div className="p-3">
              <span className="text-xs font-semibold text-slate-500 block">
                Phần I: Trắc nghiệm
              </span>
              <div className="text-xl font-extrabold text-blue-600 mt-1">
                {result.section1Score.toFixed(2)} / 3.00 đ
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Đúng {result.section1CorrectCount} / 12 câu
              </p>
            </div>

            {/* Section 2 */}
            <div className="p-3">
              <span className="text-xs font-semibold text-slate-500 block">
                Phần II: Đúng / Sai
              </span>
              <div className="text-xl font-extrabold text-indigo-600 mt-1">
                {result.section2Score.toFixed(2)} / 4.00 đ
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Đúng {result.section2CorrectItemsCount} / 16 ý
              </p>
            </div>

            {/* Section 3 */}
            <div className="p-3">
              <span className="text-xs font-semibold text-slate-500 block">
                Phần III: Trả lời ngắn
              </span>
              <div className="text-xl font-extrabold text-emerald-600 mt-1">
                {result.section3Score.toFixed(2)} / 3.00 đ
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Đúng {result.section3CorrectCount} / 6 câu
              </p>
            </div>

            {/* Time spent */}
            <div className="p-3">
              <span className="text-xs font-semibold text-slate-500 block">
                Thời gian làm bài
              </span>
              <div className="text-xl font-extrabold text-slate-800 mt-1 flex items-center justify-center gap-1.5">
                <Clock className="w-5 h-5 text-blue-500" />
                <span>{formatSeconds(result.timeSpentSeconds)}</span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Thời lượng tối đa: {exam.durationMinutes} phút
              </p>
            </div>
          </div>
        </div>

        {/* 2. Detailed Solutions and Question Review */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-600" />
                <span>Chi tiết đáp án & lời giải từng câu</span>
              </h2>
              <p className="text-xs text-slate-500">
                Đối chiếu câu trả lời của bạn với đáp án chuẩn và lời giải phương pháp
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={expandAll}
                className="text-xs font-semibold px-2.5 py-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                Mở tất cả lời giải
              </button>
              <button
                onClick={collapseAll}
                className="text-xs font-semibold px-2.5 py-1.5 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                Thu gọn
              </button>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex gap-2 text-xs">
            <button
              onClick={() => setFilterPart('all')}
              className={`px-3 py-1.5 rounded-xl font-semibold transition cursor-pointer ${
                filterPart === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Tất cả 22 câu
            </button>
            <button
              onClick={() => setFilterPart(1)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition cursor-pointer ${
                filterPart === 1
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Phần I: Trắc nghiệm (1 - 12)
            </button>
            <button
              onClick={() => setFilterPart(2)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition cursor-pointer ${
                filterPart === 2
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Phần II: Đúng / Sai (13 - 16)
            </button>
            <button
              onClick={() => setFilterPart(3)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition cursor-pointer ${
                filterPart === 3
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              Phần III: Trả lời ngắn (17 - 22)
            </button>
          </div>

          {/* Questions List */}
          <div className="space-y-4">
            {filteredQuestions.map((q) => {
              const studentAns = result.studentAnswers[q.id];
              const isExpanded = expandedExplanations[q.id] ?? false;

              // Check correctness
              let isFullyCorrect = false;
              let hasAnswered = false;

              if (q.section === 1) {
                hasAnswered = !!studentAns?.selectedOption;
                isFullyCorrect = studentAns?.selectedOption === q.correctOption;
              } else if (q.section === 2 && q.statements) {
                hasAnswered =
                  studentAns?.statements !== undefined &&
                  Object.keys(studentAns.statements).length > 0;
                isFullyCorrect = q.statements.every(
                  (st) => studentAns?.statements?.[st.id] === st.correctAnswer
                );
              } else if (q.section === 3 && q.correctShortAnswer) {
                const userVal = (studentAns?.shortAnswer || '').trim().toLowerCase().replace(',', '.');
                hasAnswered = userVal.length > 0;
                const accepted = [
                  q.correctShortAnswer.toLowerCase().replace(',', '.'),
                  ...(q.acceptedAnswers || []).map((a) => a.toLowerCase().replace(',', '.')),
                ];
                isFullyCorrect = accepted.includes(userVal);
              }

              return (
                <div
                  key={q.id}
                  className={`bg-white rounded-2xl border shadow-xs transition-all overflow-hidden ${
                    isFullyCorrect
                      ? 'border-emerald-200'
                      : hasAnswered
                      ? 'border-red-200'
                      : 'border-slate-200'
                  }`}
                >
                  {/* Card Header */}
                  <div
                    className={`px-5 py-3.5 flex items-center justify-between border-b ${
                      isFullyCorrect
                        ? 'bg-emerald-50/50 border-emerald-100'
                        : hasAnswered
                        ? 'bg-rose-50/50 border-rose-100'
                        : 'bg-slate-50 border-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-extrabold text-xs px-2.5 py-1 bg-slate-900 text-white rounded-lg uppercase tracking-wide">
                        Câu {q.orderNumber}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {q.topic || 'Toán học 12'}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isFullyCorrect ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Chính xác
                        </span>
                      ) : hasAnswered ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-100 px-2.5 py-1 rounded-full">
                          <XCircle className="w-3.5 h-3.5" />
                          Chưa đúng
                        </span>
                      ) : (
                        <span className="text-xs font-semibold text-slate-500 bg-slate-200 px-2.5 py-1 rounded-full">
                          Chưa làm
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Question Content */}
                  <div className="p-5 sm:p-6 space-y-4 text-sm text-slate-900">
                    <div className="leading-relaxed">
                      <MathText content={q.title} />
                    </div>

                    {q.imageUrl && !q.title.includes(q.imageUrl) && (
                      <div className="my-3 text-center">
                        <img
                          src={q.imageUrl}
                          alt={q.imageCaption || 'Hình vẽ minh họa'}
                          className="max-h-64 max-w-full mx-auto rounded-xl border border-slate-200 shadow-xs bg-white object-contain"
                        />
                        {q.imageCaption && (
                          <p className="text-xs text-slate-500 italic mt-1 font-medium">
                            {q.imageCaption}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Section 1 Detail */}
                    {q.section === 1 && q.options && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                        {q.options.map((opt) => {
                          const isCorrect = opt.id === q.correctOption;
                          const isStudentSelected = studentAns?.selectedOption === opt.id;

                          let badgeStyle = 'border-slate-200 bg-white text-slate-700';
                          if (isCorrect) {
                            badgeStyle =
                              'border-emerald-500 bg-emerald-50/80 text-emerald-950 ring-1 ring-emerald-400 font-semibold';
                          } else if (isStudentSelected && !isCorrect) {
                            badgeStyle =
                              'border-rose-400 bg-rose-50/80 text-rose-950 ring-1 ring-rose-300 line-through';
                          }

                          return (
                            <div
                              key={opt.id}
                              className={`p-3 rounded-xl border flex items-center gap-2.5 text-xs ${badgeStyle}`}
                            >
                              <span
                                className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                                  isCorrect
                                    ? 'bg-emerald-600 text-white'
                                    : isStudentSelected
                                    ? 'bg-rose-600 text-white'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {opt.id}
                              </span>
                              <div className="flex-1 overflow-x-auto">
                                <MathText content={opt.content} />
                              </div>
                              {isCorrect && (
                                <span className="text-[11px] font-bold text-emerald-700 shrink-0">
                                  ✓ Đáp án đúng
                                </span>
                              )}
                              {isStudentSelected && !isCorrect && (
                                <span className="text-[11px] font-bold text-rose-700 shrink-0">
                                  ✗ Bạn chọn
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Section 2 Detail */}
                    {q.section === 2 && q.statements && (
                      <div className="space-y-2 pt-1">
                        {q.statements.map((st) => {
                          const userChoice = studentAns?.statements?.[st.id];
                          const isCorrect = userChoice === st.correctAnswer;

                          return (
                            <div
                              key={st.id}
                              className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                            >
                              <div className="flex items-start gap-2 flex-1">
                                <span className="font-bold text-slate-700">{st.id})</span>
                                <div className="flex-1">
                                  <MathText content={st.content} />
                                </div>
                              </div>

                              <div className="flex items-center gap-2 text-[11px] self-end sm:self-center shrink-0">
                                <span>
                                  Bạn chọn:{' '}
                                  <strong
                                    className={
                                      userChoice === undefined
                                        ? 'text-slate-400'
                                        : isCorrect
                                        ? 'text-emerald-600'
                                        : 'text-rose-600'
                                    }
                                  >
                                    {userChoice === true ? 'Đúng' : userChoice === false ? 'Sai' : 'Chưa chọn'}
                                  </strong>
                                </span>
                                <span>•</span>
                                <span>
                                  Đáp án:{' '}
                                  <strong className="text-emerald-700">
                                    {st.correctAnswer ? 'Đúng' : 'Sai'}
                                  </strong>
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Section 3 Detail */}
                    {q.section === 3 && (
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex flex-wrap items-center gap-4 text-xs">
                        <div>
                          <span className="text-slate-500">Kết quả của bạn: </span>
                          <strong
                            className={
                              isFullyCorrect
                                ? 'text-emerald-700 font-mono text-sm'
                                : 'text-rose-600 font-mono text-sm'
                            }
                          >
                            {studentAns?.shortAnswer || '(Chưa nhập)'}
                          </strong>
                        </div>
                        <div>
                          <span className="text-slate-500">Đáp án chuẩn: </span>
                          <strong className="text-emerald-700 font-mono text-sm">
                            {q.correctShortAnswer}
                          </strong>
                        </div>
                      </div>
                    )}

                    {/* Toggle Explanation Button */}
                    {q.explanation && (
                      <div className="pt-2">
                        <button
                          onClick={() => toggleExplanation(q.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-800 transition cursor-pointer"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp className="w-4 h-4" />
                              <span>Thu gọn lời giải</span>
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-4 h-4" />
                              <span>Xem lời giải chi tiết</span>
                            </>
                          )}
                        </button>

                        {isExpanded && (
                          <div className="mt-3 p-4 bg-blue-50/50 border border-blue-100 rounded-xl text-xs sm:text-sm text-slate-800 leading-relaxed animate-in fade-in duration-150">
                            <div className="font-bold text-blue-900 mb-2 flex items-center gap-1.5">
                              <span>💡 Hướng dẫn giải chi tiết:</span>
                            </div>
                            <div className="space-y-2 whitespace-pre-line">
                              <MathText content={q.explanation} />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
