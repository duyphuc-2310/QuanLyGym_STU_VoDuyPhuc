import React, { useState, useEffect } from 'react';
import {
  Dumbbell, RefreshCw, Calendar, CheckCircle2,
  MessageSquare, Bell, AlertTriangle, XCircle, Star, X, CreditCard
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { VietQRCheckoutPortal, CheckoutPackageInfo } from '../../components/modals/VietQRCheckoutPortal';
import {
  Membership, PtBooking, CoachNote, SystemAccount,
  RenewalNotice, GymPackage, StandardFoodItem, NutritionLogEntry, WorkoutPlanEntry,
  PtScheduleEntry, PtReviewEntry, PtProfileConfig
} from '../../types';
import { InBodyProgression } from '../../components/member/InBodyProgression';
import {
  checkPtSlotScheduleBlock,
  INITIAL_PT_PROFILES,
  INITIAL_PT_REVIEWS,
  INITIAL_PT_SCHEDULES,
  normalizePtCleanName,
} from '../../data/v4SeedData';
import { formatDateVN } from '../../utils/dateFormat';

interface MemberPortalProps {
  member: Membership;
  onBookPtSession: (newBooking: PtBooking) => void;
  onCancelPtSession?: (bookingId: number) => void;
  ptBookings: PtBooking[];
  coachNotes?: CoachNote[];
  trainers?: SystemAccount[];
  renewalNotices?: RenewalNotice[];
  packages?: GymPackage[];
  foodItems?: StandardFoodItem[];
  nutritionLogs?: NutritionLogEntry[];
  onAddNutritionLog?: (entry: NutritionLogEntry) => void;
  onDeleteNutritionLog?: (logId: number) => void;
  workoutPlans?: WorkoutPlanEntry[];
  onToggleWorkoutItem?: (planId: number, itemId: number) => void;
  ptSchedules?: PtScheduleEntry[];
  ptReviews?: PtReviewEntry[];
  ptProfiles?: PtProfileConfig[];
  onSubmitPtReview?: (review: PtReviewEntry) => void;
  activeSection?: 'CARD_INBODY' | 'PT_BOOKING';
  onPackagePurchased?: (data: {
    buyerName: string;
    buyerPhone: string;
    buyerUsername: string;
    buyerAge: number;
    ticketCode?: string;
    package: {
      name: string;
      price: number;
      priceStr: string;
      duration: string;
      ptSessions: number;
    };
  }) => void;
}

const getFriendlyStatusLabel = (status: string): string => {
  switch (status) {
    case 'ACTIVE':
      return 'Đang hoạt động';
    case 'FROZEN':
      return 'Đang bảo lưu';
    case 'EXPIRED':
      return 'Đã hết hạn';
    default:
      return status;
  }
};

export const MemberPortal: React.FC<MemberPortalProps> = ({
  member,
  onBookPtSession,
  onCancelPtSession,
  ptBookings,
  coachNotes = [],
  trainers = [],
  renewalNotices = [],
  ptSchedules = INITIAL_PT_SCHEDULES,
  ptReviews = INITIAL_PT_REVIEWS,
  ptProfiles = INITIAL_PT_PROFILES,
  onSubmitPtReview,
  activeSection = 'CARD_INBODY',
  onPackagePurchased,
}) => {
  // VietQR Checkout Portal State cho Hội viên gia hạn / nâng cấp gói
  const [showMemberCheckout, setShowMemberCheckout] = useState(false);
  const [memberCheckoutPaid, setMemberCheckoutPaid] = useState(false);
  const [memberCheckoutPkg, setMemberCheckoutPkg] = useState<CheckoutPackageInfo>({
    name: 'CityVIP 12 Tháng',
    price: 5800000,
    priceStr: '5.800.000 VNĐ',
    duration: '12 tháng',
    ptSessions: 20,
    maxFreezeDays: 60,
    hasAiNutrition: true,
  });

  const handleOpenMemberVietQR = () => {
    setMemberCheckoutPkg({
      name: member.packageName || 'CityVIP 12 Tháng',
      price: member.packagePrice || 5800000,
      priceStr: `${(member.packagePrice || 5800000).toLocaleString('vi-VN')} VNĐ`,
      duration: member.packageName.includes('12') ? '12 tháng' : member.packageName.includes('6') ? '6 tháng' : '1 tháng',
      ptSessions: member.totalSessions || 20,
      maxFreezeDays: member.maxFreezeDays || 60,
      hasAiNutrition: member.hasAiNutrition ?? true,
    });
    setMemberCheckoutPaid(false);
    setShowMemberCheckout(true);
  };

  // Modal Đánh giá sao PT
  const [reviewBooking, setReviewBooking] = useState<PtBooking | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');

  // 60-second dynamic QR code rotation state
  const [countdown, setCountdown] = useState(60);
  const [qrTokenKey, setQrTokenKey] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setQrTokenKey(Date.now());
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // PT Booking state
  const hasPtPackage = member.totalSessions > 0;
  const defaultGymTrainers = [
    { value: 'Nguyễn Minh Tuấn (PT)', label: 'Nguyễn Minh Tuấn • Tăng cơ' },
    { value: 'Trần Hoàng Yến (PT)', label: 'Trần Hoàng Yến • Siết mỡ & Yoga' },
    { value: 'Lê Văn Hùng (PT)', label: 'Lê Văn Hùng • Phục hồi vận động' },
  ];

  const trainerOptions = (() => {
    const map = new Map<string, { value: string; label: string }>();
    trainers
      .filter((t) => t.role === 'TRAINER' && t.status === 'ACTIVE')
      .forEach((t) => {
        const cleanName = t.name.replace(/\s*\((HLV\s*)?PT\)\s*$/i, '').trim();
        const key = cleanName.toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            value: `${cleanName} (PT)`,
            label: `${cleanName}`,
          });
        }
      });
    defaultGymTrainers.forEach((dt) => {
      const cleanName = dt.value.replace(/\s*\((HLV\s*)?PT\)\s*$/i, '').trim();
      const key = cleanName.toLowerCase();
      if (!map.has(key)) {
        map.set(key, dt);
      }
    });
    return Array.from(map.values());
  })();

  const todayIso = new Date().toISOString().split('T')[0];
  const normalizeBookingDate = (d: string) => {
    const trimmed = (d || '').trim();
    if (!trimmed || trimmed.toLowerCase() === 'hôm nay') return todayIso;
    return trimmed;
  };
  const extractBaseSlot = (timeStr: string) => {
    const match = (timeStr || '').match(/\d{2}:\d{2}\s*-\s*\d{2}:\d{2}/);
    return match ? match[0].replace(/\s*-\s*/, ' - ') : (timeStr || '').trim();
  };

  const [selectedTrainer, setSelectedTrainer] = useState(
    member.assignedPtName || (trainerOptions[0]?.value || 'Nguyễn Minh Tuấn (PT)')
  );
  const [bookingDate, setBookingDate] = useState(todayIso);
  const [bookingTime, setBookingTime] = useState('');
  const [bookingGoal, setBookingGoal] = useState('Tăng cơ vai & ngực');

  const timeSlots = [
    '07:00 - 08:00',
    '09:00 - 10:00',
    '15:00 - 16:00',
    '17:00 - 18:00',
    '18:00 - 19:00',
    '19:15 - 20:15',
    '20:30 - 21:30',
  ];

  const getSlotStatus = (
    slot: string
  ): {
    available: boolean;
    type: 'AVAILABLE' | 'BOOKED' | 'SELF_BOOKED' | 'SCHEDULE_BLOCKED';
    reason: string;
  } => {
    const cleanSelected = normalizePtCleanName(selectedTrainer);

    const schedBlock = checkPtSlotScheduleBlock(selectedTrainer, bookingDate, slot, ptSchedules);
    if (schedBlock.blocked) {
      return {
        available: false,
        type: 'SCHEDULE_BLOCKED',
        reason: schedBlock.reason || 'HLV không trực giờ này',
      };
    }

    const trainerConflict = ptBookings.find((b) => {
      if (b.status !== 'PENDING_CONFIRM' && b.status !== 'CONFIRMED' && b.status !== 'SCHEDULED') {
        return false;
      }
      const cleanBooked = normalizePtCleanName(b.trainerName);
      const sameTrainer =
        cleanBooked === cleanSelected ||
        cleanBooked.includes(cleanSelected) ||
        cleanSelected.includes(cleanBooked);
      return (
        sameTrainer &&
        normalizeBookingDate(b.date) === bookingDate &&
        extractBaseSlot(b.time) === slot
      );
    });
    if (trainerConflict) {
      const isMine =
        trainerConflict.memberName.trim().toLowerCase() === member.memberName.trim().toLowerCase();
      return {
        available: false,
        type: isMine ? 'SELF_BOOKED' : 'BOOKED',
        reason: isMine ? 'Bạn đã đặt giờ này' : 'Đã có lịch',
      };
    }

    const memberConflict = ptBookings.find((b) => {
      if (b.status !== 'PENDING_CONFIRM' && b.status !== 'CONFIRMED' && b.status !== 'SCHEDULED') {
        return false;
      }
      return (
        b.memberName.trim().toLowerCase() === member.memberName.trim().toLowerCase() &&
        normalizeBookingDate(b.date) === bookingDate &&
        extractBaseSlot(b.time) === slot
      );
    });
    if (memberConflict) {
      return {
        available: false,
        type: 'SELF_BOOKED',
        reason: `Trùng lịch với ${memberConflict.trainerName}`,
      };
    }

    return {
      available: true,
      type: 'AVAILABLE',
      reason: 'Trống',
    };
  };

  const slotDetails = timeSlots.map((slot) => ({
    slot,
    ...getSlotStatus(slot),
  }));
  const availableSlots = slotDetails.filter((s) => s.available);

  useEffect(() => {
    const stillAvailable = availableSlots.some((s) => s.slot === bookingTime);
    if (!stillAvailable) {
      setBookingTime(availableSlots[0]?.slot || '');
    }
  }, [selectedTrainer, bookingDate, ptBookings, ptSchedules]);

  const selectedDayShiftInfo = (() => {
    const cleanSelected = normalizePtCleanName(selectedTrainer);
    const dObj = new Date(`${bookingDate}T00:00:00`);
    const jsDay = dObj.getDay();
    const dayOfWeek = jsDay === 0 ? 8 : jsDay + 1;
    const dayNames: Record<number, string> = {
      2: 'Thứ 2', 3: 'Thứ 3', 4: 'Thứ 4', 5: 'Thứ 5', 6: 'Thứ 6', 7: 'Thứ 7', 8: 'Chủ Nhật',
    };
    const shifts = ptSchedules.filter(
      (s) =>
        s.status === 'APPROVED' &&
        s.scheduleType === 'WORK_SHIFT' &&
        normalizePtCleanName(s.ptName) === cleanSelected &&
        s.dayOfWeek === dayOfWeek
    );
    const leaves = ptSchedules.filter(
      (s) =>
        s.status === 'APPROVED' &&
        (s.scheduleType === 'LEAVE_REQUEST' || s.scheduleType === 'BUSY_BLOCK') &&
        normalizePtCleanName(s.ptName) === cleanSelected &&
        s.specificDate === bookingDate
    );
    return {
      dayLabel: dayNames[dayOfWeek] || '',
      shiftText:
        shifts.length > 0
          ? shifts.map((s) => `${s.startTime} – ${s.endTime}`).join(', ')
          : 'Không có ca trực ngày này',
      leaveText:
        leaves.length > 0
          ? leaves
              .map((l) => `${l.startTime}–${l.endTime} (${l.scheduleType === 'LEAVE_REQUEST' ? 'Nghỉ phép' : 'Báo bận'})`)
              .join(', ')
          : null,
    };
  })();

  const myBookings = ptBookings.filter(
    (b) => b.memberName.trim().toLowerCase() === member.memberName.trim().toLowerCase()
  );

  const myCoachNotes = coachNotes.filter(
    (n) => n.memberName.trim().toLowerCase() === member.memberName.trim().toLowerCase()
  );

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (member.remainingSessions <= 0) {
      alert('Bạn đã sử dụng hết số buổi tập cùng Huấn luyện viên. Vui lòng gia hạn hoặc mua thêm gói.');
      return;
    }

    if (!bookingTime) {
      alert(`Huấn luyện viên ${selectedTrainer} không còn khung giờ trống vào ngày ${formatDateVN(bookingDate)}.`);
      return;
    }

    const currentStatus = getSlotStatus(bookingTime);
    if (!currentStatus.available) {
      alert(
        `Không thể đặt khung giờ ${bookingTime} ngày ${formatDateVN(bookingDate)} (${currentStatus.reason}). Vui lòng chọn khung giờ trống khác.`
      );
      return;
    }

    const newBooking: PtBooking = {
      id: Date.now(),
      memberName: member.memberName,
      memberPhone: member.memberPhone,
      trainerName: selectedTrainer,
      date: bookingDate,
      time: bookingTime,
      status: 'PENDING_CONFIRM',
      goal: bookingGoal,
    };

    onBookPtSession(newBooking);
  };

  const handleSubmitReviewForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewBooking) return;
    if (ptReviews.some((r) => r.bookingId === reviewBooking.id)) {
      alert('Buổi tập này đã được đánh giá trước đó.');
      setReviewBooking(null);
      return;
    }
    const newReview: PtReviewEntry = {
      id: Date.now(),
      bookingId: reviewBooking.id,
      memberName: member.memberName,
      memberPhone: member.memberPhone,
      ptName: reviewBooking.trainerName,
      rating: reviewRating,
      comment: reviewComment.trim() || 'Buổi tập chất lượng, huấn luyện viên hướng dẫn tận tâm.',
      createdAt: new Date().toISOString(),
    };
    if (onSubmitPtReview) {
      onSubmitPtReview(newReview);
    }
    setReviewComment('');
    setReviewRating(5);
    setReviewBooking(null);
  };

  const daysLeft = Math.ceil((new Date(member.endDate).getTime() - Date.now()) / 86400000);
  const myNotices = renewalNotices.filter(
    (n) =>
      n.contractCode === member.contractCode ||
      (n.memberPhone === member.memberPhone && n.memberName.toLowerCase() === member.memberName.toLowerCase())
  );
  const latestNotice = myNotices[0];
  const showRenewalAlert = Boolean(latestNotice || daysLeft <= 15 || member.status === 'EXPIRED');

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* ==================== SECTION 1: THẺ QR & INBODY ==================== */}
      {activeSection === 'CARD_INBODY' && (
        <>
          {/* Dải chào mừng gọn 1 dòng — chỉ hiện ở trang tổng quan đầu tiên */}
          <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
              <span className="text-sm font-bold text-[#111827]">Xin chào, {member.memberName}</span>
              <span className="text-slate-300 hidden sm:inline">|</span>
              <span className="text-slate-500">
                Hợp đồng <strong className="text-[#111827]">{member.contractCode}</strong> • {member.packageName}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[11px]">
                {getFriendlyStatusLabel(member.status)}
              </span>
            </div>

            <button
              type="button"
              onClick={handleOpenMemberVietQR}
              className="px-3.5 py-2 rounded-xl bg-[#E11D48] hover:bg-rose-700 text-white font-semibold text-xs inline-flex items-center gap-1.5 transition"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>Gia hạn VietQR</span>
            </button>
          </div>

          {/* Thông báo gia hạn gọn gàng (chỉ hiện khi sắp hết hạn) */}
          {showRenewalAlert && (
            <div className="px-4 py-3 rounded-2xl bg-white border border-rose-200 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5">
                <Bell className="w-4 h-4 text-[#E11D48] shrink-0" />
                <p className="text-slate-700">
                  <strong className="text-[#111827]">
                    {daysLeft <= 0 || member.status === 'EXPIRED' ? 'Hợp đồng đã hết hạn:' : `Còn ${daysLeft} ngày:`}
                  </strong>{' '}
                  {latestNotice
                    ? latestNotice.message
                    : `Gói ${member.packageName} sẽ hết hạn ngày ${formatDateVN(member.endDate)}.`}
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenMemberVietQR}
                className="px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-[#E11D48] text-white font-semibold text-xs transition shrink-0"
              >
                Gia hạn ngay
              </button>
            </div>
          )}

          {/* Bố cục 2 cột gọn trong 1 màn hình desktop */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Cột trái (4/12): Thẻ QR 60s thu gọn chiều cao vừa khít 1 màn hình */}
            <div className="lg:col-span-4 bg-[#111827] text-white p-5 rounded-2xl border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400">
                    Thẻ Hội Viên Điện Tử
                  </p>
                  <h2 className="text-base font-bold text-white truncate mt-0.5">{member.memberName}</h2>
                  <p className="text-xs text-slate-400 truncate">{member.packageName}</p>
                </div>
                <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-[#E11D48] shrink-0">
                  <Dumbbell className="w-4 h-4" />
                </div>
              </div>

              {/* Mã QR động 60s */}
              <div className="bg-white p-4 rounded-xl text-center space-y-2.5 max-w-[210px] mx-auto">
                <div className="flex items-center justify-center">
                  <QRCodeSVG
                    key={qrTokenKey}
                    value={`CG|H|${member.contractCode}|${member.memberName}|${member.memberPhone}|${member.packageName}|${member.endDate}|${member.remainingSessions}|${qrTokenKey}`}
                    size={148}
                    level="L"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-center gap-1.5 text-[11px] font-semibold text-slate-700">
                    <RefreshCw className="w-3 h-3 text-[#E11D48]" />
                    <span>
                      Đổi mã sau <strong className="text-[#E11D48] tabular-nums">{countdown}s</strong>
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden">
                    <div
                      className="bg-[#E11D48] h-full transition-all duration-1000 ease-linear rounded-full"
                      style={{ width: `${(countdown / 60) * 100}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Hạn thẻ & Số buổi PT */}
              <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-white/10 text-xs">
                <div>
                  <span className="text-[11px] text-slate-400 block">Hạn sử dụng</span>
                  <span className="font-bold text-white">{formatDateVN(member.endDate)}</span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-400 block">Buổi PT còn lại</span>
                  <span className="font-bold text-white">
                    {member.remainingSessions} / {member.totalSessions} buổi
                  </span>
                </div>
              </div>
            </div>

            {/* Cột phải (8/12): 1 khối InBody duy nhất (4 chỉ số + 2 tab Biểu đồ / Lịch sử) */}
            <div className="lg:col-span-8">
              <InBodyProgression />
            </div>
          </div>
        </>
      )}

      {/* ==================== SECTION 2: ĐẶT LỊCH PT ==================== */}
      {activeSection === 'PT_BOOKING' && (
        <div className="space-y-5">
          {hasPtPackage ? (
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-5">
              {/* Tiêu đề gọn không lặp Xin chào */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-[#111827] flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#E11D48]" />
                    Đặt lịch tập 1-1 cùng Huấn luyện viên
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Chọn huấn luyện viên, ngày tập và khung giờ còn trống.
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-slate-100 text-xs font-semibold text-[#111827]">
                  Còn <strong className="text-[#E11D48]">{member.remainingSessions}</strong> / {member.totalSessions} buổi
                </span>
              </div>

              <form onSubmit={handleBookingSubmit} className="space-y-5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1.5">Huấn luyện viên</label>
                    <select
                      value={selectedTrainer}
                      onChange={(e) => setSelectedTrainer(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#111827] focus:outline-none focus:border-[#E11D48]"
                    >
                      {trainerOptions.map((opt) => {
                        const profile = ptProfiles.find(
                          (p) => normalizePtCleanName(p.ptName) === normalizePtCleanName(opt.value)
                        );
                        const starLabel = profile ? ` • ★ ${profile.ratingAvg.toFixed(1)}` : '';
                        return (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}{starLabel}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1.5">Ngày tập</label>
                    <input
                      type="date"
                      min={todayIso}
                      value={bookingDate}
                      onChange={(e) => setBookingDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#111827] focus:outline-none focus:border-[#E11D48]"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-600 mb-1.5">Nội dung buổi tập</label>
                    <input
                      type="text"
                      value={bookingGoal}
                      onChange={(e) => setBookingGoal(e.target.value)}
                      placeholder="VD: Tăng cơ ngực & vai"
                      className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-xs font-medium text-[#111827] focus:outline-none focus:border-[#E11D48]"
                    />
                  </div>
                </div>

                {/* Ca trực & Khung giờ tối giản (Trắng viền xám = Trống, Xám mờ = Đã đặt, Đỏ = Đang chọn) */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="text-slate-600">
                      Ca trực {selectedDayShiftInfo.dayLabel} ({formatDateVN(bookingDate)}):{' '}
                      <strong className="text-[#111827]">{selectedDayShiftInfo.shiftText}</strong>
                      {selectedDayShiftInfo.leaveText && (
                        <span className="ml-2 text-slate-500">• Khóa: {selectedDayShiftInfo.leaveText}</span>
                      )}
                    </div>
                    <span className="text-slate-500 font-medium">
                      Còn <strong className="text-[#111827]">{availableSlots.length}</strong>/{timeSlots.length} khung giờ trống
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                    {slotDetails.map((item) => {
                      const isSelected = bookingTime === item.slot && item.available;
                      return (
                        <button
                          key={item.slot}
                          type="button"
                          disabled={!item.available}
                          onClick={() => item.available && setBookingTime(item.slot)}
                          className={`p-3 rounded-xl border text-left transition ${
                            isSelected
                              ? 'bg-[#E11D48] text-white border-[#E11D48] shadow-sm'
                              : item.available
                              ? 'bg-white border-slate-200 text-[#111827] hover:border-slate-400 cursor-pointer'
                              : 'bg-slate-100 border-slate-200/80 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          <p className="font-mono font-bold text-xs">{item.slot}</p>
                          <p
                            className={`text-[10px] mt-1 truncate ${
                              isSelected ? 'text-rose-100 font-semibold' : item.available ? 'text-slate-500' : 'text-slate-400'
                            }`}
                            title={item.reason}
                          >
                            {isSelected ? 'Đang chọn' : item.reason}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {availableSlots.length === 0 && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-xs flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>
                        Huấn luyện viên <strong>{selectedTrainer}</strong> không còn giờ trống vào ngày{' '}
                        <strong>{formatDateVN(bookingDate)}</strong>. Vui lòng chọn ngày khác.
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={!bookingTime || availableSlots.length === 0}
                    className="w-full sm:w-auto px-6 py-3 bg-[#E11D48] hover:bg-rose-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold rounded-xl text-xs inline-flex items-center justify-center gap-2 transition"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {bookingTime
                        ? `Gửi yêu cầu đặt lịch (${bookingTime} • ${formatDateVN(bookingDate)})`
                        : 'Không có khung giờ trống'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 flex items-start gap-3.5 text-xs">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3 className="font-bold text-[#111827] text-sm">Gói tập tự do ({member.packageName})</h3>
                <p className="text-slate-500 leading-relaxed">
                  Gói hiện tại chưa bao gồm buổi tập kèm 1-1 với huấn luyện viên. Bạn có thể nâng cấp gói bất kỳ lúc nào qua VietQR.
                </p>
              </div>
            </div>
          )}

          {/* Lịch đã đặt & Ghi chú HLV (2 cột gọn gàng) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Lịch tập đã đặt */}
            <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#111827]">Lịch tập đã đặt ({myBookings.length})</h3>
              </div>

              {myBookings.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">Bạn chưa có lịch hẹn nào.</p>
              ) : (
                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {myBookings.map((b) => {
                    const existingReview = ptReviews.find((r) => r.bookingId === b.id);
                    return (
                      <div key={b.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-semibold text-[#111827]">{b.trainerName}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {b.time} • {formatDateVN(b.date)} • {b.goal}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {b.status === 'PENDING_CONFIRM' && (
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold">
                              Chờ xác nhận
                            </span>
                          )}
                          {(b.status === 'CONFIRMED' || b.status === 'SCHEDULED') && (
                            <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-semibold">
                              Đã xác nhận
                            </span>
                          )}
                          {b.status === 'COMPLETED' && (
                            <>
                              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-semibold">
                                Hoàn thành
                              </span>
                              {existingReview ? (
                                <span className="px-2.5 py-1 rounded-lg border border-slate-200 text-[#111827] text-[11px] font-semibold inline-flex items-center gap-1">
                                  <Star className="w-3 h-3 fill-[#E11D48] text-[#E11D48]" />
                                  {existingReview.rating}/5
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReviewBooking(b);
                                    setReviewRating(5);
                                    setReviewComment('');
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[#E11D48] hover:bg-rose-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 transition"
                                >
                                  <Star className="w-3 h-3" />
                                  Đánh giá
                                </button>
                              )}
                            </>
                          )}
                          {b.status === 'CANCELLED_ON_TIME' && (
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-400 text-[11px] font-medium">
                              Đã hủy
                            </span>
                          )}
                          {b.status === 'CANCELLED_LATE' && (
                            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 text-[11px] font-medium">
                              Hủy trễ (-1 buổi)
                            </span>
                          )}
                          {onCancelPtSession &&
                            (b.status === 'PENDING_CONFIRM' || b.status === 'CONFIRMED' || b.status === 'SCHEDULED') && (
                              <button
                                type="button"
                                onClick={() => onCancelPtSession(b.id)}
                                className="px-2 py-1 rounded-lg border border-slate-200 hover:border-rose-300 hover:text-[#E11D48] text-slate-500 text-[11px] font-semibold inline-flex items-center gap-1 transition"
                              >
                                <XCircle className="w-3 h-3" />
                                Hủy
                              </button>
                            )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Ghi chú từ Huấn luyện viên */}
            <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-slate-500" />
                  Ghi chú từ Huấn luyện viên
                </h3>
                <span className="text-xs text-slate-400">{myCoachNotes.length}</span>
              </div>

              {myCoachNotes.length > 0 ? (
                <div className="space-y-2.5 max-h-72 overflow-y-auto">
                  {myCoachNotes.map((note) => (
                    <div key={note.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#111827]">{note.trainerName}</span>
                        <span className="text-[11px] text-slate-400">{note.createdAt}</span>
                      </div>
                      <p className="text-slate-600 leading-relaxed">{note.content}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 py-6 text-center">
                  Chưa có ghi chú nào từ huấn luyện viên.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL ĐÁNH GIÁ SAO PT ==================== */}
      {reviewBooking && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReviewForm}
            className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-xl border border-slate-200"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-sm text-[#111827]">Đánh giá buổi tập</h4>
                <p className="text-xs text-slate-500">
                  {reviewBooking.trainerName} • {formatDateVN(reviewBooking.date)} ({reviewBooking.time})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewBooking(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="text-center space-y-2">
                <p className="text-xs font-medium text-slate-500">Mức độ hài lòng của bạn</p>
                <div className="flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 transition hover:scale-110"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= reviewRating ? 'text-[#E11D48] fill-[#E11D48]' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <p className="text-xs font-bold text-[#111827]">{reviewRating} / 5 sao</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Nhận xét về buổi tập
                </label>
                <textarea
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Chia sẻ trải nghiệm của bạn với huấn luyện viên..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#E11D48]"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewBooking(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#E11D48] hover:bg-rose-700 text-white text-xs font-semibold"
                >
                  Gửi đánh giá
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL THANH TOÁN VIETQR ==================== */}
      <VietQRCheckoutPortal
        isOpen={showMemberCheckout}
        onClose={() => setShowMemberCheckout(false)}
        selectedPackage={memberCheckoutPkg}
        buyerName={member.memberName}
        buyerPhone={member.memberPhone}
        isBuyerLocked={true}
        isPaidSuccess={memberCheckoutPaid}
        onConfirmPayment={(orderCode) => {
          setMemberCheckoutPaid(true);
          if (onPackagePurchased) {
            onPackagePurchased({
              buyerName: member.memberName,
              buyerPhone: member.memberPhone,
              buyerUsername: member.memberPhone,
              buyerAge: 23,
              ticketCode: orderCode,
              package: {
                name: memberCheckoutPkg.name,
                price: memberCheckoutPkg.price,
                priceStr: memberCheckoutPkg.priceStr,
                duration: memberCheckoutPkg.duration,
                ptSessions: memberCheckoutPkg.ptSessions,
              },
            });
          }
        }}
      />
    </div>
  );
};
