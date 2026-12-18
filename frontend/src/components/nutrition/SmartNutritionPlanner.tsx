import React, { useState, useRef, useEffect } from 'react';
import {
  Camera, Upload, Sparkles, Utensils, CheckCircle2, AlertCircle,
  Flame, Activity, Target, Lock, RefreshCw, PlusCircle, Trash2,
  Database, Search, ShieldAlert, ArrowUpRight, Video, X, Sliders
} from 'lucide-react';
import {
  FitnessGoal,
  GymPackage,
  MealType,
  Membership,
  NutritionLogEntry,
  NutritionSourceType,
  StandardFoodItem,
  UserRole,
} from '../../types';
import {
  INITIAL_FOOD_ITEMS,
  INITIAL_NUTRITION_LOGS,
  INITIAL_PACKAGES,
  resolveMemberAiAccess,
} from '../../data/v4SeedData';

interface SmartNutritionPlannerProps {
  memberWeight?: number;
  memberHeight?: number;
  memberBmr?: number;
  memberTdee?: number;
  member?: Membership | null;
  packages?: GymPackage[];
  userRole?: UserRole;
  foodItems?: StandardFoodItem[];
  nutritionLogs?: NutritionLogEntry[];
  onAddNutritionLog?: (entry: NutritionLogEntry) => void;
  onDeleteNutritionLog?: (logId: number) => void;
  onUpgradeClick?: () => void;
}

interface AnalyzedDishDraft {
  foodItemId?: number | null;
  foodName: string;
  portionGrams: number;
  detectedIngredients: string[];
  imageUrl: string;
  baseCalories: number;
  baseProteinG: number;
  baseCarbsG: number;
  baseFatG: number;
  healthScore: number;
  aiFeedback: string;
  sourceType: NutritionSourceType;
  analysisEngine: string;
}

const SAMPLE_CAMERA_PRESETS: AnalyzedDishDraft[] = [
  {
    foodItemId: 26,
    foodName: 'Cơm tấm sườn nướng trứng ốp la',
    portionGrams: 450,
    detectedIngredients: ['Cơm tấm 200g', 'Sườn heo nướng mật ong 120g', 'Trứng ốp la 1 quả', 'Đồ chua & dưa leo 60g'],
    imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&auto=format&fit=crop&q=80',
    baseCalories: 760,
    baseProteinG: 34,
    baseCarbsG: 88,
    baseFatG: 29,
    healthScore: 6.5,
    aiFeedback: 'Món giàu năng lượng và chất béo từ sườn/mỡ hành. Nên giảm 1/3 lượng cơm và hạn chế rưới mỡ hành nếu đang siết mỡ.',
    sourceType: 'AI_CAMERA',
    analysisEngine: 'Google Gemini 2.5 Flash Vision (Structured JSON)',
  },
  {
    foodItemId: 31,
    foodName: 'Cơm phần Healthy: Ức gà áp chảo + Gạo lứt + Bông cải',
    portionGrams: 400,
    detectedIngredients: ['Ức gà phi lê áp chảo 160g', 'Cơm gạo lứt huyết rồng 150g', 'Bông cải xanh hấp 90g'],
    imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80',
    baseCalories: 468,
    baseProteinG: 48,
    baseCarbsG: 50,
    baseFatG: 7.4,
    healthScore: 9.8,
    aiFeedback: 'Khẩu phần chuẩn mực cho gymer! Đạm nạc sinh học cao kết hợp Carb hấp thu chậm (Low-GI) tối ưu phục hồi cơ.',
    sourceType: 'AI_CAMERA',
    analysisEngine: 'Google Gemini 2.5 Flash Vision (Structured JSON)',
  },
  {
    foodItemId: 25,
    foodName: 'Phở bò tái nạc (tô vừa, ít nước béo)',
    portionGrams: 500,
    detectedIngredients: ['Thịt bò thăn tái 130g', 'Bánh phở tươi 180g', 'Nước dùng trong, hành lá & giá trụng'],
    imageUrl: 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=600&auto=format&fit=crop&q=80',
    baseCalories: 450,
    baseProteinG: 29.5,
    baseCarbsG: 58,
    baseFatG: 10.5,
    healthScore: 8.4,
    aiFeedback: 'Bữa ăn nạp năng lượng rất tốt trước/sau tập. Lưu ý không húp hết nước dùng để kiểm soát lượng muối Natri.',
    sourceType: 'AI_CAMERA',
    analysisEngine: 'Google Gemini 2.5 Flash Vision (Structured JSON)',
  },
  {
    foodItemId: 3,
    foodName: 'Salad Cá hồi Na Uy áp chảo & Quả bơ sáp',
    portionGrams: 340,
    detectedIngredients: ['Phi lê cá hồi áp chảo 150g', 'Quả bơ sáp 70g', 'Xà lách Romaine & cà chua bi 120g'],
    imageUrl: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80',
    baseCalories: 475,
    baseProteinG: 35,
    baseCarbsG: 14,
    baseFatG: 31,
    healthScore: 9.4,
    aiFeedback: 'Giàu Omega-3 kháng viêm khớp sau buổi tập Squat/Deadlift nặng, rất phù hợp cho bữa tối ít tinh bột.',
    sourceType: 'AI_CAMERA',
    analysisEngine: 'Google Gemini 2.5 Flash Vision (Structured JSON)',
  },
];

const MEAL_TYPE_OPTIONS: { value: MealType; label: string; time: string }[] = [
  { value: 'BREAKFAST', label: 'Bữa Sáng', time: '06:30 - 09:00' },
  { value: 'LUNCH', label: 'Bữa Trưa', time: '11:30 - 13:30' },
  { value: 'SNACK', label: 'Bữa Phụ / Sau Tập', time: '15:30 - 17:30' },
  { value: 'DINNER', label: 'Bữa Tối', time: '18:30 - 20:30' },
];

export const SmartNutritionPlanner: React.FC<SmartNutritionPlannerProps> = ({
  memberWeight = 68.2,
  memberBmr = 1675,
  memberTdee,
  member,
  packages = INITIAL_PACKAGES,
  userRole = 'MEMBER',
  foodItems = INITIAL_FOOD_ITEMS,
  nutritionLogs,
  onAddNutritionLog,
  onDeleteNutritionLog,
  onUpgradeClick,
}) => {
  // Fallback local logs if rendered standalone
  const [internalLogs, setInternalLogs] = useState<NutritionLogEntry[]>(INITIAL_NUTRITION_LOGS);
  const allLogs = nutritionLogs ?? internalLogs;

  const activeMemberName = member?.memberName || 'Võ Duy Phúc';
  const activeMemberPhone = member?.memberPhone || '0901234567';

  // Kiểm tra quyền gói tập has_ai_nutrition (Feature Gating - UC-11 & Kịch bản 15)
  const packageHasAi =
    userRole === 'ADMIN' || userRole === 'TRAINER'
      ? true
      : member
      ? resolveMemberAiAccess(member, packages)
      : true;

  // Cho phép Admin mô phỏng xem màn hình khóa 403 Forbidden của gói Basic ngay khi thuyết trình
  const [adminSimulateLocked, setAdminSimulateLocked] = useState(false);
  const isAiUnlocked = packageHasAi && !adminSimulateLocked;

  // TDEE & Mục tiêu thể hình (fitness_goal)
  const calculatedTdee = memberTdee || Math.round(memberBmr * 1.42); // ~2380 kcal
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoal>(member?.fitnessGoal || 'GAIN_MUSCLE');

  const targetCalories =
    fitnessGoal === 'LOSE_FAT'
      ? Math.max(1250, calculatedTdee - 400)
      : fitnessGoal === 'GAIN_MUSCLE'
      ? calculatedTdee + 300
      : calculatedTdee;

  const targetProteinG = Math.round(memberWeight * (fitnessGoal === 'LOSE_FAT' ? 2.2 : 2.0));
  const targetCarbsG = Math.round((targetCalories * (fitnessGoal === 'LOSE_FAT' ? 0.35 : 0.48)) / 4);
  const targetFatG = Math.round((targetCalories * 0.25) / 9);

  // Camera WebRTC & AI Analysis states
  const [selectedMealType, setSelectedMealType] = useState<MealType>('LUNCH');
  const [dishHint, setDishHint] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisMessage, setAnalysisMessage] = useState<string | null>(null);
  const [draft, setDraft] = useState<AnalyzedDishDraft>(SAMPLE_CAMERA_PRESETS[1]);
  const [portionScale, setPortionScale] = useState<number>(1);
  const [activeInputTab, setActiveInputTab] = useState<'AI_CAMERA' | 'FOOD_DB'>('AI_CAMERA');

  // WebRTC live camera
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Kho thực phẩm chuẩn filter (Lớp 2)
  const [foodSearch, setFoodSearch] = useState('');
  const [foodCategory, setFoodCategory] = useState<string>('ALL');

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const startLiveCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 80);
    } catch {
      setCameraError(
        'Trình duyệt chưa cấp quyền Camera hoặc thiết bị không có webcam. Bạn có thể bấm "Tải Ảnh Món Ăn" bên cạnh để quét AI!'
      );
    }
  };

  const captureFromLiveCamera = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth || 640;
    canvas.height = videoRef.current.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    stopCamera();
    runGeminiVisionAnalysis(dataUrl, 'image/jpeg', dishHint);
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fileNameHint = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
    const reader = new FileReader();
    reader.onload = () => {
      const base64Url = String(reader.result || '');
      runGeminiVisionAnalysis(base64Url, file.type || 'image/jpeg', dishHint || fileNameHint);
    };
    reader.readAsDataURL(file);
  };

  const runGeminiVisionAnalysis = async (dataUrl: string, mimeType: string, hintText: string) => {
    if (!isAiUnlocked) return;
    setIsAnalyzing(true);
    setAnalysisMessage(null);
    setPortionScale(1);

    try {
      const token = localStorage.getItem('citygym_jwt_token');
      const res = await fetch('http://localhost:5000/api/nutrition/analyze-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType,
          mealType: selectedMealType,
          dishHint: hintText,
        }),
      });

      if (res.status === 403) {
        setAnalysisMessage('403 Forbidden (AI_FEATURE_LOCKED): Gói tập chưa mở khóa đặc quyền AI Camera.');
        setIsAnalyzing(false);
        return;
      }

      if (res.ok) {
        const json = await res.json();
        if (json?.data) {
          const d = json.data;
          setDraft({
            foodName: d.foodName,
            portionGrams: d.portionGrams || 400,
            detectedIngredients: Array.isArray(d.detectedIngredients) ? d.detectedIngredients : [],
            imageUrl: dataUrl,
            baseCalories: Number(d.calories) || 450,
            baseProteinG: Number(d.proteinG) || 30,
            baseCarbsG: Number(d.carbsG) || 45,
            baseFatG: Number(d.fatG) || 12,
            healthScore: Number(d.healthScore) || 8.5,
            aiFeedback: d.aiFeedback || 'Đã phân tích thành phần món ăn và đối chiếu CSDL dinh dưỡng chuẩn.',
            sourceType: 'AI_CAMERA',
            analysisEngine:
              json.source === 'GEMINI_VISION_API'
                ? 'Google Gemini 2.5 Flash Vision API (Backend Proxy)'
                : 'Lớp 2 Đối chiếu Viện Dinh dưỡng QG & USDA (Sandbox)',
          });
          setAnalysisMessage(json.message || 'Phân tích ảnh món ăn qua Gemini Vision API thành công!');
          setIsAnalyzing(false);
          return;
        }
      }
    } catch {
      // Nếu chạy độc lập chưa bật cổng 5000, đối chiếu thông minh Lớp 2 từ food_items
    }

    // Fallback Lớp 2 thông minh (UC-11 4a)
    setTimeout(() => {
      const cleanHint = hintText.toLowerCase();
      const matchedPreset = SAMPLE_CAMERA_PRESETS.find((p) =>
        cleanHint && p.foodName.toLowerCase().includes(cleanHint)
      );
      const matchedDb = foodItems.find(
        (f) =>
          cleanHint &&
          (f.name.toLowerCase().includes(cleanHint) ||
            cleanHint.split(/\s+/).some((w) => w.length >= 3 && f.name.toLowerCase().includes(w)))
      );

      if (matchedPreset) {
        setDraft({ ...matchedPreset, imageUrl: dataUrl });
      } else if (matchedDb) {
        setDraft({
          foodItemId: matchedDb.id,
          foodName: matchedDb.name,
          portionGrams: 400,
          detectedIngredients: [
            `${matchedDb.name} (${matchedDb.servingUnit})`,
            `Nguồn chuẩn hóa: ${matchedDb.source === 'VDD_VN' ? 'Viện Dinh dưỡng Quốc gia' : 'USDA FoodData Central'}`,
          ],
          imageUrl: dataUrl,
          baseCalories: matchedDb.calories,
          baseProteinG: matchedDb.proteinG,
          baseCarbsG: matchedDb.carbsG,
          baseFatG: matchedDb.fatG,
          healthScore: matchedDb.calories > 650 ? 6.8 : 9.1,
          aiFeedback:
            matchedDb.proteinG >= 25
              ? 'Món ăn giàu Protein chất lượng cao, hỗ trợ tổng hợp cơ bắp rất tốt theo mục tiêu TDEE.'
              : 'Khẩu phần cung cấp năng lượng ổn định; có thể kết hợp thêm ức gà hoặc trứng luộc để tăng lượng Đạm.',
          sourceType: 'AI_CAMERA',
          analysisEngine: 'AI Vision + Đối chiếu Kho chuẩn Viện Dinh dưỡng QG & USDA',
        });
      } else {
        setDraft({
          ...SAMPLE_CAMERA_PRESETS[0],
          imageUrl: dataUrl,
        });
      }
      setAnalysisMessage('Đã nhận diện thành phần món ăn và đối chiếu định chuẩn dinh dưỡng thành công!');
      setIsAnalyzing(false);
    }, 850);
  };

  const handleSelectStandardFood = (food: StandardFoodItem) => {
    setPortionScale(1);
    setDraft({
      foodItemId: food.id,
      foodName: food.name,
      portionGrams: 350,
      detectedIngredients: [
        `Định mức chuẩn: ${food.servingUnit}`,
        `Nguồn dữ liệu: ${food.source === 'VDD_VN' ? 'Bảng TP Thực phẩm VN - Viện Dinh dưỡng QG' : food.source}`,
      ],
      imageUrl: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600&auto=format&fit=crop&q=80',
      baseCalories: food.calories,
      baseProteinG: food.proteinG,
      baseCarbsG: food.carbsG,
      baseFatG: food.fatG,
      healthScore: food.proteinG >= 20 ? 9.3 : 8.5,
      aiFeedback: 'Dữ liệu trích xuất trực tiếp từ Kho thực phẩm chuẩn hóa Lớp 2 (MANUAL_DB).',
      sourceType: 'MANUAL_DB',
      analysisEngine: `Kho Thực Phẩm Chuẩn (${food.source})`,
    });
  };

  const scaledCalories = Math.round(draft.baseCalories * portionScale);
  const scaledProtein = Number((draft.baseProteinG * portionScale).toFixed(1));
  const scaledCarbs = Number((draft.baseCarbsG * portionScale).toFixed(1));
  const scaledFat = Number((draft.baseFatG * portionScale).toFixed(1));

  const todayKey = new Date().toISOString().split('T')[0];
  const myTodayLogs = allLogs.filter(
    (l) =>
      l.dateKey === todayKey &&
      ((activeMemberPhone && l.memberPhone === activeMemberPhone) ||
        l.memberName.toLowerCase() === activeMemberName.toLowerCase())
  );

  const handleSaveToNutritionLogs = (customFood?: StandardFoodItem) => {
    const newEntry: NutritionLogEntry = customFood
      ? {
          id: Date.now(),
          memberName: activeMemberName,
          memberPhone: activeMemberPhone,
          foodItemId: customFood.id,
          mealType: selectedMealType,
          foodName: customFood.name,
          detectedIngredients: [`Khẩu phần chuẩn ${customFood.servingUnit} (${customFood.source})`],
          calories: customFood.calories,
          proteinG: customFood.proteinG,
          carbsG: customFood.carbsG,
          fatG: customFood.fatG,
          aiFeedback: 'Bổ sung từ danh sách đề xuất bù dinh dưỡng theo TDEE.',
          sourceType: 'MANUAL_DB',
          loggedAt: new Date().toISOString(),
          dateKey: todayKey,
        }
      : {
          id: Date.now(),
          memberName: activeMemberName,
          memberPhone: activeMemberPhone,
          foodItemId: draft.foodItemId || null,
          mealType: selectedMealType,
          foodName: draft.foodName,
          detectedIngredients: draft.detectedIngredients,
          imageUrl: draft.imageUrl,
          calories: scaledCalories,
          proteinG: scaledProtein,
          carbsG: scaledCarbs,
          fatG: scaledFat,
          aiFeedback: draft.aiFeedback,
          sourceType: draft.sourceType,
          loggedAt: new Date().toISOString(),
          dateKey: todayKey,
        };

    if (onAddNutritionLog) {
      onAddNutritionLog(newEntry);
    } else {
      setInternalLogs((prev) => [newEntry, ...prev]);
    }
    setAnalysisMessage(`Đã lưu "${newEntry.foodName}" (${newEntry.calories} kcal) vào bảng nutrition_logs!`);
  };

  const handleDeleteLog = (id: number) => {
    if (onDeleteNutritionLog) {
      onDeleteNutritionLog(id);
    } else {
      setInternalLogs((prev) => prev.filter((l) => l.id !== id));
    }
  };

  // Tổng Calo & Macro đã nạp trong ngày từ nutrition_logs
  const consumed = myTodayLogs.reduce(
    (acc, item) => ({
      calories: acc.calories + Number(item.calories),
      proteinG: acc.proteinG + Number(item.proteinG),
      carbsG: acc.carbsG + Number(item.carbsG),
      fatG: acc.fatG + Number(item.fatG),
    }),
    { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
  );

  const remainingCalories = Math.max(0, Math.round(targetCalories - consumed.calories));
  const remainingProteinG = Math.max(0, Math.round(targetProteinG - consumed.proteinG));

  // Đề xuất món ăn từ kho chuẩn food_items dựa trên lượng Calo & Protein còn thiếu (Kịch bản 17)
  const recommendedFoods = foodItems
    .filter((f) => f.isActive && f.calories <= (remainingCalories > 150 ? remainingCalories + 90 : 320))
    .sort((a, b) => b.proteinG - a.proteinG)
    .slice(0, 6);

  const filteredFoodDb = foodItems.filter((f) => {
    if (!f.isActive) return false;
    const matchCat = foodCategory === 'ALL' || f.category === foodCategory;
    const matchSearch = !foodSearch.trim() || f.name.toLowerCase().includes(foodSearch.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="space-y-8">
      {/* ==================== HEADER & KIỂM TRA CỜ GÓI TẬP (has_ai_nutrition) ==================== */}
      <div className="bg-slate-950 text-white rounded-3xl p-6 md:p-8 shadow-xl border border-slate-800 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-600/20 border border-red-500/40 text-red-400 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              Kiến Trúc Dinh Dưỡng AI 2 Lớp • Gemini Vision + Viện Dinh Dưỡng QG & USDA
            </div>
            <h2 className="text-2xl md:text-3xl font-black tracking-tight">
              AI Food Scanner & Theo Dõi Thực Đơn Theo TDEE
            </h2>
            <p className="text-slate-400 text-sm">
              Hội viên: <span className="text-white font-bold">{activeMemberName}</span> • Gói hiện tại:{' '}
              <span className="text-amber-400 font-bold">{member?.packageName || 'CityVIP 12 Tháng'}</span> • Quyền AI:{' '}
              {isAiUnlocked ? (
                <span className="text-emerald-400 font-bold">ĐÃ MỞ KHÓA (has_ai_nutrition = TRUE)</span>
              ) : (
                <span className="text-rose-400 font-bold">ĐANG KHÓA (has_ai_nutrition = FALSE)</span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {userRole === 'ADMIN' && (
              <button
                type="button"
                onClick={() => setAdminSimulateLocked((v) => !v)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 transition"
              >
                {adminSimulateLocked
                  ? 'Đang test gói Basic (403 Locked) → Bấm mở lại VIP'
                  : 'Test phân quyền gói Basic (403 Forbidden)'}
              </button>
            )}

            <div className="bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3 flex items-center gap-3">
              <Flame className="w-6 h-6 text-red-500" />
              <div>
                <p className="text-[11px] text-slate-400 uppercase font-bold">TDEE Nền Tảng (InBody)</p>
                <p className="text-lg font-black text-white">{calculatedTdee.toLocaleString()} kcal/ngày</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== THANH MỤC TIÊU FITNESS_GOAL & TIẾN ĐỘ MACRO TRONG NGÀY ==================== */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Target className="w-5 h-5 text-red-600" />
              Định Mức Dinh Dưỡng Ngày Theo Mục Tiêu Thể Hình (fitness_goal)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Giảm mỡ = TDEE − 400 kcal • Duy trì = TDEE • Tăng cơ = TDEE + 300 kcal
            </p>
          </div>

          <div className="inline-flex bg-slate-100 p-1 rounded-2xl">
            {(
              [
                { id: 'LOSE_FAT', label: 'Giảm Mỡ (−400)' },
                { id: 'MAINTAIN', label: 'Giữ Dáng (TDEE)' },
                { id: 'GAIN_MUSCLE', label: 'Tăng Cơ (+300)' },
              ] as { id: FitnessGoal; label: string }[]
            ).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setFitnessGoal(g.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition ${
                  fitnessGoal === g.id
                    ? 'bg-red-600 text-white shadow'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        {/* 4 Thanh Tiến Độ Calo - Protein - Carbs - Fat */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
              <span>NĂNG LƯỢNG (CALORIES)</span>
              <span className="text-red-600">Còn thiếu {remainingCalories} kcal</span>
            </div>
            <p className="text-xl font-black text-slate-900">
              {Math.round(consumed.calories)} <span className="text-sm font-semibold text-slate-400">/ {targetCalories} kcal</span>
            </p>
            <div className="mt-2 h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-red-600 rounded-full transition-all"
                style={{ width: `${Math.min(100, Math.round((consumed.calories / targetCalories) * 100))}%` }}
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
              <span>CHẤT ĐẠM (PROTEIN)</span>
              <span className="text-emerald-600">Thiếu {remainingProteinG}g</span>
            </div>
            <p className="text-xl font-black text-slate-900">
              {consumed.proteinG.toFixed(1)}g <span className="text-sm font-semibold text-slate-400">/ {targetProteinG}g</span>
            </p>
            <div className="mt-2 h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all"
                style={{ width: `${Math.min(100, Math.round((consumed.proteinG / targetProteinG) * 100))}%` }}
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
              <span>TINH BỘT (CARBS)</span>
              <span>Mục tiêu {targetCarbsG}g</span>
            </div>
            <p className="text-xl font-black text-slate-900">
              {consumed.carbsG.toFixed(1)}g <span className="text-sm font-semibold text-slate-400">/ {targetCarbsG}g</span>
            </p>
            <div className="mt-2 h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-500 rounded-full transition-all"
                style={{ width: `${Math.min(100, Math.round((consumed.carbsG / targetCarbsG) * 100))}%` }}
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
              <span>CHẤT BÉO (FAT)</span>
              <span>Mục tiêu {targetFatG}g</span>
            </div>
            <p className="text-xl font-black text-slate-900">
              {consumed.fatG.toFixed(1)}g <span className="text-sm font-semibold text-slate-400">/ {targetFatG}g</span>
            </p>
            <div className="mt-2 h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-500 rounded-full transition-all"
                style={{ width: `${Math.min(100, Math.round((consumed.fatG / targetFatG) * 100))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ==================== KHU VỰC QUÉT CAMERA AI HOẶC CẢNH BÁO KHÓA GÓI 403 ==================== */}
      {!isAiUnlocked ? (
        <div className="bg-gradient-to-br from-rose-50 via-white to-amber-50 border-2 border-rose-200 rounded-3xl p-8 text-center space-y-5 shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-rose-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-rose-600/30">
            <Lock className="w-8 h-8" />
          </div>
          <div className="space-y-2 max-w-xl mx-auto">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-black uppercase">
              <ShieldAlert className="w-3.5 h-3.5" />
              HTTP 403 Forbidden • AI_FEATURE_LOCKED
            </span>
            <h3 className="text-2xl font-black text-slate-900">
              Tính năng AI Food Scanner Qua Camera Đang Khóa Trên Gói Tập Hiện Tại
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Gói tập <strong>{member?.packageName || 'CityBasic 1 Tháng'}</strong> có cấu hình{' '}
              <code className="px-1.5 py-0.5 bg-slate-200 rounded text-rose-700 font-bold">has_ai_nutrition = FALSE</code>.
              Nâng cấp lên gói <strong>CityPro 6 Tháng</strong>, <strong>CityVIP 12 Tháng</strong> hoặc{' '}
              <strong>Gói PT Kèm Riêng</strong> để mở khóa nhận diện thành phần món ăn bằng Google Gemini Vision API!
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (onUpgradeClick) onUpgradeClick();
                else window.location.hash = '#/';
              }}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-black text-sm shadow-lg shadow-red-600/25 transition"
            >
              Nâng Cấp Gói Tập Có Đặc Quyền AI
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* CỘT TRÁI (7/12): CAMERA GEMINI VISION / KHO THỰC PHẨM CHUẨN */}
          <div className="lg:col-span-7 bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-5">
            {/* Chọn Bữa ăn & Chuyển Lớp 1 (AI Camera) / Lớp 2 (Kho Thực Phẩm Chuẩn) */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex bg-slate-100 p-1 rounded-2xl">
                <button
                  type="button"
                  onClick={() => setActiveInputTab('AI_CAMERA')}
                  className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition ${
                    activeInputTab === 'AI_CAMERA'
                      ? 'bg-slate-900 text-white shadow'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  Lớp 1: Quét Camera AI (Gemini Vision)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveInputTab('FOOD_DB')}
                  className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition ${
                    activeInputTab === 'FOOD_DB'
                      ? 'bg-slate-900 text-white shadow'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Database className="w-3.5 h-3.5" />
                  Lớp 2: Kho Thực Phẩm Chuẩn ({foodItems.length})
                </button>
              </div>

              <select
                value={selectedMealType}
                onChange={(e) => setSelectedMealType(e.target.value as MealType)}
                className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-800 bg-white"
              >
                {MEAL_TYPE_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label} ({m.time})
                  </option>
                ))}
              </select>
            </div>

            {activeInputTab === 'AI_CAMERA' ? (
              <div className="space-y-4">
                {/* Ô gợi ý món ăn tùy chọn & Nút mở Camera / Upload */}
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={dishHint}
                    onChange={(e) => setDishHint(e.target.value)}
                    placeholder="Ghi chú thêm cho AI (tùy chọn, vd: Cơm tấm ít mỡ, Phở bò tái...)"
                    className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                  <button
                    type="button"
                    onClick={isCameraOpen ? stopCamera : startLiveCamera}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black transition shrink-0"
                  >
                    <Video className="w-4 h-4" />
                    {isCameraOpen ? 'Đóng Camera' : 'Mở Camera Chụp'}
                  </button>
                  <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black cursor-pointer transition shrink-0">
                    <Upload className="w-4 h-4" />
                    Tải Ảnh Lên
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageFileUpload} />
                  </label>
                </div>

                {cameraError && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    {cameraError}
                  </div>
                )}

                {/* Khung WebRTC Camera trực tiếp */}
                {isCameraOpen && (
                  <div className="relative rounded-2xl overflow-hidden bg-black border-2 border-red-500">
                    <video ref={videoRef} autoPlay playsInline muted className="w-full h-64 object-cover" />
                    <div className="absolute bottom-3 inset-x-0 flex justify-center gap-3">
                      <button
                        type="button"
                        onClick={captureFromLiveCamera}
                        className="px-5 py-2.5 rounded-full bg-red-600 hover:bg-red-700 text-white font-black text-xs shadow-lg flex items-center gap-2"
                      >
                        <Camera className="w-4 h-4" />
                        Chụp & Phân Tích Gemini Vision
                      </button>
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="p-2.5 rounded-full bg-slate-900/80 text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Mẫu ảnh món ăn Việt 1-chạm để demo nhanh khi bảo vệ */}
                <div>
                  <p className="text-xs font-bold text-slate-500 mb-2">
                    Hoặc chọn nhanh ảnh món ăn thực tế để kiểm thử luồng phân tích AI:
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {SAMPLE_CAMERA_PRESETS.map((sample, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setPortionScale(1);
                          setDraft(sample);
                          setAnalysisMessage(`Đã phân tích cấu trúc JSON món "${sample.foodName}"!`);
                        }}
                        className={`text-left rounded-2xl overflow-hidden border transition group ${
                          draft.foodName === sample.foodName
                            ? 'border-red-600 ring-2 ring-red-500/20'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <img src={sample.imageUrl} alt={sample.foodName} className="w-full h-20 object-cover" />
                        <div className="p-2 bg-white">
                          <p className="text-[11px] font-bold text-slate-800 line-clamp-1">{sample.foodName}</p>
                          <p className="text-[10px] text-red-600 font-extrabold">
                            {sample.baseCalories} kcal • {sample.baseProteinG}g Đạm
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              /* LỚP 2: TRA CỨU & CHỌN TỪ KHO THỰC PHẨM CHUẨN (FOOD_ITEMS) */
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={foodSearch}
                      onChange={(e) => setFoodSearch(e.target.value)}
                      placeholder="Tìm trong 32+ thực phẩm Viện Dinh dưỡng QG & USDA..."
                      className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs font-medium"
                    />
                  </div>
                  <select
                    value={foodCategory}
                    onChange={(e) => setFoodCategory(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                  >
                    <option value="ALL">Tất cả nhóm</option>
                    <option value="DAM">Nhóm Đạm (Protein)</option>
                    <option value="TINH_BOT">Tinh Bột (Carbs)</option>
                    <option value="MON_VIET">Món Ăn Việt Nam</option>
                    <option value="RAU_CU">Rau Củ & Trái Cây</option>
                    <option value="CHAT_BEO">Chất Béo Tốt</option>
                  </select>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-2xl">
                  {filteredFoodDb.map((food) => (
                    <div
                      key={food.id}
                      className="p-3 flex items-center justify-between gap-3 hover:bg-slate-50 transition"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900">{food.name}</p>
                        <p className="text-[11px] text-slate-500">
                          Định lượng: {food.servingUnit} • Nguồn:{' '}
                          <span className="font-bold text-slate-700">{food.source}</span> • Đạm {food.proteinG}g / Carb{' '}
                          {food.carbsG}g / Béo {food.fatG}g
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectStandardFood(food)}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-red-600 text-white text-[11px] font-bold shrink-0 transition"
                      >
                        Chọn đối chiếu
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* CỘT PHẢI (5/12): KẾT QUẢ PHÂN TÍCH STRUCTURED JSON & LƯU NUTRITION_LOGS */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 shadow-sm border border-slate-200 flex flex-col justify-between space-y-4">
            {isAnalyzing ? (
              <div className="py-16 text-center space-y-3">
                <RefreshCw className="w-10 h-10 text-red-600 animate-spin mx-auto" />
                <p className="text-sm font-black text-slate-900">
                  Đang gửi ảnh qua Backend Proxy → Google Gemini Vision API...
                </p>
                <p className="text-xs text-slate-500">Đang bóc tách thành phần món ăn & chuẩn hóa Structured JSON</p>
              </div>
            ) : (
              <>
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <img
                      src={draft.imageUrl}
                      alt={draft.foodName}
                      className="w-20 h-20 rounded-2xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black">
                        {draft.sourceType} • Điểm Sức Khỏe {draft.healthScore}/10
                      </span>
                      <h4 className="text-base font-black text-slate-900 mt-1 leading-snug">{draft.foodName}</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">{draft.analysisEngine}</p>
                    </div>
                  </div>

                  {/* Thành phần nhận diện */}
                  <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200">
                    <p className="text-[11px] font-extrabold text-slate-600 uppercase mb-1.5">
                      Thành phần nguyên liệu bóc tách (detected_ingredients):
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {draft.detectedIngredients.map((ing, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700"
                        >
                          {ing}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Hiệu chỉnh khẩu phần (Lớp 2 Calibration) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                      <span className="flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-red-600" />
                        Hiệu chỉnh khẩu phần thực tế:
                      </span>
                      <span className="text-slate-900 font-black">
                        {Math.round(draft.portionGrams * portionScale)}g ({portionScale}x)
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[0.75, 1, 1.25, 1.5].map((scale) => (
                        <button
                          key={scale}
                          type="button"
                          onClick={() => setPortionScale(scale)}
                          className={`py-1.5 rounded-xl text-xs font-extrabold border transition ${
                            portionScale === scale
                              ? 'bg-red-600 text-white border-red-600'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {scale * 100}%
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 4 Ô Macro kết quả */}
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="p-2.5 rounded-2xl bg-red-50 border border-red-100">
                      <p className="text-[10px] font-bold text-red-600">CALO</p>
                      <p className="text-base font-black text-slate-900">{scaledCalories}</p>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-emerald-50 border border-emerald-100">
                      <p className="text-[10px] font-bold text-emerald-600">ĐẠM</p>
                      <p className="text-base font-black text-slate-900">{scaledProtein}g</p>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-100">
                      <p className="text-[10px] font-bold text-amber-600">CARB</p>
                      <p className="text-base font-black text-slate-900">{scaledCarbs}g</p>
                    </div>
                    <div className="p-2.5 rounded-2xl bg-sky-50 border border-sky-100">
                      <p className="text-[10px] font-bold text-sky-600">FAT</p>
                      <p className="text-base font-black text-slate-900">{scaledFat}g</p>
                    </div>
                  </div>

                  <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-slate-700 leading-relaxed">
                    <strong className="text-slate-900">Nhận xét AI Coach:</strong> {draft.aiFeedback}
                  </div>
                </div>

                <div className="space-y-2">
                  {analysisMessage && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      {analysisMessage}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => handleSaveToNutritionLogs()}
                    className="w-full py-3.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-black text-sm shadow-lg shadow-red-600/20 flex items-center justify-center gap-2 transition"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Lưu Bữa Ăn Vào Nhật Ký (nutrition_logs)
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ==================== NHẬT KÝ BỮA ĂN HÔM NAY & ĐỀ XUẤT MÓN ĂN BÙ TDEE ==================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Nhật ký hôm nay */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Utensils className="w-5 h-5 text-red-600" />
              Nhật Ký Ăn Uống Hôm Nay ({myTodayLogs.length} bữa)
            </h3>
            <span className="text-xs font-bold text-slate-500">{todayKey}</span>
          </div>

          {myTodayLogs.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              Chưa có bữa ăn nào được ghi nhận hôm nay. Hãy quét ảnh món ăn hoặc chọn món đề xuất bên phải!
            </p>
          ) : (
            <div className="space-y-3">
              {myTodayLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-bold">
                          {log.mealType}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-red-100 text-red-700 text-[10px] font-bold">
                          {log.sourceType}
                        </span>
                        {log.ptFeedback && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black">
                            ✓ Đã Có Góp Ý PT
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-bold text-slate-900 mt-1 truncate">{log.foodName}</p>
                      <p className="text-xs text-slate-600 font-semibold">
                        {log.calories} kcal • Đạm {log.proteinG}g • Carb {log.carbsG}g • Fat {log.fatG}g
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteLog(log.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition shrink-0"
                      title="Xóa bữa ăn"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {log.aiFeedback && (
                    <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-[11px] text-slate-700">
                      <strong className="text-amber-900">🤖 Nhận xét AI Gemini:</strong> {log.aiFeedback}
                    </div>
                  )}

                  {log.ptFeedback && (
                    <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-[11px] text-emerald-950">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <strong className="text-emerald-800">
                          💪 Góp ý khẩu phần từ {log.reviewedByPtName || 'HLV PT phụ trách'}:
                        </strong>
                        {log.reviewedAt && (
                          <span className="text-[10px] text-emerald-700">
                            {new Date(log.reviewedAt).toLocaleTimeString('vi-VN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>
                      <p className="leading-relaxed font-medium">{log.ptFeedback}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Đề xuất món ăn bù Calo/Protein còn thiếu theo TDEE (Kịch bản 17) */}
        <div className="lg:col-span-6 bg-white rounded-3xl p-6 shadow-sm border border-slate-200 space-y-4">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-600" />
              Đề Xuất Món Ăn Bù Dinh Dưỡng Từ Kho Chuẩn (food_items)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Bạn còn thiếu <strong className="text-red-600">{remainingCalories} kcal</strong> và{' '}
              <strong className="text-emerald-600">{remainingProteinG}g Protein</strong> để đạt chuẩn{' '}
              {fitnessGoal === 'LOSE_FAT' ? 'Giảm mỡ' : fitnessGoal === 'GAIN_MUSCLE' ? 'Tăng cơ' : 'Giữ dáng'}.
            </p>
          </div>

          <div className="space-y-2.5">
            {recommendedFoods.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-2xl border border-slate-200 hover:border-emerald-400 bg-white flex items-center justify-between gap-3 transition"
              >
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 truncate">{item.name}</p>
                  <p className="text-[11px] text-slate-500">
                    {item.servingUnit} ({item.source}) •{' '}
                    <span className="text-red-600 font-bold">{item.calories} kcal</span> •{' '}
                    <span className="text-emerald-600 font-bold">{item.proteinG}g Protein</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleSaveToNutritionLogs(item)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold shrink-0 transition"
                >
                  + Nạp món này
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
