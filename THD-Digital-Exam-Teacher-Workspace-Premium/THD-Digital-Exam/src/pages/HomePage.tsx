import React, { useMemo, useState } from 'react';
import {
  Bell, GraduationCap, Settings, Sparkles, BookOpen, Clock3, ShieldCheck,
  CheckCircle2, Send, AlertCircle, ArrowUpRight, CalendarDays
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Exam, Announcement, ExamAssignment } from '../types/exam';
import { ExamCard } from '../components/ExamCard';
import { CURRENT_SCHOOL_YEAR } from '../data/mockExams';
import { EditAnnouncementModal } from '../components/EditAnnouncementModal';

interface HomePageProps {
  exams: Exam[];
  announcements: Announcement[];
  assignments?: ExamAssignment[];
  onSelectExam: (exam: Exam) => void;
  onNavigateTeacherAdmin: () => void;
  onUpdateAnnouncement?: (announcement: Announcement) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  exams, announcements, assignments = [], onSelectExam, onNavigateTeacherAdmin, onUpdateAnnouncement,
}) => {
  const { user, role, results, openStudentModal, openTeacherModal } = useAuth();
  const [selectedFilter, setSelectedFilter] = useState<'all' | 'assigned' | 'full' | 'topics'>('all');
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);

  const studentAssignments = useMemo(() => {
    if (!user?.classGroup) return [];
    const myClass = user.classGroup.toLowerCase().trim();
    return assignments.filter(a => {
      const c = a.classGroup.toLowerCase().trim();
      return c === myClass || `lớp ${c}` === myClass || c === `lớp ${myClass}`;
    });
  }, [assignments, user]);

  const assignedExamIds = useMemo(() => new Set(studentAssignments.map(a => a.examId)), [studentAssignments]);
  const filteredExams = exams.filter(exam => {
    if (selectedFilter === 'assigned') return assignedExamIds.has(exam.id);
    if (selectedFilter === 'full') return exam.totalQuestions >= 22;
    if (selectedFilter === 'topics') return exam.subtitle?.toLowerCase().includes('chuyên đề');
    return true;
  });

  return (
    <div className="premium-shell min-h-screen flex flex-col">
      <section className="premium-hero text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 sm:pt-20 pb-16 sm:pb-20 relative z-10">
          <div className="max-w-4xl">
            <div className="eyebrow text-cyan-300 flex items-center gap-2 mb-5">
              <span className="w-7 h-px bg-cyan-300" /> Digital Examination Platform · {CURRENT_SCHOOL_YEAR}
            </div>

            <h1 className="font-black text-4xl sm:text-5xl lg:text-7xl leading-[1.03] tracking-[-.045em] max-w-4xl">
              Luyện thi với một<br className="hidden sm:block" />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-cyan-200 to-white">trải nghiệm khác biệt.</span>
            </h1>
            <p className="mt-6 text-sm sm:text-base lg:text-lg text-slate-300 leading-7 max-w-2xl">
              Nền tảng ôn thi trực tuyến của Trường THPT Trần Hưng Đạo — tập trung vào đề chuẩn, dữ liệu kết quả và một quy trình làm bài rõ ràng.
            </p>

            <div className="mt-9 flex flex-wrap gap-3">
              {role === 'guest' ? (
                <>
                  <button onClick={openStudentModal} className="premium-button inline-flex items-center gap-2.5 px-5 py-3.5 rounded-xl bg-white text-slate-950 text-sm font-extrabold shadow-xl cursor-pointer">
                    <GraduationCap className="w-5 h-5 text-blue-600" /> Học sinh đăng nhập <ArrowUpRight className="w-4 h-4" />
                  </button>
                  <button onClick={openTeacherModal} className="premium-button inline-flex items-center gap-2.5 px-5 py-3.5 rounded-xl glass text-white text-sm font-extrabold cursor-pointer">
                    <Settings className="w-5 h-5 text-cyan-300" /> Khu vực giáo viên
                  </button>
                </>
              ) : role === 'student' ? (
                <div className="glass rounded-2xl px-5 py-4 flex items-center gap-3 min-w-[290px]">
                  <div className="w-11 h-11 rounded-xl bg-blue-500/20 border border-blue-300/20 flex items-center justify-center">
                    <GraduationCap className="w-5 h-5 text-blue-200" />
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-widest text-blue-200 font-bold">Đang đăng nhập</div>
                    <div className="font-extrabold text-sm mt-0.5">{user?.fullName}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{user?.classGroup} · SBD {user?.studentId}</div>
                  </div>
                  <CheckCircle2 className="w-5 h-5 text-emerald-300 ml-auto" />
                </div>
              ) : (
                <button onClick={onNavigateTeacherAdmin} className="premium-button inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white text-slate-950 text-sm font-extrabold cursor-pointer">
                  <ShieldCheck className="w-5 h-5 text-violet-600" /> Mở trung tâm quản trị <ArrowUpRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-3 max-w-4xl">
            {[
              ['ĐỀ LUYỆN TẬP', `${exams.length}`],
              ['CẤU TRÚC', '3 phần'],
              ['THỜI GIAN', '90 phút'],
              ['THANG ĐIỂM', '10.0'],
            ].map(([label, value]) => (
              <div key={label} className="glass rounded-2xl px-4 py-4">
                <div className="text-[10px] tracking-[.12em] text-slate-400 font-bold">{label}</div>
                <div className="text-xl font-extrabold mt-1">{value}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-12 flex-1">
        <section>
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <div className="section-kicker">School updates</div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-950 mt-2">Thông báo mới nhất</h2>
            </div>
            <div className="text-xs text-slate-400 font-semibold">{announcements.length} thông báo</div>
          </div>
          <div className="grid gap-3">
            {announcements.map(ann => (
              <div key={ann.id} className="surface-card p-4 sm:p-5 flex gap-4 items-start">
                <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-extrabold text-sm sm:text-base text-slate-900">{ann.title}</h3>
                    {ann.isImportant && <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100 text-[9px] font-extrabold">QUAN TRỌNG</span>}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 leading-6 mt-1">{ann.content}</p>
                  <div className="flex items-center gap-3 text-[10px] text-slate-400 mt-2 font-semibold">
                    <span>{ann.author}</span><span>•</span><span>{ann.date}</span>
                  </div>
                </div>
                {role === 'teacher' && onUpdateAnnouncement && (
                  <button onClick={() => setEditingAnnouncement(ann)} className="text-xs font-bold text-blue-600 hover:text-blue-800 cursor-pointer">Sửa</button>
                )}
              </div>
            ))}
          </div>
        </section>

        {studentAssignments.length > 0 && (
          <section>
            <div className="flex items-end justify-between mb-5">
              <div>
                <div className="section-kicker">Assigned to you</div>
                <h2 className="text-2xl font-black text-slate-950 mt-2">Bài tập được giao</h2>
              </div>
              <span className="text-xs font-extrabold px-3 py-1.5 rounded-full bg-violet-50 text-violet-700">{studentAssignments.length} bài</span>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {studentAssignments.map(assign => {
                const exam = exams.find(e => e.id === assign.examId);
                if (!exam) return null;
                const myResult = results.find(r => r.examId === exam.id && (r.studentId === user?.id || r.studentId === user?.studentId || r.sbd === user?.studentId));
                return (
                  <div key={assign.id} className="surface-card p-5">
                    <div className="flex justify-between gap-3">
                      <span className="text-[10px] font-extrabold tracking-widest text-violet-700">MÃ {exam.code}</span>
                      {myResult ? <span className="text-[10px] font-extrabold text-emerald-700 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5"/> {myResult.totalScore.toFixed(2)} điểm</span> : <span className="text-[10px] font-extrabold text-amber-700 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5"/> Chưa làm</span>}
                    </div>
                    <h3 className="font-extrabold text-slate-900 mt-3">{exam.title}</h3>
                    <div className="flex flex-wrap gap-3 mt-3 text-[11px] text-slate-500">
                      <span className="flex items-center gap-1"><Clock3 className="w-3.5 h-3.5"/> {exam.durationMinutes} phút</span>
                      <span className="flex items-center gap-1"><BookOpen className="w-3.5 h-3.5"/> {exam.totalQuestions} câu</span>
                      {assign.deadline && <span className="flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5"/> {new Date(assign.deadline).toLocaleString('vi-VN')}</span>}
                    </div>
                    {assign.note && <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3 mt-4">{assign.note}</p>}
                    <button onClick={() => onSelectExam(exam)} className="premium-button w-full mt-4 py-2.5 rounded-xl bg-slate-950 hover:bg-violet-600 text-white text-xs font-extrabold cursor-pointer">
                      {myResult ? 'Làm lại bài' : 'Bắt đầu bài được giao'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section>
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-6">
            <div>
              <div className="section-kicker">Practice library</div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-950 mt-2">Thư viện đề thi</h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-2 max-w-2xl leading-6">
                Các đề luyện tập được tổ chức theo cấu trúc rõ ràng, giúp học sinh tập trung vào chiến lược làm bài và theo dõi tiến bộ.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-white border border-slate-200 shadow-sm">
              {[
                ['all', `Tất cả ${exams.length}`],
                ...(studentAssignments.length ? [['assigned', `Được giao ${studentAssignments.length}`]] : []),
                ['full', 'Đề 22 câu'],
                ['topics', 'Chuyên đề'],
              ].map(([key,label]) => (
                <button key={key} onClick={() => setSelectedFilter(key as any)}
                  className={`px-3 py-2 rounded-lg text-[11px] font-extrabold cursor-pointer transition ${selectedFilter === key ? 'bg-slate-950 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          {filteredExams.length ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredExams.map(exam => <ExamCard key={exam.id} exam={exam} onSelectExam={onSelectExam} />)}
            </div>
          ) : (
            <div className="surface-card py-16 text-center">
              <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="font-bold text-slate-700 mt-3">Chưa có đề phù hợp với bộ lọc.</p>
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row justify-between gap-3 text-[11px] text-slate-400">
          <div><span className="font-extrabold text-slate-700">THD Digital Exam</span> · Trường THPT Trần Hưng Đạo</div>
          <div>Academic technology platform · Developed by Nguyễn Văn Đăng</div>
        </div>
      </footer>

      {onUpdateAnnouncement && (
        <EditAnnouncementModal
          isOpen={!!editingAnnouncement}
          announcement={editingAnnouncement}
          onClose={() => setEditingAnnouncement(null)}
          onSave={(updated) => { onUpdateAnnouncement(updated); setEditingAnnouncement(null); }}
        />
      )}
    </div>
  );
};
