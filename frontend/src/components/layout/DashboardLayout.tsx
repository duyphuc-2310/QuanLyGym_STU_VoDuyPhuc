import React, { useState } from 'react';
import {
  QrCode, CreditCard, Users, Dumbbell, ShieldCheck,
  BarChart3, LogOut, Home, ChevronRight, Sparkles, KeyRound,
  Menu, X, PanelLeftClose, PanelLeftOpen, Database, ClipboardList,
  Briefcase, Calendar, CalendarOff, Utensils, Star
} from 'lucide-react';
import { PortalType, User as UserType, UserRole } from '../../types';

interface DashboardLayoutProps {
  currentUser: UserType;
  currentTab: PortalType;
  onChangeTab: (tab: PortalType) => void;
  onLogout: () => void;
  onGoHome: () => void;
  children: React.ReactNode;
}

interface NavItemDef {
  id: PortalType;
  label: string;
  description: string;
  icon: any;
  badge?: string;
}

interface NavGroupDef {
  groupTitle: string;
  items: NavItemDef[];
}

const ROLE_NAV_GROUPS: Record<UserRole, NavGroupDef[]> = {
  ADMIN: [
    {
      groupTitle: 'Quản Trị Hệ Thống',
      items: [
        {
          id: 'analytics',
          label: 'Dashboard BI & Doanh Thu',
          description: 'Doanh thu Realtime, lợi nhuận ròng & giờ cao điểm',
          icon: BarChart3,
        },
        {
          id: 'users',
          label: 'Tài Khoản & Phân Quyền',
          description: 'Cấp tài khoản, ma trận RBAC & Nhật ký Audit',
          icon: KeyRound,
          badge: 'RBAC',
        },
        {
          id: 'pt_hr',
          label: 'Nhân Sự PT & Bảng Lương',
          description: 'Phân ca tuần, duyệt nghỉ phép, KPI sao & chốt lương PT',
          icon: Briefcase,
          badge: 'HR',
        },
        {
          id: 'catalog',
          label: 'Gói Tập AI & Kho Dữ Liệu',
          description: 'Cấu hình gói tập (cờ AI), kho bài tập & kho thực phẩm',
          icon: Database,
          badge: '3 Kho',
        },
      ],
    },
    {
      groupTitle: 'Giám Sát Vận Hành Quầy',
      items: [
        {
          id: 'checkin',
          label: 'Giám Sát Check-in QR',
          description: 'Theo dõi & đối soát quét QR ra vào thời gian thực',
          icon: QrCode,
          badge: 'Live',
        },
        {
          id: 'memberships',
          label: 'Hợp Đồng & Bảo Lưu Thẻ',
          description: 'Quản lý hợp đồng, bảo lưu bù ngày & in STU Form 01',
          icon: CreditCard,
        },
        {
          id: 'leads',
          label: 'CRM Lead & Tập Thử',
          description: 'Quản lý phễu khách tiềm năng & duyệt đơn VietQR',
          icon: Users,
          badge: 'Phễu',
        },
      ],
    },
  ],
  RECEPTION: [
    {
      groupTitle: 'Vận Hành Quầy Lễ Tân',
      items: [
        {
          id: 'checkin',
          label: 'Quét Check-in QR Realtime',
          description: 'Quét thẻ QR động 60s Hội viên & vé tập thử E-Pass',
          icon: QrCode,
          badge: 'Cửa 1',
        },
        {
          id: 'memberships',
          label: 'Hợp Đồng, Bảo Lưu & In HĐ',
          description: 'Lập hợp đồng, gia hạn, đóng băng bù ngày & STU Form 01',
          icon: CreditCard,
        },
        {
          id: 'leads',
          label: 'CRM Lead & Khách Tập Thử',
          description: 'Tiếp nhận khách tập thử & chuyển đổi 1-chạm thành hội viên',
          icon: Users,
          badge: 'Phễu',
        },
      ],
    },
  ],
  TRAINER: [
    {
      groupTitle: 'Công Việc Huấn Luyện Viên',
      items: [
        {
          id: 'pt_schedule',
          label: 'TKB & Lịch Dạy 1-1',
          description: 'Thời khóa biểu tuần, học viên, InBody & xác nhận trừ buổi',
          icon: Calendar,
          badge: 'TKB',
        },
        {
          id: 'pt_leave',
          label: 'Ca Làm & Xin Nghỉ Phép',
          description: 'Xem ca làm việc Admin phân & gửi đơn báo bận / nghỉ phép',
          icon: CalendarOff,
        },
        {
          id: 'pt_workouts',
          label: 'Thiết Kế & Giao Giáo Án',
          description: 'Chọn học viên & giao bài tập từ kho GitHub (Sets/Reps/Tạ)',
          icon: ClipboardList,
          badge: 'GitHub',
        },
        {
          id: 'pt_nutrition',
          label: 'Dinh Dưỡng Học Viên',
          description: 'Xem nhật ký ăn AI Camera của học viên & gửi góp ý khẩu phần',
          icon: Utensils,
          badge: 'Góp ý',
        },
        {
          id: 'pt_payroll',
          label: 'Đánh Giá Sao & Phiếu Lương',
          description: 'Theo dõi điểm KPI sao & lịch sử phiếu lương hoa hồng tháng',
          icon: Star,
          badge: 'Lương',
        },
      ],
    },
  ],
  MEMBER: [
    {
      groupTitle: 'Dịch Vụ Hội Viên',
      items: [
        {
          id: 'member_portal',
          label: 'Thẻ QR 60s & InBody',
          description: 'Mã QR Check-in tự đổi 60s, hạn hợp đồng & chỉ số InBody',
          icon: ShieldCheck,
          badge: 'QR 60s',
        },
        {
          id: 'member_pt_booking',
          label: 'Đặt Lịch PT & Đánh Giá',
          description: 'Đặt lịch PT 1-1 theo ca rảnh, xem ghi chú & chấm sao HLV',
          icon: Calendar,
          badge: '1-1',
        },
        {
          id: 'workouts',
          label: 'Giáo Án Tập Cá Nhân',
          description: 'Xem lịch tập theo thứ do PT giao & đánh dấu hoàn thành',
          icon: ClipboardList,
          badge: 'Lịch tập',
        },
        {
          id: 'nutrition',
          label: 'AI Dinh Dưỡng & Góp Ý PT',
          description: 'Quét món ăn AI Camera, thực đơn TDEE & nhận xét của PT',
          icon: Sparkles,
          badge: 'AI',
        },
      ],
    },
  ],
  GUEST: [],
};

const ROLE_META: Record<UserRole, { subtitle: string; badgeLabel: string; breadcrumbRoot: string }> = {
  ADMIN: {
    subtitle: 'Quản Trị Cấp Cao',
    badgeLabel: 'Quản Trị Viên',
    breadcrumbRoot: 'Cổng Quản Trị Admin',
  },
  RECEPTION: {
    subtitle: 'Vận Hành Quầy Lễ Tân',
    badgeLabel: 'Nhân Viên Lễ Tân',
    breadcrumbRoot: 'Cổng Lễ Tân (Staff)',
  },
  TRAINER: {
    subtitle: 'Cổng HLV Cá Nhân',
    badgeLabel: 'Huấn Luyện Viên PT',
    breadcrumbRoot: 'Cổng Huấn Luyện Viên (PT)',
  },
  MEMBER: {
    subtitle: 'Cổng Hội Viên 24/7',
    badgeLabel: 'Hội Viên',
    breadcrumbRoot: 'Cổng Hội Viên (Member)',
  },
  GUEST: {
    subtitle: 'Khách Vãng Lai',
    badgeLabel: 'Khách',
    breadcrumbRoot: 'Trang Chủ',
  },
};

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

  const navGroups = ROLE_NAV_GROUPS[currentUser.role] || [];
  const authorizedNavItems = navGroups.flatMap((g) => g.items);
  const effectiveTab: PortalType = currentTab === 'pt_portal' ? 'pt_schedule' : currentTab;
  const activeNavItem = authorizedNavItems.find((i) => i.id === effectiveTab) || authorizedNavItems[0];
  const roleMeta = ROLE_META[currentUser.role] || ROLE_META.MEMBER;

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
                {activeNavItem?.label || roleMeta.subtitle}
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

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="px-3 pb-4 pt-2 border-t border-slate-800 bg-slate-950 space-y-3 animate-in fade-in slide-in-from-top-2 duration-150">
            <div className="p-3 bg-slate-900 rounded-2xl border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-city-red flex items-center justify-center font-black text-xs shrink-0">
                  {currentUser.name.split(' ').pop()?.[0] || 'U'}
                </div>
                <div className="min-w-0">
                  <p className="font-black text-xs text-white truncate">{currentUser.name}</p>
                  <p className="text-[10px] text-slate-400">{roleMeta.badgeLabel}</p>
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

            <div className="space-y-3">
              {navGroups.map((group) => (
                <div key={group.groupTitle} className="space-y-1">
                  <p className="px-2 text-[10px] uppercase font-black tracking-widest text-slate-500">
                    {group.groupTitle}
                  </p>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = effectiveTab === item.id;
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
                        <div className="flex items-center gap-2.5 text-left">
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
              ))}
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
                  <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold truncate">
                    {roleMeta.subtitle}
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
                  {roleMeta.badgeLabel}
                </span>
              </div>
            </div>
          ) : (
            <div className="my-4 flex justify-center" title={`${currentUser.name} (${roleMeta.badgeLabel})`}>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-city-red to-city-accent flex items-center justify-center text-white font-black text-xs shadow">
                {currentUser.name.split(' ').pop()?.[0] || 'U'}
              </div>
            </div>
          )}

          {/* Grouped Navigation Links */}
          <nav className="px-3 space-y-4">
            {navGroups.map((group) => (
              <div key={group.groupTitle} className="space-y-1">
                {!desktopCollapsed && (
                  <p className="px-3 py-1 text-[10px] uppercase font-black tracking-widest text-slate-500">
                    {group.groupTitle}
                  </p>
                )}

                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = effectiveTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => onChangeTab(item.id)}
                      title={desktopCollapsed ? `${item.label} — ${item.description}` : item.description}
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
              </div>
            ))}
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
          <div className="flex items-center gap-2 text-xs min-w-0">
            <span className="text-slate-400 font-bold shrink-0">{roleMeta.breadcrumbRoot}</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <span className="font-black text-slate-800 truncate">
              {activeNavItem?.label || 'Bảng Điều Khiển'}
            </span>
            {activeNavItem?.description && (
              <span className="hidden xl:inline text-[11px] text-slate-400 font-medium truncate">
                — {activeNavItem.description}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="px-3 py-1 rounded-full text-[11px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>{roleMeta.badgeLabel}: {currentUser.name}</span>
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
