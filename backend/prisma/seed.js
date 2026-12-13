"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcrypt_1 = __importDefault(require("bcrypt"));
const v4SeedCatalog_js_1 = require("./v4SeedCatalog.js");
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('🌱 Đang khởi tạo dữ liệu mẫu chuẩn v4_CHUAN_DEV (18 bảng) cho CITYGYM...');
    // 1. Xóa dữ liệu cũ theo đúng thứ tự khóa ngoại
    await prisma.workoutPlanItem.deleteMany();
    await prisma.workoutPlan.deleteMany();
    await prisma.exercise.deleteMany();
    await prisma.nutritionLog.deleteMany();
    await prisma.foodItem.deleteMany();
    await prisma.checkIn.deleteMany();
    await prisma.pTBooking.deleteMany();
    await prisma.classEnrollment.deleteMany();
    await prisma.groupClass.deleteMany();
    await prisma.bodyMetric.deleteMany();
    await prisma.payment.deleteMany();
    await prisma.membershipFreeze.deleteMany();
    await prisma.membership.deleteMany();
    await prisma.trialBooking.deleteMany();
    await prisma.lead.deleteMany();
    await prisma.package.deleteMany();
    await prisma.memberProfile.deleteMany();
    await prisma.pTProfile.deleteMany();
    await prisma.notification.deleteMany();
    await prisma.user.deleteMany();
    const saltRounds = 10;
    const commonPassword = await bcrypt_1.default.hash('123456', saltRounds);
    // 2. Tạo Tài khoản Quản trị viên (Admin)
    const admin = await prisma.user.create({
        data: {
            phone: '0900000001',
            email: 'admin@citygym.vn',
            passwordHash: commonPassword,
            fullName: 'Quản Trị Viên Hệ Thống',
            role: client_1.Role.ADMIN,
        },
    });
    // 3. Tạo Nhân viên Lễ tân (Staff)
    const staff = await prisma.user.create({
        data: {
            phone: '0900000002',
            email: 'staff@citygym.vn',
            passwordHash: commonPassword,
            fullName: 'Lễ Tân Nguyễn Thị Mai',
            role: client_1.Role.STAFF,
        },
    });
    // 4. Tạo các Huấn luyện viên cá nhân (PT)
    const pt1 = await prisma.user.create({
        data: {
            phone: '0900000003',
            email: 'pt.tuan@citygym.vn',
            passwordHash: commonPassword,
            fullName: 'Nguyễn Minh Tuấn',
            role: client_1.Role.PT,
            ptProfile: {
                create: {
                    specialty: 'Tăng cơ Hypertrophy, Phục hồi vận động',
                    experienceYears: 6,
                    certNames: 'NASM-CPT, Precision Nutrition',
                    ratingAvg: 4.9,
                    commissionRate: 0.25,
                },
            },
        },
    });
    const pt2 = await prisma.user.create({
        data: {
            phone: '0900000004',
            email: 'pt.yen@citygym.vn',
            passwordHash: commonPassword,
            fullName: 'Trần Hoàng Yến',
            role: client_1.Role.PT,
            ptProfile: {
                create: {
                    specialty: 'Siết mỡ nữ, Yoga Vinyasa, Thể lực đa năng',
                    experienceYears: 5,
                    certNames: 'ACE-CPT, Yoga Alliance 200h',
                    ratingAvg: 5.0,
                    commissionRate: 0.25,
                },
            },
        },
    });
    // 5. Tạo Hội viên VIP (có đặc quyền AI Dinh dưỡng & Giáo án PT)
    const member = await prisma.user.create({
        data: {
            phone: '0901234567',
            email: 'phuc.voduy@stu.edu.vn',
            passwordHash: commonPassword,
            fullName: 'Võ Duy Phúc',
            role: client_1.Role.MEMBER,
            memberProfile: {
                create: {
                    gender: 'NAM',
                    dob: new Date('2003-05-15'),
                    address: '180 Cao Lỗ, Phường 4, Quận 8, TP. Hồ Chí Minh',
                    emergencyContact: '0909888999 (Phụ huynh)',
                    qrSecret: 'CITYGYM-SECRET-PHUC-2026',
                    fitnessGoal: client_1.FitnessGoal.GAIN_MUSCLE,
                },
            },
        },
    });
    // Hội viên gói Cơ bản (has_ai_nutrition = FALSE) để kiểm thử Feature Gating 403 Forbidden
    const basicMember = await prisma.user.create({
        data: {
            phone: '0988777666',
            email: 'nam.le@gmail.com',
            passwordHash: commonPassword,
            fullName: 'Lê Hoàng Nam',
            role: client_1.Role.MEMBER,
            memberProfile: {
                create: {
                    gender: 'NAM',
                    dob: new Date('2001-09-20'),
                    address: 'Quận 7, TP. Hồ Chí Minh',
                    qrSecret: 'CITYGYM-SECRET-NAM-2026',
                    fitnessGoal: client_1.FitnessGoal.LOSE_FAT,
                },
            },
        },
    });
    // 6. Tạo Gói tập kèm cờ đặc quyền hasAiNutrition
    const pkgBasic = await prisma.package.create({
        data: {
            code: 'CITY_BASIC_1M',
            name: 'CityBasic 1 Tháng',
            packageType: client_1.PackageType.TIME_BASED,
            durationDays: 30,
            ptSessions: 0,
            price: 650000,
            maxFreezeDays: 0,
            hasAiNutrition: false,
            description: 'Tập luyện không giới hạn khung giờ, miễn phí tủ locker & nước uống (Không bao gồm AI Camera).',
        },
    });
    const pkgPro = await prisma.package.create({
        data: {
            code: 'CITY_PRO_6M',
            name: 'CityPro 6 Tháng',
            packageType: client_1.PackageType.COMBO,
            durationDays: 180,
            ptSessions: 5,
            price: 3200000,
            maxFreezeDays: 30,
            hasAiNutrition: true,
            description: 'Toàn quyền Gym, Yoga, GroupX, tặng 05 buổi PT, mở khóa AI Food Scanner & bảo lưu 30 ngày.',
        },
    });
    const pkgVIP = await prisma.package.create({
        data: {
            code: 'CITY_VIP_12M',
            name: 'CityVIP 12 Tháng',
            packageType: client_1.PackageType.COMBO,
            durationDays: 365,
            ptSessions: 20,
            price: 5800000,
            maxFreezeDays: 60,
            hasAiNutrition: true,
            description: 'Full đặc quyền VIP, 20 buổi kèm PT 1-1, mở khóa AI Dinh dưỡng Gemini Vision, bảo lưu 60 ngày.',
        },
    });
    await prisma.package.create({
        data: {
            code: 'PT_12_SESSIONS',
            name: 'Gói PT Kèm Riêng 12 Buổi',
            packageType: client_1.PackageType.PT_SESSION,
            durationDays: 60,
            ptSessions: 12,
            price: 4200000,
            maxFreezeDays: 15,
            hasAiNutrition: true,
            description: 'Huấn luyện 1-1 chuyên sâu 60 phút/buổi, giao giáo án cá nhân hóa & AI Dinh dưỡng.',
        },
    });
    // 7. Tạo Hợp đồng hội viên
    const today = new Date();
    const vipEndDate = new Date();
    vipEndDate.setDate(today.getDate() + 286);
    const basicEndDate = new Date();
    basicEndDate.setDate(today.getDate() + 25);
    const membership = await prisma.membership.create({
        data: {
            contractCode: 'HD-2026-0001',
            memberId: member.id,
            packageId: pkgVIP.id,
            assignedPtId: pt1.id,
            startDate: today,
            endDate: vipEndDate,
            remainingSessions: 18,
            status: client_1.MembershipStatus.ACTIVE,
            totalAmount: 5800000,
            paidAmount: 5800000,
            createdBy: staff.id,
        },
    });
    await prisma.membership.create({
        data: {
            contractCode: 'HD-2026-0003',
            memberId: basicMember.id,
            packageId: pkgBasic.id,
            startDate: today,
            endDate: basicEndDate,
            remainingSessions: 0,
            status: client_1.MembershipStatus.ACTIVE,
            totalAmount: 650000,
            paidAmount: 650000,
            createdBy: staff.id,
        },
    });
    // 8. Hóa đơn thanh toán & Lượt Check-in mẫu
    await prisma.payment.create({
        data: {
            membershipId: membership.id,
            paymentCode: 'PAY-2026-0001',
            amount: 5800000,
            paymentMethod: client_1.PaymentMethod.VIETQR,
            gatewayTransId: 'MBB_TRANS_882910',
            status: client_1.PaymentStatus.PAID,
            paidAt: today,
            note: 'Thanh toán chuyển khoản VietQR thành công',
            processedBy: staff.id,
        },
    });
    await prisma.checkIn.create({
        data: {
            memberId: member.id,
            membershipId: membership.id,
            status: client_1.CheckinStatus.SUCCESS,
            staffId: staff.id,
        },
    });
    // 9. Chỉ số thể trạng InBody (TDEE nền tảng cho AI Dinh dưỡng)
    await prisma.bodyMetric.create({
        data: {
            memberId: member.id,
            ptId: pt1.id,
            height: 172,
            weight: 68.2,
            bodyFatPct: 15.8,
            muscleMassKg: 33.9,
            bmi: 23.1,
            bmr: 1675,
            tdee: 2350,
            recommendations: 'Thể trạng tốt, tập trung tăng cơ Hypertrophy 4 buổi/tuần, mục tiêu ~2.650 kcal & 150g Protein/ngày.',
        },
    });
    // 10. Lead mẫu từ Landing Page
    await prisma.lead.create({
        data: {
            fullName: 'Trần Văn Nam',
            phone: '0912345678',
            email: 'nam.tran@gmail.com',
            interestService: 'Tập cùng PT',
            goal: 'Giảm mỡ bụng, cải thiện đau lưng',
            initialBmi: 26.2,
            initialTdee: 2450,
            assignedStaffId: staff.id,
            trialBookings: {
                create: {
                    ticketCode: 'TRIAL-882910',
                    scheduledDate: today,
                    timeSlot: 'evening',
                    status: 'ISSUED',
                },
            },
        },
    });
    // 11. Nạp 32 Thực phẩm & Món ăn chuẩn (Viện Dinh dưỡng QG & USDA)
    console.log(`🥗 Đang nạp ${v4SeedCatalog_js_1.STANDARD_FOOD_ITEMS_VI.length} thực phẩm chuẩn vào bảng food_items...`);
    const createdFoods = [];
    for (const food of v4SeedCatalog_js_1.STANDARD_FOOD_ITEMS_VI) {
        const f = await prisma.foodItem.create({
            data: {
                name: food.name,
                category: food.category,
                servingUnit: food.servingUnit,
                calories: food.calories,
                proteinG: food.proteinG,
                carbsG: food.carbsG,
                fatG: food.fatG,
                mealTag: food.mealTag,
                source: food.source,
                isActive: true,
            },
        });
        createdFoods.push(f);
    }
    // 12. Tạo Nhật ký dinh dưỡng mẫu trong ngày cho Võ Duy Phúc
    await prisma.nutritionLog.create({
        data: {
            memberId: member.id,
            foodItemId: createdFoods[24]?.id || null,
            mealType: client_1.MealType.BREAKFAST,
            foodName: 'Phở bò tái nạc (tô vừa, ít nước béo)',
            detectedIngredients: JSON.stringify(['Bánh phở tươi 180g', 'Thịt bò tái nạc 120g', 'Nước dùng trong & hành lá']),
            calories: 450,
            proteinG: 29.5,
            carbsG: 58.0,
            fatG: 10.5,
            aiFeedback: 'Bữa sáng giàu đạm nạc và tinh bột nạp glycogen tốt trước ngày tập nặng. Lưu ý không húp hết nước béo.',
            sourceType: client_1.NutritionSourceType.AI_CAMERA,
        },
    });
    await prisma.nutritionLog.create({
        data: {
            memberId: member.id,
            foodItemId: createdFoods[30]?.id || null,
            mealType: client_1.MealType.LUNCH,
            foodName: 'Cơm phần Healthy: Ức gà áp chảo + Gạo lứt + Bông cải',
            detectedIngredients: JSON.stringify(['Ức gà áp chảo 160g', 'Cơm gạo lứt 150g', 'Bông cải xanh hấp 90g']),
            calories: 468,
            proteinG: 48.0,
            carbsG: 50.0,
            fatG: 7.4,
            aiFeedback: 'Tỷ lệ Macro chuẩn mực cho mục tiêu Tăng cơ (Protein cao, Carb hấp thu chậm Low-GI).',
            sourceType: client_1.NutritionSourceType.AI_CAMERA,
        },
    });
    // 13. Nạp 64 Bài tập chuẩn Việt hóa từ Free Exercise DB (GitHub)
    console.log(`🏋️ Đang nạp ${v4SeedCatalog_js_1.FREE_EXERCISE_DB_VI.length} bài tập Free Exercise DB vào bảng exercises...`);
    const exerciseMap = new Map();
    for (const ex of v4SeedCatalog_js_1.FREE_EXERCISE_DB_VI) {
        const savedEx = await prisma.exercise.upsert({
            where: { externalId: ex.externalId },
            update: {
                name: ex.name,
                muscleGroup: ex.muscleGroup,
                equipment: ex.equipment,
                difficulty: ex.difficulty,
                instructions: ex.instructions,
                imageUrl: ex.imageUrl,
                videoUrl: ex.videoUrl,
                isActive: true,
            },
            create: {
                externalId: ex.externalId,
                name: ex.name,
                muscleGroup: ex.muscleGroup,
                equipment: ex.equipment,
                difficulty: ex.difficulty,
                instructions: ex.instructions,
                imageUrl: ex.imageUrl,
                videoUrl: ex.videoUrl,
                isActive: true,
            },
        });
        exerciseMap.set(ex.externalId, savedEx.id);
    }
    // 14. Tạo Giáo án luyện tập cá nhân hóa mẫu do PT Nguyễn Minh Tuấn giao cho Võ Duy Phúc
    const endPlanDate = new Date();
    endPlanDate.setDate(today.getDate() + 30);
    await prisma.workoutPlan.create({
        data: {
            memberId: member.id,
            ptId: pt1.id,
            title: 'Giáo Án Hypertrophy Tăng Cơ 4 Buổi/Tuần (Push - Pull - Legs - Upper)',
            goal: 'Tăng cơ ngực, vai, lưng xô & sức mạnh nền tảng',
            startDate: today,
            endDate: endPlanDate,
            status: client_1.WorkoutPlanStatus.ACTIVE,
            notes: 'Khởi động kỹ khớp vai 8 phút trước buổi Push. Uống đủ 2.8L nước và bổ sung 25g Whey sau tập.',
            items: {
                create: [
                    {
                        exerciseId: exerciseMap.get('Barbell_Bench_Press_-_Medium_Grip'),
                        dayOfWeek: 2, // Thứ 2
                        orderIndex: 1,
                        sets: 4,
                        reps: '8-10',
                        targetWeightKg: 60,
                        restSeconds: 90,
                        ptInstruction: 'Hạ thanh đòn chậm 3 giây chạm ngực giữa, ép chặt bả vai xuống ghế.',
                        isCompleted: true,
                        completedAt: today,
                    },
                    {
                        exerciseId: exerciseMap.get('Incline_Dumbbell_Press'),
                        dayOfWeek: 2,
                        orderIndex: 2,
                        sets: 4,
                        reps: '10-12',
                        targetWeightKg: 22,
                        restSeconds: 75,
                        ptInstruction: 'Ghế dốc 30 độ, mở khuỷu tay 45 độ bảo vệ khớp vai.',
                        isCompleted: true,
                        completedAt: today,
                    },
                    {
                        exerciseId: exerciseMap.get('Side_Lateral_Raise'),
                        dayOfWeek: 2,
                        orderIndex: 3,
                        sets: 4,
                        reps: '12-15',
                        targetWeightKg: 10,
                        restSeconds: 60,
                        ptInstruction: 'Không nhún cầu vai, nâng tạ ngang tầm vai giữ 1 giây.',
                        isCompleted: false,
                    },
                    {
                        exerciseId: exerciseMap.get('Wide-Grip_Lat_Pulldown'),
                        dayOfWeek: 4, // Thứ 4
                        orderIndex: 1,
                        sets: 4,
                        reps: '10-12',
                        targetWeightKg: 55,
                        restSeconds: 75,
                        ptInstruction: 'Hạ vai trước khi kéo thanh đòn về ngực trên.',
                        isCompleted: false,
                    },
                    {
                        exerciseId: exerciseMap.get('Bent_Over_Barbell_Row'),
                        dayOfWeek: 4,
                        orderIndex: 2,
                        sets: 4,
                        reps: '8-10',
                        targetWeightKg: 50,
                        restSeconds: 90,
                        ptInstruction: 'Giữ cột sống thẳng góc 45 độ, kéo đòn về phía rốn.',
                        isCompleted: false,
                    },
                    {
                        exerciseId: exerciseMap.get('Barbell_Full_Squat'),
                        dayOfWeek: 6, // Thứ 6
                        orderIndex: 1,
                        sets: 4,
                        reps: '8',
                        targetWeightKg: 80,
                        restSeconds: 120,
                        ptInstruction: 'Hít sâu gồng chặt bụng (Bracing), xuống sâu qua song song.',
                        isCompleted: false,
                    },
                    {
                        exerciseId: exerciseMap.get('Romanian_Deadlift'),
                        dayOfWeek: 6,
                        orderIndex: 2,
                        sets: 3,
                        reps: '10-12',
                        targetWeightKg: 70,
                        restSeconds: 90,
                        ptInstruction: 'Đẩy hông ra sau tối đa, trượt đòn sát ống chân.',
                        isCompleted: false,
                    },
                ],
            },
        },
    });
    console.log('✅ Khởi tạo CSDL 18 bảng hoàn tất!');
    console.log('----------------------------------------------------');
    console.log('Tài khoản Admin:        phone: 0900000001 / pass: 123456');
    console.log('Tài khoản Lễ tân:       phone: 0900000002 / pass: 123456');
    console.log('Tài khoản PT:           phone: 0900000003 / pass: 123456');
    console.log('Hội viên VIP (Có AI):   phone: 0901234567 / pass: 123456');
    console.log('Hội viên Basic (Khóa):  phone: 0988777666 / pass: 123456');
    console.log('----------------------------------------------------');
}
main()
    .catch((e) => {
    console.error('❌ Lỗi khi seed dữ liệu:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
