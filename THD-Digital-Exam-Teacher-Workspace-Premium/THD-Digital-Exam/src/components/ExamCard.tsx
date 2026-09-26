import React from 'react';
import { Clock3, BookOpen, ChevronRight, Award, Layers, Sparkles } from 'lucide-react';
import { Exam } from '../types/exam';
import { useAuth } from '../context/AuthContext';

interface ExamCardProps { exam: Exam; onSelectExam: (exam: Exam) => void; }

export const ExamCard: React.FC<ExamCardProps> = ({ exam, onSelectExam }) => {
  const { role, openStudentModal } = useAuth();

  const handleStartExam = () => {
    if (role === 'teacher') {
      alert('Tài khoản Giáo viên chỉ có quyền quản trị và xem thống kê, không sử dụng giao diện làm bài thi của học sinh.');
      return;
    }
    if (role === 'guest') { openStudentModal(); return; }
    onSelectExam(exam);
  };

  return (
    <article className="surface-card exam-card overflow-hidden flex flex-col group">
      <div className="h-1 bg-gradient-to-r from-blue-600 via-cyan-500 to-indigo-500" />
      <div className="p-5 sm:p-6 flex-1">
        <div className="flex items-center justify-between gap-3 mb-5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-100 text-[10px] font-extrabold tracking-wide">
            <Layers className="w-3.5 h-3.5" /> MÃ {exam.code}
          </span>
          <span className="eyebrow text-slate-400">{exam.subject} · {exam.grade}</span>
        </div>

        <h3 className="font-extrabold text-[17px] sm:text-[18px] text-slate-900 leading-snug group-hover:text-blue-700 transition-colors">
          {exam.title}
        </h3>
        {exam.subtitle && <p className="text-xs text-slate-500 mt-2 line-clamp-1">{exam.subtitle}</p>}
        {exam.description && (
          <p className="text-xs text-slate-600 leading-relaxed mt-4 line-clamp-2">{exam.description}</p>
        )}

        <div className="grid grid-cols-3 gap-2 mt-6">
          <div className="stat-chip p-3">
            <Clock3 className="w-4 h-4 text-blue-600 mb-2" />
            <div className="text-[10px] text-slate-400 font-semibold uppercase">Thời gian</div>
            <div className="text-xs font-extrabold text-slate-800 mt-0.5">{exam.durationMinutes} phút</div>
          </div>
          <div className="stat-chip p-3">
            <BookOpen className="w-4 h-4 text-indigo-600 mb-2" />
            <div className="text-[10px] text-slate-400 font-semibold uppercase">Câu hỏi</div>
            <div className="text-xs font-extrabold text-slate-800 mt-0.5">{exam.totalQuestions} câu</div>
          </div>
          <div className="stat-chip p-3">
            <Award className="w-4 h-4 text-amber-500 mb-2" />
            <div className="text-[10px] text-slate-400 font-semibold uppercase">Thang điểm</div>
            <div className="text-xs font-extrabold text-slate-800 mt-0.5">10.0</div>
          </div>
        </div>
      </div>

      <div className="px-5 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-3">
        <div className="text-[10px] sm:text-[11px] text-slate-500 leading-tight">
          <div className="font-bold text-slate-700">Cấu trúc chuẩn</div>
          <div className="mt-0.5">12 TN · 4 Đ/S · 6 TLN</div>
        </div>
        <button onClick={handleStartExam}
          className="premium-button inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-950 hover:bg-blue-600 text-white text-xs font-extrabold shadow-sm cursor-pointer">
          <Sparkles className="w-3.5 h-3.5" /> Vào thi <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </article>
  );
};
