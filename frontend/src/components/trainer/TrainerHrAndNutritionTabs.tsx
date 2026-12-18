import React, { useState } from 'react';
import {
  Calendar, Clock, Send, AlertTriangle, CheckCircle2, XCircle,
  Utensils, Star, DollarSign, ShieldCheck, FileText
} from 'lucide-react';
import {
  Membership,
  NutritionLogEntry,
  PtBooking,
  PtPayrollEntry,
  PtProfileConfig,
  PtReviewEntry,
  PtScheduleEntry,
  ScheduleType,
} from '../../types';
import { DAY_OF_WEEK_LABELS, normalizePtCleanName } from '../../data/v4SeedData';

// ==================== 1. TAB CA LÀM VIỆC & XIN NGHỈ PHÉP (PT_SCHEDULES - HÌNH 3-47) ====================
interface TrainerScheduleLeaveViewProps {
  trainerName: string;
  isAdminView: boolean;
  ptSchedules: PtScheduleEntry[];
  trainerBookings: PtBooking[];
  onSubmitScheduleRequest: (req: PtScheduleEntry) => void;
}

export const TrainerScheduleLeaveView: React.FC<TrainerScheduleLeaveViewProps> = ({
  trainerName,
  isAdminView,
  ptSchedules,
  trainerBookings,
  onSubmitScheduleRequest,
}) => {
  const [scheduleType, setScheduleType] = useState<ScheduleType>('LEAVE_REQUEST');
  const [specificDate, setSpecificDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split('T')[0]
  );
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('12:00');
  const [reason, setReason] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const cleanMe = normalizePtCleanName(trainerName);
  const mySchedules = isAdminView
    ? ptSchedules
    : ptSchedules.filter((s) => normalizePtCleanName(s.ptName) === cleanMe);

  const myWorkShifts = mySchedules
    .filter((s) => s.scheduleType === 'WORK_SHIFT' && s.status === 'APPROVED')
    .sort((a, b) => (a.dayOfWeek || 2) - (b.dayOfWeek || 2));

  const myRequests = mySchedules.filter(
    (s) => s.scheduleType === 'LEAVE_REQUEST' || s.scheduleType === 'BUSY_BLOCK'
  );

  // Kiểm tra trước xem khung giờ xin nghỉ có trùng lịch CONFIRMED nào không
  const conflictingBookings = trainerBookings.filter((b) => {
    if (b.status !== 'CONFIRMED' && b.status !== 'SCHEDULED') return false;
    const bDate = b.date === 'Hôm nay' ? new Date().toISOString().split('T')[0] : b.date;
    if (bDate !== specificDate) return false;
    const [bStart, bEnd] = (b.time || '').split('-').map((s) => s.trim());
    if (!bStart || !bEnd) return false;
    return startTime < bEnd && endTime > bStart;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (startTime >= endTime) {
      setErrorMsg('Lỗi Validation (400): Giờ kết thúc (end_time) phải lớn hơn giờ bắt đầu (start_time)!');
      return;
    }

    const newReq: PtScheduleEntry = {
      id: Date.now(),
      ptName: trainerName,
      scheduleType,
      dayOfWeek: null,
      specificDate,
      startTime,
      endTime,
      reason: reason.trim() || 'Có việc cá nhân đột xuất',
      status: 'PENDING',
      approvedBy: null,
      createdAt: new Date().toISOString(),
    };

    onSubmitScheduleRequest(newReq);
    setReason('');
    setSuccessMsg(
      conflictingBookings.length > 0
        ? `Đã gửi đơn chờ Admin duyệt! Lưu ý: Có ${conflictingBookings.length} buổi CONFIRMED trùng giờ cần báo dời lịch học viên.`
        : 'Đã gửi yêu cầu báo bận / xin nghỉ phép lên Admin phê duyệt thành công!'
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Cột trái: Form gửi đơn xin nghỉ / báo bận */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4 self-start"
      >
        <div>
          <span className="px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-[10px] font-black uppercase">
            UC-13 • Bảng PT_SCHEDULES
          </span>
          <h3 className="text-lg font-black text-slate-900 mt-1.5">Gửi Yêu Cầu Báo Bận / Xin Nghỉ Phép</h3>
          <p className="text-xs text-slate-500">
            Khi Admin phê duyệt (APPROVED), toàn bộ khung giờ tương ứng sẽ tự động khóa trên Cổng Hội Viên.
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
            <XCircle className="w-4 h-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {successMsg}
          </div>
        )}

        {conflictingBookings.length > 0 && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs space-y-1">
            <p className="font-black flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Cảnh báo trùng {conflictingBookings.length} lịch hẹn CONFIRMED!
            </p>
            {conflictingBookings.map((b) => (
              <p key={b.id} className="text-[11px]">
                • {b.memberName} ({b.time} — {b.goal})
              </p>
            ))}
          </div>
        )}

        <div className="space-y-3 text-xs">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Loại yêu cầu:</label>
            <select
              value={scheduleType}
              onChange={(e) => setScheduleType(e.target.value as ScheduleType)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold"
            >
              <option value="LEAVE_REQUEST">LEAVE_REQUEST — Đơn xin nghỉ phép</option>
              <option value="BUSY_BLOCK">BUSY_BLOCK — Báo bận theo khung giờ</option>
            </select>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Ngày áp dụng:</label>
            <input
              type="date"
              required
              value={specificDate}
              onChange={(e) => setSpecificDate(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Từ giờ (start_time):</label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Đến giờ (end_time):</label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 font-bold"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-slate-700 block mb-1">Lý do xin nghỉ / báo bận:</label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="VD: Xin nghỉ buổi sáng tham dự hội thảo chuyên môn / Khám sức khỏe..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-md transition"
        >
          <Send className="w-4 h-4" />
          Gửi Đơn Chờ Admin Phê Duyệt
        </button>
      </form>

      {/* Cột phải: Ca làm việc tuần + Lịch sử đơn nghỉ phép */}
      <div className="lg:col-span-7 space-y-5">
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-red-600" />
            Ca Làm Việc Cố Định Trong Tuần (WORK_SHIFT do Admin Phân Công)
          </h3>
          {myWorkShifts.length === 0 ? (
            <p className="text-xs text-slate-500">Chưa có lịch ca cố định tuần được phân công.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {myWorkShifts.map((s) => (
                <div key={s.id} className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs">
                  <p className="font-black text-emerald-950">
                    {s.dayOfWeek ? DAY_OF_WEEK_LABELS[s.dayOfWeek] : 'Hàng tuần'}
                  </p>
                  <p className="text-emerald-700 font-bold flex items-center gap-1 mt-0.5">
                    <Clock className="w-3.5 h-3.5" />
                    {s.startTime} – {s.endTime}
                  </p>
                  {isAdminView && <p className="text-[10px] text-slate-500 mt-1">{s.ptName}</p>}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3">
          <h3 className="text-base font-black text-slate-900">
            Lịch Sử Đơn Báo Bận / Xin Nghỉ Phép ({myRequests.length})
          </h3>
          {myRequests.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">Chưa có yêu cầu báo bận / nghỉ phép nào.</p>
          ) : (
            <div className="space-y-2.5">
              {myRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-black">
                        {req.scheduleType}
                      </span>
                      <span className="font-black text-slate-900">
                        {req.specificDate} • {req.startTime} – {req.endTime}
                      </span>
                      {isAdminView && <span className="text-slate-500">({req.ptName})</span>}
                    </div>
                    <p className="text-slate-600">{req.reason}</p>
                    {req.approvedBy && (
                      <p className="text-[10px] text-slate-400">Xử lý bởi: {req.approvedBy}</p>
                    )}
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-black shrink-0 self-start sm:self-center ${
                      req.status === 'APPROVED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : req.status === 'REJECTED'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {req.status === 'APPROVED'
                      ? '✓ Đã Duyệt (Khóa Slot)'
                      : req.status === 'REJECTED'
                      ? '✕ Đã Từ Chối'
                      : '⏳ Chờ Admin Duyệt'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== 2. TAB PT XEM NHẬT KÝ AI & GÓP Ý DINH DƯỠNG (HÌNH 3-49, KB 21) ====================
interface TrainerNutritionFeedbackViewProps {
  trainerName: string;
  assignedMembers: Membership[];
  nutritionLogs: NutritionLogEntry[];
  onSubmitPtNutritionFeedback: (logId: number, ptName: string, feedback: string) => void;
}

export const TrainerNutritionFeedbackView: React.FC<TrainerNutritionFeedbackViewProps> = ({
  trainerName,
  assignedMembers,
  nutritionLogs,
  onSubmitPtNutritionFeedback,
}) => {
  const [draftFeedbacks, setDraftFeedbacks] = useState<Record<number, string>>({});
  const [savedNoticeId, setSavedNoticeId] = useState<number | null>(null);

  const studentLogs = nutritionLogs.filter((log) =>
    assignedMembers.length === 0
      ? true
      : assignedMembers.some(
          (m) =>
            (m.memberPhone && m.memberPhone === log.memberPhone) ||
            m.memberName.toLowerCase() === log.memberName.toLowerCase()
        )
  );

  const handleSend = (logId: number) => {
    const text = (draftFeedbacks[logId] || '').trim();
    if (!text) return;
    onSubmitPtNutritionFeedback(logId, trainerName, text);
    setSavedNoticeId(logId);
    setTimeout(() => setSavedNoticeId(null), 3000);
  };

  return (
    <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
      <div>
        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black uppercase">
          UC-11 Bước 8 • Kịch Bản 21 (nutrition_logs.pt_feedback)
        </span>
        <h3 className="text-xl font-black text-slate-900 mt-1.5 flex items-center gap-2">
          <Utensils className="w-5 h-5 text-red-600" />
          Theo Dõi Nhật Ký AI Dinh Dưỡng Học Viên & Gửi Góp Ý Khẩu Phần
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Góp ý chuyên môn của PT sẽ hiển thị song song với nhận xét AI Gemini trực tiếp trên Cổng Hội Viên.
        </p>
      </div>

      {studentLogs.length === 0 ? (
        <p className="text-xs text-slate-500 py-10 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          Các học viên phụ trách chưa ghi nhận bữa ăn nào trong hôm nay.
        </p>
      ) : (
        <div className="space-y-4">
          {studentLogs.map((log) => (
            <div key={log.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-black text-sm text-slate-900">{log.memberName}</span>
                    <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold">
                      {log.mealType}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold">
                      {log.sourceType}
                    </span>
                    <span className="text-[11px] text-slate-500">{log.dateKey}</span>
                  </div>
                  <p className="text-sm font-bold text-slate-800 mt-1">{log.foodName}</p>
                  <p className="text-xs font-extrabold text-slate-600">
                    {log.calories} kcal • Protein {log.proteinG}g • Carbs {log.carbsG}g • Fat {log.fatG}g
                  </p>
                </div>
              </div>

              {log.aiFeedback && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-slate-700">
                  <strong>🤖 Nhận xét AI Gemini:</strong> {log.aiFeedback}
                </div>
              )}

              {log.ptFeedback && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-xs text-emerald-950">
                  <strong>✓ Góp ý đã gửi ({log.reviewedByPtName || trainerName}):</strong> {log.ptFeedback}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={draftFeedbacks[log.id] ?? log.ptFeedback ?? ''}
                  onChange={(e) =>
                    setDraftFeedbacks((prev) => ({ ...prev, [log.id]: e.target.value }))
                  }
                  placeholder="Nhập góp ý chỉnh khẩu phần (vd: Giảm 1/3 cơm trắng, tăng thêm 100g rau xanh)..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs font-medium"
                />
                <button
                  type="button"
                  onClick={() => handleSend(log.id)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-1.5 shrink-0 transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  {savedNoticeId === log.id ? 'Đã Lưu Đồng Bộ!' : 'Lưu Góp Ý PT'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ==================== 3. TAB ĐÁNH GIÁ SAO & PHIẾU LƯƠNG THÁNG PT (HÌNH 3-48 & 3-51) ====================
interface TrainerPayrollAndReviewsViewProps {
  trainerName: string;
  isAdminView: boolean;
  ptProfiles: PtProfileConfig[];
  ptReviews: PtReviewEntry[];
  ptPayrolls: PtPayrollEntry[];
}

export const TrainerPayrollAndReviewsView: React.FC<TrainerPayrollAndReviewsViewProps> = ({
  trainerName,
  isAdminView,
  ptProfiles,
  ptReviews,
  ptPayrolls,
}) => {
  const cleanMe = normalizePtCleanName(trainerName);
  const myProfile = ptProfiles.find((p) => normalizePtCleanName(p.ptName) === cleanMe);
  const myReviews = isAdminView
    ? ptReviews
    : ptReviews.filter((r) => normalizePtCleanName(r.ptName) === cleanMe);
  const myPayrolls = isAdminView
    ? ptPayrolls
    : ptPayrolls.filter((p) => normalizePtCleanName(p.ptName) === cleanMe);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Cột trái: Đánh giá sao từ học viên */}
      <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
              Điểm Đánh Giá Chất Lượng (pt_reviews)
            </h3>
            <p className="text-xs text-slate-500">Cập nhật tự động sau mỗi buổi tập COMPLETED</p>
          </div>
          {myProfile && (
            <div className="text-right">
              <p className="text-2xl font-black text-amber-600">{myProfile.ratingAvg.toFixed(2)} ★</p>
              <p className="text-[10px] font-bold text-slate-500">{myProfile.totalReviews} lượt đánh giá</p>
            </div>
          )}
        </div>

        <div className="space-y-3 max-h-[420px] overflow-y-auto">
          {myReviews.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-6">Chưa có đánh giá nào từ học viên.</p>
          ) : (
            myReviews.map((rev) => (
              <div key={rev.id} className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-black text-slate-900">{rev.memberName}</span>
                  <span className="font-black text-amber-600">{'★'.repeat(rev.rating)} ({rev.rating}/5)</span>
                </div>
                {isAdminView && <p className="text-[10px] font-bold text-red-600">HLV: {rev.ptName}</p>}
                <p className="text-slate-700 leading-relaxed">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Cột phải: Lịch sử Phiếu lương & Hoa hồng từng tháng */}
      <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
        <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-emerald-600" />
          Lịch Sử Phiếu Lương & Hoa Hồng Hàng Tháng (pt_payrolls)
        </h3>

        {myPayrolls.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-8">Chưa có kỳ lương nào được Admin tổng hợp.</p>
        ) : (
          <div className="space-y-3">
            {myPayrolls.map((pay) => (
              <div key={pay.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-700" />
                    <span className="font-black text-sm text-slate-900">
                      Kỳ lương {pay.monthYear} {isAdminView ? `• ${pay.ptName}` : ''}
                    </span>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-[11px] font-black ${
                      pay.status === 'PAID'
                        ? 'bg-emerald-100 text-emerald-800'
                        : pay.status === 'APPROVED'
                        ? 'bg-sky-100 text-sky-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {pay.status === 'PAID'
                      ? `✓ ĐÃ CHI TRẢ (${pay.paidAt || 'Đã khóa sổ'})`
                      : pay.status === 'APPROVED'
                      ? 'Đã duyệt — Chờ chuyển khoản'
                      : 'Nháp đối soát (DRAFT)'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <p className="text-[10px] text-slate-500 font-bold">Lương cứng</p>
                    <p className="font-black text-slate-900">{pay.baseSalary.toLocaleString('vi-VN')}đ</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <p className="text-[10px] text-slate-500 font-bold">Hoa hồng ({pay.completedSessions} buổi)</p>
                    <p className="font-black text-emerald-700">+{pay.commissionAmount.toLocaleString('vi-VN')}đ</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <p className="text-[10px] text-slate-500 font-bold">Thưởng KPI</p>
                    <p className="font-black text-sky-700">+{pay.bonusAmount.toLocaleString('vi-VN')}đ</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                    <p className="text-[10px] text-slate-500 font-bold">Khấu trừ</p>
                    <p className="font-black text-rose-600">−{pay.deductionAmount.toLocaleString('vi-VN')}đ</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900 text-white">
                    <p className="text-[10px] text-slate-300 font-bold">THỰC LĨNH</p>
                    <p className="font-black text-amber-400">{pay.totalPay.toLocaleString('vi-VN')}đ</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>KPI Sao chốt kỳ: ★ {pay.ratingAvgSnapshot.toFixed(1)}</span>
                  {pay.approvedBy && (
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Duyệt bởi: {pay.approvedBy}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
