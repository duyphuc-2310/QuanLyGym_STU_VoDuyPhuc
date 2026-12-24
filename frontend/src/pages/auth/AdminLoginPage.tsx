import React, { useState } from 'react';
import {
  Lock, User, ArrowRight, Home,
  AlertCircle, Eye, EyeOff, HelpCircle, X, Info, RefreshCw
} from 'lucide-react';
import { SystemAccount, User as UserType, UserRole } from '../../types';

interface AdminLoginPageProps {
  onLoginSuccess: (user: UserType) => void;
  onGoHome: () => void;
  accounts?: SystemAccount[];
  onForceSyncAccounts?: () => Promise<SystemAccount[]>;
}

const PRESET_ACCOUNTS: {
  id: number;
  role: UserRole;
  name: string;
  account: string;
  phone: string;
  aliases: string[];
  dept: string;
  desc: string;
}[] = [
  {
    id: 1,
    role: 'ADMIN',
    name: 'ThS. Bùi Nhật Bằng & Võ Duy Phúc',
    account: 'admin@citygym.vn',
    phone: '0900000001',
    aliases: ['admin', 'admin@citygym.vn', '0900000001'],
    dept: 'Ban Quản Trị Cấp Cao (Toàn Quyền)',
    desc: 'BI Analytics, Tài khoản RBAC, Nhân sự & Lương PT, Gói tập AI & Kho dữ liệu',
  },
  {
    id: 4,
    role: 'RECEPTION',
    name: 'Nguyễn Thị Thu (Lễ Tân)',
    account: 'letan@citygym.vn',
    phone: '0977889900',
    aliases: ['letan', 'letan@citygym.vn', 'staff', 'staff@citygym.vn', '0977889900', '0900000002'],
    dept: 'Quầy Tiếp Đón & Quản Lý Cửa Khẩu',
    desc: 'Quét QR Check-in cửa xoay, Hợp đồng & Bảo lưu, CRM Lead phễu',
  },
  {
    id: 2,
    role: 'TRAINER',
    name: 'Nguyễn Minh Tuấn (HLV PT)',
    account: 'pt.tuan@citygym.vn',
    phone: '0911223344',
    aliases: ['pt', 'pt.tuan', 'pt.tuan@citygym.vn', '0911223344', '0900000003'],
    dept: 'Bộ Phận Huấn Luyện Viên PT (NASM)',
    desc: 'TKB tuần, Ca làm & Nghỉ phép, Giáo án GitHub, Góp ý dinh dưỡng & Phiếu lương',
  },
  {
    id: 3,
    role: 'TRAINER',
    name: 'Trần Hoàng Yến (HLV PT)',
    account: 'pt.yen@citygym.vn',
    phone: '0933445566',
    aliases: ['pt.yen', 'pt.yen@citygym.vn', '0933445566'],
    dept: 'Bộ Phận Huấn Luyện Viên Yoga (ACE)',
    desc: 'Lịch dạy Yoga & PT 1-1, Thiết kế giáo án, Đánh giá sao & Phiếu lương',
  },
  {
    id: 301,
    role: 'TRAINER',
    name: 'Lê Văn Hùng (HLV PT)',
    account: 'pt.hung@citygym.vn',
    phone: '0944556677',
    aliases: ['pt.hung', 'pt.hung@citygym.vn', '0944556677'],
    dept: 'Bộ Phận Huấn Luyện Viên Functional & Phục hồi',
    desc: 'Lịch dạy PT 1-1, Thiết kế giáo án, InBody & Phiếu lương',
  },
  {
    id: 5,
    role: 'MEMBER',
    name: 'Võ Duy Phúc',
    account: 'phuc.vo@stu.edu.vn',
    phone: '0901234567',
    aliases: ['member', 'duyphuc', 'phuc.vo', 'phuc.vo@stu.edu.vn', 'phuc.voduy@stu.edu.vn', '0901234567'],
    dept: 'Hội Viên Gói CityVIP 12 Tháng (Có AI & PT)',
    desc: 'Thẻ QR động 60s, Đặt lịch PT & Chấm sao, Giáo án cá nhân, AI Food Scanner',
  },
  {
    id: 7,
    role: 'MEMBER',
    name: 'Đặng Quốc Bảo',
    account: 'basic@citygym.vn',
    phone: '0966555444',
    aliases: ['basic', 'basic@citygym.vn', '0966555444'],
    dept: 'Hội Viên Gói CityBasic 1 Tháng (Không AI)',
    desc: 'Thẻ QR động 60s, InBody cơ bản (Kiểm thử chặn 403 AI Food Scanner)',
  },
];

// Chuẩn hóa tài khoản nhập từ bàn phím điện thoại (bỏ dấu cách, @ đầu, +84 -> 0, chữ thường)
const normalizeAccountIdentifier = (raw: string): string => {
  const noSpaces = raw.replace(/\s+/g, '').replace(/^@+/, '').trim().toLowerCase();
  if (/^\+?84\d{8,10}$/.test(noSpaces)) {
    return '0' + noSpaces.replace(/^\+?84/, '');
  }
  return noSpaces;
};

const normalizePhoneDigits = (raw?: string): string => {
  if (!raw) return '';
  const digits = raw.replace(/[\s\-().]/g, '').trim();
  if (/^\+?84\d{8,10}$/.test(digits)) {
    return '0' + digits.replace(/^\+?84/, '');
  }
  return digits;
};

const findAccountMatch = (list: SystemAccount[], normalizedInput: string): SystemAccount | undefined => {
  return list.find((a) => {
    const emailNorm = (a.email || '').replace(/\s+/g, '').toLowerCase();
    const emailPrefix = emailNorm.includes('@') ? emailNorm.split('@')[0] : '';
    const phoneNorm = normalizePhoneDigits(a.phone);
    const userNorm = (a.username || '').replace(/\s+/g, '').replace(/^@+/, '').toLowerCase();

    return (
      (emailNorm && emailNorm === normalizedInput) ||
      (emailPrefix && emailPrefix === normalizedInput) ||
      (phoneNorm && phoneNorm === normalizedInput) ||
      (userNorm && userNorm === normalizedInput)
    );
  });
};

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  onLoginSuccess,
  onGoHome,
  accounts = [],
  onForceSyncAccounts,
}) => {
  const [accountInput, setAccountInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [showAccountHints, setShowAccountHints] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const attemptLoginWithList = (list: SystemAccount[], normalizedInput: string, cleanPass: string): 'SUCCESS' | 'LOCKED' | 'WRONG_PASS' | 'NOT_FOUND' => {
    const found = findAccountMatch(list, normalizedInput);
    if (!found) return 'NOT_FOUND';

    if (found.status === 'LOCKED') return 'LOCKED';

    if (found.password && found.password.trim() !== cleanPass) {
      return 'WRONG_PASS';
    }

    onLoginSuccess({
      id: found.id,
      name: found.name,
      email: found.email,
      phone: found.phone,
      role: found.role,
      department: found.department,
      age: found.age,
      username: found.username,
    });
    return 'SUCCESS';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const normalizedInput = normalizeAccountIdentifier(accountInput);
    const cleanPass = passwordInput.trim();

    if (!normalizedInput || !cleanPass) {
      setErrorMessage('Vui lòng nhập đầy đủ Tài khoản/Email/SĐT và Mật khẩu.');
      return;
    }

    // 1. Thử khớp ngay trong danh sách tài khoản hiện tại trên máy
    let result = attemptLoginWithList(accounts, normalizedInput, cleanPass);
    if (result === 'SUCCESS') return;

    // 2. Nếu chưa thấy hoặc đang bị LOCKED cục bộ -> tự động kéo đồng bộ mới nhất từ Cloud Sync (ntfy.sh) cho điện thoại!
    if ((result === 'NOT_FOUND' || result === 'LOCKED' || result === 'WRONG_PASS') && onForceSyncAccounts) {
      setIsSyncing(true);
      try {
        const latestAccounts = await onForceSyncAccounts();
        result = attemptLoginWithList(latestAccounts, normalizedInput, cleanPass);
        if (result === 'SUCCESS') {
          setIsSyncing(false);
          return;
        }
      } catch (err) {
        // Fallback below
      }
      setIsSyncing(false);
    }

    if (result === 'LOCKED') {
      setErrorMessage(
        'Tài khoản này đang ở trạng thái CHỜ KÍCH HOẠT hoặc ĐÃ KHÓA bởi Admin. Vui lòng liên hệ quản lý!'
      );
      return;
    }

    if (result === 'WRONG_PASS') {
      setErrorMessage('Mật khẩu không chính xác. Vui lòng kiểm tra lại (lưu ý tắt viết hoa tự động trên điện thoại)!');
      return;
    }

    // 3. Kiểm tra danh sách tài khoản mẫu chuẩn hệ thống (Admin, Lễ tân, 3 HLV PT, Hội viên)
    const matched = PRESET_ACCOUNTS.find(
      (a) =>
        a.account.toLowerCase() === normalizedInput ||
        normalizePhoneDigits(a.phone) === normalizedInput ||
        a.aliases.some((alias) => alias.toLowerCase() === normalizedInput)
    );

    if (matched) {
      onLoginSuccess({
        id: matched.id,
        name: matched.name,
        email: matched.account,
        phone: matched.phone,
        role: matched.role,
        department: matched.dept,
      });
      return;
    }

    // 4. Báo lỗi rõ ràng
    setErrorMessage(
      'Không tìm thấy tài khoản này trên thiết bị. Nếu Admin vừa cấp TK trên máy tính, hãy bấm "Đồng bộ TK" bên dưới rồi đăng nhập lại!'
    );
  };

  const handleManualSyncClick = async () => {
    if (!onForceSyncAccounts) return;
    setIsSyncing(true);
    setErrorMessage('');
    try {
      await onForceSyncAccounts();
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col justify-between font-sans selection:bg-[#DC2626] selection:text-white">
      {/* Top Header */}
      <header className="px-4 sm:px-6 py-4 border-b border-slate-800/80 flex items-center justify-between gap-2 bg-slate-900/60 backdrop-blur-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-[#DC2626] to-[#EF4444] flex items-center justify-center text-white shadow-lg shadow-[#DC2626]/30 shrink-0">
            <Lock className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-black text-sm sm:text-base uppercase tracking-wider text-white truncate">
              CITY<span className="text-[#DC2626]">GYM</span> <span className="text-slate-400 font-semibold text-[11px] ml-1 hidden sm:inline">INTERNAL PORTAL</span>
            </h1>
            <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold truncate">Cổng Đăng Nhập Bảo Mật 24/7</p>
          </div>
        </div>

        <button
          onClick={onGoHome}
          className="px-3 sm:px-4 py-2 rounded-xl border border-slate-700 hover:border-slate-500 text-slate-300 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all hover:bg-slate-800 shrink-0"
        >
          <Home className="w-4 h-4 text-slate-400" />
          <span className="hidden sm:inline">Về Trang Chủ Giới Thiệu</span>
          <span className="sm:hidden">Trang Chủ</span>
        </button>
      </header>

      {/* Main Login Form Area */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
          <div className="space-y-2 mb-6 text-center sm:text-left">
            <span className="inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-red-500/10 text-[#EF4444] border border-red-500/20">
              BẢO MẬT PHÂN QUYỀN RBAC NỘI BỘ
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              Đăng Nhập Hệ Thống
            </h2>
            <p className="text-xs text-slate-400">
              Nhập tài khoản, email hoặc SĐT do Admin cấp. Hệ thống tự động đồng bộ xuyên thiết bị và chuyển đúng cổng theo vai trò của bạn.
            </p>
          </div>

          {errorMessage && (
            <div className="p-3.5 mb-5 bg-red-500/10 border border-red-500/30 text-red-400 rounded-2xl text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Tài Khoản / Email / Số Điện Thoại:
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="username"
                  spellCheck={false}
                  placeholder="admin, letan, pt.tuan, SĐT..."
                  value={accountInput}
                  onChange={(e) => setAccountInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-[#DC2626] rounded-2xl pl-10 pr-4 py-3.5 text-sm sm:text-xs font-semibold text-white focus:outline-none transition-all shadow-inner"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-1.5">
                Mật Khẩu Bảo Mật:
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="current-password"
                  spellCheck={false}
                  placeholder="••••••••"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 focus:border-[#DC2626] rounded-2xl pl-10 pr-11 py-3.5 text-sm sm:text-xs font-semibold text-white focus:outline-none transition-all shadow-inner"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSyncing}
                className="w-full py-4 bg-gradient-to-r from-[#DC2626] to-[#EF4444] hover:from-red-700 hover:to-red-600 disabled:opacity-60 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-[#DC2626]/30 flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] transition-all"
              >
                {isSyncing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Đang Đồng Bộ &amp; Xác Thực...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>Xác Nhận Đăng Nhập &amp; Vào Phân Hệ</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Help & Manual Cloud Sync buttons */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setShowAccountHints(true)}
              className="text-slate-400 hover:text-white text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors underline decoration-slate-700 hover:decoration-slate-400 underline-offset-4"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Tra cứu tài khoản mẫu (1-chạm)</span>
            </button>

            {onForceSyncAccounts && (
              <button
                type="button"
                onClick={handleManualSyncClick}
                disabled={isSyncing}
                className="text-emerald-400 hover:text-emerald-300 text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>Đồng bộ TK từ máy chủ</span>
              </button>
            )}
          </div>

          <div className="mt-6 pt-5 border-t border-slate-800 text-[11px] text-slate-500 text-center">
            Hệ thống mã hóa chuẩn AES-256 • Phân quyền độc lập theo Luận văn STU
          </div>
        </div>
      </main>

      {/* Modal Tra Cứu Tài Khoản Mẫu (Hỗ trợ 1-chạm trên điện thoại) */}
      {showAccountHints && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl relative my-6">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <Info className="w-5 h-5 text-emerald-400" />
                <h4 className="font-black text-sm uppercase text-white">Danh Sách Tài Khoản Kiểm Thử</h4>
              </div>
              <button
                onClick={() => setShowAccountHints(false)}
                className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-400 my-3">
              Bấm nút <strong className="text-white">Vào Ngay</strong> hoặc gõ tên tài khoản (Mật khẩu: <code className="text-emerald-400 font-mono">123456</code>):
            </p>

            <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
              {PRESET_ACCOUNTS.map((acc) => (
                <div
                  key={`${acc.role}-${acc.account}`}
                  className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-black text-xs text-white">{acc.name}</span>
                      <span className="text-[9px] px-2 py-0.5 rounded-full font-bold bg-slate-800 text-slate-300">
                        {acc.role}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5 truncate">
                      <strong className="text-emerald-400">{acc.account}</strong> • {acc.phone}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{acc.desc}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAccountHints(false);
                      onLoginSuccess({
                        id: acc.id,
                        name: acc.name,
                        email: acc.account,
                        phone: acc.phone,
                        role: acc.role,
                        department: acc.dept,
                      });
                    }}
                    className="px-3 py-2 rounded-xl bg-[#DC2626] hover:bg-red-700 text-white text-[11px] font-bold shrink-0 transition-colors"
                  >
                    Vào Ngay
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-800 text-right">
              <button
                onClick={() => setShowAccountHints(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="px-6 py-3 border-t border-slate-800/80 text-center text-xs text-slate-500">
        CITYGYM STU • Luận Văn Tốt Nghiệp 2026 • Võ Duy Phúc | GVHD: ThS. Bùi Nhật Bằng
      </footer>
    </div>
  );
};
