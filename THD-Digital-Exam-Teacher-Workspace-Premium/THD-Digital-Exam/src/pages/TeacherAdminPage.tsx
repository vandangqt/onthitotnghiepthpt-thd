import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  Settings,
  Plus,
  Trash2,
  Edit3,
  BookOpen,
  BarChart3,
  Search,
  Sparkles,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  FolderPlus,
  Folder,
  Calendar,
  Clock,
  MoreVertical,
  Layers,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  AlertCircle,
  Eye,
  FileDown,
  UploadCloud,
  Bell,
  Users,
  UserPlus,
  GraduationCap,
  ShieldCheck,
  KeyRound,
  School,
  Briefcase,
  Menu,
} from 'lucide-react';
import { Exam, Announcement, ExamFolder, ExamResult, UserAccount, SchoolClass, ExamAssignment } from '../types/exam';
import { MathText } from '../components/MathText';
import { useAuth } from '../context/AuthContext';
import { formatQuestionCounts, INITIAL_FOLDERS } from '../utils/examUtils';
import { NewFolderModal } from '../components/NewFolderModal';
import { ExamEditorModal } from '../components/ExamEditorModal';
import { EditAnnouncementModal } from '../components/EditAnnouncementModal';
import { AccountManagementTab } from '../components/AccountManagementTab';
import { ClassManagementTab } from '../components/ClassManagementTab';
import { TeacherSidebar, TeacherTabKey } from '../components/TeacherSidebar';
import {
  subscribeToFolders,
  saveFolderToFirestore,
  deleteFolderFromFirestore,
  deleteExamFromFirestore,
} from '../services/firestoreService';

interface TeacherAdminPageProps {
  exams: Exam[];
  announcements: Announcement[];
  classes: SchoolClass[];
  assignments: ExamAssignment[];
  onBackToHome: () => void;
  onUpdateExams: (exams: Exam[]) => void;
  onDeleteExam?: (id: string) => void;
  onAddAnnouncement: (announcement: Announcement) => void;
  onUpdateAnnouncement?: (announcement: Announcement) => void;
  onDeleteAnnouncement?: (id: string) => void;
  onSaveClass: (schoolClass: SchoolClass) => Promise<void>;
  onDeleteClass: (classId: string) => Promise<void>;
  onAddStudent: (studentAccount: UserAccount) => Promise<void>;
  onBatchAddStudents: (students: UserAccount[]) => Promise<void>;
  onAssignExam: (data: {
    examId: string;
    classNames: string[];
    deadline?: string;
    note?: string;
    isRequired?: boolean;
  }) => Promise<void>;
  onDeleteAssignment: (assignmentId: string) => Promise<void>;
}

export const TeacherAdminPage: React.FC<TeacherAdminPageProps> = ({
  exams,
  announcements,
  classes,
  assignments,
  onBackToHome,
  onUpdateExams,
  onDeleteExam,
  onAddAnnouncement,
  onUpdateAnnouncement,
  onDeleteAnnouncement,
  onSaveClass,
  onDeleteClass,
  onAddStudent,
  onBatchAddStudents,
  onAssignExam,
  onDeleteAssignment,
}) => {
  const { results, user, deleteExamResult, clearAllExamResults, accounts, createAccount, deleteAccount } = useAuth();

  // Active Tab & Sidebar State
  const [activeTab, setActiveTab] = useState<TeacherTabKey>('management');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Live dynamic badge counts for sidebar
  const badgeCounts = useMemo(() => ({
    management: exams.length,
    analytics: results.length,
    classes: classes.length,
    announcements: announcements.length,
    accounts: accounts.length,
  }), [exams.length, results.length, classes.length, announcements.length, accounts.length]);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFolderId, setSelectedFolderId] = useState<string>('all');

  // Exam result delete & filter state for in-app confirmation modal
  const [resultToDelete, setResultToDelete] = useState<ExamResult | null>(null);
  const [isClearAllResultsModalOpen, setIsClearAllResultsModalOpen] = useState(false);
  const [resultsSearchTerm, setResultsSearchTerm] = useState('');

  const confirmExecuteDeleteResult = () => {
    if (!resultToDelete) return;
    const target = resultToDelete;
    deleteExamResult(target.id);
    setResultToDelete(null);
    showToast(`Đã xóa kết quả bài làm của thí sinh "${target.studentName}" thành công!`);
  };

  const confirmExecuteClearAllResults = () => {
    clearAllExamResults();
    setIsClearAllResultsModalOpen(false);
    showToast('Đã xóa toàn bộ lịch sử làm bài của học sinh thành công!');
  };

  const filteredResults = useMemo(() => {
    if (!resultsSearchTerm.trim()) return results;
    const term = resultsSearchTerm.toLowerCase();
    return results.filter(
      (r) =>
        r.studentName.toLowerCase().includes(term) ||
        r.sbd.toLowerCase().includes(term) ||
        (r.studentClass && r.studentClass.toLowerCase().includes(term)) ||
        r.examTitle.toLowerCase().includes(term)
    );
  }, [results, resultsSearchTerm]);

  // Folders State synced with Cloud Firestore
  const [folders, setFolders] = useState<ExamFolder[]>(INITIAL_FOLDERS);
  const [isFolderModalOpen, setIsFolderModalOpen] = useState(false);
  const [editingFolder, setEditingFolder] = useState<ExamFolder | null>(null);
  const [folderToDelete, setFolderToDelete] = useState<ExamFolder | null>(null);

  useEffect(() => {
    const unsub = subscribeToFolders(
      (cloudFolders) => {
        if (cloudFolders.length > 0) {
          setFolders(cloudFolders);
        }
      },
      (err) => console.error('Error subscribing to folders:', err)
    );
    return () => unsub();
  }, []);

  const selectedFolder = useMemo(
    () => folders.find((f) => f.id === selectedFolderId),
    [folders, selectedFolderId]
  );

  // Handle Delete Folder
  const confirmExecuteDeleteFolder = async () => {
    if (!folderToDelete) return;
    const targetId = folderToDelete.id;
    const targetName = folderToDelete.name;

    // 1. Remove folder from state and delete from Firestore
    setFolders((prev) => prev.filter((f) => f.id !== targetId));
    try {
      await deleteFolderFromFirestore(targetId);
    } catch (e) {
      console.error('Error deleting folder from Firestore:', e);
    }

    // 2. If any exams had this folderId, update their folderId
    const hasExamsInFolder = exams.some((e) => e.folderId === targetId);
    if (hasExamsInFolder) {
      const updatedExams = exams.map((e) =>
        e.folderId === targetId ? { ...e, folderId: undefined } : e
      );
      onUpdateExams(updatedExams);
    }

    // 3. Reset selected folder if currently viewing the deleted folder
    if (selectedFolderId === targetId) {
      setSelectedFolderId('all');
    }

    setFolderToDelete(null);
    showToast(`Đã xóa thư mục "${targetName}" thành công!`);
  };

  // Exam Editor Modal State (Create or Edit)
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [editingTargetExam, setEditingTargetExam] = useState<Exam | null>(null);

  // Table Sorting State
  const [sortColumn, setSortColumn] = useState<'title' | 'createdAt' | 'questions'>('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Active action menu row
  const [activeMenuExamId, setActiveMenuExamId] = useState<string | null>(null);

  // Carousel ref for smooth scrolling
  const carouselRef = useRef<HTMLDivElement>(null);

  // Success Notification
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Scroll Carousel Left/Right
  const scrollCarousel = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      const scrollAmount = direction === 'left' ? -340 : 340;
      carouselRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Handle Create New Folder
  const handleCreateFolder = async (newFolder: ExamFolder) => {
    setFolders((prev) => [...prev, newFolder]);
    try {
      await saveFolderToFirestore(newFolder);
    } catch (e) {
      console.error('Error saving folder to Firestore:', e);
    }
    showToast(`Đã tạo thư mục "${newFolder.name}" thành công!`);
  };

  // Handle Edit/Update Folder
  const handleUpdateFolder = async (updated: ExamFolder) => {
    setFolders((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
    try {
      await saveFolderToFirestore(updated);
    } catch (e) {
      console.error('Error updating folder in Firestore:', e);
    }
    setEditingFolder(null);
    showToast(`Đã cập nhật chuyên đề "${updated.name}" thành công!`);
  };

  // Open Create Exam Modal
  const handleOpenCreateModal = () => {
    setEditingTargetExam(null);
    setIsExamModalOpen(true);
  };

  // Open Edit Exam Modal (pre-populates the exact exam data)
  const handleOpenEditModal = (exam: Exam) => {
    setEditingTargetExam(exam);
    setIsExamModalOpen(true);
    setActiveMenuExamId(null);
  };

  // Handle Save Exam (from Create or Edit modal)
  const handleSaveExam = (savedExam: Exam) => {
    const exists = exams.some((e) => e.id === savedExam.id);
    let updatedList: Exam[];

    if (exists) {
      // Edit mode: update in place
      updatedList = exams.map((e) => (e.id === savedExam.id ? savedExam : e));
      showToast(`Đã cập nhật đề thi "${savedExam.title}" thành công!`);
    } else {
      // Create mode: add to front
      updatedList = [savedExam, ...exams];
      showToast(`Đã tạo mới đề thi "${savedExam.title}" thành công!`);
    }

    onUpdateExams(updatedList);
    setIsExamModalOpen(false);
    setEditingTargetExam(null);
  };

  // Exam delete state for in-app confirmation modal
  const [examToDelete, setExamToDelete] = useState<Exam | null>(null);

  // Handle Delete Exam (opens custom confirmation modal)
  const handleDeleteExam = (exam: Exam) => {
    setActiveMenuExamId(null);
    setExamToDelete(exam);
  };

  const confirmExecuteDelete = async () => {
    if (!examToDelete) return;
    const target = examToDelete;
    const updatedList = exams.filter((e) => e.id !== target.id);
    onUpdateExams(updatedList);
    if (onDeleteExam) {
      onDeleteExam(target.id);
    }
    try {
      await deleteExamFromFirestore(target.id);
    } catch (e) {
      console.error('Error deleting exam from Firestore:', e);
    }
    setExamToDelete(null);
    showToast(`Đã xóa đề kiểm tra "${target.title}" thành công!`);
  };

  // Announcement delete state for in-app confirmation modal
  const [noticeToDelete, setNoticeToDelete] = useState<Announcement | null>(null);

  const confirmExecuteDeleteNotice = () => {
    if (!noticeToDelete) return;
    const target = noticeToDelete;
    if (onDeleteAnnouncement) {
      onDeleteAnnouncement(target.id);
    }
    setNoticeToDelete(null);
    showToast(`Đã xóa thông báo "${target.title}" thành công!`);
  };

  // Recommended Exams (Marked recommended or top 4 recent exams)
  const recommendedExams = useMemo(() => {
    return exams.filter((e) => e.isRecommended || true).slice(0, 5);
  }, [exams]);

  // Filtered and Sorted Exams for Table
  const filteredAndSortedExams = useMemo(() => {
    let result = exams.filter((e) => {
      const matchSearch =
        e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (e.subject && e.subject.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchFolder =
        selectedFolderId === 'all' || e.folderId === selectedFolderId;

      return matchSearch && matchFolder;
    });

    result.sort((a, b) => {
      let cmp = 0;
      if (sortColumn === 'title') {
        cmp = a.title.localeCompare(b.title, 'vi');
      } else if (sortColumn === 'createdAt') {
        cmp = a.createdAt.localeCompare(b.createdAt);
      } else if (sortColumn === 'questions') {
        cmp = a.questions.length - b.questions.length;
      }
      return sortDirection === 'asc' ? cmp : -cmp;
    });

    return result;
  }, [exams, searchTerm, selectedFolderId, sortColumn, sortDirection]);

  // Toggle Table Column Sort
  const handleSort = (column: 'title' | 'createdAt' | 'questions') => {
    if (sortColumn === column) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  // Add announcement state
  const [newNoticeTitle, setNewNoticeTitle] = useState('');
  const [newNoticeContent, setNewNoticeContent] = useState('');
  const [newNoticeIsImportant, setNewNoticeIsImportant] = useState(true);
  const [editingNotice, setEditingNotice] = useState<Announcement | null>(null);

  const handlePublishNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoticeTitle.trim() || !newNoticeContent.trim()) return;

    const ann: Announcement = {
      id: `ann-${Date.now()}`,
      title: newNoticeTitle.trim(),
      content: newNoticeContent.trim(),
      date: new Date().toLocaleDateString('vi-VN'),
      author: user?.fullName || 'Trường THPT Trần Hưng Đạo',
      isImportant: newNoticeIsImportant,
    };

    onAddAnnouncement(ann);
    setNewNoticeTitle('');
    setNewNoticeContent('');
    setNewNoticeIsImportant(true);
    showToast('Đã đăng thông báo mới thành công!');
  };

  const handleSaveNotice = (updatedNotice: Announcement) => {
    if (onUpdateAnnouncement) {
      onUpdateAnnouncement(updatedNotice);
    }
    setEditingNotice(null);
    showToast(`Đã cập nhật thông báo "${updatedNotice.title}" thành công!`);
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-2xl border border-purple-500/50 flex items-center gap-3 text-xs font-bold animate-in slide-in-from-bottom-5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Premium Admin Header */}
      <header className="teacher-admin-header sticky top-0 z-40">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-[74px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={onBackToHome}
              className="admin-icon-btn shrink-0"
              title="Về trang chủ"
            >
              <ArrowLeft className="w-[18px] h-[18px]" />
            </button>
            <div className="admin-brand-divider hidden sm:block" />
            <div className="flex items-center gap-3 min-w-0">
              <div className="admin-section-icon shrink-0"><Settings className="w-[18px] h-[18px]" /></div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-[15px] sm:text-[17px] font-extrabold text-white tracking-[-.02em] truncate">Teacher Workspace</h1>
                  <span className="hidden md:inline-flex admin-live-dot">LIVE</span>
                </div>
                <p className="text-[10px] sm:text-[11px] text-slate-400 truncate mt-0.5">Quản trị nội dung • lớp học • kết quả • tài khoản</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center gap-2 px-3 py-2 rounded-xl bg-white/[.06] border border-white/[.08]">
              <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-[10px] font-black text-white">
                {(user?.fullName || 'GV').slice(0, 2).toUpperCase()}
              </div>
              <div className="leading-tight text-left">
                <div className="text-[11px] font-bold text-white max-w-[145px] truncate">{user?.fullName || 'Giáo viên'}</div>
                <div className="text-[9px] text-slate-400">Teacher Administrator</div>
              </div>
            </div>
            <button
              onClick={onBackToHome}
              className="admin-home-btn hidden sm:inline-flex"
            >
              Về trang chủ
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Navigation */}
      <div className="teacher-tab-shell sticky top-[74px] z-30">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
          <div className="teacher-tabs">
            {[
              { key: 'management' as TeacherTabKey, icon: BookOpen, label: 'Kho đề thi', count: exams.length },
              { key: 'analytics' as TeacherTabKey, icon: BarChart3, label: 'Kết quả', count: results.length },
              { key: 'classes' as TeacherTabKey, icon: School, label: 'Lớp & giao bài', count: classes.length },
              { key: 'announcements' as TeacherTabKey, icon: Sparkles, label: 'Thông báo', count: announcements.length },
              { key: 'accounts' as TeacherTabKey, icon: Users, label: 'Tài khoản', count: accounts.length },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`teacher-tab ${active ? 'is-active' : ''}`}
                >
                  <Icon className="w-[17px] h-[17px]" />
                  <span>{tab.label}</span>
                  <span className="teacher-tab-count">{tab.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex-1 w-full space-y-6">
        {/* =========================================================================
            TAB: QUẢN LÝ ĐỀ KIỂM TRA (CHÍNH)
           ========================================================================= */}
        {activeTab === 'management' && (
          <div className="space-y-5">
            {/* Workspace intro */}
            <section className="admin-page-intro">
              <div>
                <div className="eyebrow text-cyan-600 mb-1">EXAM LIBRARY</div>
                <h2 className="text-[25px] sm:text-[30px] font-extrabold text-slate-950 tracking-[-.04em]">Kho đề thi</h2>
                <p className="text-sm text-slate-500 mt-1">Tổ chức, biên soạn và quản lý toàn bộ đề kiểm tra của thầy.</p>
              </div>
              <div className="hidden lg:flex items-center gap-2">
                <div className="admin-mini-stat"><span>{exams.length}</span><small>Đề thi</small></div>
                <div className="admin-mini-stat"><span>{folders.length}</span><small>Chuyên đề</small></div>
                <div className="admin-mini-stat"><span>{results.length}</span><small>Lượt làm</small></div>
              </div>
            </section>

            {/* Search + primary actions */}
            <section className="admin-commandbar">
              <div className="admin-search-wrap">
                <Search className="w-[18px] h-[18px] text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm tên đề, mã đề, môn học..."
                  className="admin-search-input"
                />
                {searchTerm && (
                  <button onClick={() => setSearchTerm('')} className="text-slate-400 hover:text-slate-700 text-lg leading-none">×</button>
                )}
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={() => { setEditingFolder(null); setIsFolderModalOpen(true); }}
                  className="admin-secondary-btn flex-1 sm:flex-none"
                >
                  <FolderPlus className="w-4 h-4" />
                  <span>Chuyên đề</span>
                </button>
                <button onClick={handleOpenCreateModal} className="admin-primary-btn flex-1 sm:flex-none">
                  <Plus className="w-4 h-4" />
                  <span>Tạo đề mới</span>
                </button>
              </div>
            </section>

            {/* Main library layout */}
            <div className="grid grid-cols-1 lg:grid-cols-[250px_minmax(0,1fr)] gap-5 items-start">
              {/* Folder navigation */}
              <aside className="admin-folder-panel">
                <div className="px-4 pt-4 pb-3 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-[.12em] text-slate-400">Library</div>
                    <div className="text-sm font-extrabold text-slate-900 mt-1">Chuyên đề</div>
                  </div>
                  <button onClick={() => { setEditingFolder(null); setIsFolderModalOpen(true); }} className="admin-square-btn" title="Tạo chuyên đề">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <div className="px-2 pb-3 space-y-1">
                  <button
                    onClick={() => setSelectedFolderId('all')}
                    className={`admin-folder-item ${selectedFolderId === 'all' ? 'is-active' : ''}`}
                  >
                    <div className="admin-folder-icon"><Layers className="w-4 h-4" /></div>
                    <div className="min-w-0 flex-1 text-left">
                      <div className="truncate">Tất cả đề thi</div>
                      <span>{exams.length} đề</span>
                    </div>
                  </button>
                  {folders.map((folder) => {
                    const count = exams.filter((e) => e.folderId === folder.id).length;
                    const isSelected = selectedFolderId === folder.id;
                    return (
                      <div key={folder.id} className={`admin-folder-item-wrap ${isSelected ? 'is-active' : ''}`}>
                        <button onClick={() => setSelectedFolderId(folder.id)} className="admin-folder-item">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${folder.color || 'bg-blue-500'}`} />
                          <div className="min-w-0 flex-1 text-left">
                            <div className="truncate">{folder.name}</div>
                            <span>{count} đề</span>
                          </div>
                        </button>
                        <div className="admin-folder-actions">
                          <button onClick={() => { setEditingFolder(folder); setIsFolderModalOpen(true); }} title="Sửa"><Edit3 className="w-3.5 h-3.5" /></button>
                          <button onClick={() => setFolderToDelete(folder)} title="Xóa"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {selectedFolder && (
                  <div className="mx-3 mb-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Đang chọn</div>
                    <div className="text-xs font-extrabold text-slate-800 mt-1 truncate">{selectedFolder.name}</div>
                    <div className="flex gap-2 mt-2">
                      <button onClick={() => { setEditingFolder(selectedFolder); setIsFolderModalOpen(true); }} className="text-[10px] font-bold text-blue-700 hover:underline">Chỉnh sửa</button>
                      <button onClick={() => setFolderToDelete(selectedFolder)} className="text-[10px] font-bold text-red-600 hover:underline">Xóa</button>
                    </div>
                  </div>
                )}
              </aside>

              <div className="min-w-0 space-y-5">
                {/* Recent exams */}
                <section className="admin-section-card">
                  <div className="admin-section-head">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="admin-section-badge bg-blue-50 text-blue-600 border-blue-100"><Sparkles className="w-4 h-4" /></div>
                      <div className="min-w-0">
                        <h3 className="text-[15px] font-extrabold text-slate-950">Đề thi gần đây</h3>
                        <p className="text-xs text-slate-500 mt-0.5">Các đề vừa biên soạn hoặc cập nhật gần nhất</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => scrollCarousel('left')} className="admin-square-btn"><ChevronLeft className="w-4 h-4" /></button>
                      <button onClick={() => scrollCarousel('right')} className="admin-square-btn"><ChevronRight className="w-4 h-4" /></button>
                    </div>
                  </div>

                  <div ref={carouselRef} className="flex gap-3.5 overflow-x-auto no-scrollbar px-5 pb-5 snap-x snap-mandatory">
                    {recommendedExams.map((exam) => {
                      const countsFormatted = formatQuestionCounts(exam.questions);
                      return (
                        <article key={exam.id} className="admin-exam-card snap-start">
                          <div className="flex items-center justify-between gap-2">
                            <span className="admin-code">#{exam.code}</span>
                            <span className="admin-recommended"><Sparkles className="w-3 h-3" /> Gợi ý</span>
                          </div>
                          <h4 className="font-extrabold text-[14px] leading-snug text-slate-950 line-clamp-2 mt-3">{exam.title}</h4>
                          <p className="text-[11px] leading-relaxed text-slate-500 line-clamp-2 mt-1.5">{exam.description || 'Đề thi theo cấu trúc chuẩn Bộ GD&ĐT'}</p>
                          <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-slate-100">
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-500"><Clock className="w-3.5 h-3.5 text-blue-500" /> {exam.durationMinutes} phút</div>
                            <div className="flex items-center gap-1.5 text-[10px] text-slate-500"><Layers className="w-3.5 h-3.5 text-cyan-500" /> <b className="text-slate-700">{countsFormatted}</b></div>
                          </div>
                          <div className="flex gap-2 mt-3">
                            <button onClick={() => handleOpenEditModal(exam)} className="admin-card-edit flex-1"><Edit3 className="w-3.5 h-3.5" /> Sửa đề</button>
                            <button onClick={() => handleDeleteExam(exam)} className="admin-card-delete"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>

                {/* All exams */}
                <section className="admin-section-card overflow-hidden">
                  <div className="admin-section-head px-5">
                    <div>
                      <h3 className="text-[15px] font-extrabold text-slate-950">Tất cả đề thi</h3>
                      <p className="text-xs text-slate-500 mt-0.5">{filteredAndSortedExams.length} đề trong hệ thống{selectedFolder ? ` • ${selectedFolder.name}` : ''}</p>
                    </div>
                    <div className="text-[10px] font-bold text-slate-400 hidden sm:block">Nhấn tiêu đề cột để sắp xếp</div>
                  </div>

                  {filteredAndSortedExams.length === 0 ? (
                    <div className="py-16 text-center">
                      <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400"><AlertCircle className="w-6 h-6" /></div>
                      <p className="text-sm font-bold text-slate-700 mt-4">Không tìm thấy đề phù hợp.</p>
                      <button onClick={() => { setSearchTerm(''); setSelectedFolderId('all'); }} className="text-xs font-bold text-blue-600 mt-2 hover:underline">Xóa bộ lọc</button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="admin-exam-table">
                        <thead>
                          <tr>
                            <th onClick={() => handleSort('title')}>Đề kiểm tra {sortColumn === 'title' ? (sortDirection === 'asc' ? '↑' : '↓') : '↕'}</th>
                            <th onClick={() => handleSort('createdAt')}>Ngày tạo {sortColumn === 'createdAt' ? (sortDirection === 'asc' ? '↑' : '↓') : '↕'}</th>
                            <th onClick={() => handleSort('questions')} className="text-center">Cấu trúc {sortColumn === 'questions' ? (sortDirection === 'asc' ? '↑' : '↓') : '↕'}</th>
                            <th className="text-right">Thao tác</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredAndSortedExams.map((exam) => {
                            const countsFormatted = formatQuestionCounts(exam.questions);
                            return (
                              <tr key={exam.id}>
                                <td>
                                  <div className="flex items-center gap-3 min-w-[290px]">
                                    <span className="admin-table-code">{exam.code}</span>
                                    <div className="min-w-0">
                                      <div className="font-extrabold text-[12px] sm:text-[13px] text-slate-900 truncate">{exam.title}</div>
                                      <div className="text-[10px] text-slate-400 mt-0.5 truncate">{exam.description || 'Đề kiểm tra chuẩn cấu trúc'}</div>
                                    </div>
                                  </div>
                                </td>
                                <td><span className="text-xs text-slate-500">{new Date(exam.createdAt).toLocaleDateString('vi-VN')}</span></td>
                                <td className="text-center"><span className="admin-structure-chip">{countsFormatted}</span></td>
                                <td>
                                  <div className="flex items-center justify-end gap-1.5">
                                    <button onClick={() => handleOpenEditModal(exam)} className="admin-table-action" title="Sửa đề"><Edit3 className="w-3.5 h-3.5" /></button>
                                    <button onClick={() => handleDeleteExam(exam)} className="admin-table-action danger" title="Xóa đề"><Trash2 className="w-3.5 h-3.5" /></button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                  Thống kê điểm & lịch sử làm bài của học sinh ({results.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Bảng điểm tổng hợp từ các bài làm thí sinh nộp trực tuyến
                </p>
              </div>

              {/* Action buttons on header */}
              {results.length > 0 && (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative w-full sm:w-64">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={resultsSearchTerm}
                      onChange={(e) => setResultsSearchTerm(e.target.value)}
                      placeholder="Tìm học sinh, SBD, đề..."
                      className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-600 shadow-2xs"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsClearAllResultsModalOpen(true)}
                    className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 hover:border-red-600 rounded-xl transition cursor-pointer shadow-2xs"
                    title="Xóa toàn bộ lịch sử nộp bài"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa toàn bộ lịch sử</span>
                  </button>
                </div>
              )}
            </div>

            {results.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                  <BarChart3 className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-800 mb-1">
                  Chưa có lịch sử làm bài nào
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Khi học sinh đăng nhập và nộp bài thi trắc nghiệm trực tuyến, danh sách kết quả, phổ điểm chi tiết và thời gian làm bài sẽ được lưu lại tại đây.
                </p>
              </div>
            ) : filteredResults.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center shadow-xs">
                <p className="text-xs font-semibold text-slate-600 mb-2">
                  Không tìm thấy kết quả phù hợp với từ khóa "{resultsSearchTerm}".
                </p>
                <button
                  type="button"
                  onClick={() => setResultsSearchTerm('')}
                  className="text-xs text-purple-700 font-bold hover:underline cursor-pointer"
                >
                  Xóa bộ lọc tìm kiếm
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-100 text-xs">
                      <tr>
                        <th className="p-3.5">Học sinh</th>
                        <th className="p-3.5">SBD</th>
                        <th className="p-3.5">Lớp</th>
                        <th className="p-3.5">Đề thi</th>
                        <th className="p-3.5 text-center">Phần I (TN)</th>
                        <th className="p-3.5 text-center">Phần II (Đ/S)</th>
                        <th className="p-3.5 text-center">Phần III (TLN)</th>
                        <th className="p-3.5 text-right font-black">Tổng Điểm</th>
                        <th className="p-3.5 text-right">Thời gian nộp</th>
                        <th className="p-3.5 text-center">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {filteredResults.map((sub) => (
                        <tr key={sub.id} className="hover:bg-slate-50 transition">
                          <td className="p-3.5 font-bold text-slate-900">{sub.studentName}</td>
                          <td className="p-3.5 font-mono text-blue-700 font-semibold">{sub.sbd}</td>
                          <td className="p-3.5">{sub.studentClass}</td>
                          <td className="p-3.5 max-w-xs truncate">{sub.examTitle}</td>
                          <td className="p-3.5 text-center font-mono">
                            {sub.section1Score.toFixed(2)}đ
                          </td>
                          <td className="p-3.5 text-center font-mono">
                            {sub.section2Score.toFixed(2)}đ
                          </td>
                          <td className="p-3.5 text-center font-mono">
                            {sub.section3Score.toFixed(2)}đ
                          </td>
                          <td className="p-3.5 text-right">
                            <span
                              className={`px-2.5 py-1 rounded-full font-bold font-mono text-xs ${
                                sub.totalScore >= 8.0
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-blue-100 text-blue-800'
                              }`}
                            >
                              {sub.totalScore.toFixed(2)}
                            </span>
                          </td>
                          <td className="p-3.5 text-right text-slate-400">{sub.submittedAt}</td>
                          <td className="p-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => setResultToDelete(sub)}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                              title="Xóa bài làm này"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =========================================================================
            TAB: QUẢN LÝ & ĐĂNG THÔNG BÁO
           ========================================================================= */}
        {activeTab === 'announcements' && (
          <div className="space-y-8 max-w-4xl mx-auto">
            {/* Form đăng thông báo mới */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-7 shadow-xs">
              <div className="flex items-center gap-3 mb-5 pb-4 border-b border-slate-100">
                <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    Đăng thông báo mới cho thí sinh toàn hệ thống
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Thông báo sẽ lập tức hiển thị trên mục Thông Báo tại Trang Chủ của học sinh.
                  </p>
                </div>
              </div>

              <form onSubmit={handlePublishNotice} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Tiêu đề thông báo:
                  </label>
                  <input
                    type="text"
                    value={newNoticeTitle}
                    onChange={(e) => setNewNoticeTitle(e.target.value)}
                    placeholder="VD: Lịch ôn tập chuyên đề Hình học Oxyz..."
                    className="w-full px-4 py-3 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600 focus:bg-white transition"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Nội dung chi tiết:
                  </label>
                  <textarea
                    rows={3}
                    value={newNoticeContent}
                    onChange={(e) => setNewNoticeContent(e.target.value)}
                    placeholder="Nhập nội dung hướng dẫn cho học sinh..."
                    className="w-full p-4 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-600 focus:bg-white transition leading-relaxed"
                    required
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={newNoticeIsImportant}
                      onChange={(e) => setNewNoticeIsImportant(e.target.checked)}
                      className="w-4 h-4 rounded text-purple-600 focus:ring-purple-500 border-slate-300 cursor-pointer"
                    />
                    <span>Đánh dấu là thông báo quan trọng</span>
                  </label>

                  <button
                    type="submit"
                    className="py-2.5 px-6 bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold rounded-xl shadow-md shadow-purple-500/20 transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Đăng thông báo ngay</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Danh sách thông báo hiện có với nút Xóa */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    Danh sách thông báo đang hiển thị ({announcements.length})
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Thầy cô có thể xóa các thông báo hết hạn hoặc không còn áp dụng.
                  </p>
                </div>
              </div>

              {announcements.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center text-slate-400">
                  <Bell className="w-8 h-8 mx-auto mb-2 text-slate-300 opacity-60" />
                  <p className="text-sm font-semibold text-slate-600">Hiện chưa có thông báo nào</p>
                  <p className="text-xs text-slate-400 mt-1">Hãy tạo thông báo đầu tiên ở biểu mẫu phía trên.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3.5">
                  {announcements.map((ann) => (
                    <div
                      key={ann.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs hover:border-purple-200 transition flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-bold text-sm text-slate-900 leading-snug">
                            {ann.title}
                          </h4>
                          {ann.isImportant && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                              Quan trọng
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                          {ann.content}
                        </p>

                        <div className="flex items-center gap-4 text-[11px] text-slate-400 font-medium pt-1">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>{ann.date}</span>
                          </span>
                          <span>•</span>
                          <span>Tác giả: <strong className="text-slate-600 font-semibold">{ann.author}</strong></span>
                        </div>
                      </div>

                      {/* Action buttons: Sửa & Xóa thông báo */}
                      <div className="flex sm:flex-col items-stretch sm:items-end gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setEditingNotice(ann)}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:text-white bg-blue-50 hover:bg-blue-600 border border-blue-200 hover:border-blue-600 rounded-xl transition cursor-pointer shadow-2xs"
                          title="Sửa thông báo này"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Sửa thông báo</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setNoticeToDelete(ann)}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 hover:text-white bg-red-50 hover:bg-red-600 border border-red-200 hover:border-red-600 rounded-xl transition cursor-pointer shadow-2xs"
                          title="Xóa thông báo này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Xóa</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* =========================================================================
            TAB 3: QUẢN LÝ HỌC SINH THEO LỚP & GIAO BÀI (CLASSES)
           ========================================================================= */}
        {activeTab === 'classes' && (
          <ClassManagementTab
            classes={classes}
            accounts={accounts}
            exams={exams}
            assignments={assignments}
            results={results}
            currentUser={user}
            onSaveClass={onSaveClass}
            onDeleteClass={onDeleteClass}
            onAddStudent={onAddStudent}
            onBatchAddStudents={onBatchAddStudents}
            onDeleteStudent={deleteAccount}
            onAssignExam={onAssignExam}
            onDeleteAssignment={onDeleteAssignment}
            showToast={showToast}
          />
        )}

        {/* =========================================================================
            TAB 4: QUẢN LÝ & TẠO TÀI KHOẢN (ACCOUNTS)
           ========================================================================= */}
        {activeTab === 'accounts' && (
          <AccountManagementTab
            accounts={accounts}
            currentUser={user}
            onCreateAccount={createAccount}
            onDeleteAccount={deleteAccount}
            showToast={showToast}
          />
        )}
      </main>

      {/* Folder Modal (Create / Edit) */}
      <NewFolderModal
        isOpen={isFolderModalOpen}
        onClose={() => {
          setIsFolderModalOpen(false);
          setEditingFolder(null);
        }}
        onCreateFolder={handleCreateFolder}
        onUpdateFolder={handleUpdateFolder}
        editingFolder={editingFolder}
      />

      {/* Exam Editor Modal (Create or Edit) */}
      <ExamEditorModal
        isOpen={isExamModalOpen}
        onClose={() => {
          setIsExamModalOpen(false);
          setEditingTargetExam(null);
        }}
        initialExam={editingTargetExam}
        folders={folders}
        onSaveExam={handleSaveExam}
      />

      {/* Delete Exam Confirmation Modal */}
      {examToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 text-center mb-2">
              Xác nhận xóa đề kiểm tra
            </h3>
            <p className="text-xs text-slate-600 text-center mb-5 leading-relaxed">
              Bạn có chắc chắn muốn xóa đề thi{' '}
              <strong className="text-slate-900 font-semibold">"{examToDelete.title}"</strong> (Mã đề: {examToDelete.code})?
              Toàn bộ {examToDelete.questions.length} câu hỏi và dữ liệu liên quan sẽ bị xóa hoàn toàn.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setExamToDelete(null)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={confirmExecuteDelete}
                className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition shadow-md cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Xác nhận xóa</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Announcement Confirmation Modal */}
      {noticeToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 text-center mb-2">
              Xác nhận xóa thông báo
            </h3>
            <p className="text-xs text-slate-600 text-center mb-5 leading-relaxed">
              Bạn có chắc chắn muốn xóa thông báo{' '}
              <strong className="text-slate-900 font-semibold">"{noticeToDelete.title}"</strong>?
              Sau khi xóa, thông báo này sẽ lập tức được gỡ bỏ khỏi bảng tin Trang Chủ của học sinh.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setNoticeToDelete(null)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={confirmExecuteDeleteNotice}
                className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition shadow-md cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Xác nhận xóa</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Single Exam Result Confirmation Modal */}
      {resultToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 text-center mb-2">
              Xác nhận xóa kết quả bài làm
            </h3>
            <p className="text-xs text-slate-600 text-center mb-5 leading-relaxed">
              Bạn có chắc chắn muốn xóa bài thi của thí sinh{' '}
              <strong className="text-slate-900 font-semibold">{resultToDelete.studentName}</strong>{' '}
              (SBD: <span className="font-mono text-blue-600 font-bold">{resultToDelete.sbd}</span>, Điểm: <span className="font-bold text-slate-900">{resultToDelete.totalScore.toFixed(2)}đ</span>)
              cho bài thi <em>"{resultToDelete.examTitle}"</em> nộp lúc {resultToDelete.submittedAt}?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setResultToDelete(null)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={confirmExecuteDeleteResult}
                className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition shadow-md cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Xác nhận xóa</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Results Confirmation Modal */}
      {isClearAllResultsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 text-center mb-2">
              Xóa toàn bộ lịch sử làm bài?
            </h3>
            <p className="text-xs text-slate-600 text-center mb-5 leading-relaxed">
              Bạn có chắc chắn muốn xóa toàn bộ <strong className="text-slate-900 font-bold">{results.length}</strong> bài làm của học sinh đã nộp?
              Sau khi xóa, bảng thống kê điểm và lịch sử thi sẽ được làm mới hoàn toàn. Thao tác này không thể hoàn tác.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setIsClearAllResultsModalOpen(false)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={confirmExecuteClearAllResults}
                className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition shadow-md cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Xóa toàn bộ</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Folder Confirmation Modal */}
      {folderToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200 animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 text-center mb-2">
              Xác nhận xóa thư mục
            </h3>
            <p className="text-xs text-slate-600 text-center mb-5 leading-relaxed">
              Bạn có chắc chắn muốn xóa thư mục{' '}
              <strong className="text-slate-900 font-semibold">"{folderToDelete.name}"</strong>?
              {exams.some((e) => e.folderId === folderToDelete.id) ? (
                <span className="block mt-2 text-amber-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200 text-left">
                  ⚠️ Lưu ý: Các đề thi trong thư mục này sẽ được chuyển sang mục "Tất cả" (Chưa phân loại) và không bị mất nội dung câu hỏi.
                </span>
              ) : (
                <span className="block mt-1 text-slate-400">
                  Thư mục này hiện chưa có đề kiểm tra nào.
                </span>
              )}
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setFolderToDelete(null)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={confirmExecuteDeleteFolder}
                className="flex-1 py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs transition shadow-md cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                <span>Xác nhận xóa</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Edit Announcement Modal */}
      <EditAnnouncementModal
        isOpen={!!editingNotice}
        announcement={editingNotice}
        onClose={() => setEditingNotice(null)}
        onSave={handleSaveNotice}
      />
    </div>
  );
};
