import React from 'react';
import { GraduationCap, Settings, LogOut, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  onNavigateHome: () => void;
  onNavigateTeacherAdmin?: () => void;
  currentView?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  onNavigateHome, onNavigateTeacherAdmin, currentView,
}) => {
  const { user, role, logout, openStudentModal, openTeacherModal } = useAuth();

  return (
    <header className="premium-nav text-white sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-4">
        <button onClick={onNavigateHome} className="flex items-center gap-3 text-left group cursor-pointer">
          <div className="brand-mark w-10 h-10 rounded-[14px] flex items-center justify-center font-extrabold text-white text-xs tracking-widest group-hover:scale-[1.03] transition-transform">
            THD
          </div>
          <div className="hidden sm:block">
            <div className="font-extrabold text-[14px] leading-tight tracking-tight">THD • Digital Exam</div>
            <div className="text-[10px] text-slate-400 mt-1 tracking-[.08em] uppercase">
              Trần Hưng Đạo High School
            </div>
          </div>
        </button>

        <div className="flex items-center gap-2">
          {role === 'guest' ? (
            <>
              <button onClick={openStudentModal}
                className="premium-button hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-200 hover:bg-white/10 border border-white/10 cursor-pointer">
                <GraduationCap className="w-4 h-4 text-cyan-300" /> Học sinh
              </button>
              <button onClick={openTeacherModal}
                className="premium-button inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-white text-slate-900 hover:bg-slate-100 shadow-lg cursor-pointer">
                <Settings className="w-4 h-4 text-blue-600" /> <span className="hidden sm:inline">Giáo viên</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </>
          ) : role === 'student' ? (
            <>
              <div className="hidden sm:block text-right mr-1">
                <div className="text-xs font-bold text-white">{user?.fullName}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">{user?.classGroup} · SBD {user?.studentId}</div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-400/20 flex items-center justify-center">
                <GraduationCap className="w-4.5 h-4.5 text-blue-300" />
              </div>
              <button onClick={logout} title="Đăng xuất" className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer">
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              {onNavigateTeacherAdmin && currentView !== 'teacher_admin' && (
                <button onClick={onNavigateTeacherAdmin}
                  className="premium-button inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 cursor-pointer">
                  <ShieldCheck className="w-4 h-4" /> Quản trị
                </button>
              )}
              <div className="hidden sm:block text-right">
                <div className="text-xs font-bold text-white">{user?.fullName}</div>
                <div className="text-[10px] text-slate-400 mt-0.5">Teacher Administration</div>
              </div>
              <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-400/20 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4 text-violet-300" />
              </div>
              <button onClick={logout} title="Đăng xuất" className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer">
                <LogOut className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
