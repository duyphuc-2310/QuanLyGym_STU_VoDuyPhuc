import React, { useState } from 'react';
import {
  Calendar, Users, DollarSign, Star, CheckCircle2, XCircle,
  AlertTriangle, Download, Lock, PlusCircle, Calculator
} from 'lucide-react';
import {
  PtBooking,
  PtPayrollEntry,
  PtProfileConfig,
  PtReviewEntry,
  PtScheduleEntry,
} from '../../types';
import { DAY_OF_WEEK_LABELS, normalizePtCleanName } from '../../data/v4SeedData';
import { formatDateVN } from '../../utils/dateFormat';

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

const getScheduleTypeLabel = (type: PtScheduleEntry['scheduleType']) => {
  if (type === 'LEAVE_REQUEST') return 'Xin nghỉ phép';
  if (type === 'BUSY_BLOCK') return 'Báo bận';
  return 'Ca làm việc';
};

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

  // Form phân ca làm việc tuần
  const [shiftPtName, setShiftPtName] = useState(ptProfiles[0]?.ptName || 'Nguyễn Minh Tuấn (PT)');
  const [shiftDay, setShiftDay] = useState<number>(2);
  const [shiftStart, setShiftStart] = useState('07:00');
  const [shiftEnd, setShiftEnd] = useState('17:00');

  // Kỳ lương tháng (YYYY-MM)
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  // Kiểm tra lịch đã xác nhận bị trùng khi duyệt đơn nghỉ phép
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
      setBanner({ type: 'error', text: 'Giờ bắt đầu ca phải nhỏ hơn giờ kết thúc.' });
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
      reason: 'Ca làm việc tuần do quản trị phân công',
      status: 'APPROVED',
      approvedBy: adminName,
      createdAt: new Date().toISOString(),
    };
    onSavePtSchedule(newShift);
    setBanner({
      type: 'success',
      text: `Đã lưu ca làm việc ${DAY_OF_WEEK_LABELS[shiftDay]} (${shiftStart}–${shiftEnd}) cho ${shiftPtName}.`,
    });
  };

  const handleDecideLeave = (req: PtScheduleEntry, decision: 'APPROVED' | 'REJECTED') => {
    if (decision === 'APPROVED') {
      const conflicts = findConflictingBookings(req);
      if (conflicts.length > 0) {
        const proceed = window.confirm(
          `Cảnh báo trùng lịch: ${req.ptName} đang có ${conflicts.length} lịch hẹn đã xác nhận vào ngày ${formatDateVN(req.specificDate)} (${conflicts.map((c) => `${c.memberName} ${c.time}`).join(', ')}).\nBạn đã liên hệ dời lịch học viên và vẫn muốn duyệt nghỉ không?`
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
          ? `Đã duyệt đơn của ${req.ptName} (${formatDateVN(req.specificDate)} • ${req.startTime}–${req.endTime}). Khung giờ này đã được tự động khóa trên lịch đặt của hội viên.`
          : `Đã từ chối đơn của ${req.ptName}.`,
    });
  };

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
      text: `Đã tổng hợp kỳ lương ${selectedMonth} cho ${createdCount} huấn luyện viên${skippedPaid > 0 ? ` (giữ nguyên ${skippedPaid} phiếu đã chi trả)` : ''}.`,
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
        text: 'Kỳ lương này đã xác nhận chi trả và khóa sổ, không thể chỉnh sửa.',
      });
      return;
    }
    if (val < 0 || isNaN(val)) {
      setBanner({ type: 'error', text: 'Khoản thưởng hoặc khấu trừ phải lớn hơn hoặc bằng 0.' });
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
        text: 'Bảng lương này đã khóa sổ chi trả.',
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
          ? `Đã xác nhận chi trả kỳ lương ${pay.monthYear} của ${pay.ptName} (${pay.totalPay.toLocaleString('vi-VN')} đ) và khóa sổ thành công.`
          : `Đã duyệt bảng lương kỳ ${pay.monthYear} của ${pay.ptName}.`,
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
      p.status === 'PAID' ? 'Da chi tra' : p.status === 'APPROVED' ? 'Da duyet' : 'Dang nhap',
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
    <div className="max-w-7xl mx-auto space-y-5">
      {/* HEADER NỀN TRẮNG TỐI GIẢN + THANH TABS NGANG */}
      <div className="bg-white rounded-2xl border border-slate-200 px-5 sm:px-6 pt-5 sm:pt-6">
        <div className="space-y-1 pb-4">
          <p className="text-xs font-semibold text-[#E11D48]">Nhân sự &amp; tiền lương</p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#111827]">
            Nhân sự &amp; bảng lương huấn luyện viên
          </h1>
          <p className="text-xs text-slate-500">
            Phân ca làm việc theo tuần, phê duyệt đơn nghỉ phép, quản lý lương cứng – đánh giá sao và chốt bảng lương tháng.
          </p>
        </div>

        {/* Thanh Tabs ngang gọn gàng ngay dưới tiêu đề */}
        <div className="flex flex-wrap gap-1 border-t border-slate-100 pt-1">
          <button
            type="button"
            onClick={() => setActiveTab('SCHEDULES')}
            className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition ${
              activeTab === 'SCHEDULES'
                ? 'border-[#E11D48] text-[#E11D48]'
                : 'border-transparent text-slate-500 hover:text-[#111827]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Phân ca &amp; Nghỉ phép</span>
            {pendingRequestsCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#E11D48] text-white text-[10px] font-bold leading-none">
                {pendingRequestsCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('PROFILES_KPI')}
            className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition ${
              activeTab === 'PROFILES_KPI'
                ? 'border-[#E11D48] text-[#E11D48]'
                : 'border-transparent text-slate-500 hover:text-[#111827]'
            }`}
          >
            <Star className="w-4 h-4" />
            <span>Lương cứng &amp; KPI sao</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('PAYROLL')}
            className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition ${
              activeTab === 'PAYROLL'
                ? 'border-[#E11D48] text-[#E11D48]'
                : 'border-transparent text-slate-500 hover:text-[#111827]'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>Chốt bảng lương</span>
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
            banner.type === 'success'
              ? 'bg-white border-slate-200 text-[#111827]'
              : 'bg-rose-50 border-rose-200 text-[#E11D48]'
          }`}
        >
          {banner.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[#E11D48] shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* ==================== TAB 1: PHÂN CA & NGHỈ PHÉP ==================== */}
      {activeTab === 'SCHEDULES' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleAssignWorkShift}
            className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-200 space-y-4 self-start"
          >
            <div>
              <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
                <PlusCircle className="w-4 h-4 text-[#E11D48]" />
                Phân ca làm việc tuần
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Thiết lập khung giờ trực cố định cho huấn luyện viên.</p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Huấn luyện viên</label>
                <select
                  value={shiftPtName}
                  onChange={(e) => setShiftPtName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium text-[#111827] focus:outline-none focus:border-[#E11D48]"
                >
                  {ptProfiles.map((p) => (
                    <option key={p.ptName} value={p.ptName}>
                      {p.ptName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Thứ trong tuần</label>
                <select
                  value={shiftDay}
                  onChange={(e) => setShiftDay(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-medium text-[#111827] focus:outline-none focus:border-[#E11D48]"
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
                  <label className="font-semibold text-slate-600 block mb-1">Giờ bắt đầu</label>
                  <input
                    type="time"
                    value={shiftStart}
                    onChange={(e) => setShiftStart(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-medium text-[#111827] focus:outline-none focus:border-[#E11D48]"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Giờ kết thúc</label>
                  <input
                    type="time"
                    value={shiftEnd}
                    onChange={(e) => setShiftEnd(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-medium text-[#111827] focus:outline-none focus:border-[#E11D48]"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#111827] hover:bg-[#E11D48] text-white text-xs font-semibold transition"
            >
              Lưu ca làm việc
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#111827]">
                Đơn xin nghỉ phép &amp; báo bận của huấn luyện viên
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Khi phê duyệt, các khung giờ nghỉ sẽ tự động khóa trên lịch đặt của hội viên.
              </p>
            </div>

            <div className="space-y-3">
              {ptSchedules
                .filter((s) => s.scheduleType !== 'WORK_SHIFT')
                .map((req) => {
                  const conflicts = findConflictingBookings(req);
                  return (
                    <div
                      key={req.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#111827] text-sm">{req.ptName}</span>
                          <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-[11px] font-semibold">
                            {getScheduleTypeLabel(req.scheduleType)}
                          </span>
                          <span className="font-semibold text-[#E11D48] whitespace-nowrap">
                            {formatDateVN(req.specificDate)} • {req.startTime} – {req.endTime}
                          </span>
                        </div>
                        <p className="text-slate-600">Lý do: {req.reason}</p>
                        {conflicts.length > 0 && (
                          <p className="text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg font-medium inline-flex items-center gap-1">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Trùng {conflicts.length} lịch hẹn đã xác nhận: {conflicts.map((c) => c.memberName).join(', ')}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {req.status === 'PENDING' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleDecideLeave(req, 'APPROVED')}
                              className="px-3.5 py-2 rounded-xl bg-[#111827] hover:bg-[#E11D48] text-white text-xs font-semibold flex items-center gap-1.5 transition"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Phê duyệt
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDecideLeave(req, 'REJECTED')}
                              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-rose-300 hover:text-[#E11D48] text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Từ chối
                            </button>
                          </>
                        ) : (
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
                              req.status === 'APPROVED'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-rose-50 text-[#E11D48] border border-rose-200'
                            }`}
                          >
                            {req.status === 'APPROVED' ? 'Đã duyệt' : 'Đã từ chối'}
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

      {/* ==================== TAB 2: LƯƠNG CỨNG & KPI SAO ==================== */}
      {activeTab === 'PROFILES_KPI' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
            <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#E11D48]" />
              Cấu hình lương cơ bản &amp; hoa hồng theo buổi dạy
            </h3>

            <div className="space-y-3">
              {ptProfiles.map((pt) => (
                <div key={pt.ptName} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-sm text-[#111827]">{pt.ptName}</h4>
                      <p className="text-xs text-slate-500">
                        {pt.specialty} • {pt.certNames}
                      </p>
                    </div>
                    <div className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[#111827] text-xs font-semibold flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {pt.ratingAvg.toFixed(2)} / 5 ({pt.totalReviews} lượt)
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="font-semibold text-slate-600">Lương cơ bản / tháng (VNĐ)</label>
                      <input
                        type="number"
                        step={100000}
                        value={pt.baseSalary}
                        onChange={(e) =>
                          onSavePtProfile({ ...pt, baseSalary: Math.max(0, Number(e.target.value)) })
                        }
                        className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold text-[#111827] focus:outline-none focus:border-[#E11D48]"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-slate-600">Hoa hồng / buổi dạy hoàn thành (VNĐ)</label>
                      <input
                        type="number"
                        step={10000}
                        value={pt.commissionPerSession}
                        onChange={(e) =>
                          onSavePtProfile({ ...pt, commissionPerSession: Math.max(0, Number(e.target.value)) })
                        }
                        className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold text-[#111827] focus:outline-none focus:border-[#E11D48]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
            <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              Đánh giá từ học viên ({ptReviews.length})
            </h3>
            <div className="space-y-3 max-h-[460px] overflow-y-auto">
              {ptReviews.map((r) => (
                <div key={r.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#111827]">{r.ptName}</span>
                    <span className="font-semibold text-amber-600">{'★'.repeat(r.rating)} ({r.rating}/5)</span>
                  </div>
                  <p className="text-[11px] text-slate-500">Học viên: {r.memberName}</p>
                  <p className="text-slate-700 leading-relaxed">{r.comment}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: CHỐT BẢNG LƯƠNG ==================== */}
      {activeTab === 'PAYROLL' && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-[#111827] flex items-center gap-2">
                <Calculator className="w-4 h-4 text-[#E11D48]" />
                Tổng hợp công dạy &amp; chốt bảng lương tháng
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tổng thực lĩnh = Lương cứng + (Buổi dạy hoàn thành × Hoa hồng) + Thưởng KPI − Khấu trừ.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-[#111827] focus:outline-none focus:border-[#E11D48]"
              />
              <button
                type="button"
                onClick={handleGenerateMonthlyPayroll}
                className="px-3.5 py-2 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Calculator className="w-3.5 h-3.5" />
                Tổng hợp kỳ {selectedMonth}
              </button>
              <button
                type="button"
                onClick={handleExportPayrollCsv}
                className="px-3.5 py-2 rounded-xl bg-[#111827] hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5" />
                Xuất Excel
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {ptPayrolls.map((pay) => {
              const isLocked = pay.status === 'PAID';
              return (
                <div
                  key={pay.id}
                  className={`p-4 sm:p-5 rounded-xl border space-y-3 ${
                    isLocked ? 'bg-slate-50/80 border-slate-200' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[#111827] text-[11px] font-semibold">
                          Kỳ {pay.monthYear}
                        </span>
                        <h4 className="font-bold text-sm text-[#111827]">{pay.ptName}</h4>
                        <span className="text-xs font-semibold text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                          ★ {pay.ratingAvgSnapshot.toFixed(1)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Buổi dạy hoàn thành: <strong className="text-[#111827]">{pay.completedSessions} buổi</strong> ×{' '}
                        {pay.commissionRate.toLocaleString('vi-VN')} đ ={' '}
                        <strong className="text-[#111827]">{pay.commissionAmount.toLocaleString('vi-VN')} đ</strong>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isLocked ? (
                        <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold flex items-center gap-1.5">
                          <Lock className="w-3.5 h-3.5" />
                          Đã chi trả
                        </span>
                      ) : (
                        <>
                          {pay.status === 'DRAFT' && (
                            <button
                              type="button"
                              onClick={() => handleTransitionPayrollStatus(pay, 'APPROVED')}
                              className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#111827] text-[#111827] text-xs font-semibold transition"
                            >
                              Duyệt bảng lương
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleTransitionPayrollStatus(pay, 'PAID')}
                            className="px-3.5 py-2 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold transition"
                          >
                            Xác nhận chi trả
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <p className="text-[11px] font-medium text-slate-500">Lương cứng</p>
                      <p className="text-sm font-bold text-[#111827] mt-1 tabular-nums">
                        {pay.baseSalary.toLocaleString('vi-VN')} đ
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <p className="text-[11px] font-medium text-slate-500">Hoa hồng dạy</p>
                      <p className="text-sm font-bold text-emerald-700 mt-1 tabular-nums">
                        +{pay.commissionAmount.toLocaleString('vi-VN')} đ
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <label className="text-[11px] font-medium text-slate-500 block">Thưởng KPI (VNĐ)</label>
                      <input
                        type="number"
                        step={50000}
                        disabled={isLocked}
                        value={pay.bonusAmount}
                        onChange={(e) => handleUpdatePayrollMoney(pay, 'bonusAmount', Number(e.target.value))}
                        className="w-full mt-1 px-2 py-1 rounded-lg border border-slate-200 bg-white font-semibold text-[#111827] disabled:bg-slate-100 disabled:text-slate-400"
                      />
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      <label className="text-[11px] font-medium text-slate-500 block">Khấu trừ (VNĐ)</label>
                      <input
                        type="number"
                        step={50000}
                        disabled={isLocked}
                        value={pay.deductionAmount}
                        onChange={(e) => handleUpdatePayrollMoney(pay, 'deductionAmount', Number(e.target.value))}
                        className="w-full mt-1 px-2 py-1 rounded-lg border border-slate-200 bg-white font-semibold text-[#E11D48] disabled:bg-slate-100 disabled:text-slate-400"
                      />
                    </div>
                    <div className="p-3 rounded-xl bg-[#111827] text-white">
                      <p className="text-[11px] font-medium text-slate-300">Tổng thực lĩnh</p>
                      <p className="text-base font-bold text-white mt-1 tabular-nums">
                        {pay.totalPay.toLocaleString('vi-VN')} đ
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
