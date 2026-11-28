import React, { useState } from 'react';
import { 
  UserCheck, Calendar, Clock, CheckCircle2, Award, 
  Activity, Dumbbell, DollarSign, User, ChevronRight, Sparkles,
  Phone, PlusCircle, Shield, MessageSquare, Send, X
} from 'lucide-react';
import { PtBooking, InBodyMetric, Membership, CoachNote } from '../../types';
import { InBodyModal } from '../../components/modals/InBodyModal';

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
}) => {
  const [isInBodyModalOpen, setIsInBodyModalOpen] = useState(false);
  const [selectedMemberName, setSelectedMemberName] = useState('');

  // Modal ghi chú cho hội viên
  const [noteTargetMember, setNoteTargetMember] = useState<{ name: string; phone?: string } | null>(null);
  const [noteText, setNoteText] = useState('');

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
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-city-red font-black text-xs uppercase tracking-wider">
            <UserCheck className="w-4 h-4" />
            <span>Cổng Huấn Luyện Viên Cá Nhân (PT)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            {displayTrainerTitle}
          </h1>
          <p className="text-xs text-slate-500">
            {currentTrainerDept} • Quản lý học viên, xác nhận lịch & ghi chú đồng bộ
          </p>
        </div>

        {/* Realtime Commission Card */}
        <div className="px-5 py-3 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold shadow-md shadow-amber-500/30">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-amber-700">Hoa Hồng Tháng Này</span>
            <p className="text-lg font-black text-amber-900">
              {totalCommission.toLocaleString('vi-VN')} đ
            </p>
            <p className="text-[10px] text-amber-600">({completedSessions} buổi dạy hoàn thành)</p>
          </div>
        </div>
      </div>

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
                className={`p-5 rounded-2xl border transition-all flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 ${
                  b.status === 'COMPLETED'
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

                  {b.status === 'PENDING_CONFIRM' ? (
                    <button
                      onClick={() => {
                        if (onConfirmBooking) onConfirmBooking(b.id);
                      }}
                      className="flex-1 sm:flex-initial px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-black rounded-xl text-xs shadow-md flex items-center justify-center gap-1.5 transition-all"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Xác Nhận Lịch Tập</span>
                    </button>
                  ) : b.status === 'CONFIRMED' || b.status === 'SCHEDULED' ? (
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
