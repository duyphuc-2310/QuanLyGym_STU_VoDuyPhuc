// CITYGYM - System Type Definitions (TypeScript - Chuẩn v4_CHUAN_DEV 18 Bảng & 9 Enums)

export type UserRole = 'GUEST' | 'RECEPTION' | 'TRAINER' | 'MEMBER' | 'ADMIN';

export type FitnessGoal = 'LOSE_FAT' | 'GAIN_MUSCLE' | 'MAINTAIN';
export type MealType = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK';
export type NutritionSourceType = 'AI_CAMERA' | 'MANUAL_DB';
export type MuscleGroup = 'CHEST' | 'BACK' | 'LEGS' | 'SHOULDERS' | 'ARMS' | 'CORE_CARDIO';
export type ExerciseDifficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
export type WorkoutPlanStatus = 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
export type PackageTypeEnum = 'TIME_BASED' | 'PT_SESSION' | 'COMBO';
export type ScheduleType = 'WORK_SHIFT' | 'BUSY_BLOCK' | 'LEAVE_REQUEST';
export type ScheduleStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type PayrollStatus = 'DRAFT' | 'APPROVED' | 'PAID';

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar?: string;
  department?: string;
  age?: number;
  username?: string;
  fitnessGoal?: FitnessGoal;
}

export type PortalType =
  | 'landing'
  | 'checkin'
  | 'memberships'
  | 'leads'
  | 'member_portal'
  | 'member_pt_booking'
  | 'workouts'
  | 'nutrition'
  | 'pt_portal'
  | 'pt_schedule'
  | 'pt_leave'
  | 'pt_workouts'
  | 'pt_nutrition'
  | 'pt_payroll'
  | 'pt_hr'
  | 'catalog'
  | 'analytics'
  | 'users';

export interface SystemAccount {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: 'ACTIVE' | 'LOCKED';
  createdAt: string;
  department: string;
  permissions: string[];
  age?: number;
  username?: string;
  password?: string;
}

export type MembershipStatus = 'ACTIVE' | 'FROZEN' | 'EXPIRED' | 'TRANSFERRED' | 'ARCHIVED' | 'CANCELLED';

export interface Membership {
  id: number;
  contractCode: string;
  memberName: string;
  memberPhone: string;
  memberEmail?: string;
  packageCode?: string;
  packageName: string;
  packagePrice: number;
  startDate: string;
  endDate: string;
  remainingSessions: number;
  totalSessions: number;
  status: MembershipStatus;
  maxFreezeDays: number;
  frozenDaysUsed: number;
  hasAiNutrition?: boolean;
  fitnessGoal?: FitnessGoal;
  assignedPtName?: string;
  archivedAt?: string;
  archiveReason?: string;
}

export interface RenewalNotice {
  id: number;
  contractCode: string;
  memberName: string;
  memberPhone: string;
  packageName: string;
  endDate: string;
  daysLeft: number;
  message: string;
  sentAt: string;
}

export type LeadStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'TRIAL_CHECKED_IN'
  | 'PAID_PENDING_APPROVAL'
  | 'CONVERTED'
  | 'CANCELLED';

export interface Lead {
  id: number;
  ticketCode: string;
  fullName: string;
  phone: string;
  email?: string;
  service: string;
  notes?: string;
  status: LeadStatus;
  date: string;
  packagePrice?: number;
  packageName?: string;
  username?: string;
  age?: number;
  ptSessions?: number;
  duration?: string;
}

export type CheckInStatus = 'SUCCESS' | 'DENIED';
export type CheckInType = 'HỘI VIÊN' | 'TẬP THỬ' | 'VÃNG LAI';

export interface CheckInLog {
  id: number;
  name: string;
  type: CheckInType;
  status: CheckInStatus;
  note: string;
  time: string;
  contractCode?: string;
}

export type BookingStatus =
  | 'PENDING_CONFIRM'
  | 'CONFIRMED'
  | 'SCHEDULED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'CANCELLED_ON_TIME'
  | 'CANCELLED_LATE'
  | 'NO_SHOW';

export interface PtBooking {
  id: number;
  memberName: string;
  memberPhone?: string;
  trainerName: string;
  date: string;
  time: string;
  status: BookingStatus;
  goal: string;
  notes?: string;
}

export interface CoachNote {
  id: number;
  memberName: string;
  memberPhone?: string;
  trainerName: string;
  content: string;
  createdAt: string;
}

export interface InBodyMetric {
  id: number;
  memberName?: string;
  memberPhone?: string;
  date: string;
  weight: number; // kg
  height: number; // cm
  bodyFatPercent: number; // %
  muscleMass: number; // kg
  visceralFat: number; // level 1-12
  bmr: number; // kcal
  tdee?: number; // kcal
  bmi: number;
  recommendations?: string;
}

export interface GymPackage {
  id: number;
  code: string;
  name: string;
  packageType: PackageTypeEnum;
  price: number;
  durationDays: number;
  durationMonths: number;
  ptSessions: number;
  maxFreezeDays: number;
  hasAiNutrition: boolean;
  isActive: boolean;
  description?: string;
  features: string[];
  isPopular?: boolean;
}

// ==================== BẢNG 14 & 15: FOOD_ITEMS & NUTRITION_LOGS ====================

export interface StandardFoodItem {
  id: number;
  name: string;
  category: 'TINH_BOT' | 'DAM' | 'CHAT_BEO' | 'RAU_CU' | 'MON_VIET';
  servingUnit: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  mealTag: 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK' | 'POST_WORKOUT';
  source: 'VDD_VN' | 'USDA' | 'ADMIN';
  isActive: boolean;
}

export interface NutritionLogEntry {
  id: number;
  memberName: string;
  memberPhone: string;
  foodItemId?: number | null;
  mealType: MealType;
  foodName: string;
  detectedIngredients: string[];
  imageUrl?: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  aiFeedback?: string;
  reviewedByPtName?: string | null;
  ptFeedback?: string | null;
  reviewedAt?: string | null;
  sourceType: NutritionSourceType;
  loggedAt: string; // ISO string
  dateKey: string;  // YYYY-MM-DD
}

// ==================== BẢNG 19, 20, 21: PT_SCHEDULES, PT_REVIEWS, PT_PAYROLLS ====================

export interface PtProfileConfig {
  ptName: string;
  ptEmail: string;
  ptPhone: string;
  specialty: string;
  certNames: string;
  baseSalary: number;
  commissionPerSession: number;
  ratingAvg: number;
  totalReviews: number;
  isAvailable: boolean;
}

export interface PtScheduleEntry {
  id: number;
  ptName: string;
  scheduleType: ScheduleType;
  dayOfWeek?: number | null;     // 2..8 cho WORK_SHIFT
  specificDate?: string | null;  // YYYY-MM-DD cho BUSY_BLOCK / LEAVE_REQUEST
  startTime: string;             // '08:00'
  endTime: string;               // '17:00'
  reason?: string;
  status: ScheduleStatus;
  approvedBy?: string | null;
  createdAt: string;
}

export interface PtReviewEntry {
  id: number;
  bookingId: number;
  memberName: string;
  memberPhone: string;
  ptName: string;
  rating: number; // 1..5
  comment: string;
  createdAt: string;
}

export interface PtPayrollEntry {
  id: number;
  ptName: string;
  monthYear: string; // 'YYYY-MM'
  completedSessions: number;
  baseSalary: number;
  commissionRate: number;
  commissionAmount: number;
  bonusAmount: number;
  deductionAmount: number;
  totalPay: number;
  ratingAvgSnapshot: number;
  status: PayrollStatus;
  approvedBy?: string | null;
  paidAt?: string | null;
  createdAt: string;
}

// ==================== BẢNG 16, 17, 18: EXERCISES, WORKOUT_PLANS, WORKOUT_PLAN_ITEMS ====================

export interface ExerciseItem {
  id: number;
  externalId?: string | null;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: string;
  difficulty: ExerciseDifficulty;
  instructions: string;
  imageUrl?: string;
  videoUrl?: string;
  createdBy?: string;
  isActive: boolean;
}

export interface WorkoutPlanItemEntry {
  id: number;
  planId: number;
  exerciseId: number;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  equipment: string;
  imageUrl?: string;
  videoUrl?: string;
  instructions?: string;
  dayOfWeek: number; // 2 = Thứ 2 ... 7 = Thứ 7, 8 = Chủ Nhật
  orderIndex: number;
  sets: number;
  reps: string;
  targetWeightKg?: number | null;
  restSeconds: number;
  ptInstruction?: string;
  isCompleted: boolean;
  completedAt?: string | null;
}

export interface WorkoutPlanEntry {
  id: number;
  memberName: string;
  memberPhone: string;
  ptName: string;
  title: string;
  goal: string;
  startDate: string;
  endDate?: string;
  status: WorkoutPlanStatus;
  notes?: string;
  createdAt: string;
  items: WorkoutPlanItemEntry[];
}

// ==================== LEGACY & HELPER UI TYPES ====================

export interface FoodNutritionItem {
  id: string;
  foodName: string;
  portionGrams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  sodium?: number;
  imageUrl: string;
  healthScore: number;
  tags: string[];
  analysisNotes: string;
  coachAdvice: string;
  detectedAt?: string;
}

export interface MealRecommendation {
  mealType: 'SÁNG' | 'TRƯA' | 'PHỤ (PRE-WORKOUT)' | 'TỐI';
  timeSlot: string;
  dishName: string;
  ingredients: string[];
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  tips: string;
}

export interface DailyMealPlan {
  goal: FitnessGoal;
  targetCalories: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  waterIntakeLiters: number;
  meals: MealRecommendation[];
}

export interface ZaloZnsMessage {
  id: string;
  recipientName: string;
  recipientPhone: string;
  templateType:
    | 'TRIAL_EPASS'
    | 'CONTRACT_ACTIVATED'
    | 'PT_REMINDER'
    | 'ACCOUNT_CREDENTIALS'
    | 'RENEWAL_REMINDER';
  ticketCode?: string;
  contractCode?: string;
  branchName?: string;
  sentAt: string;
  status: 'DELIVERED' | 'READ';
  username?: string;
  password?: string;
  loginUrl?: string;
  customData?: Record<string, string>;
}

export interface AuditLog {
  id: number;
  timestamp: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  target: string;
  ipAddress: string;
  severity: 'INFO' | 'SUCCESS' | 'WARNING' | 'DANGER';
}

export interface InBodyHistoricalRecord {
  date: string;
  monthLabel: string;
  weight: number;
  bodyFatPercent: number;
  skeletalMuscleKg: number;
  bmi: number;
  bmr: number;
  inbodyScore: number;
  coachNote: string;
}
