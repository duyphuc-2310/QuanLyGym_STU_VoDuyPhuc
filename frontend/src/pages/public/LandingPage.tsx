import React, { useState, useEffect } from 'react';
import {
  Dumbbell, Sparkles, Calculator, QrCode, CheckCircle2,
  ArrowRight, ShieldCheck, Check, X, Clock, User, Star, Ticket,
  MapPin, Smartphone, CreditCard, Lock, LogOut, Camera, Utensils,
  Menu, Flame, Activity, Award
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Lead, ZaloZnsMessage, User as UserType } from '../../types';
import { ZaloNotificationModal } from '../../components/modals/ZaloNotificationModal';

interface LandingPageProps {
  currentUser?: UserType | null;
  isAccountActive?: boolean;
  accounts?: any[];
  onRegisterTrial?: (lead: Lead) => void;
  onOpenLogin?: () => void;
  onMemberAuthSuccess?: (newUser: UserType, rawPassword?: string) => void;
  onPackagePurchased?: (purchaseData: {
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
  onGoToPortal?: () => void;
  onLogout?: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  currentUser,
  isAccountActive = false,
  onRegisterTrial,
  onOpenLogin,
  onPackagePurchased,
  onGoToPortal,
  onLogout,
}) => {
  // Scroll-aware header & mobile menu
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // BMI & TDEE Calculator State
  const [weight, setWeight] = useState<number>(68);
  const [height, setHeight] = useState<number>(172);
  const [age, setAge] = useState<number>(24);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [activity, setActivity] = useState<number>(1.55);
  const [goal, setGoal] = useState<'lose' | 'maintain' | 'gain'>('lose');

  // Lead Booking Form State (E-Pass Trial)
  const [bookingForm, setBookingForm] = useState({
    name: '',
    phone: '',
    service: 'Tập 1-1 Cùng Huấn Luyện Viên Cá Nhân (PT)',
  });

  // Zalo ZNS Modal State
  const [showZaloModal, setShowZaloModal] = useState<boolean>(false);
  const [zaloMessage, setZaloMessage] = useState<ZaloZnsMessage | null>(null);

  // E-Pass Ticket Modal State
  const [showTicketModal, setShowTicketModal] = useState<boolean>(false);
  const [ticketData, setTicketData] = useState<{
    code: string;
    name: string;
    phone: string;
    branch: string;
    service: string;
    date: string;
  } | null>(null);

  useEffect(() => {
    if (currentUser) {
      setBookingForm((prev) => ({
        ...prev,
        name: currentUser.name,
        phone: currentUser.phone,
      }));
    }
  }, [currentUser]);

  // VietQR Checkout Modal State
  const [showCheckoutModal, setShowCheckoutModal] = useState<boolean>(false);
  const [checkoutBuyerName, setCheckoutBuyerName] = useState<string>('');
  const [checkoutBuyerPhone, setCheckoutBuyerPhone] = useState<string>('');
  const [selectedPackage, setSelectedPackage] = useState<{
    name: string;
    price: number;
    priceStr: string;
    duration: string;
    ptSessions: number;
  } | null>(null);
  const [countdown, setCountdown] = useState<number>(900);
  const [isPaidSuccess, setIsPaidSuccess] = useState<boolean>(false);

  // GroupX Day Filter State
  const [activeDayFilter, setActiveDayFilter] = useState<string>('all');

  // BMI & TDEE Calculation
  const hm = Math.max(0.5, height / 100);
  const bmi = (weight / (hm * hm)).toFixed(1);
  const bmiNum = parseFloat(bmi);
  let bmr = 10 * weight + 6.25 * height - 5 * age;
  bmr = gender === 'male' ? bmr + 5 : bmr - 161;
  const tdee = Math.round(bmr * activity);
  let targetCalo = tdee;
  if (goal === 'lose') targetCalo = tdee - 500;
  if (goal === 'gain') targetCalo = tdee + 400;

  useEffect(() => {
    let timer: any;
    if (showCheckoutModal && countdown > 0 && !isPaidSuccess) {
      timer = setInterval(() => {
        setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [showCheckoutModal, countdown, isPaidSuccess]);

  const formatCountdown = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Xác nhận thanh toán VietQR
  const handleConfirmPayment = () => {
    const buyerName = (currentUser?.name || checkoutBuyerName || bookingForm.name).trim();
    const buyerPhone = (currentUser?.phone || checkoutBuyerPhone || bookingForm.phone).trim();

    if (!buyerName || !buyerPhone) {
      alert('Vui lòng nhập đầy đủ Họ tên và Số điện thoại để Admin cấp tài khoản hội viên.');
      return;
    }

    const orderCode = 'PAY-' + Math.floor(100000 + Math.random() * 900000);
    setIsPaidSuccess(true);

    if (selectedPackage && onPackagePurchased) {
      const buyerUsername = currentUser?.username || buyerPhone;
      const buyerAge = currentUser?.age || 23;
      onPackagePurchased({
        buyerName,
        buyerPhone,
        buyerUsername,
        buyerAge,
        ticketCode: orderCode,
        package: selectedPackage,
      });
    }

    if (selectedPackage) {
      const newZns: ZaloZnsMessage = {
        id: 'ZNS-PAY-' + Date.now(),
        recipientName: buyerName,
        recipientPhone: buyerPhone,
        templateType: 'CONTRACT_ACTIVATED',
        ticketCode: orderCode,
        contractCode: orderCode,
        branchName: 'CITYGYM STU Campus (180 Cao Lỗ, Q8)',
        sentAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        status: 'DELIVERED',
        customData: {
          packageName: selectedPackage.name,
          price: selectedPackage.priceStr,
        },
      };
      setZaloMessage(newZns);
      setTimeout(() => setShowZaloModal(true), 600);
    }
  };

  const executeBooking = (userName: string, userPhone: string) => {
    const code = 'TRIAL-' + Math.floor(100000 + Math.random() * 900000);
    setTicketData({
      code,
      name: userName,
      phone: userPhone,
      branch: 'CITYGYM STU Campus - 180 Cao Lỗ, Quận 8',
      service: bookingForm.service,
      date: new Date().toLocaleDateString('vi-VN'),
    });
    setShowTicketModal(true);

    const newZns: ZaloZnsMessage = {
      id: 'ZNS-' + Date.now(),
      recipientName: userName,
      recipientPhone: userPhone,
      templateType: 'TRIAL_EPASS',
      ticketCode: code,
      branchName: 'CITYGYM STU Campus (Trụ Sở Duy Nhất)',
      sentAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      status: 'DELIVERED',
    };
    setZaloMessage(newZns);
    setTimeout(() => setShowZaloModal(true), 600);

    if (onRegisterTrial) {
      const newLead: Lead = {
        id: Date.now(),
        ticketCode: code,
        fullName: userName,
        phone: userPhone,
        service: `${bookingForm.service} (STU Campus Q8)`,
        status: 'NEW',
        date: new Date().toISOString().split('T')[0],
      };
      onRegisterTrial(newLead);
    }
  };

  const handleBookingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const userName = (currentUser?.name || bookingForm.name).trim();
    const userPhone = (currentUser?.phone || bookingForm.phone).trim();
    if (!userName || !userPhone) {
      alert('Vui lòng nhập đầy đủ Họ tên và Số điện thoại để nhận vé E-Pass 0Đ.');
      return;
    }
    executeBooking(userName, userPhone);
  };

  const handleOpenCheckout = (pkg: { name: string; price: number; priceStr: string; duration: string; ptSessions: number }) => {
    setSelectedPackage(pkg);
    setCheckoutBuyerName(currentUser?.name || bookingForm.name || '');
    setCheckoutBuyerPhone(currentUser?.phone || bookingForm.phone || '');
    setCountdown(900);
    setIsPaidSuccess(false);
    setShowCheckoutModal(true);
  };

  const groupClasses = [
    {
      id: 1,
      name: 'Yoga Vinyasa Phục Hồi',
      type: 'YOGA',
      days: ['t2', 't4', 't6'],
      daysLabel: 'T2 • T4 • T6',
      time: '06:30 - 07:30',
      trainer: 'HLV Hoàng Yến (ACE)',
      desc: 'Kéo giãn toàn thân, giải tỏa áp lực cổ vai gáy và cân bằng nhịp thở.',
    },
    {
      id: 2,
      name: 'HIIT Metabolic Burn',
      type: 'CARDIO',
      days: ['t3', 't5', 't7-cn'],
      daysLabel: 'T3 • T5 • CN',
      time: '18:00 - 19:00',
      trainer: 'HLV Quốc Bảo',
      desc: 'Đốt cháy 600–800 kcal với chuỗi bài tập ngắt quãng cường độ cao.',
    },
    {
      id: 3,
      name: 'Zumba Energy Flow',
      type: 'DANCE',
      days: ['t2', 't4', 't6', 't7-cn'],
      daysLabel: 'T2 • T4 • T6 • T7',
      time: '19:15 - 20:15',
      trainer: 'HLV Minh Thư',
      desc: 'Đốt mỡ tự nhiên và giải phóng năng lượng trên nền nhạc Latin sôi động.',
    },
    {
      id: 4,
      name: 'BodyPump Strength',
      type: 'STRENGTH',
      days: ['t3', 't5', 't7-cn'],
      daysLabel: 'T3 • T5 • T7',
      time: '17:30 - 18:30',
      trainer: 'HLV Minh Tuấn (NASM)',
      desc: 'Tăng sức bền cơ bắp và định hình vóc dáng với tạ thanh đòn theo nhịp nhạc.',
    },
  ];

  const filteredClasses = groupClasses.filter((c) =>
    activeDayFilter === 'all' ? true : c.days.includes(activeDayFilter)
  );

  return (
    <div className="min-h-screen bg-white text-neutral-950 font-sans selection:bg-[#DC2626] selection:text-white">

      {/* ==================== 1. STICKY BARRY'S-STYLE HEADER ==================== */}
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          isScrolled
            ? 'bg-white/95 backdrop-blur-md border-b border-neutral-200 shadow-sm text-neutral-950'
            : 'bg-gradient-to-b from-black/80 to-transparent text-white'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          {/* Brand Wordmark */}
          <a href="#" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#DC2626] flex items-center justify-center text-white shadow-md">
              <Dumbbell className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div className="leading-none">
              <span className="font-black text-xl tracking-tight uppercase">
                CITY<span className="text-[#DC2626]">GYM</span>
              </span>
              <span
                className={`block text-[9px] font-bold uppercase tracking-[0.2em] mt-0.5 ${
                  isScrolled ? 'text-neutral-500' : 'text-neutral-300'
                }`}
              >
                STU CAMPUS 24/7
              </span>
            </div>
          </a>

          {/* Center Navigation */}
          <nav className="hidden lg:flex items-center gap-7 text-[11px] font-extrabold uppercase tracking-[0.14em]">
            <a href="#experience" className="hover:text-[#DC2626] transition-colors">Trải Nghiệm</a>
            <a href="#format" className="hover:text-[#DC2626] transition-colors">Phương Pháp</a>
            <a href="#amenities" className="hover:text-[#DC2626] transition-colors">Tiện Ích</a>
            <a href="#packages" className="hover:text-[#DC2626] transition-colors">Gói Tập</a>
            <a href="#ai-nutrition" className="hover:text-[#DC2626] transition-colors">AI Dinh Dưỡng</a>
          </nav>

          {/* Right Pill CTAs */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            <a
              href="#trial-section"
              className={`px-5 py-2.5 rounded-full text-[11px] font-black uppercase tracking-wider transition-all ${
                isScrolled
                  ? 'bg-black text-white hover:bg-[#DC2626]'
                  : 'bg-white text-black hover:bg-[#DC2626] hover:text-white'
              }`}
            >
              Tập Thử 0Đ
            </a>

            {currentUser && isAccountActive && onGoToPortal ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={onGoToPortal}
                  className="px-5 py-2.5 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-600 hover:bg-emerald-700 text-white transition-all flex items-center gap-1.5"
                >
                  <span>Cổng Hội Viên</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                {onLogout && (
                  <button
                    onClick={onLogout}
                    title="Đăng xuất"
                    className={`p-2.5 rounded-full border transition-all ${
                      isScrolled
                        ? 'border-neutral-300 text-neutral-700 hover:border-[#DC2626] hover:text-[#DC2626]'
                        : 'border-white/40 text-white hover:border-white'
                    }`}
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ) : (
              <button
                onClick={onOpenLogin}
                className={`px-5 py-2.5 rounded-full text-[11px] font-black uppercase tracking-wider border transition-all ${
                  isScrolled
                    ? 'border-neutral-900 text-neutral-900 hover:bg-neutral-900 hover:text-white'
                    : 'border-white/60 text-white hover:bg-white hover:text-black'
                }`}
              >
                Đăng Nhập
              </button>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileNavOpen((prev) => !prev)}
            className={`lg:hidden p-2 rounded-xl border ${
              isScrolled ? 'border-neutral-300 text-neutral-900' : 'border-white/30 text-white'
            }`}
            aria-label="Mở menu"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="lg:hidden bg-black text-white px-5 py-5 space-y-3 border-t border-neutral-800">
            <div className="grid grid-cols-2 gap-2 text-xs font-bold uppercase tracking-wider">
              <a href="#experience" onClick={() => setMobileNavOpen(false)} className="py-2 hover:text-[#DC2626]">Trải Nghiệm</a>
              <a href="#format" onClick={() => setMobileNavOpen(false)} className="py-2 hover:text-[#DC2626]">Phương Pháp</a>
              <a href="#amenities" onClick={() => setMobileNavOpen(false)} className="py-2 hover:text-[#DC2626]">Tiện Ích</a>
              <a href="#packages" onClick={() => setMobileNavOpen(false)} className="py-2 hover:text-[#DC2626]">Gói Tập</a>
              <a href="#ai-nutrition" onClick={() => setMobileNavOpen(false)} className="py-2 hover:text-[#DC2626]">AI Dinh Dưỡng</a>
              <a href="#bmi-tool" onClick={() => setMobileNavOpen(false)} className="py-2 hover:text-[#DC2626]">Đo BMI/TDEE</a>
            </div>
            <div className="flex gap-2 pt-2 border-t border-neutral-800">
              <a
                href="#trial-section"
                onClick={() => setMobileNavOpen(false)}
                className="flex-1 py-2.5 rounded-full bg-[#DC2626] text-white text-center text-xs font-black uppercase"
              >
                Tập Thử 0Đ
              </a>
              <button
                onClick={() => {
                  setMobileNavOpen(false);
                  if (currentUser && isAccountActive && onGoToPortal) onGoToPortal();
                  else if (onOpenLogin) onOpenLogin();
                }}
                className="flex-1 py-2.5 rounded-full border border-white/40 text-white text-xs font-black uppercase"
              >
                {currentUser && isAccountActive ? 'Cổng Hội Viên' : 'Đăng Nhập'}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ==================== 2. FULL-BLEED CRIMSON HERO + STUDIO WIDGET ==================== */}
      <section className="relative min-h-[92vh] bg-[#070707] text-white flex items-center pt-28 pb-24 overflow-hidden">
        {/* Atmospheric Red-Room Background */}
        <div
          className="absolute inset-0 bg-cover bg-center opacity-35"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1600&auto=format&fit=crop&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/85 to-[#DC2626]/30" />
        <div className="absolute -bottom-20 -right-20 w-[520px] h-[520px] rounded-full bg-[#DC2626]/25 blur-[120px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Hero Copy */}
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-[#EF4444]">
              CITYGYM • STU CAMPUS QUẬN 8
            </p>
            <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-black uppercase tracking-tight leading-[1.02]">
              CHUẨN TẬP LUYỆN
              <span className="block text-[#DC2626]">THÔNG MINH 24/7.</span>
            </h1>
            <p className="text-sm sm:text-base text-neutral-300 max-w-xl leading-relaxed">
              Không gian chuẩn quốc tế mở cửa 24/7, kết hợp Huấn luyện viên cá nhân 1-1, thẻ QR Check-in bảo mật và trợ lý AI theo dõi dinh dưỡng mỗi ngày.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#trial-section"
                className="px-7 py-3.5 rounded-full bg-[#DC2626] hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider shadow-lg shadow-red-600/30 transition-all flex items-center gap-2"
              >
                <Ticket className="w-4 h-4" />
                <span>Nhận Vé Tập Thử 0Đ</span>
              </a>
              <a
                href="#packages"
                className="px-7 py-3.5 rounded-full border border-white/30 hover:border-white text-white text-xs font-black uppercase tracking-wider transition-all"
              >
                Xem Bảng Giá
              </a>
            </div>
          </div>

          {/* Right: Barry's-style Embedded Studio Card */}
          <div className="lg:col-span-5">
            <div className="bg-white text-neutral-950 rounded-3xl p-7 shadow-2xl space-y-5 border border-white/10">
              <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#DC2626]">
                    CƠ SỞ DUY NHẤT
                  </span>
                  <h2 className="text-lg font-black uppercase tracking-tight mt-0.5">
                    CITYGYM STU CAMPUS
                  </h2>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black uppercase">
                  Mở 24/7
                </span>
              </div>

              <div className="space-y-3 text-xs text-neutral-600">
                <p className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-neutral-900">180 Cao Lỗ, Phường 4, Quận 8, TP.HCM</strong>
                    <br />
                    Khuôn viên Đại học Công nghệ Sài Gòn (STU)
                  </span>
                </p>
                <p className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-[#DC2626] shrink-0" />
                  <span>Hoạt động xuyên suốt <strong className="text-neutral-900">24/7/365 ngày</strong></span>
                </p>
                <p className="flex items-center gap-2.5">
                  <QrCode className="w-4 h-4 text-[#DC2626] shrink-0" />
                  <span>Check-in cửa xoay <strong className="text-neutral-900">QR động 60s & Zalo E-Pass</strong></span>
                </p>
              </div>

              <div className="pt-2 space-y-2.5">
                <a
                  href="#trial-section"
                  className="w-full py-3.5 rounded-full bg-black hover:bg-[#DC2626] text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-colors"
                >
                  <span>Đặt Vé Trải Nghiệm 03 Ngày</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
                <p className="text-[11px] text-center text-neutral-500">
                  Hotline hỗ trợ: <strong className="text-neutral-800">1900 8899</strong>
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 3. THE EXPERIENCE STATEMENT (BLACK BLOCK) ==================== */}
      <section id="experience" className="bg-black text-white py-20 border-t border-neutral-900">
        <div className="max-w-5xl mx-auto px-4 text-center space-y-4">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#DC2626]">
            THE CITYGYM EXPERIENCE
          </p>
          <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight">
            REAL COACHING. REAL RESULTS.
          </h2>
          <p className="text-sm sm:text-base text-neutral-400 max-w-2xl mx-auto leading-relaxed">
            Mỗi buổi tập đều được đo lường bằng dữ liệu thực tế: từ chỉ số InBody, lịch kèm PT 1-1 không trùng giờ cho đến thực đơn AI cá nhân hóa.
          </p>
        </div>
      </section>

      {/* ==================== 4. WORKOUT FORMAT: GYM X COACHING (RUN X LIFT STYLE) ==================== */}
      <section id="format" className="py-24 bg-[#F7F7F7]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-2">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-[#DC2626]">
              HAI TRỤ CỘT TẬP LUYỆN
            </p>
            <h2 className="text-4xl sm:text-5xl font-black uppercase tracking-tight">
              GYM <span className="text-[#DC2626]">×</span> COACHING
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card 1: Self-Training */}
            <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-sm border border-neutral-200 space-y-5">
              <span className="inline-block px-3.5 py-1 rounded-full bg-[#DC2626] text-white text-[10px] font-black uppercase tracking-widest">
                STRENGTH & CARDIO 24/7
              </span>
              <h3 className="text-2xl font-black uppercase tracking-tight text-neutral-950">
                TẬP TỰ DO LINH HOẠT
              </h3>
              <p className="text-sm text-neutral-600 leading-relaxed">
                Không gian 1.500m² trang bị đầy đủ tạ Olympic, giàn cáp đa năng và khu Cardio chuẩn quốc tế. Ra vào bất cứ lúc nào bằng thẻ QR động 60 giây trên điện thoại.
              </p>
              <ul className="space-y-2 text-xs font-semibold text-neutral-700 pt-2">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#DC2626]" /> Mở cửa 24/7 kể cả ngày lễ</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#DC2626]" /> Tham gia miễn phí lớp Yoga, HIIT, Zumba</li>
              </ul>
            </div>

            {/* Card 2: PT 1-1 */}
            <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-sm border border-neutral-200 space-y-5">
              <span className="inline-block px-3.5 py-1 rounded-full bg-black text-white text-[10px] font-black uppercase tracking-widest">
                PERSONAL COACHING 1-1
              </span>
              <h3 className="text-2xl font-black uppercase tracking-tight text-neutral-950">
                HUẤN LUYỆN VIÊN ĐỒNG HÀNH
              </h3>
              <p className="text-sm text-neutral-600 leading-relaxed">
                Đặt lịch trực tiếp trên Cổng Hội Viên theo khung giờ trống của HLV. Giáo án, số buổi còn lại và ghi chú chỉnh kỹ thuật được đồng bộ minh bạch sau từng buổi tập.
              </p>
              <ul className="space-y-2 text-xs font-semibold text-neutral-700 pt-2">
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#DC2626]" /> Chỉ trừ buổi khi PT xác nhận hoàn thành</li>
                <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#DC2626]" /> Đo InBody định kỳ & nhận ghi chú từ HLV</li>
              </ul>
            </div>
          </div>

          {/* Pro Tip Callout */}
          <div className="border-t-2 border-[#DC2626] bg-white rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
            <p className="text-xs sm:text-sm text-neutral-700">
              <strong className="text-[#DC2626] uppercase tracking-wider mr-2">PRO TIP:</strong>
              Chưa từng tập gym? Hãy nhận vé tập thử 03 ngày 0Đ — tặng kèm 01 buổi đo InBody và hướng dẫn làm quen máy móc.
            </p>
            <a
              href="#trial-section"
              className="shrink-0 text-xs font-black uppercase tracking-wider text-[#DC2626] hover:underline flex items-center gap-1"
            >
              <span>Đăng ký ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* ==================== 5. 3-STEP ONBOARDING TIMELINE ==================== */}
      <section className="py-20 bg-white">
        <div className="max-w-5xl mx-auto px-4 text-center space-y-12">
          <div className="space-y-2">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-[#DC2626]">
              THÂN THIỆN VỚI NGƯỜI MỚI
            </p>
            <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
              BẮT ĐẦU DỄ DÀNG CHỈ TRONG 3 BƯỚC
            </h2>
          </div>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="hidden md:block absolute top-6 left-1/6 right-1/6 h-0.5 bg-[#DC2626]/30" />
            {[
              { step: '01', title: 'Nhận Vé E-Pass QR', desc: 'Đăng ký online 30 giây, nhận mã QR tập thử 03 ngày qua Zalo.' },
              { step: '02', title: 'Đo InBody & Chọn Nhịp Tập', desc: 'Kiểm tra chỉ số cơ thể, tập theo sức mình dưới sự hướng dẫn của PT.' },
              { step: '03', title: 'Khai Phá Kết Quả Bền Vững', desc: 'Theo dõi tiến độ qua App Hội Viên và trợ lý dinh dưỡng AI.' },
            ].map((item) => (
              <div key={item.step} className="relative z-10 flex flex-col items-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-white border-2 border-[#DC2626] text-[#DC2626] font-black text-sm flex items-center justify-center shadow-sm">
                  {item.step}
                </div>
                <h3 className="font-black text-base uppercase text-neutral-950">{item.title}</h3>
                <p className="text-xs text-neutral-500 max-w-xs leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 6. INSTRUCTORS 50/50 SPLIT BANNER ==================== */}
      <section id="trainers" className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 bg-black text-white shadow-2xl">
          <div
            className="min-h-[320px] bg-cover bg-center relative"
            style={{
              backgroundImage:
                "url('https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1200&auto=format&fit=crop&q=80')",
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div className="absolute bottom-6 left-6 right-6 grid grid-cols-3 gap-2">
              {[
                { name: 'Minh Tuấn', cert: 'NASM CPT' },
                { name: 'Hoàng Yến', cert: 'ACE Yoga' },
                { name: 'Văn Hùng', cert: 'CSCS PT' },
              ].map((t) => (
                <div key={t.name} className="bg-black/75 backdrop-blur-md border border-white/15 rounded-xl p-2.5 text-center">
                  <p className="text-xs font-black text-white truncate">{t.name}</p>
                  <p className="text-[10px] font-bold text-[#EF4444]">{t.cert}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="p-8 sm:p-14 flex flex-col justify-center space-y-5">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-[#EF4444]">
              ĐỘI NGŨ HUẤN LUYỆN VIÊN
            </p>
            <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight leading-tight">
              CHUYÊN MÔN QUỐC TẾ, TẬN TÂM TỪNG BUỔI TẬP
            </h2>
            <p className="text-sm text-neutral-300 leading-relaxed">
              100% HLV sở hữu chứng chỉ NASM, ACE, CSCS. Dù bạn muốn giảm mỡ an toàn, tăng cơ hay phục hồi vận động, giáo án luôn được thiết kế riêng cho thể trạng của bạn.
            </p>
            <div className="pt-2">
              <a
                href="#trial-section"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-white text-black hover:bg-[#DC2626] hover:text-white font-black text-xs uppercase tracking-wider transition-all"
              >
                <span>Đặt Buổi Tập Thử Cùng PT</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 7. AMENITIES & GROUPX (3 PHOTO CARDS) ==================== */}
      <section id="amenities" className="py-24 bg-[#F7F7F7]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="text-center space-y-2">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-[#DC2626]">
              TRẢI NGHIỆM TRỌN VẸN
            </p>
            <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
              HƠN CẢ MỘT PHÒNG TẬP
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                title: 'KHU TẠ & CARDIO 1.500M²',
                desc: 'Dàn máy nhập khẩu chuẩn Olympic, máy chạy bộ & khu vực Functional rộng rãi.',
                img: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&auto=format&fit=crop&q=80',
              },
              {
                title: 'LOCKER & BUỒNG TẮM 5 SAO',
                desc: 'Tủ đồ khóa từ thông minh, phòng tắm nóng lạnh riêng tư và khu vực thay đồ sạch sẽ.',
                img: 'https://images.unsplash.com/photo-1576678927484-cc907957088c?w=800&auto=format&fit=crop&q=80',
              },
              {
                title: 'STUDIO GROUPX & INBODY 270',
                desc: 'Lớp Yoga, HIIT, Zumba sôi động mỗi ngày cùng máy phân tích thành phần cơ thể chuyên sâu.',
                img: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?w=800&auto=format&fit=crop&q=80',
              },
            ].map((card) => (
              <div key={card.title} className="bg-white rounded-3xl overflow-hidden shadow-sm border border-neutral-200 flex flex-col">
                <img src={card.img} alt={card.title} className="h-52 w-full object-cover" />
                <div className="p-6 space-y-2">
                  <h3 className="font-black text-base uppercase text-neutral-950">{card.title}</h3>
                  <p className="text-xs text-neutral-600 leading-relaxed">{card.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Compact GroupX Schedule */}
          <div id="classes" className="bg-white rounded-3xl p-6 sm:p-8 border border-neutral-200 shadow-sm space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-black uppercase tracking-widest text-[#DC2626]">THỜI KHÓA BIỂU GROUPX</p>
                <h3 className="text-xl font-black uppercase">LỊCH LỚP TẬP NHÓM TRONG TUẦN</h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: 'Tất cả' },
                  { id: 't2', label: 'Thứ 2' },
                  { id: 't3', label: 'Thứ 3' },
                  { id: 't4', label: 'Thứ 4' },
                  { id: 't5', label: 'Thứ 5' },
                  { id: 't6', label: 'Thứ 6' },
                  { id: 't7-cn', label: 'Cuối tuần' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveDayFilter(tab.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                      activeDayFilter === tab.id
                        ? 'bg-black text-white'
                        : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {filteredClasses.map((item) => (
                <div key={item.id} className="p-4 rounded-2xl bg-[#F7F7F7] border border-neutral-200 flex flex-col justify-between space-y-3">
                  <div className="space-y-1.5">
                    <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#DC2626]/10 text-[#DC2626]">
                      {item.type}
                    </span>
                    <h4 className="font-black text-sm text-neutral-950">{item.name}</h4>
                    <p className="text-[11px] text-neutral-500">{item.desc}</p>
                  </div>
                  <div className="pt-2.5 border-t border-neutral-200 flex items-center justify-between text-[11px] font-bold text-neutral-700">
                    <span className="flex items-center gap-1 text-neutral-950">
                      <Clock className="w-3.5 h-3.5 text-[#DC2626]" /> {item.time}
                    </span>
                    <span>{item.daysLabel}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 8. MEMBERSHIP PLANS (TRANSPARENT PRICING) ==================== */}
      <section id="packages" className="py-24 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14 space-y-2">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-[#DC2626]">BẢNG GIÁ MINH BẠCH</p>
            <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
              CHỌN GÓI HỘI VIÊN PHÙ HỢP
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500">
              Thanh toán nhanh qua VietQR. Admin kích hoạt hợp đồng và gửi tài khoản kèm QR Check-in qua Zalo.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Basic */}
            <div className="bg-[#F7F7F7] p-8 rounded-3xl border border-neutral-200 flex flex-col justify-between space-y-6">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-neutral-500">Khởi động</span>
                <h3 className="text-xl font-black mt-1">CityBasic 1 Tháng</h3>
                <p className="text-3xl font-black mt-3">650.000 đ</p>
                <p className="text-xs text-neutral-500">30 ngày tập luyện 24/7</p>
                <ul className="space-y-2.5 pt-6 text-xs text-neutral-700">
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Tập Gym 24/7 không giới hạn</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Locker & Tắm nóng lạnh</li>
                  <li className="flex items-center gap-2 text-neutral-400"><X className="w-4 h-4" /> Không kèm buổi PT</li>
                </ul>
              </div>
              <button
                onClick={() => handleOpenCheckout({ name: 'CityBasic 1 Tháng', price: 650000, priceStr: '650.000 đ', duration: '30 ngày', ptSessions: 0 })}
                className="w-full py-3.5 rounded-full border-2 border-neutral-900 font-black text-xs uppercase tracking-wider hover:bg-neutral-900 hover:text-white transition-all"
              >
                Đăng Ký VietQR
              </button>
            </div>

            {/* VIP 12 Months */}
            <div className="bg-black text-white p-8 rounded-3xl border-2 border-[#DC2626] shadow-2xl flex flex-col justify-between space-y-6 relative">
              <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#DC2626] text-white px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">
                PHỔ BIẾN NHẤT
              </span>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#EF4444]">Toàn diện 12 tháng</span>
                <h3 className="text-xl font-black mt-1">CityVIP 12 Tháng</h3>
                <p className="text-3xl font-black text-[#EF4444] mt-3">5.800.000 đ</p>
                <p className="text-xs text-neutral-400">365 ngày (~483k/tháng)</p>
                <ul className="space-y-2.5 pt-6 text-xs text-neutral-200">
                  <li className="flex items-center gap-2 font-bold"><Check className="w-4 h-4 text-[#EF4444]" /> Tặng 20 buổi kèm PT 1-1</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#EF4444]" /> Bảo lưu linh hoạt tối đa 60 ngày</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#EF4444]" /> Đo InBody định kỳ & Full lớp GroupX</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[#EF4444]" /> Mở khóa AI Dinh Dưỡng & Đặt lịch PT</li>
                </ul>
              </div>
              <button
                onClick={() => handleOpenCheckout({ name: 'CityVIP 12 Tháng', price: 5800000, priceStr: '5.800.000 đ', duration: '365 ngày', ptSessions: 20 })}
                className="w-full py-3.5 rounded-full bg-[#DC2626] hover:bg-red-700 text-white font-black text-xs uppercase tracking-wider transition-all"
              >
                Thanh Toán VietQR Ngay
              </button>
            </div>

            {/* Pro 6 Months */}
            <div className="bg-[#F7F7F7] p-8 rounded-3xl border border-neutral-200 flex flex-col justify-between space-y-6">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-neutral-500">Tiết kiệm</span>
                <h3 className="text-xl font-black mt-1">CityPro 6 Tháng</h3>
                <p className="text-3xl font-black mt-3">3.200.000 đ</p>
                <p className="text-xs text-neutral-500">180 ngày tập luyện</p>
                <ul className="space-y-2.5 pt-6 text-xs text-neutral-700">
                  <li className="flex items-center gap-2 font-bold"><Check className="w-4 h-4 text-emerald-600" /> Tặng 05 buổi kèm PT 1-1</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Bảo lưu tối đa 30 ngày</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Đo InBody & Lớp GroupX cuối tuần</li>
                </ul>
              </div>
              <button
                onClick={() => handleOpenCheckout({ name: 'CityPro 6 Tháng', price: 3200000, priceStr: '3.200.000 đ', duration: '180 ngày', ptSessions: 5 })}
                className="w-full py-3.5 rounded-full border-2 border-neutral-900 font-black text-xs uppercase tracking-wider hover:bg-neutral-900 hover:text-white transition-all"
              >
                Đăng Ký VietQR
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 9. INTERACTIVE BMI & TDEE + AI FOOD SCANNER ==================== */}
      <section id="bmi-tool" className="py-20 bg-[#F7F7F7] border-t border-neutral-200">
        <div className="max-w-5xl mx-auto px-4 space-y-10">
          <div className="text-center space-y-2">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-[#DC2626]">CÔNG CỤ KHOA HỌC</p>
            <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
              TÍNH CHỈ SỐ BMI, BMR & TDEE
            </h2>
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-neutral-200 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'male', label: 'Nam' },
                  { id: 'female', label: 'Nữ' },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGender(g.id as 'male' | 'female')}
                    className={`py-2.5 rounded-xl font-bold border transition-all ${
                      gender === g.id ? 'bg-black text-white border-black' : 'bg-[#F7F7F7] text-neutral-700 border-neutral-200'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-neutral-600 uppercase mb-1">Cao (cm)</label>
                  <input type="number" value={height} onChange={(e) => setHeight(Number(e.target.value))} className="w-full bg-[#F7F7F7] border border-neutral-300 rounded-xl px-3 py-2 text-sm font-bold" />
                </div>
                <div>
                  <label className="block font-bold text-neutral-600 uppercase mb-1">Nặng (kg)</label>
                  <input type="number" value={weight} onChange={(e) => setWeight(Number(e.target.value))} className="w-full bg-[#F7F7F7] border border-neutral-300 rounded-xl px-3 py-2 text-sm font-bold" />
                </div>
                <div>
                  <label className="block font-bold text-neutral-600 uppercase mb-1">Tuổi</label>
                  <input type="number" value={age} onChange={(e) => setAge(Number(e.target.value))} className="w-full bg-[#F7F7F7] border border-neutral-300 rounded-xl px-3 py-2 text-sm font-bold" />
                </div>
              </div>

              <div>
                <label className="block font-bold text-neutral-600 uppercase mb-1">Cường độ vận động</label>
                <select value={activity} onChange={(e) => setActivity(Number(e.target.value))} className="w-full bg-[#F7F7F7] border border-neutral-300 rounded-xl px-3 py-2.5 text-xs font-semibold">
                  <option value={1.2}>Ít vận động (1.2)</option>
                  <option value={1.375}>Vừa phải 3-5 buổi/tuần (1.375)</option>
                  <option value={1.55}>Chăm chỉ 6-7 buổi/tuần (1.55)</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'lose', label: 'Giảm mỡ' },
                  { id: 'maintain', label: 'Duy trì' },
                  { id: 'gain', label: 'Tăng cơ' },
                ].map((g) => (
                  <button
                    type="button"
                    key={g.id}
                    onClick={() => setGoal(g.id as any)}
                    className={`py-2.5 rounded-xl font-bold border transition-all ${
                      goal === g.id ? 'bg-[#DC2626] text-white border-[#DC2626]' : 'bg-[#F7F7F7] text-neutral-700 border-neutral-200'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#F7F7F7] p-6 rounded-2xl border border-neutral-200 flex flex-col justify-between space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-4 bg-white rounded-xl border border-neutral-200">
                  <span className="text-[10px] font-bold uppercase text-neutral-500">Chỉ số BMI</span>
                  <p className="text-2xl font-black mt-1">{bmi}</p>
                  <span className="text-[11px] font-bold text-emerald-600">
                    {bmiNum < 18.5 ? 'Thiếu cân' : bmiNum <= 24.9 ? 'Cân đối' : 'Thừa cân'}
                  </span>
                </div>
                <div className="p-4 bg-white rounded-xl border border-neutral-200">
                  <span className="text-[10px] font-bold uppercase text-neutral-500">BMR cơ bản</span>
                  <p className="text-2xl font-black mt-1">{Math.round(bmr)}</p>
                  <span className="text-[11px] text-neutral-400">kcal / ngày</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white border-l-4 border-[#DC2626]">
                <span className="text-xs font-bold text-neutral-600">Calo mục tiêu mỗi ngày:</span>
                <p className="text-3xl font-black text-[#DC2626] mt-0.5">{targetCalo} kcal</p>
              </div>

              <a
                href="#trial-section"
                className="w-full py-3 rounded-full bg-black hover:bg-[#DC2626] text-white font-black text-xs uppercase tracking-wider text-center transition-colors"
              >
                Nhận Lộ Trình Tập Theo Chỉ Số Này
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* AI Food Scanner (Dark Crimson Block) */}
      <section id="ai-nutrition" className="py-24 bg-[#0A0A0A] text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#DC2626]/20 border border-[#DC2626]/40 text-[#EF4444] text-[10px] font-black uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI DINH DƯỠNG & LUYỆN TẬP</span>
            </span>
            <h2 className="text-3xl sm:text-5xl font-black uppercase tracking-tight leading-tight">
              AI FOOD SCANNER & CITYAI COACH 24/7
            </h2>
            <p className="text-sm text-neutral-300 leading-relaxed">
              Chụp ảnh bữa ăn để phân tách tức thì Calo, Đạm, Carb, Fat và nhận thực đơn cá nhân hóa ngay trong Cổng Hội Viên.
            </p>
            <div className="space-y-3 pt-2 text-xs text-neutral-300">
              <p className="flex items-center gap-2.5"><Camera className="w-4 h-4 text-[#EF4444]" /> Nhận diện món ăn Việt & Gymer trong 2 giây</p>
              <p className="flex items-center gap-2.5"><Utensils className="w-4 h-4 text-[#EF4444]" /> Đề xuất thực đơn 4 bữa theo TDEE</p>
            </div>
            <div className="pt-3">
              <button
                onClick={onOpenLogin}
                className="px-7 py-3.5 rounded-full bg-white text-black hover:bg-[#DC2626] hover:text-white font-black text-xs uppercase tracking-wider transition-all"
              >
                Đăng Nhập Trải Nghiệm AI
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 bg-neutral-950 p-6 rounded-3xl border border-neutral-800 space-y-4">
            <div className="flex justify-between items-center text-xs border-b border-neutral-800 pb-3">
              <span className="font-bold text-emerald-400">● AI Vision: Ức gà áp chảo & Khoai lang</span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[10px] font-bold">465 kcal</span>
            </div>
            <img
              src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=800&auto=format&fit=crop&q=80"
              alt="AI Food Scan"
              className="w-full h-48 object-cover rounded-2xl"
            />
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              <div className="p-2.5 bg-white/5 rounded-xl"><span className="text-[10px] text-neutral-400 block">Calo</span><strong>465</strong></div>
              <div className="p-2.5 bg-white/5 rounded-xl"><span className="text-[10px] text-blue-400 block">Đạm</span><strong>48g</strong></div>
              <div className="p-2.5 bg-white/5 rounded-xl"><span className="text-[10px] text-amber-400 block">Carb</span><strong>52g</strong></div>
              <div className="p-2.5 bg-white/5 rounded-xl"><span className="text-[10px] text-purple-400 block">Fat</span><strong>6g</strong></div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== 10. SOCIAL PROOF (TESTIMONIALS) ==================== */}
      <section className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-4 space-y-12">
          <div className="text-center space-y-2">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-[#DC2626]">CỘNG ĐỒNG CITYGYM</p>
            <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">HỘI VIÊN NÓI GÌ VỀ CHÚNG TÔI</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { name: 'Minh Khang', quote: 'Quét QR check-in cực nhanh, đi tập lúc 11h đêm vẫn thoải mái vì phòng mở 24/7.' },
              { name: 'Thảo Vy', quote: 'Đặt lịch PT ngay trên web, xem được giờ trống và có ghi chú sau mỗi buổi rất dễ theo dõi.' },
              { name: 'Quốc Huy', quote: 'Công cụ AI Food Scanner và đo InBody định kỳ giúp mình giảm 6kg mỡ trong 2 tháng.' },
            ].map((item) => (
              <div key={item.name} className="bg-black text-white p-7 rounded-3xl space-y-4 flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex gap-1 text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => <Star key={s} className="w-4 h-4 fill-current" />)}
                  </div>
                  <p className="text-sm text-neutral-300 leading-relaxed">"{item.quote}"</p>
                </div>
                <p className="text-xs font-black uppercase tracking-wider text-[#EF4444]">{item.name}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== 11. TRIAL E-PASS FORM ==================== */}
      <section id="trial-section" className="py-24 bg-[#F7F7F7] border-t border-neutral-200">
        <div className="max-w-2xl mx-auto px-4 space-y-8">
          <div className="text-center space-y-2">
            <p className="text-xs font-black uppercase tracking-[0.25em] text-[#DC2626]">TRẢI NGHIỆM MIỄN PHÍ</p>
            <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight">
              ĐĂNG KÝ VÉ TẬP THỬ 03 NGÀY 0Đ
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500">
              Nhận ngay mã QR E-Pass qua Zalo để vào tập tự do tại CITYGYM STU Campus.
            </p>
          </div>

          <form onSubmit={handleBookingSubmit} className="bg-white p-8 rounded-3xl border border-neutral-200 shadow-sm space-y-4">
            <div>
              <label className="block text-[11px] font-black uppercase text-neutral-600 mb-1.5">Họ và tên</label>
              <input
                type="text"
                required
                placeholder="Ví dụ: Võ Duy Phúc"
                value={bookingForm.name}
                onChange={(e) => setBookingForm({ ...bookingForm, name: e.target.value })}
                className="w-full bg-[#F7F7F7] border border-neutral-300 rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-black"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase text-neutral-600 mb-1.5">Số điện thoại (Nhận QR Zalo)</label>
              <input
                type="tel"
                required
                placeholder="Ví dụ: 0901234567"
                value={bookingForm.phone}
                onChange={(e) => setBookingForm({ ...bookingForm, phone: e.target.value })}
                className="w-full bg-[#F7F7F7] border border-neutral-300 rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-black"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black uppercase text-neutral-600 mb-1.5">Dịch vụ quan tâm</label>
              <select
                value={bookingForm.service}
                onChange={(e) => setBookingForm({ ...bookingForm, service: e.target.value })}
                className="w-full bg-[#F7F7F7] border border-neutral-300 rounded-xl px-4 py-3 text-sm font-semibold focus:outline-none focus:border-black"
              >
                <option>Tập 1-1 Cùng Huấn Luyện Viên Cá Nhân (PT)</option>
                <option>Gym & Thể Hình Chuẩn Quốc Tế (24/7 Access)</option>
                <option>Lớp Yoga Vinyasa Cân Bằng Thân Tâm</option>
                <option>Lớp GroupX & HIIT Đốt Mỡ Năng Động</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-4 rounded-full bg-[#DC2626] hover:bg-red-700 text-white font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2"
            >
              <Ticket className="w-4 h-4" />
              <span>Nhận Mã Vé E-Pass 0Đ Ngay</span>
            </button>
          </form>
        </div>
      </section>

      {/* ==================== 12. BARRY'S-STYLE SOLID BLACK FOOTER ==================== */}
      <footer className="bg-black text-neutral-400 py-14 border-t border-neutral-800 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-4 space-y-4">
            <div className="flex items-center gap-2 text-white font-black text-lg uppercase">
              <Dumbbell className="w-5 h-5 text-[#DC2626]" />
              <span>CITYGYM 24/7</span>
            </div>
            <p className="text-neutral-500 leading-relaxed">
              Hệ thống quản lý phòng gym và hỗ trợ hội viên theo dõi dinh dưỡng, luyện tập thông minh — STU 2026.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <a
                href="#trial-section"
                className="px-5 py-2.5 rounded-full bg-white text-black hover:bg-[#DC2626] hover:text-white font-black text-[11px] uppercase tracking-wider transition-all"
              >
                Tập Thử 0Đ
              </a>
              <button
                onClick={onOpenLogin}
                className="px-5 py-2.5 rounded-full border border-white/30 text-white hover:border-white font-black text-[11px] uppercase tracking-wider transition-all"
              >
                Đăng Nhập (#admin)
              </button>
            </div>
          </div>

          <div className="md:col-span-4 space-y-2">
            <h5 className="text-white font-black uppercase tracking-wider mb-3">Trụ Sở Duy Nhất</h5>
            <p className="text-neutral-300 font-bold">CITYGYM STU Campus</p>
            <p>180 Cao Lỗ, Phường 4, Quận 8, TP.HCM</p>
            <p className="text-[#EF4444] font-bold pt-1">Hotline: 1900 8899 • Mở cửa 24/7</p>
          </div>

          <div className="md:col-span-4 space-y-2">
            <h5 className="text-white font-black uppercase tracking-wider mb-3">Điều Hướng Nhanh</h5>
            <div className="grid grid-cols-2 gap-2">
              <a href="#experience" className="hover:text-white">Trải Nghiệm</a>
              <a href="#format" className="hover:text-white">Phương Pháp</a>
              <a href="#amenities" className="hover:text-white">Tiện Ích</a>
              <a href="#packages" className="hover:text-white">Bảng Giá</a>
              <a href="#bmi-tool" className="hover:text-white">Đo BMI / TDEE</a>
              <a href="#ai-nutrition" className="hover:text-white">AI Dinh Dưỡng</a>
            </div>
            <p className="text-[11px] text-neutral-600 pt-4">
              © 2026 CITYGYM • Võ Duy Phúc (GVHD: ThS. Bùi Nhật Bằng)
            </p>
          </div>
        </div>
      </footer>

      {/* ==================== MODAL VÉ E-PASS VIP (TẬP THỬ) ==================== */}
      {showTicketModal && ticketData && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 text-white rounded-3xl max-w-sm w-full overflow-hidden shadow-2xl border border-slate-800 text-center p-6 space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-[#DC2626] flex items-center justify-center mx-auto border border-[#DC2626]/20">
              <Ticket className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase text-[#EF4444] tracking-widest px-2.5 py-0.5 bg-white/10 rounded-full">
                VÉ TẬP THỬ 03 NGÀY HỢP LỆ
              </span>
              <h3 className="text-xl font-black text-white mt-2">{ticketData.name}</h3>
              <p className="text-xs text-slate-400">{ticketData.service}</p>
              <p className="text-[11px] text-emerald-400 font-semibold mt-1">📍 {ticketData.branch}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl shadow-inner space-y-2 text-slate-900">
              <div className="w-40 h-40 mx-auto flex items-center justify-center">
                <QRCodeSVG
                  value={`CG|T|${ticketData.code}|${ticketData.name}|${ticketData.phone}|${new Date().toISOString().split('T')[0]}`}
                  size={156}
                  level="L"
                />
              </div>
              <p className="font-mono font-black text-base text-[#DC2626] tracking-wider">{ticketData.code}</p>
              <p className="text-[10px] text-slate-500">Xuất trình mã này tại quầy Lễ tân để quét vào tập.</p>
            </div>
            <div className="space-y-2">
              <button
                onClick={() => setShowZaloModal(true)}
                className="w-full py-2.5 bg-[#0068ff] hover:bg-[#0052cc] text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-2"
              >
                <Smartphone className="w-4 h-4" />
                <span>Mở Tin Nhắn Zalo ZNS</span>
              </button>
              <button
                onClick={() => setShowTicketModal(false)}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold rounded-2xl text-xs"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ZALO ZNS NOTIFICATION MODAL ==================== */}
      <ZaloNotificationModal
        isOpen={showZaloModal}
        onClose={() => setShowZaloModal(false)}
        message={zaloMessage}
      />

      {/* ==================== VIETQR CHECKOUT MODAL ==================== */}
      {showCheckoutModal && selectedPackage && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="px-6 py-4 bg-black text-white flex items-center justify-between sticky top-0 z-10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#DC2626] text-white flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <h4 className="font-black text-sm">Thanh Toán VietQR • NAPAS247</h4>
                  <p className="text-[10px] text-neutral-400">Quét mã & nhận QR Check-in qua Zalo</p>
                </div>
              </div>
              <button
                onClick={() => setShowCheckoutModal(false)}
                className="w-7 h-7 rounded-full bg-white/10 text-neutral-300 hover:text-white flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>

            {!isPaidSuccess ? (
              <div className="p-5 sm:p-6 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                  <div className="md:col-span-6 flex flex-col justify-between space-y-4">
                    <div className="bg-[#F7F7F7] p-4 rounded-2xl border border-neutral-200 text-left space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-black text-sm text-neutral-900">{selectedPackage.name}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white border border-neutral-200">
                          {selectedPackage.duration}
                        </span>
                      </div>
                      {selectedPackage.ptSessions > 0 && (
                        <p className="text-[11px] font-bold text-emerald-600">
                          ✓ Tặng {selectedPackage.ptSessions} buổi PT 1-1
                        </p>
                      )}
                      <div className="flex justify-between items-baseline pt-2 border-t border-neutral-200">
                        <span className="text-neutral-500 font-semibold">Thanh toán:</span>
                        <span className="text-xl font-black text-[#DC2626]">{selectedPackage.priceStr}</span>
                      </div>
                    </div>

                    <div className="bg-white p-4 rounded-2xl border border-neutral-200 text-left space-y-3 text-xs flex-1">
                      <p className="font-black text-neutral-900 uppercase text-[11px] tracking-wide flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[#DC2626]" />
                        <span>Thông Tin Nhận QR & Tài Khoản</span>
                      </p>
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-600 mb-1">Họ và tên:</label>
                        <input
                          type="text"
                          required
                          placeholder="Ví dụ: Võ Duy Phúc"
                          value={checkoutBuyerName}
                          onChange={(e) => setCheckoutBuyerName(e.target.value)}
                          className="w-full bg-[#F7F7F7] border border-neutral-300 rounded-xl px-3.5 py-2.5 text-xs font-bold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-600 mb-1">Số điện thoại (Zalo):</label>
                        <input
                          type="tel"
                          required
                          placeholder="Ví dụ: 0901234567"
                          value={checkoutBuyerPhone}
                          onChange={(e) => setCheckoutBuyerPhone(e.target.value)}
                          className="w-full bg-[#F7F7F7] border border-neutral-300 rounded-xl px-3.5 py-2.5 text-xs font-bold"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-6 bg-red-50/40 p-4 rounded-2xl border-2 border-red-100 flex flex-col items-center justify-between text-center space-y-3">
                    <div className="bg-white p-3 rounded-2xl shadow-sm border border-neutral-100">
                      <QRCodeSVG
                        value={`VIETQR|MB|0901234567|${selectedPackage.price}|CITYGYM ${selectedPackage.name}`}
                        size={140}
                        level="L"
                      />
                    </div>
                    <div className="text-[11px] text-neutral-600 space-y-0.5">
                      <p className="font-black text-neutral-900">MB BANK • <span className="font-mono">0901234567</span></p>
                      <p>Chủ TK: <strong className="text-neutral-900">VO DUY PHUC</strong></p>
                      <p className="font-mono text-[#DC2626] font-bold">ND: CITYGYM {selectedPackage.name}</p>
                    </div>
                    <div className="w-full px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs text-amber-800">
                      <span className="font-semibold">Hết hạn sau:</span>
                      <span className="font-mono font-black text-sm text-[#DC2626]">{formatCountdown(countdown)}</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={handleConfirmPayment}
                  className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-full text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Xác Nhận Đã Chuyển Khoản VietQR</span>
                </button>
              </div>
            ) : (
              <div className="p-6 sm:p-8 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-xl font-black text-neutral-900">Thanh Toán Thành Công!</h4>
                  <p className="text-xs text-neutral-500">
                    Gói <strong>{selectedPackage.name}</strong> đã gửi về hệ thống. Admin sẽ cấp tài khoản & gửi QR qua Zalo <strong>{checkoutBuyerPhone || currentUser?.phone}</strong>.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                  <button
                    onClick={() => setShowZaloModal(true)}
                    className="flex-1 py-3 bg-[#0068ff] hover:bg-[#0052cc] text-white font-bold rounded-full text-xs flex items-center justify-center gap-2"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>Mở Zalo Kèm Mã QR Check-in</span>
                  </button>
                  <button
                    onClick={() => setShowCheckoutModal(false)}
                    className="sm:w-36 py-3 bg-black text-white rounded-full text-xs font-bold"
                  >
                    Đóng
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
