import React, { useState } from 'react';
import {
  Package, Dumbbell, Utensils, Sparkles, Plus, CheckCircle2,
  Search, RefreshCw
} from 'lucide-react';
import {
  ExerciseDifficulty,
  ExerciseItem,
  GymPackage,
  MuscleGroup,
  PackageTypeEnum,
  StandardFoodItem,
} from '../../types';
import { INITIAL_EXERCISES, MUSCLE_GROUP_LABELS } from '../../data/v4SeedData';

interface AdminCatalogManagerProps {
  packages: GymPackage[];
  exercises: ExerciseItem[];
  foodItems: StandardFoodItem[];
  onSavePackage: (pkg: GymPackage) => void;
  onSaveExercise: (ex: ExerciseItem) => void;
  onResetGithubExercises: (seedList: ExerciseItem[]) => void;
  onSaveFoodItem: (food: StandardFoodItem) => void;
}

const DIFFICULTY_LABELS: Record<ExerciseDifficulty, string> = {
  BEGINNER: 'Cơ bản',
  INTERMEDIATE: 'Trung bình',
  ADVANCED: 'Nâng cao',
};

const FOOD_CATEGORY_LABELS: Record<string, string> = {
  DAM: 'Giàu đạm',
  TINH_BOT: 'Tinh bột',
  MON_VIET: 'Món Việt',
  RAU_CU: 'Rau củ & trái cây',
  CHAT_BEO: 'Chất béo tốt',
};

const FOOD_SOURCE_LABELS: Record<string, string> = {
  VDD_VN: 'Viện Dinh dưỡng QG',
  USDA: 'Chuẩn quốc tế',
  ADMIN: 'Nội bộ',
};

export const AdminCatalogManager: React.FC<AdminCatalogManagerProps> = ({
  packages,
  exercises,
  foodItems,
  onSavePackage,
  onSaveExercise,
  onResetGithubExercises,
  onSaveFoodItem,
}) => {
  const [activeTab, setActiveTab] = useState<'PACKAGES' | 'EXERCISES' | 'FOODS'>('PACKAGES');
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  // Form thêm gói tập mới
  const [pkgCode, setPkgCode] = useState('');
  const [pkgName, setPkgName] = useState('');
  const [pkgType, setPkgType] = useState<PackageTypeEnum>('COMBO');
  const [pkgDurationDays, setPkgDurationDays] = useState(90);
  const [pkgPtSessions, setPkgPtSessions] = useState(10);
  const [pkgPrice, setPkgPrice] = useState(2500000);
  const [pkgFreeze, setPkgFreeze] = useState(15);
  const [pkgHasAi, setPkgHasAi] = useState(true);

  // Kho bài tập filter & form
  const [exSearch, setExSearch] = useState('');
  const [exMuscle, setExMuscle] = useState<MuscleGroup | 'ALL'>('ALL');
  const [newExName, setNewExName] = useState('');
  const [newExGroup, setNewExGroup] = useState<MuscleGroup>('CHEST');
  const [newExEquip, setNewExEquip] = useState('Barbell');
  const [newExDiff, setNewExDiff] = useState<ExerciseDifficulty>('BEGINNER');
  const [newExInst, setNewExInst] = useState('');

  // Kho thực phẩm filter & form
  const [foodSearch, setFoodSearch] = useState('');
  const [foodCat, setFoodCat] = useState<string>('ALL');
  const [newFoodName, setNewFoodName] = useState('');
  const [newFoodCat, setNewFoodCat] = useState<'DAM' | 'TINH_BOT' | 'MON_VIET' | 'RAU_CU' | 'CHAT_BEO'>('MON_VIET');
  const [newFoodUnit, setNewFoodUnit] = useState('1 phần (350g)');
  const [newFoodCal, setNewFoodCal] = useState(420);
  const [newFoodPro, setNewFoodPro] = useState(32);
  const [newFoodCarb, setNewFoodCarb] = useState(45);
  const [newFoodFat, setNewFoodFat] = useState(10);

  const handleTogglePackageAi = (pkg: GymPackage) => {
    const updated: GymPackage = {
      ...pkg,
      hasAiNutrition: !pkg.hasAiNutrition,
    };
    onSavePackage(updated);
    setBannerMsg(
      `Đã ${updated.hasAiNutrition ? 'bật' : 'tắt'} quyền AI Dinh dưỡng cho gói "${pkg.name}".`
    );
  };

  const handleCreatePackage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pkgCode.trim() || !pkgName.trim()) return;
    const created: GymPackage = {
      id: Date.now(),
      code: pkgCode.trim().toUpperCase(),
      name: pkgName.trim(),
      packageType: pkgType,
      price: Number(pkgPrice),
      durationDays: Number(pkgDurationDays),
      durationMonths: Math.max(1, Math.round(Number(pkgDurationDays) / 30)),
      ptSessions: Number(pkgPtSessions),
      maxFreezeDays: Number(pkgFreeze),
      hasAiNutrition: pkgHasAi,
      isActive: true,
      features: [
        `${pkgDurationDays} ngày tập luyện`,
        pkgPtSessions > 0 ? `${pkgPtSessions} buổi kèm PT 1-1` : 'Tập tự do toàn khung giờ',
        pkgHasAi ? 'Mở khóa AI Dinh dưỡng' : 'Không bao gồm AI Dinh dưỡng',
      ],
    };
    onSavePackage(created);
    setPkgCode('');
    setPkgName('');
    setBannerMsg(`Đã thêm gói tập "${created.name}" vào hệ thống.`);
  };

  const handleCreateExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExName.trim()) return;
    const created: ExerciseItem = {
      id: Date.now(),
      externalId: `ADMIN_${Date.now()}`,
      name: newExName.trim(),
      muscleGroup: newExGroup,
      equipment: newExEquip,
      difficulty: newExDiff,
      instructions: newExInst.trim() || 'Thực hiện động tác chuẩn biên độ và kiểm soát nhịp thở.',
      createdBy: 'ADMIN',
      isActive: true,
    };
    onSaveExercise(created);
    setNewExName('');
    setNewExInst('');
    setBannerMsg(`Đã thêm bài tập "${created.name}" vào kho bài tập.`);
  };

  const handleCreateFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFoodName.trim()) return;
    const created: StandardFoodItem = {
      id: Date.now(),
      name: newFoodName.trim(),
      category: newFoodCat,
      servingUnit: newFoodUnit.trim() || '100g',
      calories: Number(newFoodCal),
      proteinG: Number(newFoodPro),
      carbsG: Number(newFoodCarb),
      fatG: Number(newFoodFat),
      mealTag: 'LUNCH',
      source: 'ADMIN',
      isActive: true,
    };
    onSaveFoodItem(created);
    setNewFoodName('');
    setBannerMsg(`Đã bổ sung món "${created.name}" vào kho thực phẩm.`);
  };

  const filteredExercises = exercises.filter((ex) => {
    const matchGroup = exMuscle === 'ALL' || ex.muscleGroup === exMuscle;
    const matchText =
      !exSearch.trim() ||
      ex.name.toLowerCase().includes(exSearch.toLowerCase()) ||
      (ex.externalId && ex.externalId.toLowerCase().includes(exSearch.toLowerCase()));
    return matchGroup && matchText;
  });

  const filteredFoods = foodItems.filter((f) => {
    const matchCat = foodCat === 'ALL' || f.category === foodCat;
    const matchText = !foodSearch.trim() || f.name.toLowerCase().includes(foodSearch.toLowerCase());
    return matchCat && matchText;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* HEADER NỀN TRẮNG TỐI GIẢN + THANH TABS NGANG */}
      <div className="bg-white rounded-2xl border border-slate-200 px-5 sm:px-6 pt-5 sm:pt-6">
        <div className="space-y-1 pb-4">
          <p className="text-xs font-semibold text-[#E11D48]">Danh mục dịch vụ &amp; dữ liệu chuẩn</p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#111827]">
            Gói tập AI &amp; kho dữ liệu hệ thống
          </h1>
          <p className="text-xs text-slate-500">
            Cấu hình gói tập kèm quyền AI Dinh dưỡng, quản lý thư viện bài tập và danh mục thực phẩm chuẩn hóa.
          </p>
        </div>

        {/* Thanh Tabs ngang gọn gàng ngay dưới tiêu đề */}
        <div className="flex flex-wrap gap-1 border-t border-slate-100 pt-1">
          <button
            type="button"
            onClick={() => setActiveTab('PACKAGES')}
            className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition ${
              activeTab === 'PACKAGES'
                ? 'border-[#E11D48] text-[#E11D48]'
                : 'border-transparent text-slate-500 hover:text-[#111827]'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Gói tập AI ({packages.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('EXERCISES')}
            className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition ${
              activeTab === 'EXERCISES'
                ? 'border-[#E11D48] text-[#E11D48]'
                : 'border-transparent text-slate-500 hover:text-[#111827]'
            }`}
          >
            <Dumbbell className="w-4 h-4" />
            <span>Kho bài tập ({exercises.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('FOODS')}
            className={`px-4 py-2.5 text-xs font-semibold flex items-center gap-2 border-b-2 transition ${
              activeTab === 'FOODS'
                ? 'border-[#E11D48] text-[#E11D48]'
                : 'border-transparent text-slate-500 hover:text-[#111827]'
            }`}
          >
            <Utensils className="w-4 h-4" />
            <span>Kho thực phẩm ({foodItems.length})</span>
          </button>
        </div>
      </div>

      {bannerMsg && (
        <div className="px-4 py-3 rounded-xl bg-white border border-slate-200 text-[#111827] text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{bannerMsg}</span>
        </div>
      )}

      {/* ==================== TAB 1: GÓI TẬP AI ==================== */}
      {activeTab === 'PACKAGES' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
            <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#E11D48]" />
              Danh mục gói tập &amp; quyền lợi AI Dinh dưỡng
            </h3>

            <div className="space-y-3">
              {packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[#111827] text-[11px] font-mono font-semibold">
                        {pkg.code}
                      </span>
                      <h4 className="text-sm font-bold text-[#111827]">{pkg.name}</h4>
                      <span className="text-xs font-bold text-[#E11D48] tabular-nums">
                        {pkg.price.toLocaleString('vi-VN')} đ
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Thời hạn: <strong className="text-[#111827]">{pkg.durationDays} ngày</strong> • Số buổi PT:{' '}
                      <strong className="text-[#111827]">{pkg.ptSessions}</strong> • Bảo lưu tối đa:{' '}
                      <strong className="text-[#111827]">{pkg.maxFreezeDays} ngày</strong>
                    </p>
                  </div>

                  {/* Công tắc gạt Switch cho quyền AI Dinh dưỡng */}
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p className="text-xs font-semibold text-[#111827]">AI Dinh dưỡng</p>
                      <p className="text-[11px] text-slate-500">
                        {pkg.hasAiNutrition ? 'Đang bật' : 'Đang tắt'}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={pkg.hasAiNutrition}
                      aria-label={`Bật hoặc tắt AI Dinh dưỡng cho gói ${pkg.name}`}
                      onClick={() => handleTogglePackageAi(pkg)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                        pkg.hasAiNutrition ? 'bg-[#E11D48]' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                          pkg.hasAiNutrition ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleCreatePackage}
            className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-200 space-y-3.5 self-start"
          >
            <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#E11D48]" />
              Tạo gói tập mới
            </h3>

            <div>
              <label className="text-xs font-semibold text-slate-600">Mã gói *</label>
              <input
                type="text"
                required
                value={pkgCode}
                onChange={(e) => setPkgCode(e.target.value)}
                placeholder="VD: CITY_AI_3M"
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#111827] focus:outline-none focus:border-[#E11D48]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Tên gói hiển thị *</label>
              <input
                type="text"
                required
                value={pkgName}
                onChange={(e) => setPkgName(e.target.value)}
                placeholder="VD: CityAI Smart 3 Tháng"
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#111827] focus:outline-none focus:border-[#E11D48]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs font-semibold text-slate-600">Loại gói</label>
                <select
                  value={pkgType}
                  onChange={(e) => setPkgType(e.target.value as PackageTypeEnum)}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#111827] focus:outline-none focus:border-[#E11D48]"
                >
                  <option value="TIME_BASED">Theo thời hạn</option>
                  <option value="PT_SESSION">Gói buổi PT</option>
                  <option value="COMBO">Gói kết hợp</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Giá bán (VNĐ)</label>
                <input
                  type="number"
                  value={pkgPrice}
                  onChange={(e) => setPkgPrice(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#111827] focus:outline-none focus:border-[#E11D48]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Số ngày</label>
                <input
                  type="number"
                  value={pkgDurationDays}
                  onChange={(e) => setPkgDurationDays(Number(e.target.value))}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#111827]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Buổi PT</label>
                <input
                  type="number"
                  value={pkgPtSessions}
                  onChange={(e) => setPkgPtSessions(Number(e.target.value))}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#111827]"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-600">Bảo lưu</label>
                <input
                  type="number"
                  value={pkgFreeze}
                  onChange={(e) => setPkgFreeze(Number(e.target.value))}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#111827]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-xs font-semibold text-[#111827]">Mở khóa AI Dinh dưỡng</span>
              <button
                type="button"
                role="switch"
                aria-checked={pkgHasAi}
                onClick={() => setPkgHasAi((v) => !v)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  pkgHasAi ? 'bg-[#E11D48]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    pkgHasAi ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold transition"
            >
              Lưu gói tập mới
            </button>
          </form>
        </div>
      )}

      {/* ==================== TAB 2: KHO BÀI TẬP ==================== */}
      {activeTab === 'EXERCISES' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#111827]">
                  Thư viện bài tập ({filteredExercises.length} / {exercises.length} bài)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Danh mục 6 nhóm cơ chuẩn hóa phục vụ thiết kế giáo án cá nhân.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onResetGithubExercises(INITIAL_EXERCISES);
                  setBannerMsg('Đã khôi phục danh mục 64 bài tập chuẩn thành công.');
                }}
                className="px-3.5 py-2 rounded-xl bg-[#111827] hover:bg-[#E11D48] text-white text-xs font-semibold flex items-center gap-1.5 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Khôi phục bộ bài tập chuẩn
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={exSearch}
                  onChange={(e) => setExSearch(e.target.value)}
                  placeholder="Tìm theo tên bài tập..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-[#111827] focus:outline-none focus:border-[#E11D48]"
                />
              </div>
              <select
                value={exMuscle}
                onChange={(e) => setExMuscle(e.target.value as MuscleGroup | 'ALL')}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#111827] focus:outline-none focus:border-[#E11D48]"
              >
                <option value="ALL">Tất cả nhóm cơ</option>
                {(Object.keys(MUSCLE_GROUP_LABELS) as MuscleGroup[]).map((m) => (
                  <option key={m} value={m}>
                    {MUSCLE_GROUP_LABELS[m]}
                  </option>
                ))}
              </select>
            </div>

            <div className="max-h-[480px] overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
              {filteredExercises.map((ex) => (
                <div key={ex.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-rose-50 text-[#E11D48] text-[10px] font-semibold">
                        {MUSCLE_GROUP_LABELS[ex.muscleGroup]}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                        {ex.equipment} • {DIFFICULTY_LABELS[ex.difficulty] || ex.difficulty}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-[#111827] mt-1">{ex.name}</p>
                    <p className="text-[11px] text-slate-500 line-clamp-1">{ex.instructions}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSaveExercise({ ...ex, isActive: !ex.isActive })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition ${
                      ex.isActive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}
                  >
                    {ex.isActive ? 'Đang bật' : 'Đã ẩn'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleCreateExercise}
            className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-200 space-y-3.5 self-start"
          >
            <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#E11D48]" />
              Thêm bài tập mới
            </h3>
            <div>
              <label className="text-xs font-semibold text-slate-600">Tên bài tập *</label>
              <input
                type="text"
                required
                value={newExName}
                onChange={(e) => setNewExName(e.target.value)}
                placeholder="VD: Đẩy vai máy Hammer Strength"
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#111827] focus:outline-none focus:border-[#E11D48]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Nhóm cơ chính</label>
              <select
                value={newExGroup}
                onChange={(e) => setNewExGroup(e.target.value as MuscleGroup)}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#111827]"
              >
                {(Object.keys(MUSCLE_GROUP_LABELS) as MuscleGroup[]).map((m) => (
                  <option key={m} value={m}>
                    {MUSCLE_GROUP_LABELS[m]}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold text-slate-600">Dụng cụ</label>
                <select
                  value={newExEquip}
                  onChange={(e) => setNewExEquip(e.target.value)}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#111827]"
                >
                  <option value="Barbell">Tạ đòn</option>
                  <option value="Dumbbell">Tạ đơn</option>
                  <option value="Machine">Máy tập</option>
                  <option value="Cable">Cáp kéo</option>
                  <option value="Bodyweight">Trọng lượng cơ thể</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Độ khó</label>
                <select
                  value={newExDiff}
                  onChange={(e) => setNewExDiff(e.target.value as ExerciseDifficulty)}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#111827]"
                >
                  <option value="BEGINNER">Cơ bản</option>
                  <option value="INTERMEDIATE">Trung bình</option>
                  <option value="ADVANCED">Nâng cao</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Hướng dẫn kỹ thuật</label>
              <textarea
                rows={3}
                value={newExInst}
                onChange={(e) => setNewExInst(e.target.value)}
                placeholder="Hướng dẫn tư thế & nhịp thở..."
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs text-[#111827] focus:outline-none focus:border-[#E11D48]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold transition"
            >
              Thêm vào kho bài tập
            </button>
          </form>
        </div>
      )}

      {/* ==================== TAB 3: KHO THỰC PHẨM ==================== */}
      {activeTab === 'FOODS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#111827]">
                Kho thực phẩm chuẩn hóa ({filteredFoods.length} / {foodItems.length} món)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Dữ liệu tham chiếu dinh dưỡng theo Bảng thành phần thực phẩm Việt Nam và tiêu chuẩn quốc tế.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={foodSearch}
                  onChange={(e) => setFoodSearch(e.target.value)}
                  placeholder="Tìm món ăn hoặc thực phẩm..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-[#111827] focus:outline-none focus:border-[#E11D48]"
                />
              </div>
              <select
                value={foodCat}
                onChange={(e) => setFoodCat(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#111827] focus:outline-none focus:border-[#E11D48]"
              >
                <option value="ALL">Tất cả nhóm</option>
                <option value="DAM">Giàu đạm</option>
                <option value="TINH_BOT">Tinh bột</option>
                <option value="MON_VIET">Món Việt</option>
                <option value="RAU_CU">Rau củ &amp; trái cây</option>
                <option value="CHAT_BEO">Chất béo tốt</option>
              </select>
            </div>

            <div className="max-h-[480px] overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
              {filteredFoods.map((f) => (
                <div key={f.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50/80">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[#111827] text-[10px] font-semibold">
                        {FOOD_SOURCE_LABELS[f.source] || f.source}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-rose-50 text-[#E11D48] text-[10px] font-semibold">
                        {FOOD_CATEGORY_LABELS[f.category] || f.category}
                      </span>
                      <span className="text-[11px] text-slate-500">{f.servingUnit}</span>
                    </div>
                    <p className="text-xs font-bold text-[#111827] mt-1">{f.name}</p>
                    <p className="text-[11px] text-slate-500">
                      <strong className="text-[#111827]">{f.calories} kcal</strong> • Đạm {f.proteinG}g • Tinh bột{' '}
                      {f.carbsG}g • Béo {f.fatG}g
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSaveFoodItem({ ...f, isActive: !f.isActive })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 transition ${
                      f.isActive
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-500 border border-slate-200'
                    }`}
                  >
                    {f.isActive ? 'Đang bật' : 'Đã ẩn'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleCreateFood}
            className="lg:col-span-4 bg-white rounded-2xl p-5 border border-slate-200 space-y-3.5 self-start"
          >
            <h3 className="text-sm font-bold text-[#111827] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#E11D48]" />
              Thêm thực phẩm mới
            </h3>
            <div>
              <label className="text-xs font-semibold text-slate-600">Tên thực phẩm / món ăn *</label>
              <input
                type="text"
                required
                value={newFoodName}
                onChange={(e) => setNewFoodName(e.target.value)}
                placeholder="VD: Miến gà xé phay (tô vừa)"
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#111827] focus:outline-none focus:border-[#E11D48]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold text-slate-600">Nhóm thực phẩm</label>
                <select
                  value={newFoodCat}
                  onChange={(e) => setNewFoodCat(e.target.value as any)}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-[#111827]"
                >
                  <option value="MON_VIET">Món Việt</option>
                  <option value="DAM">Giàu đạm</option>
                  <option value="TINH_BOT">Tinh bột</option>
                  <option value="RAU_CU">Rau củ &amp; trái cây</option>
                  <option value="CHAT_BEO">Chất béo tốt</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Đơn vị khẩu phần</label>
                <input
                  type="text"
                  value={newFoodUnit}
                  onChange={(e) => setNewFoodUnit(e.target.value)}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#111827]"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold text-slate-600">Calo (kcal)</label>
                <input
                  type="number"
                  value={newFoodCal}
                  onChange={(e) => setNewFoodCal(Number(e.target.value))}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#111827]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Đạm (g)</label>
                <input
                  type="number"
                  step={0.5}
                  value={newFoodPro}
                  onChange={(e) => setNewFoodPro(Number(e.target.value))}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#111827]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Tinh bột (g)</label>
                <input
                  type="number"
                  step={0.5}
                  value={newFoodCarb}
                  onChange={(e) => setNewFoodCarb(Number(e.target.value))}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#111827]"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Chất béo (g)</label>
                <input
                  type="number"
                  step={0.5}
                  value={newFoodFat}
                  onChange={(e) => setNewFoodFat(Number(e.target.value))}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#111827]"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold transition"
            >
              Thêm vào kho thực phẩm
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
