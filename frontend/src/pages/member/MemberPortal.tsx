import React, { useState, useEffect } from 'react';
import {
  Dumbbell, RefreshCw, Calendar, Clock, User,
  ShieldCheck, Activity, Award, Flame, CheckCircle2, ChevronRight,
  Camera, Utensils, Sparkles, MessageSquare, Bell, AlertTriangle, ClipboardList, XCircle, Star, X, CreditCard
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { VietQRCheckoutPortal, CheckoutPackageInfo } from '../../components/modals/VietQRCheckoutPortal';
import {
  Membership, PtBooking, InBodyMetric, CoachNote, SystemAccount,
  RenewalNotice, GymPackage, StandardFoodItem, NutritionLogEntry, WorkoutPlanEntry,
  PtScheduleEntry, PtReviewEntry, PtProfileConfig
} from '../../types';
import { SmartNutritionPlanner } from '../../components/nutrition/SmartNutritionPlanner';
import { InBodyProgression } from '../../components/member/InBodyProgression';
import { MemberWorkoutView } from '../../components/member/MemberWorkoutView';
import {
  checkPtSlotScheduleBlock,
  INITIAL_PT_PROFILES,
  INITIAL_PT_REVIEWS,
  INITIAL_PT_SCHEDULES,
  normalizePtCleanName,
} from '../../data/v4SeedData';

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

export const MemberPortal: React.FC<MemberPortalProps> = ({
  member,
  onBookPtSession,
  onCancelPtSession,
  ptBookings,
  coachNotes = [],
  trainers = [],
  renewalNotices = [],
  packages,
  foodItems,
  nutritionLogs,
  onAddNutritionLog,
  onDeleteNutritionLog,
  workoutPlans = [],
  onToggleWorkoutItem,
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

  // Modal Đánh giá sao PT (UC-14 & Kịch bản 22)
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
    { value: 'Nguyễn Minh Tuấn (PT)', label: 'Nguyễn Minh Tuấn (Tăng cơ - NASM)' },
    { value: 'Trần Hoàng Yến (PT)', label: 'Trần Hoàng Yến (Siết mỡ & Yoga - ACE)' },
    { value: 'Lê Văn Hùng (PT)', label: 'Lê Văn Hùng (Functional & Phục hồi)' },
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
            label: `${cleanName} (${t.department || 'HLV PT'})`,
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
  const [bookingGoal, setBookingGoal] = useState('Tăng cơ - Hypertrophy vai & ngực');

  const timeSlots = [
    '07:00 - 08:00',
    '09:00 - 10:00',
    '15:00 - 16:00',
    '17:00 - 18:00',
    '18:00 - 19:00',
    '19:15 - 20:15',
    '20:30 - 21:30',
  ];

  // Đánh giá chi tiết trạng thái từng khung giờ của HLV đang chọn trên ngày đã chọn
  const getSlotStatus = (
    slot: string
  ): {
    available: boolean;
    type: 'AVAILABLE' | 'BOOKED' | 'SELF_BOOKED' | 'SCHEDULE_BLOCKED';
    reason: string;
  } => {
    const cleanSelected = normalizePtCleanName(selectedTrainer);

    // 1. Kiểm tra ca làm việc & đơn nghỉ phép / báo bận đã duyệt của HLV (pt_schedules)
    const schedBlock = checkPtSlotScheduleBlock(selectedTrainer, bookingDate, slot, ptSchedules);
    if (schedBlock.blocked) {
      return {
        available: false,
        type: 'SCHEDULE_BLOCKED',
        reason: schedBlock.reason || 'PT không nhận lịch giờ này',
      };
    }

    // 2. Kiểm tra HLV này đã có lịch đặt nào trùng ngày & khung giờ chưa (chuẩn hóa cả "Hôm nay" & "(Buổi 1)")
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
        reason: isMine ? 'Bạn đã đặt khung giờ này' : 'HLV đã có lịch dạy',
      };
    }

    // 3. Kiểm tra chính hội viên này có đang trùng lịch với HLV khác vào đúng khung giờ đó không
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
        reason: `Bạn đã đặt với ${memberConflict.trainerName}`,
      };
    }

    return {
      available: true,
      type: 'AVAILABLE',
      reason: 'Còn trống',
    };
  };

  const slotDetails = timeSlots.map((slot) => ({
    slot,
    ...getSlotStatus(slot),
  }));
  const availableSlots = slotDetails.filter((s) => s.available);

  // Tự động chọn khung giờ trống đầu tiên mỗi khi đổi HLV, đổi ngày hoặc có lịch mới đặt
  useEffect(() => {
    const stillAvailable = availableSlots.some((s) => s.slot === bookingTime);
    if (!stillAvailable) {
      setBookingTime(availableSlots[0]?.slot || '');
    }
  }, [selectedTrainer, bookingDate, ptBookings, ptSchedules]);

  // Ca làm việc hiển thị của HLV trong ngày đã chọn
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
          ? leaves.map((l) => `${l.startTime}–${l.endTime} (${l.scheduleType === 'LEAVE_REQUEST' ? 'Nghỉ phép' : 'Báo bận'})`).join(', ')
          : null,
    };
  })();

  const myBookings = ptBookings.filter(
    (b) => b.memberName.trim().toLowerCase() === member.memberName.trim().toLowerCase()
  );

  const myCoachNotes = coachNotes.filter(
    (n) => n.memberName.trim().toLowerCase() === member.memberName.trim().toLowerCase()
  );

  // InBody biometrics sample
  const [inbody] = useState<InBodyMetric>({
    id: 1,
    date: '2026-11-18',
    weight: 68.2,
    height: 172,
    bodyFatPercent: 15.8,
    muscleMass: 33.9,
    visceralFat: 4,
    bmr: 1675,
    bmi: 23.1,
  });

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (member.remainingSessions <= 0) {
      alert('Bạn đã sử dụng hết số buổi tập cùng Huấn luyện viên (PT). Vui lòng mua thêm gói!');
      return;
    }

    if (!bookingTime) {
      alert(`HLV ${selectedTrainer} không còn khung giờ trống nào vào ngày ${bookingDate}. Vui lòng chọn ngày hoặc HLV khác!`);
      return;
    }

    const currentStatus = getSlotStatus(bookingTime);
    if (!currentStatus.available) {
      alert(
        `409 Conflict — Không thể đặt khung giờ ${bookingTime} ngày ${bookingDate}!\nLý do: ${currentStatus.reason}.\nVui lòng chọn một khung giờ CÒN TRỐNG (màu xanh) của HLV.`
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
      alert('409 Conflict: Buổi tập này đã được đánh giá trước đó! Mỗi buổi tập chỉ được đánh giá 01 lần.');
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
      comment: reviewComment.trim() || 'Buổi tập chất lượng, HLV hướng dẫn tận tâm!',
      createdAt: new Date().toISOString(),
    };
    if (onSubmitPtReview) {
      onSubmitPtReview(newReview);
    }
    setReviewComment('');
    setReviewRating(5);
    setReviewBooking(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">

      {/* Top Greeting Banner */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div>
          <span className="text-xs uppercase font-black text-city-red tracking-wider">
            {activeSection === 'PT_BOOKING' ? 'Đặt Lịch PT 1-1 & Đánh Giá HLV' : 'Thẻ Hội Viên QR 60s & Hồ Sơ InBody'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            Xin Chào, {member.memberName}!
          </h1>
          <p className="text-xs text-slate-500">
            Hợp đồng <strong>{member.contractCode}</strong> ({member.packageName}) • Trạng thái:{' '}
            <strong className="text-emerald-600">{member.status}</strong> • Hạn đến <strong>{member.endDate}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
            <span className="text-[10px] uppercase font-bold text-slate-400 block">Buổi PT Còn Lại</span>
            <p className="text-base font-black text-city-red">
              {member.remainingSessions} / {member.totalSessions}
            </p>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
            <span className="text-[10px] uppercase font-bold text-emerald-700 block">Hạn Sử Dụng</span>
            <p className="text-sm font-black text-emerald-900">{member.endDate}</p>
          </div>
          <button
            type="button"
            onClick={handleOpenMemberVietQR}
            className="px-4 py-3 rounded-2xl bg-[#DC2626] hover:bg-red-700 text-white font-black text-xs flex items-center gap-2 shadow-md shadow-red-600/20 transition"
          >
            <CreditCard className="w-4 h-4" />
            <span>Gia Hạn VietQR</span>
          </button>
        </div>
      </div>

      {/* ==================== THÔNG BÁO GIA HẠN TỪ ADMIN / HỆ THỐNG ==================== */}
      {(() => {
        const daysLeft = Math.ceil((new Date(member.endDate).getTime() - Date.now()) / 86400000);
        const myNotices = renewalNotices.filter(
          (n) =>
            n.contractCode === member.contractCode ||
            (n.memberPhone === member.memberPhone && n.memberName.toLowerCase() === member.memberName.toLowerCase())
        );
        const latestNotice = myNotices[0];
        const showAlert = latestNotice || daysLeft <= 15 || member.status === 'EXPIRED';
        if (!showAlert) return null;

        return (
          <div className="p-5 rounded-3xl bg-gradient-to-r from-amber-50 via-orange-50 to-red-50 border-2 border-amber-300 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow">
                <Bell className="w-5 h-5 animate-bounce" />
              </div>
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-red-600 text-white">
                    {daysLeft <= 0 || member.status === 'EXPIRED' ? 'Đã Hết Hạn' : `Còn ${daysLeft} ngày`}
                  </span>
                  <span className="font-black text-amber-950 text-sm">Thông Báo Gia Hạn Hợp Đồng</span>
                </div>
                <p className="text-amber-900 font-medium leading-relaxed">
                  {latestNotice
                    ? latestNotice.message
                    : `Hợp đồng ${member.contractCode} (${member.packageName}) của bạn sẽ hết hạn vào ngày ${member.endDate}. Vui lòng gia hạn tại quầy Lễ tân hoặc qua Zalo để tiếp tục tập luyện 24/7!`}
                </p>
                {latestNotice && (
                  <p className="text-[10px] text-amber-700 font-semibold">
                    Đã gửi lúc {latestNotice.sentAt} (App & Zalo ZNS)
                  </p>
                )}
              </div>
            </div>
            <a
              href="tel:19008899"
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-city-red text-white font-bold text-xs shrink-0 transition-all shadow"
            >
              Liên Hệ Gia Hạn (1900 8899)
            </a>
          </div>
        );
      })()}

      {/* ==================== SECTION 1: THẺ QR ĐỘNG 60S & HỒ SƠ INBODY ==================== */}
      {activeSection === 'CARD_INBODY' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Left: Dynamic QR E-Card */}
          <div className="lg:col-span-5 bg-gradient-to-br from-slate-950 via-slate-900 to-city-dark text-white p-6 sm:p-8 rounded-3xl shadow-xl flex flex-col justify-between space-y-6 relative overflow-hidden">

            <div className="flex justify-between items-start z-10">
              <div>
                <span className="text-[10px] uppercase tracking-widest text-city-red font-black px-2.5 py-1 rounded-full bg-white/10 border border-white/10">
                  THẺ HỘI VIÊN CHÍNH THỨC
                </span>
                <h2 className="text-2xl font-black mt-3 text-white">{member.memberName}</h2>
                <p className="text-xs text-slate-300 font-medium">{member.packageName}</p>
              </div>
              <div className="w-10 h-10 rounded-2xl bg-city-red/20 border border-city-red/40 flex items-center justify-center text-city-red">
                <Dumbbell className="w-5 h-5" />
              </div>
            </div>

            {/* Dynamic Rotating QR Code */}
            <div className="bg-white p-5 rounded-2xl text-center space-y-3 max-w-[220px] mx-auto shadow-2xl z-10">
              <div className="w-44 h-44 mx-auto flex items-center justify-center">
                <QRCodeSVG
                  key={qrTokenKey}
                  value={`CG|H|${member.contractCode}|${member.memberName}|${member.memberPhone}|${member.packageName}|${member.endDate}|${member.remainingSessions}|${qrTokenKey}`}
                  size={172}
                  level="L"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-center gap-1.5 text-xs text-slate-700 font-black">
                  <RefreshCw className="w-3.5 h-3.5 text-city-red animate-spin" />
                  <span>Tự đổi sau: <strong className="text-city-red">{countdown}s</strong></span>
                </div>
                <p className="text-[9px] text-slate-400">Chống chụp màn hình chia sẻ cho người khác</p>
              </div>

              {/* Countdown progress bar */}
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-city-red h-full transition-all duration-1000 ease-linear rounded-full"
                  style={{ width: `${(countdown / 60) * 100}%` }}
                />
              </div>
            </div>

            {/* Card Benefits Summary */}
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800 text-xs z-10">
              <div>
                <span className="text-slate-400">Thời hạn gói:</span>
                <p className="text-emerald-400 font-bold text-sm">Còn đến {member.endDate}</p>
              </div>
              <div>
                <span className="text-slate-400">Số buổi PT 1-1:</span>
                <p className="text-amber-400 font-bold text-sm">{member.remainingSessions} buổi</p>
              </div>
            </div>

          </div>

          {/* Right: InBody Biometric Card & 3-Month Tracker */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Activity className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 text-base">Hồ Sơ Chỉ Số Thể Hình InBody</h3>
                    <p className="text-xs text-slate-500">Lần đo gần nhất: {inbody.date}</p>
                  </div>
                </div>

                <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-700">
                  BMI: {inbody.bmi} (Chuẩn)
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Cân Nặng</span>
                  <p className="text-lg font-black text-slate-900 mt-0.5">{inbody.weight} kg</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Tỷ Lệ Mỡ Body</span>
                  <p className="text-lg font-black text-city-red mt-0.5">{inbody.bodyFatPercent}%</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Khối Lượng Cơ</span>
                  <p className="text-lg font-black text-emerald-600 mt-0.5">{inbody.muscleMass} kg</p>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Năng Lượng BMR</span>
                  <p className="text-lg font-black text-slate-900 mt-0.5">{inbody.bmr} kcal</p>
                </div>
              </div>
            </div>

            <InBodyProgression />
          </div>
        </div>
      )}

      {/* ==================== SECTION 2: ĐẶT LỊCH PT 1-1, GHI CHÚ & ĐÁNH GIÁ SAO ==================== */}
      {activeSection === 'PT_BOOKING' && (
        <div className="space-y-6">
          <div className="space-y-6">

            {/* PT Booking Form (Chỉ hiển thị cho gói có buổi tập PT 1-1) */}
            {hasPtPackage ? (
              <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-red-50 text-city-red flex items-center justify-center">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-black text-slate-900 text-base">Đặt Lịch Kèm 1-1 Với Huấn Luyện Viên</h3>
                      <p className="text-xs text-slate-500">
                        Gói của bạn còn <strong className="text-city-red">{member.remainingSessions} / {member.totalSessions}</strong> buổi PT 1-1
                      </p>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleBookingSubmit} className="space-y-4 text-xs pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 uppercase mb-1">Chọn Huấn Luyện Viên (PT):</label>
                      <select
                        value={selectedTrainer}
                        onChange={(e) => setSelectedTrainer(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium focus:border-city-red"
                      >
                        {trainerOptions.map((opt) => {
                          const profile = ptProfiles.find(
                            (p) => normalizePtCleanName(p.ptName) === normalizePtCleanName(opt.value)
                          );
                          const starLabel = profile
                            ? ` • ★ ${profile.ratingAvg.toFixed(1)} (${profile.totalReviews})`
                            : '';
                          return (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}{starLabel}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 uppercase mb-1">Mục Tiêu Tập Luyện:</label>
                      <input
                        type="text"
                        value={bookingGoal}
                        onChange={(e) => setBookingGoal(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium focus:border-city-red"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 uppercase mb-1">Ngày Tập:</label>
                      <input
                        type="date"
                        min={todayIso}
                        value={bookingDate}
                        onChange={(e) => setBookingDate(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium focus:border-city-red"
                      />
                    </div>

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-center">
                      <span className="text-[10px] font-black uppercase text-slate-500">
                        Ca làm việc {selectedDayShiftInfo.dayLabel} ({bookingDate})
                      </span>
                      <p className="text-xs font-black text-slate-900 mt-0.5">
                        {selectedDayShiftInfo.shiftText}
                      </p>
                      {selectedDayShiftInfo.leaveText && (
                        <p className="text-[10px] font-bold text-amber-700 mt-0.5">
                          ⚠ Khóa giờ: {selectedDayShiftInfo.leaveText}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Lưới khung giờ trống trực quan theo dữ liệu thực tế của HLV */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="font-bold text-slate-700 uppercase">
                        Chọn Khung Giờ Trống Của {selectedTrainer}:
                      </label>
                      <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Còn {availableSlots.length} / {timeSlots.length} khung giờ trống
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                      {slotDetails.map((item) => {
                        const isSelected = bookingTime === item.slot && item.available;
                        return (
                          <button
                            key={item.slot}
                            type="button"
                            disabled={!item.available}
                            onClick={() => item.available && setBookingTime(item.slot)}
                            className={`p-3 rounded-2xl border-2 text-left transition-all ${isSelected
                                ? 'bg-city-red text-white border-city-red shadow-md shadow-city-red/30 scale-[1.01]'
                                : item.available
                                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950 hover:border-city-red hover:bg-white cursor-pointer'
                                  : item.type === 'BOOKED' || item.type === 'SELF_BOOKED'
                                    ? 'bg-rose-50 border-rose-200 text-rose-800 opacity-75 cursor-not-allowed'
                                    : 'bg-slate-100 border-slate-200 text-slate-500 opacity-75 cursor-not-allowed'
                              }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-mono font-black text-xs">{item.slot}</span>
                              {isSelected ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-white shrink-0" />
                              ) : item.available ? (
                                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                              ) : (
                                <XCircle className="w-3.5 h-3.5 opacity-60 shrink-0" />
                              )}
                            </div>
                            <p
                              className={`text-[10px] font-bold mt-1 truncate ${isSelected
                                  ? 'text-red-100'
                                  : item.available
                                    ? 'text-emerald-700'
                                    : item.type === 'BOOKED' || item.type === 'SELF_BOOKED'
                                      ? 'text-rose-700'
                                      : 'text-slate-500'
                                }`}
                              title={item.reason}
                            >
                              {isSelected ? '✓ Đang chọn' : item.available ? '✓ Còn trống' : `⛔ ${item.reason}`}
                            </p>
                          </button>
                        );
                      })}
                    </div>

                    {availableSlots.length === 0 && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>
                          HLV <strong>{selectedTrainer}</strong> đã kín lịch hoặc không có ca làm việc vào ngày{' '}
                          <strong>{bookingDate}</strong>. Vui lòng chọn ngày khác hoặc đổi HLV!
                        </span>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={!bookingTime || availableSlots.length === 0}
                    className="w-full py-3 bg-gradient-to-r from-city-red to-city-accent hover:from-city-darkred hover:to-city-red disabled:from-slate-400 disabled:to-slate-400 disabled:cursor-not-allowed text-white font-black rounded-xl text-xs shadow-md shadow-city-red/30 flex items-center justify-center gap-2 transition-all hover:scale-[1.01]"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {bookingTime
                        ? `Gửi Yêu Cầu Đặt Lịch (${bookingTime} • ${bookingDate})`
                        : 'Không Có Khung Giờ Trống Để Đặt'}
                    </span>
                  </button>
                </form>

                {/* Lịch tập PT của hội viên & trạng thái PT xác nhận */}
                {myBookings.length > 0 && (
                  <div className="pt-4 border-t border-slate-100 space-y-2.5">
                    <p className="text-[11px] font-black uppercase text-slate-500 tracking-wider">
                      Lịch Tập PT Đã Đặt ({myBookings.length})
                    </p>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {myBookings.map((b) => (
                        <div key={b.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs">
                          <div>
                            <p className="font-bold text-slate-900">{b.trainerName}</p>
                            <p className="text-[11px] text-slate-500">
                              {b.time} • {b.date} • {b.goal}
                            </p>
                          </div>
                          <div className="shrink-0 flex items-center gap-1.5">
                            {b.status === 'PENDING_CONFIRM' && (
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-200">
                                ⏳ Chờ PT Xác Nhận
                              </span>
                            )}
                            {(b.status === 'CONFIRMED' || b.status === 'SCHEDULED') && (
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-700 border border-emerald-200">
                                ✅ PT Đã Xác Nhận
                              </span>
                            )}
                            {b.status === 'COMPLETED' && (() => {
                              const existingReview = ptReviews.find((r) => r.bookingId === b.id);
                              return (
                                <div className="flex items-center gap-1.5">
                                  <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-slate-200 text-slate-700">
                                    🏁 Hoàn Thành (-1 buổi)
                                  </span>
                                  {existingReview ? (
                                    <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1">
                                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                                      Đã đánh giá {existingReview.rating}/5
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setReviewBooking(b);
                                        setReviewRating(5);
                                        setReviewComment('');
                                      }}
                                      className="px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-500 hover:bg-amber-600 text-white flex items-center gap-1 shadow-sm transition"
                                    >
                                      <Star className="w-3 h-3 fill-white" />
                                      Đánh Giá PT
                                    </button>
                                  )}
                                </div>
                              );
                            })()}
                            {b.status === 'CANCELLED_ON_TIME' && (
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-slate-100 text-slate-500">
                                Đã hủy đúng hạn (0Đ)
                              </span>
                            )}
                            {b.status === 'CANCELLED_LATE' && (
                              <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-rose-100 text-rose-700">
                                Hủy trễ &lt;2h (-1 buổi)
                              </span>
                            )}
                            {onCancelPtSession &&
                              (b.status === 'PENDING_CONFIRM' || b.status === 'CONFIRMED' || b.status === 'SCHEDULED') && (
                                <button
                                  type="button"
                                  onClick={() => onCancelPtSession(b.id)}
                                  className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold flex items-center gap-1 transition"
                                  title="Hủy lịch (Trước ≥ 2h không mất buổi)"
                                >
                                  <XCircle className="w-3 h-3" />
                                  Hủy
                                </button>
                              )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-slate-50 p-6 rounded-3xl border border-slate-200 flex items-start gap-3.5 text-xs">
                <div className="w-10 h-10 rounded-2xl bg-white border border-slate-200 text-slate-600 flex items-center justify-center shrink-0 shadow-sm">
                  <Dumbbell className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-black text-slate-900 text-sm">Gói Tập Tự Do 24/7 ({member.packageName})</h3>
                  <p className="text-slate-600 leading-relaxed">
                    Tài khoản của bạn thuộc gói tập tự do không kèm buổi PT 1-1. Bạn có thể sử dụng <strong>Thẻ QR 60s</strong> để mở cửa phòng tập 24/7, theo dõi chỉ số <strong>InBody</strong> và dùng <strong>AI Dinh Dưỡng</strong>. Liên hệ Lễ tân nếu bạn muốn nâng cấp gói có HLV kèm riêng!
                  </p>
                </div>
              </div>
            )}

            {/* Ghi chú & Dặn dò từ Huấn Luyện Viên (Đồng bộ Realtime) */}
            {(hasPtPackage || myCoachNotes.length > 0) && (
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="font-black text-slate-900 text-base">Ghi Chú & Dặn Dò Từ Huấn Luyện Viên</h3>
                      <p className="text-xs text-slate-500">Đồng bộ trực tiếp từ ứng dụng của HLV PT</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    {myCoachNotes.length} ghi chú
                  </span>
                </div>

                {myCoachNotes.length > 0 ? (
                  <div className="space-y-2.5 max-h-56 overflow-y-auto">
                    {myCoachNotes.map((note) => (
                      <div key={note.id} className="p-3.5 rounded-2xl bg-blue-50/50 border border-blue-200/80 space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-black text-blue-900">{note.trainerName}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{note.createdAt}</span>
                        </div>
                        <p className="text-slate-700 leading-relaxed">{note.content}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic py-2">
                    Chưa có ghi chú nào từ Huấn luyện viên. Sau mỗi buổi tập, nhận xét và hướng dẫn từ PT sẽ hiển thị tại đây.
                  </p>
                )}
              </div>
            )}

          </div>
        </div>
      )}

      {/* ==================== MODAL ĐÁNH GIÁ SAO PT SAU BUỔI TẬP (UC-14 & KỊCH BẢN 22) ==================== */}
      {reviewBooking && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitReviewForm}
            className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200"
          >
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                <div>
                  <h4 className="font-black text-sm">Đánh Giá Chất Lượng Buổi Tập PT</h4>
                  <p className="text-[11px] text-slate-400">
                    {reviewBooking.trainerName} • {reviewBooking.date} ({reviewBooking.time})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReviewBooking(null)}
                className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="text-center space-y-2">
                <p className="text-xs font-bold text-slate-600 uppercase">Chấm điểm hài lòng (1 – 5 sao):</p>
                <div className="flex justify-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 transition hover:scale-110"
                    >
                      <Star
                        className={`w-8 h-8 ${star <= reviewRating ? 'text-amber-400 fill-amber-400' : 'text-slate-300'
                          }`}
                      />
                    </button>
                  ))}
                </div>
                <p className="text-xs font-black text-amber-600">{reviewRating} / 5 Sao</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Nhận xét về chuyên môn & thái độ hướng dẫn của HLV:
                </label>
                <textarea
                  rows={3}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="VD: HLV hướng dẫn kỹ thuật rất sát, nhiệt tình điều chỉnh bài tập và góp ý dinh dưỡng..."
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-slate-300 text-xs focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReviewBooking(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-xs font-bold"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black shadow"
                >
                  Gửi Đánh Giá & Cập Nhật Rating PT
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ==================== VIETQR CHECKOUT PORTAL (CHUẨN HÌNH 3-41) ==================== */}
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
