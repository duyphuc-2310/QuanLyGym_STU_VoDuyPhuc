import React, { useEffect } from 'react';
import {
  X, CheckCircle2, ShieldCheck, MapPin, QrCode, Phone,
  ExternalLink, Bell, Smartphone, Share2, Sparkles
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { ZaloZnsMessage } from '../../types';
import { playZaloNotificationSound } from '../../utils/audio';

interface ZaloNotificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  message: ZaloZnsMessage | null;
  onOpenCheckin?: (code: string) => void;
}

export const ZaloNotificationModal: React.FC<ZaloNotificationModalProps> = ({
  isOpen,
  onClose,
  message,
  onOpenCheckin,
}) => {
  useEffect(() => {
    if (isOpen) {
      playZaloNotificationSound();
    }
  }, [isOpen]);

  if (!isOpen || !message) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">

      {/* Smartphone frame container */}
      <div className="bg-slate-900 border-2 border-slate-700 rounded-[2.5rem] p-3 max-w-sm w-full shadow-2xl relative">

        {/* Phone Speaker Notch */}
        <div className="w-24 h-4 bg-slate-800 rounded-full mx-auto mb-2 flex items-center justify-center">
          <div className="w-10 h-1 bg-slate-600 rounded-full"></div>
        </div>

        {/* Smartphone Screen Inner */}
        <div className="bg-[#f2f4f7] rounded-[2rem] overflow-hidden text-slate-800 shadow-inner flex flex-col max-h-[85vh]">

          {/* Zalo Top App Bar */}
          <div className="bg-[#0068ff] text-white px-4 py-3 flex items-center justify-between shrink-0 shadow-sm">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-white text-[#0068ff] flex items-center justify-center font-black text-xs shadow-sm">
                Z
              </div>
              <div>
                <div className="flex items-center gap-1">
                  <span className="font-bold text-xs tracking-wide">Zalo Official Account</span>
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                </div>
                <p className="text-[10px] text-blue-100 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block animate-pulse"></span>
                  CITYGYM STU Official • Tích Xanh
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Message Stream */}
          <div className="p-3.5 overflow-y-auto space-y-3 flex-1 text-xs">

            {/* Timestamp pill */}
            <div className="text-center">
              <span className="bg-slate-200/80 text-slate-500 text-[10px] px-2.5 py-0.5 rounded-full font-medium">
                Hôm nay, {message.sentAt || new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>

            {/* Official ZNS Card */}
            <div className="bg-white rounded-2xl shadow-md border border-slate-200/80 overflow-hidden">

              {/* Header banner */}
              <div className="bg-gradient-to-r from-red-600 to-red-700 text-white p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-black tracking-widest text-red-200 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-300" />
                    Zalo Notification Service (ZNS)
                  </span>
                  <span className="text-[9px] bg-white/20 px-1.5 py-0.5 rounded text-white font-mono">
                    Hệ Thống STU
                  </span>
                </div>
                <h4 className="text-sm font-black mt-1 uppercase tracking-tight">
                  {message.templateType === 'TRIAL_EPASS'
                    ? '🎉 Xác Nhận Vé Tập Thử E-Pass 0Đ'
                    : message.templateType === 'ACCOUNT_CREDENTIALS'
                      ? '🔐 Cấp Tài Khoản & Kích Hoạt Hội Viên'
                      : message.templateType === 'RENEWAL_REMINDER'
                        ? '⏳ Thông Báo Gia Hạn Gói Tập Hội Viên'
                        : '💳 Thông Báo Kích Hoạt Hợp Đồng Hội Viên'}
                </h4>
              </div>

              {/* Message Content */}
              <div className="p-3.5 space-y-2.5 text-slate-700 text-[11px]">
                <p className="leading-relaxed">
                  Kính gửi anh/chị <strong className="text-slate-900 font-bold">{message.recipientName}</strong>,
                </p>

                {message.templateType === 'RENEWAL_REMINDER' ? (
                  <>
                    <p className="leading-relaxed">
                      <strong>CITYGYM STU Campus</strong> xin thông báo hợp đồng hội viên của anh/chị <strong>sắp hết hạn</strong>. Quý hội viên vui lòng gia hạn sớm để không gián đoạn lịch tập 24/7 và giữ nguyên quyền lợi ưu đãi:
                    </p>
                    <div className="bg-amber-50 rounded-2xl p-3.5 border-2 border-amber-300 space-y-2 text-slate-800 shadow-sm">
                      <div className="flex justify-between items-center pb-1.5 border-b border-amber-200">
                        <span className="text-slate-600">Mã hợp đồng:</span>
                        <strong className="font-mono text-[#DC2626]">{message.contractCode}</strong>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600">Gói hiện tại:</span>
                        <strong className="text-slate-900">{message.customData?.packageName || 'Gói Hội Viên'}</strong>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600">Ngày hết hạn:</span>
                        <strong className="text-red-600 font-black">{message.customData?.endDate}</strong>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-slate-600">Thời gian còn lại:</span>
                        <span className="px-2 py-0.5 rounded-full bg-red-600 text-white font-black text-[10px]">
                          {Number(message.customData?.daysLeft || 0) <= 0
                            ? 'Đã hết hạn'
                            : `Còn ${message.customData?.daysLeft} ngày`}
                        </span>
                      </div>
                    </div>
                    <p className="text-[10px] text-slate-500 leading-relaxed">
                      Quý khách có thể gia hạn trực tiếp tại quầy Lễ tân (180 Cao Lỗ, Q8) hoặc liên hệ Hotline <strong>1900 8899</strong>.
                    </p>
                  </>
                ) : message.templateType === 'ACCOUNT_CREDENTIALS' ? (
                  <>
                    <p className="leading-relaxed">
                      Chúc mừng anh/chị đã hoàn tất thanh toán và chính thức trở thành <strong>Hội Viên CITYGYM STU Campus</strong>! Dưới đây là thông tin tài khoản đăng nhập Cổng Hội Viên:
                    </p>

                    {/* Account Box */}
                    <div className="bg-red-50/70 rounded-2xl p-3.5 border-2 border-[#DC2626]/30 space-y-2 text-slate-800 shadow-sm">
                      <div className="flex items-center justify-between pb-2 border-b border-red-200">
                        <span className="font-bold text-xs uppercase text-[#DC2626]">Thông Tin Đăng Nhập:</span>
                        <span className="text-[10px] bg-white px-2 py-0.5 rounded-full font-bold text-slate-700 border border-red-200">
                          {message.customData?.packageName || 'CityVIP 12 Tháng'}
                        </span>
                      </div>

                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-600 font-semibold">Tên đăng nhập / SĐT:</span>
                        <strong className="font-mono text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200 font-black">
                          {message.username || message.recipientPhone}
                        </strong>
                      </div>

                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-600 font-semibold">Mật khẩu khởi tạo:</span>
                        <strong className="font-mono text-[#DC2626] bg-white px-2 py-0.5 rounded border border-red-200 font-black">
                          {message.password || '123456'}
                        </strong>
                      </div>

                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-600">Mã hợp đồng:</span>
                        <span className="font-mono font-bold text-slate-800">{message.contractCode || 'HD-2026-STU'}</span>
                      </div>
                    </div>

                    {/* Real Scannable QR Code for Counter Check-in */}
                    <div className="bg-white rounded-2xl p-3.5 border-2 border-slate-200 text-center space-y-2 shadow-sm">
                      <p className="text-[10px] font-black uppercase tracking-wider text-[#DC2626]">
                        Mã QR Check-in Tại Quầy Lễ Tân
                      </p>
                      <div className="inline-block p-2 bg-white rounded-xl border border-slate-200 shadow-inner">
                        <QRCodeSVG
                          value={`CG|H|${message.contractCode || message.ticketCode || ''}|${message.recipientName}|${message.recipientPhone}|${message.customData?.packageName || 'CityVIP 12 Tháng'}|${message.customData?.endDate || ''}|${message.customData?.remainingSessions || '0'}`}
                          size={140}
                          level="L"
                        />
                      </div>
                      <p className="font-mono font-black text-xs text-slate-900">
                        {message.contractCode || message.ticketCode || message.recipientPhone}
                      </p>
                      <p className="text-[10px] text-slate-500 leading-tight">
                        Đưa mã QR này cho Lễ tân quét camera để check-in vào phòng tập ngay!
                      </p>
                    </div>

                    <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1 text-[10px] text-slate-600">
                      <p className="font-bold text-slate-800">📌 Hướng dẫn sử dụng:</p>
                      <p>1. Đưa <strong>Mã QR</strong> trên cho Lễ tân tại quầy để quét vào tập.</p>
                      <p>2. Hoặc truy cập link <strong>/#admin</strong> nhập SĐT & Mật khẩu để vào <strong>Cổng Hội Viên</strong>.</p>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="leading-relaxed">
                      {message.templateType === 'CONTRACT_ACTIVATED'
                        ? <>Cảm ơn anh/chị đã đăng ký gói tập tại <strong>CITYGYM</strong>. Hệ thống xin gửi thông tin xác nhận & mã QR Check-in để đến quầy Lễ tân:</>
                        : <>Cảm ơn anh/chị đã tin chọn <strong>CITYGYM</strong>. Hệ thống xin gửi thông tin vé tập thử 24/7 và mã QR Check-in tại quầy Lễ tân:</>}
                    </p>

                    {/* Key-Value Ticket Grid */}
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-1.5">
                      <div className="flex justify-between items-center pb-1.5 border-b border-slate-200">
                        <span className="text-slate-500">Mã Check-in:</span>
                        <span className="font-mono font-black text-red-600 text-xs bg-red-50 px-2 py-0.5 rounded border border-red-200">
                          {message.ticketCode || message.contractCode || 'EPASS-2026'}
                        </span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Số điện thoại:</span>
                        <strong className="text-slate-900">{message.recipientPhone}</strong>
                      </div>

                      {message.customData?.packageName && (
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Gói đăng ký:</span>
                          <strong className="text-[#DC2626] text-right">{message.customData.packageName}</strong>
                        </div>
                      )}

                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Cơ sở tập luyện:</span>
                        <strong className="text-slate-900 text-right">{message.branchName || 'CITYGYM STU Campus'}</strong>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Địa chỉ:</span>
                        <span className="text-slate-700 text-right font-medium">180 Cao Lỗ, Phường 4, Quận 8, TP.HCM</span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-slate-500">Thời gian mở cửa:</span>
                        <strong className="text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">24/7 quanh năm</strong>
                      </div>
                    </div>

                    {/* Real Scannable QR Code Preview for Reception Counter */}
                    <div className="bg-white rounded-2xl p-3.5 border-2 border-red-200 text-center space-y-2 shadow-sm">
                      <p className="text-[10px] font-black uppercase tracking-wider text-red-600">
                        Mã QR Quét Check-in Tại Quầy Lễ Tân
                      </p>
                      <div className="inline-block p-2 bg-white rounded-xl border border-slate-200 shadow-inner">
                        <QRCodeSVG
                          value={
                            message.templateType === 'CONTRACT_ACTIVATED'
                              ? `CG|P|${message.ticketCode || message.contractCode || ''}|${message.recipientName}|${message.recipientPhone}|${message.customData?.packageName || 'Gói Hội Viên'}`
                              : `CG|T|${message.ticketCode || 'TRIAL-2026'}|${message.recipientName}|${message.recipientPhone}|${new Date().toISOString().split('T')[0]}`
                          }
                          size={144}
                          level="L"
                        />
                      </div>
                      <p className="font-mono font-black text-xs text-slate-900">
                        {message.ticketCode || message.contractCode || message.recipientPhone}
                      </p>
                      <p className="text-[10px] text-slate-600 leading-tight">
                        Đưa mã QR này tại quầy Lễ tân hoặc cửa xoay để quét camera vào tập ngay!
                      </p>
                    </div>
                  </>
                )}

                <div className="pt-1 text-[10px] text-slate-400 italic">
                  * Tin nhắn này được gửi tự động từ hệ thống quản lý CityGym STU Luận Văn Tốt Nghiệp 2026.
                </div>
              </div>

              {/* Action Buttons inside Card */}
              <div className="p-3 bg-slate-50 border-t border-slate-200 flex flex-col gap-2">
                {message.templateType === 'ACCOUNT_CREDENTIALS' ? (
                  <button
                    onClick={() => {
                      onClose();
                      window.location.hash = '#admin';
                    }}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#DC2626] to-[#EF4444] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all hover:scale-[1.01]"
                  >
                    <span>Vào Cổng Đăng Nhập Hội Viên (#admin)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  onOpenCheckin && message.ticketCode && (
                    <button
                      onClick={() => {
                        onOpenCheckin(message.ticketCode || '');
                        onClose();
                      }}
                      className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>Mô Phỏng Quét Check-in Tại Cửa Xoay</span>
                    </button>
                  )
                )}

                <a
                  href="https://maps.google.com/?q=180+Cao+Lo+Phuong+4+Quan+8+TPHCM"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 font-semibold text-[11px] flex items-center justify-center gap-1.5 transition-all"
                >
                  <MapPin className="w-3.5 h-3.5 text-red-600" />
                  <span>Xem Chỉ Đường Google Maps (180 Cao Lỗ, Q8)</span>
                </a>
              </div>

            </div>

          </div>

          {/* Bottom simulated phone bar */}
          <div className="p-3 bg-white border-t border-slate-200 flex items-center justify-between text-slate-400 text-xs shrink-0">
            <span className="text-[10px]">Đã nhận lúc {message.sentAt || 'Vừa xong'}</span>
            <div className="flex items-center gap-1 text-emerald-600 font-bold text-[10px]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Đã chuyển qua Zalo ZNS</span>
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};

