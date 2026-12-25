import React, { useState, useEffect } from 'react';
import {
  Dumbbell, Clock, CheckCircle2, Copy, Check, Smartphone,
  RefreshCw, ShieldCheck, X, ArrowLeft, User, Phone
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

export interface CheckoutPackageInfo {
  name: string;
  price: number;
  priceStr: string;
  duration: string;
  ptSessions: number;
  maxFreezeDays?: number;
  hasAiNutrition?: boolean;
}

interface VietQRCheckoutPortalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedPackage: CheckoutPackageInfo | null;
  buyerName: string;
  buyerPhone: string;
  onChangeBuyerName?: (v: string) => void;
  onChangeBuyerPhone?: (v: string) => void;
  isBuyerLocked?: boolean;
  isPaidSuccess: boolean;
  onConfirmPayment: (orderCode: string) => void;
  onOpenZalo?: () => void;
}

const BANK_INFO = {
  bankCode: 'VCB',
  bankDisplay: 'Vietcombank (VCB)',
  accountNumber: '1026889212',
  accountName: 'CONG TY CP CITYGYM STU',
};

const SUPPORTED_BANKS = [
  { code: 'VCB', color: 'text-emerald-700 bg-emerald-50 border-emerald-200' },
  { code: 'BIDV', color: 'text-sky-700 bg-sky-50 border-sky-200' },
  { code: 'ICB', color: 'text-blue-700 bg-blue-50 border-blue-200' },
  { code: 'TCB', color: 'text-red-700 bg-red-50 border-red-200' },
  { code: 'MB', color: 'text-indigo-700 bg-indigo-50 border-indigo-200' },
  { code: 'ACB', color: 'text-cyan-700 bg-cyan-50 border-cyan-200' },
];

export const VietQRCheckoutPortal: React.FC<VietQRCheckoutPortalProps> = ({
  isOpen,
  onClose,
  selectedPackage,
  buyerName,
  buyerPhone,
  onChangeBuyerName,
  onChangeBuyerPhone,
  isBuyerLocked = false,
  isPaidSuccess,
  onConfirmPayment,
  onOpenZalo,
}) => {
  const [countdown, setCountdown] = useState<number>(900); // 15 phút = 900 giây
  const [orderCode, setOrderCode] = useState<string>('');
  const [qrImgFailed, setQrImgFailed] = useState<boolean>(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Khởi tạo mã giao dịch & đếm ngược mỗi khi mở mới
  useEffect(() => {
    if (isOpen && selectedPackage) {
      const rand4 = Math.floor(1000 + Math.random() * 9000);
      setOrderCode(`PAY-2026-${rand4}`);
      setCountdown(900);
      setQrImgFailed(false);
    }
  }, [isOpen, selectedPackage?.name]);

  // Đếm ngược 15 phút thực tế
  useEffect(() => {
    if (!isOpen || isPaidSuccess || countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, isPaidSuccess, countdown]);

  if (!isOpen || !selectedPackage) return null;

  const formatCountdown = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const todayFormatted = new Date().toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const transferContent = `CITYGYM ${orderCode.replace(/-/g, ' ')}`;
  const vietQrImageUrl = `https://img.vietqr.io/image/${BANK_INFO.bankCode}-${BANK_INFO.accountNumber}-qr_only.png?amount=${selectedPackage.price}&addInfo=${encodeURIComponent(
    transferContent
  )}&accountName=${encodeURIComponent(BANK_INFO.accountName)}`;

  const priceComma = selectedPackage.price.toLocaleString('en-US');
  const priceDot = selectedPackage.price.toLocaleString('vi-VN');
  const freezeDays =
    selectedPackage.maxFreezeDays ??
    (selectedPackage.name.includes('12') ? 60 : selectedPackage.name.includes('6') ? 30 : 0);
  const hasAi =
    selectedPackage.hasAiNutrition ??
    (selectedPackage.name.includes('VIP') || selectedPackage.name.includes('Pro') || selectedPackage.ptSessions > 0);

  const progressPct = Math.max(0, Math.min(100, (countdown / 900) * 100));

  const handleCopy = (label: string, text: string) => {
    try {
      navigator.clipboard.writeText(text);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-[#F8FAFC] rounded-2xl sm:rounded-3xl max-w-5xl w-full max-h-[95vh] overflow-y-auto shadow-2xl border border-slate-200 my-auto">
        {/* ==================== TOP CHECKOUT PORTAL HEADER (CHUẨN HÌNH 3-41) ==================== */}
        <div className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4 sticky top-0 z-20">
          <div className="flex items-center justify-between gap-3">
            {/* Brand Logo */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="w-9 h-9 rounded-xl bg-[#DC2626] text-white flex items-center justify-center shadow-sm">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div className="leading-tight">
                <p className="font-black text-sm sm:text-base tracking-tight text-slate-900">
                  CITY<span className="text-[#DC2626]">GYM</span>
                </p>
                <p className="text-[9px] font-bold uppercase tracking-widest text-slate-400">
                  STU CAMPUS 24/7
                </p>
              </div>
            </div>

            {/* Center Title & 3-Step Indicator */}
            <div className="text-center hidden md:block">
              <h2 className="font-black text-base lg:text-lg tracking-wide text-slate-900 uppercase">
                HỆ THỐNG THANH TOÁN TRỰC TUYẾN — CHECKOUT PORTAL
              </h2>
              <div className="flex items-center justify-center gap-2 text-[11px] font-bold mt-1">
                <span className="text-slate-500">1. Chọn gói</span>
                <span className="text-slate-300">→</span>
                <span className={!isPaidSuccess ? 'text-[#DC2626] font-black' : 'text-emerald-600'}>
                  2. Thanh toán {!isPaidSuccess ? '(Active)' : '(✓)'}
                </span>
                <span className="text-slate-300">→</span>
                <span className={isPaidSuccess ? 'text-emerald-600 font-black' : 'text-slate-400'}>
                  3. Hoàn thành
                </span>
              </div>
            </div>

            {/* Close / Back */}
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 text-xs font-bold flex items-center gap-1.5 transition shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Quay lại</span>
              <X className="w-3.5 h-3.5 sm:hidden" />
            </button>
          </div>

          {/* Mobile Title & Stepper */}
          <div className="md:hidden text-center mt-2.5 pt-2.5 border-t border-slate-100">
            <h2 className="font-black text-xs tracking-wide text-slate-900 uppercase">
              HỆ THỐNG THANH TOÁN TRỰC TUYẾN — CHECKOUT PORTAL
            </h2>
            <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold mt-1">
              <span className="text-slate-500">1. Chọn gói</span>
              <span className="text-slate-300">→</span>
              <span className={!isPaidSuccess ? 'text-[#DC2626] font-black' : 'text-emerald-600'}>
                2. Thanh toán {!isPaidSuccess ? '(Active)' : '(✓)'}
              </span>
              <span className="text-slate-300">→</span>
              <span className={isPaidSuccess ? 'text-emerald-600 font-black' : 'text-slate-400'}>
                3. Hoàn thành
              </span>
            </div>
          </div>
        </div>

        {/* ==================== MAIN BODY ==================== */}
        {!isPaidSuccess ? (
          <div className="p-4 sm:p-6 lg:p-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* ==================== CỘT TRÁI (5/12): THÔNG TIN HỢP ĐỒNG & ĐƠN HÀNG ==================== */}
              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <h3 className="font-black text-xs sm:text-sm uppercase tracking-wide text-slate-900 pb-3 border-b border-slate-100">
                    THÔNG TIN HỢP ĐỒNG &amp; ĐƠN HÀNG
                  </h3>

                  {/* Nhập nhanh Họ tên / SĐT nếu khách vãng lai chưa có thông tin */}
                  {!isBuyerLocked && (onChangeBuyerName || onChangeBuyerPhone) && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                      <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                        Nhập thông tin khách hàng nhận hợp đồng &amp; Zalo QR
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                        <div className="relative">
                          <User className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={buyerName}
                            onChange={(e) => onChangeBuyerName && onChangeBuyerName(e.target.value)}
                            placeholder="Họ và tên (vd: Võ Duy Phúc)"
                            className="w-full bg-white border border-slate-300 focus:border-[#DC2626] rounded-lg pl-8 pr-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
                          />
                        </div>
                        <div className="relative">
                          <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="tel"
                            value={buyerPhone}
                            onChange={(e) => onChangeBuyerPhone && onChangeBuyerPhone(e.target.value)}
                            placeholder="Số điện thoại Zalo (vd: 0901234567)"
                            className="w-full bg-white border border-slate-300 focus:border-[#DC2626] rounded-lg pl-8 pr-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Bảng thông tin đơn hàng chuẩn Hình 3-41 */}
                  <div className="space-y-3 text-xs">
                    <div className="flex justify-between items-start gap-3">
                      <span className="text-slate-500 shrink-0">Khách hàng:</span>
                      <span className="font-bold text-slate-900 text-right">
                        {buyerName.trim() || 'Khách hàng mới'}{' '}
                        {buyerPhone.trim() ? `(SĐT: ${buyerPhone.trim()})` : ''}
                      </span>
                    </div>

                    <div className="flex justify-between items-start gap-3">
                      <span className="text-slate-500 shrink-0">Dịch vụ:</span>
                      <div className="text-right">
                        <p className="font-black text-slate-900 uppercase">
                          GÓI {selectedPackage.name}
                        </p>
                        <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                          Đặc quyền Tập gym 24/7
                          {selectedPackage.ptSessions > 0 ? `, ${selectedPackage.ptSessions} buổi PT 1-1` : ''}
                          {hasAi ? ', AI Camera Dinh dưỡng' : ''}, InBody 270
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-between items-center gap-3">
                      <span className="text-slate-500">Mã giao dịch:</span>
                      <span className="font-mono font-bold text-slate-900">{orderCode}</span>
                    </div>

                    <div className="flex justify-between items-center gap-3">
                      <span className="text-slate-500">Ngày đăng ký:</span>
                      <span className="font-bold text-slate-900">{todayFormatted}</span>
                    </div>

                    <div className="flex justify-between items-center gap-3">
                      <span className="text-slate-500">Thời hạn:</span>
                      <span className="font-bold text-slate-900">
                        {selectedPackage.duration}
                        {freezeDays > 0 ? ` (+${freezeDays} ngày bảo lưu)` : ''}
                      </span>
                    </div>

                    <div className="flex justify-between items-center gap-3">
                      <span className="text-slate-500">Giá niêm yết:</span>
                      <span className="font-bold text-slate-900">{priceDot} VNĐ</span>
                    </div>

                    <div className="flex justify-between items-center gap-3">
                      <span className="text-slate-500">Khuyến mãi / Mã giảm giá:</span>
                      <span className="font-bold text-slate-700">0 VNĐ</span>
                    </div>
                  </div>

                  {/* Tổng tiền cần thanh toán */}
                  <div className="pt-4 border-t border-slate-200 flex justify-between items-baseline gap-2">
                    <span className="font-black text-xs uppercase text-slate-900">
                      TỔNG TIỀN CẦN THANH TOÁN:
                    </span>
                    <span className="text-xl sm:text-2xl font-black text-[#DC2626] tabular-nums">
                      {priceComma} VNĐ
                    </span>
                  </div>

                  {/* Trạng thái */}
                  <div className="flex justify-between items-center gap-2 pt-1 text-xs">
                    <span className="text-slate-500">Trạng thái:</span>
                    <span className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-black text-[10px] tracking-wide">
                      ĐANG CHỜ THANH TOÁN (PENDING_VIETQR)
                    </span>
                  </div>
                </div>

                {/* Ghi chú cuối thẻ trái */}
                <div className="pt-4 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
                  <span className="font-bold text-slate-700 block mb-0.5">Ghi chú:</span>
                  Hợp đồng tự động kích hoạt ngay sau khi quét mã thành công qua VietQR Webhook (HMAC SHA256).
                </div>
              </div>

              {/* ==================== CỘT PHẢI (7/12): QUÉT MÃ VIETQR (NAPAS 24/7) ==================== */}
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  <h3 className="font-black text-xs sm:text-sm uppercase tracking-wide text-slate-900">
                    QUÉT MÃ VIETQR ĐỂ THANH TOÁN (NAPAS 24/7)
                  </h3>

                  {/* Thanh đếm ngược 15 phút chuẩn Hình 3-41 */}
                  <div className="p-3 rounded-xl bg-red-50/70 border border-red-200 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-semibold text-slate-700">
                        <Clock className="w-3.5 h-3.5 text-[#DC2626]" />
                        <span>
                          Thời gian thanh toán còn lại:{' '}
                          <strong className="font-mono font-black text-[#DC2626] text-sm">
                            {formatCountdown(countdown)}
                          </strong>
                        </span>
                      </span>
                      <span className="text-[11px] text-slate-400 font-semibold">15 phút đếm ngược</span>
                    </div>
                    <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#DC2626] rounded-full transition-all duration-1000 ease-linear"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Khung mã QR chuẩn VietQR + NAPAS 24/7 ở giữa */}
                  <div className="flex flex-col items-center py-1">
                    <div className="flex items-center justify-center gap-3 mb-2">
                      <span className="font-black text-sm tracking-tight text-[#DC2626] italic">
                        VIET<span className="text-slate-900 not-italic">QR</span>
                      </span>
                      <span className="text-slate-300">|</span>
                      <span className="font-black text-xs tracking-wide text-sky-700">
                        NAPAS <span className="text-emerald-600">24/7</span>
                      </span>
                    </div>

                    <div className="p-3 bg-white rounded-2xl border-2 border-slate-200 shadow-sm">
                      {!qrImgFailed ? (
                        <img
                          src={vietQrImageUrl}
                          alt="Mã VietQR NAPAS 24/7"
                          onError={() => setQrImgFailed(true)}
                          className="w-44 h-44 object-contain"
                        />
                      ) : (
                        <QRCodeSVG
                          value={`VIETQR|${BANK_INFO.bankCode}|${BANK_INFO.accountNumber}|${selectedPackage.price}|${transferContent}`}
                          size={172}
                          level="M"
                        />
                      )}
                    </div>
                  </div>

                  {/* Bảng chi tiết tài khoản ngân hàng (chuẩn Hình 3-41 + nút copy tiện lợi) */}
                  <div className="space-y-2 text-xs border-t border-slate-100 pt-3">
                    <div className="flex justify-between items-center gap-2">
                      <span className="text-slate-500">Ngân hàng:</span>
                      <span className="font-bold text-slate-900">{BANK_INFO.bankDisplay}</span>
                    </div>

                    <div className="flex justify-between items-center gap-2">
                      <span className="text-slate-500">Số tài khoản:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-black text-slate-900">{BANK_INFO.accountNumber}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy('stk', BANK_INFO.accountNumber)}
                          className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600"
                          title="Sao chép số tài khoản"
                        >
                          {copiedField === 'stk' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex justify-between items-center gap-2">
                      <span className="text-slate-500">Chủ tài khoản:</span>
                      <span className="font-black text-slate-900">{BANK_INFO.accountName}</span>
                    </div>

                    <div className="flex justify-between items-center gap-2">
                      <span className="text-slate-500">Số tiền:</span>
                      <span className="font-black text-slate-900">{priceComma} VNĐ</span>
                    </div>

                    <div className="flex justify-between items-center gap-2">
                      <span className="text-slate-500">Nội dung chuyển khoản:</span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-black text-[#DC2626]">{transferContent}</span>
                        <button
                          type="button"
                          onClick={() => handleCopy('nd', transferContent)}
                          className="p-1 rounded bg-red-50 hover:bg-red-100 text-[#DC2626]"
                          title="Sao chép nội dung chuyển khoản"
                        >
                          {copiedField === 'nd' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Lưu ý nội dung chuyển khoản */}
                  <div className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 text-center">
                    Vui lòng giữ nguyên nội dung chuyển khoản để hệ thống tự động gạch nợ và kích hoạt hợp đồng qua Webhook
                  </div>

                  {/* Thanh trạng thái Realtime Webhook Auto-Check */}
                  <div className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 flex items-center justify-center gap-2 text-xs text-slate-700 font-semibold">
                    <RefreshCw className="w-3.5 h-3.5 text-[#DC2626] animate-spin" />
                    <span>[Realtime Webhook Auto-Check] Đang chờ giao dịch...</span>
                  </div>

                  {/* Nút xác nhận đối soát (Sandbox / Bảo vệ đồ án) */}
                  <button
                    type="button"
                    onClick={() => onConfirmPayment(orderCode)}
                    disabled={countdown === 0}
                    className="w-full py-3.5 rounded-xl bg-[#DC2626] hover:bg-red-700 disabled:bg-slate-400 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-red-600/20 flex items-center justify-center gap-2 transition-all"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {countdown === 0
                        ? 'Mã QR Đã Hết Hạn — Vui Lòng Mở Lại'
                        : 'Xác Nhận Đã Chuyển Khoản (Webhook Đối Soát)'}
                    </span>
                  </button>
                </div>

                {/* Dải logo ngân hàng hỗ trợ chuẩn Hình 3-41 */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-center gap-2">
                  {SUPPORTED_BANKS.map((b) => (
                    <span
                      key={b.code}
                      className={`px-2.5 py-1 rounded-md border text-[10px] font-black tracking-wide ${b.color}`}
                    >
                      {b.code}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* ==================== BƯỚC 3: HOÀN THÀNH THANH TOÁN ==================== */
          <div className="p-6 sm:p-10 max-w-xl mx-auto text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div className="space-y-1.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black uppercase">
                <ShieldCheck className="w-3.5 h-3.5" />
                WEBHOOK HMAC SHA256 • PAID
              </span>
              <h3 className="text-2xl font-black text-slate-900">Thanh Toán VietQR Thành Công!</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Đơn hàng <strong>{orderCode}</strong> — Gói <strong>{selectedPackage.name}</strong> ({priceComma} VNĐ) của khách hàng{' '}
                <strong>{buyerName}</strong> đã được đồng bộ về hệ thống CITYGYM.
              </p>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-4 text-left text-xs space-y-2 shadow-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Mã giao dịch:</span>
                <span className="font-mono font-bold text-slate-900">{orderCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Số tiền đã thanh toán:</span>
                <span className="font-black text-emerald-600">{priceComma} VNĐ</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Số điện thoại nhận Zalo ZNS:</span>
                <span className="font-bold text-slate-900">{buyerPhone}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              {onOpenZalo && (
                <button
                  type="button"
                  onClick={onOpenZalo}
                  className="flex-1 py-3.5 bg-[#0068ff] hover:bg-[#0052cc] text-white font-black rounded-xl text-xs flex items-center justify-center gap-2 shadow"
                >
                  <Smartphone className="w-4 h-4" />
                  <span>Mở Tin Nhắn Zalo ZNS Kèm Mã QR</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="sm:w-40 py-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-black"
              >
                Hoàn Tất &amp; Đóng
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
