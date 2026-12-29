import React, { useState, useEffect, useRef, useCallback } from 'react';
import { 
  QrCode, CheckCircle2, XCircle,
  Volume2, VolumeX, Flame,
  Camera, CameraOff, SwitchCamera, Zap, AlertTriangle, ChevronDown, ChevronUp, FlaskConical
} from 'lucide-react';
import { CheckInLog, CheckInStatus, Lead, Membership } from '../../types';
import { formatDateVN } from '../../utils/dateFormat';

interface CheckinScannerProps {
  memberships: Membership[];
  leads: Lead[];
  checkinLogs: CheckInLog[];
  onCheckinSuccess: (log: CheckInLog) => void;
  onUpdateLeadStatus: (ticketCode: string, status: any) => void;
  onSyncLead?: (lead: Lead) => void;
  onSyncMembership?: (m: Membership) => void;
}

export const CheckinScanner: React.FC<CheckinScannerProps> = ({
  memberships,
  leads,
  checkinLogs,
  onCheckinSuccess,
  onUpdateLeadStatus,
  onSyncLead,
  onSyncMembership,
}) => {
  const [scanInput, setScanInput] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showDemoMode, setShowDemoMode] = useState(false);
  const [filterType, setFilterType] = useState<'ALL' | 'SUCCESS' | 'DENIED'>('ALL');
  const [activeResult, setActiveResult] = useState<{
    status: CheckInStatus;
    name: string;
    phone?: string;
    title: string;
    detail: string;
    subDetail?: string;
  } | null>(null);

  // ==================== REAL-TIME CAMERA QR SCANNER STATES ====================
  const [cameraActive, setCameraActive] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  const [activeCameraIndex, setActiveCameraIndex] = useState<number>(0);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scannerEngine, setScannerEngine] = useState<'BarcodeDetector' | 'jsQR' | 'Initializing'>('Initializing');
  const [scanFlash, setScanFlash] = useState<'SUCCESS' | 'DENIED' | null>(null);
  const [lastScannedCode, setLastScannedCode] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const watchdogRef = useRef<any>(null);
  const lastScanMetaRef = useRef<{ code: string; time: number }>({ code: '', time: 0 });
  const lastCheckTimestampRef = useRef<number>(0);

  // Play audio sound simulation (instant low-latency beep)
  const playSound = useCallback((status: CheckInStatus) => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (status === 'SUCCESS') {
        osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
        osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.08); // A5
        gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.22);
      } else {
        osc.frequency.setValueAtTime(220, audioCtx.currentTime); // A3 error buzz
        gain.gain.setValueAtTime(0.22, audioCtx.currentTime);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.32);
      }
    } catch (e) {
      // AudioContext fallback
    }
  }, [soundEnabled]);

  const triggerFlash = (status: 'SUCCESS' | 'DENIED') => {
    setScanFlash(status);
    setTimeout(() => setScanFlash(null), 500);
  };

  const handleExecuteScan = useCallback((rawVal?: string) => {
    const val = (rawVal !== undefined ? rawVal : scanInput).trim();
    if (!val) return;

    const timeStr = new Date().toLocaleTimeString('vi-VN');
    setLastScannedCode(val);

    // Parse structured QR payload:
    // - CG|T|<ticketCode>|<name>|<phone>|<date>
    // - CG|P|<orderCode>|<name>|<phone>|<packageName>
    // - CG|H|<contractCode>|<name>|<phone>|<packageName>|<endDate>|<remainingSessions>|<qrTokenKey?>
    // - CITYGYM|<contractCode>|<phone>|<timestamp>
    let parsedType: 'T' | 'P' | 'H' | null = null;
    let parsedCode = val;
    let parsedName = '';
    let parsedPhone = val;
    let parsedExtra = '';
    let parsedEndDate = '';
    let parsedSessions = 0;
    let parsedToken = '';

    if (val.toUpperCase().startsWith('CG|')) {
      const parts = val.split('|');
      const kind = (parts[1] || '').toUpperCase();
      if (kind === 'T' || kind === 'P' || kind === 'H') parsedType = kind;
      parsedCode = (parts[2] || '').trim();
      parsedName = (parts[3] || '').trim();
      parsedPhone = (parts[4] || '').trim();
      parsedExtra = (parts[5] || '').trim();
      parsedEndDate = (parts[6] || '').trim();
      parsedSessions = parseInt(parts[7] || '0', 10) || 0;
      parsedToken = (parts[8] || '').trim();
      setLastScannedCode(parsedCode || val);
    } else if (val.toUpperCase().startsWith('CITYGYM|')) {
      const parts = val.split('|');
      parsedCode = (parts[1] || '').trim();
      parsedPhone = (parts[2] || '').trim();
      setLastScannedCode(parsedCode || val);
    }

    const uniqueCheckKey = parsedToken ? `${parsedCode}#${parsedToken}` : parsedCode;

    // 1. Kiểm tra nếu là Vé tập thử E-Pass (TRIAL-... hoặc CG|T|...)
    if (parsedType === 'T' || parsedCode.toUpperCase().includes('TRIAL-') || parsedCode.toUpperCase().startsWith('TRIAL')) {
      const lead = leads.find((l) => l.ticketCode.toUpperCase() === parsedCode.toUpperCase());
      const alreadyUsed =
        lead?.status === 'TRIAL_CHECKED_IN' ||
        checkinLogs.some(
          (c) =>
            c.status === 'SUCCESS' &&
            (c.contractCode?.toUpperCase() === parsedCode.toUpperCase() ||
              c.note.toUpperCase().includes(parsedCode.toUpperCase()))
        );

      if (alreadyUsed) {
        const displayName = lead?.fullName || parsedName || 'Khách Tập Thử';
        setActiveResult({
          status: 'DENIED',
          name: displayName,
          phone: lead?.phone || parsedPhone,
          title: 'MÃ QR ĐÃ ĐƯỢC CHECK-IN TRƯỚC ĐÓ',
          detail: `Mã vé tập thử ${parsedCode} đã được quét check-in rồi. Không thể dùng lại mã cũ!`,
          subDetail: 'Mỗi lượt đăng ký chỉ sử dụng mã QR Check-in tương ứng 1 lần.',
        });
        playSound('DENIED');
        triggerFlash('DENIED');
        onCheckinSuccess({
          id: Date.now(),
          name: displayName,
          type: 'TẬP THỬ',
          status: 'DENIED',
          note: `Từ chối: Mã ${parsedCode} đã được check-in trước đó`,
          time: timeStr,
        });
        if (rawVal === undefined) setScanInput('');
        return;
      }

      if (lead) {
        const result = {
          status: 'SUCCESS' as CheckInStatus,
          name: lead.fullName,
          phone: lead.phone,
          title: 'VÉ TẬP THỬ 03 NGÀY HỢP LỆ',
          detail: `Khách hàng tiềm năng đăng ký qua Landing Page. Dịch vụ: ${lead.service}.`,
          subDetail: 'Đã cập nhật trạng thái phễu CRM: Đã check-in tập thử.',
        };
        setActiveResult(result);
        playSound('SUCCESS');
        triggerFlash('SUCCESS');
        onUpdateLeadStatus(lead.ticketCode, 'TRIAL_CHECKED_IN');
        onCheckinSuccess({
          id: Date.now(),
          name: lead.fullName,
          type: 'TẬP THỬ',
          status: 'SUCCESS',
          note: `Vé ${lead.ticketCode} check-in hợp lệ`,
          time: timeStr,
          contractCode: lead.ticketCode,
        });
      } else if (parsedType === 'T' && parsedName && parsedPhone) {
        // Cross-device QR: Khách đăng ký trên máy khác -> tự động đồng bộ vào CRM thiết bị Lễ tân & cho phép Check-in!
        const syncedLead: Lead = {
          id: Date.now(),
          ticketCode: parsedCode,
          fullName: parsedName,
          phone: parsedPhone,
          service: 'Vé Tập Thử E-Pass 0Đ (Quét QR Zalo)',
          status: 'TRIAL_CHECKED_IN',
          date: parsedExtra || new Date().toISOString().split('T')[0],
        };
        if (onSyncLead) onSyncLead(syncedLead);

        setActiveResult({
          status: 'SUCCESS',
          name: parsedName,
          phone: parsedPhone,
          title: 'VÉ TẬP THỬ 03 NGÀY HỢP LỆ (ĐỒNG BỘ QR)',
          detail: `Mã vé ${parsedCode} hợp lệ từ tin nhắn Zalo / Landing Page.`,
          subDetail: 'Đã tự động đồng bộ thông tin khách vào danh sách CRM Lễ tân.',
        });
        playSound('SUCCESS');
        triggerFlash('SUCCESS');
        onCheckinSuccess({
          id: Date.now(),
          name: parsedName,
          type: 'TẬP THỬ',
          status: 'SUCCESS',
          note: `Vé ${parsedCode} check-in hợp lệ (QR Zalo)`,
          time: timeStr,
          contractCode: parsedCode,
        });
      } else {
        const result = {
          status: 'DENIED' as CheckInStatus,
          name: 'Khách Vãng Lai',
          title: 'TỪ CHỐI CHECK-IN TẬP THỬ',
          detail: `Mã vé tập thử (${parsedCode}) không tồn tại trên hệ thống hoặc đã hết hạn 03 ngày.`,
        };
        setActiveResult(result);
        playSound('DENIED');
        triggerFlash('DENIED');
        onCheckinSuccess({
          id: Date.now(),
          name: 'Khách vãng lai',
          type: 'TẬP THỬ',
          status: 'DENIED',
          note: `Từ chối: Mã vé ${parsedCode} không tồn tại`,
          time: timeStr,
        });
      }
      if (rawVal === undefined) setScanInput('');
      return;
    }

    // 2. Kiểm tra nếu là Mã đơn thanh toán VietQR (PAY-... hoặc CG|P|...)
    if (parsedType === 'P' || parsedCode.toUpperCase().startsWith('PAY-')) {
      const lead = leads.find((l) => l.ticketCode.toUpperCase() === parsedCode.toUpperCase());
      const targetPhone = lead?.phone || parsedPhone;
      const targetName = lead?.fullName || parsedName || 'Khách Mua Gói';
      const targetPkg = lead?.packageName || lead?.service || parsedExtra || 'Gói Hội Viên';

      // Kiểm tra mã PAY-... này đã check-in trước đó chưa
      const alreadyUsedPay = checkinLogs.some(
        (c) =>
          c.status === 'SUCCESS' &&
          (c.contractCode?.toUpperCase() === parsedCode.toUpperCase() ||
            c.note.toUpperCase().includes(parsedCode.toUpperCase()))
      );

      if (alreadyUsedPay) {
        setActiveResult({
          status: 'DENIED',
          name: targetName,
          phone: targetPhone,
          title: 'MÃ QR ĐÃ ĐƯỢC CHECK-IN TRƯỚC ĐÓ',
          detail: `Mã đơn ${parsedCode} (${targetName}) đã được quét check-in trước đó!`,
          subDetail: 'Mỗi mã QR đăng ký chỉ sử dụng để check-in 1 lần. Vui lòng dùng mã mới.',
        });
        playSound('DENIED');
        triggerFlash('DENIED');
        onCheckinSuccess({
          id: Date.now(),
          name: targetName,
          type: 'HỘI VIÊN',
          status: 'DENIED',
          note: `Từ chối: Mã ${parsedCode} đã được check-in trước đó`,
          time: timeStr,
        });
        if (rawVal === undefined) setScanInput('');
        return;
      }

      // Khớp ĐÚNG người (khớp cả Tên + SĐT) chứ không khớp bừa chỉ theo SĐT!
      const activeM = memberships.find(
        (m) =>
          m.status === 'ACTIVE' &&
          m.memberPhone === targetPhone &&
          m.memberName.trim().toLowerCase() === targetName.trim().toLowerCase()
      );
      if (activeM) {
        setActiveResult({
          status: 'SUCCESS',
          name: activeM.memberName,
          phone: activeM.memberPhone,
          title: 'CHECK-IN HỘI VIÊN THÀNH CÔNG',
          detail: `Gói tập: ${activeM.packageName} (Mã đơn ${parsedCode} • HĐ ${activeM.contractCode}).`,
          subDetail: `Số buổi PT 1-1 còn lại: ${activeM.remainingSessions} buổi.`,
        });
        playSound('SUCCESS');
        triggerFlash('SUCCESS');
        onCheckinSuccess({
          id: Date.now(),
          name: activeM.memberName,
          type: 'HỘI VIÊN',
          status: 'SUCCESS',
          note: `${activeM.packageName} (${parsedCode}) check-in hợp lệ`,
          time: timeStr,
          contractCode: parsedCode,
        });
        if (rawVal === undefined) setScanInput('');
        return;
      }

      if (lead || (parsedType === 'P' && parsedName && parsedPhone)) {
        if (!lead && onSyncLead) {
          onSyncLead({
            id: Date.now(),
            ticketCode: parsedCode,
            fullName: targetName,
            phone: targetPhone,
            service: targetPkg,
            packageName: targetPkg,
            status: 'PAID_PENDING_APPROVAL',
            date: new Date().toISOString().split('T')[0],
          });
        }
        setActiveResult({
          status: 'SUCCESS',
          name: targetName,
          phone: targetPhone,
          title: 'ĐÃ THANH TOÁN VIETQR (CHỜ DUYỆT HĐ)',
          detail: `Khách đã thanh toán ${targetPkg} (${parsedCode}).`,
          subDetail: 'Lễ tân/Admin có thể duyệt cấp tài khoản trong mục Lead CRM.',
        });
        playSound('SUCCESS');
        triggerFlash('SUCCESS');
        onCheckinSuccess({
          id: Date.now(),
          name: targetName,
          type: 'HỘI VIÊN',
          status: 'SUCCESS',
          note: `Đơn ${parsedCode} (${targetPkg}) check-in tại quầy`,
          time: timeStr,
          contractCode: parsedCode,
        });
        if (rawVal === undefined) setScanInput('');
        return;
      }
    }

    // 3. Kiểm tra nếu là Hội viên (ưu tiên khớp đúng contractCode trước, rồi Tên+SĐT, cuối cùng mới là SĐT nhập tay)
    let member =
      memberships.find((m) => parsedCode && m.contractCode.toUpperCase() === parsedCode.toUpperCase()) ||
      (parsedName
        ? memberships.find(
            (m) =>
              m.memberName.trim().toLowerCase() === parsedName.toLowerCase() &&
              m.memberPhone === parsedPhone
          )
        : memberships.find(
            (m) =>
              m.memberPhone === val ||
              m.contractCode.toUpperCase() === val.toUpperCase() ||
              val.toLowerCase() === 'member' ||
              val.includes('CITYGYM-MEMBER-PHUC')
          ));

    // Cross-device QR cho Hợp đồng chính thức (CG|H|HD-...|Ten|SDT|Goi|EndDate|Sessions)
    if (!member && parsedType === 'H' && parsedCode && parsedName && parsedPhone) {
      const syncedMember: Membership = {
        id: Date.now(),
        contractCode: parsedCode,
        memberName: parsedName,
        memberPhone: parsedPhone,
        packageName: parsedExtra || 'CityVIP 12 Tháng',
        packagePrice: 5800000,
        startDate: new Date().toISOString().split('T')[0],
        endDate: parsedEndDate || new Date(Date.now() + 365 * 86400000).toISOString().split('T')[0],
        remainingSessions: parsedSessions || 0,
        totalSessions: parsedSessions || 0,
        status: 'ACTIVE',
        maxFreezeDays: 60,
        frozenDaysUsed: 0,
      };
      if (onSyncMembership) onSyncMembership(syncedMember);
      member = syncedMember;
    }

    // Kiểm tra mã QR hợp đồng / token 60s này đã check-in chưa
    if (member && (parsedType === 'H' || parsedCode.toUpperCase().startsWith('HD-'))) {
      const alreadyUsedContractQr = checkinLogs.some(
        (c) =>
          c.status === 'SUCCESS' &&
          (c.contractCode?.toUpperCase() === uniqueCheckKey.toUpperCase() ||
            (!parsedToken && c.contractCode?.toUpperCase() === parsedCode.toUpperCase()))
      );
      if (alreadyUsedContractQr) {
        setActiveResult({
          status: 'DENIED',
          name: member.memberName,
          phone: member.memberPhone,
          title: 'MÃ QR ĐÃ ĐƯỢC CHECK-IN TRƯỚC ĐÓ',
          detail: `Mã QR (${parsedCode}) của ${member.memberName} đã được quét check-in trước đó!`,
          subDetail: 'Vui lòng chờ mã QR động 60s làm mới trên Cổng Hội Viên để quét lượt tiếp theo.',
        });
        playSound('DENIED');
        triggerFlash('DENIED');
        onCheckinSuccess({
          id: Date.now(),
          name: member.memberName,
          type: 'HỘI VIÊN',
          status: 'DENIED',
          note: `Từ chối: Mã ${parsedCode} đã được check-in trước đó`,
          time: timeStr,
        });
        if (rawVal === undefined) setScanInput('');
        return;
      }
    }

    if (member) {
      if (member.status === 'FROZEN') {
        const result = {
          status: 'DENIED' as CheckInStatus,
          name: member.memberName,
          phone: member.memberPhone,
          title: 'HỢP ĐỒNG ĐANG BẢO LƯU',
          detail: `Hợp đồng ${member.contractCode} đang trong thời gian đóng băng bảo lưu (${member.frozenDaysUsed} ngày).`,
          subDetail: 'Vui lòng đến quầy mở lại hợp đồng trước khi vào tập!',
        };
        setActiveResult(result);
        playSound('DENIED');
        triggerFlash('DENIED');
        onCheckinSuccess({
          id: Date.now(),
          name: member.memberName,
          type: 'HỘI VIÊN',
          status: 'DENIED',
          note: 'Từ chối: Gói tập đang đóng băng bảo lưu',
          time: timeStr,
          contractCode: member.contractCode,
        });
      } else if (member.status === 'EXPIRED') {
        const result = {
          status: 'DENIED' as CheckInStatus,
          name: member.memberName,
          phone: member.memberPhone,
          title: 'GÓI TẬP ĐÃ HẾT HẠN HIỆU LỰC',
          detail: `Hợp đồng ${member.contractCode} đã hết hạn vào ngày ${formatDateVN(member.endDate)}.`,
          subDetail: 'Nhân viên lễ tân vui lòng hỗ trợ hội viên tư vấn gia hạn gói mới.',
        };
        setActiveResult(result);
        playSound('DENIED');
        triggerFlash('DENIED');
        onCheckinSuccess({
          id: Date.now(),
          name: member.memberName,
          type: 'HỘI VIÊN',
          status: 'DENIED',
          note: 'Từ chối: Gói tập đã quá hạn sử dụng',
          time: timeStr,
          contractCode: member.contractCode,
        });
      } else {
        // Hợp lệ ACTIVE
        const result = {
          status: 'SUCCESS' as CheckInStatus,
          name: member.memberName,
          phone: member.memberPhone,
          title: 'CHECK-IN THÀNH CÔNG (HỢP LỆ)',
          detail: `Gói tập: ${member.packageName} (Hiệu lực đến ${formatDateVN(member.endDate)}).`,
          subDetail: `Số buổi PT 1-1 còn lại: ${member.remainingSessions} buổi (HLV: ${member.assignedPtName || 'Chưa phân công'}).`,
        };
        setActiveResult(result);
        playSound('SUCCESS');
        triggerFlash('SUCCESS');
        onCheckinSuccess({
          id: Date.now(),
          name: member.memberName,
          type: 'HỘI VIÊN',
          status: 'SUCCESS',
          note: `${member.packageName} check-in hợp lệ`,
          time: timeStr,
          contractCode: parsedToken ? uniqueCheckKey : member.contractCode,
        });
      }
    } else {
      const result = {
        status: 'DENIED' as CheckInStatus,
        name: 'Mã không xác định',
        title: 'MÃ QR KHÔNG HỢP LỆ',
        detail: `Không tìm thấy thông tin hội viên cho mã "${parsedCode || val}".`,
      };
      setActiveResult(result);
      playSound('DENIED');
      triggerFlash('DENIED');
      onCheckinSuccess({
        id: Date.now(),
        name: 'Mã không xác định',
        type: 'VÃNG LAI',
        status: 'DENIED',
        note: `Mã không hợp lệ: ${parsedCode || val}`,
        time: timeStr,
      });
    }

    if (rawVal === undefined) setScanInput('');
  }, [scanInput, leads, memberships, checkinLogs, onCheckinSuccess, onUpdateLeadStatus, onSyncLead, onSyncMembership, playSound]);

  // Keep latest scan handler ref so camera RAF loop always sees fresh memberships & leads
  const handleScanRef = useRef(handleExecuteScan);
  useEffect(() => {
    handleScanRef.current = handleExecuteScan;
  }, [handleExecuteScan]);

  // Load jsQR script fallback dynamically for iOS Safari / Firefox
  const ensureJsQrLoaded = async (): Promise<boolean> => {
    if ((window as any).jsQR) return true;
    return new Promise((resolve) => {
      const existing = document.getElementById('citygym-jsqr-cdn');
      if (existing) {
        existing.addEventListener('load', () => resolve(Boolean((window as any).jsQR)));
        setTimeout(() => resolve(Boolean((window as any).jsQR)), 1500);
        return;
      }
      const script = document.createElement('script');
      script.id = 'citygym-jsqr-cdn';
      script.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js';
      script.async = true;
      script.onload = () => resolve(Boolean((window as any).jsQR));
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
  };

  const stopCamera = useCallback(() => {
    if (watchdogRef.current) {
      clearTimeout(watchdogRef.current);
      watchdogRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const acquireCameraStream = async (targetFacing: 'environment' | 'user', deviceId?: string): Promise<MediaStream> => {
    // 1. Nếu có deviceId cụ thể (từ danh sách camera trên máy), ưu tiên mở trực tiếp deviceId đó
    if (deviceId) {
      try {
        return await navigator.mediaDevices.getUserMedia({
          video: { deviceId: { exact: deviceId } },
          audio: false,
        });
      } catch (e) {}
    }

    // 2. Thử cấu hình chuẩn nhẹ nhàng tương thích mọi dòng iPhone / Android (không ép width/fps cứng)
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: { facingMode: targetFacing },
        audio: false,
      });
    } catch (e) {}

    // 3. Fallback cuối cùng: mở bất kỳ camera nào khả dụng trên thiết bị
    return await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: false,
    });
  };

  const startCamera = useCallback(async (targetFacing: 'environment' | 'user' = facingMode, specificDeviceId?: string) => {
    stopCamera();
    setCameraError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Trình duyệt không hỗ trợ truy cập Camera hoặc trang chưa chạy trên HTTPS.');
      return;
    }

    try {
      const stream = await acquireCameraStream(targetFacing, specificDeviceId);
      streamRef.current = stream;

      // Gắn trực tiếp stream vào thẻ <video> luôn tồn tại trong DOM (fix màn hình đen trên iOS Safari / Zalo WebView)
      const video = videoRef.current;
      if (video) {
        video.muted = true;
        video.playsInline = true;
        video.setAttribute('playsinline', 'true');
        video.setAttribute('webkit-playsinline', 'true');
        video.setAttribute('muted', 'true');
        video.srcObject = stream;
        try {
          await video.play();
        } catch (playErr) {
          // Thử phát lại sau khi metadata load xong
          video.onloadedmetadata = () => {
            video.play().catch(() => {});
          };
        }
      }

      setCameraActive(true);

      // Cập nhật danh sách toàn bộ camera vật lý trên điện thoại (sau khi đã được cấp quyền)
      try {
        const devices = await navigator.mediaDevices.enumerateDevices();
        const videoInputs = devices.filter((d) => d.kind === 'videoinput');
        if (videoInputs.length > 0) {
          setAvailableCameras(videoInputs);
          const currentTrack = stream.getVideoTracks()[0];
          const currentDeviceId = currentTrack?.getSettings?.()?.deviceId;
          if (currentDeviceId) {
            const idx = videoInputs.findIndex((d) => d.deviceId === currentDeviceId);
            if (idx >= 0) setActiveCameraIndex(idx);
          }
        }
      } catch (e) {}

      // Watchdog: nếu sau 1.5s video trên iOS vẫn chưa lên hình (videoWidth === 0), tự động kích hoạt lại
      watchdogRef.current = setTimeout(async () => {
        const v = videoRef.current;
        if (v && streamRef.current && (v.videoWidth === 0 || v.paused)) {
          try {
            await v.play();
          } catch (e) {}
          // Nếu vẫn đen hoàn toàn, thử fallback sang { video: true }
          if (v.videoWidth === 0 && specificDeviceId === undefined) {
            try {
              const fallbackStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
              if (streamRef.current) {
                streamRef.current.getTracks().forEach((t) => t.stop());
              }
              streamRef.current = fallbackStream;
              v.srcObject = fallbackStream;
              await v.play().catch(() => {});
            } catch (err) {}
          }
        }
      }, 1500);

      // Chọn Engine giải mã QR nhanh nhất
      let nativeDetector: any = null;
      if ('BarcodeDetector' in window) {
        try {
          const supported = await (window as any).BarcodeDetector.getSupportedFormats?.();
          if (!supported || supported.includes('qr_code')) {
            nativeDetector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });
            setScannerEngine('BarcodeDetector');
          }
        } catch (e) {
          nativeDetector = null;
        }
      }

      if (!nativeDetector) {
        await ensureJsQrLoaded();
        setScannerEngine('jsQR');
      }

      const scanFrame = async (now: number) => {
        const currentVideo = videoRef.current;
        if (!streamRef.current || !currentVideo) return;

        // Throttle ~80ms (12.5 checks/sec) cho tốc độ quét siêu nhạy
        if (
          now - lastCheckTimestampRef.current >= 80 &&
          currentVideo.readyState >= 2 &&
          currentVideo.videoWidth > 0
        ) {
          lastCheckTimestampRef.current = now;
          let decoded: string | null = null;

          if (nativeDetector) {
            try {
              const barcodes = await nativeDetector.detect(currentVideo);
              if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                decoded = barcodes[0].rawValue;
              }
            } catch (e) {}
          } else if ((window as any).jsQR && canvasRef.current) {
            const canvas = canvasRef.current;
            const scale = Math.min(1, 480 / currentVideo.videoWidth);
            const w = Math.floor(currentVideo.videoWidth * scale);
            const h = Math.floor(currentVideo.videoHeight * scale);
            if (canvas.width !== w || canvas.height !== h) {
              canvas.width = w;
              canvas.height = h;
            }
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx) {
              ctx.drawImage(currentVideo, 0, 0, w, h);
              const imgData = ctx.getImageData(0, 0, w, h);
              const code = (window as any).jsQR(imgData.data, w, h, {
                inversionAttempts: 'dontInvert',
              });
              if (code && code.data) {
                decoded = code.data;
              }
            }
          }

          if (decoded) {
            const currentNow = Date.now();
            const isSameRecent =
              lastScanMetaRef.current.code === decoded &&
              currentNow - lastScanMetaRef.current.time < 2500;

            if (!isSameRecent) {
              lastScanMetaRef.current = { code: decoded, time: currentNow };
              handleScanRef.current(decoded);
            }
          }
        }

        rafRef.current = requestAnimationFrame(scanFrame);
      };

      rafRef.current = requestAnimationFrame(scanFrame);
    } catch (err: any) {
      setCameraActive(false);
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setCameraError('Bạn chưa cấp quyền Camera. Vui lòng bấm "Cho phép" hoặc mở link bằng trình duyệt Safari / Chrome.');
      } else if (err?.name === 'NotFoundError') {
        setCameraError('Không tìm thấy thiết bị Camera trên máy này.');
      } else {
        setCameraError(`Không thể mở Camera (${err?.message || 'Lỗi thiết bị'}). Thử mở bằng Safari/Chrome!`);
      }
    }
  }, [facingMode, stopCamera]);

  const handleSwitchCamera = () => {
    if (availableCameras.length > 1) {
      const nextIdx = (activeCameraIndex + 1) % availableCameras.length;
      setActiveCameraIndex(nextIdx);
      const nextCam = availableCameras[nextIdx];
      const nextFacing = nextCam.label.toLowerCase().includes('front') || nextCam.label.toLowerCase().includes('trước')
        ? 'user'
        : 'environment';
      setFacingMode(nextFacing);
      if (cameraActive) {
        startCamera(nextFacing, nextCam.deviceId);
      }
    } else {
      const next = facingMode === 'environment' ? 'user' : 'environment';
      setFacingMode(next);
      if (cameraActive) {
        startCamera(next);
      }
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const filteredLogs = checkinLogs.filter((log) => {
    if (filterType === 'SUCCESS') return log.status === 'SUCCESS';
    if (filterType === 'DENIED') return log.status === 'DENIED';
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200">
        <div>
          <p className="text-xs font-semibold text-[#E11D48]">Vận hành cửa khẩu &amp; quét QR</p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#111827] mt-0.5">
            Kiểm soát Check-in ra vào
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Mở camera trực tiếp để quét mã QR thẻ hội viên hoặc vé tập thử E-Pass.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${
              soundEnabled
                ? 'bg-slate-50 text-[#111827] border-slate-200'
                : 'bg-slate-100 text-slate-400 border-slate-200'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-[#E11D48]" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>Âm thanh: {soundEnabled ? 'Bật' : 'Tắt'}</span>
          </button>
          
          <span className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Cổng kiểm soát: Sẵn sàng</span>
          </span>
        </div>
      </div>

      {/* Mobile Instant Result Banner (shows right at top on mobile screens when scanned!) */}
      {activeResult && (
        <div
          className={`lg:hidden p-5 rounded-3xl border-2 shadow-xl transition-all animate-in fade-in zoom-in-95 duration-150 ${
            activeResult.status === 'SUCCESS'
              ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
              : 'bg-red-50 border-red-500 text-red-950'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              {activeResult.status === 'SUCCESS' ? (
                <div className="w-11 h-11 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-lg">
                  <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
                </div>
              ) : (
                <div className="w-11 h-11 rounded-2xl bg-red-500 text-white flex items-center justify-center shrink-0 shadow-lg">
                  <XCircle className="w-6 h-6 stroke-[2.5]" />
                </div>
              )}
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/80">
                  {activeResult.title}
                </span>
                <h3 className="text-xl font-black mt-1">{activeResult.name}</h3>
                {activeResult.phone && <p className="text-xs font-semibold opacity-75">{activeResult.phone}</p>}
              </div>
            </div>
            <button
              onClick={() => setActiveResult(null)}
              className="text-xs font-bold px-2.5 py-1 rounded-lg bg-white/70 text-slate-700"
            >
              Đóng
            </button>
          </div>
          <p className="text-xs font-semibold mt-3 pt-2 border-t border-slate-300/40">{activeResult.detail}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        
        {/* Left Col: Real Camera Scanner & Manual/Demo Controls */}
        <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 space-y-4">
          
          {/* Camera Controls Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {!cameraActive ? (
                <button
                  onClick={() => startCamera(facingMode)}
                  className="px-4 py-2 rounded-xl font-semibold text-xs bg-[#E11D48] hover:bg-[#BE123C] text-white flex items-center gap-1.5 transition"
                >
                  <Camera className="w-4 h-4" />
                  <span>Bật camera quét QR</span>
                </button>
              ) : (
                <button
                  onClick={stopCamera}
                  className="px-4 py-2 rounded-xl font-semibold text-xs bg-[#111827] hover:bg-slate-800 text-white flex items-center gap-1.5 transition"
                >
                  <CameraOff className="w-4 h-4 text-rose-400" />
                  <span>Tắt camera</span>
                </button>
              )}

              <button
                onClick={handleSwitchCamera}
                title="Đổi camera trước / sau"
                className="px-3 py-2 rounded-xl font-semibold text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1.5 transition"
              >
                <SwitchCamera className="w-4 h-4 text-slate-600" />
                <span>
                  {availableCameras.length > 1
                    ? `Đổi cam (${activeCameraIndex + 1}/${availableCameras.length})`
                    : facingMode === 'environment'
                    ? 'Cam sau'
                    : 'Cam trước'}
                </span>
              </button>
            </div>

            {cameraActive && (
              <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                <Zap className="w-3 h-3 text-emerald-600 fill-current animate-pulse" />
                <span>Đang quét</span>
              </span>
            )}
          </div>

          {/* Camera Viewport - luôn giữ <video> mounted trong DOM để tương thích 100% iOS Safari / Zalo WebView */}
          <div className="aspect-[4/3] sm:aspect-video bg-slate-950 rounded-2xl relative overflow-hidden flex flex-col items-center justify-center text-white border-2 border-slate-800 shadow-inner">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
            />
            <canvas ref={canvasRef} className="hidden" />

            {cameraActive ? (
              <>
                {/* Viewfinder Overlay */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                  <div className="w-48 h-48 sm:w-52 sm:h-52 relative">
                    <div className="absolute top-0 left-0 w-7 h-7 border-t-4 border-l-4 border-[#DC2626] rounded-tl-lg" />
                    <div className="absolute top-0 right-0 w-7 h-7 border-t-4 border-r-4 border-[#DC2626] rounded-tr-lg" />
                    <div className="absolute bottom-0 left-0 w-7 h-7 border-b-4 border-l-4 border-[#DC2626] rounded-bl-lg" />
                    <div className="absolute bottom-0 right-0 w-7 h-7 border-b-4 border-r-4 border-[#DC2626] rounded-br-lg" />
                    {/* High-speed laser scan line */}
                    <div className="absolute inset-x-2 top-1/2 h-0.5 bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-[0_0_14px_#EF4444] animate-pulse" />
                  </div>
                </div>

                {/* Flash feedback on scan */}
                {scanFlash && (
                  <div
                    className={`absolute inset-0 pointer-events-none transition-opacity duration-300 ${
                      scanFlash === 'SUCCESS' ? 'bg-emerald-500/35' : 'bg-red-500/35'
                    }`}
                  />
                )}

                <div className="absolute bottom-2.5 inset-x-3 flex justify-between items-center text-[10px] bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-xl">
                  <span className="text-slate-200 font-semibold">
                    📷 Đưa mã QR từ Zalo hoặc Cổng Hội Viên vào khung
                  </span>
                  {lastScannedCode && (
                    <span className="font-mono text-emerald-400 font-bold truncate max-w-[110px]">
                      {lastScannedCode}
                    </span>
                  )}
                </div>
              </>
            ) : (
              <div className="p-5 text-center space-y-3">
                <div className="relative inline-block">
                  <QrCode className="w-14 h-14 text-city-red mx-auto animate-pulse" />
                </div>
                <div>
                  <p className="font-bold text-sm text-white">Camera Quét QR Đang Tắt</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Bấm <strong>"Bật Camera Quét QR"</strong> ở trên để quét trực tiếp trên điện thoại hoặc laptop.
                  </p>
                </div>
                {cameraError && (
                  <div className="p-2.5 rounded-xl bg-red-500/20 border border-red-500/40 text-red-200 text-[11px] flex items-center gap-2 text-left">
                    <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                    <span>{cameraError}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Manual Input Field */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-600">
              Hoặc nhập mã QR / Số điện thoại kiểm tra nhanh
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="VD: 0901234567, HD-2026-0001, TRIAL-..."
                value={scanInput}
                onChange={(e) => setScanInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleExecuteScan()}
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-[#111827] focus:outline-none focus:border-[#E11D48]"
              />
              <button
                onClick={() => handleExecuteScan()}
                className="px-4 py-2 bg-[#111827] hover:bg-[#E11D48] text-white font-semibold rounded-xl text-xs transition"
              >
                Kiểm tra
              </button>
            </div>
          </div>

          {/* Chế độ Demo / Test (mặc định thu gọn) */}
          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            <button
              type="button"
              onClick={() => setShowDemoMode((prev) => !prev)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-600 transition"
            >
              <span className="flex items-center gap-1.5">
                <FlaskConical className="w-3.5 h-3.5 text-slate-400" />
                <span>Chế độ Demo / Test</span>
              </span>
              {showDemoMode ? (
                <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>

            {showDemoMode && (
              <div className="grid grid-cols-2 gap-2 text-xs pt-0.5">
                <button
                  onClick={() => handleExecuteScan('0901234567')}
                  className="p-2.5 text-left rounded-xl bg-slate-50 hover:bg-slate-100 text-[#111827] border border-slate-200 transition"
                >
                  <p className="font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">Hợp lệ (Võ Duy Phúc)</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Gói VIP 12T • Mở cổng</p>
                </button>

                <button
                  onClick={() => handleExecuteScan('0912333444')}
                  className="p-2.5 text-left rounded-xl bg-slate-50 hover:bg-slate-100 text-[#111827] border border-slate-200 transition"
                >
                  <p className="font-semibold flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                    <span className="truncate">Đang bảo lưu</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Nguyễn Thị Bích • Khóa cổng</p>
                </button>

                <button
                  onClick={() => handleExecuteScan('0988777666')}
                  className="p-2.5 text-left rounded-xl bg-slate-50 hover:bg-slate-100 text-[#111827] border border-slate-200 transition"
                >
                  <p className="font-semibold flex items-center gap-1">
                    <XCircle className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
                    <span className="truncate">Hết hạn gói</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Lê Hoàng Nam • Từ chối</p>
                </button>

                <button
                  onClick={() => handleExecuteScan('TRIAL-882910')}
                  className="p-2.5 text-left rounded-xl bg-slate-50 hover:bg-slate-100 text-[#111827] border border-slate-200 transition"
                >
                  <p className="font-semibold flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
                    <span className="truncate">Vé tập thử E-Pass</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Khách đăng ký mới • Hợp lệ</p>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Instant Verification Card & Check-in Log Table */}
        <div className="lg:col-span-7 space-y-5">
          
          {/* Instant Verification Banner (Desktop) */}
          {activeResult ? (
            <div
              className={`hidden lg:block p-6 rounded-3xl border-2 shadow-xl transition-all animate-in fade-in zoom-in-95 duration-200 ${
                activeResult.status === 'SUCCESS'
                  ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                  : 'bg-red-50 border-red-500 text-red-950'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  {activeResult.status === 'SUCCESS' ? (
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30">
                      <CheckCircle2 className="w-7 h-7 stroke-[2.5]" />
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-2xl bg-red-500 text-white flex items-center justify-center shadow-lg shadow-red-500/30">
                      <XCircle className="w-7 h-7 stroke-[2.5]" />
                    </div>
                  )}
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/70">
                      {activeResult.title}
                    </span>
                    <h3 className="text-2xl font-black mt-1">{activeResult.name}</h3>
                    {activeResult.phone && (
                      <p className="text-xs font-semibold opacity-75">{activeResult.phone}</p>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => setActiveResult(null)}
                  className="text-xs font-bold px-3 py-1 rounded-lg bg-white/60 hover:bg-white text-slate-700 transition-colors"
                >
                  Đóng
                </button>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-300/40 text-xs space-y-1">
                <p className="font-semibold">{activeResult.detail}</p>
                {activeResult.subDetail && (
                  <p className="opacity-80 text-[11px]">{activeResult.subDetail}</p>
                )}
              </div>
            </div>
          ) : (
            <div className="hidden lg:block p-8 rounded-3xl border border-slate-200 bg-white text-center text-slate-400 space-y-2">
              <QrCode className="w-10 h-10 mx-auto text-slate-300 stroke-[1.5]" />
              <p className="font-bold text-sm text-slate-600">Đang chờ lượt quét tiếp theo...</p>
              <p className="text-xs text-slate-400">Kết quả xác thực hợp lệ hay từ chối sẽ hiển thị tức thì tại đây.</p>
            </div>
          )}

          {/* History Log Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap justify-between items-center gap-3">
              <div>
                <h3 className="font-black text-sm text-slate-900">Nhật Ký Quét Check-in Hôm Nay</h3>
                <p className="text-[11px] text-slate-400">Đồng bộ Realtime giữa các thiết bị & tab trình duyệt</p>
              </div>

              {/* Filter Tabs */}
              <div className="flex gap-1 text-xs">
                {(['ALL', 'SUCCESS', 'DENIED'] as const).map((ft) => (
                  <button
                    key={ft}
                    onClick={() => setFilterType(ft)}
                    className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-all ${
                      filterType === ft
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {ft === 'ALL' ? 'Tất cả' : ft === 'SUCCESS' ? '✓ Hợp lệ' : '✕ Từ chối'}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-slate-100 text-xs max-h-96 overflow-y-auto">
              {filteredLogs.map((log) => (
                <div key={log.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        log.status === 'SUCCESS' ? 'bg-emerald-500 ring-4 ring-emerald-100' : 'bg-red-500 ring-4 ring-red-100'
                      }`}
                    />
                    <div>
                      <p className="font-black text-slate-900 text-sm">{log.name}</p>
                      <p className="text-slate-500 text-[11px] mt-0.5">{log.note}</p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                        log.type === 'HỘI VIÊN'
                          ? 'bg-slate-100 text-slate-800'
                          : log.type === 'TẬP THỬ'
                          ? 'bg-purple-100 text-purple-700'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {log.type}
                    </span>
                    <p className="text-[10px] text-slate-400 mt-1 font-mono">{log.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
};
