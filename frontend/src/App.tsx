import React, { useState, useEffect } from 'react';
import { 
  User, UserRole, PortalType, Membership, Lead, 
  CheckInLog, PtBooking, InBodyMetric, SystemAccount, ZaloZnsMessage, CoachNote, RenewalNotice,
  GymPackage, StandardFoodItem, NutritionLogEntry, ExerciseItem, WorkoutPlanEntry,
  PtProfileConfig, PtScheduleEntry, PtReviewEntry, PtPayrollEntry
} from './types';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { LandingPage } from './pages/public/LandingPage';
import { CheckinScanner } from './pages/reception/CheckinScanner';
import { ContractsManager } from './pages/reception/ContractsManager';
import { LeadCRM } from './pages/sales/LeadCRM';
import { MemberPortal } from './pages/member/MemberPortal';
import { TrainerPortal } from './pages/trainer/TrainerPortal';
import { AnalyticsDashboard } from './pages/admin/AnalyticsDashboard';
import { AccountManagement, INITIAL_ACCOUNTS } from './pages/admin/AccountManagement';
import { AdminCatalogManager } from './pages/admin/AdminCatalogManager';
import { AdminPtHrPayroll } from './pages/admin/AdminPtHrPayroll';
import { SmartNutritionPlanner } from './components/nutrition/SmartNutritionPlanner';
import { MemberWorkoutView } from './components/member/MemberWorkoutView';
import { CityAICoachModal } from './components/ai/CityAICoachModal';
import { AdminLoginPage } from './pages/auth/AdminLoginPage';
import { ToastNotification } from './components/common/ToastNotification';
import { ZaloNotificationModal } from './components/modals/ZaloNotificationModal';
import { publishSyncEvent, subscribeSyncEvents, fetchLatestSyncEvents } from './utils/realtimeSync';
import {
  INITIAL_PACKAGES,
  INITIAL_FOOD_ITEMS,
  INITIAL_NUTRITION_LOGS,
  INITIAL_EXERCISES,
  INITIAL_WORKOUT_PLANS,
  INITIAL_PT_PROFILES,
  INITIAL_PT_SCHEDULES,
  INITIAL_PT_REVIEWS,
  INITIAL_PT_PAYROLLS,
  normalizePtCleanName,
} from './data/v4SeedData';

// Dữ liệu ban đầu mặc định cho hệ thống (Khi chưa có cache trong localStorage)
const INITIAL_MEMBERSHIPS: Membership[] = [
  {
    id: 1,
    contractCode: 'HD-2026-0001',
    memberName: 'Võ Duy Phúc',
    memberPhone: '0901234567',
    packageName: 'CityVIP 12 Tháng',
    packagePrice: 5800000,
    startDate: '2026-01-10',
    endDate: '2027-01-10',
    remainingSessions: 18,
    totalSessions: 20,
    status: 'ACTIVE',
    maxFreezeDays: 60,
    frozenDaysUsed: 0,
    assignedPtName: 'Nguyễn Minh Tuấn (PT)',
  },
  {
    id: 2,
    contractCode: 'HD-2026-0002',
    memberName: 'Nguyễn Thị Bích',
    memberPhone: '0912333444',
    packageName: 'CityPro 6 Tháng',
    packagePrice: 3200000,
    startDate: '2026-03-01',
    endDate: '2026-09-01',
    remainingSessions: 2,
    totalSessions: 5,
    status: 'FROZEN',
    maxFreezeDays: 30,
    frozenDaysUsed: 15,
    assignedPtName: 'Trần Hoàng Yến (PT)',
  },
  {
    id: 3,
    contractCode: 'HD-2025-0899',
    memberName: 'Lê Hoàng Nam',
    memberPhone: '0988777666',
    packageName: 'CityBasic 1 Tháng',
    packagePrice: 650000,
    startDate: '2026-01-01',
    endDate: '2026-02-01',
    remainingSessions: 0,
    totalSessions: 0,
    status: 'EXPIRED',
    maxFreezeDays: 0,
    frozenDaysUsed: 0,
  },
  {
    id: 4,
    contractCode: 'HD-2026-0004',
    memberName: 'Trần Minh Khôi',
    memberPhone: '0933888999',
    packageName: 'CityPro 6 Tháng',
    packagePrice: 3200000,
    startDate: new Date(Date.now() - 175 * 86400000).toISOString().split('T')[0],
    endDate: new Date(Date.now() + 5 * 86400000).toISOString().split('T')[0],
    remainingSessions: 1,
    totalSessions: 5,
    status: 'ACTIVE',
    maxFreezeDays: 30,
    frozenDaysUsed: 0,
    assignedPtName: 'Nguyễn Minh Tuấn (PT)',
  },
  {
    id: 5,
    contractCode: 'HD-2026-0005',
    memberName: 'Đặng Quốc Bảo',
    memberPhone: '0966555444',
    packageCode: 'CITY_BASIC_1M',
    packageName: 'CityBasic 1 Tháng',
    packagePrice: 650000,
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date(Date.now() + 28 * 86400000).toISOString().split('T')[0],
    remainingSessions: 0,
    totalSessions: 0,
    status: 'ACTIVE',
    maxFreezeDays: 0,
    frozenDaysUsed: 0,
    hasAiNutrition: false,
  },
];

const INITIAL_LEADS: Lead[] = [
  {
    id: 1,
    ticketCode: 'TRIAL-882910',
    fullName: 'Trần Văn Nam',
    phone: '0912345678',
    service: 'Tập cùng PT',
    status: 'NEW',
    date: '2026-11-14',
  },
  {
    id: 2,
    ticketCode: 'TRIAL-554219',
    fullName: 'Lê Thùy Dung',
    phone: '0909112233',
    service: 'Lớp Yoga Vinyasa',
    status: 'TRIAL_CHECKED_IN',
    date: '2026-11-13',
  },
];

const INITIAL_CHECKIN_LOGS: CheckInLog[] = [
  {
    id: 1,
    name: 'Võ Duy Phúc',
    type: 'HỘI VIÊN',
    status: 'SUCCESS',
    note: 'Gói CityVIP 12 Tháng (Còn 286 ngày)',
    time: '10:45:12',
    contractCode: 'HD-2026-0001',
  },
  {
    id: 2,
    name: 'Lê Thùy Dung',
    type: 'TẬP THỬ',
    status: 'SUCCESS',
    note: 'Vé tập thử QR (TRIAL-554219)',
    time: '10:30:05',
  },
  {
    id: 3,
    name: 'Nguyễn Thị Bích',
    type: 'HỘI VIÊN',
    status: 'DENIED',
    note: 'Từ chối: Gói tập đang đóng băng bảo lưu',
    time: '09:40:11',
    contractCode: 'HD-2026-0002',
  },
  {
    id: 4,
    name: 'Lê Hoàng Nam',
    type: 'HỘI VIÊN',
    status: 'DENIED',
    note: 'Từ chối: Gói tập đã hết hạn sử dụng',
    time: '09:15:20',
    contractCode: 'HD-2025-0899',
  },
];

const INITIAL_PT_BOOKINGS: PtBooking[] = [
  {
    id: 1,
    memberName: 'Võ Duy Phúc',
    memberPhone: '0901234567',
    trainerName: 'Nguyễn Minh Tuấn (PT)',
    date: 'Hôm nay',
    time: '18:00 - 19:00',
    status: 'SCHEDULED',
    goal: 'Hypertrophy Tăng cơ vai & ngực',
  },
  {
    id: 2,
    memberName: 'Nguyễn Thị Bích',
    memberPhone: '0912333444',
    trainerName: 'Trần Hoàng Yến (PT)',
    date: 'Hôm nay',
    time: '19:15 - 20:15',
    status: 'COMPLETED',
    goal: 'Siết mỡ Body Tone',
  },
];

export default function App() {
  // 1. Quản lý Router Hash điều hướng độc lập chuẩn doanh nghiệp
  const [currentRoute, setCurrentRoute] = useState<string>(() => {
    return window.location.hash.toLowerCase() || '#/';
  });

  useEffect(() => {
    const handleHashChange = () => {
      setCurrentRoute(window.location.hash.toLowerCase() || '#/');
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  // 2. Current Authenticated User (null = Khách vãng lai trên Landing Page)
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('citygym_current_user');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return null;
  });

  // Tài khoản khách vãng lai vừa đăng ký từ Landing Page (Lưu localStorage)
  const [pendingMemberUser, setPendingMemberUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('citygym_pending_member');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return null;
  });

  // Hệ Thống Quản Lý Tài Khoản Toàn Cục RBAC (Lưu localStorage & tự sửa dữ liệu cũ)
  const [systemAccounts, setSystemAccounts] = useState<SystemAccount[]>(() => {
    try {
      const saved = localStorage.getItem('citygym_system_accounts');
      if (saved) {
        const parsed: SystemAccount[] = JSON.parse(saved);
        // Tự sửa lỗi trùng SĐT admin cũ (0901234567 -> 0900000001) & bổ sung username còn thiếu
        const healed = parsed.map((a) => {
          if (a.role === 'ADMIN' && a.email === 'admin@citygym.vn' && a.phone === '0901234567') {
            return { ...a, phone: '0900000001', username: a.username || 'admin' };
          }
          const seedMatch = INITIAL_ACCOUNTS.find((s) => s.email === a.email);
          if (seedMatch && !a.username && seedMatch.username) {
            return { ...a, username: seedMatch.username };
          }
          return a;
        });
        // Đảm bảo không thiếu tài khoản mẫu mới (vd: basic, pt.hung)
        for (const seed of INITIAL_ACCOUNTS) {
          if (!healed.some((a) => a.email === seed.email)) {
            healed.push(seed);
          }
        }
        return healed;
      }
    } catch (e) {}
    return INITIAL_ACCOUNTS;
  });

  // Active Management Tab
  const [currentTab, setCurrentTab] = useState<PortalType>('analytics');

  // Toast Notification System
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    title?: string;
    type?: 'success' | 'error' | 'info' | 'warning';
  } | null>(null);

  // Zalo ZNS Preview khi Admin cấp tài khoản
  const [approvalZaloMessage, setApprovalZaloMessage] = useState<ZaloZnsMessage | null>(null);
  const [showApprovalZaloModal, setShowApprovalZaloModal] = useState<boolean>(false);

  const showToast = (
    message: string,
    title?: string,
    type: 'success' | 'error' | 'info' | 'warning' = 'success'
  ) => {
    setToast({ id: Date.now(), message, title, type });
  };

  // Shared Data States (Lưu localStorage)
  const [memberships, setMemberships] = useState<Membership[]>(() => {
    try {
      const saved = localStorage.getItem('citygym_memberships');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_MEMBERSHIPS;
  });

  const [leads, setLeads] = useState<Lead[]>(() => {
    try {
      const saved = localStorage.getItem('citygym_leads');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_LEADS;
  });

  const [checkinLogs, setCheckinLogs] = useState<CheckInLog[]>(() => {
    try {
      const saved = localStorage.getItem('citygym_checkin_logs');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_CHECKIN_LOGS;
  });

  const [ptBookings, setPtBookings] = useState<PtBooking[]>(() => {
    try {
      const saved = localStorage.getItem('citygym_pt_bookings');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_PT_BOOKINGS;
  });

  const [coachNotes, setCoachNotes] = useState<CoachNote[]>(() => {
    try {
      const saved = localStorage.getItem('citygym_coach_notes');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [
      {
        id: 1,
        memberName: 'Võ Duy Phúc',
        memberPhone: '0901234567',
        trainerName: 'Nguyễn Minh Tuấn (PT)',
        content: 'Buổi tới tăng tạ Bench Press lên 40kg x 8 reps, chú ý giữ lưng thẳng và bổ sung 25g đạm sau tập.',
        createdAt: '10:30 28/11',
      },
    ];
  });

  const [renewalNotices, setRenewalNotices] = useState<RenewalNotice[]>(() => {
    try {
      const saved = localStorage.getItem('citygym_renewal_notices');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [];
  });

  // ==================== 5 BẢNG MỚI CHUẨN v4_CHUAN_DEV (LƯU LOCALSTORAGE & REALTIME SYNC) ====================
  const [gymPackages, setGymPackages] = useState<GymPackage[]>(() => {
    try {
      const saved = localStorage.getItem('citygym_packages_v4');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_PACKAGES;
  });

  const [foodItems, setFoodItems] = useState<StandardFoodItem[]>(() => {
    try {
      const saved = localStorage.getItem('citygym_food_items_v4');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_FOOD_ITEMS;
  });

  const [nutritionLogs, setNutritionLogs] = useState<NutritionLogEntry[]>(() => {
    try {
      const saved = localStorage.getItem('citygym_nutrition_logs_v4');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_NUTRITION_LOGS;
  });

  const [exercises, setExercises] = useState<ExerciseItem[]>(() => {
    try {
      const saved = localStorage.getItem('citygym_exercises_v4');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_EXERCISES;
  });

  const [workoutPlans, setWorkoutPlans] = useState<WorkoutPlanEntry[]>(() => {
    try {
      const saved = localStorage.getItem('citygym_workout_plans_v4');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_WORKOUT_PLANS;
  });

  // ==================== 3 BẢNG QUẢN TRỊ NHÂN SỰ PT (BẢNG 19, 20, 21 - Hoan_Chinh-v3) ====================
  const [ptProfiles, setPtProfiles] = useState<PtProfileConfig[]>(() => {
    try {
      const saved = localStorage.getItem('citygym_pt_profiles_v3');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_PT_PROFILES;
  });

  const [ptSchedules, setPtSchedules] = useState<PtScheduleEntry[]>(() => {
    try {
      const saved = localStorage.getItem('citygym_pt_schedules_v3');
      if (saved) {
        const parsed: PtScheduleEntry[] = JSON.parse(saved);
        // Đảm bảo các ca làm việc mặc định của đủ 3 HLV luôn có sẵn
        const merged = [...parsed];
        for (const seed of INITIAL_PT_SCHEDULES) {
          if (seed.scheduleType === 'WORK_SHIFT' && !merged.some((s) => s.id === seed.id)) {
            merged.push(seed);
          }
        }
        return merged;
      }
    } catch (e) {}
    return INITIAL_PT_SCHEDULES;
  });

  const [ptReviews, setPtReviews] = useState<PtReviewEntry[]>(() => {
    try {
      const saved = localStorage.getItem('citygym_pt_reviews_v3');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_PT_REVIEWS;
  });

  const [ptPayrolls, setPtPayrolls] = useState<PtPayrollEntry[]>(() => {
    try {
      const saved = localStorage.getItem('citygym_pt_payrolls_v3');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return INITIAL_PT_PAYROLLS;
  });

  // TỰ ĐỘNG LƯU VÀO LOCALSTORAGE
  useEffect(() => {
    try {
      localStorage.setItem('citygym_system_accounts', JSON.stringify(systemAccounts));
    } catch (e) {}
  }, [systemAccounts]);

  useEffect(() => {
    try {
      localStorage.setItem('citygym_memberships', JSON.stringify(memberships));
    } catch (e) {}
  }, [memberships]);

  useEffect(() => {
    try {
      localStorage.setItem('citygym_leads', JSON.stringify(leads));
    } catch (e) {}
  }, [leads]);

  useEffect(() => {
    try {
      localStorage.setItem('citygym_checkin_logs', JSON.stringify(checkinLogs));
    } catch (e) {}
  }, [checkinLogs]);

  useEffect(() => {
    try {
      localStorage.setItem('citygym_pt_bookings', JSON.stringify(ptBookings));
    } catch (e) {}
  }, [ptBookings]);

  useEffect(() => {
    try {
      localStorage.setItem('citygym_coach_notes', JSON.stringify(coachNotes));
    } catch (e) {}
  }, [coachNotes]);

  useEffect(() => {
    try {
      localStorage.setItem('citygym_renewal_notices', JSON.stringify(renewalNotices));
    } catch (e) {}
  }, [renewalNotices]);

  useEffect(() => {
    try {
      localStorage.setItem('citygym_packages_v4', JSON.stringify(gymPackages));
    } catch (e) {}
  }, [gymPackages]);

  useEffect(() => {
    try {
      localStorage.setItem('citygym_food_items_v4', JSON.stringify(foodItems));
    } catch (e) {}
  }, [foodItems]);

  useEffect(() => {
    try {
      localStorage.setItem('citygym_nutrition_logs_v4', JSON.stringify(nutritionLogs));
    } catch (e) {}
  }, [nutritionLogs]);

  useEffect(() => {
    try {
      localStorage.setItem('citygym_exercises_v4', JSON.stringify(exercises));
    } catch (e) {}
  }, [exercises]);

  useEffect(() => {
    try {
      localStorage.setItem('citygym_workout_plans_v4', JSON.stringify(workoutPlans));
    } catch (e) {}
  }, [workoutPlans]);

  useEffect(() => {
    try {
      localStorage.setItem('citygym_pt_profiles_v3', JSON.stringify(ptProfiles));
    } catch (e) {}
  }, [ptProfiles]);

  useEffect(() => {
    try {
      localStorage.setItem('citygym_pt_schedules_v3', JSON.stringify(ptSchedules));
    } catch (e) {}
  }, [ptSchedules]);

  useEffect(() => {
    try {
      localStorage.setItem('citygym_pt_reviews_v3', JSON.stringify(ptReviews));
    } catch (e) {}
  }, [ptReviews]);

  useEffect(() => {
    try {
      localStorage.setItem('citygym_pt_payrolls_v3', JSON.stringify(ptPayrolls));
    } catch (e) {}
  }, [ptPayrolls]);

  useEffect(() => {
    try {
      if (pendingMemberUser) {
        localStorage.setItem('citygym_pending_member', JSON.stringify(pendingMemberUser));
      } else {
        localStorage.removeItem('citygym_pending_member');
      }
    } catch (e) {}
  }, [pendingMemberUser]);

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem('citygym_current_user', JSON.stringify(currentUser));
      } else {
        localStorage.removeItem('citygym_current_user');
      }
    } catch (e) {}
  }, [currentUser]);

  // Kiểm tra tài khoản khách đăng ký web đã được Admin kích hoạt chưa
  const isPendingMemberActive = pendingMemberUser
    ? systemAccounts.some(
        (a) =>
          (a.phone === pendingMemberUser.phone ||
            (pendingMemberUser.username && a.username === pendingMemberUser.username)) &&
          a.status === 'ACTIVE'
      )
    : false;

  // Lắng nghe sự kiện Storage để đồng bộ dữ liệu Realtime tức thì giữa các Tab trình duyệt
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'citygym_system_accounts' && e.newValue) {
        try {
          const updatedAccounts: SystemAccount[] = JSON.parse(e.newValue);
          setSystemAccounts(updatedAccounts);
          if (pendingMemberUser) {
            const isApproved = updatedAccounts.some(
              (a) =>
                (a.phone === pendingMemberUser.phone ||
                  (pendingMemberUser.username && a.username === pendingMemberUser.username)) &&
                a.status === 'ACTIVE'
            );
            if (isApproved && !isPendingMemberActive) {
              showToast(
                'Tài khoản của bạn đã được Admin kích hoạt thành công! Bạn có thể bấm "Vào Cổng Hội Viên" ngay.',
                'Kích Hoạt Tài Khoản Thành Công',
                'success'
              );
            }
          }
        } catch (err) {}
      }
      if (e.key === 'citygym_memberships' && e.newValue) {
        try {
          setMemberships(JSON.parse(e.newValue));
        } catch (err) {}
      }
      if (e.key === 'citygym_leads' && e.newValue) {
        try {
          setLeads(JSON.parse(e.newValue));
        } catch (err) {}
      }
      if (e.key === 'citygym_checkin_logs' && e.newValue) {
        try {
          setCheckinLogs(JSON.parse(e.newValue));
        } catch (err) {}
      }
    };

    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [pendingMemberUser, isPendingMemberActive]);

  // Chỉ hiển thị thông báo Check-in Toast trong trang quản trị Admin hoặc Lễ tân
  const isAdminOrReceptionViewRef = React.useRef(false);
  isAdminOrReceptionViewRef.current =
    (currentRoute.startsWith('#admin-dashboard') ||
      currentRoute.startsWith('#reception') ||
      currentRoute.startsWith('#dashboard') ||
      currentRoute.startsWith('#admin-bi')) &&
    (currentUser?.role === 'ADMIN' || currentUser?.role === 'RECEPTION');

  // Đồng bộ Realtime xuyên thiết bị (Điện thoại <-> Máy tính) qua HTTPS SSE
  useEffect(() => {
    const unsubscribe = subscribeSyncEvents((msg) => {
      const isLive = Date.now() - msg.ts < 15000;

      switch (msg.type) {
        case 'CHECKIN_ADD': {
          const log = msg.payload as CheckInLog;
          setCheckinLogs((prev) => {
            if (prev.some((c) => c.id === log.id || (c.name === log.name && c.time === log.time && c.note === log.note))) {
              return prev;
            }
            return [log, ...prev];
          });
          if (isLive && isAdminOrReceptionViewRef.current) {
            showToast(
              `${log.name} — ${log.note}`,
              log.status === 'SUCCESS' ? '🔄 Check-in Realtime Từ Thiết Bị Khác' : '⚠️ Cảnh Báo Check-in Từ Thiết Bị Khác',
              log.status === 'SUCCESS' ? 'success' : 'error'
            );
          }
          break;
        }
        case 'LEAD_UPSERT': {
          const incoming = msg.payload as Lead;
          setLeads((prev) => {
            const idx = prev.findIndex((l) => l.ticketCode === incoming.ticketCode || l.id === incoming.id);
            if (idx >= 0) {
              const copy = [...prev];
              copy[idx] = { ...copy[idx], ...incoming };
              return copy;
            }
            return [incoming, ...prev];
          });
          if (isLive) {
            showToast(`Khách mới: ${incoming.fullName} (${incoming.ticketCode})`, '🔄 Đồng Bộ CRM Realtime', 'info');
          }
          break;
        }
        case 'LEAD_STATUS': {
          const { ticketCode, status } = msg.payload || {};
          if (ticketCode) {
            setLeads((prev) =>
              prev.map((l) => (l.ticketCode.toUpperCase() === String(ticketCode).toUpperCase() ? { ...l, status } : l))
            );
          }
          break;
        }
        case 'LEAD_CONVERT': {
          const { leadId } = msg.payload || {};
          if (leadId) {
            setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status: 'CONVERTED' } : l)));
          }
          break;
        }
        case 'MEMBERSHIP_UPSERT': {
          const incomingM = msg.payload as Membership;
          setMemberships((prev) => {
            const idx = prev.findIndex((m) => m.contractCode === incomingM.contractCode || m.id === incomingM.id);
            if (idx >= 0) {
              const copy = [...prev];
              copy[idx] = { ...copy[idx], ...incomingM };
              return copy;
            }
            return [incomingM, ...prev];
          });
          break;
        }
        case 'ACCOUNT_UPSERT': {
          const incomingA = msg.payload as SystemAccount;
          setSystemAccounts((prev) => {
            const idx = prev.findIndex(
              (a) =>
                a.id === incomingA.id ||
                (a.phone === incomingA.phone &&
                  (a.name || '').trim().toLowerCase() === (incomingA.name || '').trim().toLowerCase())
            );
            if (idx >= 0) {
              const copy = [...prev];
              copy[idx] = { ...copy[idx], ...incomingA };
              return copy;
            }
            return [incomingA, ...prev];
          });
          break;
        }
        case 'ACCOUNT_TOGGLE': {
          const { accountId, status } = msg.payload || {};
          if (accountId) {
            setSystemAccounts((prev) => prev.map((a) => (a.id === accountId ? { ...a, status } : a)));
          }
          break;
        }
        case 'BOOKING_ADD': {
          const incomingB = msg.payload as PtBooking;
          setPtBookings((prev) => (prev.some((b) => b.id === incomingB.id) ? prev : [incomingB, ...prev]));
          if (isLive) {
            showToast(
              `${incomingB.memberName} vừa đặt lịch ${incomingB.time} (${incomingB.date}) với ${incomingB.trainerName}`,
              '📅 Lịch Tập PT Mới',
              'info'
            );
          }
          break;
        }
        case 'BOOKING_CONFIRM': {
          const { bookingId } = msg.payload || {};
          if (bookingId) {
            setPtBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status: 'CONFIRMED' } : b)));
            if (isLive) {
              showToast('Huấn luyện viên vừa xác nhận lịch tập của bạn!', '✅ PT Đã Xác Nhận Lịch', 'success');
            }
          }
          break;
        }
        case 'BOOKING_COMPLETE': {
          const { bookingId } = msg.payload || {};
          if (bookingId) {
            setPtBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status: 'COMPLETED' } : b)));
          }
          break;
        }
        case 'COACH_NOTE_ADD': {
          const incomingNote = msg.payload as CoachNote;
          setCoachNotes((prev) => (prev.some((n) => n.id === incomingNote.id) ? prev : [incomingNote, ...prev]));
          if (isLive) {
            showToast(`${incomingNote.trainerName} đã gửi ghi chú cho ${incomingNote.memberName}`, '📝 Ghi Chú Mới Từ HLV', 'info');
          }
          break;
        }
        case 'RENEWAL_NOTICE_ADD': {
          const incomingNotice = msg.payload as RenewalNotice;
          setRenewalNotices((prev) => (prev.some((n) => n.id === incomingNotice.id) ? prev : [incomingNotice, ...prev]));
          if (isLive && currentUser?.role === 'MEMBER') {
            showToast(incomingNotice.message, '⏳ Thông Báo Gia Hạn Hợp Đồng', 'warning');
          }
          break;
        }
        case 'BOOKING_CANCEL': {
          const { bookingId, status } = msg.payload || {};
          if (bookingId && status) {
            setPtBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status } : b)));
          }
          break;
        }
        case 'PACKAGE_UPSERT': {
          const pkg = msg.payload as GymPackage;
          setGymPackages((prev) => {
            const idx = prev.findIndex((p) => p.id === pkg.id || p.code === pkg.code);
            if (idx >= 0) {
              const copy = [...prev];
              copy[idx] = pkg;
              return copy;
            }
            return [...prev, pkg];
          });
          break;
        }
        case 'FOOD_UPSERT': {
          const food = msg.payload as StandardFoodItem;
          setFoodItems((prev) => {
            const idx = prev.findIndex((f) => f.id === food.id);
            if (idx >= 0) {
              const copy = [...prev];
              copy[idx] = food;
              return copy;
            }
            return [food, ...prev];
          });
          break;
        }
        case 'NUTRITION_LOG_UPSERT': {
          const entry = msg.payload as NutritionLogEntry;
          setNutritionLogs((prev) => (prev.some((l) => l.id === entry.id) ? prev : [entry, ...prev]));
          break;
        }
        case 'NUTRITION_LOG_DELETE': {
          const { logId } = msg.payload || {};
          if (logId) {
            setNutritionLogs((prev) => prev.filter((l) => l.id !== logId));
          }
          break;
        }
        case 'NUTRITION_PT_FEEDBACK': {
          const { logId, ptName, feedback, reviewedAt } = msg.payload || {};
          if (logId) {
            setNutritionLogs((prev) =>
              prev.map((l) =>
                l.id === logId
                  ? { ...l, reviewedByPtName: ptName, ptFeedback: feedback, reviewedAt }
                  : l
              )
            );
          }
          break;
        }
        case 'PT_PROFILE_UPSERT': {
          const prof = msg.payload as PtProfileConfig;
          setPtProfiles((prev) => {
            const idx = prev.findIndex(
              (p) => normalizePtCleanName(p.ptName) === normalizePtCleanName(prof.ptName)
            );
            if (idx >= 0) {
              const copy = [...prev];
              copy[idx] = prof;
              return copy;
            }
            return [...prev, prof];
          });
          break;
        }
        case 'PT_SCHEDULE_UPSERT': {
          const sched = msg.payload as PtScheduleEntry;
          setPtSchedules((prev) => {
            const idx = prev.findIndex((s) => s.id === sched.id);
            if (idx >= 0) {
              const copy = [...prev];
              copy[idx] = sched;
              return copy;
            }
            return [sched, ...prev];
          });
          break;
        }
        case 'PT_REVIEW_ADD': {
          const rev = msg.payload as PtReviewEntry;
          setPtReviews((prev) => (prev.some((r) => r.bookingId === rev.bookingId) ? prev : [rev, ...prev]));
          break;
        }
        case 'PT_PAYROLL_UPSERT': {
          const pay = msg.payload as PtPayrollEntry;
          setPtPayrolls((prev) => {
            const idx = prev.findIndex((p) => p.id === pay.id);
            if (idx >= 0) {
              const copy = [...prev];
              copy[idx] = pay;
              return copy;
            }
            return [pay, ...prev];
          });
          break;
        }
        case 'EXERCISE_UPSERT': {
          const ex = msg.payload as ExerciseItem;
          setExercises((prev) => {
            const idx = prev.findIndex((item) => item.id === ex.id);
            if (idx >= 0) {
              const copy = [...prev];
              copy[idx] = ex;
              return copy;
            }
            return [ex, ...prev];
          });
          break;
        }
        case 'WORKOUT_PLAN_UPSERT': {
          const plan = msg.payload as WorkoutPlanEntry;
          setWorkoutPlans((prev) => {
            const cleaned = prev.map((p) =>
              p.memberName.trim().toLowerCase() === plan.memberName.trim().toLowerCase() && p.id !== plan.id
                ? { ...p, status: 'ARCHIVED' as const }
                : p
            );
            const idx = cleaned.findIndex((p) => p.id === plan.id);
            if (idx >= 0) {
              const copy = [...cleaned];
              copy[idx] = plan;
              return copy;
            }
            return [plan, ...cleaned];
          });
          if (isLive) {
            showToast(`HLV ${plan.ptName} vừa giao giáo án "${plan.title}" cho ${plan.memberName}!`, '🏋️ Giáo Án Mới', 'info');
          }
          break;
        }
        case 'WORKOUT_ITEM_TOGGLE': {
          const { planId, itemId } = msg.payload || {};
          if (planId && itemId) {
            setWorkoutPlans((prev) =>
              prev.map((p) =>
                p.id !== planId
                  ? p
                  : {
                      ...p,
                      items: p.items.map((it) =>
                        it.id !== itemId
                          ? it
                          : {
                              ...it,
                              isCompleted: !it.isCompleted,
                              completedAt: !it.isCompleted ? new Date().toISOString() : null,
                            }
                      ),
                    }
              )
            );
          }
          break;
        }
      }
    });

    return () => unsubscribe();
  }, []);

  // Kéo đồng bộ tài khoản & hợp đồng mới nhất từ Cloud Sync (ntfy.sh) dành cho điện thoại lúc đăng nhập
  const handleForceSyncAccounts = async (): Promise<SystemAccount[]> => {
    const msgs = await fetchLatestSyncEvents('all');
    if (!msgs.length) return systemAccounts;

    let mergedAccounts = [...systemAccounts];
    let mergedMemberships = [...memberships];
    let accChanged = false;
    let memChanged = false;

    for (const msg of msgs) {
      if (msg.type === 'ACCOUNT_UPSERT' && msg.payload) {
        const incomingA = msg.payload as SystemAccount;
        const idx = mergedAccounts.findIndex(
          (a) =>
            a.id === incomingA.id ||
            (a.phone === incomingA.phone &&
              (a.name || '').trim().toLowerCase() === (incomingA.name || '').trim().toLowerCase()) ||
            (incomingA.username && a.username && a.username.toLowerCase() === incomingA.username.toLowerCase())
        );
        if (idx >= 0) {
          mergedAccounts[idx] = { ...mergedAccounts[idx], ...incomingA };
        } else {
          mergedAccounts = [incomingA, ...mergedAccounts];
        }
        accChanged = true;
      } else if (msg.type === 'ACCOUNT_TOGGLE' && msg.payload?.accountId) {
        mergedAccounts = mergedAccounts.map((a) =>
          a.id === msg.payload.accountId ? { ...a, status: msg.payload.status } : a
        );
        accChanged = true;
      } else if (msg.type === 'MEMBERSHIP_UPSERT' && msg.payload) {
        const incomingM = msg.payload as Membership;
        const idx = mergedMemberships.findIndex(
          (m) => m.contractCode === incomingM.contractCode || m.id === incomingM.id
        );
        if (idx >= 0) {
          mergedMemberships[idx] = { ...mergedMemberships[idx], ...incomingM };
        } else {
          mergedMemberships = [incomingM, ...mergedMemberships];
        }
        memChanged = true;
      }
    }

    if (accChanged) {
      setSystemAccounts(mergedAccounts);
    }
    if (memChanged) {
      setMemberships(mergedMemberships);
    }
    return mergedAccounts;
  };

  // Xử lý Đăng Nhập Thành Công: Tự động điều hướng tức thì đến URL riêng của từng vai trò
  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    try {
      localStorage.setItem('citygym_current_user', JSON.stringify(user));
    } catch (e) {}

    showToast(`Chào mừng ${user.name} đã quay trở lại hệ thống!`, 'Đăng Nhập Thành Công', 'success');

    if (user.role === 'ADMIN') {
      setCurrentTab('analytics');
      setCurrentRoute('#admin-dashboard');
      window.location.hash = '#admin-dashboard';
    } else if (user.role === 'RECEPTION') {
      setCurrentTab('checkin');
      setCurrentRoute('#reception');
      window.location.hash = '#reception';
    } else if (user.role === 'TRAINER') {
      setCurrentTab('pt_schedule');
      setCurrentRoute('#trainer');
      window.location.hash = '#trainer';
    } else if (user.role === 'MEMBER') {
      setCurrentTab('member_portal');
      setCurrentRoute('#member');
      window.location.hash = '#member';
    }
  };

  // Xử lý Đăng Xuất: Xóa phiên và trở về Landing Page
  const handleLogout = () => {
    setCurrentUser(null);
    try {
      localStorage.removeItem('citygym_current_user');
    } catch (e) {}
    showToast('Bạn đã đăng xuất khỏi hệ thống an toàn.', 'Đăng Xuất', 'info');
    setCurrentRoute('#/');
    window.location.hash = '#/';
  };

  // Đồng bộ tab hợp lệ theo đúng vai trò & route (RBAC Strict Guard)
  useEffect(() => {
    const hash = currentRoute;
    const memberTabs: PortalType[] = ['member_portal', 'member_pt_booking', 'workouts', 'nutrition'];
    const receptionTabs: PortalType[] = ['checkin', 'memberships', 'leads'];
    const trainerTabs: PortalType[] = ['pt_schedule', 'pt_leave', 'pt_workouts', 'pt_nutrition', 'pt_payroll'];
    const adminTabs: PortalType[] = ['analytics', 'users', 'pt_hr', 'catalog', 'checkin', 'memberships', 'leads'];

    if (hash.startsWith('#member')) {
      if (!memberTabs.includes(currentTab)) {
        setCurrentTab('member_portal');
      }
    } else if (hash.startsWith('#reception')) {
      if (!receptionTabs.includes(currentTab)) {
        setCurrentTab('checkin');
      }
    } else if (hash.startsWith('#trainer')) {
      if (!trainerTabs.includes(currentTab)) {
        setCurrentTab('pt_schedule');
      }
    } else if (hash.startsWith('#admin-dashboard') || hash.startsWith('#admin-bi') || hash.startsWith('#dashboard')) {
      if (!adminTabs.includes(currentTab)) {
        setCurrentTab('analytics');
      }
    }
  }, [currentRoute, currentTab]);

  // Xử lý khi khách vãng lai Đăng Ký / Tạo Tài Khoản thành công từ Landing Page
  const handleMemberAuthSuccess = (newUser: User, rawPassword?: string) => {
    setPendingMemberUser(newUser);

    // 1. Thêm vào danh sách tài khoản hệ thống (LOCKED - Chờ Admin kích hoạt sau khi mua gói)
    const newAccount: SystemAccount = {
      id: newUser.id,
      name: newUser.name,
      email: newUser.email,
      phone: newUser.phone,
      role: 'MEMBER',
      status: 'LOCKED',
      createdAt: new Date().toISOString().split('T')[0],
      department: `Đăng ký từ Web (${newUser.age ? newUser.age + ' tuổi' : 'Hội viên mới'})`,
      permissions: [
        'Thẻ QR động 60s & Hồ sơ InBody',
        'Đặt lịch PT 1-1 & Đánh giá sao',
        'Xem & tick hoàn thành Giáo án',
        'AI Food Scanner & Góp ý từ PT',
      ],
      age: newUser.age,
      username: newUser.username,
      password: rawPassword || undefined,
    };

    setSystemAccounts((prev) => {
      const exists = prev.some((a) => a.phone === newUser.phone || (newUser.username && a.username === newUser.username));
      if (exists) return prev;
      return [newAccount, ...prev];
    });
    publishSyncEvent('ACCOUNT_UPSERT', newAccount);

    // 2. Thêm vào Lead CRM để bộ phận tư vấn & Admin nhìn thấy khách hàng vừa đăng ký
    setLeads((prev) => {
      const exists = prev.some((l) => l.phone === newUser.phone);
      if (exists) return prev;
      const newLead: Lead = {
        id: Date.now(),
        ticketCode: 'WEB-' + Math.floor(100000 + Math.random() * 900000),
        fullName: newUser.name,
        phone: newUser.phone,
        email: newUser.email,
        service: 'Đăng ký tài khoản từ Landing Page (Chưa thanh toán)',
        notes: `Tài khoản: @${newUser.username || 'member'} - Tuổi: ${newUser.age || 22}`,
        status: 'NEW',
        date: new Date().toISOString().split('T')[0],
        username: newUser.username,
        age: newUser.age,
      };
      return [newLead, ...prev];
    });

    showToast(
      `Đã tạo tài khoản cho ${newUser.name}. Vui lòng chọn gói tập để hoàn tất!`,
      'Tạo Tài Khoản Thành Công',
      'success'
    );
  };

  // Xử lý khi khách hàng hoàn tất thanh toán gói tập qua VietQR trên Landing Page
  const handlePackagePurchased = (data: {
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
  }) => {
    const ticketCode = data.ticketCode || ('PAY-' + Math.floor(100000 + Math.random() * 900000));

    // 1. Đồng bộ vào CRM Lead ở trạng thái PAID_PENDING_APPROVAL (Chờ Admin duyệt)
    const newLead: Lead = {
      id: Date.now(),
      ticketCode,
      fullName: data.buyerName,
      phone: data.buyerPhone,
      email: `${data.buyerUsername.toLowerCase()}@citygym.vn`,
      service: `${data.package.name} (${data.package.priceStr})`,
      notes: `Đã thanh toán qua VietQR NAPAS247. Gói: ${data.package.name} (Tặng ${data.package.ptSessions} buổi PT). Username: @${data.buyerUsername}`,
      status: 'PAID_PENDING_APPROVAL',
      date: new Date().toISOString().split('T')[0],
      packagePrice: data.package.price,
      packageName: data.package.name,
      username: data.buyerUsername,
      age: data.buyerAge,
      ptSessions: data.package.ptSessions,
      duration: data.package.duration,
    };

    setLeads((prev) => {
      const existingIdx = prev.findIndex((l) => l.phone === data.buyerPhone && l.fullName === data.buyerName);
      if (existingIdx >= 0) {
        const copy = [...prev];
        copy[existingIdx] = { ...copy[existingIdx], ...newLead };
        return copy;
      }
      return [newLead, ...prev];
    });
    publishSyncEvent('LEAD_UPSERT', newLead);

    showToast(
      `Đã nhận giao dịch ${data.package.name}. Đơn hàng đã gửi đến CRM Admin để xác nhận kích hoạt hợp đồng!`,
      'Thanh Toán VietQR Thành Công',
      'success'
    );
  };

  // Xử lý khi Admin hoặc Lễ tân Xác Nhận & Kích Hoạt Hợp Đồng từ CRM (chỉ kích hoạt HĐ, tài khoản do Admin cấp ở tab Cấp TK)
  const handleApprovePaidLead = (lead: Lead) => {
    const durationDays = lead.duration?.includes('365') ? 365 : lead.duration?.includes('180') ? 180 : 30;
    const ptSessions = lead.ptSessions !== undefined ? lead.ptSessions : (lead.packageName?.includes('VIP') ? 20 : lead.packageName?.includes('Pro') ? 5 : 0);
    const assignedPt = ptSessions > 0 ? 'Nguyễn Minh Tuấn (PT)' : undefined;

    // 1. Tạo Hợp đồng hội viên chính thức
    const newM: Membership = {
      id: Date.now(),
      contractCode: 'HD-2026-' + Math.floor(1000 + Math.random() * 9000),
      memberName: lead.fullName,
      memberPhone: lead.phone,
      memberEmail: lead.email || `${lead.username || 'member'}@citygym.vn`,
      packageName: lead.packageName || lead.service || 'CityVIP 12 Tháng',
      packagePrice: lead.packagePrice || 5800000,
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + durationDays * 86400000).toISOString().split('T')[0],
      remainingSessions: ptSessions,
      totalSessions: ptSessions,
      status: 'ACTIVE',
      maxFreezeDays: durationDays > 100 ? 60 : durationDays > 30 ? 30 : 0,
      frozenDaysUsed: 0,
      assignedPtName: assignedPt,
    };
    setMemberships((prev) => [newM, ...prev]);

    // 2. Tự động lên lịch 1 buổi PT đầu tiên nếu có buổi PT
    if (ptSessions > 0) {
      const newBooking: PtBooking = {
        id: Date.now() + 2,
        memberName: lead.fullName,
        memberPhone: lead.phone,
        trainerName: 'Nguyễn Minh Tuấn (PT)',
        date: 'Hôm nay',
        time: '19:15 - 20:15 (Buổi 1)',
        status: 'SCHEDULED',
        goal: `Kèm 1-1 (${newM.packageName})`,
      };
      setPtBookings((prev) => [newBooking, ...prev]);
    }

    // 3. Cập nhật Lead thành CONVERTED & đưa vào hàng chờ Chờ Admin Cấp TK bên tab Cấp Tài Khoản
    setLeads((prev) =>
      prev.map((l) => (l.id === lead.id ? { ...l, status: 'CONVERTED' } : l))
    );
    publishSyncEvent('MEMBERSHIP_UPSERT', newM);
    publishSyncEvent('LEAD_STATUS', { ticketCode: lead.ticketCode, status: 'CONVERTED' });

    const alreadyHasAcc = systemAccounts.some(
      (a) => a.name.trim().toLowerCase() === lead.fullName.trim().toLowerCase() && a.phone === lead.phone
    );
    if (!alreadyHasAcc) {
      const pendingAcc: SystemAccount = {
        id: Date.now() + 3,
        name: lead.fullName,
        email: `${(lead.username || lead.phone).toLowerCase()}@citygym.vn`,
        phone: lead.phone,
        role: 'MEMBER',
        status: 'LOCKED',
        createdAt: new Date().toISOString().split('T')[0],
        department: `Chờ Admin Cấp TK (${newM.packageName})`,
        permissions: [
          'Mã QR thẻ tập động 60s',
          'Đặt lịch tập 1-1 với PT',
          'Xem hồ sơ InBody cá nhân',
          'AI Food Scanner & Thực đơn',
        ],
        age: lead.age,
        username: lead.username || lead.phone,
      };
      setSystemAccounts((prev) => [pendingAcc, ...prev]);
      publishSyncEvent('ACCOUNT_UPSERT', pendingAcc);
    }

    showToast(
      `Đã kích hoạt hợp đồng ${newM.contractCode} (${newM.packageName}). Vào tab "Cấp Tài Khoản" để cấp TK & gửi Zalo cho ${lead.fullName}!`,
      '✅ Đã Kích Hoạt Hợp Đồng',
      'success'
    );
  };

  // Toggle trạng thái tài khoản trong RBAC (Cấp TK & Gửi Zalo / Mở khóa / Tạm khóa)
  const handleToggleAccountStatus = (accountId: number) => {
    const target = systemAccounts.find((a) => a.id === accountId);
    if (!target) return;
    if (target.role === 'ADMIN') {
      showToast('Không thể khóa tài khoản Quản trị viên cấp cao (Admin)!', 'Thao Tác Bị Từ Chối', 'error');
      return;
    }
    const nextStatus = target.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE';
    
    // 1. Cập nhật systemAccounts
    const existingContract = memberships.find(
      (m) =>
        m.memberName.trim().toLowerCase() === target.name.trim().toLowerCase() &&
        m.memberPhone === target.phone
    ) || memberships.find((m) => m.memberPhone === target.phone);

    const relatedLead = leads.find(
      (l) => l.fullName.trim().toLowerCase() === target.name.trim().toLowerCase() && l.phone === target.phone
    );
    const pkgName =
      existingContract?.packageName ||
      relatedLead?.packageName ||
      (target.department.includes('VIP')
        ? 'CityVIP 12 Tháng'
        : target.department.includes('Pro')
        ? 'CityPro 6 Tháng'
        : 'CityBasic 1 Tháng');

    const updatedAcc: SystemAccount = {
      ...target,
      status: nextStatus,
      department:
        nextStatus === 'ACTIVE' && target.role === 'MEMBER'
          ? `Hội Viên Chính Thức (${pkgName})`
          : target.department,
    };

    setSystemAccounts((prev) => prev.map((a) => (a.id === accountId ? updatedAcc : a)));
    publishSyncEvent('ACCOUNT_UPSERT', updatedAcc);

    // 2. NẾU CẤP / KÍCH HOẠT TÀI KHOẢN HỘI VIÊN (ACTIVE):
    if (nextStatus === 'ACTIVE' && target.role === 'MEMBER') {
      const ptSessions = existingContract?.remainingSessions ?? (pkgName.includes('VIP') ? 20 : pkgName.includes('Pro') ? 5 : 0);
      const pkgPrice = existingContract?.packagePrice ?? (pkgName.includes('VIP') ? 5800000 : pkgName.includes('Pro') ? 3200000 : 650000);
      const durationDays = pkgName.includes('12') ? 365 : pkgName.includes('6') ? 180 : 30;

      let finalContract = existingContract;
      if (!finalContract) {
        finalContract = {
          id: Date.now(),
          contractCode: 'HD-2026-' + Math.floor(1000 + Math.random() * 9000),
          memberName: target.name,
          memberPhone: target.phone,
          memberEmail: target.email,
          packageName: pkgName,
          packagePrice: pkgPrice,
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date(Date.now() + durationDays * 86400000).toISOString().split('T')[0],
          remainingSessions: ptSessions,
          totalSessions: ptSessions,
          status: 'ACTIVE',
          maxFreezeDays: durationDays > 100 ? 60 : durationDays > 30 ? 30 : 0,
          frozenDaysUsed: 0,
          assignedPtName: ptSessions > 0 ? 'Nguyễn Minh Tuấn (PT)' : undefined,
        };
        setMemberships((prev) => [finalContract!, ...prev]);
        publishSyncEvent('MEMBERSHIP_UPSERT', finalContract);
      }

      // Gửi Zalo ZNS kèm Tên đăng nhập, Mật khẩu & Mã QR Check-in chuẩn theo gói của hội viên!
      setApprovalZaloMessage({
        id: 'ZNS-ACC-' + Date.now(),
        recipientName: target.name,
        recipientPhone: target.phone,
        templateType: 'ACCOUNT_CREDENTIALS',
        ticketCode: finalContract.contractCode,
        contractCode: finalContract.contractCode,
        branchName: 'CITYGYM STU Campus (180 Cao Lỗ, Q8)',
        sentAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        status: 'DELIVERED',
        username: target.username || target.phone,
        password: '123456',
        customData: {
          packageName: finalContract.packageName,
          price: finalContract.packagePrice.toLocaleString('vi-VN') + ' đ',
          endDate: finalContract.endDate,
          remainingSessions: String(finalContract.remainingSessions),
        },
      });
      setShowApprovalZaloModal(true);

      showToast(
        `Đã cấp tài khoản (${finalContract.packageName}) & gửi Zalo QR Check-in cho ${target.name}!`,
        '⚡ Đã Cấp TK & Gửi Zalo',
        'success'
      );
      return;
    }

    if (nextStatus === 'ACTIVE') {
      showToast(`Đã kích hoạt tài khoản của ${target.name}!`, 'Kích Hoạt Tài Khoản', 'success');
    } else {
      showToast(`Đã tạm khóa tài khoản của ${target.name}!`, 'Tạm Khóa Tài Khoản', 'warning');
    }
  };

  const handleIssueMemberAccount = (accountId: number, customUsername: string, customPassword: string) => {
    const target = systemAccounts.find((a) => a.id === accountId);
    if (!target) return;

    const targetNameLower = (target.name || '').trim().toLowerCase();
    const existingContract =
      memberships.find(
        (m) =>
          m.memberPhone === target.phone &&
          ((m.memberName || '').trim().toLowerCase() === targetNameLower || !targetNameLower)
      ) || memberships.find((m) => m.memberPhone === target.phone);

    const relatedLead = leads.find(
      (l) => l.phone === target.phone && (l.fullName || '').trim().toLowerCase() === targetNameLower
    );

    const deptStr = target.department || '';
    const pkgName =
      existingContract?.packageName ||
      relatedLead?.packageName ||
      (deptStr.includes('VIP')
        ? 'CityVIP 12 Tháng'
        : deptStr.includes('Pro')
        ? 'CityPro 6 Tháng'
        : 'CityBasic 1 Tháng');

    const cleanUsername = customUsername.trim() || target.phone;
    const cleanPassword = customPassword.trim() || '123456';

    const updatedAcc: SystemAccount & { password?: string } = {
      ...target,
      username: cleanUsername,
      password: cleanPassword,
      status: 'ACTIVE',
      department: `Hội Viên Chính Thức (${pkgName})`,
    };

    setSystemAccounts((prev) => prev.map((a) => (a.id === accountId ? updatedAcc : a)));
    publishSyncEvent('ACCOUNT_UPSERT', updatedAcc);

    const ptSessions = existingContract?.remainingSessions ?? (pkgName.includes('VIP') ? 20 : pkgName.includes('Pro') ? 5 : 0);
    const pkgPrice = existingContract?.packagePrice ?? (pkgName.includes('VIP') ? 5800000 : pkgName.includes('Pro') ? 3200000 : 650000);
    const durationDays = pkgName.includes('12') ? 365 : pkgName.includes('6') ? 180 : 30;

    let finalContract = existingContract;
    if (!finalContract) {
      finalContract = {
        id: Date.now(),
        contractCode: 'HD-2026-' + Math.floor(1000 + Math.random() * 9000),
        memberName: target.name,
        memberPhone: target.phone,
        memberEmail: target.email,
        packageName: pkgName,
        packagePrice: pkgPrice,
        startDate: new Date().toISOString().split('T')[0],
        endDate: new Date(Date.now() + durationDays * 86400000).toISOString().split('T')[0],
        remainingSessions: ptSessions,
        totalSessions: ptSessions,
        status: 'ACTIVE',
        maxFreezeDays: durationDays > 100 ? 60 : durationDays > 30 ? 30 : 0,
        frozenDaysUsed: 0,
        assignedPtName: ptSessions > 0 ? 'Nguyễn Minh Tuấn (PT)' : undefined,
      };
      setMemberships((prev) => [finalContract!, ...prev]);
      publishSyncEvent('MEMBERSHIP_UPSERT', finalContract);
    }

    setApprovalZaloMessage({
      id: 'ZNS-ACC-' + Date.now(),
      recipientName: target.name,
      recipientPhone: target.phone,
      templateType: 'ACCOUNT_CREDENTIALS',
      ticketCode: finalContract.contractCode,
      contractCode: finalContract.contractCode,
      branchName: 'CITYGYM STU Campus (180 Cao Lỗ, Q8)',
      sentAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      status: 'DELIVERED',
      username: cleanUsername,
      password: cleanPassword,
      customData: {
        packageName: finalContract.packageName,
        price: (finalContract.packagePrice || 0).toLocaleString('vi-VN') + ' đ',
        endDate: finalContract.endDate,
        remainingSessions: String(finalContract.remainingSessions ?? 0),
      },
    });
    setShowApprovalZaloModal(true);

    showToast(
      `Đã cấp tài khoản (${cleanUsername}) & gửi Zalo QR Check-in cho ${target.name}!`,
      '⚡ Đã Cấp TK & Gửi Zalo',
      'success'
    );
  };

  const handleAccountCreated = (newAcc: SystemAccount, rawPassword?: string) => {
    const accWithPass: SystemAccount & { password?: string } = {
      ...newAcc,
      password: rawPassword || 'CityGym@2026',
    };
    setSystemAccounts((prev) => [accWithPass, ...prev]);
    publishSyncEvent('ACCOUNT_UPSERT', accWithPass);

    if (newAcc.role === 'MEMBER') {
      // Nếu hội viên đã có hợp đồng kích hoạt từ CRM / Hợp đồng thì dùng chính hợp đồng đó để gửi QR chuẩn xác
      const existingM = memberships.find(
        (m) =>
          m.memberName.trim().toLowerCase() === newAcc.name.trim().toLowerCase() &&
          m.memberPhone === newAcc.phone
      );

      let targetM = existingM;
      if (!targetM) {
        const isPro = newAcc.department.includes('Pro');
        const isBasic = newAcc.department.includes('Basic');
        const pkgName = isPro ? 'CityPro 6 Tháng' : isBasic ? 'CityBasic 1 Tháng' : 'CityVIP 12 Tháng';
        const pkgPrice = isPro ? 3200000 : isBasic ? 650000 : 5800000;
        const durationDays = isPro ? 180 : isBasic ? 30 : 365;
        const ptSessions = isPro ? 5 : isBasic ? 0 : 20;

        targetM = {
          id: Date.now() + 2,
          contractCode: 'HD-2026-' + Math.floor(1000 + Math.random() * 9000),
          memberName: newAcc.name,
          memberPhone: newAcc.phone,
          memberEmail: newAcc.email,
          packageName: pkgName,
          packagePrice: pkgPrice,
          startDate: new Date().toISOString().split('T')[0],
          endDate: new Date(Date.now() + durationDays * 86400000).toISOString().split('T')[0],
          remainingSessions: ptSessions,
          totalSessions: ptSessions,
          status: 'ACTIVE',
          maxFreezeDays: durationDays > 100 ? 60 : durationDays > 30 ? 30 : 0,
          frozenDaysUsed: 0,
          assignedPtName: ptSessions > 0 ? 'Nguyễn Minh Tuấn (PT)' : undefined,
        };
        setMemberships((prev) => [targetM!, ...prev]);
        publishSyncEvent('MEMBERSHIP_UPSERT', targetM);
      }

      // Mở Zalo ZNS gửi thông tin đăng nhập & mã QR Check-in đúng với gói hội viên
      setApprovalZaloMessage({
        id: 'ZNS-ACC-' + Date.now(),
        recipientName: newAcc.name,
        recipientPhone: newAcc.phone,
        templateType: 'ACCOUNT_CREDENTIALS',
        ticketCode: targetM.contractCode,
        contractCode: targetM.contractCode,
        branchName: 'CITYGYM STU Campus (180 Cao Lỗ, Q8)',
        sentAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        status: 'DELIVERED',
        username: newAcc.username || newAcc.phone,
        password: rawPassword || 'CityGym@2026',
        customData: {
          packageName: targetM.packageName,
          price: targetM.packagePrice.toLocaleString('vi-VN') + ' đ',
          endDate: targetM.endDate,
          remainingSessions: String(targetM.remainingSessions),
        },
      });
      setShowApprovalZaloModal(true);
      showToast(`Đã cấp TK Hội Viên (${targetM.packageName}) & gửi QR Check-in qua Zalo cho ${newAcc.name}!`, 'Cấp Tài Khoản & Gửi Zalo', 'success');
    } else {
      showToast(`Đã tạo tài khoản ${newAcc.name} (${newAcc.role}) thành công!`, 'Tạo Tài Khoản', 'success');
    }
  };

  const handleRegisterTrial = (newLead: Lead) => {
    setLeads((prev) => {
      if (prev.some((l) => l.ticketCode === newLead.ticketCode)) return prev;
      return [newLead, ...prev];
    });
    publishSyncEvent('LEAD_UPSERT', newLead);
    showToast(`Đăng ký vé tập thử thành công! Mã vé: ${newLead.ticketCode}`, 'Đăng Ký Tập Thử', 'success');
  };

  const handleCheckinSuccess = (log: CheckInLog) => {
    setCheckinLogs((prev) => [log, ...prev]);
    publishSyncEvent('CHECKIN_ADD', log);
    if (isAdminOrReceptionViewRef.current) {
      if (log.status === 'SUCCESS') {
        showToast(`Check-in thành công: ${log.name} (${log.note})`, 'Cửa Khẩu Check-in', 'success');
      } else {
        showToast(`Từ chối check-in: ${log.name} (${log.note})`, 'Cảnh Báo Check-in', 'error');
      }
    }
  };

  const handleUpdateLeadStatus = (ticketCode: string, status: any) => {
    setLeads((prev) =>
      prev.map((l) => (l.ticketCode.toUpperCase() === ticketCode.toUpperCase() ? { ...l, status } : l))
    );
    publishSyncEvent('LEAD_STATUS', { ticketCode, status });
  };

  const handleConvertLead = (leadId: number) => {
    setLeads((prev) => prev.map((l) => (l.id === leadId ? { ...l, status: 'CONVERTED' } : l)));
    publishSyncEvent('LEAD_CONVERT', { leadId });
  };

  const handleSyncMembershipFromQr = (syncedM: Membership) => {
    setMemberships((prev) => {
      if (prev.some((m) => m.contractCode === syncedM.contractCode)) return prev;
      return [syncedM, ...prev];
    });
  };

  const handleAddMembership = (newM: Membership) => {
    setMemberships((prev) => {
      if (prev.some((m) => m.contractCode === newM.contractCode)) return prev;
      return [newM, ...prev];
    });
    publishSyncEvent('MEMBERSHIP_UPSERT', newM);

    showToast(`Đã lập và kích hoạt hợp đồng ${newM.contractCode} (${newM.packageName}) cho ${newM.memberName}!`, '✅ Kích Hoạt Hợp Đồng', 'success');

    const alreadyHasAcc = systemAccounts.some(
      (a) => a.name.trim().toLowerCase() === newM.memberName.trim().toLowerCase() && a.phone === newM.memberPhone
    );
    if (!alreadyHasAcc) {
      const pendingAcc: SystemAccount = {
        id: Date.now() + 7,
        name: newM.memberName,
        email: newM.memberEmail || `${newM.memberPhone}@citygym.vn`,
        phone: newM.memberPhone,
        role: 'MEMBER',
        status: 'LOCKED',
        createdAt: new Date().toISOString().split('T')[0],
        department: `Chờ Admin Cấp TK (${newM.packageName})`,
        permissions: [
          'Mã QR thẻ tập động 60s',
          'Đặt lịch tập 1-1 với PT',
          'Xem hồ sơ InBody cá nhân',
          'AI Food Scanner & Thực đơn',
        ],
        username: newM.memberPhone,
      };
      setSystemAccounts((prev) => [pendingAcc, ...prev]);
      publishSyncEvent('ACCOUNT_UPSERT', pendingAcc);
    }
    if (newM.remainingSessions > 0 && newM.assignedPtName) {
      const newBooking: PtBooking = {
        id: Date.now() + 10,
        memberName: newM.memberName,
        memberPhone: newM.memberPhone,
        trainerName: newM.assignedPtName,
        date: 'Hôm nay',
        time: '19:15 - 20:15 (Buổi 1)',
        status: 'SCHEDULED',
        goal: `Kèm 1-1 (${newM.packageName})`,
      };
      setPtBookings((prev) => [newBooking, ...prev]);
      publishSyncEvent('BOOKING_ADD', newBooking);
    }
  };

  const handleUpdateMembership = (updated: Membership) => {
    setMemberships((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
    publishSyncEvent('MEMBERSHIP_UPSERT', updated);
    if (updated.status === 'ARCHIVED') {
      showToast(`Đã lưu trữ hợp đồng ${updated.contractCode} (${updated.memberName}) vào dữ liệu lịch sử!`, '🗄️ Đã Lưu Trữ Hợp Đồng', 'info');
    } else {
      showToast(`Đã cập nhật hợp đồng ${updated.contractCode}!`, 'Cập Nhật Hợp Đồng', 'info');
    }
  };

  const handleSendRenewalNotice = (m: Membership, daysLeft: number) => {
    const notice: RenewalNotice = {
      id: Date.now(),
      contractCode: m.contractCode,
      memberName: m.memberName,
      memberPhone: m.memberPhone,
      packageName: m.packageName,
      endDate: m.endDate,
      daysLeft,
      message:
        daysLeft <= 0
          ? `Hợp đồng ${m.contractCode} (${m.packageName}) đã hết hạn ngày ${m.endDate}. Vui lòng gia hạn để tiếp tục tập luyện 24/7!`
          : `Hợp đồng ${m.contractCode} (${m.packageName}) của bạn chỉ còn ${daysLeft} ngày (hết hạn ${m.endDate}). Hãy gia hạn sớm để nhận ưu đãi hội viên cũ!`,
      sentAt: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };

    setRenewalNotices((prev) => [notice, ...prev]);
    publishSyncEvent('RENEWAL_NOTICE_ADD', notice);

    setApprovalZaloMessage({
      id: 'ZNS-RENEW-' + Date.now(),
      recipientName: m.memberName,
      recipientPhone: m.memberPhone,
      templateType: 'RENEWAL_REMINDER',
      contractCode: m.contractCode,
      branchName: 'CITYGYM STU Campus (180 Cao Lỗ, Q8)',
      sentAt: notice.sentAt,
      status: 'DELIVERED',
      customData: {
        packageName: m.packageName,
        endDate: m.endDate,
        daysLeft: String(daysLeft),
      },
    });
    setShowApprovalZaloModal(true);

    showToast(
      `Đã gửi thông báo gia hạn qua App Hội Viên & Zalo ZNS đến ${m.memberName} (${m.memberPhone})!`,
      '🔔 Đã Gửi Thông Báo Gia Hạn',
      'success'
    );
  };

  const handleBookPtSession = (newBooking: PtBooking) => {
    const todayIso = new Date().toISOString().split('T')[0];
    const normDate = (d: string) => (!d || d.trim().toLowerCase() === 'hôm nay' ? todayIso : d.trim());
    const normSlot = (t: string) => {
      const m = (t || '').match(/\d{2}:\d{2}\s*-\s*\d{2}:\d{2}/);
      return m ? m[0].replace(/\s*-\s*/, ' - ') : (t || '').trim();
    };
    const newCleanPt = normalizePtCleanName(newBooking.trainerName);
    const newDate = normDate(newBooking.date);
    const newSlot = normSlot(newBooking.time);

    const hasConflict = ptBookings.some((b) => {
      if (b.status !== 'PENDING_CONFIRM' && b.status !== 'CONFIRMED' && b.status !== 'SCHEDULED') return false;
      return (
        normalizePtCleanName(b.trainerName) === newCleanPt &&
        normDate(b.date) === newDate &&
        normSlot(b.time) === newSlot
      );
    });

    if (hasConflict) {
      showToast(
        `409 Conflict: HLV ${newBooking.trainerName} đã kín khung giờ ${newSlot} ngày ${newDate}. Vui lòng chọn giờ trống khác!`,
        '⛔ Trùng Lịch Tập PT',
        'error'
      );
      return;
    }

    const normalizedBooking: PtBooking = { ...newBooking, date: newDate, time: newSlot };
    setPtBookings((prev) => [normalizedBooking, ...prev]);
    publishSyncEvent('BOOKING_ADD', normalizedBooking);
    showToast(
      `Đặt lịch tập 1-1 với ${normalizedBooking.trainerName} lúc ${normalizedBooking.time} (${normalizedBooking.date}) thành công!`,
      'Đặt Lịch Huấn Luyện Viên',
      'success'
    );
  };

  const handleConfirmBooking = (bookingId: number) => {
    const booking = ptBookings.find((b) => b.id === bookingId);
    setPtBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'CONFIRMED' } : b))
    );
    publishSyncEvent('BOOKING_CONFIRM', { bookingId });
    if (booking) {
      showToast(
        `Đã xác nhận lịch tập cho ${booking.memberName} (${booking.time} - ${booking.date})!`,
        '✅ Đã Xác Nhận Lịch Tập',
        'success'
      );
    }
  };

  const handleCompleteBooking = (bookingId: number) => {
    const booking = ptBookings.find((b) => b.id === bookingId);
    setPtBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'COMPLETED' } : b))
    );
    publishSyncEvent('BOOKING_COMPLETE', { bookingId });
    if (booking) {
      setMemberships((prev) =>
        prev.map((m) => {
          const isMatch = m.memberName.trim().toLowerCase() === booking.memberName.trim().toLowerCase();
          if (!isMatch) return m;
          const updated = { ...m, remainingSessions: Math.max(0, m.remainingSessions - 1) };
          publishSyncEvent('MEMBERSHIP_UPSERT', updated);
          return updated;
        })
      );
      showToast(
        `Đã hoàn thành buổi tập & trừ 1 buổi cho ${booking.memberName} (+150.000đ hoa hồng)!`,
        'Hoàn Thành & Trừ Buổi PT',
        'success'
      );
    }
  };

  const handleAddCoachNote = (note: CoachNote) => {
    setCoachNotes((prev) => [note, ...prev]);
    publishSyncEvent('COACH_NOTE_ADD', note);
    showToast(`Đã gửi ghi chú cho hội viên ${note.memberName} & đồng bộ Realtime!`, '📝 Đã Gửi Ghi Chú', 'success');
  };

  // UC-06: Hủy lịch hẹn PT (Trước >= 2h: CANCELLED_ON_TIME không mất buổi; Sát giờ < 2h: CANCELLED_LATE trừ 1 buổi)
  const handleCancelBooking = (bookingId: number) => {
    const booking = ptBookings.find((b) => b.id === bookingId);
    if (!booking) return;

    const todayIso = new Date().toISOString().split('T')[0];
    const datePart = booking.date === 'Hôm nay' ? todayIso : booking.date;
    const startClock = (booking.time || '18:00').split('-')[0].trim();
    const [hStr, mStr] = startClock.split(':');
    const sessionStart = new Date(`${datePart}T00:00:00`);
    sessionStart.setHours(parseInt(hStr || '18'), parseInt(mStr || '0'), 0, 0);

    const hoursUntil = (sessionStart.getTime() - Date.now()) / 3600000;
    const isOnTime = hoursUntil >= 2;
    const nextStatus = isOnTime ? 'CANCELLED_ON_TIME' : 'CANCELLED_LATE';

    setPtBookings((prev) => prev.map((b) => (b.id === bookingId ? { ...b, status: nextStatus } : b)));
    publishSyncEvent('BOOKING_CANCEL', { bookingId, status: nextStatus });

    if (!isOnTime) {
      setMemberships((prev) =>
        prev.map((m) => {
          const isMatch = m.memberName.trim().toLowerCase() === booking.memberName.trim().toLowerCase();
          if (!isMatch) return m;
          const updated = { ...m, remainingSessions: Math.max(0, m.remainingSessions - 1) };
          publishSyncEvent('MEMBERSHIP_UPSERT', updated);
          return updated;
        })
      );
      showToast(
        'Hủy lịch sát giờ (< 02 tiếng trước buổi tập): Ghi nhận CANCELLED_LATE và trừ 01 buổi PT.',
        '⚠️ Hủy Lịch Trễ (< 02 Giờ)',
        'warning'
      );
    } else {
      showToast(
        'Đã hủy lịch trước 02 tiếng quy định (CANCELLED_ON_TIME) — Số buổi PT của bạn được giữ nguyên!',
        '✅ Đã Hủy Lịch Đúng Hạn',
        'info'
      );
    }
  };

  // ==================== HANDLERS 5 BẢNG MỚI v4_CHUAN_DEV ====================
  const handleSavePackage = (pkg: GymPackage) => {
    setGymPackages((prev) => {
      const idx = prev.findIndex((p) => p.id === pkg.id || p.code === pkg.code);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = pkg;
        return copy;
      }
      return [...prev, pkg];
    });
    publishSyncEvent('PACKAGE_UPSERT', pkg);
  };

  const handleSaveFoodItem = (food: StandardFoodItem) => {
    setFoodItems((prev) => {
      const idx = prev.findIndex((f) => f.id === food.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = food;
        return copy;
      }
      return [food, ...prev];
    });
    publishSyncEvent('FOOD_UPSERT', food);
  };

  const handleAddNutritionLog = (entry: NutritionLogEntry) => {
    setNutritionLogs((prev) => [entry, ...prev]);
    publishSyncEvent('NUTRITION_LOG_UPSERT', entry);
    showToast(`Đã ghi nhận "${entry.foodName}" (${entry.calories} kcal) vào nhật ký!`, '🥗 Nhật Ký Dinh Dưỡng', 'success');
  };

  const handleDeleteNutritionLog = (logId: number) => {
    setNutritionLogs((prev) => prev.filter((l) => l.id !== logId));
    publishSyncEvent('NUTRITION_LOG_DELETE', { logId });
  };

  // UC-11 Bước 8 & Kịch bản 21: PT góp ý dinh dưỡng trên nutrition_logs
  const handlePtNutritionFeedback = (logId: number, ptName: string, feedback: string) => {
    const reviewedAt = new Date().toISOString();
    setNutritionLogs((prev) =>
      prev.map((l) =>
        l.id === logId ? { ...l, reviewedByPtName: ptName, ptFeedback: feedback, reviewedAt } : l
      )
    );
    publishSyncEvent('NUTRITION_PT_FEEDBACK', { logId, ptName, feedback, reviewedAt });
    showToast('Đã lưu góp ý khẩu phần dinh dưỡng đồng bộ sang Cổng Hội Viên!', '💪 Góp Ý Dinh Dưỡng PT', 'success');
  };

  // UC-13, UC-14, UC-15: Handlers Quản trị Nhân sự PT (pt_profiles, pt_schedules, pt_reviews, pt_payrolls)
  const handleSavePtProfile = (profile: PtProfileConfig) => {
    setPtProfiles((prev) => {
      const idx = prev.findIndex(
        (p) => normalizePtCleanName(p.ptName) === normalizePtCleanName(profile.ptName)
      );
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = profile;
        return copy;
      }
      return [...prev, profile];
    });
    publishSyncEvent('PT_PROFILE_UPSERT', profile);
  };

  const handleSavePtSchedule = (schedule: PtScheduleEntry) => {
    setPtSchedules((prev) => {
      const idx = prev.findIndex((s) => s.id === schedule.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = schedule;
        return copy;
      }
      return [schedule, ...prev];
    });
    publishSyncEvent('PT_SCHEDULE_UPSERT', schedule);
  };

  const handleSubmitPtReview = (review: PtReviewEntry) => {
    if (ptReviews.some((r) => r.bookingId === review.bookingId)) {
      showToast('Buổi tập này đã được đánh giá trước đó (409 Conflict)!', 'Chặn Đánh Giá Trùng', 'warning');
      return;
    }
    const nextReviews = [review, ...ptReviews];
    setPtReviews(nextReviews);
    publishSyncEvent('PT_REVIEW_ADD', review);

    // Tự động tính lại rating_avg và total_reviews trên pt_profiles (UC-14 & Kịch bản 22)
    const cleanPt = normalizePtCleanName(review.ptName);
    const ptAllReviews = nextReviews.filter((r) => normalizePtCleanName(r.ptName) === cleanPt);
    const avg =
      ptAllReviews.length > 0
        ? Number((ptAllReviews.reduce((s, r) => s + r.rating, 0) / ptAllReviews.length).toFixed(2))
        : 5.0;

    setPtProfiles((prev) =>
      prev.map((p) => {
        if (normalizePtCleanName(p.ptName) !== cleanPt) return p;
        const updatedProfile = { ...p, ratingAvg: avg, totalReviews: ptAllReviews.length };
        publishSyncEvent('PT_PROFILE_UPSERT', updatedProfile);
        return updatedProfile;
      })
    );

    showToast(
      `Cảm ơn đánh giá ${review.rating}★! Điểm trung bình của ${review.ptName} đã cập nhật thành ${avg}/5.`,
      '⭐ Đã Lưu Đánh Giá PT',
      'success'
    );
  };

  const handleSavePtPayroll = (payroll: PtPayrollEntry) => {
    setPtPayrolls((prev) => {
      const idx = prev.findIndex((p) => p.id === payroll.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = payroll;
        return copy;
      }
      return [payroll, ...prev];
    });
    publishSyncEvent('PT_PAYROLL_UPSERT', payroll);
  };

  const handleSaveExercise = (ex: ExerciseItem) => {
    setExercises((prev) => {
      const idx = prev.findIndex((item) => item.id === ex.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = ex;
        return copy;
      }
      return [ex, ...prev];
    });
    publishSyncEvent('EXERCISE_UPSERT', ex);
  };

  const handleResetGithubExercises = (seedList: ExerciseItem[]) => {
    setExercises((prev) => {
      const map = new Map<string, ExerciseItem>();
      prev.forEach((p) => map.set(p.externalId || String(p.id), p));
      seedList.forEach((s) => map.set(s.externalId || String(s.id), s));
      return Array.from(map.values());
    });
  };

  const handleSaveWorkoutPlan = (plan: WorkoutPlanEntry) => {
    setWorkoutPlans((prev) => {
      const archivedOld = prev.map((p) =>
        p.memberName.trim().toLowerCase() === plan.memberName.trim().toLowerCase() &&
        p.id !== plan.id
          ? { ...p, status: 'ARCHIVED' as const }
          : p
      );
      const idx = archivedOld.findIndex((p) => p.id === plan.id);
      if (idx >= 0) {
        const copy = [...archivedOld];
        copy[idx] = plan;
        return copy;
      }
      return [plan, ...archivedOld];
    });
    publishSyncEvent('WORKOUT_PLAN_UPSERT', plan);
    showToast(`Đã lưu & giao giáo án "${plan.title}" đồng bộ sang Cổng Hội Viên!`, '🏋️ Đã Giao Giáo Án', 'success');
  };

  const handleToggleWorkoutItem = (planId: number, itemId: number) => {
    setWorkoutPlans((prev) =>
      prev.map((p) =>
        p.id !== planId
          ? p
          : {
              ...p,
              items: p.items.map((it) =>
                it.id !== itemId
                  ? it
                  : {
                      ...it,
                      isCompleted: !it.isCompleted,
                      completedAt: !it.isCompleted ? new Date().toISOString() : null,
                    }
              ),
            }
      )
    );
    publishSyncEvent('WORKOUT_ITEM_TOGGLE', { planId, itemId });
  };

  // Dữ liệu hội viên phục vụ hiển thị thẻ Cổng Hội Viên (Ưu tiên khớp theo Tên trước, sau đó SĐT)
  const currentMemberData: Membership =
    (currentUser &&
      memberships.find((m) => m.memberName.trim().toLowerCase() === currentUser.name.trim().toLowerCase())) ||
    (currentUser && memberships.find((m) => m.memberPhone === currentUser.phone)) || {
      id: currentUser ? currentUser.id : Date.now(),
      contractCode: 'HD-2026-MEMBER',
      memberName: currentUser ? currentUser.name : (pendingMemberUser?.name || 'Hội Viên Mới'),
      memberPhone: currentUser ? currentUser.phone : (pendingMemberUser?.phone || '0901234567'),
      packageName: 'CityBasic 1 Tháng',
      packagePrice: 650000,
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      remainingSessions: 0,
      totalSessions: 0,
      status: 'ACTIVE',
      maxFreezeDays: 0,
      frozenDaysUsed: 0,
    };

  // ==================== ĐỊNH TUYẾN URL HASH BẢO MẬT DOANH NGHIỆP ====================
  const isAuthAdminRoute = 
    currentRoute === '#admin' || 
    currentRoute === '#quan-tri' || 
    currentRoute === '#login' || 
    currentRoute === '#admin-portal';

  const isMemberRoute = currentRoute.startsWith('#member');
  const isReceptionRoute = currentRoute.startsWith('#reception');
  const isTrainerRoute = currentRoute.startsWith('#trainer');
  const isAdminDashboardRoute = 
    currentRoute.startsWith('#admin-dashboard') || 
    currentRoute.startsWith('#admin-bi') || 
    currentRoute.startsWith('#dashboard');

  return (
    <>
      {/* ==================== 1. CỔNG ĐĂNG NHẬP QUẢN TRỊ BẢO MẬT (#admin) ==================== */}
      {isAuthAdminRoute ? (
        <div className="min-h-screen bg-slate-950 flex flex-col font-sans">
          <AdminLoginPage
            onLoginSuccess={handleLoginSuccess}
            onGoHome={() => { setCurrentRoute('#/'); window.location.hash = '#/'; }}
            accounts={systemAccounts}
            onForceSyncAccounts={handleForceSyncAccounts}
          />
          <CityAICoachModal
            memberName={currentUser ? currentUser.name : 'Quản Trị Viên'}
            memberWeight={68.2}
            memberBmr={1675}
            memberBmi={23.1}
          />
        </div>
      ) : isMemberRoute ? (
        /* ==================== 2. CỔNG HỘI VIÊN RIÊNG BIỆT (#member) ==================== */
        (() => {
          const authorizedUser = currentUser && currentUser.role === 'MEMBER'
            ? currentUser
            : (pendingMemberUser && isPendingMemberActive && !currentUser)
            ? {
                ...pendingMemberUser,
                role: 'MEMBER' as UserRole,
              }
            : null;

          if (!authorizedUser) {
            if (currentUser?.role === 'ADMIN') {
              window.location.hash = '#admin-dashboard';
              return null;
            }
            if (currentUser?.role === 'RECEPTION') {
              window.location.hash = '#reception';
              return null;
            }
            if (currentUser?.role === 'TRAINER') {
              window.location.hash = '#trainer';
              return null;
            }
            return (
              <div className="min-h-screen bg-slate-950 flex flex-col font-sans">
                <AdminLoginPage
                  onLoginSuccess={handleLoginSuccess}
                  onGoHome={() => { setCurrentRoute('#/'); window.location.hash = '#/'; }}
                  accounts={systemAccounts}
                  onForceSyncAccounts={handleForceSyncAccounts}
                />
              </div>
            );
          }

          return (
            <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
              <DashboardLayout
                currentUser={authorizedUser}
                currentTab={currentTab}
                onChangeTab={setCurrentTab}
                onLogout={handleLogout}
                onGoHome={() => { window.location.hash = '#/'; }}
              >
                {(currentTab === 'member_portal' || currentTab === 'member_pt_booking') && (
                  <MemberPortal
                    member={currentMemberData}
                    activeSection={currentTab === 'member_pt_booking' ? 'PT_BOOKING' : 'CARD_INBODY'}
                    onBookPtSession={handleBookPtSession}
                    onCancelPtSession={handleCancelBooking}
                    ptBookings={ptBookings}
                    coachNotes={coachNotes}
                    trainers={systemAccounts}
                    renewalNotices={renewalNotices}
                    packages={gymPackages}
                    foodItems={foodItems}
                    nutritionLogs={nutritionLogs}
                    onAddNutritionLog={handleAddNutritionLog}
                    onDeleteNutritionLog={handleDeleteNutritionLog}
                    workoutPlans={workoutPlans}
                    onToggleWorkoutItem={handleToggleWorkoutItem}
                    ptSchedules={ptSchedules}
                    ptReviews={ptReviews}
                    ptProfiles={ptProfiles}
                    onSubmitPtReview={handleSubmitPtReview}
                    onPackagePurchased={handlePackagePurchased}
                  />
                )}
                {currentTab === 'workouts' && (
                  <div className="max-w-6xl mx-auto px-4 py-8">
                    <MemberWorkoutView
                      member={currentMemberData}
                      workoutPlans={workoutPlans}
                      onToggleWorkoutItem={handleToggleWorkoutItem}
                    />
                  </div>
                )}
                {currentTab === 'nutrition' && (
                  <div className="max-w-6xl mx-auto px-4 py-8">
                    <SmartNutritionPlanner
                      memberWeight={68.2}
                      memberHeight={172}
                      memberBmr={1675}
                      member={currentMemberData}
                      packages={gymPackages}
                      userRole={authorizedUser.role}
                      foodItems={foodItems}
                      nutritionLogs={nutritionLogs}
                      onAddNutritionLog={handleAddNutritionLog}
                      onDeleteNutritionLog={handleDeleteNutritionLog}
                    />
                  </div>
                )}
              </DashboardLayout>
              <CityAICoachModal
                memberName={authorizedUser.name}
                memberWeight={68.2}
                memberBmr={1675}
                memberBmi={23.1}
              />
            </div>
          );
        })()
      ) : isReceptionRoute ? (
        /* ==================== 3. CỔNG LỄ TÂN RIÊNG BIỆT (#reception) ==================== */
        (() => {
          const authorizedUser = currentUser && currentUser.role === 'RECEPTION'
            ? currentUser
            : null;

          if (!authorizedUser) {
            if (currentUser?.role === 'ADMIN') {
              window.location.hash = '#admin-dashboard';
              return null;
            }
            if (currentUser?.role === 'MEMBER') {
              window.location.hash = '#member';
              return null;
            }
            if (currentUser?.role === 'TRAINER') {
              window.location.hash = '#trainer';
              return null;
            }
            return (
              <div className="min-h-screen bg-slate-950 flex flex-col font-sans">
                <AdminLoginPage
                  onLoginSuccess={handleLoginSuccess}
                  onGoHome={() => { setCurrentRoute('#/'); window.location.hash = '#/'; }}
                  accounts={systemAccounts}
                  onForceSyncAccounts={handleForceSyncAccounts}
                />
              </div>
            );
          }

          return (
            <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
              <DashboardLayout
                currentUser={authorizedUser}
                currentTab={currentTab}
                onChangeTab={setCurrentTab}
                onLogout={handleLogout}
                onGoHome={() => { window.location.hash = '#/'; }}
              >
                {currentTab === 'checkin' && (
                  <CheckinScanner
                    memberships={memberships}
                    leads={leads}
                    checkinLogs={checkinLogs}
                    onCheckinSuccess={handleCheckinSuccess}
                    onUpdateLeadStatus={handleUpdateLeadStatus}
                    onSyncLead={handleRegisterTrial}
                    onSyncMembership={handleSyncMembershipFromQr}
                  />
                )}
                {currentTab === 'memberships' && (
                  <ContractsManager
                    memberships={memberships}
                    onAddMembership={handleAddMembership}
                    onUpdateMembership={handleUpdateMembership}
                    onSendRenewalNotice={handleSendRenewalNotice}
                  />
                )}
                {currentTab === 'leads' && (
                  <LeadCRM
                    leads={leads}
                    onConvertLead={handleConvertLead}
                    onAddMembership={handleAddMembership}
                    onApprovePaidLead={handleApprovePaidLead}
                  />
                )}
              </DashboardLayout>
              <CityAICoachModal
                memberName={authorizedUser.name}
                memberWeight={68.2}
                memberBmr={1675}
                memberBmi={23.1}
              />
            </div>
          );
        })()
      ) : isTrainerRoute ? (
        /* ==================== 4. CỔNG HUẤN LUYỆN VIÊN PT RIÊNG BIỆT (#trainer) ==================== */
        (() => {
          const authorizedUser = currentUser && currentUser.role === 'TRAINER'
            ? currentUser
            : null;

          if (!authorizedUser) {
            if (currentUser?.role === 'ADMIN') {
              window.location.hash = '#admin-dashboard';
              return null;
            }
            if (currentUser?.role === 'MEMBER') {
              window.location.hash = '#member';
              return null;
            }
            if (currentUser?.role === 'RECEPTION') {
              window.location.hash = '#reception';
              return null;
            }
            return (
              <div className="min-h-screen bg-slate-950 flex flex-col font-sans">
                <AdminLoginPage
                  onLoginSuccess={handleLoginSuccess}
                  onGoHome={() => { setCurrentRoute('#/'); window.location.hash = '#/'; }}
                  accounts={systemAccounts}
                  onForceSyncAccounts={handleForceSyncAccounts}
                />
              </div>
            );
          }

          const trainerSectionMap: Record<string, 'SCHEDULE' | 'LEAVE_REQUESTS' | 'WORKOUT_BUILDER' | 'NUTRITION_FEEDBACK' | 'PAYROLL_REVIEWS'> = {
            pt_schedule: 'SCHEDULE',
            pt_portal: 'SCHEDULE',
            pt_leave: 'LEAVE_REQUESTS',
            pt_workouts: 'WORKOUT_BUILDER',
            pt_nutrition: 'NUTRITION_FEEDBACK',
            pt_payroll: 'PAYROLL_REVIEWS',
          };
          const sectionToTab: Record<'SCHEDULE' | 'LEAVE_REQUESTS' | 'WORKOUT_BUILDER' | 'NUTRITION_FEEDBACK' | 'PAYROLL_REVIEWS', PortalType> = {
            SCHEDULE: 'pt_schedule',
            LEAVE_REQUESTS: 'pt_leave',
            WORKOUT_BUILDER: 'pt_workouts',
            NUTRITION_FEEDBACK: 'pt_nutrition',
            PAYROLL_REVIEWS: 'pt_payroll',
          };

          return (
            <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
              <DashboardLayout
                currentUser={authorizedUser}
                currentTab={currentTab}
                onChangeTab={setCurrentTab}
                onLogout={handleLogout}
                onGoHome={() => { window.location.hash = '#/'; }}
              >
                <TrainerPortal
                  currentTrainerName={authorizedUser.name}
                  currentTrainerRole={authorizedUser.role}
                  currentTrainerDept={authorizedUser.department}
                  memberships={memberships}
                  ptBookings={ptBookings}
                  coachNotes={coachNotes}
                  onConfirmBooking={handleConfirmBooking}
                  onCompleteBooking={handleCompleteBooking}
                  onSaveInBodyMetric={(m) => console.log('InBody:', m)}
                  onAddBooking={handleBookPtSession}
                  onAddCoachNote={handleAddCoachNote}
                  exercises={exercises}
                  workoutPlans={workoutPlans}
                  onSaveWorkoutPlan={handleSaveWorkoutPlan}
                  onAddCustomExercise={handleSaveExercise}
                  nutritionLogs={nutritionLogs}
                  onSubmitPtNutritionFeedback={handlePtNutritionFeedback}
                  ptProfiles={ptProfiles}
                  ptSchedules={ptSchedules}
                  onSubmitScheduleRequest={handleSavePtSchedule}
                  ptReviews={ptReviews}
                  ptPayrolls={ptPayrolls}
                  initialSubTab={trainerSectionMap[currentTab] || 'SCHEDULE'}
                  onChangeSection={(sec) => setCurrentTab(sectionToTab[sec])}
                />
              </DashboardLayout>
              <CityAICoachModal
                memberName={authorizedUser.name}
                memberWeight={68.2}
                memberBmr={1675}
                memberBmi={23.1}
              />
            </div>
          );
        })()
      ) : isAdminDashboardRoute ? (
        /* ==================== 5. CỔNG QUẢN TRỊ CẤP CAO ADMIN (#admin-dashboard) ==================== */
        (() => {
          const authorizedUser = (currentUser && currentUser.role === 'ADMIN')
            ? currentUser
            : null;

          if (!authorizedUser) {
            if (currentUser?.role === 'MEMBER') {
              window.location.hash = '#member';
              return null;
            }
            if (currentUser?.role === 'RECEPTION') {
              window.location.hash = '#reception';
              return null;
            }
            if (currentUser?.role === 'TRAINER') {
              window.location.hash = '#trainer';
              return null;
            }
            return (
              <div className="min-h-screen bg-slate-950 flex flex-col font-sans">
                <AdminLoginPage
                  onLoginSuccess={handleLoginSuccess}
                  onGoHome={() => { setCurrentRoute('#/'); window.location.hash = '#/'; }}
                  accounts={systemAccounts}
                  onForceSyncAccounts={handleForceSyncAccounts}
                />
              </div>
            );
          }

          return (
            <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
              <DashboardLayout
                currentUser={authorizedUser}
                currentTab={currentTab}
                onChangeTab={setCurrentTab}
                onLogout={handleLogout}
                onGoHome={() => { window.location.hash = '#/'; }}
              >
                {currentTab === 'analytics' && (
                  <AnalyticsDashboard
                    memberships={memberships}
                    leads={leads}
                    checkinLogs={checkinLogs}
                    ptBookings={ptBookings}
                  />
                )}
                {currentTab === 'users' && (
                  <AccountManagement
                    accounts={systemAccounts}
                    onToggleStatus={handleToggleAccountStatus}
                    onIssueMemberAccount={handleIssueMemberAccount}
                    onAccountCreated={handleAccountCreated}
                  />
                )}
                {currentTab === 'pt_hr' && (
                  <AdminPtHrPayroll
                    adminName={authorizedUser.name}
                    ptProfiles={ptProfiles}
                    ptSchedules={ptSchedules}
                    ptReviews={ptReviews}
                    ptPayrolls={ptPayrolls}
                    ptBookings={ptBookings}
                    onSavePtProfile={handleSavePtProfile}
                    onSavePtSchedule={handleSavePtSchedule}
                    onSavePtPayroll={handleSavePtPayroll}
                  />
                )}
                {currentTab === 'catalog' && (
                  <AdminCatalogManager
                    packages={gymPackages}
                    exercises={exercises}
                    foodItems={foodItems}
                    onSavePackage={handleSavePackage}
                    onSaveExercise={handleSaveExercise}
                    onResetGithubExercises={handleResetGithubExercises}
                    onSaveFoodItem={handleSaveFoodItem}
                  />
                )}
                {currentTab === 'checkin' && (
                  <CheckinScanner
                    memberships={memberships}
                    leads={leads}
                    checkinLogs={checkinLogs}
                    onCheckinSuccess={handleCheckinSuccess}
                    onUpdateLeadStatus={handleUpdateLeadStatus}
                    onSyncLead={handleRegisterTrial}
                    onSyncMembership={handleSyncMembershipFromQr}
                  />
                )}
                {currentTab === 'memberships' && (
                  <ContractsManager
                    memberships={memberships}
                    onAddMembership={handleAddMembership}
                    onUpdateMembership={handleUpdateMembership}
                    onSendRenewalNotice={handleSendRenewalNotice}
                  />
                )}
                {currentTab === 'leads' && (
                  <LeadCRM
                    leads={leads}
                    onConvertLead={handleConvertLead}
                    onAddMembership={handleAddMembership}
                    onApprovePaidLead={handleApprovePaidLead}
                  />
                )}
              </DashboardLayout>
              <CityAICoachModal
                memberName={authorizedUser.name}
                memberWeight={68.2}
                memberBmr={1675}
                memberBmi={23.1}
              />
            </div>
          );
        })()
      ) : (
        /* ==================== 6. MẶC ĐỊNH: TRANG CHỦ LANDING PAGE DÀNH CHO KHÁCH VÃNG LAI ==================== */
        <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
          <LandingPage
            currentUser={pendingMemberUser}
            isAccountActive={isPendingMemberActive}
            accounts={systemAccounts}
            onRegisterTrial={handleRegisterTrial}
            onOpenLogin={() => { window.location.hash = '#admin'; }}
            onMemberAuthSuccess={handleMemberAuthSuccess}
            onPackagePurchased={handlePackagePurchased}
            onGoToPortal={() => {
              if (pendingMemberUser) {
                const fullUser = systemAccounts.find(
                  (a) =>
                    a.phone === pendingMemberUser.phone ||
                    (pendingMemberUser.username && a.username === pendingMemberUser.username)
                );
                const memberUser: User = fullUser
                  ? {
                      id: fullUser.id,
                      name: fullUser.name,
                      email: fullUser.email,
                      phone: fullUser.phone,
                      role: 'MEMBER',
                      department: fullUser.department,
                      age: fullUser.age,
                      username: fullUser.username,
                    }
                  : { ...pendingMemberUser, role: 'MEMBER' };
                setCurrentUser(memberUser);
                try {
                  localStorage.setItem('citygym_current_user', JSON.stringify(memberUser));
                } catch (e) {}
              }
              setCurrentTab('member_portal');
              window.location.hash = '#member';
            }}
            onLogout={() => {
              setPendingMemberUser(null);
              setCurrentUser(null);
              try {
                localStorage.removeItem('citygym_pending_member');
                localStorage.removeItem('citygym_current_user');
              } catch (e) {}
              showToast('Bạn đã đăng xuất tài khoản hội viên.', 'Đăng Xuất', 'info');
            }}
          />
          <CityAICoachModal
            memberName={pendingMemberUser ? pendingMemberUser.name : 'Khách Vãng Lai'}
            memberWeight={68.2}
            memberBmr={1675}
            memberBmi={23.1}
          />
        </div>
      )}

      {/* ==================== ZALO ZNS MODAL THÔNG BÁO CẤP TÀI KHOẢN ==================== */}
      <ZaloNotificationModal
        isOpen={showApprovalZaloModal}
        onClose={() => setShowApprovalZaloModal(false)}
        message={approvalZaloMessage}
      />

      {/* ==================== TOAST NOTIFICATION HỆ THỐNG TOÀN CỤC ==================== */}
      {toast && (
        <ToastNotification
          key={toast.id}
          id={toast.id}
          title={toast.title}
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </>
  );
}
