import React, { useState } from 'react';
import {
  UserCheck, Calendar, Clock, CheckCircle2, Award,
  Activity, Dumbbell, DollarSign, User, ChevronRight, ChevronLeft, Sparkles,
  Phone, PlusCircle, Shield, MessageSquare, Send, X, ClipboardList, Utensils, Star, CalendarOff
} from 'lucide-react';
import {
  PtBooking, InBodyMetric, Membership, CoachNote, ExerciseItem, WorkoutPlanEntry,
  NutritionLogEntry, PtProfileConfig, PtScheduleEntry, PtReviewEntry, PtPayrollEntry
} from '../../types';
import { InBodyModal } from '../../components/modals/InBodyModal';
import { TrainerWorkoutBuilder } from '../../components/trainer/TrainerWorkoutBuilder';
import {
  TrainerScheduleLeaveView,
  TrainerNutritionFeedbackView,
  TrainerPayrollAndReviewsView,
} from '../../components/trainer/TrainerHrAndNutritionTabs';
import {
  INITIAL_EXERCISES,
  INITIAL_WORKOUT_PLANS,
  INITIAL_NUTRITION_LOGS,
  INITIAL_PT_PROFILES,
  INITIAL_PT_SCHEDULES,
  INITIAL_PT_REVIEWS,
  INITIAL_PT_PAYROLLS,
} from '../../data/v4SeedData';

export type TrainerSubTab = 'SCHEDULE' | 'WORKOUT_BUILDER' | 'LEAVE_REQUESTS' | 'NUTRITION_FEEDBACK' | 'PAYROLL_REVIEWS';

interface TrainerPortalProps {
  currentTrainerName?: string;
  currentTrainerRole?: string;
  currentTrainerDept?: string;
  memberships?: Membership[];
  ptBookings: PtBooking[];
  coachNotes?: CoachNote[];
  onConfirmBooking?: (bookingId: number) => void;
  onCompleteBooking: (bookingId: number) => void;
  onSaveInBodyMetric: (metric: InBodyMetric) => void;
  onAddBooking?: (booking: PtBooking) => void;
  onAddCoachNote?: (note: CoachNote) => void;
  exercises?: ExerciseItem[];
  workoutPlans?: WorkoutPlanEntry[];
  onSaveWorkoutPlan?: (plan: WorkoutPlanEntry) => void;
  onAddCustomExercise?: (exercise: ExerciseItem) => void;
  nutritionLogs?: NutritionLogEntry[];
  onSubmitPtNutritionFeedback?: (logId: number, ptName: string, feedback: string) => void;
  ptProfiles?: PtProfileConfig[];
  ptSchedules?: PtScheduleEntry[];
  onSubmitScheduleRequest?: (req: PtScheduleEntry) => void;
  ptReviews?: PtReviewEntry[];
  ptPayrolls?: PtPayrollEntry[];
  initialSubTab?: TrainerSubTab;
  onChangeSection?: (section: TrainerSubTab) => void;
}

export const TrainerPortal: React.FC<TrainerPortalProps> = ({
  currentTrainerName = 'Nguyễn Minh Tuấn',
  currentTrainerRole = 'TRAINER',
  currentTrainerDept = 'Chứng chỉ NASM CPT • Huấn Luyện Viên Cá Nhân 1-1',
  memberships = [],
  ptBookings,
  coachNotes = [],
  onConfirmBooking,
  onCompleteBooking,
  onSaveInBodyMetric,
  onAddBooking,
  onAddCoachNote,
  exercises = INITIAL_EXERCISES,
  workoutPlans = INITIAL_WORKOUT_PLANS,
  onSaveWorkoutPlan,
  onAddCustomExercise,
  nutritionLogs = INITIAL_NUTRITION_LOGS,
  onSubmitPtNutritionFeedback,
  ptProfiles = INITIAL_PT_PROFILES,
  ptSchedules = INITIAL_PT_SCHEDULES,
  onSubmitScheduleRequest,
  ptReviews = INITIAL_PT_REVIEWS,
  ptPayrolls = INITIAL_PT_PAYROLLS,
  initialSubTab = 'SCHEDULE',
  onChangeSection,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<TrainerSubTab>(initialSubTab);

  React.useEffect(() => {
    setActiveSubTab(initialSubTab);
  }, [initialSubTab]);

  const switchSection = (sec: TrainerSubTab) => {
    setActiveSubTab(sec);
    if (onChangeSection) onChangeSection(sec);
  };

  const SECTION_META: Record<TrainerSubTab, { title: string; subtitle: string }> = {
    SCHEDULE: {
      title: 'Thời Khóa Biểu Tuần, Học Viên & Lịch Dạy 1-1',
      subtitle: 'Quản lý danh sách học viên phụ trách, đo InBody, xác nhận lịch tập và hoàn thành trừ buổi',
    },
    LEAVE_REQUESTS: {
      title: 'Ca Làm Việc Tuần & Gửi Đơn Báo Bận / Xin Nghỉ Phép',
      subtitle: 'Xem lịch ca làm việc do Admin phân công và gửi đơn xin nghỉ / báo bận có cảnh báo trùng lịch',
    },
    WORKOUT_BUILDER: {
      title: 'Thiết Kế & Giao Giáo Án Cá Nhân Hóa (Free Exercise DB)',
      subtitle: 'Chọn học viên phụ trách, gán bài tập theo thứ với Sets / Reps / Mức tạ và đồng bộ sang Cổng Hội Viên',
    },
    NUTRITION_FEEDBACK: {
      title: 'Theo Dõi Nhật Ký Dinh Dưỡng Học Viên & Gửi Góp Ý Khẩu Phần',
      subtitle: 'Xem các bữa ăn AI Camera học viên đã ghi nhận và gửi lời khuyên chuyên môn trực tiếp tới học viên',
    },
    PAYROLL_REVIEWS: {
      title: 'Đánh Giá Sao KPI & Tra Cứu Phiếu Lương Hoa Hồng Tháng',
      subtitle: 'Theo dõi điểm sao đánh giá từ học viên và lịch sử chốt lương cơ bản + hoa hồng hàng tháng',
    },
  };
  const [builderMemberId, setBuilderMemberId] = useState<number | undefined>(undefined);
  const [isInBodyModalOpen, setIsInBodyModalOpen] = useState(false);
  const [selectedMemberName, setSelectedMemberName] = useState('');

  // Modal ghi chú cho hội viên
  const [noteTargetMember, setNoteTargetMember] = useState<{ name: string; phone?: string } | null>(null);
  const [noteText, setNoteText] = useState('');
  const [scheduleDate, setScheduleDate] = useState(new Date().toISOString().split('T')[0]);
  const [weekOffset, setWeekOffset] = useState(0);

  const timeSlots = [
    '07:00 - 08:00',
    '09:00 - 10:00',
    '15:00 - 16:00',
    '17:00 - 18:00',
    '18:00 - 19:00',
    '19:15 - 20:15',
    '20:30 - 21:30',
  ];

  const todayIso = new Date().toISOString().split('T')[0];
  const normalizeBookingDate = (d: string) => (d === 'Hôm nay' ? todayIso : d);

  // Tính 7 ngày trong tuần đang xem (Thứ 2 -> Chủ Nhật)
  const weekDays = (() => {
    const base = new Date();
    const dayOfWeek = base.getDay(); // 0 = CN, 1 = T2...
    const diffToMon = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(base);
    monday.setDate(base.getDate() + diffToMon + weekOffset * 7);
    const dayNames = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'CN'];

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const iso = d.toISOString().split('T')[0];
      const shortDate = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
      return {
        iso,
        label: dayNames[i],
        shortDate,
        isToday: iso === todayIso,
      };
    });
  })();

  const normalizePtName = (name: string) =>
    (name || '').replace(/\s*\((HLV\s*)?PT\)\s*$/i, '').trim();
  const cleanTrainerName = normalizePtName(currentTrainerName);
  const cleanTrainerLower = cleanTrainerName.toLowerCase();
  const displayTrainerTitle = currentTrainerRole === 'ADMIN'
    ? 'Quản Lý Toàn Bộ Huấn Luyện Viên (Admin View)'
    : `${cleanTrainerName} (PT)`;

  // 1. Lọc lịch dạy theo đúng tài khoản PT đang đăng nhập (Admin xem tất cả)
  const trainerBookings = currentTrainerRole === 'ADMIN'
    ? ptBookings
    : ptBookings.filter((b) => {
      const bClean = normalizePtName(b.trainerName).toLowerCase();
      return (
        bClean === cleanTrainerLower ||
        bClean.includes(cleanTrainerLower) ||
        cleanTrainerLower.includes(bClean)
      );
    });

  // 2. Lọc danh sách học viên được phân công hoặc đã đặt lịch với PT này
  const assignedMembers = memberships.filter((m) => {
    if (m.totalSessions <= 0) return false;
    if (currentTrainerRole === 'ADMIN') return true;
    const assignedMatch = m.assignedPtName?.toLowerCase().includes(cleanTrainerName.toLowerCase());
    const bookedWithMe = trainerBookings.some(
      (b) =>
        (m.memberPhone && b.memberPhone === m.memberPhone) ||
        b.memberName.toLowerCase() === m.memberName.toLowerCase()
    );
    return assignedMatch || bookedWithMe;
  });

  const completedSessions = trainerBookings.filter((b) => b.status === 'COMPLETED').length;
  const pendingConfirmCount = trainerBookings.filter((b) => b.status === 'PENDING_CONFIRM').length;
  const commissionPerSession = 150000; // 150.000 đ/buổi
  const totalCommission = completedSessions * commissionPerSession;

  const handleOpenInBody = (memberName: string) => {
    setSelectedMemberName(memberName);
    setIsInBodyModalOpen(true);
  };

  const handleQuickSchedule = (member: Membership) => {
    if (member.remainingSessions <= 0) {
      alert(`Học viên ${member.memberName} đã hết số buổi PT trong gói!`);
      return;
    }
    const newBooking: PtBooking = {
      id: Date.now(),
      memberName: member.memberName,
      memberPhone: member.memberPhone,
      trainerName: `${cleanTrainerName} (PT)`,
      date: new Date().toISOString().split('T')[0],
      time: '19:15 - 20:15',
      status: 'CONFIRMED',
      goal: `Kèm 1-1 gói ${member.packageName}`,
    };
    if (onAddBooking) {
      onAddBooking(newBooking);
    }
  };

  const handleSendNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTargetMember || !noteText.trim()) return;
    const newNote: CoachNote = {
      id: Date.now(),
      memberName: noteTargetMember.name,
      memberPhone: noteTargetMember.phone,
      trainerName: `${cleanTrainerName} (PT)`,
      content: noteText.trim(),
      createdAt: new Date().toLocaleString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        day: '2-digit',
        month: '2-digit',
      }),
    };
    if (onAddCoachNote) {
      onAddCoachNote(newNote);
    }
    setNoteText('');
    setNoteTargetMember(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">

      {/* Top Banner — Clean, Focused by Active Sidebar Tab */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-city-red font-black text-xs uppercase tracking-wider">
            <UserCheck className="w-4 h-4" />
            <span>{displayTrainerTitle}</span>
            <span className="text-slate-300">•</span>
            <span className="text-slate-500 font-bold normal-case">{currentTrainerDept}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">
            {SECTION_META[activeSubTab].title}
          </h1>
          <p className="text-xs text-slate-500">
            {SECTION_META[activeSubTab].subtitle}
          </p>
        </div>

        {/* Live PT Summary KPIs */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
            <span className="text-[10px] uppercase font-bold text-slate-500 block">Học Viên</span>
            <p className="text-base font-black text-slate-900">{assignedMembers.length}</p>
          </div>

          {pendingConfirmCount > 0 && (
            <button
              type="button"
              onClick={() => switchSection('SCHEDULE')}
              className="px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-300 text-center hover:bg-amber-100 transition"
            >
              <span className="text-[10px] uppercase font-bold text-amber-700 block">Chờ Duyệt</span>
              <p className="text-base font-black text-amber-900">{pendingConfirmCount} lịch</p>
            </button>
          )}

          <button
            type="button"
            onClick={() => switchSection('PAYROLL_REVIEWS')}
            className="px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3 hover:border-amber-400 transition text-left"
            title="Bấm xem chi tiết phiếu lương & đánh giá sao"
          >
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold shadow-md shadow-amber-500/30">
              <DollarSign className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-amber-700">Hoa Hồng Tháng Này</span>
              <p className="text-base font-black text-amber-900 leading-tight">
                {totalCommission.toLocaleString('vi-VN')} đ
              </p>
              <p className="text-[10px] text-amber-600">({completedSessions} buổi hoàn thành)</p>
            </div>
          </button>
        </div>
      </div>

      {activeSubTab === 'WORKOUT_BUILDER' ? (
        <TrainerWorkoutBuilder
          trainerName={`${cleanTrainerName} (PT)`}
          assignedMembers={assignedMembers}
          exercises={exercises}
          workoutPlans={workoutPlans}
          preselectedMemberId={builderMemberId}
          onSaveWorkoutPlan={(plan) => {
            if (onSaveWorkoutPlan) onSaveWorkoutPlan(plan);
          }}
          onAddCustomExercise={(ex) => {
            if (onAddCustomExercise) onAddCustomExercise(ex);
          }}
        />
      ) : activeSubTab === 'LEAVE_REQUESTS' ? (
        <TrainerScheduleLeaveView
          trainerName={`${cleanTrainerName} (PT)`}
          isAdminView={currentTrainerRole === 'ADMIN'}
          ptSchedules={ptSchedules}
          trainerBookings={trainerBookings}
          onSubmitScheduleRequest={(req) => {
            if (onSubmitScheduleRequest) onSubmitScheduleRequest(req);
          }}
        />
      ) : activeSubTab === 'NUTRITION_FEEDBACK' ? (
        <TrainerNutritionFeedbackView
          trainerName={`${cleanTrainerName} (PT)`}
          assignedMembers={assignedMembers}
          nutritionLogs={nutritionLogs}
          onSubmitPtNutritionFeedback={(logId, ptName, fb) => {
            if (onSubmitPtNutritionFeedback) onSubmitPtNutritionFeedback(logId, ptName, fb);
          }}
        />
      ) : activeSubTab === 'PAYROLL_REVIEWS' ? (
        <TrainerPayrollAndReviewsView
          trainerName={`${cleanTrainerName} (PT)`}
          isAdminView={currentTrainerRole === 'ADMIN'}
          ptProfiles={ptProfiles}
          ptReviews={ptReviews}
          ptPayrolls={ptPayrolls}
        />
      ) : (
        <>

          {/* ==================== PHẦN 1: HỌC VIÊN ĐƯỢC PHÂN CÔNG PHỤ TRÁCH ==================== */}
          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-2 pb-2 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                  <h3 className="font-black text-base text-slate-900">
                    Học Viên Của Bạn ({assignedMembers.length})
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Chỉ hiển thị học viên có gói PT được phân công hoặc đã đặt lịch với tài khoản của bạn.
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-700 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200">
                Đang hoạt động
              </span>
            </div>

            {assignedMembers.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                Chưa có học viên nào được phân công hoặc đặt lịch với bạn. Khi hội viên đặt lịch chọn bạn, học viên sẽ tự động xuất hiện tại đây!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assignedMembers.map((m) => {
                  const memberNotes = coachNotes.filter(
                    (n) =>
                      (m.memberPhone && n.memberPhone === m.memberPhone) ||
                      n.memberName.toLowerCase() === m.memberName.toLowerCase()
                  );

                  return (
                    <div
                      key={m.id}
                      className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-city-red/40 hover:shadow-md transition-all space-y-3"
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-slate-900 text-base">{m.memberName}</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                              {m.status}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3 text-slate-400" />
                            <span>{m.memberPhone}</span>
                            <span className="text-slate-300">•</span>
                            <span className="font-semibold text-slate-700">{m.packageName}</span>
                          </p>
                        </div>

                        <div className="text-right">
                          <span className="text-[10px] uppercase font-bold text-slate-400 block">Buổi PT còn lại</span>
                          <span className="text-base font-black text-city-red">
                            {m.remainingSessions} / {m.totalSessions} buổi
                          </span>
                        </div>
                      </div>

                      {/* Ghi chú gần nhất cho học viên */}
                      {memberNotes.length > 0 && (
                        <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200/80 text-[11px] text-blue-900">
                          <span className="font-bold">📝 Ghi chú gần nhất:</span> {memberNotes[0].content}
                        </div>
                      )}

                      <div className="pt-2 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-[11px] text-slate-500">
                          Hạn thẻ: <strong className="text-slate-800">{m.endDate}</strong>
                        </span>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            onClick={() => setNoteTargetMember({ name: m.memberName, phone: m.memberPhone })}
                            className="px-2.5 py-1.5 rounded-xl bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-700 font-bold text-xs flex items-center gap-1 shadow-sm transition-all"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Ghi Chú</span>
                          </button>

                          <button
                            onClick={() => handleOpenInBody(m.memberName)}
                            className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-city-red text-slate-700 font-bold text-xs flex items-center gap-1 shadow-sm transition-all"
                          >
                            <Activity className="w-3.5 h-3.5 text-city-red" />
                            <span>InBody</span>
                          </button>

                          <button
                            onClick={() => {
                              setBuilderMemberId(m.id);
                              switchSection('WORKOUT_BUILDER');
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center gap-1 shadow-sm transition-all"
                          >
                            <ClipboardList className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Giáo Án</span>
                          </button>

                          <button
                            onClick={() => handleQuickSchedule(m)}
                            className="px-2.5 py-1.5 rounded-xl bg-city-red hover:bg-city-darkred text-white font-bold text-xs flex items-center gap-1 shadow-sm transition-all"
                          >
                            <PlusCircle className="w-3.5 h-3.5" />
                            <span>Lên Lịch</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ==================== PHẦN 1.5: THỜI KHÓA BIỂU TUẦN & BIỂU ĐỒ GIỜ DẠY THỰC TẾ ==================== */}
          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-black text-base text-slate-900 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-city-red" />
                  <span>Thời Khóa Biểu Lịch Dạy Tuần (Dữ Liệu Thực Tế)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tổng hợp trực tiếp từ các lịch đã đặt với bạn theo từng ngày và khung giờ.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setWeekOffset((w) => w - 1)}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                  title="Tuần trước"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setWeekOffset(0)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors"
                >
                  Tuần Này ({weekDays[0].shortDate} - {weekDays[6].shortDate})
                </button>
                <button
                  onClick={() => setWeekOffset((w) => w + 1)}
                  className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors"
                  title="Tuần sau"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Chú thích màu trạng thái */}
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Đã Xác Nhận
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-300">
                <span className="w-2 h-2 rounded-full bg-amber-500" /> Chờ PT Xác Nhận
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                <span className="w-2 h-2 rounded-full bg-slate-500" /> Đã Hoàn Thành
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white text-slate-400 border border-dashed border-slate-300">
                Trống lịch
              </span>
            </div>

            {/* Lưới Thời Khóa Biểu 7 ngày x 7 khung giờ */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-900 text-white">
                    <th className="p-3 text-left font-black uppercase text-[10px] rounded-tl-2xl w-28">
                      Khung Giờ
                    </th>
                    {weekDays.map((day, idx) => (
                      <th
                        key={day.iso}
                        className={`p-2.5 text-center font-bold ${idx === 6 ? 'rounded-tr-2xl' : ''
                          } ${day.isToday ? 'bg-city-red text-white' : ''}`}
                      >
                        <p className="text-xs font-black">{day.label}</p>
                        <p className={`text-[10px] font-mono ${day.isToday ? 'text-red-100' : 'text-slate-400'}`}>
                          {day.shortDate}
                        </p>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 border border-slate-200">
                  {timeSlots.map((slot) => (
                    <tr key={slot} className="hover:bg-slate-50/50">
                      <td className="p-2.5 font-mono font-black text-[11px] text-slate-700 bg-slate-50 border-r border-slate-200 whitespace-nowrap">
                        {slot}
                      </td>
                      {weekDays.map((day) => {
                        const matched = trainerBookings.filter(
                          (b) => normalizeBookingDate(b.date) === day.iso && b.time.includes(slot)
                        );

                        return (
                          <td
                            key={`${day.iso}-${slot}`}
                            className={`p-1.5 border-r border-slate-100 align-top min-w-[100px] ${day.isToday ? 'bg-red-50/20' : ''
                              }`}
                          >
                            {matched.length === 0 ? (
                              <div className="h-11 rounded-xl border border-dashed border-slate-200 flex items-center justify-center text-[10px] text-slate-300 font-semibold">
                                Trống
                              </div>
                            ) : (
                              <div className="space-y-1">
                                {matched.map((item) => (
                                  <div
                                    key={item.id}
                                    title={`${item.memberName} • ${item.goal} (${item.time})`}
                                    className={`px-2 py-1.5 rounded-xl border text-[10px] font-bold leading-tight ${item.status === 'PENDING_CONFIRM'
                                        ? 'bg-amber-50 border-amber-300 text-amber-900'
                                        : item.status === 'COMPLETED'
                                          ? 'bg-slate-100 border-slate-200 text-slate-600'
                                          : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                      }`}
                                  >
                                    <p className="font-black truncate">
                                      {item.status === 'PENDING_CONFIRM'
                                        ? '⏳ '
                                        : item.status === 'COMPLETED'
                                          ? '✓ '
                                          : '📅 '}
                                      {item.memberName}
                                    </p>
                                    <p className="text-[9px] opacity-80 truncate">{item.goal}</p>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Biểu đồ mật độ buổi dạy theo khung giờ (Dữ liệu thật) */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-800 uppercase tracking-wide">
                  📊 Biểu Đồ Mật Độ Lịch Tập Theo Khung Giờ
                </span>
                <span className="text-[11px] text-slate-500 font-semibold">
                  Tổng: {trainerBookings.length} buổi trong hệ thống
                </span>
              </div>
              <div className="space-y-2">
                {timeSlots.map((slot) => {
                  const count = trainerBookings.filter((b) => b.time.includes(slot)).length;
                  const maxCount = Math.max(
                    1,
                    ...timeSlots.map((s) => trainerBookings.filter((b) => b.time.includes(s)).length)
                  );
                  const pct = Math.round((count / maxCount) * 100);
                  return (
                    <div key={`chart-${slot}`} className="flex items-center gap-3 text-xs">
                      <span className="w-28 font-mono font-bold text-slate-700 shrink-0">{slot}</span>
                      <div className="flex-1 h-5 bg-white border border-slate-200 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${count === 0 ? 'bg-transparent' : 'bg-gradient-to-r from-city-red to-amber-500'
                            }`}
                          style={{ width: `${count === 0 ? 0 : Math.max(10, pct)}%` }}
                        />
                      </div>
                      <span className="w-16 text-right font-black text-slate-800 shrink-0">
                        {count} buổi
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Kiểm tra nhanh 1 ngày cụ thể */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-700 uppercase">
                  Kiểm Tra Nhanh Trạng Thái Ngày Cụ Thể:
                </span>
                <input
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-city-red"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                {timeSlots.map((slot) => {
                  const confirmedInSlot = trainerBookings.find(
                    (b) =>
                      normalizeBookingDate(b.date) === scheduleDate &&
                      b.time.includes(slot) &&
                      (b.status === 'CONFIRMED' || b.status === 'SCHEDULED')
                  );
                  const pendingInSlot = trainerBookings.find(
                    (b) =>
                      normalizeBookingDate(b.date) === scheduleDate &&
                      b.time.includes(slot) &&
                      b.status === 'PENDING_CONFIRM'
                  );

                  return (
                    <div
                      key={slot}
                      className={`p-3 rounded-2xl border text-center transition-all ${confirmedInSlot
                          ? 'bg-red-50 border-red-200 text-red-900'
                          : pendingInSlot
                            ? 'bg-amber-50 border-amber-300 text-amber-900'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        }`}
                    >
                      <p className="font-mono font-black text-xs">{slot}</p>
                      {confirmedInSlot ? (
                        <p className="text-[10px] font-bold mt-1 truncate" title={confirmedInSlot.memberName}>
                          ⛔ Kín: {confirmedInSlot.memberName}
                        </p>
                      ) : pendingInSlot ? (
                        <p className="text-[10px] font-bold mt-1 truncate" title={pendingInSlot.memberName}>
                          ⏳ Chờ: {pendingInSlot.memberName}
                        </p>
                      ) : (
                        <p className="text-[10px] font-bold mt-1 text-emerald-700">✓ Còn trống</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ==================== PHẦN 2: LỊCH DẠY KÈM 1-1 (XÁC NHẬN LỊCH -> TẬP XONG TRỪ 1 BUỔI) ==================== */}
          <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-5">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <div>
                <h3 className="font-black text-base text-slate-900">Lịch Dạy Kèm 1-1</h3>
                <p className="text-xs text-slate-500">
                  Bước 1: Bấm <strong>Xác Nhận Lịch Tập</strong> khi khách đặt • Bước 2: Sau khi tập xong bấm <strong>Hoàn Thành & Trừ 1 Buổi</strong>.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {pendingConfirmCount > 0 && (
                  <span className="text-xs font-black text-amber-800 px-3 py-1 rounded-full bg-amber-100 border border-amber-300 animate-pulse">
                    {pendingConfirmCount} lịch chờ xác nhận
                  </span>
                )}
                <span className="text-xs font-bold text-city-red px-3 py-1 rounded-full bg-red-50 border border-red-200">
                  {trainerBookings.length} lịch hẹn
                </span>
              </div>
            </div>

            <div className="space-y-3">
              {trainerBookings.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  Chưa có lịch hẹn tập 1-1 nào.
                </div>
              ) : (
                trainerBookings.map((b) => (
                  <div
                    key={b.id}
                    className={`p-5 rounded-2xl border transition-all flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 ${b.status === 'COMPLETED'
                        ? 'bg-slate-50/70 border-slate-200 opacity-85'
                        : b.status === 'PENDING_CONFIRM'
                          ? 'bg-amber-50/40 border-amber-300 shadow-sm'
                          : 'bg-white border-emerald-200 shadow-sm hover:border-city-red/40'
                      }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-black text-slate-900 text-base">{b.memberName}</span>
                        {b.status === 'PENDING_CONFIRM' && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300">
                            ⏳ Chờ PT Xác Nhận
                          </span>
                        )}
                        {(b.status === 'CONFIRMED' || b.status === 'SCHEDULED') && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-700 border border-emerald-200">
                            📅 Đã Xác Nhận • Sẵn Sàng Tập
                          </span>
                        )}
                        {b.status === 'COMPLETED' && (
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700">
                            ✓ Đã Hoàn Thành (-1 buổi)
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-600 flex flex-wrap items-center gap-2">
                        <span className="flex items-center gap-1 font-semibold text-slate-800">
                          <Clock className="w-3.5 h-3.5 text-city-red" />
                          {b.time} ({b.date})
                        </span>
                        <span>•</span>
                        <span className="text-city-red font-medium">{b.goal}</span>
                        {currentTrainerRole === 'ADMIN' && (
                          <>
                            <span>•</span>
                            <span className="text-slate-500 font-semibold">HLV: {b.trainerName}</span>
                          </>
                        )}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                      <button
                        onClick={() => setNoteTargetMember({ name: b.memberName, phone: b.memberPhone })}
                        className="px-3 py-2 rounded-xl text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Ghi Chú</span>
                      </button>

                      <button
                        onClick={() => handleOpenInBody(b.memberName)}
                        className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors flex items-center justify-center gap-1.5"
                      >
                        <Activity className="w-3.5 h-3.5 text-slate-600" />
                        <span>InBody</span>
                      </button>

                      {b.status === 'PENDING_CONFIRM' ? (() => {
                        const hasConflict = trainerBookings.some(
                          (other) =>
                            other.id !== b.id &&
                            other.date === b.date &&
                            other.time === b.time &&
                            (other.status === 'CONFIRMED' || other.status === 'SCHEDULED')
                        );

                        return (
                          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                            {hasConflict ? (
                              <span className="px-2.5 py-1 rounded-lg bg-red-100 text-red-700 text-[10px] font-black border border-red-200">
                                ⚠️ Trùng khung giờ đã xác nhận
                              </span>
                            ) : (
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                                ✓ Khung giờ còn trống
                              </span>
                            )}
                            <button
                              disabled={hasConflict}
                              onClick={() => {
                                if (!hasConflict && onConfirmBooking) onConfirmBooking(b.id);
                              }}
                              className={`flex-1 sm:flex-initial px-4 py-2 font-black rounded-xl text-xs shadow-md flex items-center justify-center gap-1.5 transition-all ${hasConflict
                                  ? 'bg-slate-200 text-slate-500 cursor-not-allowed shadow-none'
                                  : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white'
                                }`}
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>{hasConflict ? 'Trùng Lịch (Không Thể Xác Nhận)' : 'Xác Nhận Lịch Tập'}</span>
                            </button>
                          </div>
                        );
                      })() : b.status === 'CONFIRMED' || b.status === 'SCHEDULED' ? (
                        <button
                          onClick={() => onCompleteBooking(b.id)}
                          className="flex-1 sm:flex-initial px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black rounded-xl text-xs shadow-md shadow-emerald-600/30 flex items-center justify-center gap-1.5 transition-all"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Hoàn Thành & Trừ 1 Buổi</span>
                        </button>
                      ) : (
                        <span className="text-xs text-emerald-600 font-bold px-3 py-2 flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" />
                          Đã trừ 1 buổi & +150k
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </>
      )}

      {/* Modal Ghi Chú Cho Hội Viên */}
      {noteTargetMember && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-400" />
                <div>
                  <h4 className="font-black text-sm">Ghi Chú Cho Hội Viên</h4>
                  <p className="text-[10px] text-slate-400">Học viên: {noteTargetMember.name}</p>
                </div>
              </div>
              <button
                onClick={() => setNoteTargetMember(null)}
                className="w-7 h-7 rounded-full bg-white/10 text-slate-300 hover:text-white flex items-center justify-center text-xs"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendNote} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1.5">
                  Nội dung dặn dò / Nhận xét buổi tập:
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder="Ví dụ: Buổi sau tăng tạ Bench Press lên 40kg, nhớ uống đủ 2.5L nước và bổ sung 25g đạm sau tập..."
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-2xl p-3.5 text-slate-900 font-medium focus:outline-none focus:border-blue-600"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNoteTargetMember(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 font-bold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black flex items-center gap-1.5 shadow-md"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Gửi & Đồng Bộ Hội Viên</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* InBody Modal */}
      <InBodyModal
        isOpen={isInBodyModalOpen}
        onClose={() => setIsInBodyModalOpen(false)}
        memberName={selectedMemberName || 'Hội Viên'}
        onSaveMetric={(metric) => {
          onSaveInBodyMetric(metric);
        }}
      />

    </div>
  );
};
