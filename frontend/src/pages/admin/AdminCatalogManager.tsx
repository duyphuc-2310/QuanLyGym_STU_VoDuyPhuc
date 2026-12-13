import React, { useState } from 'react';
import {
  Package, Dumbbell, Utensils, Sparkles, Plus, CheckCircle2,
  Search, RefreshCw, ToggleLeft, ToggleRight, Database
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
      `Đã cập nhật gói "${pkg.name}": has_ai_nutrition = ${updated.hasAiNutrition ? 'TRUE (Mở khóa AI Camera)' : 'FALSE (Khóa AI Camera)'}!`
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
        pkgHasAi ? 'Mở khóa AI Dinh dưỡng Gemini Vision' : 'Không bao gồm AI Camera',
      ],
    };
    onSavePackage(created);
    setPkgCode('');
    setPkgName('');
    setBannerMsg(`Đã thêm gói tập "${created.name}" vào danh mục packages!`);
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
    setBannerMsg(`Đã thêm bài tập "${created.name}" vào kho exercises!`);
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
    setBannerMsg(`Đã bổ sung món "${created.name}" vào kho thực phẩm chuẩn food_items!`);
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
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* HEADER */}
      <div className="bg-slate-950 text-white rounded-3xl p-6 md:p-8 shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600/20 border border-red-500/40 text-red-400 text-xs font-black uppercase">
            <Database className="w-3.5 h-3.5" />
            Quản Trị Dữ Liệu Chuẩn v4 • Bảng PACKAGES, EXERCISES & FOOD_ITEMS
          </span>
          <h1 className="text-2xl md:text-3xl font-black">
            Cấu Hình Gói Tập AI & Quản Trị Kho Bài Tập / Thực Phẩm Chuẩn
          </h1>
          <p className="text-xs text-slate-400">
            Bật/tắt cờ đặc quyền <code className="text-amber-300">has_ai_nutrition</code> theo từng gói tập, đồng bộ
            kho bài tập Free Exercise DB (GitHub) và danh mục thực phẩm Viện Dinh dưỡng QG & USDA.
          </p>
        </div>

        <div className="inline-flex bg-slate-900 p-1.5 rounded-2xl border border-slate-800 self-start">
          <button
            type="button"
            onClick={() => setActiveTab('PACKAGES')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 transition ${
              activeTab === 'PACKAGES' ? 'bg-red-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Package className="w-4 h-4" />
            Gói Tập AI ({packages.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('EXERCISES')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 transition ${
              activeTab === 'EXERCISES' ? 'bg-red-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Dumbbell className="w-4 h-4" />
            Kho Bài Tập ({exercises.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('FOODS')}
            className={`px-4 py-2.5 rounded-xl text-xs font-black flex items-center gap-2 transition ${
              activeTab === 'FOODS' ? 'bg-red-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Utensils className="w-4 h-4" />
            Kho Thực Phẩm ({foodItems.length})
          </button>
        </div>
      </div>

      {bannerMsg && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          {bannerMsg}
        </div>
      )}

      {/* ==================== TAB 1: QUẢN LÝ GÓI TẬP & CÔNG TẮC HAS_AI_NUTRITION ==================== */}
      {activeTab === 'PACKAGES' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-red-600" />
              Danh Mục Gói Tập & Phân Quyền Mở Khóa AI Dinh Dưỡng (has_ai_nutrition)
            </h3>

            <div className="space-y-3">
              {packages.map((pkg) => (
                <div
                  key={pkg.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-black">
                        {pkg.code}
                      </span>
                      <h4 className="text-sm font-black text-slate-900">{pkg.name}</h4>
                      <span className="text-xs font-black text-red-600">
                        {pkg.price.toLocaleString('vi-VN')} đ
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      Thời hạn: <strong>{pkg.durationDays} ngày</strong> • Số buổi PT: <strong>{pkg.ptSessions}</strong>{' '}
                      • Bảo lưu tối đa: <strong>{pkg.maxFreezeDays} ngày</strong>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTogglePackageAi(pkg)}
                    className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 transition shrink-0 ${
                      pkg.hasAiNutrition
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    }`}
                  >
                    {pkg.hasAiNutrition ? (
                      <>
                        <ToggleRight className="w-5 h-5" />
                        AI Dinh Dưỡng: BẬT (TRUE)
                      </>
                    ) : (
                      <>
                        <ToggleLeft className="w-5 h-5" />
                        AI Dinh Dưỡng: TẮT (FALSE)
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleCreatePackage}
            className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3.5 self-start"
          >
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Plus className="w-5 h-5 text-red-600" />
              Tạo Gói Tập Mới
            </h3>

            <div>
              <label className="text-xs font-bold text-slate-600">Mã gói (code) *</label>
              <input
                type="text"
                required
                value={pkgCode}
                onChange={(e) => setPkgCode(e.target.value)}
                placeholder="VD: CITY_AI_3M"
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Tên gói hiển thị *</label>
              <input
                type="text"
                required
                value={pkgName}
                onChange={(e) => setPkgName(e.target.value)}
                placeholder="VD: CityAI Smart 3 Tháng"
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-xs font-bold text-slate-600">Loại gói</label>
                <select
                  value={pkgType}
                  onChange={(e) => setPkgType(e.target.value as PackageTypeEnum)}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                >
                  <option value="TIME_BASED">TIME_BASED</option>
                  <option value="PT_SESSION">PT_SESSION</option>
                  <option value="COMBO">COMBO</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Giá bán (VNĐ)</label>
                <input
                  type="number"
                  value={pkgPrice}
                  onChange={(e) => setPkgPrice(Number(e.target.value))}
                  className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] font-bold text-slate-600">Số ngày</label>
                <input
                  type="number"
                  value={pkgDurationDays}
                  onChange={(e) => setPkgDurationDays(Number(e.target.value))}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600">Buổi PT</label>
                <input
                  type="number"
                  value={pkgPtSessions}
                  onChange={(e) => setPkgPtSessions(Number(e.target.value))}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-slate-600">Bảo lưu</label>
                <input
                  type="number"
                  value={pkgFreeze}
                  onChange={(e) => setPkgFreeze(Number(e.target.value))}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 cursor-pointer">
              <input
                type="checkbox"
                checked={pkgHasAi}
                onChange={(e) => setPkgHasAi(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
              <span className="text-xs font-extrabold text-emerald-900">
                Mở khóa đặc quyền AI Dinh dưỡng (has_ai_nutrition = TRUE)
              </span>
            </label>

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-black transition"
            >
              Lưu Gói Tập Vào Hệ Thống
            </button>
          </form>
        </div>
      )}

      {/* ==================== TAB 2: KHO BÀI TẬP CHUẨN FREE EXERCISE DB (GITHUB) ==================== */}
      {activeTab === 'EXERCISES' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-black text-slate-900">
                  Kho Bài Tập Chuẩn Hóa ({filteredExercises.length} / {exercises.length} bài)
                </h3>
                <p className="text-xs text-slate-500">
                  Nguồn seed: <code>github.com/yuhonas/free-exercise-db</code> (6 nhóm cơ Việt hóa)
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onResetGithubExercises(INITIAL_EXERCISES);
                  setBannerMsg('Đã đồng bộ chuẩn 64 bài tập gốc từ Free Exercise DB (GitHub) không trùng external_id!');
                }}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-red-600 text-white text-xs font-black flex items-center gap-1.5 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Đồng Bộ Free Exercise DB (GitHub)
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={exSearch}
                  onChange={(e) => setExSearch(e.target.value)}
                  placeholder="Tìm theo tên bài tập hoặc mã external_id..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <select
                value={exMuscle}
                onChange={(e) => setExMuscle(e.target.value as MuscleGroup | 'ALL')}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              >
                <option value="ALL">Tất cả 6 nhóm cơ</option>
                {(Object.keys(MUSCLE_GROUP_LABELS) as MuscleGroup[]).map((m) => (
                  <option key={m} value={m}>
                    {MUSCLE_GROUP_LABELS[m]}
                  </option>
                ))}
              </select>
            </div>

            <div className="max-h-[480px] overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-2xl">
              {filteredExercises.map((ex) => (
                <div key={ex.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 text-[10px] font-black">
                        {MUSCLE_GROUP_LABELS[ex.muscleGroup]}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                        {ex.equipment} • {ex.difficulty}
                      </span>
                      {ex.externalId && (
                        <code className="text-[10px] text-slate-400">id: {ex.externalId}</code>
                      )}
                    </div>
                    <p className="text-xs font-black text-slate-900 mt-1">{ex.name}</p>
                    <p className="text-[11px] text-slate-500 line-clamp-1">{ex.instructions}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSaveExercise({ ...ex, isActive: !ex.isActive })}
                    className={`px-3 py-1 rounded-lg text-[11px] font-black shrink-0 ${
                      ex.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-500'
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
            className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3.5 self-start"
          >
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Plus className="w-5 h-5 text-red-600" />
              Thêm Bài Tập Mới (exercises)
            </h3>
            <div>
              <label className="text-xs font-bold text-slate-600">Tên bài tập *</label>
              <input
                type="text"
                required
                value={newExName}
                onChange={(e) => setNewExName(e.target.value)}
                placeholder="VD: Đẩy vai máy Hammer Strength"
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Nhóm cơ chính</label>
              <select
                value={newExGroup}
                onChange={(e) => setNewExGroup(e.target.value as MuscleGroup)}
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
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
                <label className="text-xs font-bold text-slate-600">Dụng cụ</label>
                <select
                  value={newExEquip}
                  onChange={(e) => setNewExEquip(e.target.value)}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                >
                  <option value="Barbell">Barbell</option>
                  <option value="Dumbbell">Dumbbell</option>
                  <option value="Machine">Machine</option>
                  <option value="Cable">Cable</option>
                  <option value="Bodyweight">Bodyweight</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Độ khó</label>
                <select
                  value={newExDiff}
                  onChange={(e) => setNewExDiff(e.target.value as ExerciseDifficulty)}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                >
                  <option value="BEGINNER">BEGINNER</option>
                  <option value="INTERMEDIATE">INTERMEDIATE</option>
                  <option value="ADVANCED">ADVANCED</option>
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-600">Hướng dẫn kỹ thuật</label>
              <textarea
                rows={3}
                value={newExInst}
                onChange={(e) => setNewExInst(e.target.value)}
                placeholder="Hướng dẫn tư thế & nhịp thở..."
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-black transition"
            >
              Thêm Vào Kho Bài Tập
            </button>
          </form>
        </div>
      )}

      {/* ==================== TAB 3: KHO THỰC PHẨM CHUẨN (FOOD_ITEMS) ==================== */}
      {activeTab === 'FOODS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-black text-slate-900">
                Kho Thực Phẩm & Món Ăn Chuẩn Hóa ({filteredFoods.length} / {foodItems.length} món)
              </h3>
              <p className="text-xs text-slate-500">
                Nguồn chuẩn hóa: Bảng thành phần thực phẩm Việt Nam (Viện Dinh dưỡng QG - VDD_VN) & USDA FoodData Central
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={foodSearch}
                  onChange={(e) => setFoodSearch(e.target.value)}
                  placeholder="Tìm món ăn hoặc thực phẩm..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <select
                value={foodCat}
                onChange={(e) => setFoodCat(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              >
                <option value="ALL">Tất cả nhóm</option>
                <option value="DAM">DAM (Giàu Đạm)</option>
                <option value="TINH_BOT">TINH_BOT</option>
                <option value="MON_VIET">MON_VIET</option>
                <option value="RAU_CU">RAU_CU</option>
                <option value="CHAT_BEO">CHAT_BEO</option>
              </select>
            </div>

            <div className="max-h-[480px] overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-2xl">
              {filteredFoods.map((f) => (
                <div key={f.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-slate-50">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-black">
                        {f.source}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                        {f.category}
                      </span>
                      <span className="text-[11px] text-slate-500">{f.servingUnit}</span>
                    </div>
                    <p className="text-xs font-black text-slate-900 mt-1">{f.name}</p>
                    <p className="text-[11px] text-slate-600 font-semibold">
                      {f.calories} kcal • Protein {f.proteinG}g • Carbs {f.carbsG}g • Fat {f.fatG}g
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSaveFoodItem({ ...f, isActive: !f.isActive })}
                    className={`px-3 py-1 rounded-lg text-[11px] font-black shrink-0 ${
                      f.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-500'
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
            className="lg:col-span-4 bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-3.5 self-start"
          >
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Plus className="w-5 h-5 text-red-600" />
              Thêm Thực Phẩm Mới (food_items)
            </h3>
            <div>
              <label className="text-xs font-bold text-slate-600">Tên thực phẩm / món ăn *</label>
              <input
                type="text"
                required
                value={newFoodName}
                onChange={(e) => setNewFoodName(e.target.value)}
                placeholder="VD: Miến gà xé phay (tô vừa)"
                className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-bold text-slate-600">Nhóm</label>
                <select
                  value={newFoodCat}
                  onChange={(e) => setNewFoodCat(e.target.value as any)}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                >
                  <option value="MON_VIET">MON_VIET</option>
                  <option value="DAM">DAM</option>
                  <option value="TINH_BOT">TINH_BOT</option>
                  <option value="RAU_CU">RAU_CU</option>
                  <option value="CHAT_BEO">CHAT_BEO</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Đơn vị khẩu phần</label>
                <input
                  type="text"
                  value={newFoodUnit}
                  onChange={(e) => setNewFoodUnit(e.target.value)}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-bold text-slate-600">Calories (kcal)</label>
                <input
                  type="number"
                  value={newFoodCal}
                  onChange={(e) => setNewFoodCal(Number(e.target.value))}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Protein (g)</label>
                <input
                  type="number"
                  step={0.5}
                  value={newFoodPro}
                  onChange={(e) => setNewFoodPro(Number(e.target.value))}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Carbs (g)</label>
                <input
                  type="number"
                  step={0.5}
                  value={newFoodCarb}
                  onChange={(e) => setNewFoodCarb(Number(e.target.value))}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-600">Fat (g)</label>
                <input
                  type="number"
                  step={0.5}
                  value={newFoodFat}
                  onChange={(e) => setNewFoodFat(Number(e.target.value))}
                  className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-black transition"
            >
              Thêm Vào Kho Thực Phẩm Chuẩn
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
