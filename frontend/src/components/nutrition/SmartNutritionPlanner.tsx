import React, { useState, useRef, useEffect } from 'react';
import {
  Camera, Upload, Utensils, CheckCircle2, AlertCircle,
  Lock, RefreshCw, PlusCircle, Trash2,
  Search, ArrowUpRight, Video, X, Sliders, Sparkles, BookOpen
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
import { formatDateVN } from '../../utils/dateFormat';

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
  analysisLabel: string;
}

const SAMPLE_CAMERA_PRESETS: AnalyzedDishDraft[] = [
  {
    foodItemId: 26,
    foodName: 'Cơm tấm sườn nướng trứng ốp la',
    portionGrams: 450,
    detectedIngredients: ['Cơm tấm 200g', 'Sườn heo nướng 120g', 'Trứng ốp la 1 quả', 'Đồ chua & dưa leo 60g'],
    imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&auto=format&fit=crop&q=80',
    baseCalories: 760,
    baseProteinG: 34,
    baseCarbsG: 88,
    baseFatG: 29,
    healthScore: 6.5,
    aiFeedback: 'Món giàu năng lượng và chất béo từ sườn nướng. Nên giảm 1/3 lượng cơm và hạn chế mỡ hành nếu bạn đang giảm mỡ.',
    sourceType: 'AI_CAMERA',
    analysisLabel: 'Phân tích AI',
  },
  {
    foodItemId: 31,
    foodName: 'Ức gà áp chảo, cơm gạo lứt & bông cải',
    portionGrams: 400,
    detectedIngredients: ['Ức gà áp chảo 160g', 'Cơm gạo lứt 150g', 'Bông cải xanh hấp 90g'],
    imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80',
    baseCalories: 468,
    baseProteinG: 48,
    baseCarbsG: 50,
    baseFatG: 7.4,
    healthScore: 9.8,
    aiFeedback: 'Khẩu phần cân đối cho người tập luyện: đạm nạc cao kết hợp tinh bột hấp thu chậm giúp phục hồi cơ bắp hiệu quả.',
    sourceType: 'AI_CAMERA',
    analysisLabel: 'Phân tích AI',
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
    aiFeedback: 'Bữa ăn nạp năng lượng tốt trước hoặc sau buổi tập. Nên hạn chế uống hết nước dùng để kiểm soát lượng muối.',
    sourceType: 'AI_CAMERA',
    analysisLabel: 'Phân tích AI',
  },
  {
    foodItemId: 3,
    foodName: 'Salad cá hồi áp chảo & quả bơ sáp',
    portionGrams: 340,
    detectedIngredients: ['Phi lê cá hồi 150g', 'Quả bơ sáp 70g', 'Xà lách & cà chua bi 120g'],
    imageUrl: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80',
    baseCalories: 475,
    baseProteinG: 35,
    baseCarbsG: 14,
    baseFatG: 31,
    healthScore: 9.4,
    aiFeedback: 'Giàu Omega-3 hỗ trợ phục hồi cơ khớp sau buổi tập nặng, rất phù hợp cho bữa tối ít tinh bột.',
    sourceType: 'AI_CAMERA',
    analysisLabel: 'Phân tích AI',
  },
];

const MEAL_TYPE_OPTIONS: { value: MealType; label: string; time: string }[] = [
  { value: 'BREAKFAST', label: 'Bữa sáng', time: '06:30 - 09:00' },
  { value: 'LUNCH', label: 'Bữa trưa', time: '11:30 - 13:30' },
  { value: 'SNACK', label: 'Bữa phụ', time: '15:30 - 17:30' },
  { value: 'DINNER', label: 'Bữa tối', time: '18:30 - 20:30' },
];

const MEAL_TYPE_LABEL_MAP: Record<MealType, string> = {
  BREAKFAST: 'Bữa sáng',
  LUNCH: 'Bữa trưa',
  SNACK: 'Bữa phụ',
  DINNER: 'Bữa tối',
};

const stripViAccents = (str: string): string =>
  (str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();

const EN_TO_VI_FOOD_KEYWORDS: Record<string, string> = {
  chicken: 'uc ga',
  breast: 'uc ga',
  egg: 'trung',
  salmon: 'ca hoi',
  beef: 'bo',
  steak: 'bo',
  rice: 'com',
  pho: 'pho',
  noodle: 'bun',
  salad: 'salad',
  banana: 'chuoi',
  potato: 'khoai lang',
  oats: 'yen mach',
  whey: 'whey',
  pork: 'suon',
  shrimp: 'tom',
  broccoli: 'bong cai',
};

const isGenericCameraFilename = (name: string): boolean => {
  const clean = stripViAccents(name);
  if (!clean || clean.length < 3) return true;
  return /^(img|image|photo|pxl|dsc|screenshot|z\d+|media|file|capture|camera|whatsapp|messenger|download|untitled)[\s_\-\d]*$/i.test(
    clean
  );
};

const compressImageDataUrl = (dataUrl: string, maxDim = 800, quality = 0.78): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
};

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
  const [internalLogs, setInternalLogs] = useState<NutritionLogEntry[]>(INITIAL_NUTRITION_LOGS);
  const allLogs = nutritionLogs ?? internalLogs;

  const activeMemberName = member?.memberName || 'Võ Duy Phúc';
  const activeMemberPhone = member?.memberPhone || '0901234567';

  const packageHasAi =
    userRole === 'ADMIN' || userRole === 'TRAINER'
      ? true
      : member
      ? resolveMemberAiAccess(member, packages)
      : true;

  const [adminSimulateLocked, setAdminSimulateLocked] = useState(false);
  const isAiUnlocked = packageHasAi && !adminSimulateLocked;

  const calculatedTdee = memberTdee || Math.round(memberBmr * 1.42);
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

  // Camera & AI Analysis states — draft bắt đầu bằng null để hiện Empty State
  const [selectedMealType, setSelectedMealType] = useState<MealType>('LUNCH');
  const [dishHint, setDishHint] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisMessage, setAnalysisMessage] = useState<string | null>(null);
  const [analysisWarning, setAnalysisWarning] = useState<string | null>(null);
  const [lastUploadedImage, setLastUploadedImage] = useState<string | null>(null);
  const [draft, setDraft] = useState<AnalyzedDishDraft | null>(null);
  const [portionScale, setPortionScale] = useState<number>(1);
  const [activeInputTab, setActiveInputTab] = useState<'AI_CAMERA' | 'FOOD_DB'>('AI_CAMERA');
  const [bottomTab, setBottomTab] = useState<'LOGS' | 'SUGGESTIONS'>('LOGS');

  // Giữ tương thích key lưu sẵn trong localStorage nếu có (không phơi bày UI kỹ thuật cho hội viên)
  const storedGeminiKey = (() => {
    try {
      return localStorage.getItem('citygym_gemini_key') || '';
    } catch {
      return '';
    }
  })();

  // WebRTC live camera
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Danh mục món ăn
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
        'Trình duyệt chưa cấp quyền máy ảnh hoặc thiết bị không có camera. Bạn có thể chọn "Tải ảnh lên" để phân tích.'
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
    const rawFileHint = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ').trim();
    const usableFileHint = isGenericCameraFilename(rawFileHint) ? '' : rawFileHint;
    const reader = new FileReader();
    reader.onload = async () => {
      const rawBase64 = String(reader.result || '');
      const compressed = await compressImageDataUrl(rawBase64, 800, 0.78);
      runGeminiVisionAnalysis(compressed, 'image/jpeg', dishHint.trim() || usableFileHint);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const applyAiJsonResult = (d: any, imageUrl: string, msg?: string) => {
    setDraft({
      foodName: d.foodName,
      portionGrams: Number(d.portionGrams) || 300,
      detectedIngredients: Array.isArray(d.detectedIngredients) ? d.detectedIngredients : [],
      imageUrl,
      baseCalories: Number(d.calories) || 350,
      baseProteinG: Number(d.proteinG) || 25,
      baseCarbsG: Number(d.carbsG) || 20,
      baseFatG: Number(d.fatG) || 10,
      healthScore: Number(d.healthScore) || 8.5,
      aiFeedback: d.aiFeedback || 'Đã phân tích thành phần món ăn và ước tính giá trị dinh dưỡng.',
      sourceType: 'AI_CAMERA',
      analysisLabel: 'Phân tích AI',
    });
    setAnalysisWarning(null);
    setAnalysisMessage(msg || `Đã nhận diện món "${d.foodName}".`);
  };

  const matchFoodByHint = (hintText: string): { preset?: AnalyzedDishDraft; food?: StandardFoodItem } => {
    const rawNorm = stripViAccents(hintText);
    if (!rawNorm) return {};

    let expandedNorm = rawNorm;
    Object.entries(EN_TO_VI_FOOD_KEYWORDS).forEach(([en, vi]) => {
      if (rawNorm.includes(en)) expandedNorm += ' ' + vi;
    });

    const words = expandedNorm.split(/\s+/).filter((w) => w.length >= 2);

    let bestFood: StandardFoodItem | undefined;
    let bestScore = 0;
    for (const f of foodItems) {
      const fNorm = stripViAccents(f.name);
      if (fNorm.includes(rawNorm) || rawNorm.includes(fNorm)) {
        return { food: f };
      }
      const score = words.reduce((acc, w) => (fNorm.includes(w) ? acc + w.length : acc), 0);
      if (score > bestScore && score >= 4) {
        bestScore = score;
        bestFood = f;
      }
    }
    if (bestFood) return { food: bestFood };

    const matchedPreset = SAMPLE_CAMERA_PRESETS.find((p) => {
      const pNorm = stripViAccents(p.foodName);
      return words.some((w) => w.length >= 3 && pNorm.includes(w));
    });
    return { preset: matchedPreset };
  };

  const runGeminiVisionAnalysis = async (
    dataUrl: string,
    mimeType: string,
    hintText: string
  ) => {
    if (!isAiUnlocked) return;
    setIsAnalyzing(true);
    setAnalysisMessage(null);
    setAnalysisWarning(null);
    setLastUploadedImage(dataUrl);
    setPortionScale(1);

    const activeKey = storedGeminiKey.trim();
    const token = localStorage.getItem('citygym_jwt_token');
    const payload = JSON.stringify({
      imageBase64: dataUrl,
      mimeType,
      mealType: selectedMealType,
      dishHint: hintText,
    });

    // 1. Gọi Serverless Proxy (/api/analyze-meal)
    try {
      const res = await fetch('/api/analyze-meal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(activeKey ? { 'x-gemini-key': activeKey } : {}),
        },
        body: payload,
      });

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const json = await res.json();
        if (res.ok && json?.data) {
          applyAiJsonResult(json.data, dataUrl);
          setIsAnalyzing(false);
          return;
        }
        if (res.status === 422 && json?.code === 'NOT_FOOD_IMAGE') {
          setAnalysisWarning('Không nhận diện được món ăn rõ ràng trong ảnh. Hãy chụp gần hơn hoặc chọn từ danh mục món ăn.');
          setIsAnalyzing(false);
          return;
        }
      }
    } catch {
      // Thử tiếp máy chủ nội bộ nếu đang chạy localhost
    }

    // 2. Local backend fallback khi dev
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      try {
        const res = await fetch('http://localhost:5000/api/nutrition/analyze-image', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: payload,
        });

        if (res.status === 403) {
          setAnalysisWarning('Gói tập hiện tại chưa hỗ trợ phân tích món ăn bằng AI.');
          setIsAnalyzing(false);
          return;
        }

        if (res.ok) {
          const json = await res.json();
          if (json?.data && json.source === 'GEMINI_VISION_API') {
            applyAiJsonResult(json.data, dataUrl);
            setIsAnalyzing(false);
            return;
          }
        }
      } catch {
        // Fallback below
      }
    }

    // 3. Fallback dùng key đã lưu nếu có
    if (activeKey) {
      try {
        const cleanBase64 = dataUrl.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
        const directRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(activeKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `Bạn là chuyên gia dinh dưỡng thể hình Việt Nam. Phân tích ảnh món ăn này (bữa: ${selectedMealType}${hintText ? `, gợi ý: ${hintText}` : ''}). Trả về JSON gồm: isFood (boolean), foodName (string tiếng Việt chính xác đúng món trong ảnh), portionGrams (number), detectedIngredients (string[]), calories (number), proteinG (number), carbsG (number), fatG (number), healthScore (number 1-10), aiFeedback (string 2 câu tiếng Việt).`,
                    },
                    { inlineData: { mimeType, data: cleanBase64 } },
                  ],
                },
              ],
              generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
            }),
          }
        );

        if (directRes.ok) {
          const raw = await directRes.json();
          const txt = raw?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (txt) {
            const parsed = JSON.parse(txt);
            if (parsed.isFood === false) {
              setAnalysisWarning('Không nhận diện được món ăn trong ảnh. Bạn có thể chụp rõ hơn hoặc chọn từ danh mục món ăn.');
              setIsAnalyzing(false);
              return;
            }
            applyAiJsonResult(parsed, dataUrl);
            setIsAnalyzing(false);
            return;
          }
        }
      } catch {
        // Continue to honest fallback
      }
    }

    // 4. Đối chiếu trung thực theo gợi ý hoặc hướng dẫn chọn từ Danh mục món ăn
    const { preset, food } = matchFoodByHint(hintText);
    if (food) {
      setDraft({
        foodItemId: food.id,
        foodName: food.name,
        portionGrams: 300,
        detectedIngredients: [`Khẩu phần tiêu chuẩn: ${food.servingUnit}`],
        imageUrl: dataUrl,
        baseCalories: food.calories,
        baseProteinG: food.proteinG,
        baseCarbsG: food.carbsG,
        baseFatG: food.fatG,
        healthScore: food.proteinG >= 22 ? 9.4 : 8.2,
        aiFeedback:
          food.proteinG >= 25
            ? 'Món ăn giàu chất đạm, hỗ trợ tốt cho quá trình phục hồi và phát triển cơ bắp.'
            : 'Khẩu phần cung cấp năng lượng ổn định; bạn có thể kết hợp thêm ức gà hoặc trứng luộc để bổ sung đạm.',
        sourceType: 'MANUAL_DB',
        analysisLabel: 'Danh mục chuẩn',
      });
      setAnalysisMessage(`Đã đối chiếu món "${food.name}" từ danh mục chuẩn.`);
    } else if (preset) {
      setDraft({ ...preset, imageUrl: dataUrl });
      setAnalysisMessage(`Đã đối chiếu món "${preset.foodName}".`);
    } else {
      setAnalysisWarning(
        'Chưa thể tự nhận diện ảnh lúc này. Hãy nhập thêm tên món (ví dụ: ức gà, phở bò) hoặc chọn trực tiếp từ Danh mục món ăn.'
      );
      setActiveInputTab('FOOD_DB');
    }
    setIsAnalyzing(false);
  };

  const handleSelectStandardFood = (food: StandardFoodItem) => {
    setPortionScale(1);
    setAnalysisWarning(null);
    setDraft({
      foodItemId: food.id,
      foodName: food.name,
      portionGrams: 300,
      detectedIngredients: [`Khẩu phần chuẩn: ${food.servingUnit}`],
      imageUrl:
        lastUploadedImage ||
        'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600&auto=format&fit=crop&q=80',
      baseCalories: food.calories,
      baseProteinG: food.proteinG,
      baseCarbsG: food.carbsG,
      baseFatG: food.fatG,
      healthScore: food.proteinG >= 20 ? 9.3 : 8.5,
      aiFeedback: 'Thông tin dinh dưỡng được tính theo khẩu phần tiêu chuẩn. Bạn có thể điều chỉnh tỷ lệ khẩu phần bên dưới.',
      sourceType: 'MANUAL_DB',
      analysisLabel: 'Danh mục chuẩn',
    });
    setAnalysisMessage(`Đã chọn "${food.name}" (${food.calories} kcal • ${food.proteinG}g Đạm).`);
  };

  const scaledCalories = draft ? Math.round(draft.baseCalories * portionScale) : 0;
  const scaledProtein = draft ? Number((draft.baseProteinG * portionScale).toFixed(1)) : 0;
  const scaledCarbs = draft ? Number((draft.baseCarbsG * portionScale).toFixed(1)) : 0;
  const scaledFat = draft ? Number((draft.baseFatG * portionScale).toFixed(1)) : 0;

  const todayKey = new Date().toISOString().split('T')[0];
  const myTodayLogs = allLogs.filter(
    (l) =>
      l.dateKey === todayKey &&
      ((activeMemberPhone && l.memberPhone === activeMemberPhone) ||
        l.memberName.toLowerCase() === activeMemberName.toLowerCase())
  );

  const handleSaveToNutritionLogs = (customFood?: StandardFoodItem) => {
    if (!customFood && !draft) return;

    const newEntry: NutritionLogEntry = customFood
      ? {
          id: Date.now(),
          memberName: activeMemberName,
          memberPhone: activeMemberPhone,
          foodItemId: customFood.id,
          mealType: selectedMealType,
          foodName: customFood.name,
          detectedIngredients: [`Khẩu phần chuẩn ${customFood.servingUnit}`],
          calories: customFood.calories,
          proteinG: customFood.proteinG,
          carbsG: customFood.carbsG,
          fatG: customFood.fatG,
          aiFeedback: 'Món ăn bổ sung giúp cân bằng dinh dưỡng trong ngày.',
          sourceType: 'MANUAL_DB',
          loggedAt: new Date().toISOString(),
          dateKey: todayKey,
        }
      : {
          id: Date.now(),
          memberName: activeMemberName,
          memberPhone: activeMemberPhone,
          foodItemId: draft!.foodItemId || null,
          mealType: selectedMealType,
          foodName: draft!.foodName,
          detectedIngredients: draft!.detectedIngredients,
          imageUrl: draft!.imageUrl,
          calories: scaledCalories,
          proteinG: scaledProtein,
          carbsG: scaledCarbs,
          fatG: scaledFat,
          aiFeedback: draft!.aiFeedback,
          sourceType: draft!.sourceType,
          loggedAt: new Date().toISOString(),
          dateKey: todayKey,
        };

    if (onAddNutritionLog) {
      onAddNutritionLog(newEntry);
    } else {
      setInternalLogs((prev) => [newEntry, ...prev]);
    }
    setAnalysisMessage(`Đã lưu "${newEntry.foodName}" (${newEntry.calories} kcal) vào nhật ký hôm nay.`);
  };

  const handleDeleteLog = (id: number) => {
    if (onDeleteNutritionLog) {
      onDeleteNutritionLog(id);
    } else {
      setInternalLogs((prev) => prev.filter((l) => l.id !== id));
    }
  };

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

  const recommendedFoods = foodItems
    .filter((f) => f.isActive && f.calories <= (remainingCalories > 150 ? remainingCalories + 90 : 320))
    .sort((a, b) => b.proteinG - a.proteinG)
    .slice(0, 6);

  const filteredFoodDb = foodItems.filter((f) => {
    if (!f.isActive) return false;
    const matchCat = foodCategory === 'ALL' || f.category === foodCategory;
    const matchSearch =
      !foodSearch.trim() || stripViAccents(f.name).includes(stripViAccents(foodSearch));
    return matchCat && matchSearch;
  });

  const macroBars = [
    {
      label: 'Calo',
      current: Math.round(consumed.calories),
      target: targetCalories,
      unit: 'kcal',
      sub: `Còn ${remainingCalories} kcal`,
      accent: true,
    },
    {
      label: 'Đạm',
      current: Number(consumed.proteinG.toFixed(1)),
      target: targetProteinG,
      unit: 'g',
      sub: `Còn ${remainingProteinG}g`,
      accent: false,
    },
    {
      label: 'Tinh bột',
      current: Number(consumed.carbsG.toFixed(1)),
      target: targetCarbsG,
      unit: 'g',
      sub: `Mục tiêu ${targetCarbsG}g`,
      accent: false,
    },
    {
      label: 'Chất béo',
      current: Number(consumed.fatG.toFixed(1)),
      target: targetFatG,
      unit: 'g',
      sub: `Mục tiêu ${targetFatG}g`,
      accent: false,
    },
  ];

  return (
    <div className="space-y-5">
      {/* ==================== HEADER SÁNG TỐI GIẢN + 4 THANH TIẾN ĐỘ NGANG ==================== */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-[#111827] tracking-tight">
                AI Dinh dưỡng &amp; Thực đơn hôm nay
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  isAiUnlocked
                    ? 'bg-slate-50 text-[#111827] border-slate-200'
                    : 'bg-rose-50 text-[#E11D48] border-rose-200'
                }`}
              >
                {isAiUnlocked ? 'Quyền lợi AI: Đã mở khóa' : 'Quyền lợi AI: Chưa mở khóa'}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Gói <strong className="text-[#111827]">{member?.packageName || 'CityVIP 12 Tháng'}</strong> •
              Nhu cầu năng lượng chuẩn: <strong className="text-[#111827]">{calculatedTdee.toLocaleString()} kcal/ngày</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {userRole === 'ADMIN' && (
              <button
                type="button"
                onClick={() => setAdminSimulateLocked((v) => !v)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition"
              >
                {adminSimulateLocked ? 'Mở lại quyền VIP' : 'Xem thử gói cơ bản'}
              </button>
            )}

            <div className="inline-flex bg-slate-100 p-1 rounded-xl">
              {(
                [
                  { id: 'LOSE_FAT', label: 'Giảm mỡ' },
                  { id: 'MAINTAIN', label: 'Giữ dáng' },
                  { id: 'GAIN_MUSCLE', label: 'Tăng cơ' },
                ] as { id: FitnessGoal; label: string }[]
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setFitnessGoal(g.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                    fitnessGoal === g.id
                      ? 'bg-[#E11D48] text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#111827]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4 Thanh tiến độ ngang gọn gàng */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-1">
          {macroBars.map((bar) => {
            const pct = Math.min(100, Math.round((bar.current / Math.max(1, bar.target)) * 100));
            return (
              <div
                key={bar.label}
                className="px-3.5 py-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600">{bar.label}</span>
                  <span className="text-[11px] text-slate-400">{bar.sub}</span>
                </div>
                <div className="flex items-baseline gap-1">
                  <span className="text-lg font-bold text-[#111827] tabular-nums">{bar.current}</span>
                  <span className="text-xs text-slate-400">
                    / {bar.target} {bar.unit}
                  </span>
                </div>
                <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      bar.accent ? 'bg-[#E11D48]' : 'bg-[#111827]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ==================== PHÂN TÍCH MÓN ĂN HOẶC TRẠNG THÁI CHƯA MỞ KHÓA ==================== */}
      {!isAiUnlocked ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-[#E11D48] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 max-w-lg mx-auto">
            <h3 className="text-lg font-bold text-[#111827]">
              Tính năng AI phân tích món ăn chưa kích hoạt trên gói tập hiện tại
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Gói tập <strong className="text-[#111827]">{member?.packageName || 'CityBasic 1 Tháng'}</strong> chưa bao gồm
              quyền lợi AI Dinh dưỡng. Nâng cấp lên gói <strong className="text-[#111827]">CityPro</strong> hoặc{' '}
              <strong className="text-[#111827]">CityVIP</strong> để chụp ảnh món ăn và tự động tính Calo mỗi ngày.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (onUpgradeClick) onUpgradeClick();
              else window.location.hash = '#/';
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white font-semibold text-xs transition"
          >
            Xem các gói nâng cấp
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* CỘT TRÁI (7/12): CHỤP ẢNH / CHỌN MÓN */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="inline-flex bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveInputTab('AI_CAMERA')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                    activeInputTab === 'AI_CAMERA'
                      ? 'bg-white text-[#111827] shadow-sm'
                      : 'text-slate-600 hover:text-[#111827]'
                  }`}
                >
                  <Camera className="w-3.5 h-3.5" />
                  Quét ảnh món ăn
                </button>
                <button
                  type="button"
                  onClick={() => setActiveInputTab('FOOD_DB')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                    activeInputTab === 'FOOD_DB'
                      ? 'bg-white text-[#111827] shadow-sm'
                      : 'text-slate-600 hover:text-[#111827]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Danh mục món ăn ({foodItems.length})
                </button>
              </div>

              <select
                value={selectedMealType}
                onChange={(e) => setSelectedMealType(e.target.value as MealType)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-[#111827] bg-white focus:outline-none focus:border-[#E11D48]"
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
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={dishHint}
                    onChange={(e) => setDishHint(e.target.value)}
                    placeholder="Tên món gợi ý (không bắt buộc, vd: ức gà, phở bò...)"
                    className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-[#111827] focus:outline-none focus:border-[#E11D48]"
                  />
                  <button
                    type="button"
                    onClick={isCameraOpen ? stopCamera : startLiveCamera}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold transition shrink-0"
                  >
                    <Video className="w-3.5 h-3.5" />
                    {isCameraOpen ? 'Đóng camera' : 'Mở camera'}
                  </button>
                  <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111827] hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer transition shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    Tải ảnh lên
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageFileUpload} />
                  </label>
                </div>

                {cameraError && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-[#E11D48] shrink-0" />
                    {cameraError}
                  </div>
                )}

                {analysisWarning && (
                  <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 text-slate-700 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-[#E11D48] shrink-0 mt-0.5" />
                    <span>{analysisWarning}</span>
                  </div>
                )}

                {isCameraOpen && (
                  <div className="relative rounded-xl overflow-hidden bg-black border border-slate-200">
                    <video ref={videoRef} autoPlay playsInline muted className="w-full h-56 object-cover" />
                    <div className="absolute bottom-3 inset-x-0 flex justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={captureFromLiveCamera}
                        className="px-4 py-2 rounded-full bg-[#E11D48] hover:bg-[#BE123C] text-white font-semibold text-xs shadow flex items-center gap-1.5"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        Chụp &amp; phân tích
                      </button>
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="p-2 rounded-full bg-[#111827]/80 text-white"
                        aria-label="Đóng camera"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* Gợi ý mẫu chọn nhanh */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-500">Hoặc chọn nhanh món mẫu phổ biến:</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {SAMPLE_CAMERA_PRESETS.map((sample, idx) => {
                      const isSelected = draft?.foodName === sample.foodName;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setPortionScale(1);
                            setAnalysisWarning(null);
                            setDraft(sample);
                            setAnalysisMessage(null);
                          }}
                          className={`text-left rounded-xl overflow-hidden border transition ${
                            isSelected
                              ? 'border-[#E11D48] ring-1 ring-[#E11D48]'
                              : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <img src={sample.imageUrl} alt={sample.foodName} className="w-full h-20 object-cover" />
                          <div className="p-2 bg-white">
                            <p className="text-[11px] font-semibold text-[#111827] line-clamp-1">{sample.foodName}</p>
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              {sample.baseCalories} kcal • {sample.baseProteinG}g đạm
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              /* DANH MỤC MÓN ĂN CHUẨN */
              <div className="space-y-3">
                {analysisWarning && (
                  <div className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-200 text-slate-700 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-[#E11D48] shrink-0 mt-0.5" />
                    <span>{analysisWarning}</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={foodSearch}
                      onChange={(e) => setFoodSearch(e.target.value)}
                      placeholder="Tìm món ăn (ví dụ: ức gà, phở, trứng, cơm gạo lứt...)"
                      className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs text-[#111827] focus:outline-none focus:border-[#E11D48]"
                    />
                  </div>
                  <select
                    value={foodCategory}
                    onChange={(e) => setFoodCategory(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-[#111827] bg-white focus:outline-none focus:border-[#E11D48]"
                  >
                    <option value="ALL">Tất cả nhóm</option>
                    <option value="DAM">Nhóm đạm</option>
                    <option value="TINH_BOT">Tinh bột</option>
                    <option value="MON_VIET">Món Việt</option>
                    <option value="RAU_CU">Rau củ &amp; trái cây</option>
                    <option value="CHAT_BEO">Chất béo tốt</option>
                  </select>
                </div>

                <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl">
                  {filteredFoodDb.map((food) => (
                    <div
                      key={food.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50 transition"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#111827] truncate">{food.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {food.servingUnit} • {food.calories} kcal • Đạm {food.proteinG}g / Carb {food.carbsG}g / Béo {food.fatG}g
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectStandardFood(food)}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#E11D48] hover:text-[#E11D48] text-[#111827] text-[11px] font-semibold shrink-0 transition"
                      >
                        Chọn
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* CỘT PHẢI (5/12): EMPTY STATE HOẶC KẾT QUẢ PHÂN TÍCH */}
          <div className="lg:col-span-5 bg-white rounded-2xl p-5 border border-slate-200 flex flex-col justify-between">
            {isAnalyzing ? (
              <div className="my-auto py-12 text-center space-y-2.5">
                <RefreshCw className="w-7 h-7 text-[#E11D48] animate-spin mx-auto" />
                <p className="text-sm font-semibold text-[#111827]">Đang phân tích dinh dưỡng món ăn...</p>
                <p className="text-xs text-slate-500">Ước tính thành phần, năng lượng và hàm lượng chất đạm</p>
              </div>
            ) : !draft ? (
              /* EMPTY STATE KHI CHƯA CHỤP / CHƯA CHỌN MÓN */
              <div className="my-auto py-10 px-4 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-[#111827]">Chưa có món ăn nào được phân tích</h4>
                  <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
                    Chụp ảnh, tải ảnh bữa ăn lên hoặc chọn nhanh một món ở cột bên trái để xem chi tiết Calo và thành phần dinh dưỡng.
                  </p>
                </div>
              </div>
            ) : (
              /* CARD KẾT QUẢ PHÂN TÍCH */
              <div className="flex flex-col justify-between h-full space-y-4">
                <div className="space-y-3.5">
                  <div className="flex items-start gap-3">
                    <img
                      src={draft.imageUrl}
                      alt={draft.foodName}
                      className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                          {draft.analysisLabel} • Điểm dinh dưỡng {draft.healthScore}/10
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setDraft(null);
                            setAnalysisMessage(null);
                          }}
                          className="text-slate-400 hover:text-slate-700 p-0.5"
                          title="Xóa kết quả hiện tại"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <h4 className="text-sm font-bold text-[#111827] mt-1 leading-snug">{draft.foodName}</h4>
                    </div>
                  </div>

                  {/* Thành phần món ăn */}
                  {draft.detectedIngredients.length > 0 && (
                    <div className="bg-slate-50 rounded-xl p-3 border border-slate-200/80 space-y-1.5">
                      <p className="text-[11px] font-semibold text-slate-500">Thành phần món ăn</p>
                      <div className="flex flex-wrap gap-1.5">
                        {draft.detectedIngredients.map((ing, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-medium text-[#111827]"
                          >
                            {ing}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Hiệu chỉnh khẩu phần */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-slate-600">
                        <Sliders className="w-3.5 h-3.5 text-slate-400" />
                        Khẩu phần thực tế
                      </span>
                      <span className="font-semibold text-[#111827]">
                        {Math.round(draft.portionGrams * portionScale)}g ({portionScale}x)
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {[0.75, 1, 1.25, 1.5].map((scale) => (
                        <button
                          key={scale}
                          type="button"
                          onClick={() => setPortionScale(scale)}
                          className={`py-1.5 rounded-lg text-xs font-semibold border transition ${
                            portionScale === scale
                              ? 'bg-[#E11D48] text-white border-[#E11D48]'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {scale * 100}%
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 4 Chỉ số Macro kết quả */}
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div className="p-2 rounded-xl bg-rose-50/70 border border-rose-100">
                      <p className="text-[10px] font-semibold text-[#E11D48]">Calo</p>
                      <p className="text-sm font-bold text-[#111827] tabular-nums">{scaledCalories}</p>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                      <p className="text-[10px] font-semibold text-slate-500">Đạm</p>
                      <p className="text-sm font-bold text-[#111827] tabular-nums">{scaledProtein}g</p>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                      <p className="text-[10px] font-semibold text-slate-500">Tinh bột</p>
                      <p className="text-sm font-bold text-[#111827] tabular-nums">{scaledCarbs}g</p>
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-200/80">
                      <p className="text-[10px] font-semibold text-slate-500">Chất béo</p>
                      <p className="text-sm font-bold text-[#111827] tabular-nums">{scaledFat}g</p>
                    </div>
                  </div>

                  <p className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 leading-relaxed">
                    <strong className="text-[#111827]">Gợi ý dinh dưỡng:</strong> {draft.aiFeedback}
                  </p>
                </div>

                <div className="space-y-2 pt-1">
                  {analysisMessage && (
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[#111827] text-xs font-medium flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#E11D48] shrink-0" />
                      <span>{analysisMessage}</span>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => handleSaveToNutritionLogs()}
                    className="w-full py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                  >
                    <PlusCircle className="w-4 h-4" />
                    Lưu vào nhật ký
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== CỤM GỘP: NHẬT KÝ HÔM NAY & GỢI Ý MÓN BÙ DINH DƯỠNG ==================== */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="inline-flex bg-slate-100 p-1 rounded-xl self-start">
            <button
              type="button"
              onClick={() => setBottomTab('LOGS')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                bottomTab === 'LOGS'
                  ? 'bg-white text-[#111827] shadow-sm'
                  : 'text-slate-600 hover:text-[#111827]'
              }`}
            >
              <Utensils className="w-3.5 h-3.5" />
              Nhật ký ăn uống hôm nay ({myTodayLogs.length})
            </button>
            <button
              type="button"
              onClick={() => setBottomTab('SUGGESTIONS')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                bottomTab === 'SUGGESTIONS'
                  ? 'bg-white text-[#111827] shadow-sm'
                  : 'text-slate-600 hover:text-[#111827]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Gợi ý món bù dinh dưỡng ({recommendedFoods.length})
            </button>
          </div>

          <span className="text-xs text-slate-500">
            Ngày <strong className="text-[#111827]">{formatDateVN(todayKey)}</strong>
          </span>
        </div>

        {bottomTab === 'LOGS' ? (
          myTodayLogs.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              Chưa có bữa ăn nào trong hôm nay. Hãy quét ảnh món ăn hoặc chuyển sang tab{' '}
              <button
                type="button"
                onClick={() => setBottomTab('SUGGESTIONS')}
                className="text-[#E11D48] font-semibold hover:underline"
              >
                Gợi ý món bù dinh dưỡng
              </button>
              .
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {myTodayLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-[#111827] text-white text-[10px] font-semibold">
                          {MEAL_TYPE_LABEL_MAP[log.mealType] || log.mealType}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-600 text-[10px] font-medium">
                          {log.sourceType === 'AI_CAMERA' ? 'Phân tích AI' : 'Danh mục chuẩn'}
                        </span>
                        {log.ptFeedback && (
                          <span className="px-2 py-0.5 rounded bg-rose-50 text-[#E11D48] text-[10px] font-semibold">
                            Có góp ý từ HLV
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-[#111827] mt-1 truncate">{log.foodName}</p>
                      <p className="text-xs text-slate-500">
                        <strong className="text-[#111827]">{log.calories} kcal</strong> • Đạm {log.proteinG}g • Tinh bột{' '}
                        {log.carbsG}g • Béo {log.fatG}g
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteLog(log.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-[#E11D48] hover:bg-rose-50 transition shrink-0"
                      title="Xóa bữa ăn"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {log.aiFeedback && (
                    <p className="p-2.5 rounded-lg bg-white border border-slate-200/80 text-[11px] text-slate-600 leading-relaxed">
                      <strong className="text-[#111827]">Nhận xét:</strong> {log.aiFeedback}
                    </p>
                  )}

                  {log.ptFeedback && (
                    <div className="p-2.5 rounded-lg bg-white border-l-2 border-l-[#E11D48] border border-slate-200 text-[11px] text-slate-700">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <strong className="text-[#111827]">
                          Góp ý từ {log.reviewedByPtName || 'HLV phụ trách'}
                        </strong>
                        {log.reviewedAt && (
                          <span className="text-[10px] text-slate-400">
                            {new Date(log.reviewedAt).toLocaleTimeString('vi-VN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>
                      <p className="leading-relaxed">{log.ptFeedback}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-slate-500">
              Bạn còn thiếu <strong className="text-[#E11D48]">{remainingCalories} kcal</strong> và{' '}
              <strong className="text-[#111827]">{remainingProteinG}g đạm</strong> cho mục tiêu{' '}
              {fitnessGoal === 'LOSE_FAT' ? 'Giảm mỡ' : fitnessGoal === 'GAIN_MUSCLE' ? 'Tăng cơ' : 'Giữ dáng'}.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {recommendedFoods.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border border-slate-200 hover:border-slate-300 bg-white flex items-center justify-between gap-3 transition"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111827] truncate">{item.name}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {item.servingUnit} • <strong className="text-[#111827]">{item.calories} kcal</strong> •{' '}
                      <span>{item.proteinG}g đạm</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSaveToNutritionLogs(item)}
                    className="px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-[#E11D48] text-white text-[11px] font-semibold shrink-0 transition"
                  >
                    + Thêm
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
