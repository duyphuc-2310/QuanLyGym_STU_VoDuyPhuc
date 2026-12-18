import React, { useState } from 'react';
import { 
  QrCode, CreditCard, Users, Dumbbell, ShieldCheck, 
  BarChart3, LogOut, Home, ChevronRight, Sparkles, KeyRound,
  Menu, X, PanelLeftClose, PanelLeftOpen, Database, ClipboardList, Briefcase
} from 'lucide-react';
import { PortalType, User as UserType } from '../../types';

interface DashboardLayoutProps {
  currentUser: UserType;
  currentTab: PortalType;
  onChangeTab: (tab: PortalType) => void;
  onLogout: () => void;
  onGoHome: () => void;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  currentUser,
  currentTab,
  onChangeTab,
  onLogout,
  onGoHome,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);

  // Navigation items definition with role authorization check
  const allNavItems: {
    id: PortalType;
    label: string;
    icon: any;
    allowedRoles: string[];
    badge?: string;
  }[] = [
    {
      id: 'analytics',
      label: 'Dashboard BI Admin',
      icon: BarChart3,
      allowedRoles: ['ADMIN'],
    },
    {
      id: 'users',
      label: 'Cấp Tài Khoản & RBAC',
      icon: KeyRound,
      allowedRoles: ['ADMIN'],
      badge: 'Admin',
    },
    {
      id: 'pt_hr',
      label: 'Nhân Sự PT & Bảng Lương',
      icon: Briefcase,
      allowedRoles: ['ADMIN'],
      badge: 'HR',
    },
    {
      id: 'catalog',
      label: 'Gói Tập AI & Kho Dữ Liệu',
      icon: Database,
      allowedRoles: ['ADMIN'],
      badge: 'v4',
    },
    {
      id: 'checkin',
      label: 'Lễ Tân Check-in Realtime',
      icon: QrCode,
      allowedRoles: ['ADMIN', 'RECEPTION'],
      badge: 'Cửa 1',
    },
    {
      id: 'memberships',
      label: 'Quản Lý Hợp Đồng & Bảo Lưu',
      icon: CreditCard,
      allowedRoles: ['ADMIN', 'RECEPTION'],
    },
    {
      id: 'leads',
      label: 'CRM Lead Khách Tập Thử',
      icon: Users,
      allowedRoles: ['ADMIN', 'RECEPTION'],
      badge: 'Phễu',
    },
    {
      id: 'pt_portal',
      label: 'Cổng Huấn Luyện Viên PT',
      icon: Dumbbell,
      allowedRoles: ['ADMIN', 'TRAINER'],
    },
    {
      id: 'member_portal',
      label: 'Cổng Hội Viên (QR 60s)',
      icon: ShieldCheck,
      allowedRoles: ['ADMIN', 'MEMBER'],
      badge: 'Cá nhân',
    },
    {
      id: 'workouts',
      label: 'Giáo Án Cá Nhân Hóa',
      icon: ClipboardList,
      allowedRoles: ['ADMIN', 'MEMBER', 'TRAINER'],
      badge: 'GitHub',
    },
    {
      id: 'nutrition',
      label: 'Dinh Dưỡng & AI Food Scan',
      icon: Sparkles,
      allowedRoles: ['ADMIN', 'MEMBER', 'TRAINER'],
      badge: 'AI',
    },
  ];

  const authorizedNavItems = allNavItems.filter((item) =>
    item.allowedRoles.includes(currentUser.role)
  );

  const activeNavItem = authorizedNavItems.find((i) => i.id === currentTab) || authorizedNavItems[0];

  const handleSelectTab = (tabId: PortalType) => {
    onChangeTab(tabId);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row font-sans">
      
      {/* ==================== MOBILE COMPACT HEADER + COLLAPSIBLE DRAWER ==================== */}
      <div className="md:hidden sticky top-0 z-40 bg-slate-950 text-white border-b border-slate-800 shadow-md">
        <div className="px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-city-red flex items-center justify-center text-white shrink-0 shadow">
              <Dumbbell className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="font-black text-sm uppercase tracking-wider leading-tight">
                CITY<span className="text-city-red">GYM</span>
              </p>
              <p className="text-[10px] text-slate-400 font-semibold truncate">
                {activeNavItem?.label || 'Hệ thống'}
              </p>
            </div>
          </div>

          <button
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            {mobileMenuOpen ? <X className="w-4 h-4 text-city-red" /> : <Menu className="w-4 h-4 text-white" />}
            <span>{mobileMenuOpen ? 'Đóng' : 'Chức Năng'}</span>
          </button>
        </div>

        {/* Mobile Dropdown Menu (Sổ xuống gọn đẹp khi bấm) */}
        {mobileMenuOpen && (
          <div className="px-3 pb-4 pt-2 border-t border-slate-800 bg-slate-950 space-y-3 animate-in fade-in slide-in-from-top-2 duration-150">
            <div className="p-3 bg-slate-900 rounded-2xl border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-city-red flex items-center justify-center font-black text-xs shrink-0">
                  {currentUser.name.split(' ').pop()?.[0] || 'U'}
                </div>
                <div className="min-w-0">
                  <p className="font-black text-xs text-white truncate">{currentUser.name}</p>
                  <p className="text-[10px] text-slate-400">{currentUser.role}</p>
                </div>
              </div>
              <button
                onClick={onLogout}
                className="px-2.5 py-1.5 rounded-lg bg-red-950/60 text-red-400 text-[11px] font-bold flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Đăng Xuất</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-1">
              {authorizedNavItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectTab(item.id)}
                    className={`w-full px-3.5 py-2.5 rounded-xl font-bold text-xs flex items-center justify-between transition-all ${
                      isActive
                        ? 'bg-city-red text-white shadow-md'
                        : 'text-slate-300 hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span
                        className={`text-[9px] px-2 py-0.5 rounded-full font-black ${
                          isActive ? 'bg-white text-city-red' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onGoHome();
              }}
              className="w-full px-3.5 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white bg-slate-900 flex items-center justify-center gap-1.5"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Về Trang Chủ Giới Thiệu</span>
            </button>
          </div>
        )}
      </div>

      {/* ==================== DESKTOP COLLAPSIBLE SIDEBAR ==================== */}
      <aside
        className={`hidden md:flex bg-slate-950 text-white flex-col justify-between shrink-0 border-r border-slate-800 transition-all duration-200 ${
          desktopCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div>
          {/* Brand header + Collapse toggle */}
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            {!desktopCollapsed && (
              <div className="flex items-center gap-2.5 overflow-hidden">
                <div className="w-9 h-9 rounded-xl bg-city-red flex items-center justify-center text-white font-black text-sm shadow-md shadow-city-red/40 shrink-0">
                  <Dumbbell className="w-5 h-5" />
                </div>
                <div className="truncate">
                  <span className="font-black text-base uppercase tracking-wider text-white">
                    CITY<span className="text-city-red">GYM</span>
                  </span>
                  <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold truncate">
                    {currentUser.role === 'MEMBER' ? 'Cổng Hội Viên' : 'Quản Trị 24/7'}
                  </p>
                </div>
              </div>
            )}

            <button
              onClick={() => setDesktopCollapsed((prev) => !prev)}
              title={desktopCollapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
              className={`p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 transition-colors ${
                desktopCollapsed ? 'mx-auto' : ''
              }`}
            >
              {desktopCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          </div>

          {/* User Profile Card */}
          {!desktopCollapsed ? (
            <div className="p-3.5 mx-3 my-4 bg-slate-900 rounded-2xl border border-slate-800/80 flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-city-red to-city-accent flex items-center justify-center text-white font-black text-xs shrink-0 shadow">
                {currentUser.name.split(' ').pop()?.[0] || 'U'}
              </div>
              <div className="overflow-hidden">
                <p className="font-black text-white text-xs truncate">{currentUser.name}</p>
                <span className="inline-block px-2 py-0.5 mt-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-city-red text-white">
                  {currentUser.role === 'ADMIN'
                    ? 'Quản Trị Viên'
                    : currentUser.role === 'RECEPTION'
                    ? 'Lễ Tân Quầy'
                    : currentUser.role === 'TRAINER'
                    ? 'Huấn Luyện Viên'
                    : 'Hội Viên'}
                </span>
              </div>
            </div>
          ) : (
            <div className="my-4 flex justify-center" title={currentUser.name}>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-city-red to-city-accent flex items-center justify-center text-white font-black text-xs shadow">
                {currentUser.name.split(' ').pop()?.[0] || 'U'}
              </div>
            </div>
          )}

          {/* Navigation Links */}
          <nav className="px-3 space-y-1">
            {!desktopCollapsed && (
              <p className="px-3 py-1.5 text-[10px] uppercase font-black tracking-widest text-slate-500">
                {currentUser.role === 'MEMBER' ? 'Dịch Vụ Của Bạn' : 'Các Chức Năng'}
              </p>
            )}

            {authorizedNavItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onChangeTab(item.id)}
                  title={desktopCollapsed ? item.label : undefined}
                  className={`w-full ${
                    desktopCollapsed ? 'px-2 justify-center' : 'px-3.5 justify-between'
                  } py-2.5 rounded-xl font-bold text-xs flex items-center transition-all ${
                    isActive
                      ? 'bg-city-red text-white shadow-lg shadow-city-red/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    {!desktopCollapsed && <span className="truncate">{item.label}</span>}
                  </div>
                  {!desktopCollapsed && item.badge && (
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded-full font-black shrink-0 ${
                        isActive ? 'bg-white text-city-red' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-slate-800 space-y-1.5">
          <button
            onClick={onGoHome}
            title="Về Trang Chủ Giới Thiệu"
            className={`w-full px-3 py-2 rounded-xl text-xs font-bold text-slate-400 hover:text-white hover:bg-slate-900 transition-colors flex items-center ${
              desktopCollapsed ? 'justify-center' : 'gap-2'
            }`}
          >
            <Home className="w-4 h-4 shrink-0" />
            {!desktopCollapsed && <span>Trang Chủ</span>}
          </button>
          
          <button
            onClick={onLogout}
            title="Đăng Xuất"
            className={`w-full px-3 py-2 rounded-xl text-xs font-bold text-red-400 hover:text-red-300 hover:bg-red-950/30 transition-colors flex items-center ${
              desktopCollapsed ? 'justify-center' : 'gap-2'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!desktopCollapsed && <span>Đăng Xuất</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Navbar in Dashboard (Desktop) */}
        <header className="hidden md:flex bg-white border-b border-slate-200 px-6 py-3 items-center justify-between shadow-sm">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 font-bold">
              {currentUser.role === 'MEMBER' ? 'Cổng Hội Viên' : 'Hệ Thống Nội Bộ'}
            </span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
            <span className="font-bold text-slate-700">
              {activeNavItem?.label || 'Bảng Điều Khiển'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full text-[11px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Đang trực tuyến: {currentUser.name}</span>
            </span>

            <button
              onClick={onGoHome}
              className="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Landing Page</span>
            </button>
          </div>
        </header>

        {/* Routed Component View */}
        <div className="flex-1 p-3 sm:p-6 overflow-y-auto">
          {children}
        </div>

      </div>

    </div>
  );
};
