import React, { useState, useEffect } from 'react';
import {
  Dumbbell, Search, PlusCircle, Trash2, CheckCircle2, Save,
  UserCheck, AlertCircle, Sparkles, Plus, X
} from 'lucide-react';
import {
  ExerciseDifficulty,
  ExerciseItem,
  Membership,
  MuscleGroup,
  WorkoutPlanEntry,
  WorkoutPlanItemEntry,
} from '../../types';
import { DAY_OF_WEEK_LABELS, MUSCLE_GROUP_LABELS } from '../../data/v4SeedData';

interface TrainerWorkoutBuilderProps {
  trainerName: string;
  assignedMembers: Membership[];
  exercises: ExerciseItem[];
  workoutPlans: WorkoutPlanEntry[];
  preselectedMemberId?: number;
  preselectedMemberPhone?: string;
  onSaveWorkoutPlan: (plan: WorkoutPlanEntry) => void;
  onAddCustomExercise: (exercise: ExerciseItem) => void;
}

const matchesMemberPlan = (p: WorkoutPlanEntry, m: Membership): boolean => {
  if (p.status !== 'ACTIVE') return false;
  const pName = (p.memberName || '').trim().toLowerCase();
  const mName = (m.memberName || '').trim().toLowerCase();
  return pName === mName;
};

export const TrainerWorkoutBuilder: React.FC<TrainerWorkoutBuilderProps> = ({
  trainerName,
  assignedMembers,
  exercises,
  workoutPlans,
  preselectedMemberId,
  preselectedMemberPhone,
  onSaveWorkoutPlan,
  onAddCustomExercise,
}) => {
  const [selectedMemberId, setSelectedMemberId] = useState<number | null>(() => {
    if (preselectedMemberId) return preselectedMemberId;
    if (preselectedMemberPhone) {
      const found = assignedMembers.find((m) => m.memberPhone === preselectedMemberPhone);
      if (found) return found.id;
    }
    return assignedMembers[0]?.id ?? null;
  });

  useEffect(() => {
    if (preselectedMemberId) {
      setSelectedMemberId(preselectedMemberId);
    } else if (preselectedMemberPhone) {
      const found = assignedMembers.find((m) => m.memberPhone === preselectedMemberPhone);
      if (found) setSelectedMemberId(found.id);
    }
  }, [preselectedMemberId, preselectedMemberPhone]);

  const currentMember =
    assignedMembers.find((m) => m.id === selectedMemberId) || assignedMembers[0] || null;

  const existingPlan = currentMember
    ? workoutPlans.find((p) => matchesMemberPlan(p, currentMember)) || null
    : null;

  const [planTitle, setPlanTitle] = useState('');
  const [planGoal, setPlanGoal] = useState('');
  const [planNotes, setPlanNotes] = useState('');
  const [draftItems, setDraftItems] = useState<WorkoutPlanItemEntry[]>([]);
  const [targetDay, setTargetDay] = useState<number>(2);

  // Kho bài tập filter
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal thêm bài tập nội bộ mới (UC-12 3a)
  const [showNewExerciseModal, setShowNewExerciseModal] = useState(false);
  const [newExName, setNewExName] = useState('');
  const [newExMuscle, setNewExMuscle] = useState<MuscleGroup>('CHEST');
  const [newExEquipment, setNewExEquipment] = useState('Dumbbell');
  const [newExDifficulty, setNewExDifficulty] = useState<ExerciseDifficulty>('BEGINNER');
  const [newExInstructions, setNewExInstructions] = useState('');

  useEffect(() => {
    if (!currentMember) return;
    const found = workoutPlans.find((p) => matchesMemberPlan(p, currentMember));
    if (found) {
      setPlanTitle(found.title);
      setPlanGoal(found.goal);
      setPlanNotes(found.notes || '');
      setDraftItems(found.items);
    } else {
      setPlanTitle(`Giáo án Cá nhân hóa 4 buổi/tuần - ${currentMember.memberName}`);
      setPlanGoal('Tăng cơ giảm mỡ & chuẩn hóa kỹ thuật Compound');
      setPlanNotes('Khởi động kỹ khớp vai và hông 8 phút trước khi vào hiệp chính.');
      setDraftItems([]);
    }
    setFeedbackMsg(null);
  }, [currentMember?.id, workoutPlans]);

  const filteredExercises = exercises.filter((ex) => {
    if (!ex.isActive) return false;
    const matchMuscle = muscleFilter === 'ALL' || ex.muscleGroup === muscleFilter;
    const matchQuery = !searchQuery.trim() || ex.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchMuscle && matchQuery;
  });

  const handleAddExerciseToDay = (ex: ExerciseItem) => {
    const dayCount = draftItems.filter((i) => i.dayOfWeek === targetDay).length;
    const newItem: WorkoutPlanItemEntry = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      planId: existingPlan?.id || 0,
      exerciseId: ex.id,
      exerciseName: ex.name,
      muscleGroup: ex.muscleGroup,
      equipment: ex.equipment,
      imageUrl: ex.imageUrl,
      videoUrl: ex.videoUrl,
      instructions: ex.instructions,
      dayOfWeek: targetDay,
      orderIndex: dayCount + 1,
      sets: 4,
      reps: '10-12',
      targetWeightKg: ex.equipment === 'Bodyweight' ? 0 : 20,
      restSeconds: 75,
      ptInstruction: 'Giữ nhịp hạ tạ 2-3 giây có kiểm soát, thở ra khi phát lực.',
      isCompleted: false,
      completedAt: null,
    };
    setDraftItems((prev) => [...prev, newItem]);
  };

  const handleUpdateItemField = (
    itemId: number,
    field: 'sets' | 'reps' | 'targetWeightKg' | 'restSeconds' | 'ptInstruction' | 'dayOfWeek',
    value: any
  ) => {
    setDraftItems((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, [field]: value } : item))
    );
  };

  const handleRemoveItem = (itemId: number) => {
    setDraftItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const handleSaveAndAssign = () => {
    if (!currentMember) return;
    if (!planTitle.trim()) {
      setFeedbackMsg({ type: 'error', text: 'Vui lòng nhập tiêu đề giáo án tập luyện!' });
      return;
    }
    if (draftItems.length === 0) {
      setFeedbackMsg({ type: 'error', text: 'Vui lòng chọn ít nhất 01 bài tập từ kho Free Exercise DB vào giáo án!' });
      return;
    }

    // Validation chuẩn mục 4.3.1 & UC-12 4a
    for (const item of draftItems) {
      if (item.sets <= 0) {
        setFeedbackMsg({
          type: 'error',
          text: `Lỗi Validation (400 Bad Request): Số hiệp (sets) của bài "${item.exerciseName}" phải > 0!`,
        });
        return;
      }
      if ((item.targetWeightKg ?? 0) < 0) {
        setFeedbackMsg({
          type: 'error',
          text: `Lỗi Validation (400 Bad Request): Mức tạ mục tiêu của bài "${item.exerciseName}" không được âm!`,
        });
        return;
      }
      if (item.restSeconds < 0) {
        setFeedbackMsg({
          type: 'error',
          text: `Lỗi Validation (400 Bad Request): Thời gian nghỉ (rest_seconds) phải ≥ 0!`,
        });
        return;
      }
    }

    const planId = existingPlan?.id || Date.now();
    const todayIso = new Date().toISOString().split('T')[0];
    const endIso = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];

    const savedPlan: WorkoutPlanEntry = {
      id: planId,
      memberName: currentMember.memberName,
      memberPhone: currentMember.memberPhone,
      ptName: trainerName,
      title: planTitle.trim(),
      goal: planGoal.trim() || 'Tăng cơ giảm mỡ chuyên sâu',
      startDate: existingPlan?.startDate || todayIso,
      endDate: existingPlan?.endDate || endIso,
      status: 'ACTIVE',
      notes: planNotes.trim(),
      createdAt: new Date().toISOString(),
      items: draftItems.map((i, idx) => ({ ...i, planId, orderIndex: idx + 1 })),
    };

    onSaveWorkoutPlan(savedPlan);
    setFeedbackMsg({
      type: 'success',
      text: `Đã lưu & giao giáo án cá nhân hóa (${draftItems.length} bài tập) đồng bộ sang Cổng Hội Viên của ${currentMember.memberName}!`,
    });
  };

  const handleCreateCustomExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExName.trim()) return;
    const created: ExerciseItem = {
      id: Date.now(),
      externalId: `CUSTOM_${Date.now()}`,
      name: newExName.trim(),
      muscleGroup: newExMuscle,
      equipment: newExEquipment,
      difficulty: newExDifficulty,
      instructions:
        newExInstructions.trim() || 'Thực hiện động tác đúng biên độ, giữ cột sống trung lập và hít thở đều.',
      createdBy: trainerName,
      isActive: true,
    };
    onAddCustomExercise(created);
    setNewExName('');
    setNewExInstructions('');
    setShowNewExerciseModal(false);
    setFeedbackMsg({
      type: 'success',
      text: `Đã bổ sung bài tập mới "${created.name}" vào kho exercises!`,
    });
  };

  if (assignedMembers.length === 0) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-slate-200 text-center text-sm text-slate-500">
        Hiện chưa có học viên gói PT nào được phân công cho bạn để giao giáo án.
      </div>
    );
  }

  const completedCount = existingPlan ? existingPlan.items.filter((i) => i.isCompleted).length : 0;
  const totalCount = existingPlan ? existingPlan.items.length : 0;
  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* CHỌN HỌC VIÊN & THEO DÕI TỶ LỆ HOÀN THÀNH REALTIME */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 text-[11px] font-black uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              UC-12 • Thiết Kế & Giao Giáo Án Cá Nhân Hóa Từ Free Exercise DB ({exercises.length} bài tập)
            </span>
            <h3 className="text-xl font-black text-slate-900 mt-2">
              Chọn Học Viên Phụ Trách Để Thiết Kế Thông Số Riêng (Sets / Reps / Mức Tạ)
            </h3>
          </div>

          <button
            type="button"
            onClick={() => setShowNewExerciseModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-red-600 text-white text-xs font-black transition self-start"
          >
            <Plus className="w-4 h-4" />
            Thêm Bài Tập Nội Bộ Mới
          </button>
        </div>

        {/* Danh sách thẻ học viên kèm % tiến độ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {assignedMembers.map((m) => {
            const plan = workoutPlans.find((p) => matchesMemberPlan(p, m));
            const done = plan ? plan.items.filter((i) => i.isCompleted).length : 0;
            const tot = plan ? plan.items.length : 0;
            const pct = tot > 0 ? Math.round((done / tot) * 100) : 0;
            const active = currentMember?.id === m.id;

            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedMemberId(m.id)}
                className={`p-4 rounded-2xl border-2 text-left transition ${
                  active
                    ? 'border-red-600 bg-red-50/40 shadow-sm'
                    : 'border-slate-200 bg-slate-50/60 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-black text-sm text-slate-900 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-red-600" />
                    {m.memberName}
                  </span>
                  <span className="text-[11px] font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                    {tot > 0 ? `Tiến độ ${pct}%` : 'Chưa giao'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  {m.packageName} • Còn {m.remainingSessions} buổi PT
                </p>
                <div className="mt-2 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </button>
            );
          })}
        </div>

        {/* Thông tin chung của giáo án */}
        {currentMember && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label className="text-[11px] font-extrabold text-slate-600 uppercase">Tiêu đề giáo án</label>
              <input
                type="text"
                value={planTitle}
                onChange={(e) => setPlanTitle(e.target.value)}
                className="w-full mt-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-[11px] font-extrabold text-slate-600 uppercase">Mục tiêu giai đoạn</label>
              <input
                type="text"
                value={planGoal}
                onChange={(e) => setPlanGoal(e.target.value)}
                className="w-full mt-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
              />
            </div>
            <div>
              <label className="text-[11px] font-extrabold text-slate-600 uppercase">Ghi chú khởi động / lưu ý</label>
              <input
                type="text"
                value={planNotes}
                onChange={(e) => setPlanNotes(e.target.value)}
                className="w-full mt-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-medium"
              />
            </div>
          </div>
        )}
      </div>

      {feedbackMsg && (
        <div
          className={`p-4 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : 'bg-rose-50 border-rose-300 text-rose-800'
          }`}
        >
          {feedbackMsg.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          {feedbackMsg.text}
        </div>
      )}

      {/* KHUNG 2 CỘT: TRÁI = KHO BÀI TẬP 6 NHÓM CƠ | PHẢI = GIÁO ÁN THEO THỨ TRONG TUẦN */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* CỘT TRÁI (5/12): KHO FREE EXERCISE DB */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-black text-sm text-slate-900 flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-red-600" />
              Kho Bài Tập Free Exercise DB ({filteredExercises.length})
            </h4>
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-semibold">Gán vào:</span>
              <select
                value={targetDay}
                onChange={(e) => setTargetDay(Number(e.target.value))}
                className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-black text-xs"
              >
                {[2, 3, 4, 5, 6, 7, 8].map((d) => (
                  <option key={d} value={d}>
                    {DAY_OF_WEEK_LABELS[d]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên bài tập tiếng Việt / tiếng Anh (Bench Press, Squat...)"
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
          </div>

          {/* 6 Bộ lọc nhóm cơ */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setMuscleFilter('ALL')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${
                muscleFilter === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              Tất cả (6 nhóm)
            </button>
            {(Object.keys(MUSCLE_GROUP_LABELS) as MuscleGroup[]).map((mg) => (
              <button
                key={mg}
                type="button"
                onClick={() => setMuscleFilter(mg)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold ${
                  muscleFilter === mg ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {MUSCLE_GROUP_LABELS[mg].split(' (')[0]}
              </button>
            ))}
          </div>

          <div className="max-h-[460px] overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-2xl">
            {filteredExercises.map((ex) => (
              <div key={ex.id} className="p-3 flex items-center justify-between gap-2.5 hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 leading-snug">{ex.name}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {MUSCLE_GROUP_LABELS[ex.muscleGroup]} • {ex.equipment} • {ex.difficulty}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleAddExerciseToDay(ex)}
                  className="px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-red-600 text-white text-[11px] font-black shrink-0 flex items-center gap-1 transition"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  {DAY_OF_WEEK_LABELS[targetDay]}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* CỘT PHẢI (7/12): CHI TIẾT BÀI TẬP & THÔNG SỐ CÁ NHÂN HÓA */}
        <div className="lg:col-span-7 bg-white rounded-3xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
              <div>
                <h4 className="font-black text-sm text-slate-900">
                  Danh Sách Bài Tập Giao Riêng Cho: <span className="text-red-600">{currentMember?.memberName}</span>
                </h4>
                <p className="text-[11px] text-slate-500">
                  Tổng {draftItems.length} bài tập • Học viên đã hoàn thành {completedCount}/{totalCount} bài ({completionPct}%)
                </p>
              </div>

              <button
                type="button"
                onClick={handleSaveAndAssign}
                className="px-4 py-2.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-black shadow-md shadow-red-600/20 flex items-center gap-1.5 transition"
              >
                <Save className="w-4 h-4" />
                Lưu & Giao Giáo Án
              </button>
            </div>

            {draftItems.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                Chọn bài tập ở cột bên trái để thêm vào lịch tập từng ngày của học viên.
              </div>
            ) : (
              <div className="max-h-[500px] overflow-y-auto space-y-3 pr-1">
                {[...draftItems]
                  .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.orderIndex - b.orderIndex)
                  .map((item) => (
                    <div
                      key={item.id}
                      className={`p-3.5 rounded-2xl border space-y-2.5 ${
                        item.isCompleted ? 'bg-emerald-50/50 border-emerald-200' : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <select
                              value={item.dayOfWeek}
                              onChange={(e) => handleUpdateItemField(item.id, 'dayOfWeek', Number(e.target.value))}
                              className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-black"
                            >
                              {[2, 3, 4, 5, 6, 7, 8].map((d) => (
                                <option key={d} value={d}>
                                  {DAY_OF_WEEK_LABELS[d]}
                                </option>
                              ))}
                            </select>
                            <span className="text-[10px] font-bold text-red-600">
                              {MUSCLE_GROUP_LABELS[item.muscleGroup]}
                            </span>
                            {item.isCompleted && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black">
                                ✓ Học viên đã tập xong
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-black text-slate-900 mt-1">{item.exerciseName}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* 4 Ô chỉnh thông số cá nhân hóa: Sets, Reps, Target Weight (kg), Rest (s) */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500">Số hiệp (sets)</label>
                          <input
                            type="number"
                            min={1}
                            value={item.sets}
                            onChange={(e) => handleUpdateItemField(item.id, 'sets', Number(e.target.value))}
                            className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-black"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500">Số lần (reps)</label>
                          <input
                            type="text"
                            value={item.reps}
                            onChange={(e) => handleUpdateItemField(item.id, 'reps', e.target.value)}
                            className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-black"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500">Mức tạ (kg)</label>
                          <input
                            type="number"
                            min={0}
                            step={0.5}
                            value={item.targetWeightKg ?? 0}
                            onChange={(e) => handleUpdateItemField(item.id, 'targetWeightKg', Number(e.target.value))}
                            className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-black text-red-600"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500">Nghỉ (giây)</label>
                          <input
                            type="number"
                            min={0}
                            step={15}
                            value={item.restSeconds}
                            onChange={(e) => handleUpdateItemField(item.id, 'restSeconds', Number(e.target.value))}
                            className="w-full mt-0.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-black"
                          />
                        </div>
                      </div>

                      <input
                        type="text"
                        value={item.ptInstruction || ''}
                        onChange={(e) => handleUpdateItemField(item.id, 'ptInstruction', e.target.value)}
                        placeholder="Ghi chú kỹ thuật riêng cho học viên (vd: hạ tạ chậm 3s, gồng chặt core)..."
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs"
                      />
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL THÊM BÀI TẬP NỘI BỘ MỚI VÀO BẢNG EXERCISES */}
      {showNewExerciseModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCustomExercise}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-black text-slate-900">Thêm Bài Tập Nội Bộ Mới Vào Kho Exercises</h4>
              <button type="button" onClick={() => setShowNewExerciseModal(false)} className="p-1.5 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-700">Tên bài tập (Tiếng Việt / Tiếng Anh) *</label>
                <input
                  type="text"
                  required
                  value={newExName}
                  onChange={(e) => setNewExName(e.target.value)}
                  placeholder="VD: Đẩy ngực máy Smith dốc lên (Smith Incline Press)"
                  className="w-full mt-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-xs font-bold text-slate-700">Nhóm cơ</label>
                  <select
                    value={newExMuscle}
                    onChange={(e) => setNewExMuscle(e.target.value as MuscleGroup)}
                    className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                  >
                    {(Object.keys(MUSCLE_GROUP_LABELS) as MuscleGroup[]).map((m) => (
                      <option key={m} value={m}>
                        {MUSCLE_GROUP_LABELS[m]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700">Dụng cụ</label>
                  <select
                    value={newExEquipment}
                    onChange={(e) => setNewExEquipment(e.target.value)}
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
                  <label className="text-xs font-bold text-slate-700">Độ khó</label>
                  <select
                    value={newExDifficulty}
                    onChange={(e) => setNewExDifficulty(e.target.value as ExerciseDifficulty)}
                    className="w-full mt-1 px-2.5 py-2 rounded-xl border border-slate-300 text-xs font-bold"
                  >
                    <option value="BEGINNER">BEGINNER</option>
                    <option value="INTERMEDIATE">INTERMEDIATE</option>
                    <option value="ADVANCED">ADVANCED</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700">Hướng dẫn kỹ thuật</label>
                <textarea
                  rows={3}
                  value={newExInstructions}
                  onChange={(e) => setNewExInstructions(e.target.value)}
                  placeholder="Mô tả tư thế chuẩn và nhịp hít thở..."
                  className="w-full mt-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewExerciseModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-red-600 text-white text-xs font-black"
              >
                Lưu Vào Kho Bài Tập
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
