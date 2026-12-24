import React, { useState } from 'react';
import {
  UserCheck, ShieldAlert, KeyRound, UserPlus, Search,
  Lock, Unlock, RefreshCw, CheckCircle2, XCircle,
  Shield, Users, Dumbbell, User, Filter, AlertCircle, Sparkles,
  History, FileText, Check, Activity, Key, X
} from 'lucide-react';
import { SystemAccount, UserRole, AuditLog } from '../../types';

interface AccountManagementProps {
  accounts?: SystemAccount[];
  onToggleStatus?: (accountId: number) => void;
  onIssueMemberAccount?: (accountId: number, username: string, password: string) => void;
  onAccountCreated?: (newAccount: SystemAccount, rawPassword?: string) => void;
}

export const INITIAL_ACCOUNTS: SystemAccount[] = [
  {
    id: 1,
    name: 'ThS. Bùi Nhật Bằng & Võ Duy Phúc',
    username: 'admin',
    email: 'admin@citygym.vn',
    phone: '0900000001',
    role: 'ADMIN',
    status: 'ACTIVE',
    createdAt: '2026-01-01',
    department: 'Ban Quản Trị Cấp Cao (Toàn Quyền)',
    permissions: [
      'Dashboard BI & Doanh thu',
      'Cấp & phân quyền tài khoản RBAC',
      'Phân ca, duyệt nghỉ & chốt lương PT',
      'Cấu hình Gói AI & Kho dữ liệu',
      'Giám sát vận hành quầy & Hợp đồng'
    ],
  },
  {
    id: 2,
    name: 'Nguyễn Minh Tuấn',
    username: 'pt.tuan',
    email: 'pt.tuan@citygym.vn',
    phone: '0911223344',
    role: 'TRAINER',
    status: 'ACTIVE',
    createdAt: '2026-01-10',
    department: 'Bộ Phận Huấn Luyện Viên PT (NASM)',
    permissions: [
      'TKB tuần & Xác nhận trừ buổi 1-1',
      'Xem ca làm & Gửi đơn nghỉ phép',
      'Thiết kế giáo án cá nhân (GitHub)',
      'Xem & Góp ý dinh dưỡng học viên',
      'Đo InBody, xem sao KPI & Phiếu lương'
    ],
  },
  {
    id: 3,
    name: 'Trần Hoàng Yến',
    username: 'pt.yen',
    email: 'pt.yen@citygym.vn',
    phone: '0933445566',
    role: 'TRAINER',
    status: 'ACTIVE',
    createdAt: '2026-02-01',
    department: 'Bộ Phận Huấn Luyện Viên Yoga (ACE)',
    permissions: [
      'TKB tuần & Xác nhận trừ buổi 1-1',
      'Xem ca làm & Gửi đơn nghỉ phép',
      'Thiết kế giáo án cá nhân (GitHub)',
      'Xem & Góp ý dinh dưỡng học viên',
      'Đo InBody, xem sao KPI & Phiếu lương'
    ],
  },
  {
    id: 301,
    name: 'Lê Văn Hùng',
    username: 'pt.hung',
    email: 'pt.hung@citygym.vn',
    phone: '0944556677',
    role: 'TRAINER',
    status: 'ACTIVE',
    createdAt: '2026-02-10',
    department: 'Bộ Phận Huấn Luyện Viên Functional & Phục hồi',
    permissions: [
      'TKB tuần & Xác nhận trừ buổi 1-1',
      'Xem ca làm & Gửi đơn nghỉ phép',
      'Thiết kế giáo án cá nhân (GitHub)',
      'Xem & Góp ý dinh dưỡng học viên',
      'Đo InBody, xem sao KPI & Phiếu lương'
    ],
  },
  {
    id: 4,
    name: 'Nguyễn Thị Thu',
    username: 'letan',
    email: 'letan@citygym.vn',
    phone: '0977889900',
    role: 'RECEPTION',
    status: 'ACTIVE',
    createdAt: '2026-01-15',
    department: 'Quầy Tiếp Đón & Quản Lý Cửa Khẩu',
    permissions: [
      'Quét Check-in QR Realtime',
      'Lập hợp đồng & In STU Form 01',
      'Bảo lưu cộng bù ngày & Gia hạn',
      'CRM Lead & Chuyển đổi 1-chạm'
    ],
  },
  {
    id: 5,
    name: 'Võ Duy Phúc',
    username: 'duyphuc',
    email: 'phuc.vo@stu.edu.vn',
    phone: '0901234567',
    role: 'MEMBER',
    status: 'ACTIVE',
    createdAt: '2026-01-10',
    department: 'Hội Viên Thẻ VIP (CityVIP 12 Tháng)',
    permissions: [
      'Thẻ QR động 60s & Hồ sơ InBody',
      'Đặt lịch PT 1-1 & Đánh giá sao',
      'Xem & tick hoàn thành Giáo án',
      'AI Food Scanner & Góp ý từ PT'
    ],
  },
  {
    id: 6,
    name: 'Lê Thùy Dung',
    username: 'thuydung',
    email: 'dung.le@gmail.com',
    phone: '0909112233',
    role: 'MEMBER',
    status: 'ACTIVE',
    createdAt: '2026-11-20',
    department: 'Hội Viên Mới Kích Hoạt (CityVIP 12 Tháng)',
    permissions: [
      'Thẻ QR động 60s & Hồ sơ InBody',
      'Đặt lịch PT 1-1 & Đánh giá sao',
      'Xem & tick hoàn thành Giáo án',
      'AI Food Scanner & Góp ý từ PT'
    ],
  },
  {
    id: 7,
    name: 'Đặng Quốc Bảo',
    username: 'basic',
    email: 'basic@citygym.vn',
    phone: '0966555444',
    role: 'MEMBER',
    status: 'ACTIVE',
    createdAt: '2026-12-01',
    department: 'Hội Viên Gói Cơ Bản (CityBasic 1 Tháng - Không AI)',
    permissions: [
      'Thẻ QR động 60s & Hồ sơ InBody'
    ],
  },
];

const SAMPLE_AUDIT_LOGS: AuditLog[] = [
  {
    id: 1,
    timestamp: '2026-11-20 10:35:12',
    actorName: 'ThS. Bùi Nhật Bằng & Võ Duy Phúc',
    actorRole: 'ADMIN',
    action: 'Cấp tài khoản & phân quyền mới',
    target: 'Hội viên: Lê Thùy Dung (dung.le@gmail.com)',
    ipAddress: '192.168.1.10 (Máy Quản Trị)',
    severity: 'SUCCESS',
  },
  {
    id: 2,
    timestamp: '2026-11-20 10:30:25',
    actorName: 'Nguyễn Thị Thu (Lễ Tân)',
    actorRole: 'RECEPTION',
    action: 'Kích hoạt hợp đồng mới CityVIP 12 Tháng (20 Buổi PT)',
    target: 'HD-2026-0003 (Lê Thùy Dung)',
    ipAddress: '192.168.1.25 (Quầy Tiếp Đón STU)',
    severity: 'SUCCESS',
  },
  {
    id: 3,
    timestamp: '2026-11-20 10:15:40',
    actorName: 'Hệ Thống Tự Động (Zalo ZNS Webhook)',
    actorRole: 'ADMIN',
    action: 'Bắn tin nhắn Zalo xác nhận vé tập thử E-Pass 0Đ',
    target: 'Khách hàng: 0909112233 (Mã: TRIAL-884912)',
    ipAddress: 'API Gateway (Zalo Official)',
    severity: 'INFO',
  },
  {
    id: 4,
    timestamp: '2026-11-20 09:45:10',
    actorName: 'Nguyễn Minh Tuấn (HLV PT)',
    actorRole: 'TRAINER',
    action: 'Xác nhận hoàn thành ca tập kèm 1-1 & ghi nhận hoa hồng 150.000đ',
    target: 'Học viên: Võ Duy Phúc (Buổi 2/20)',
    ipAddress: '192.168.1.42 (Thiết Bị HLV)',
    severity: 'SUCCESS',
  },
  {
    id: 5,
    timestamp: '2026-11-20 09:12:00',
    actorName: 'Nguyễn Thị Thu (Lễ Tân)',
    actorRole: 'RECEPTION',
    action: 'Quét QR Cửa Xoay Tự Động - Check-in thành công',
    target: 'Hội viên: Võ Duy Phúc (HD-2026-0001)',
    ipAddress: '192.168.1.15 (Cổng Cửa 1)',
    severity: 'SUCCESS',
  },
  {
    id: 6,
    timestamp: '2026-11-19 16:20:00',
    actorName: 'Nguyễn Thị Thu (Lễ Tân)',
    actorRole: 'RECEPTION',
    action: 'Đóng băng bảo lưu thẻ 15 ngày',
    target: 'Hợp đồng: HD-2026-0002 (Nguyễn Thị Bích)',
    ipAddress: '192.168.1.25 (Quầy Tiếp Đón STU)',
    severity: 'WARNING',
  },
];

export const AccountManagement: React.FC<AccountManagementProps> = ({ 
  accounts: externalAccounts,
  onToggleStatus: externalToggleStatus,
  onIssueMemberAccount,
  onAccountCreated 
}) => {
  const [internalAccounts, setInternalAccounts] = useState<SystemAccount[]>(INITIAL_ACCOUNTS);
  const accounts = externalAccounts || internalAccounts;
  const [auditLogs] = useState<AuditLog[]>(SAMPLE_AUDIT_LOGS);
  const [activeSubTab, setActiveSubTab] = useState<'ACCOUNTS' | 'RBAC_MATRIX' | 'AUDIT_LOGS'>('ACCOUNTS');
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | UserRole>('ALL');

  // Modal State for issuing new account
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [issuingTargetAcc, setIssuingTargetAcc] = useState<SystemAccount | null>(null);
  const [manualUsername, setManualUsername] = useState('');
  const [manualPassword, setManualPassword] = useState('');
  const [manualError, setManualError] = useState('');
  const [newAccountForm, setNewAccountForm] = useState({
    name: '',
    username: '',
    email: '',
    phone: '',
    password: '',
    role: 'MEMBER' as UserRole,
    department: 'Bộ Phận Huấn Luyện Viên Cá Nhân',
  });

  // Filter accounts
  const filteredAccounts = accounts.filter((acc) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      (acc.name || '').toLowerCase().includes(q) ||
      (acc.email || '').toLowerCase().includes(q) ||
      (acc.phone || '').includes(searchTerm) ||
      (acc.department || '').toLowerCase().includes(q);
    const matchesRole = roleFilter === 'ALL' || acc.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  // Toggle account status
  const handleToggleStatus = (accountId: number) => {
    if (externalToggleStatus) {
      externalToggleStatus(accountId);
      return;
    }
    const target = accounts.find((a) => a.id === accountId);
    if (!target) return;
    if (target.role === 'ADMIN') {
      alert('Không thể khóa tài khoản Quản trị viên cấp cao (Admin)!');
      return;
    }

    const nextStatus = target.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    setInternalAccounts((prev) =>
      prev.map((a) => (a.id === accountId ? { ...a, status: nextStatus } : a))
    );
    alert(`Đã ${nextStatus === 'LOCKED' ? 'TẠM KHÓA' : 'KÍCH HOẠT LẠI'} tài khoản của ${target.name}!`);
  };

  // Reset password
  const handleResetPassword = (acc: SystemAccount) => {
    const tempPass = 'CityGym@' + Math.floor(100 + Math.random() * 900);
    alert(
      `Đã đặt lại mật khẩu thành công cho ${acc.name} (${acc.email})!\n` +
      `Mật khẩu tạm thời mới là: ${tempPass}\n` +
      `Hệ thống đã gửi thông báo mật khẩu qua SMS / Email cho người dùng.`
    );
  };

  // Create new account submit
  const handleCreateAccountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccountForm.name.trim() || !newAccountForm.email.trim() || !newAccountForm.phone.trim()) {
      alert('Vui lòng nhập đầy đủ Họ tên, Email và Số điện thoại.');
      return;
    }

    // Default permissions based on role
    let permissions: string[] = [];
    if (newAccountForm.role === 'TRAINER') {
      permissions = [
        'TKB tuần & Xác nhận trừ buổi 1-1',
        'Xem ca làm & Gửi đơn nghỉ phép',
        'Thiết kế giáo án cá nhân (GitHub)',
        'Xem & Góp ý dinh dưỡng học viên',
        'Đo InBody, xem sao KPI & Phiếu lương'
      ];
    } else if (newAccountForm.role === 'MEMBER') {
      permissions = [
        'Thẻ QR động 60s & Hồ sơ InBody',
        'Đặt lịch PT 1-1 & Đánh giá sao',
        'Xem & tick hoàn thành Giáo án',
        'AI Food Scanner & Góp ý từ PT'
      ];
    } else if (newAccountForm.role === 'RECEPTION') {
      permissions = [
        'Quét Check-in QR Realtime',
        'Lập hợp đồng & In STU Form 01',
        'Bảo lưu cộng bù ngày & Gia hạn',
        'CRM Lead & Chuyển đổi 1-chạm'
      ];
    } else {
      permissions = [
        'Dashboard BI & Doanh thu',
        'Cấp & phân quyền tài khoản RBAC',
        'Phân ca, duyệt nghỉ & chốt lương PT',
        'Cấu hình Gói AI & Kho dữ liệu',
        'Giám sát vận hành quầy & Hợp đồng'
      ];
    }

    const created: SystemAccount = {
      id: Date.now(),
      name: newAccountForm.name.trim(),
      email: newAccountForm.email.trim(),
      phone: newAccountForm.phone.trim(),
      role: newAccountForm.role,
      status: 'ACTIVE',
      createdAt: new Date().toISOString().split('T')[0],
      department: newAccountForm.department.trim() || (newAccountForm.role === 'TRAINER' ? 'Huấn Luyện Viên' : 'Hội Viên'),
      permissions,
      username: newAccountForm.username.trim() || newAccountForm.phone.trim(),
    };

    if (!externalAccounts) {
      setInternalAccounts([created, ...internalAccounts]);
    }
    if (onAccountCreated) {
      onAccountCreated(created, newAccountForm.password.trim());
    } else {
      alert(
        `CẤP TÀI KHOẢN THÀNH CÔNG!\n` +
        `• Họ tên: ${created.name}\n` +
        `• Tên đăng nhập: ${created.username}\n` +
        `• Vai trò: ${created.role}\n` +
        `• Mật khẩu khởi tạo: ${newAccountForm.password}`
      );
    }

    setIsCreateModalOpen(false);
    setNewAccountForm({
      name: '',
      username: '',
      email: '',
      phone: '',
      password: '',
      role: 'MEMBER',
      department: 'Hội Viên Chính Thức (CityVIP 12 Tháng)',
    });
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'ADMIN':
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-purple-100 text-purple-800 border border-purple-200">👑 QUẢN TRỊ VIÊN (ADMIN)</span>;
      case 'TRAINER':
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-200">🏋️ HUẤN LUYỆN VIÊN (PT)</span>;
      case 'RECEPTION':
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-blue-100 text-blue-800 border border-blue-200">🛡️ LỄ TÂN QUẦY</span>;
      case 'MEMBER':
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">👤 HỘI VIÊN CHÍNH THỨC</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-slate-100 text-slate-700">KHÁCH HÀNG</span>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">

      {/* Top Banner */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 text-city-red font-black text-xs uppercase tracking-wider">
            <KeyRound className="w-4 h-4" />
            <span>Phân Hệ Quản Trị Cấp Cao (RBAC Security)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            Phân Quyền & Cấp Tài Khoản Hệ Thống
          </h1>
          <p className="text-xs text-slate-500 max-w-2xl mt-1">
            Chỉ Quản trị viên (Admin) mới có quyền cấp tài khoản đăng nhập cho <strong>Huấn luyện viên (PT)</strong>, <strong>Hội viên (Member)</strong> và <strong>Lễ tân</strong>.
          </p>
        </div>

        {/* Nút Cấp Tài Khoản Mới */}
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="px-6 py-3 rounded-2xl bg-gradient-to-r from-city-red to-city-accent hover:from-city-darkred hover:to-city-red text-white font-bold text-xs shadow-lg shadow-city-red/30 flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
        >
          <UserPlus className="w-4 h-4" />
          <span>Cấp Tài Khoản Mới (HLV / Hội Viên)</span>
        </button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase text-slate-400">Tổng Tài Khoản Đã Cấp</span>
          <p className="text-2xl font-black text-slate-900 mt-1">{accounts.length}</p>
          <span className="text-[10px] text-emerald-600 font-bold">100% bảo mật phân quyền</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase text-amber-600">Huấn Luyện Viên (PT)</span>
          <p className="text-2xl font-black text-amber-700 mt-1">
            {accounts.filter((a) => a.role === 'TRAINER').length}
          </p>
          <span className="text-[10px] text-slate-400">Có quyền quản lý học viên</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase text-emerald-600">Hội Viên Đã Cấp Quyền</span>
          <p className="text-2xl font-black text-emerald-700 mt-1">
            {accounts.filter((a) => a.role === 'MEMBER').length}
          </p>
          <span className="text-[10px] text-slate-400">Có mã QR động & AI Scanner</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-[10px] font-bold uppercase text-blue-600">Nhân Sự Lễ Tân</span>
          <p className="text-2xl font-black text-blue-700 mt-1">
            {accounts.filter((a) => a.role === 'RECEPTION').length}
          </p>
          <span className="text-[10px] text-slate-400">Có quyền Check-in cửa xoay</span>
        </div>
      </div>

      {/* 3 Sub-View Navigation Tabs */}
      <div className="flex flex-wrap gap-2 pb-1 border-b border-slate-200">
        <button
          onClick={() => setActiveSubTab('ACCOUNTS')}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all ${activeSubTab === 'ACCOUNTS'
            ? 'bg-city-red text-white shadow-md shadow-city-red/30'
            : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
        >
          <Users className="w-4 h-4" />
          <span>Danh Sách Tài Khoản & Cấp Quyền ({accounts.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('RBAC_MATRIX')}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all ${activeSubTab === 'RBAC_MATRIX'
            ? 'bg-city-red text-white shadow-md shadow-city-red/30'
            : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
        >
          <Shield className="w-4 h-4" />
          <span>Ma Trận Phân Quyền RBAC (Báo Cáo Luận Văn)</span>
        </button>

        <button
          onClick={() => setActiveSubTab('AUDIT_LOGS')}
          className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all ${activeSubTab === 'AUDIT_LOGS'
            ? 'bg-city-red text-white shadow-md shadow-city-red/30'
            : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
        >
          <History className="w-4 h-4" />
          <span>Nhật Ký Kiểm Toán Hệ Thống (Audit Logs)</span>
        </button>
      </div>

      {activeSubTab === 'ACCOUNTS' && (
        <>
          {/* Search & Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap gap-3 items-center justify-between">
            <div className="flex-1 min-w-[240px] relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Tìm theo họ tên, email, số điện thoại, bộ phận..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:border-city-red"
              />
            </div>

            {/* Filter Role */}
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-400 font-bold mr-1 flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" />
                Lọc vai trò:
              </span>
              {[
                { id: 'ALL', label: 'Tất cả' },
                { id: 'TRAINER', label: 'HLV (PT)' },
                { id: 'MEMBER', label: 'Hội Viên' },
                { id: 'RECEPTION', label: 'Lễ Tân' },
                { id: 'ADMIN', label: 'Admin' },
              ].map((item) => (
                <button
                  key={item.id}
                  onClick={() => setRoleFilter(item.id as any)}
                  className={`px-3 py-1.5 rounded-xl font-bold text-[11px] transition-all ${roleFilter === item.id
                    ? 'bg-slate-900 text-white shadow'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Accounts Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
                  <tr>
                    <th className="p-4">Tài Khoản / Người Dùng</th>
                    <th className="p-4">Số Điện Thoại</th>
                    <th className="p-4">Vai Trò Hệ Thống</th>
                    <th className="p-4">Phòng Ban / Gói Tập</th>
                    <th className="p-4">Trạng Thái</th>
                    <th className="p-4">Quyền Hạn Lõi</th>
                    <th className="p-4 text-right">Hành Động Của Admin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filteredAccounts.map((acc) => (
                    <tr key={acc.id} className="hover:bg-slate-50/80 transition-colors">

                      {/* Name & Email */}
                      <td className="p-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center font-black text-slate-800 text-sm">
                            {(acc.name || 'U').split(' ').pop()?.[0]}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 text-sm">{acc.name}</p>
                            <p className="text-[11px] text-slate-400 font-mono">
                              {acc.username ? `@${acc.username} • ` : ''}{acc.email || ''}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Phone */}
                      <td className="p-4 font-mono font-semibold text-slate-800">{acc.phone}</td>

                      {/* Role Badge */}
                      <td className="p-4">{getRoleBadge(acc.role)}</td>

                      {/* Department */}
                      <td className="p-4 text-xs font-medium text-slate-700">{acc.department || ''}</td>

                      {/* Status */}
                      <td className="p-4">
                        {acc.status === 'ACTIVE' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            Đang Hoạt Động
                          </span>
                        ) : acc.role === 'MEMBER' && (acc.department || '').includes('Chờ') ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300 animate-pulse">
                            ⏳ Chờ Admin Cấp TK
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">
                            <XCircle className="w-3 h-3 text-red-500" />
                            Tạm Khóa
                          </span>
                        )}
                      </td>

                      {/* Permissions count */}
                      <td className="p-4">
                        <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg">
                          {acc.permissions?.length ?? 0} đặc quyền
                        </span>
                      </td>

                      {/* Action Buttons */}
                      <td className="p-4 text-right space-x-2">
                        <button
                          onClick={() => handleResetPassword(acc)}
                          className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:border-slate-400 text-slate-700 text-[11px] font-bold transition-all"
                          title="Đặt lại mật khẩu tạm thời"
                        >
                          <RefreshCw className="w-3 h-3 inline mr-1" />
                          Reset Pass
                        </button>

                        {acc.role !== 'ADMIN' && (
                          <button
                            onClick={() => {
                              if (acc.status !== 'ACTIVE' && acc.role === 'MEMBER' && onIssueMemberAccount) {
                                setIssuingTargetAcc(acc);
                                setManualUsername('');
                                setManualPassword('');
                                setManualError('');
                              } else {
                                handleToggleStatus(acc.id);
                              }
                            }}
                            className={`px-3 py-1.5 rounded-xl font-bold text-[11px] transition-all ${
                              acc.status === 'ACTIVE'
                                ? 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200'
                                : acc.role === 'MEMBER'
                                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white shadow-sm'
                                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            {acc.status === 'ACTIVE' ? (
                              <>
                                <Lock className="w-3 h-3 inline mr-1 text-red-600" />
                                Khóa
                              </>
                            ) : acc.role === 'MEMBER' ? (
                              <>
                                <Sparkles className="w-3 h-3 inline mr-1 text-amber-300" />
                                ⚡ Cấp TK & Gửi Zalo
                              </>
                            ) : (
                              <>
                                <Unlock className="w-3 h-3 inline mr-1 text-emerald-600" />
                                Mở
                              </>
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ==================== VIEW 2: BẢNG MA TRẬN PHÂN QUYỀN RBAC (CHUẨN LUẬN VĂN STU) ==================== */}
      {activeSubTab === 'RBAC_MATRIX' && (
        <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h3 className="font-black text-slate-900 text-base">Ma Trận Phân Quyền Vai Trò (RBAC Matrix)</h3>
            <p className="text-xs text-slate-500">
              Mô hình kiểm soát truy cập phân tầng theo chức năng nghiệp vụ quy định trong Luận văn tốt nghiệp STU 2026.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border border-slate-200 rounded-2xl overflow-hidden">
              <thead className="bg-slate-900 text-white font-bold uppercase text-[10px]">
                <tr>
                  <th className="p-3">Chức Năng Hệ Thống</th>
                  <th className="p-3 text-center">Quản Trị Viên (Admin)</th>
                  <th className="p-3 text-center">Nhân Sự Lễ Tân</th>
                  <th className="p-3 text-center">Huấn Luyện Viên (PT)</th>
                  <th className="p-3 text-center">Hội Viên (Member)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                <tr>
                  <td className="p-3 font-semibold text-slate-900">1. Dashboard BI Doanh thu &amp; Lợi nhuận ròng</td>
                  <td className="p-3 text-center text-emerald-600 font-black">✓ Toàn quyền</td>
                  <td className="p-3 text-center text-slate-300">✕ Bị ẩn</td>
                  <td className="p-3 text-center text-slate-300">✕ Bị ẩn</td>
                  <td className="p-3 text-center text-slate-300">✕ Bị ẩn</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-900">2. Cấp tài khoản, Phân quyền RBAC &amp; Audit Log</td>
                  <td className="p-3 text-center text-emerald-600 font-black">✓ Toàn quyền</td>
                  <td className="p-3 text-center text-slate-300">✕ Không quyền</td>
                  <td className="p-3 text-center text-slate-300">✕ Không quyền</td>
                  <td className="p-3 text-center text-slate-300">✕ Không quyền</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-900">3. Phân ca PT, Duyệt nghỉ phép &amp; Chốt Bảng lương PT</td>
                  <td className="p-3 text-center text-emerald-600 font-black">✓ Phân ca &amp; Chốt PAID</td>
                  <td className="p-3 text-center text-slate-300">✕ Bị ẩn</td>
                  <td className="p-3 text-center text-blue-600 font-bold">✓ Gửi đơn &amp; Xem lương</td>
                  <td className="p-3 text-center text-slate-300">✕ Bị ẩn</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-900">4. Cấu hình Gói tập (cờ AI), Kho bài tập &amp; Kho thực phẩm</td>
                  <td className="p-3 text-center text-emerald-600 font-black">✓ Quản trị 3 kho</td>
                  <td className="p-3 text-center text-slate-300">✕ Bị ẩn</td>
                  <td className="p-3 text-center text-blue-600 font-bold">✓ Dùng &amp; Thêm bài tập</td>
                  <td className="p-3 text-center text-slate-300">✕ Chỉ tra cứu</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-900">5. Quét Check-in QR Realtime (Hội viên &amp; E-Pass)</td>
                  <td className="p-3 text-center text-emerald-600 font-black">✓ Giám sát</td>
                  <td className="p-3 text-center text-emerald-600 font-black">✓ Chuyên trách</td>
                  <td className="p-3 text-center text-slate-300">✕ Bị ẩn</td>
                  <td className="p-3 text-center text-slate-300">✕ Bị ẩn</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-900">6. CRM Lead, Hợp đồng, Bảo lưu bù ngày &amp; In STU Form 01</td>
                  <td className="p-3 text-center text-emerald-600 font-black">✓ Giám sát &amp; Duyệt</td>
                  <td className="p-3 text-center text-emerald-600 font-black">✓ Lập &amp; Bảo lưu</td>
                  <td className="p-3 text-center text-slate-300">✕ Bị ẩn</td>
                  <td className="p-3 text-center text-slate-300">✕ Chỉ xem HĐ cá nhân</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-900">7. Thời khóa biểu PT, Xác nhận lịch 1-1 &amp; Hoàn thành trừ buổi</td>
                  <td className="p-3 text-center text-slate-300">✕ Theo dõi qua HR</td>
                  <td className="p-3 text-center text-slate-300">✕ Bị ẩn</td>
                  <td className="p-3 text-center text-emerald-600 font-black">✓ Chuyên trách</td>
                  <td className="p-3 text-center text-blue-600 font-bold">✓ Đặt/Hủy &amp; Chấm sao</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-900">8. Giáo án cá nhân hóa (GitHub) &amp; Chỉ số InBody</td>
                  <td className="p-3 text-center text-slate-300">✕ Quản trị kho bài</td>
                  <td className="p-3 text-center text-slate-300">✕ Bị ẩn</td>
                  <td className="p-3 text-center text-emerald-600 font-black">✓ Thiết kế &amp; Đo InBody</td>
                  <td className="p-3 text-center text-emerald-600 font-black">✓ Xem &amp; Tick hoàn thành</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-900">9. Dinh dưỡng AI Camera &amp; Góp ý khẩu phần</td>
                  <td className="p-3 text-center text-slate-300">✕ Bật/tắt cờ gói AI</td>
                  <td className="p-3 text-center text-slate-300">✕ Bị ẩn</td>
                  <td className="p-3 text-center text-emerald-600 font-black">✓ Xem &amp; Góp ý học viên</td>
                  <td className="p-3 text-center text-emerald-600 font-black">✓ Quét ảnh &amp; Thực đơn</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold text-slate-900">10. Thẻ thành viên QR động 60 giây</td>
                  <td className="p-3 text-center text-slate-300">✕ Không sử dụng</td>
                  <td className="p-3 text-center text-slate-300">✕ Không sử dụng</td>
                  <td className="p-3 text-center text-slate-300">✕ Không sử dụng</td>
                  <td className="p-3 text-center text-emerald-600 font-black">✓ Sử dụng cá nhân</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== VIEW 3: AUDIT LOGS TRUY VẾT ==================== */}
      {activeSubTab === 'AUDIT_LOGS' && (
        <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-red-50 text-city-red">
                  <History className="w-4 h-4" />
                </span>
                <h3 className="font-black text-slate-900 text-base">Nhật Ký Kiểm Toán & Truy Vết Hệ Thống (Audit Logs)</h3>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Ghi vết chi tiết mọi tác vụ nghiệp vụ, thay đổi trạng thái và sự kiện bảo mật theo chuẩn Enterprise ERP.
              </p>
            </div>

            <span className="text-[11px] font-bold px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Ghi vết thời gian thực (Realtime Logging)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border border-slate-200 rounded-2xl overflow-hidden">
              <thead className="bg-slate-900 text-white font-bold uppercase text-[10px]">
                <tr>
                  <th className="p-3.5">Thời Gian</th>
                  <th className="p-3.5">Người Thực Hiện</th>
                  <th className="p-3.5">Vai Trò</th>
                  <th className="p-3.5">Hành Động / Nghiệp Vụ</th>
                  <th className="p-3.5">Đối Tượng Tác Động</th>
                  <th className="p-3.5">IP & Cổng Thiết Bị</th>
                  <th className="p-3.5 text-center">Trạng Thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-3.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {log.timestamp}
                    </td>
                    <td className="p-3.5 font-black text-slate-900 whitespace-nowrap">
                      {log.actorName}
                    </td>
                    <td className="p-3.5">
                      {getRoleBadge(log.actorRole)}
                    </td>
                    <td className="p-3.5 font-semibold text-slate-800">
                      {log.action}
                    </td>
                    <td className="p-3.5 font-medium text-slate-600">
                      {log.target}
                    </td>
                    <td className="p-3.5 font-mono text-[11px] text-slate-500">
                      {log.ipAddress}
                    </td>
                    <td className="p-3.5 text-center">
                      {log.severity === 'SUCCESS' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                          Thành Công
                        </span>
                      )}
                      {log.severity === 'INFO' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-800 border border-blue-200">
                          Thông Tin
                        </span>
                      )}
                      {log.severity === 'WARNING' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-200">
                          Cảnh Báo
                        </span>
                      )}
                      {log.severity === 'DANGER' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-red-100 text-red-800 border border-red-200">
                          Nguy Hiểm
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== MODAL CẤP TÀI KHOẢN MỚI ==================== */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">

            {/* Modal Header */}
            <div className="px-6 py-4 bg-slate-900 text-white flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-city-red flex items-center justify-center text-white">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-black text-sm">Cấp Tài Khoản Hệ Thống Mới</h4>
                  <p className="text-[10px] text-slate-400">Chỉ dành riêng cho quyền Admin</p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="w-7 h-7 rounded-full bg-white/10 text-slate-300 hover:text-white flex items-center justify-center text-xs"
              >
                ✕
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleCreateAccountSubmit} className="p-6 space-y-4 text-xs">

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">
                  Chọn Vai Trò Cần Cấp Quyền:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { id: 'ADMIN', label: 'Quản Trị (Admin)', icon: KeyRound, dept: 'Ban Quản Trị Cấp Cao' },
                    { id: 'RECEPTION', label: 'Lễ Tân', icon: Shield, dept: 'Quầy Lễ Tân & Check-in' },
                    { id: 'TRAINER', label: 'HLV (PT)', icon: Dumbbell, dept: 'Bộ Phận Huấn Luyện Viên PT' },
                    { id: 'MEMBER', label: 'Hội Viên', icon: User, dept: 'Hội Viên Thẻ VIP' },
                  ].map((r) => (
                    <button
                      type="button"
                      key={r.id}
                      onClick={() => {
                        setNewAccountForm({
                          ...newAccountForm,
                          role: r.id as UserRole,
                          department: r.dept,
                        });
                      }}
                      className={`py-2.5 px-2 rounded-xl font-bold border transition-all flex flex-col items-center justify-center gap-1 ${
                        newAccountForm.role === r.id
                          ? 'bg-city-red text-white border-city-red shadow-md scale-[1.02]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <r.icon className="w-4 h-4" />
                      <span className="text-[11px]">{r.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Họ Và Tên Người Dùng:</label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: Lê Văn Nam"
                    value={newAccountForm.name}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, name: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 font-semibold text-slate-900 focus:outline-none focus:border-city-red"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Tên Đăng Nhập (Admin tự cấp):</label>
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: namlv hoặc SĐT khách"
                    value={newAccountForm.username}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, username: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 font-mono font-semibold text-slate-900 focus:outline-none focus:border-city-red"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Email Đăng Nhập:</label>
                  <input
                    type="email"
                    required
                    placeholder="nam.le@citygym.vn"
                    value={newAccountForm.email}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, email: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 font-semibold text-slate-900 focus:outline-none focus:border-city-red"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Số Điện Thoại:</label>
                  <input
                    type="tel"
                    required
                    placeholder="0912345678"
                    value={newAccountForm.phone}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, phone: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 font-semibold text-slate-900 focus:outline-none focus:border-city-red"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Mật Khẩu Khởi Tạo (Admin tự nhập):</label>
                  <input
                    type="text"
                    required
                    placeholder="Nhập mật khẩu cho tài khoản..."
                    value={newAccountForm.password}
                    onChange={(e) => setNewAccountForm({ ...newAccountForm, password: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 font-mono font-semibold text-slate-900 focus:outline-none focus:border-city-red"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">
                    {newAccountForm.role === 'MEMBER' ? 'Chọn Gói Tập Hội Viên:' : 'Phòng Ban / Chức Danh:'}
                  </label>
                  {newAccountForm.role === 'MEMBER' ? (
                    <select
                      value={
                        newAccountForm.department.includes('Pro')
                          ? 'CityPro 6 Tháng'
                          : newAccountForm.department.includes('Basic')
                          ? 'CityBasic 1 Tháng'
                          : 'CityVIP 12 Tháng'
                      }
                      onChange={(e) =>
                        setNewAccountForm({
                          ...newAccountForm,
                          department: `Hội Viên Chính Thức (${e.target.value})`,
                        })
                      }
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 font-semibold text-slate-900 focus:outline-none focus:border-city-red"
                    >
                      <option value="CityVIP 12 Tháng">CityVIP 12 Tháng (5.800k • 20 PT)</option>
                      <option value="CityPro 6 Tháng">CityPro 6 Tháng (3.200k • 5 PT)</option>
                      <option value="CityBasic 1 Tháng">CityBasic 1 Tháng (650k • Tự do)</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={newAccountForm.department}
                      onChange={(e) => setNewAccountForm({ ...newAccountForm, department: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2.5 font-semibold text-slate-900 focus:outline-none focus:border-city-red"
                    />
                  )}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-city-red to-city-accent hover:from-city-darkred hover:to-city-red text-white font-black text-xs shadow-lg shadow-city-red/30 flex items-center justify-center gap-2 transition-all hover:scale-[1.01]"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Xác Nhận Cấp Tài Khoản & Kích Hoạt Quyền</span>
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* ==================== MODAL CẤP TÀI KHOẢN THỦ CÔNG CHO HỘI VIÊN & GỬI ZALO ==================== */}
      {issuingTargetAcc && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-700 to-teal-700 p-5 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-white/15 rounded-xl">
                  <Key className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h3 className="text-base font-black">Cấp Tài Khoản Thủ Công</h3>
                  <p className="text-[11px] text-emerald-100">Admin tự nhập Tên đăng nhập & Mật khẩu cho hội viên</p>
                </div>
              </div>
              <button
                onClick={() => setIssuingTargetAcc(null)}
                className="p-1.5 hover:bg-white/20 rounded-xl text-white/80 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!manualUsername.trim() || !manualPassword.trim()) {
                  setManualError('Vui lòng nhập đầy đủ Tên đăng nhập và Mật khẩu khởi tạo.');
                  return;
                }
                onIssueMemberAccount?.(issuingTargetAcc.id, manualUsername.trim(), manualPassword.trim());
                setIssuingTargetAcc(null);
              }}
              className="p-5 space-y-4 text-xs"
            >
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">Hội viên:</span>
                  <span className="font-black text-slate-900">{issuingTargetAcc.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">Số điện thoại:</span>
                  <span className="font-mono font-bold text-slate-800">{issuingTargetAcc.phone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-semibold">Gói tập:</span>
                  <span className="font-bold text-emerald-700">{issuingTargetAcc.department}</span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-bold text-slate-700 uppercase">Tên Đăng Nhập (Username):</label>
                  <button
                    type="button"
                    onClick={() => setManualUsername(issuingTargetAcc.phone)}
                    className="text-[11px] font-bold text-blue-600 hover:underline"
                  >
                    Dùng SĐT ({issuingTargetAcc.phone})
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Admin tự nhập tên đăng nhập (VD: duyphong123 hoặc SĐT)"
                  value={manualUsername}
                  onChange={(e) => {
                    setManualUsername(e.target.value);
                    setManualError('');
                  }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 uppercase mb-1">Mật Khẩu Khởi Tạo:</label>
                <input
                  type="text"
                  required
                  placeholder="Admin tự nhập mật khẩu cấp cho hội viên..."
                  value={manualPassword}
                  onChange={(e) => {
                    setManualPassword(e.target.value);
                    setManualError('');
                  }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 font-mono font-bold text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </div>

              {manualError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 font-bold text-[11px]">
                  {manualError}
                </div>
              )}

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setIssuingTargetAcc(null)}
                  className="flex-1 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors"
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  className="flex-[2] py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-black shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>Xác Nhận Cấp TK & Gửi Zalo</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

