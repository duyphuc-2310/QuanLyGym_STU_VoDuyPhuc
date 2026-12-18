import React, { useState } from 'react';
import {
  Calendar, Users, DollarSign, Star, CheckCircle2, XCircle,
  AlertTriangle, Download, Lock, PlusCircle, Calculator, ShieldCheck
} from 'lucide-react';
import {
  PtBooking,
  PtPayrollEntry,
  PtProfileConfig,
  PtReviewEntry,
  PtScheduleEntry,
} from '../../types';
import { DAY_OF_WEEK_LABELS, normalizePtCleanName } from '../../data/v4SeedData';

interface AdminPtHrPayrollProps {
  adminName: string;
  ptProfiles: PtProfileConfig[];
  ptSchedules: PtScheduleEntry[];
  ptReviews: PtReviewEntry[];
  ptPayrolls: PtPayrollEntry[];
  ptBookings: PtBooking[];
  onSavePtProfile: (profile: PtProfileConfig) => void;
  onSavePtSchedule: (schedule: PtScheduleEntry) => void;
  onSavePtPayroll: (payroll: PtPayrollEntry) => void;
}

export const AdminPtHrPayroll: React.FC<AdminPtHrPayrollProps> = ({
  adminName,
  ptProfiles,
  ptSchedules,
  ptReviews,
  ptPayrolls,
  ptBookings,
  onSavePtProfile,
  onSavePtSchedule,
  onSavePtPayroll,
}) => {
  const [activeTab, setActiveTab] = useState<'SCHEDULES' | 'PROFILES_KPI' | 'PAYROLL'>('SCHEDULES');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form phân ca làm việc tuần (WORK_SHIFT)
  const [shiftPtName, setShiftPtName] = useState(ptProfiles[0]?.ptName || 'Nguyễn Minh Tuấn (PT)');
  const [shiftDay, setShiftDay] = useState<number>(2);
  const [shiftStart, setShiftStart] = useState('07:00');
  const [shiftEnd, setShiftEnd] = useState('17:00');

  // Kỳ lương tháng (YYYY-MM)
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  // Kiểm tra lịch CONFIRMED bị trùng khi Admin xem đơn nghỉ phép
  const findConflictingBookings = (req: PtScheduleEntry) => {
    if (!req.specificDate) return [];
    const cleanPt = normalizePtCleanName(req.ptName);
    return ptBookings.filter((b) => {
      if (b.status !== 'CONFIRMED' && b.status !== 'SCHEDULED') return false;
      if (normalizePtCleanName(b.trainerName) !== cleanPt) return false;
      const bDate = b.date === 'Hôm nay' ? new Date().toISOString().split('T')[0] : b.date;
      if (bDate !== req.specificDate) return false;
      const [bStart, bEnd] = (b.time || '').split('-').map((s) => s.trim());
      if (!bStart || !bEnd) return false;
      return req.startTime < bEnd && req.endTime > bStart;
    });
  };

  const handleAssignWorkShift = (e: React.FormEvent) => {
    e.preventDefault();
    if (shiftStart >= shiftEnd) {
      setBanner({ type: 'error', text: 'Lỗi Validation (400): Giờ bắt đầu ca phải nhỏ hơn giờ kết thúc!' });
      return;
    }
    const newShift: PtScheduleEntry = {
      id: Date.now(),
      ptName: shiftPtName,
      scheduleType: 'WORK_SHIFT',
      dayOfWeek: shiftDay,
      specificDate: null,
      startTime: shiftStart,
      endTime: shiftEnd,
      reason: 'Ca làm việc tuần do Admin phân công',
      status: 'APPROVED',
      approvedBy: adminName,
      createdAt: new Date().toISOString(),
    };
    onSavePtSchedule(newShift);
    setBanner({
      type: 'success',
      text: `Đã phân ca làm việc ${DAY_OF_WEEK_LABELS[shiftDay]} (${shiftStart}–${shiftEnd}) cho ${shiftPtName}!`,
    });
  };

  const handleDecideLeave = (req: PtScheduleEntry, decision: 'APPROVED' | 'REJECTED') => {
    if (decision === 'APPROVED') {
      const conflicts = findConflictingBookings(req);
      if (conflicts.length > 0) {
        const proceed = window.confirm(
          `Cảnh báo 409 Conflict: ${req.ptName} đang có ${conflicts.length} lịch hẹn CONFIRMED trùng ngày ${req.specificDate} (${conflicts.map((c) => `${c.memberName} ${c.time}`).join(', ')}).\nBạn đã liên hệ dời lịch học viên và vẫn muốn duyệt nghỉ không?`
        );
        if (!proceed) return;
      }
    }

    onSavePtSchedule({
      ...req,
      status: decision,
      approvedBy: adminName,
    });

    setBanner({
      type: 'success',
      text:
        decision === 'APPROVED'
          ? `Đã phê duyệt đơn nghỉ của ${req.ptName} (${req.specificDate} ${req.startTime}–${req.endTime}). Hệ thống đã tự động KHÓA các khung giờ này trên Cổng Hội Viên!`
          : `Đã từ chối đơn báo bận / nghỉ phép của ${req.ptName}.`,
    });
  };

  // UC-15: Tổng hợp bảng lương tháng tự động (Kịch bản 23)
  const handleGenerateMonthlyPayroll = () => {
    let createdCount = 0;
    let skippedPaid = 0;

    ptProfiles.forEach((profile) => {
      const existing = ptPayrolls.find(
        (p) => normalizePtCleanName(p.ptName) === normalizePtCleanName(profile.ptName) && p.monthYear === selectedMonth
      );

      if (existing && existing.status === 'PAID') {
        skippedPaid++;
        return;
      }

      const cleanPt = normalizePtCleanName(profile.ptName);
      const completedInMonth = ptBookings.filter((b) => {
        if (b.status !== 'COMPLETED') return false;
        if (normalizePtCleanName(b.trainerName) !== cleanPt) return false;
        const isoDate = b.date === 'Hôm nay' ? new Date().toISOString().split('T')[0] : b.date;
        return isoDate.startsWith(selectedMonth);
      }).length;

      const commissionAmount = completedInMonth * profile.commissionPerSession;
      const bonus = existing ? existing.bonusAmount : profile.ratingAvg >= 4.8 ? 500000 : 0;
      const deduction = existing ? existing.deductionAmount : 0;
      const totalPay = Math.max(0, profile.baseSalary + commissionAmount + bonus - deduction);

      const payroll: PtPayrollEntry = {
        id: existing ? existing.id : Date.now() + Math.floor(Math.random() * 10000),
        ptName: profile.ptName,
        monthYear: selectedMonth,
        completedSessions: completedInMonth,
        baseSalary: profile.baseSalary,
        commissionRate: profile.commissionPerSession,
        commissionAmount,
        bonusAmount: bonus,
        deductionAmount: deduction,
        totalPay,
        ratingAvgSnapshot: profile.ratingAvg,
        status: existing ? existing.status : 'DRAFT',
        approvedBy: existing?.approvedBy || null,
        paidAt: existing?.paidAt || null,
        createdAt: existing?.createdAt || new Date().toISOString(),
      };
      onSavePtPayroll(payroll);
      createdCount++;
    });

    setBanner({
      type: 'success',
      text: `Đã tổng hợp kỳ lương ${selectedMonth} cho ${createdCount} PT${skippedPaid > 0 ? ` (giữ nguyên ${skippedPaid} phiếu đã chi trả PAID)` : ''}!`,
    });
  };

  const handleUpdatePayrollMoney = (
    pay: PtPayrollEntry,
    field: 'bonusAmount' | 'deductionAmount',
    val: number
  ) => {
    if (pay.status === 'PAID') {
      setBanner({
        type: 'error',
        text: '409 Conflict (PAYROLL_ALREADY_PAID): Kỳ lương này đã xác nhận chi trả (PAID) và khóa sổ, không được phép chỉnh sửa!',
      });
      return;
    }
    if (val < 0 || isNaN(val)) {
      setBanner({ type: 'error', text: 'Lỗi Validation (400): Khoản thưởng/khấu trừ phải ≥ 0!' });
      return;
    }
    const nextBonus = field === 'bonusAmount' ? val : pay.bonusAmount;
    const nextDeduction = field === 'deductionAmount' ? val : pay.deductionAmount;
    onSavePtPayroll({
      ...pay,
      bonusAmount: nextBonus,
      deductionAmount: nextDeduction,
      totalPay: Math.max(0, pay.baseSalary + pay.commissionAmount + nextBonus - nextDeduction),
    });
  };

  const handleTransitionPayrollStatus = (pay: PtPayrollEntry, nextStatus: 'APPROVED' | 'PAID') => {
    if (pay.status === 'PAID') {
      setBanner({
        type: 'error',
        text: '409 Conflict: Bảng lương đã khóa sổ chi trả (PAID)!',
      });
      return;
    }
    onSavePtPayroll({
      ...pay,
      status: nextStatus,
      approvedBy: adminName,
      paidAt:
        nextStatus === 'PAID'
          ? new Date().toLocaleString('vi-VN', { hour12: false })
          : pay.paidAt,
    });
    setBanner({
      type: 'success',
      text:
        nextStatus === 'PAID'
          ? `Đã chốt & xác nhận chi trả (PAID) phiếu lương ${pay.monthYear} của ${pay.ptName} (${pay.totalPay.toLocaleString('vi-VN')} đ) — Khóa chỉnh sửa & đồng bộ về Cổng PT!`
          : `Đã phê duyệt (APPROVED) phiếu lương ${pay.monthYear} của ${pay.ptName}.`,
    });
  };

  const handleExportPayrollCsv = () => {
    const header = [
      'KyLuong',
      'HuanLuyenVien',
      'SoBuoiHoanThanh',
      'LuongCoBan',
      'HoaHongBuoiDay',
      'ThuongKPI',
      'KhauTru',
      'TongThucLinh',
      'KPISao',
      'TrangThai',
      'ThoiDiemChiTra',
    ];
    const rows = ptPayrolls.map((p) => [
      p.monthYear,
      `"${p.ptName}"`,
      p.completedSessions,
      p.baseSalary,
      p.commissionAmount,
      p.bonusAmount,
      p.deductionAmount,
      p.totalPay,
      p.ratingAvgSnapshot,
      p.status,
      `"${p.paidAt || ''}"`,
    ]);
    const csv = '\uFEFF' + [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CITYGYM_BangLuong_PT_${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pendingRequestsCount = ptSchedules.filter(
    (s) => (s.scheduleType === 'LEAVE_REQUEST' || s.scheduleType === 'BUSY_BLOCK') && s.status === 'PENDING'
  ).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* HEADER */}
      <div className="bg-slate-950 text-white rounded-3xl p-6 md:p-8 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600/20 border border-red-500/40 text-red-400 text-xs font-black uppercase">
            <ShieldCheck className="w-3.5 h-3.5" />
            Quản Trị Nhân Sự PT (21 Bảng) • PT_SCHEDULES, PT_REVIEWS & PT_PAYROLLS
          </span>
          <h1 className="text-2xl md:text-3xl font-black">
            Phân Ca Làm Việc, Duyệt Nghỉ Phép, KPI Sao & Chốt Bảng Lương PT
          </h1>
          <p className="text-xs text-slate-400">
            Quản trị toàn diện đội ngũ Huấn luyện viên cá nhân: đồng bộ khóa slot đặt lịch khi duyệt nghỉ phép và khóa sổ chi trả lương minh bạch.
          </p>
        </div>

        <div className="inline-flex flex-wrap bg-slate-900 p-1.5 rounded-2xl border border-slate-800 self-start">
          <button
            type="button"
            onClick={() => setActiveTab('SCHEDULES')}
            className={`px-3.5 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 transition ${
              activeTab === 'SCHEDULES' ? 'bg-red-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Phân Ca & Nghỉ Phép
            {pendingRequestsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px]">
                {pendingRequestsCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('PROFILES_KPI')}
            className={`px-3.5 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 transition ${
              activeTab === 'PROFILES_KPI' ? 'bg-red-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Star className="w-4 h-4" />
            Lương Cứng & KPI Sao
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('PAYROLL')}
            className={`px-3.5 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 transition ${
              activeTab === 'PAYROLL' ? 'bg-red-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            Chốt Bảng Lương PT
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`p-4 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-800'
          }`}
        >
          {banner.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          {banner.text}
        </div>
      )}

      {/* ==================== TAB 1: PHÂN CA TUẦN & DUYỆT NGHỈ PHÉP (UC-13, HÌNH 3-54) ==================== */}
      {activeTab === 'SCHEDULES' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleAssignWorkShift}
            className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3.5 self-start"
          >
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-red-600" />
              Phân Ca Làm Việc Tuần (WORK_SHIFT)
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Huấn luyện viên:</label>
                <select
                  value={shiftPtName}
                  onChange={(e) => setShiftPtName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                >
                  {ptProfiles.map((p) => (
                    <option key={p.ptName} value={p.ptName}>
                      {p.ptName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Thứ trong tuần:</label>
                <select
                  value={shiftDay}
                  onChange={(e) => setShiftDay(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                >
                  {[2, 3, 4, 5, 6, 7, 8].map((d) => (
                    <option key={d} value={d}>
                      {DAY_OF_WEEK_LABELS[d]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Bắt đầu:</label>
                  <input
                    type="time"
                    value={shiftStart}
                    onChange={(e) => setShiftStart(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Kết thúc:</label>
                  <input
                    type="time"
                    value={shiftEnd}
                    onChange={(e) => setShiftEnd(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 font-bold"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-red-600 text-white text-xs font-black transition"
            >
              Lưu Ca Làm Việc (APPROVED)
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-base font-black text-slate-900">
              Danh Sách Đơn Báo Bận / Xin Nghỉ Phép PT Cần Phê Duyệt (Kịch bản 20)
            </h3>

            <div className="space-y-3">
              {ptSchedules
                .filter((s) => s.scheduleType !== 'WORK_SHIFT')
                .map((req) => {
                  const conflicts = findConflictingBookings(req);
                  return (
                    <div
                      key={req.id}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-black text-slate-900 text-sm">{req.ptName}</span>
                          <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-black">
                            {req.scheduleType}
                          </span>
                          <span className="font-extrabold text-red-600">
                            {req.specificDate} • {req.startTime} – {req.endTime}
                          </span>
                        </div>
                        <p className="text-slate-600">Lý do: {req.reason}</p>
                        {conflicts.length > 0 && (
                          <p className="text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg font-bold inline-flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Trùng {conflicts.length} lịch CONFIRMED: {conflicts.map((c) => c.memberName).join(', ')}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {req.status === 'PENDING' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDecideLeave(req, 'APPROVED')}
                              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1 transition"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              Phê Duyệt
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDecideLeave(req, 'REJECTED')}
                              className="px-3.5 py-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-800 text-xs font-black flex items-center gap-1 transition"
                            >
                              <XCircle className="w-4 h-4" />
                              Từ Chối
                            </button>
                          </>
                        ) : (
                          <span
                            className={`px-3 py-1.5 rounded-full text-xs font-black ${
                              req.status === 'APPROVED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {req.status === 'APPROVED' ? '✓ Đã Duyệt (Khóa Slot)' : '✕ Đã Từ Chối'}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: HỒ SƠ PT, LƯƠNG CỨNG & GIÁM SÁT KPI SAO (UC-14) ==================== */}
      {activeTab === 'PROFILES_KPI' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-red-600" />
              Cấu Hình Lương Cơ Bản, Hoa Hồng & Điểm KPI Sao Từng PT (pt_profiles)
            </h3>

            <div className="space-y-3">
              {ptProfiles.map((pt) => (
                <div key={pt.ptName} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-black text-sm text-slate-900">{pt.ptName}</h4>
                      <p className="text-xs text-slate-500">
                        {pt.specialty} • {pt.certNames}
                      </p>
                    </div>
                    <div className="px-3 py-1.5 rounded-xl bg-amber-100 text-amber-900 text-xs font-black flex items-center gap-1">
                      <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                      {pt.ratingAvg.toFixed(2)} / 5 ({pt.totalReviews} lượt)
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="font-bold text-slate-600">Lương cơ bản / tháng (VNĐ):</label>
                      <input
                        type="number"
                        step={100000}
                        value={pt.baseSalary}
                        onChange={(e) =>
                          onSavePtProfile({ ...pt, baseSalary: Math.max(0, Number(e.target.value)) })
                        }
                        className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 bg-white font-black"
                      />
                    </div>
                    <div>
                      <label className="font-bold text-slate-600">Định mức hoa hồng / buổi COMPLETED (VNĐ):</label>
                      <input
                        type="number"
                        step={10000}
                        value={pt.commissionPerSession}
                        onChange={(e) =>
                          onSavePtProfile({ ...pt, commissionPerSession: Math.max(0, Number(e.target.value)) })
                        }
                        className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 bg-white font-black text-emerald-700"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
              Nhận Xét Đánh Giá Từ Học Viên ({ptReviews.length})
            </h3>
            <div className="space-y-3 max-h-[460px] overflow-y-auto">
              {ptReviews.map((r) => (
                <div key={r.id} className="p-3.5 rounded-2xl bg-amber-50/50 border border-amber-200 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-black text-slate-900">{r.ptName}</span>
                    <span className="font-black text-amber-600">{'★'.repeat(r.rating)} ({r.rating}/5)</span>
                  </div>
                  <p className="text-[11px] text-slate-500">Học viên: {r.memberName}</p>
                  <p className="text-slate-700">{r.comment}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: TỔNG HỢP CÔNG DẠY & CHỐT BẢNG LƯƠNG THÁNG (UC-15, HÌNH 3-55) ==================== */}
      {activeTab === 'PAYROLL' && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <Calculator className="w-5 h-5 text-red-600" />
                Tổng Hợp Công Dạy & Chốt Bảng Lương Hoa Hồng PT (pt_payrolls)
              </h3>
              <p className="text-xs text-slate-500">
                Công thức: Tổng thực lĩnh = Lương cứng + (Số buổi COMPLETED × Hoa hồng) + Thưởng KPI − Khấu trừ. Khóa sửa tuyệt đối (409) khi PAID.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-black"
              />
              <button
                type="button"
                onClick={handleGenerateMonthlyPayroll}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black flex items-center gap-1.5 shadow transition"
              >
                <Calculator className="w-4 h-4" />
                Tổng Hợp Kỳ {selectedMonth}
              </button>
              <button
                type="button"
                onClick={handleExportPayrollCsv}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black flex items-center gap-1.5 transition"
              >
                <Download className="w-4 h-4" />
                Xuất CSV
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {ptPayrolls.map((pay) => {
              const isLocked = pay.status === 'PAID';
              return (
                <div
                  key={pay.id}
                  className={`p-5 rounded-2xl border-2 space-y-3 ${
                    isLocked ? 'bg-emerald-50/40 border-emerald-300' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-900 text-white text-[11px] font-black">
                          Kỳ {pay.monthYear}
                        </span>
                        <h4 className="font-black text-base text-slate-900">{pay.ptName}</h4>
                        <span className="text-xs font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                          ★ {pay.ratingAvgSnapshot.toFixed(1)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Buổi hoàn thành: <strong>{pay.completedSessions} buổi</strong> ×{' '}
                        {pay.commissionRate.toLocaleString('vi-VN')}đ ={' '}
                        <strong className="text-emerald-700">{pay.commissionAmount.toLocaleString('vi-VN')}đ</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isLocked ? (
                        <span className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-black flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5" />
                          ĐÃ CHI TRẢ & KHÓA SỔ (PAID)
                        </span>
                      ) : (
                        <>
                          {pay.status === 'DRAFT' && (
                            <button
                              type="button"
                              onClick={() => handleTransitionPayrollStatus(pay, 'APPROVED')}
                              className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black transition"
                            >
                              Duyệt Bảng Lương (APPROVED)
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleTransitionPayrollStatus(pay, 'PAID')}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition"
                          >
                            Xác Nhận Chi Trả (PAID)
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Lương cứng</p>
                      <p className="text-sm font-black text-slate-900 mt-1">
                        {pay.baseSalary.toLocaleString('vi-VN')}đ
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Hoa hồng dạy</p>
                      <p className="text-sm font-black text-emerald-700 mt-1">
                        +{pay.commissionAmount.toLocaleString('vi-VN')}đ
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">Thưởng KPI (VNĐ)</label>
                      <input
                        type="number"
                        step={50000}
                        disabled={isLocked}
                        value={pay.bonusAmount}
                        onChange={(e) => handleUpdatePayrollMoney(pay, 'bonusAmount', Number(e.target.value))}
                        className="w-full mt-1 px-2 py-1 rounded-lg border border-slate-300 font-black text-sky-700 disabled:bg-slate-100"
                      />
                    </div>
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <label className="text-[10px] font-bold text-slate-500 uppercase block">Khấu trừ (VNĐ)</label>
                      <input
                        type="number"
                        step={50000}
                        disabled={isLocked}
                        value={pay.deductionAmount}
                        onChange={(e) => handleUpdatePayrollMoney(pay, 'deductionAmount', Number(e.target.value))}
                        className="w-full mt-1 px-2 py-1 rounded-lg border border-slate-300 font-black text-rose-600 disabled:bg-slate-100"
                      />
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 text-white">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Tổng thực lĩnh</p>
                      <p className="text-base font-black text-amber-400 mt-1">
                        {pay.totalPay.toLocaleString('vi-VN')}đ
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
