import {
  GymPackage,
  StandardFoodItem,
  ExerciseItem,
  NutritionLogEntry,
  WorkoutPlanEntry,
  Membership,
  MuscleGroup,
  PtProfileConfig,
  PtScheduleEntry,
  PtReviewEntry,
  PtPayrollEntry,
} from '../types';

const ghImg = (id: string) =>
  `https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/${id}/0.jpg`;

export const MUSCLE_GROUP_LABELS: Record<MuscleGroup, string> = {
  CHEST: 'Ngực (Chest)',
  BACK: 'Lưng & Xô (Back)',
  LEGS: 'Chân & Mông (Legs)',
  SHOULDERS: 'Cơ Vai (Shoulders)',
  ARMS: 'Tay Trước & Sau (Arms)',
  CORE_CARDIO: 'Bụng & Cardio (Core)',
};

export const DAY_OF_WEEK_LABELS: Record<number, string> = {
  2: 'Thứ 2',
  3: 'Thứ 3',
  4: 'Thứ 4',
  5: 'Thứ 5',
  6: 'Thứ 6',
  7: 'Thứ 7',
  8: 'Chủ Nhật',
};

// 1. DANH MỤC GÓI TẬP (Bảng PACKAGES - kèm cờ đặc quyền has_ai_nutrition)
export const INITIAL_PACKAGES: GymPackage[] = [
  {
    id: 1,
    code: 'CITY_BASIC_1M',
    name: 'CityBasic 1 Tháng',
    packageType: 'TIME_BASED',
    price: 650000,
    durationDays: 30,
    durationMonths: 1,
    ptSessions: 0,
    maxFreezeDays: 0,
    hasAiNutrition: false,
    isActive: true,
    description: 'Tập luyện tự do không giới hạn khung giờ, miễn phí tủ locker & nước uống.',
    features: ['Full khu tạ & máy Cardio', 'Thẻ QR động 60s', 'Không bao gồm AI Camera Dinh dưỡng'],
  },
  {
    id: 2,
    code: 'CITY_PRO_6M',
    name: 'CityPro 6 Tháng',
    packageType: 'COMBO',
    price: 3200000,
    durationDays: 180,
    durationMonths: 6,
    ptSessions: 5,
    maxFreezeDays: 30,
    hasAiNutrition: true,
    isActive: true,
    isPopular: true,
    description: 'Toàn quyền Gym & GroupX, tặng 05 buổi PT, mở khóa AI Food Scanner & bảo lưu 30 ngày.',
    features: ['05 buổi kèm PT 1-1', 'Mở khóa AI Food Scanner (Gemini Vision)', 'Bảo lưu tối đa 30 ngày'],
  },
  {
    id: 3,
    code: 'CITY_VIP_12M',
    name: 'CityVIP 12 Tháng',
    packageType: 'COMBO',
    price: 5800000,
    durationDays: 365,
    durationMonths: 12,
    ptSessions: 20,
    maxFreezeDays: 60,
    hasAiNutrition: true,
    isActive: true,
    description: 'Đặc quyền VIP toàn diện, 20 buổi PT 1-1, Giáo án cá nhân hóa & AI Dinh dưỡng Camera.',
    features: ['20 buổi PT + Giáo án cá nhân hóa', 'Mở khóa AI Dinh dưỡng Gemini Vision', 'Bảo lưu 60 ngày & Chuyển nhượng'],
  },
  {
    id: 4,
    code: 'PT_12_SESSIONS',
    name: 'Gói PT Kèm Riêng 12 Buổi',
    packageType: 'PT_SESSION',
    price: 4200000,
    durationDays: 60,
    durationMonths: 2,
    ptSessions: 12,
    maxFreezeDays: 15,
    hasAiNutrition: true,
    isActive: true,
    description: 'Huấn luyện 1-1 chuyên sâu 60 phút/buổi, giao giáo án tuần & theo dõi Macro bằng AI.',
    features: ['12 buổi PT 1-1 chuyên sâu', 'Giáo án Free Exercise DB riêng', 'Mở khóa AI Food Scanner'],
  },
];

// Hàm kiểm tra quyền has_ai_nutrition của hội viên dựa trên danh mục packages hiện tại
export const resolveMemberAiAccess = (
  member: Membership | null | undefined,
  packages: GymPackage[]
): boolean => {
  if (!member) return false;
  if (member.status !== 'ACTIVE') return false;

  const matchedPkg = packages.find(
    (p) =>
      (member.packageCode && p.code.toLowerCase() === member.packageCode.toLowerCase()) ||
      p.name.toLowerCase() === member.packageName.toLowerCase() ||
      member.packageName.toLowerCase().includes(p.name.toLowerCase())
  );

  if (matchedPkg) {
    return Boolean(matchedPkg.hasAiNutrition);
  }
  if (typeof member.hasAiNutrition === 'boolean') {
    return member.hasAiNutrition;
  }
  // Mặc định các gói Basic không có AI, các gói Pro / VIP / PT có AI
  const lowerName = (member.packageName || '').toLowerCase();
  return lowerName.includes('vip') || lowerName.includes('pro') || lowerName.includes('pt');
};

// 2. KHO THỰC PHẨM CHUẨN (Bảng FOOD_ITEMS - 32 món từ Viện Dinh dưỡng QG & USDA)
export const INITIAL_FOOD_ITEMS: StandardFoodItem[] = [
  { id: 1, name: 'Ức gà phi lê áp chảo / luộc (không da)', category: 'DAM', servingUnit: '150g', calories: 248, proteinG: 46.5, carbsG: 0, fatG: 5.4, mealTag: 'LUNCH', source: 'USDA', isActive: true },
  { id: 2, name: 'Thịt thăn bò nạc áp chảo', category: 'DAM', servingUnit: '150g', calories: 285, proteinG: 42.0, carbsG: 0, fatG: 12.0, mealTag: 'DINNER', source: 'VDD_VN', isActive: true },
  { id: 3, name: 'Phi lê cá hồi Na Uy nướng', category: 'DAM', servingUnit: '150g', calories: 312, proteinG: 33.0, carbsG: 0, fatG: 19.5, mealTag: 'DINNER', source: 'USDA', isActive: true },
  { id: 4, name: 'Trứng gà luộc nguyên quả (2 quả cỡ vừa)', category: 'DAM', servingUnit: '2 quả (100g)', calories: 155, proteinG: 13.0, carbsG: 1.1, fatG: 11.0, mealTag: 'BREAKFAST', source: 'VDD_VN', isActive: true },
  { id: 5, name: 'Lòng trắng trứng gà luộc (4 lòng trắng)', category: 'DAM', servingUnit: '130g', calories: 68, proteinG: 14.5, carbsG: 0.9, fatG: 0.2, mealTag: 'BREAKFAST', source: 'USDA', isActive: true },
  { id: 6, name: 'Whey Protein Isolate pha nước lọc', category: 'DAM', servingUnit: '1 muỗng (32g)', calories: 120, proteinG: 25.0, carbsG: 2.0, fatG: 1.0, mealTag: 'POST_WORKOUT', source: 'USDA', isActive: true },
  { id: 7, name: 'Tôm sú hấp bóc vỏ', category: 'DAM', servingUnit: '150g', calories: 149, proteinG: 31.5, carbsG: 1.4, fatG: 1.8, mealTag: 'DINNER', source: 'VDD_VN', isActive: true },
  { id: 8, name: 'Cá ngừ ngâm nước khoáng (hộp)', category: 'DAM', servingUnit: '1 hộp (120g)', calories: 138, proteinG: 30.0, carbsG: 0, fatG: 1.5, mealTag: 'SNACK', source: 'USDA', isActive: true },
  { id: 9, name: 'Đậu hũ trắng non hấp / luộc', category: 'DAM', servingUnit: '150g', calories: 114, proteinG: 12.2, carbsG: 2.8, fatG: 6.5, mealTag: 'DINNER', source: 'VDD_VN', isActive: true },
  { id: 10, name: 'Sữa chua Hy Lạp không đường (Greek Yogurt)', category: 'DAM', servingUnit: '1 hộp (150g)', calories: 98, proteinG: 15.0, carbsG: 5.5, fatG: 0.8, mealTag: 'SNACK', source: 'USDA', isActive: true },
  { id: 11, name: 'Cơm trắng gạo tẻ nấu chín', category: 'TINH_BOT', servingUnit: '1 chén vừa (150g)', calories: 195, proteinG: 4.1, carbsG: 42.3, fatG: 0.5, mealTag: 'LUNCH', source: 'VDD_VN', isActive: true },
  { id: 12, name: 'Cơm gạo lứt huyết rồng nấu chín', category: 'TINH_BOT', servingUnit: '1 chén (150g)', calories: 168, proteinG: 3.9, carbsG: 35.2, fatG: 1.4, mealTag: 'LUNCH', source: 'VDD_VN', isActive: true },
  { id: 13, name: 'Khoai lang mật / khoai lang vàng luộc', category: 'TINH_BOT', servingUnit: '1 củ vừa (150g)', calories: 129, proteinG: 2.4, carbsG: 30.1, fatG: 0.2, mealTag: 'BREAKFAST', source: 'VDD_VN', isActive: true },
  { id: 14, name: 'Yến mạch cán dẹt nguyên cám (Rolled Oats)', category: 'TINH_BOT', servingUnit: '60g khô', calories: 228, proteinG: 8.1, carbsG: 40.5, fatG: 3.9, mealTag: 'BREAKFAST', source: 'USDA', isActive: true },
  { id: 15, name: 'Bánh mì đen nguyên cám (Whole Wheat Bread)', category: 'TINH_BOT', servingUnit: '2 lát (70g)', calories: 174, proteinG: 8.4, carbsG: 29.0, fatG: 2.6, mealTag: 'BREAKFAST', source: 'USDA', isActive: true },
  { id: 16, name: 'Chuối chín tiêu chuẩn (Pre-workout)', category: 'TINH_BOT', servingUnit: '1 quả (120g)', calories: 107, proteinG: 1.3, carbsG: 27.4, fatG: 0.4, mealTag: 'POST_WORKOUT', source: 'VDD_VN', isActive: true },
  { id: 17, name: 'Bắp ngọt luộc nguyên trái', category: 'TINH_BOT', servingUnit: '1 trái (140g hạt)', calories: 134, proteinG: 4.7, carbsG: 29.5, fatG: 1.8, mealTag: 'BREAKFAST', source: 'VDD_VN', isActive: true },
  { id: 18, name: 'Bông cải xanh (Súp lơ xanh) hấp', category: 'RAU_CU', servingUnit: '150g', calories: 52, proteinG: 4.2, carbsG: 10.5, fatG: 0.6, mealTag: 'LUNCH', source: 'USDA', isActive: true },
  { id: 19, name: 'Rau muống / Cải thìa luộc không dầu', category: 'RAU_CU', servingUnit: '1 đĩa (200g)', calories: 40, proteinG: 3.6, carbsG: 6.4, fatG: 0.4, mealTag: 'DINNER', source: 'VDD_VN', isActive: true },
  { id: 20, name: 'Salad rau xà lách Romaine, cà chua bi & dưa leo', category: 'RAU_CU', servingUnit: '1 tô (200g)', calories: 45, proteinG: 2.0, carbsG: 8.8, fatG: 0.5, mealTag: 'DINNER', source: 'USDA', isActive: true },
  { id: 21, name: 'Táo đỏ tươi nguyên vỏ', category: 'RAU_CU', servingUnit: '1 quả (180g)', calories: 94, proteinG: 0.5, carbsG: 24.8, fatG: 0.3, mealTag: 'SNACK', source: 'USDA', isActive: true },
  { id: 22, name: 'Quả bơ sáp tươi (Healthy Fat)', category: 'CHAT_BEO', servingUnit: '1/2 quả (100g)', calories: 160, proteinG: 2.0, carbsG: 8.5, fatG: 14.7, mealTag: 'BREAKFAST', source: 'USDA', isActive: true },
  { id: 23, name: 'Hạt hạnh nhân & óc chó rang mộc', category: 'CHAT_BEO', servingUnit: '1 nắm (30g)', calories: 178, proteinG: 6.2, carbsG: 6.1, fatG: 15.2, mealTag: 'SNACK', source: 'USDA', isActive: true },
  { id: 24, name: 'Bơ đậu phộng nguyên chất không đường', category: 'CHAT_BEO', servingUnit: '1 muỗng canh (20g)', calories: 118, proteinG: 5.0, carbsG: 4.0, fatG: 10.0, mealTag: 'BREAKFAST', source: 'USDA', isActive: true },
  { id: 25, name: 'Phở bò tái nạc (tô vừa, ít nước béo)', category: 'MON_VIET', servingUnit: '1 tô (500g)', calories: 450, proteinG: 29.5, carbsG: 58.0, fatG: 10.5, mealTag: 'BREAKFAST', source: 'VDD_VN', isActive: true },
  { id: 26, name: 'Cơm tấm sườn nướng trứng ốp la', category: 'MON_VIET', servingUnit: '1 đĩa (450g)', calories: 760, proteinG: 34.0, carbsG: 88.0, fatG: 29.0, mealTag: 'LUNCH', source: 'VDD_VN', isActive: true },
  { id: 27, name: 'Bún thịt nướng nạc ít mỡ hành', category: 'MON_VIET', servingUnit: '1 tô (420g)', calories: 545, proteinG: 26.0, carbsG: 68.0, fatG: 18.0, mealTag: 'LUNCH', source: 'VDD_VN', isActive: true },
  { id: 28, name: 'Bánh mì thịt gà xé / trứng ốp la', category: 'MON_VIET', servingUnit: '1 ổ (220g)', calories: 410, proteinG: 21.5, carbsG: 48.0, fatG: 14.0, mealTag: 'BREAKFAST', source: 'VDD_VN', isActive: true },
  { id: 29, name: 'Bún bò Huế nạc bắp bò (không giò heo)', category: 'MON_VIET', servingUnit: '1 tô (520g)', calories: 530, proteinG: 31.0, carbsG: 62.0, fatG: 16.5, mealTag: 'BREAKFAST', source: 'VDD_VN', isActive: true },
  { id: 30, name: 'Gỏi cuốn tôm thịt nạc (3 cuốn, chấm tương vừa)', category: 'MON_VIET', servingUnit: '3 cuốn (240g)', calories: 285, proteinG: 19.5, carbsG: 38.0, fatG: 5.5, mealTag: 'SNACK', source: 'VDD_VN', isActive: true },
  { id: 31, name: 'Cơm phần Healthy: Ức gà áp chảo + Gạo lứt + Bông cải', category: 'MON_VIET', servingUnit: '1 phần (400g)', calories: 468, proteinG: 48.0, carbsG: 50.0, fatG: 7.4, mealTag: 'LUNCH', source: 'VDD_VN', isActive: true },
  { id: 32, name: 'Hủ tiếu nam vang nạc tôm thịt (khô / nước)', category: 'MON_VIET', servingUnit: '1 tô (450g)', calories: 440, proteinG: 25.0, carbsG: 61.0, fatG: 10.0, mealTag: 'BREAKFAST', source: 'VDD_VN', isActive: true },
];

// 3. KHO BÀI TẬP CHUẨN (Bảng EXERCISES - 64 bài từ Free Exercise DB GitHub chia 6 nhóm cơ)
export const INITIAL_EXERCISES: ExerciseItem[] = [
  // CHEST (11)
  { id: 1, externalId: 'Barbell_Bench_Press_-_Medium_Grip', name: 'Đẩy ngực ngang thanh đòn (Barbell Bench Press)', muscleGroup: 'CHEST', equipment: 'Barbell', difficulty: 'INTERMEDIATE', instructions: 'Nằm ngửa trên ghế phẳng, ép bả vai xuống ghế. Hạ thanh đòn chậm 2-3 giây chạm giữa ngực, thở ra đẩy thẳng lên.', imageUrl: ghImg('Barbell_Bench_Press_-_Medium_Grip'), videoUrl: 'https://www.youtube.com/results?search_query=Barbell+Bench+Press+form', isActive: true },
  { id: 2, externalId: 'Incline_Dumbbell_Press', name: 'Đẩy ngực trên tạ đơn (Incline Dumbbell Press)', muscleGroup: 'CHEST', equipment: 'Dumbbell', difficulty: 'BEGINNER', instructions: 'Chỉnh ghế dốc 30-45 độ. Hạ hai quả tạ đơn ngang ngực trên với khuỷu tay mở 45 độ, đẩy hội tụ lên trên.', imageUrl: ghImg('Incline_Dumbbell_Press'), videoUrl: 'https://www.youtube.com/results?search_query=Incline+Dumbbell+Press+form', isActive: true },
  { id: 3, externalId: 'Dumbbell_Bench_Press', name: 'Đẩy ngực ngang tạ đơn (Flat Dumbbell Bench Press)', muscleGroup: 'CHEST', equipment: 'Dumbbell', difficulty: 'BEGINNER', instructions: 'Nằm ghế phẳng, giữ hai tạ đơn ngang ngực. Đẩy tạ lên có kiểm soát, siết cơ ngực 1 giây ở đỉnh.', imageUrl: ghImg('Dumbbell_Bench_Press'), videoUrl: 'https://www.youtube.com/results?search_query=Dumbbell+Bench+Press+form', isActive: true },
  { id: 4, externalId: 'Barbell_Incline_Bench_Press_-_Medium_Grip', name: 'Đẩy ngực trên thanh đòn (Incline Barbell Bench Press)', muscleGroup: 'CHEST', equipment: 'Barbell', difficulty: 'INTERMEDIATE', instructions: 'Nằm trên ghế dốc lên, nắm thanh đòn rộng hơn vai. Hạ đòn về phía xương đòn ngực trên rồi phát lực đẩy lên.', imageUrl: ghImg('Barbell_Incline_Bench_Press_-_Medium_Grip'), videoUrl: 'https://www.youtube.com/results?search_query=Incline+Barbell+Bench+Press', isActive: true },
  { id: 5, externalId: 'Decline_Barbell_Bench_Press', name: 'Đẩy ngực dưới thanh đòn (Decline Barbell Press)', muscleGroup: 'CHEST', equipment: 'Barbell', difficulty: 'INTERMEDIATE', instructions: 'Cố định chân trên ghế dốc xuống. Hạ thanh đòn có kiểm soát về phần ngực dưới và đẩy thẳng lên.', imageUrl: ghImg('Decline_Barbell_Bench_Press'), videoUrl: 'https://www.youtube.com/results?search_query=Decline+Barbell+Bench+Press', isActive: true },
  { id: 6, externalId: 'Dumbbell_Flyes', name: 'Ép ngực tạ đơn ghế phẳng (Dumbbell Chest Flyes)', muscleGroup: 'CHEST', equipment: 'Dumbbell', difficulty: 'BEGINNER', instructions: 'Hơi gập nhẹ khuỷu tay cố định, mở rộng hai cánh tay sang ngang theo hình cánh cung rồi ép chặt cơ ngực đưa tạ lên.', imageUrl: ghImg('Dumbbell_Flyes'), videoUrl: 'https://www.youtube.com/results?search_query=Dumbbell+Chest+Flyes', isActive: true },
  { id: 7, externalId: 'Cable_Crossover', name: 'Kéo cáp ép ngực (Cable Crossover)', muscleGroup: 'CHEST', equipment: 'Cable', difficulty: 'INTERMEDIATE', instructions: 'Đứng giữa giàn cáp đôi, hơi đổ người về trước, kéo hai tay cầm giao nhau trước ngực và giữ siết cơ 1-2 giây.', imageUrl: ghImg('Cable_Crossover'), videoUrl: 'https://www.youtube.com/results?search_query=Cable+Crossover+chest', isActive: true },
  { id: 8, externalId: 'Butterfly', name: 'Ép ngực máy Pec Deck (Machine Butterfly Fly)', muscleGroup: 'CHEST', equipment: 'Machine', difficulty: 'BEGINNER', instructions: 'Ngồi thẳng lưng áp sát đệm máy, ép hai tay cầm vào giữa trước ngực, trả tạ chậm để cảm nhận độ căng cơ ngực.', imageUrl: ghImg('Butterfly'), videoUrl: 'https://www.youtube.com/results?search_query=Pec+Deck+Fly', isActive: true },
  { id: 9, externalId: 'Dips_-_Chest_Version', name: 'Xà kép tập ngực dưới (Chest Dips)', muscleGroup: 'CHEST', equipment: 'Bodyweight', difficulty: 'ADVANCED', instructions: 'Nghiêng thân trên về trước 25-30 độ trên xà kép, hạ người đến khi cánh tay song song sàn rồi đẩy lên.', imageUrl: ghImg('Dips_-_Chest_Version'), videoUrl: 'https://www.youtube.com/results?search_query=Chest+Dips+form', isActive: true },
  { id: 10, externalId: 'Pushups', name: 'Hít đất chuẩn kỹ thuật (Standard Push-Ups)', muscleGroup: 'CHEST', equipment: 'Bodyweight', difficulty: 'BEGINNER', instructions: 'Giữ thân người thẳng từ đầu đến gót chân, gồng core, hạ ngực sát sàn và đẩy lên dứt khoát.', imageUrl: ghImg('Pushups'), videoUrl: 'https://www.youtube.com/results?search_query=Proper+Push+Up+form', isActive: true },
  { id: 11, externalId: 'Leverage_Chest_Press', name: 'Đẩy ngực máy ngồi (Seated Machine Chest Press)', muscleGroup: 'CHEST', equipment: 'Machine', difficulty: 'BEGINNER', instructions: 'Chỉnh yên ghế sao cho tay cầm ngang giữa ngực, ép vai ra sau và đẩy tay cầm hết biên độ không khóa cứng khớp khuỷu.', imageUrl: ghImg('Leverage_Chest_Press'), videoUrl: 'https://www.youtube.com/results?search_query=Machine+Chest+Press', isActive: true },

  // BACK (11)
  { id: 12, externalId: 'Pullups', name: 'Kéo xà đơn rộng tay (Wide-Grip Pull-Ups)', muscleGroup: 'BACK', equipment: 'Bodyweight', difficulty: 'INTERMEDIATE', instructions: 'Nắm xà rộng hơn vai, hạ bả vai trước khi kéo ngực trên hướng lên thanh xà, hạ người chậm hết tay.', imageUrl: ghImg('Pullups'), videoUrl: 'https://www.youtube.com/results?search_query=Pull+Ups+form', isActive: true },
  { id: 13, externalId: 'Wide-Grip_Lat_Pulldown', name: 'Kéo xô máy tay rộng (Wide-Grip Lat Pulldown)', muscleGroup: 'BACK', equipment: 'Cable', difficulty: 'BEGINNER', instructions: 'Ngồi cố định đùi dưới đệm, hơi ngả lưng 15 độ, kéo thanh đòn về sát ngực trên bằng lực cơ xô.', imageUrl: ghImg('Wide-Grip_Lat_Pulldown'), videoUrl: 'https://www.youtube.com/results?search_query=Lat+Pulldown+form', isActive: true },
  { id: 14, externalId: 'Bent_Over_Barbell_Row', name: 'Gập người chèo tạ đòn (Bent-Over Barbell Row)', muscleGroup: 'BACK', equipment: 'Barbell', difficulty: 'INTERMEDIATE', instructions: 'Gập hông giữ lưng thẳng góc 45 độ, kéo thanh đòn về phía rốn, ép chặt hai xương bả vai vào nhau.', imageUrl: ghImg('Bent_Over_Barbell_Row'), videoUrl: 'https://www.youtube.com/results?search_query=Barbell+Row+form', isActive: true },
  { id: 15, externalId: 'One-Arm_Dumbbell_Row', name: 'Chèo tạ đơn từng tay (One-Arm Dumbbell Row)', muscleGroup: 'BACK', equipment: 'Dumbbell', difficulty: 'BEGINNER', instructions: 'Chống một gối và tay lên ghế phẳng, lưng song song sàn, kéo quả tạ đơn sát sườn về phía hông.', imageUrl: ghImg('One-Arm_Dumbbell_Row'), videoUrl: 'https://www.youtube.com/results?search_query=One+Arm+Dumbbell+Row', isActive: true },
  { id: 16, externalId: 'Seated_Cable_Rows', name: 'Ngồi kéo cáp lưng giữa (Seated Cable Row)', muscleGroup: 'BACK', equipment: 'Cable', difficulty: 'BEGINNER', instructions: 'Ngồi thẳng lưng, gối hơi chùng, kéo tay cầm chữ V về sát bụng dưới và mở ngực ép bả vai.', imageUrl: ghImg('Seated_Cable_Rows'), videoUrl: 'https://www.youtube.com/results?search_query=Seated+Cable+Row', isActive: true },
  { id: 17, externalId: 'Barbell_Deadlift', name: 'Kéo tạ đòn tổng hợp (Conventional Barbell Deadlift)', muscleGroup: 'BACK', equipment: 'Barbell', difficulty: 'ADVANCED', instructions: 'Đặt chân rộng bằng hông, ống quyển sát đòn, gồng chặt bụng giữ cột sống trung lập, đạp sàn đẩy hông đứng thẳng.', imageUrl: ghImg('Barbell_Deadlift'), videoUrl: 'https://www.youtube.com/results?search_query=Barbell+Deadlift+form', isActive: true },
  { id: 18, externalId: 'T-Bar_Row_with_Handle', name: 'Chèo tạ đòn chữ T (T-Bar Row)', muscleGroup: 'BACK', equipment: 'Barbell', difficulty: 'INTERMEDIATE', instructions: 'Đứng kẹp thanh T-Bar, gập hông 45 độ, kéo tay cầm về ngực dưới để làm dày cơ lưng giữa.', imageUrl: ghImg('T-Bar_Row_with_Handle'), videoUrl: 'https://www.youtube.com/results?search_query=T+Bar+Row+form', isActive: true },
  { id: 19, externalId: 'Straight-Arm_Pulldown', name: 'Đứng kéo xô thẳng tay với cáp (Straight-Arm Pulldown)', muscleGroup: 'BACK', equipment: 'Cable', difficulty: 'BEGINNER', instructions: 'Giữ tay gần như thẳng, khóa khớp vai, dùng cơ xô ép thanh cáp từ ngang mắt xuống sát đùi.', imageUrl: ghImg('Straight-Arm_Pulldown'), videoUrl: 'https://www.youtube.com/results?search_query=Straight+Arm+Pulldown', isActive: true },
  { id: 20, externalId: 'Chin-Up', name: 'Kéo xà đơn ngửa tay (Underhand Chin-Ups)', muscleGroup: 'BACK', equipment: 'Bodyweight', difficulty: 'INTERMEDIATE', instructions: 'Nắm xà ngửa lòng bàn tay rộng bằng vai, kéo cằm vượt qua thanh xà, tác động mạnh vào cơ xô dưới và tay trước.', imageUrl: ghImg('Chin-Up'), videoUrl: 'https://www.youtube.com/results?search_query=Chin+Up+form', isActive: true },
  { id: 21, externalId: 'Hyperextensions_Back_Extensions', name: 'Gập lưng dưới trên ghế dốc (Back Hyperextensions)', muscleGroup: 'BACK', equipment: 'Bodyweight', difficulty: 'BEGINNER', instructions: 'Cố định gót chân trên ghế tập lưng dưới, gập hông hạ thân người rồi nâng lên thẳng trục cột sống.', imageUrl: ghImg('Hyperextensions_Back_Extensions'), videoUrl: 'https://www.youtube.com/results?search_query=Back+Extension+form', isActive: true },
  { id: 22, externalId: 'Close-Grip_Front_Lat_Pulldown', name: 'Kéo xô tay hẹp chữ V (Close-Grip V-Bar Pulldown)', muscleGroup: 'BACK', equipment: 'Cable', difficulty: 'BEGINNER', instructions: 'Dùng tay cầm chữ V hẹp, kéo sâu về ngực dưới, giữ khuỷu tay đi sát thân người.', imageUrl: ghImg('Close-Grip_Front_Lat_Pulldown'), videoUrl: 'https://www.youtube.com/results?search_query=Close+Grip+Lat+Pulldown', isActive: true },

  // LEGS (12)
  { id: 23, externalId: 'Barbell_Full_Squat', name: 'Gánh tạ đòn sâu (Barbell Back Squat)', muscleGroup: 'LEGS', equipment: 'Barbell', difficulty: 'INTERMEDIATE', instructions: 'Đặt thanh đòn lên cầu vai, hít sâu gồng core, hạ hông xuống sâu dưới gối (gối mở theo hướng mũi chân) rồi đạp mạnh lên.', imageUrl: ghImg('Barbell_Full_Squat'), videoUrl: 'https://www.youtube.com/results?search_query=Barbell+Back+Squat+form', isActive: true },
  { id: 24, externalId: 'Leg_Press', name: 'Đạp đùi máy nghiêng 45 độ (45-Degree Leg Press)', muscleGroup: 'LEGS', equipment: 'Machine', difficulty: 'BEGINNER', instructions: 'Đặt bàn chân rộng bằng vai trên bàn đạp, hạ tạ sâu có kiểm soát không nhấc mông khỏi ghế, đẩy lên không khóa cứng gối.', imageUrl: ghImg('Leg_Press'), videoUrl: 'https://www.youtube.com/results?search_query=Leg+Press+form', isActive: true },
  { id: 25, externalId: 'Romanian_Deadlift', name: 'Kéo tạ đòn đùi sau & mông (Romanian Deadlift - RDL)', muscleGroup: 'LEGS', equipment: 'Barbell', difficulty: 'INTERMEDIATE', instructions: 'Hơi mở nhẹ khớp gối, đẩy hông ra sau tối đa trong khi trượt thanh đòn sát đùi đến giữa ống chân, siết mông kéo lên.', imageUrl: ghImg('Romanian_Deadlift'), videoUrl: 'https://www.youtube.com/results?search_query=Romanian+Deadlift+form', isActive: true },
  { id: 26, externalId: 'Dumbbell_Lunges', name: 'Chùng chân tạ đơn (Dumbbell Walking Lunges)', muscleGroup: 'LEGS', equipment: 'Dumbbell', difficulty: 'BEGINNER', instructions: 'Cầm hai tạ đơn dọc thân, bước dài về trước, hạ gối sau gần chạm sàn tạo hai góc 90 độ rồi đạp gót chân trước đứng lên.', imageUrl: ghImg('Dumbbell_Lunges'), videoUrl: 'https://www.youtube.com/results?search_query=Dumbbell+Lunges+form', isActive: true },
  { id: 27, externalId: 'Split_Squat_with_Dumbbells', name: 'Squat một chân ghế sau (Bulgarian Split Squat)', muscleGroup: 'LEGS', equipment: 'Dumbbell', difficulty: 'INTERMEDIATE', instructions: 'Đặt mu bàn chân sau lên ghế phẳng, giữ thân hơi đổ nhẹ về trước, hạ sâu chân trụ để tối ưu cơ mông và đùi trước.', imageUrl: ghImg('Split_Squat_with_Dumbbells'), videoUrl: 'https://www.youtube.com/results?search_query=Bulgarian+Split+Squat', isActive: true },
  { id: 28, externalId: 'Barbell_Hip_Thrust', name: 'Đẩy hông tạ đòn tập mông (Barbell Hip Thrust)', muscleGroup: 'LEGS', equipment: 'Barbell', difficulty: 'INTERMEDIATE', instructions: 'Tựa lưng trên vào ghế ngang, đặt thanh đòn có đệm lên hông, đạp gót đẩy hông lên song song sàn và siết cơ mông 2 giây.', imageUrl: ghImg('Barbell_Hip_Thrust'), videoUrl: 'https://www.youtube.com/results?search_query=Barbell+Hip+Thrust', isActive: true },
  { id: 29, externalId: 'Leg_Extensions', name: 'Đá đùi trước trên máy (Seated Leg Extension)', muscleGroup: 'LEGS', equipment: 'Machine', difficulty: 'BEGINNER', instructions: 'Ngồi sát lưng ghế, duỗi thẳng cẳng chân lên đỉnh giữ 1 giây để cô lập cơ tứ đầu đùi rồi hạ chậm.', imageUrl: ghImg('Leg_Extensions'), videoUrl: 'https://www.youtube.com/results?search_query=Leg+Extension+form', isActive: true },
  { id: 30, externalId: 'Lying_Leg_Curls', name: 'Nằm cuốn đùi sau trên máy (Lying Leg Curl)', muscleGroup: 'LEGS', equipment: 'Machine', difficulty: 'BEGINNER', instructions: 'Nằm sấp áp chặt hông xuống đệm, cuốn đệm cổ chân về sát mông và hạ xuống chậm 3 giây.', imageUrl: ghImg('Lying_Leg_Curls'), videoUrl: 'https://www.youtube.com/results?search_query=Lying+Leg+Curl', isActive: true },
  { id: 31, externalId: 'Goblet_Squat', name: 'Ôm tạ đơn Squat trước ngực (Dumbbell Goblet Squat)', muscleGroup: 'LEGS', equipment: 'Dumbbell', difficulty: 'BEGINNER', instructions: 'Ôm một đầu quả tạ đơn hoặc tạ ấm sát trước ngực, giữ lưng thẳng đứng, ngồi sâu giữa hai gót chân rồi đứng dậy.', imageUrl: ghImg('Goblet_Squat'), videoUrl: 'https://www.youtube.com/results?search_query=Goblet+Squat+form', isActive: true },
  { id: 32, externalId: 'Standing_Calf_Raises', name: 'Đứng nhón bắp chân (Standing Calf Raises)', muscleGroup: 'LEGS', equipment: 'Machine', difficulty: 'BEGINNER', instructions: 'Đặt mũi chân trên bục, hạ sâu gót chân kéo giãn bắp chuối rồi nhón cao hết mức, giữ 1 giây ở đỉnh.', imageUrl: ghImg('Standing_Calf_Raises'), videoUrl: 'https://www.youtube.com/results?search_query=Standing+Calf+Raise', isActive: true },
  { id: 33, externalId: 'Hack_Squat', name: 'Gánh đùi máy trượt (Machine Hack Squat)', muscleGroup: 'LEGS', equipment: 'Machine', difficulty: 'INTERMEDIATE', instructions: 'Áp sát lưng và vai vào đệm trượt, mở chốt an toàn, hạ sâu gối để tập trung phát triển đùi trước an toàn cho lưng dưới.', imageUrl: ghImg('Hack_Squat'), videoUrl: 'https://www.youtube.com/results?search_query=Hack+Squat+form', isActive: true },
  { id: 34, externalId: 'Sumo_Deadlift', name: 'Kéo tạ đòn chân rộng (Sumo Barbell Deadlift)', muscleGroup: 'LEGS', equipment: 'Barbell', difficulty: 'ADVANCED', instructions: 'Đứng hai chân mở rộng, mũi chân xoay 45 độ, hai tay nắm hẹp bên trong chân, giữ lưng thẳng đạp mở gối đứng lên.', imageUrl: ghImg('Sumo_Deadlift'), videoUrl: 'https://www.youtube.com/results?search_query=Sumo+Deadlift+form', isActive: true },

  // SHOULDERS (10)
  { id: 35, externalId: 'Seated_Dumbbell_Press', name: 'Ngồi đẩy vai tạ đơn (Seated Dumbbell Shoulder Press)', muscleGroup: 'SHOULDERS', equipment: 'Dumbbell', difficulty: 'BEGINNER', instructions: 'Ngồi ghế dựng 80-85 độ, đưa hai tạ đơn ngang tai, đẩy thẳng lên qua đầu không va tạ vào nhau.', imageUrl: ghImg('Seated_Dumbbell_Press'), videoUrl: 'https://www.youtube.com/results?search_query=Seated+Dumbbell+Shoulder+Press', isActive: true },
  { id: 36, externalId: 'Standing_Military_Press', name: 'Đứng đẩy vai thanh đòn (Standing Overhead Barbell Press)', muscleGroup: 'SHOULDERS', equipment: 'Barbell', difficulty: 'INTERMEDIATE', instructions: 'Đứng vững gồng chặt mông và bụng, đẩy thanh đòn từ xương đòn thẳng lên qua đỉnh đầu.', imageUrl: ghImg('Standing_Military_Press'), videoUrl: 'https://www.youtube.com/results?search_query=Standing+Overhead+Press', isActive: true },
  { id: 37, externalId: 'Side_Lateral_Raise', name: 'Bay vai ngang tạ đơn (Dumbbell Lateral Raise)', muscleGroup: 'SHOULDERS', equipment: 'Dumbbell', difficulty: 'BEGINNER', instructions: 'Hơi chùng nhẹ khuỷu tay, nâng hai tạ sang ngang bằng lực vai giữa đến ngang tầm vai, tránh nhún cầu vai.', imageUrl: ghImg('Side_Lateral_Raise'), videoUrl: 'https://www.youtube.com/results?search_query=Dumbbell+Lateral+Raise', isActive: true },
  { id: 38, externalId: 'Face_Pull', name: 'Kéo dây thừng vai sau (Cable Rope Face Pull)', muscleGroup: 'SHOULDERS', equipment: 'Cable', difficulty: 'BEGINNER', instructions: 'Chỉnh ròng rọc ngang mặt, kéo dây thừng tách sang hai bên tai đồng thời xoay ngoài khớp vai, siết vai sau.', imageUrl: ghImg('Face_Pull'), videoUrl: 'https://www.youtube.com/results?search_query=Cable+Face+Pull', isActive: true },
  { id: 39, externalId: 'Arnold_Dumbbell_Press', name: 'Đẩy vai xoay cổ tay Arnold (Arnold Dumbbell Press)', muscleGroup: 'SHOULDERS', equipment: 'Dumbbell', difficulty: 'INTERMEDIATE', instructions: 'Bắt đầu với lòng bàn tay hướng vào mặt trước ngực, vừa đẩy tạ lên vừa xoay lòng bàn tay hướng ra trước.', imageUrl: ghImg('Arnold_Dumbbell_Press'), videoUrl: 'https://www.youtube.com/results?search_query=Arnold+Press+form', isActive: true },
  { id: 40, externalId: 'Front_Dumbbell_Raise', name: 'Nâng vai trước tạ đơn (Alternating Front Dumbbell Raise)', muscleGroup: 'SHOULDERS', equipment: 'Dumbbell', difficulty: 'BEGINNER', instructions: 'Đứng thẳng không đung đưa lưng, nâng từng tay cầm tạ đơn ra trước đến ngang tầm mắt rồi hạ chậm.', imageUrl: ghImg('Front_Dumbbell_Raise'), videoUrl: 'https://www.youtube.com/results?search_query=Front+Dumbbell+Raise', isActive: true },
  { id: 41, externalId: 'Reverse_Flyes', name: 'Bay vai sau với máy / tạ đơn (Rear Delt Reverse Flyes)', muscleGroup: 'SHOULDERS', equipment: 'Dumbbell', difficulty: 'BEGINNER', instructions: 'Gập người hoặc ngồi úp ngực vào ghế nghiêng, mở hai cánh tay sang ngang hướng ra sau để kích hoạt cơ vai sau.', imageUrl: ghImg('Reverse_Flyes'), videoUrl: 'https://www.youtube.com/results?search_query=Rear+Delt+Fly', isActive: true },
  { id: 42, externalId: 'Upright_Barbell_Row', name: 'Kéo tạ đòn dọc thân lên ngực (Wide-Grip Upright Row)', muscleGroup: 'SHOULDERS', equipment: 'Barbell', difficulty: 'INTERMEDIATE', instructions: 'Nắm thanh đòn rộng bằng vai, dẫn hướng bằng khuỷu tay kéo đòn lên ngang ngực dưới rồi hạ có kiểm soát.', imageUrl: ghImg('Upright_Barbell_Row'), videoUrl: 'https://www.youtube.com/results?search_query=Wide+Grip+Upright+Row', isActive: true },
  { id: 43, externalId: 'Dumbbell_Shrug', name: 'Nhún cầu vai tạ đơn (Dumbbell Shrugs)', muscleGroup: 'SHOULDERS', equipment: 'Dumbbell', difficulty: 'BEGINNER', instructions: 'Cầm hai tạ đơn nặng hai bên đùi, nhún thẳng vai lên hướng về tai, giữ 2 giây ở đỉnh rồi hạ hết biên độ.', imageUrl: ghImg('Dumbbell_Shrug'), videoUrl: 'https://www.youtube.com/results?search_query=Dumbbell+Shrugs', isActive: true },
  { id: 44, externalId: 'Low_Pulley_Row_To_Neck', name: 'Bay vai ngang một tay với cáp (Single-Arm Cable Lateral Raise)', muscleGroup: 'SHOULDERS', equipment: 'Cable', difficulty: 'INTERMEDIATE', instructions: 'Đứng cạnh ròng rọc thấp, kéo cáp từ chéo trước đùi sang ngang tầm vai để giữ sức căng liên tục cho vai giữa.', imageUrl: ghImg('Low_Pulley_Row_To_Neck'), videoUrl: 'https://www.youtube.com/results?search_query=Cable+Lateral+Raise', isActive: true },

  // ARMS (10)
  { id: 45, externalId: 'Barbell_Curl', name: 'Cuốn tạ đòn tay trước (Standing Barbell Bicep Curl)', muscleGroup: 'ARMS', equipment: 'Barbell', difficulty: 'BEGINNER', instructions: 'Khóa khuỷu tay cố định sát sườn, cuốn thanh đòn hoặc đòn EZ lên ngang vai, hạ chậm 3 giây không lấy đà lưng.', imageUrl: ghImg('Barbell_Curl'), videoUrl: 'https://www.youtube.com/results?search_query=Barbell+Bicep+Curl', isActive: true },
  { id: 46, externalId: 'Dumbbell_Alternate_Bicep_Curl', name: 'Cuốn tạ đơn xoay cổ tay (Alternating Dumbbell Bicep Curl)', muscleGroup: 'ARMS', equipment: 'Dumbbell', difficulty: 'BEGINNER', instructions: 'Cuốn luân phiên từng tay đồng thời xoay ngửa lòng bàn tay ra ngoài để tối ưu đỉnh cơ nhị đầu.', imageUrl: ghImg('Dumbbell_Alternate_Bicep_Curl'), videoUrl: 'https://www.youtube.com/results?search_query=Alternating+Dumbbell+Curl', isActive: true },
  { id: 47, externalId: 'Hammer_Curls', name: 'Cuốn tạ đơn hình búa (Dumbbell Hammer Curl)', muscleGroup: 'ARMS', equipment: 'Dumbbell', difficulty: 'BEGINNER', instructions: 'Giữ hai lòng bàn tay hướng vào nhau suốt chuyển động, cuốn tạ lên phát triển độ dày tay trước và cẳng tay.', imageUrl: ghImg('Hammer_Curls'), videoUrl: 'https://www.youtube.com/results?search_query=Hammer+Curl+form', isActive: true },
  { id: 48, externalId: 'Preacher_Curl', name: 'Cuốn tay trước trên ghế dốc (EZ-Bar Preacher Curl)', muscleGroup: 'ARMS', equipment: 'Barbell', difficulty: 'INTERMEDIATE', instructions: 'Đặt bắp tay cố định hoàn toàn trên đệm ghế Preacher, cuốn tạ lên và hạ xuống chậm không duỗi giật khớp khuỷu.', imageUrl: ghImg('Preacher_Curl'), videoUrl: 'https://www.youtube.com/results?search_query=Preacher+Curl+form', isActive: true },
  { id: 49, externalId: 'Incline_Dumbbell_Curl', name: 'Ngồi ghế dốc cuốn tay trước (Incline Dumbbell Curl)', muscleGroup: 'ARMS', equipment: 'Dumbbell', difficulty: 'INTERMEDIATE', instructions: 'Tựa lưng trên ghế dốc 45 độ để hai cánh tay buông thõng phía sau thân, kéo giãn tối đa đầu dài cơ tay trước khi cuốn.', imageUrl: ghImg('Incline_Dumbbell_Curl'), videoUrl: 'https://www.youtube.com/results?search_query=Incline+Dumbbell+Curl', isActive: true },
  { id: 50, externalId: 'Triceps_Pushdown_-_Rope_Attachment', name: 'Kéo cáp dây thừng tay sau (Cable Rope Tricep Pushdown)', muscleGroup: 'ARMS', equipment: 'Cable', difficulty: 'BEGINNER', instructions: 'Ép chặt khuỷu tay sát mạng sườn, duỗi cẳng tay đẩy dây thừng xuống dưới đồng thời tách nhẹ hai đầu dây ở cuối biên độ.', imageUrl: ghImg('Triceps_Pushdown_-_Rope_Attachment'), videoUrl: 'https://www.youtube.com/results?search_query=Rope+Tricep+Pushdown', isActive: true },
  { id: 51, externalId: 'EZ-Bar_Skullcrusher', name: 'Nằm duỗi tạ đòn EZ tay sau (Lying EZ-Bar Skullcrusher)', muscleGroup: 'ARMS', equipment: 'Barbell', difficulty: 'INTERMEDIATE', instructions: 'Nằm ghế phẳng giữ bắp tay hơi nghiêng về phía sau đầu, gập khuỷu hạ đòn EZ về phía trán rồi duỗi thẳng tay sau.', imageUrl: ghImg('EZ-Bar_Skullcrusher'), videoUrl: 'https://www.youtube.com/results?search_query=EZ+Bar+Skullcrusher', isActive: true },
  { id: 52, externalId: 'Standing_Dumbbell_Triceps_Extension', name: 'Đưa tạ đơn qua đầu tập tay sau (Overhead Dumbbell Tricep Extension)', muscleGroup: 'ARMS', equipment: 'Dumbbell', difficulty: 'BEGINNER', instructions: 'Giữ một quả tạ đơn bằng hai tay phía sau đầu, khép khuỷu tay hướng lên trần, duỗi thẳng cẳng tay nâng tạ lên.', imageUrl: ghImg('Standing_Dumbbell_Triceps_Extension'), videoUrl: 'https://www.youtube.com/results?search_query=Overhead+Dumbbell+Tricep+Extension', isActive: true },
  { id: 53, externalId: 'Close-Grip_Barbell_Bench_Press', name: 'Đẩy tạ đòn tay hẹp tập tay sau (Close-Grip Bench Press)', muscleGroup: 'ARMS', equipment: 'Barbell', difficulty: 'INTERMEDIATE', instructions: 'Nắm thanh đòn rộng bằng vai, khép khuỷu tay đi sát sườn khi hạ đòn xuống ngực dưới rồi phát lực tay sau đẩy lên.', imageUrl: ghImg('Close-Grip_Barbell_Bench_Press'), videoUrl: 'https://www.youtube.com/results?search_query=Close+Grip+Bench+Press', isActive: true },
  { id: 54, externalId: 'Bench_Dips', name: 'Chống tay sau trên ghế phẳng (Bench Tricep Dips)', muscleGroup: 'ARMS', equipment: 'Bodyweight', difficulty: 'BEGINNER', instructions: 'Chống hai tay lên mép ghế phía sau lưng, hạ hông thẳng xuống đến khi khuỷu tay gập 90 độ rồi đẩy thẳng tay lên.', imageUrl: ghImg('Bench_Dips'), videoUrl: 'https://www.youtube.com/results?search_query=Bench+Tricep+Dips', isActive: true },

  // CORE_CARDIO (10)
  { id: 55, externalId: 'Plank', name: 'Giữ tấm ván siết cơ lõi (Forearm Core Plank)', muscleGroup: 'CORE_CARDIO', equipment: 'Bodyweight', difficulty: 'BEGINNER', instructions: 'Chống hai cẳng tay vuông góc dưới vai, cuộn nhẹ xương chậu, siết chặt bụng và mông giữ lưng thẳng không võng.', imageUrl: ghImg('Plank'), videoUrl: 'https://www.youtube.com/results?search_query=Proper+Plank+form', isActive: true },
  { id: 56, externalId: 'Hanging_Leg_Raise', name: 'Treo xà nâng chân tập bụng dưới (Hanging Leg Raise)', muscleGroup: 'CORE_CARDIO', equipment: 'Bodyweight', difficulty: 'INTERMEDIATE', instructions: 'Treo người trên xà đơn không đung đưa, cuộn xương chậu nâng hai chân lên ngang hông hoặc cao hơn rồi hạ chậm.', imageUrl: ghImg('Hanging_Leg_Raise'), videoUrl: 'https://www.youtube.com/results?search_query=Hanging+Leg+Raise', isActive: true },
  { id: 57, externalId: 'Cable_Crunch', name: 'Quỳ gập bụng với dây cáp (Kneeling Cable Crunch)', muscleGroup: 'CORE_CARDIO', equipment: 'Cable', difficulty: 'INTERMEDIATE', instructions: 'Quỳ gối giữ dây thừng hai bên đầu, giữ hông cố định và cuộn tròn đốt sống ngực hướng khuỷu tay về phía đùi.', imageUrl: ghImg('Cable_Crunch'), videoUrl: 'https://www.youtube.com/results?search_query=Kneeling+Cable+Crunch', isActive: true },
  { id: 58, externalId: 'Russian_Twist', name: 'Ngồi xoay eo tạ đĩa (Weighted Russian Twist)', muscleGroup: 'CORE_CARDIO', equipment: 'Dumbbell', difficulty: 'BEGINNER', instructions: 'Ngồi ngả lưng 45 độ nhấc nhẹ chân, ôm đĩa tạ xoay toàn bộ thân trên sang hai bên tác động vào cơ liên sườn.', imageUrl: ghImg('Russian_Twist'), videoUrl: 'https://www.youtube.com/results?search_query=Russian+Twist+form', isActive: true },
  { id: 59, externalId: 'Ab_Roller', name: 'Con lăn tập cơ bụng (Ab Wheel Rollout)', muscleGroup: 'CORE_CARDIO', equipment: 'Bodyweight', difficulty: 'ADVANCED', instructions: 'Quỳ gối trên thảm, gồng cứng bụng đẩy con lăn ra xa có kiểm soát không để võng lưng dưới, dùng cơ bụng kéo về.', imageUrl: ghImg('Ab_Roller'), videoUrl: 'https://www.youtube.com/results?search_query=Ab+Wheel+Rollout', isActive: true },
  { id: 60, externalId: 'Air_Bike', name: 'Đạp xe trên không gập bụng chéo (Bicycle Crunches)', muscleGroup: 'CORE_CARDIO', equipment: 'Bodyweight', difficulty: 'BEGINNER', instructions: 'Nằm ngửa đặt tay sau đầu, xoay vai đưa khuỷu tay phải chạm gối trái luân phiên nhịp nhàng.', imageUrl: ghImg('Air_Bike'), videoUrl: 'https://www.youtube.com/results?search_query=Bicycle+Crunches', isActive: true },
  { id: 61, externalId: 'Mountain_Climbers', name: 'Leo núi tại chỗ đốt mỡ (HIIT Mountain Climbers)', muscleGroup: 'CORE_CARDIO', equipment: 'Bodyweight', difficulty: 'BEGINNER', instructions: 'Vào tư thế Plank cao, kéo nhanh từng đầu gối về phía ngực liên tục với nhịp thở đều để đốt Calo cường độ cao.', imageUrl: ghImg('Mountain_Climbers'), videoUrl: 'https://www.youtube.com/results?search_query=Mountain+Climbers+form', isActive: true },
  { id: 62, externalId: 'Kettlebell_One-Legged_Deadlift', name: 'Vung tạ ấm đốt mỡ toàn thân (Two-Hand Kettlebell Swing)', muscleGroup: 'CORE_CARDIO', equipment: 'Dumbbell', difficulty: 'INTERMEDIATE', instructions: 'Dùng lực bùng nổ từ hông (Hip Hinge) đẩy tạ ấm vung lên ngang tầm ngực, không dùng vai nhấc tạ.', imageUrl: ghImg('Kettlebell_One-Legged_Deadlift'), videoUrl: 'https://www.youtube.com/results?search_query=Kettlebell+Swing+form', isActive: true },
  { id: 63, externalId: 'Rope_Jumping', name: 'Nhảy dây Cardio tốc độ (Jump Rope HIIT)', muscleGroup: 'CORE_CARDIO', equipment: 'Bodyweight', difficulty: 'BEGINNER', instructions: 'Bật nhẹ bằng mũi bàn chân, xoay dây bằng cổ tay với khuỷu tay khép gọn sát sườn trong 60-120 giây mỗi hiệp.', imageUrl: ghImg('Rope_Jumping'), videoUrl: 'https://www.youtube.com/results?search_query=Jump+Rope+Cardio', isActive: true },
  { id: 64, externalId: 'Running_Treadmill', name: 'Đi bộ dốc cao đốt mỡ (Incline Treadmill Walk 12-3-30)', muscleGroup: 'CORE_CARDIO', equipment: 'Machine', difficulty: 'BEGINNER', instructions: 'Chỉnh máy chạy bộ độ dốc 10-12%, tốc độ đi bộ nhanh 4.5-5.0 km/h giúp đốt mỡ tối ưu mà vẫn bảo vệ cơ bắp và khớp gối.', imageUrl: ghImg('Running_Treadmill'), videoUrl: 'https://www.youtube.com/results?search_query=Incline+Treadmill+Walk+fat+loss', isActive: true },
];

const todayKey = new Date().toISOString().split('T')[0];

// 4. NHẬT KÝ DINH DƯỠNG MẪU TRONG NGÀY (Bảng NUTRITION_LOGS)
export const INITIAL_NUTRITION_LOGS: NutritionLogEntry[] = [
  {
    id: 101,
    memberName: 'Võ Duy Phúc',
    memberPhone: '0901234567',
    foodItemId: 25,
    mealType: 'BREAKFAST',
    foodName: 'Phở bò tái nạc (tô vừa, ít nước béo)',
    detectedIngredients: ['Bánh phở tươi 180g', 'Thịt bò tái nạc 120g', 'Hành lá & nước dùng trong'],
    imageUrl: 'https://images.unsplash.com/photo-1582878826629-29b7ad1cdc43?w=600&auto=format&fit=crop&q=80',
    calories: 450,
    proteinG: 29.5,
    carbsG: 58.0,
    fatG: 10.5,
    aiFeedback: 'Bữa sáng giàu đạm nạc và tinh bột nạp glycogen tốt. Hạn chế húp hết nước béo để giảm Natri.',
    sourceType: 'AI_CAMERA',
    loggedAt: new Date(Date.now() - 4 * 3600000).toISOString(),
    dateKey: todayKey,
  },
  {
    id: 102,
    memberName: 'Võ Duy Phúc',
    memberPhone: '0901234567',
    foodItemId: 31,
    mealType: 'LUNCH',
    foodName: 'Cơm phần Healthy: Ức gà áp chảo + Gạo lứt + Bông cải',
    detectedIngredients: ['Ức gà phi lê áp chảo 160g', 'Cơm gạo lứt 150g', 'Bông cải xanh hấp 90g'],
    imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80',
    calories: 468,
    proteinG: 48.0,
    carbsG: 50.0,
    fatG: 7.4,
    aiFeedback: 'Tỷ lệ Macro chuẩn mực cho mục tiêu Tăng cơ (Protein cao, Carb hấp thu chậm Low-GI).',
    reviewedByPtName: 'Nguyễn Minh Tuấn (PT)',
    ptFeedback: 'Khẩu phần trưa rất chuẩn! Chiều nay có lịch tập chân nặng nên nhớ nạp thêm 1 quả chuối trước tập 45 phút nhé.',
    reviewedAt: new Date(Date.now() - 30 * 60000).toISOString(),
    sourceType: 'AI_CAMERA',
    loggedAt: new Date(Date.now() - 1 * 3600000).toISOString(),
    dateKey: todayKey,
  },
];

// 5. GIÁO ÁN CÁ NHÂN HÓA MẪU (Bảng WORKOUT_PLANS & WORKOUT_PLAN_ITEMS - Độc lập từng học viên)
export const INITIAL_WORKOUT_PLANS: WorkoutPlanEntry[] = [
  {
    id: 501,
    memberName: 'Võ Duy Phúc',
    memberPhone: '0901234567',
    ptName: 'Nguyễn Minh Tuấn (PT)',
    title: 'Giáo Án Hypertrophy Tăng Cơ 4 Buổi/Tuần (Push - Pull - Legs - Upper)',
    goal: 'Tăng cơ ngực, vai, lưng xô & sức mạnh nền tảng',
    startDate: todayKey,
    endDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    status: 'ACTIVE',
    notes: 'Khởi động xoay khớp vai kỹ 8 phút trước buổi Push. Uống đủ 2.8L nước/ngày và nạp 25g Whey sau tập.',
    createdAt: new Date().toISOString(),
    items: [
      {
        id: 5001,
        planId: 501,
        exerciseId: 1,
        exerciseName: 'Đẩy ngực ngang thanh đòn (Barbell Bench Press)',
        muscleGroup: 'CHEST',
        equipment: 'Barbell',
        imageUrl: ghImg('Barbell_Bench_Press_-_Medium_Grip'),
        videoUrl: 'https://www.youtube.com/results?search_query=Barbell+Bench+Press+form',
        instructions: 'Nằm ngửa trên ghế phẳng, ép bả vai xuống ghế. Hạ thanh đòn chậm 2-3 giây chạm giữa ngực, thở ra đẩy thẳng lên.',
        dayOfWeek: 2,
        orderIndex: 1,
        sets: 4,
        reps: '8-10',
        targetWeightKg: 60,
        restSeconds: 90,
        ptInstruction: 'Hạ đòn chậm 3 giây chạm giữa ngực, ép chặt bả vai xuống ghế.',
        isCompleted: true,
        completedAt: new Date().toISOString(),
      },
      {
        id: 5002,
        planId: 501,
        exerciseId: 2,
        exerciseName: 'Đẩy ngực trên tạ đơn (Incline Dumbbell Press)',
        muscleGroup: 'CHEST',
        equipment: 'Dumbbell',
        imageUrl: ghImg('Incline_Dumbbell_Press'),
        videoUrl: 'https://www.youtube.com/results?search_query=Incline+Dumbbell+Press+form',
        instructions: 'Chỉnh ghế dốc 30-45 độ. Hạ hai quả tạ đơn ngang ngực trên với khuỷu tay mở 45 độ, đẩy hội tụ lên trên.',
        dayOfWeek: 2,
        orderIndex: 2,
        sets: 4,
        reps: '10-12',
        targetWeightKg: 22,
        restSeconds: 75,
        ptInstruction: 'Ghế dốc 30 độ, mở khuỷu tay 45 độ bảo vệ khớp vai.',
        isCompleted: true,
        completedAt: new Date().toISOString(),
      },
      {
        id: 5003,
        planId: 501,
        exerciseId: 37,
        exerciseName: 'Bay vai ngang tạ đơn (Dumbbell Lateral Raise)',
        muscleGroup: 'SHOULDERS',
        equipment: 'Dumbbell',
        imageUrl: ghImg('Side_Lateral_Raise'),
        videoUrl: 'https://www.youtube.com/results?search_query=Dumbbell+Lateral+Raise',
        instructions: 'Hơi chùng nhẹ khuỷu tay, nâng hai tạ sang ngang bằng lực vai giữa đến ngang tầm vai, tránh nhún cầu vai.',
        dayOfWeek: 2,
        orderIndex: 3,
        sets: 4,
        reps: '12-15',
        targetWeightKg: 10,
        restSeconds: 60,
        ptInstruction: 'Không nhún cầu vai, nâng ngang tầm vai giữ 1 giây.',
        isCompleted: true,
        completedAt: new Date().toISOString(),
      },
      {
        id: 5004,
        planId: 501,
        exerciseId: 50,
        exerciseName: 'Kéo cáp dây thừng tay sau (Cable Rope Tricep Pushdown)',
        muscleGroup: 'ARMS',
        equipment: 'Cable',
        imageUrl: ghImg('Triceps_Pushdown_-_Rope_Attachment'),
        videoUrl: 'https://www.youtube.com/results?search_query=Rope+Tricep+Pushdown',
        instructions: 'Ép chặt khuỷu tay sát mạng sườn, duỗi cẳng tay đẩy dây thừng xuống dưới đồng thời tách nhẹ hai đầu dây ở cuối biên độ.',
        dayOfWeek: 2,
        orderIndex: 4,
        sets: 3,
        reps: '12-15',
        targetWeightKg: 25,
        restSeconds: 60,
        ptInstruction: 'Khóa khuỷu tay cố định sát sườn, tách dây ở cuối biên độ.',
        isCompleted: false,
        completedAt: null,
      },
      {
        id: 5005,
        planId: 501,
        exerciseId: 55,
        exerciseName: 'Giữ tấm ván siết cơ lõi (Forearm Core Plank)',
        muscleGroup: 'CORE_CARDIO',
        equipment: 'Bodyweight',
        imageUrl: ghImg('Plank'),
        videoUrl: 'https://www.youtube.com/results?search_query=Proper+Plank+form',
        instructions: 'Chống hai cẳng tay vuông góc dưới vai, cuộn nhẹ xương chậu, siết chặt bụng và mông giữ lưng thẳng không võng.',
        dayOfWeek: 2,
        orderIndex: 5,
        sets: 3,
        reps: '60 giây',
        targetWeightKg: 0,
        restSeconds: 45,
        ptInstruction: 'Gồng cứng bụng dưới, thở đều không nín thở.',
        isCompleted: false,
        completedAt: null,
      },
      {
        id: 5006,
        planId: 501,
        exerciseId: 13,
        exerciseName: 'Kéo xô máy tay rộng (Wide-Grip Lat Pulldown)',
        muscleGroup: 'BACK',
        equipment: 'Cable',
        imageUrl: ghImg('Wide-Grip_Lat_Pulldown'),
        videoUrl: 'https://www.youtube.com/results?search_query=Lat+Pulldown+form',
        instructions: 'Ngồi cố định đùi dưới đệm, hơi ngả lưng 15 độ, kéo thanh đòn về sát ngực trên bằng lực cơ xô.',
        dayOfWeek: 4,
        orderIndex: 1,
        sets: 4,
        reps: '10-12',
        targetWeightKg: 55,
        restSeconds: 75,
        ptInstruction: 'Hạ bả vai trước khi kéo thanh đòn về ngực trên.',
        isCompleted: false,
        completedAt: null,
      },
      {
        id: 5007,
        planId: 501,
        exerciseId: 14,
        exerciseName: 'Gập người chèo tạ đòn (Bent-Over Barbell Row)',
        muscleGroup: 'BACK',
        equipment: 'Barbell',
        imageUrl: ghImg('Bent_Over_Barbell_Row'),
        videoUrl: 'https://www.youtube.com/results?search_query=Barbell+Row+form',
        instructions: 'Gập hông giữ lưng thẳng góc 45 độ, kéo thanh đòn về phía rốn, ép chặt hai xương bả vai vào nhau.',
        dayOfWeek: 4,
        orderIndex: 2,
        sets: 4,
        reps: '8-10',
        targetWeightKg: 50,
        restSeconds: 90,
        ptInstruction: 'Lưng thẳng góc 45 độ, kéo thanh đòn về rốn.',
        isCompleted: false,
        completedAt: null,
      },
      {
        id: 5008,
        planId: 501,
        exerciseId: 23,
        exerciseName: 'Gánh tạ đòn sâu (Barbell Back Squat)',
        muscleGroup: 'LEGS',
        equipment: 'Barbell',
        imageUrl: ghImg('Barbell_Full_Squat'),
        videoUrl: 'https://www.youtube.com/results?search_query=Barbell+Back+Squat+form',
        instructions: 'Đặt thanh đòn lên cầu vai, hít sâu gồng core, hạ hông xuống sâu dưới gối rồi đạp mạnh lên.',
        dayOfWeek: 6,
        orderIndex: 1,
        sets: 4,
        reps: '8',
        targetWeightKg: 80,
        restSeconds: 120,
        ptInstruction: 'Hít sâu gồng chặt bụng (Bracing), gối mở theo hướng mũi chân.',
        isCompleted: false,
        completedAt: null,
      },
      {
        id: 5009,
        planId: 501,
        exerciseId: 25,
        exerciseName: 'Kéo tạ đòn đùi sau & mông (Romanian Deadlift - RDL)',
        muscleGroup: 'LEGS',
        equipment: 'Barbell',
        imageUrl: ghImg('Romanian_Deadlift'),
        videoUrl: 'https://www.youtube.com/results?search_query=Romanian+Deadlift+form',
        instructions: 'Hơi mở nhẹ khớp gối, đẩy hông ra sau tối đa trong khi trượt thanh đòn sát đùi đến giữa ống chân.',
        dayOfWeek: 6,
        orderIndex: 2,
        sets: 3,
        reps: '10-12',
        targetWeightKg: 70,
        restSeconds: 90,
        ptInstruction: 'Đẩy hông ra sau cảm nhận căng đùi sau, giữ đòn sát ống chân.',
        isCompleted: false,
        completedAt: null,
      },
    ],
  },
  {
    id: 502,
    memberName: 'Trần Minh Khôi',
    memberPhone: '0933888999',
    ptName: 'Nguyễn Minh Tuấn (PT)',
    title: 'Giáo Án Đốt Mỡ & Săn Chắc Toàn Thân 3 Buổi/Tuần',
    goal: 'Giảm mỡ nội tạng, tăng sức bền tim mạch & giữ cơ',
    startDate: todayKey,
    endDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    status: 'ACTIVE',
    notes: 'Giữ nhịp nghỉ ngắn 60 giây giữa các hiệp, đi bộ dốc 15 phút cuối mỗi buổi tập.',
    createdAt: new Date().toISOString(),
    items: [
      {
        id: 5021,
        planId: 502,
        exerciseId: 1,
        exerciseName: 'Đẩy ngực ngang thanh đòn (Barbell Bench Press)',
        muscleGroup: 'CHEST',
        equipment: 'Barbell',
        imageUrl: ghImg('Barbell_Bench_Press_-_Medium_Grip'),
        videoUrl: 'https://www.youtube.com/results?search_query=Barbell+Bench+Press+form',
        dayOfWeek: 2,
        orderIndex: 1,
        sets: 3,
        reps: '12',
        targetWeightKg: 30,
        restSeconds: 60,
        ptInstruction: 'Mức tạ vừa sức 30kg để chuẩn hóa quỹ đạo thanh đòn.',
        isCompleted: true,
        completedAt: new Date().toISOString(),
      },
      {
        id: 5022,
        planId: 502,
        exerciseId: 31,
        exerciseName: 'Ôm tạ đơn Squat trước ngực (Dumbbell Goblet Squat)',
        muscleGroup: 'LEGS',
        equipment: 'Dumbbell',
        imageUrl: ghImg('Goblet_Squat'),
        videoUrl: 'https://www.youtube.com/results?search_query=Goblet+Squat+form',
        dayOfWeek: 4,
        orderIndex: 1,
        sets: 3,
        reps: '15',
        targetWeightKg: 16,
        restSeconds: 60,
        ptInstruction: 'Ôm tạ sát ngực, giữ lưng thẳng đứng.',
        isCompleted: false,
        completedAt: null,
      },
      {
        id: 5023,
        planId: 502,
        exerciseId: 64,
        exerciseName: 'Đi bộ dốc cao đốt mỡ (Incline Treadmill Walk 12-3-30)',
        muscleGroup: 'CORE_CARDIO',
        equipment: 'Machine',
        imageUrl: ghImg('Running_Treadmill'),
        videoUrl: 'https://www.youtube.com/results?search_query=Incline+Treadmill+Walk+fat+loss',
        dayOfWeek: 6,
        orderIndex: 1,
        sets: 1,
        reps: '20 phút',
        targetWeightKg: 0,
        restSeconds: 0,
        ptInstruction: 'Độ dốc 10%, tốc độ 4.8 km/h, không vịn tay vào máy.',
        isCompleted: false,
        completedAt: null,
      },
    ],
  },
];

// ==================== 6. DỮ LIỆU MẪU QUẢN TRỊ NHÂN SỰ PT (BẢNG 19, 20, 21 - Hoan_Chinh-v3) ====================

export const normalizePtCleanName = (name: string): string =>
  (name || '').replace(/\s*\((HLV\s*)?PT\)\s*$/i, '').trim().toLowerCase();

export const INITIAL_PT_PROFILES: PtProfileConfig[] = [
  {
    ptName: 'Nguyễn Minh Tuấn (PT)',
    ptEmail: 'pt.tuan@citygym.vn',
    ptPhone: '0911223344',
    specialty: 'Tăng cơ Hypertrophy, Phục hồi vận động',
    certNames: 'NASM-CPT, Precision Nutrition',
    baseSalary: 6000000,
    commissionPerSession: 150000,
    ratingAvg: 4.8,
    totalReviews: 4,
    isAvailable: true,
  },
  {
    ptName: 'Trần Hoàng Yến (PT)',
    ptEmail: 'pt.yen@citygym.vn',
    ptPhone: '0933445566',
    specialty: 'Siết mỡ nữ, Yoga Vinyasa, Thể lực đa năng',
    certNames: 'ACE-CPT, Yoga Alliance 200h',
    baseSalary: 5500000,
    commissionPerSession: 150000,
    ratingAvg: 5.0,
    totalReviews: 2,
    isAvailable: true,
  },
  {
    ptName: 'Lê Văn Hùng (PT)',
    ptEmail: 'pt.hung@citygym.vn',
    ptPhone: '0944556677',
    specialty: 'Functional Training & Phục hồi chấn thương',
    certNames: 'ISSA-CPT, Rehab Specialist',
    baseSalary: 5500000,
    commissionPerSession: 150000,
    ratingAvg: 4.7,
    totalReviews: 1,
    isAvailable: true,
  },
];

const tomorrowKey = new Date(Date.now() + 86400000).toISOString().split('T')[0];
const twoDaysLaterKey = new Date(Date.now() + 2 * 86400000).toISOString().split('T')[0];

export const INITIAL_PT_SCHEDULES: PtScheduleEntry[] = [
  // Ca làm việc tuần cố định (WORK_SHIFT) cho Nguyễn Minh Tuấn (Thứ 2 -> Thứ 7: 07:00 - 21:30)
  ...[2, 3, 4, 5, 6, 7].map((day, idx) => ({
    id: 7001 + idx,
    ptName: 'Nguyễn Minh Tuấn (PT)',
    scheduleType: 'WORK_SHIFT' as const,
    dayOfWeek: day,
    specificDate: null,
    startTime: '07:00',
    endTime: '21:30',
    reason: 'Ca làm việc cố định tuần do Admin phân công',
    status: 'APPROVED' as const,
    approvedBy: 'Admin CITYGYM',
    createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
  })),
  // Ca làm việc tuần cố định cho Trần Hoàng Yến (Thứ 2 -> Chủ Nhật: 07:00 - 20:30)
  ...[2, 3, 4, 5, 6, 7, 8].map((day, idx) => ({
    id: 7020 + idx,
    ptName: 'Trần Hoàng Yến (PT)',
    scheduleType: 'WORK_SHIFT' as const,
    dayOfWeek: day,
    specificDate: null,
    startTime: '07:00',
    endTime: '20:30',
    reason: 'Ca làm việc cố định tuần do Admin phân công',
    status: 'APPROVED' as const,
    approvedBy: 'Admin CITYGYM',
    createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
  })),
  // Ca làm việc tuần cố định cho Lê Văn Hùng (Thứ 2 -> Thứ 7: 07:00 - 21:30)
  ...[2, 3, 4, 5, 6, 7].map((day, idx) => ({
    id: 7040 + idx,
    ptName: 'Lê Văn Hùng (PT)',
    scheduleType: 'WORK_SHIFT' as const,
    dayOfWeek: day,
    specificDate: null,
    startTime: '07:00',
    endTime: '21:30',
    reason: 'Ca làm việc cố định tuần do Admin phân công',
    status: 'APPROVED' as const,
    approvedBy: 'Admin CITYGYM',
    createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
  })),
  // Ca nghỉ phép ĐÃ DUYỆT mẫu (APPROVED) sáng ngày mai để kiểm thử khóa slot ngay lập tức (Kịch bản 20)
  {
    id: 7101,
    ptName: 'Nguyễn Minh Tuấn (PT)',
    scheduleType: 'LEAVE_REQUEST',
    dayOfWeek: null,
    specificDate: tomorrowKey,
    startTime: '07:00',
    endTime: '12:00',
    reason: 'Nghỉ phép buổi sáng đi khám sức khỏe định kỳ (Đã duyệt — Tự khóa slot sáng)',
    status: 'APPROVED',
    approvedBy: 'Admin CITYGYM',
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  // Đơn xin nghỉ phép ĐANG CHỜ ADMIN DUYỆT (PENDING) để demo quy trình phê duyệt
  {
    id: 7102,
    ptName: 'Nguyễn Minh Tuấn (PT)',
    scheduleType: 'BUSY_BLOCK',
    dayOfWeek: null,
    specificDate: twoDaysLaterKey,
    startTime: '15:00',
    endTime: '17:00',
    reason: 'Tham gia đào tạo nội bộ kỹ thuật phục hồi chấn thương vai',
    status: 'PENDING',
    approvedBy: null,
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
];

export const INITIAL_PT_REVIEWS: PtReviewEntry[] = [
  {
    id: 8001,
    bookingId: 2,
    memberName: 'Nguyễn Thị Bích',
    memberPhone: '0912333444',
    ptName: 'Trần Hoàng Yến (PT)',
    rating: 5,
    comment: 'HLV Yến hướng dẫn cực kỳ tận tâm, chỉnh kỹ thuật Squat và tư vấn dinh dưỡng giảm mỡ rất hiệu quả!',
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    id: 8002,
    bookingId: 9901,
    memberName: 'Trần Minh Khôi',
    memberPhone: '0933888999',
    ptName: 'Nguyễn Minh Tuấn (PT)',
    rating: 5,
    comment: 'Buổi tập Hypertrophy rất chất lượng, PT theo sát từng hiệp và góp ý bữa ăn rất chi tiết.',
    createdAt: new Date(Date.now() - 5 * 86400000).toISOString(),
  },
  {
    id: 8003,
    bookingId: 9902,
    memberName: 'Võ Duy Phúc',
    memberPhone: '0901234567',
    ptName: 'Nguyễn Minh Tuấn (PT)',
    rating: 5,
    comment: 'Tăng mức tạ Bench Press từ 45kg lên 60kg sau 1 tháng theo giáo án cá nhân hóa của thầy Tuấn!',
    createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
  },
];

export const INITIAL_PT_PAYROLLS: PtPayrollEntry[] = [
  {
    id: 9001,
    ptName: 'Nguyễn Minh Tuấn (PT)',
    monthYear: '2026-11',
    completedSessions: 24,
    baseSalary: 6000000,
    commissionRate: 150000,
    commissionAmount: 3600000,
    bonusAmount: 500000,
    deductionAmount: 0,
    totalPay: 10100000,
    ratingAvgSnapshot: 4.9,
    status: 'PAID',
    approvedBy: 'ThS. Bùi Nhật Bằng & Võ Duy Phúc',
    paidAt: '2026-12-01 10:15',
    createdAt: '2026-11-30T18:00:00.000Z',
  },
  {
    id: 9002,
    ptName: 'Trần Hoàng Yến (PT)',
    monthYear: '2026-11',
    completedSessions: 18,
    baseSalary: 5500000,
    commissionRate: 150000,
    commissionAmount: 2700000,
    bonusAmount: 300000,
    deductionAmount: 0,
    totalPay: 8500000,
    ratingAvgSnapshot: 5.0,
    status: 'PAID',
    approvedBy: 'ThS. Bùi Nhật Bằng & Võ Duy Phúc',
    paidAt: '2026-12-01 10:18',
    createdAt: '2026-11-30T18:00:00.000Z',
  },
];

// Kiểm tra khung giờ (vd '09:00 - 10:00') của PT trên ngày YYYY-MM-DD có bị khóa bởi pt_schedules hay không
export const checkPtSlotScheduleBlock = (
  ptName: string,
  dateIso: string,
  slotStr: string,
  schedules: PtScheduleEntry[]
): { blocked: boolean; reason?: string } => {
  const cleanPt = normalizePtCleanName(ptName);
  const [slotStart, slotEnd] = slotStr.split('-').map((s) => s.trim());
  if (!slotStart || !slotEnd) return { blocked: false };

  const ptSchedules = schedules.filter(
    (s) => s.status === 'APPROVED' && normalizePtCleanName(s.ptName) === cleanPt
  );

  // 1. Kiểm tra LEAVE_REQUEST hoặc BUSY_BLOCK đã APPROVED trên ngày cụ thể
  const leaveHit = ptSchedules.find(
    (s) =>
      (s.scheduleType === 'LEAVE_REQUEST' || s.scheduleType === 'BUSY_BLOCK') &&
      s.specificDate === dateIso &&
      slotStart < s.endTime &&
      slotEnd > s.startTime
  );
  if (leaveHit) {
    return {
      blocked: true,
      reason:
        leaveHit.scheduleType === 'LEAVE_REQUEST'
          ? `PT Nghỉ Phép (${leaveHit.startTime}-${leaveHit.endTime})`
          : `PT Báo Bận (${leaveHit.startTime}-${leaveHit.endTime})`,
    };
  }

  // 2. Kiểm tra có nằm trong ca làm việc cố định WORK_SHIFT không (nếu PT đã được Admin phân ca)
  const workShifts = ptSchedules.filter((s) => s.scheduleType === 'WORK_SHIFT');
  if (workShifts.length > 0) {
    const dObj = new Date(`${dateIso}T00:00:00`);
    const jsDay = dObj.getDay(); // 0=CN, 1=T2..6=T7
    const dayOfWeek = jsDay === 0 ? 8 : jsDay + 1;
    const dayShifts = workShifts.filter((s) => s.dayOfWeek === dayOfWeek);
    if (dayShifts.length === 0) {
      return { blocked: true, reason: 'PT Không Có Ca Làm Việc Ngày Này' };
    }
    const insideShift = dayShifts.some((s) => slotStart >= s.startTime && slotEnd <= s.endTime);
    if (!insideShift) {
      return { blocked: true, reason: 'Ngoài Ca Làm Việc Của PT' };
    }
  }

  return { blocked: false };
};
