import React, { useState, useEffect } from 'react';
import {
  Dumbbell, Clock, CheckCircle2, Copy, Check, Smartphone,
  RefreshCw, ShieldCheck, X, ArrowLeft, User, Phone
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { formatDateVN } from '../../utils/dateFormat';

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

const SUPPORTED_BANKS = ['VCB', 'BIDV', 'ICB', 'TCB', 'MB', 'ACB'];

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

  const todayFormatted = formatDateVN(new Date().toISOString().split('T')[0]);
  const transferContent = `CITYGYM ${orderCode.replace(/-/g, ' ')}`;
  const vietQrImageUrl = `https://img.vietqr.io/image/${BANK_INFO.bankCode}-${BANK_INFO.accountNumber}-qr_only.png?amount=${selectedPackage.price}&addInfo=${encodeURIComponent(
    transferContent
  )}&accountName=${encodeURIComponent(BANK_INFO.accountName)}`;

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
    <div className="fixed inset-0 z-50 bg-[#111827]/65 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4">
      <div className="bg-[#F8FAFC] rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        {/* ==================== HEADER GỌN 1 HÀNG ==================== */}
        <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-2.5 shrink-0">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-[#E11D48] text-white flex items-center justify-center">
                <Dumbbell className="w-4 h-4" />
              </div>
              <div className="leading-tight">
                <p className="font-black text-sm tracking-tight text-[#111827]">
                  CITY<span className="text-[#E11D48]">GYM</span>
                </p>
                <p className="text-[10px] font-medium text-slate-400">Thanh toán VietQR</p>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-2 text-xs font-medium">
              <span className="text-slate-400">1. Chọn gói</span>
              <span className="text-slate-300">/</span>
              <span className={!isPaidSuccess ? 'text-[#E11D48] font-semibold' : 'text-slate-500'}>
                2. Chuyển khoản
              </span>
              <span className="text-slate-300">/</span>
              <span className={isPaidSuccess ? 'text-[#111827] font-semibold' : 'text-slate-400'}>
                3. Hoàn tất
              </span>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-[#111827] text-xs font-semibold flex items-center gap-1 transition shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Đóng</span>
              <X className="w-3.5 h-3.5 sm:hidden" />
            </button>
          </div>
        </div>

        {/* ==================== BODY VỪA KHÍT 1 MÀN HÌNH LAPTOP ==================== */}
        <div className="overflow-y-auto flex-1">
          {!isPaidSuccess ? (
            <div className="p-3.5 sm:p-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* CỘT TRÁI (5/12): THÔNG TIN ĐƠN HÀNG */}
                <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between space-y-3">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                      <h3 className="font-bold text-xs uppercase tracking-wider text-[#111827]">
                        Thông tin đơn hàng
                      </h3>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                        Chờ thanh toán
                      </span>
                    </div>

                    {!isBuyerLocked && (onChangeBuyerName || onChangeBuyerPhone) && (
                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                        <p className="text-[11px] font-semibold text-slate-600">
                          Thông tin nhận thẻ &amp; hóa đơn
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-1.5">
                          <div className="relative">
                            <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={buyerName}
                              onChange={(e) => onChangeBuyerName && onChangeBuyerName(e.target.value)}
                              placeholder="Họ và tên"
                              className="w-full bg-white border border-slate-200 focus:border-[#E11D48] rounded-lg pl-8 pr-2.5 py-1.5 text-xs font-medium text-[#111827] focus:outline-none"
                            />
                          </div>
                          <div className="relative">
                            <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="tel"
                              value={buyerPhone}
                              onChange={(e) => onChangeBuyerPhone && onChangeBuyerPhone(e.target.value)}
                              placeholder="Số điện thoại"
                              className="w-full bg-white border border-slate-200 focus:border-[#E11D48] rounded-lg pl-8 pr-2.5 py-1.5 text-xs font-medium text-[#111827] focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-slate-500 shrink-0">Khách hàng</span>
                        <span className="font-semibold text-[#111827] text-right">
                          {buyerName.trim() || 'Khách hàng mới'}
                          {buyerPhone.trim() ? ` • ${buyerPhone.trim()}` : ''}
                        </span>
                      </div>

                      <div className="flex justify-between items-start gap-2">
                        <span className="text-slate-500 shrink-0">Gói dịch vụ</span>
                        <div className="text-right">
                          <p className="font-bold text-[#111827]">{selectedPackage.name}</p>
                          <p className="text-[11px] text-slate-500 leading-snug">
                            Tập 24/7
                            {selectedPackage.ptSessions > 0 ? ` • ${selectedPackage.ptSessions} buổi PT` : ''}
                            {hasAi ? ' • AI Dinh dưỡng' : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-500">Mã đơn hàng</span>
                        <span className="font-mono font-semibold text-[#111827]">{orderCode}</span>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-500">Ngày đăng ký</span>
                        <span className="font-medium text-[#111827]">{todayFormatted}</span>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-500">Thời hạn</span>
                        <span className="font-medium text-[#111827]">
                          {selectedPackage.duration}
                          {freezeDays > 0 ? ` (+${freezeDays} ngày bảo lưu)` : ''}
                        </span>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-500">Giá gói</span>
                        <span className="font-medium text-[#111827]">{priceDot} đ</span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex justify-between items-baseline gap-2">
                      <span className="font-bold text-xs text-slate-600">Tổng thanh toán</span>
                      <span className="text-xl font-black text-[#E11D48] tabular-nums">
                        {priceDot} đ
                      </span>
                    </div>
                  </div>

                  <p className="pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
                    Hợp đồng và thẻ hội viên sẽ được kích hoạt ngay sau khi hệ thống nhận được chuyển khoản.
                  </p>
                </div>

                {/* CỘT PHẢI (7/12): QUÉT MÃ VIETQR & NÚT XÁC NHẬN HIỆN NGAY */}
                <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-4 flex flex-col justify-between space-y-2.5">
                  {/* Đếm ngược 15 phút gọn */}
                  <div className="px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-slate-700">
                        <Clock className="w-3.5 h-3.5 text-[#E11D48]" />
                        Hiệu lực mã QR:{' '}
                        <strong className="font-mono font-bold text-[#E11D48]">
                          {formatCountdown(countdown)}
                        </strong>
                      </span>
                      <span className="text-[11px] text-slate-400">Quét bằng ứng dụng ngân hàng</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#E11D48] rounded-full transition-all duration-1000 ease-linear"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* QR + Thông tin tài khoản xếp cạnh nhau trên màn hình rộng để giảm chiều cao */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-center py-1">
                    <div className="sm:col-span-5 flex flex-col items-center">
                      <div className="flex items-center gap-2 mb-1.5 text-[11px] font-bold">
                        <span className="text-[#E11D48]">VIETQR</span>
                        <span className="text-slate-300">|</span>
                        <span className="text-slate-600">NAPAS 24/7</span>
                      </div>
                      <div className="p-2 bg-white rounded-xl border border-slate-200">
                        {!qrImgFailed ? (
                          <img
                            src={vietQrImageUrl}
                            alt="Mã VietQR NAPAS 24/7"
                            onError={() => setQrImgFailed(true)}
                            className="w-36 h-36 object-contain"
                          />
                        ) : (
                          <QRCodeSVG
                            value={`VIETQR|${BANK_INFO.bankCode}|${BANK_INFO.accountNumber}|${selectedPackage.price}|${transferContent}`}
                            size={140}
                            level="M"
                          />
                        )}
                      </div>
                    </div>

                    <div className="sm:col-span-7 space-y-2 text-xs">
                      <div className="flex justify-between items-center gap-2 pb-1.5 border-b border-slate-100">
                        <span className="text-slate-500">Ngân hàng</span>
                        <span className="font-semibold text-[#111827]">{BANK_INFO.bankDisplay}</span>
                      </div>

                      <div className="flex justify-between items-center gap-2 pb-1.5 border-b border-slate-100">
                        <span className="text-slate-500">Số tài khoản</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-[#111827]">{BANK_INFO.accountNumber}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy('stk', BANK_INFO.accountNumber)}
                            className="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 transition"
                            title="Sao chép số tài khoản"
                          >
                            {copiedField === 'stk' ? (
                              <Check className="w-3 h-3 text-[#111827]" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="flex justify-between items-center gap-2 pb-1.5 border-b border-slate-100">
                        <span className="text-slate-500">Chủ tài khoản</span>
                        <span className="font-semibold text-[#111827] text-right">{BANK_INFO.accountName}</span>
                      </div>

                      <div className="flex justify-between items-center gap-2 pb-1.5 border-b border-slate-100">
                        <span className="text-slate-500">Số tiền</span>
                        <span className="font-bold text-[#111827]">{priceDot} đ</span>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-500 shrink-0">Nội dung CK</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-[#E11D48]">{transferContent}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy('nd', transferContent)}
                            className="p-1 rounded bg-rose-50 hover:bg-rose-100 text-[#E11D48] transition"
                            title="Sao chép nội dung chuyển khoản"
                          >
                            {copiedField === 'nd' ? (
                              <Check className="w-3 h-3 text-[#111827]" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Ghi chú & Trạng thái tự động */}
                  <div className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center gap-2 text-[11px] text-slate-600">
                    <RefreshCw className="w-3 h-3 text-[#E11D48] animate-spin shrink-0" />
                    <span>Giữ nguyên nội dung chuyển khoản — Hệ thống đang chờ xác nhận tự động</span>
                  </div>

                  {/* Nút xác nhận luôn hiện ngay trong 1 màn hình */}
                  <button
                    type="button"
                    onClick={() => onConfirmPayment(orderCode)}
                    disabled={countdown === 0}
                    className="w-full py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] disabled:bg-slate-300 text-white font-bold text-xs tracking-wide flex items-center justify-center gap-2 transition"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {countdown === 0
                        ? 'Mã QR đã hết hạn — Vui lòng mở lại'
                        : 'Xác nhận đã chuyển khoản'}
                    </span>
                  </button>

                  {/* Ngân hàng hỗ trợ gọn */}
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5">
                    {SUPPORTED_BANKS.map((code) => (
                      <span
                        key={code}
                        className="px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-[10px] font-semibold text-slate-600"
                      >
                        {code}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* ==================== BƯỚC 3: HOÀN TẤT ==================== */
            <div className="p-6 sm:p-8 max-w-lg mx-auto text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-slate-100 text-[#111827] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 text-[#E11D48]" />
              </div>

              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#E11D48]" />
                  Đã xác nhận thanh toán
                </span>
                <h3 className="text-xl font-black text-[#111827]">Thanh toán thành công!</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Đơn hàng <strong>{orderCode}</strong> — Gói <strong>{selectedPackage.name}</strong> ({priceDot} đ) của{' '}
                  <strong>{buyerName}</strong> đã được kích hoạt trên hệ thống CITYGYM.
                </p>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-3.5 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Mã đơn hàng</span>
                  <span className="font-mono font-semibold text-[#111827]">{orderCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Số tiền đã thanh toán</span>
                  <span className="font-bold text-[#111827]">{priceDot} đ</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Số điện thoại nhận thông báo</span>
                  <span className="font-semibold text-[#111827]">{buyerPhone}</span>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                {onOpenZalo && (
                  <button
                    type="button"
                    onClick={onOpenZalo}
                    className="flex-1 py-2.5 bg-[#E11D48] hover:bg-[#BE123C] text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition"
                  >
                    <Smartphone className="w-4 h-4" />
                    <span>Xem thông báo Zalo kèm mã QR</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="sm:w-36 py-2.5 bg-[#111827] hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition"
                >
                  Hoàn tất
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
