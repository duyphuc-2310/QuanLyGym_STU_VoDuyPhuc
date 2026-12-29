import React, { useState } from 'react';
import {
  Dumbbell, CheckCircle2, Circle, Clock, Flame, UserCheck,
  ExternalLink, Info, Calendar, BookOpen
} from 'lucide-react';
import { Membership, WorkoutPlanEntry, WorkoutPlanItemEntry } from '../../types';
import { DAY_OF_WEEK_LABELS, MUSCLE_GROUP_LABELS } from '../../data/v4SeedData';
import { formatDateVN } from '../../utils/dateFormat';

interface MemberWorkoutViewProps {
  member: Membership;
  workoutPlans: WorkoutPlanEntry[];
  onToggleWorkoutItem: (planId: number, itemId: number) => void;
}

export const MemberWorkoutView: React.FC<MemberWorkoutViewProps> = ({
  member,
  workoutPlans,
  onToggleWorkoutItem,
}) => {
  const myActivePlan =
    workoutPlans.find(
      (p) =>
        p.status === 'ACTIVE' &&
        p.memberName.trim().toLowerCase() === member.memberName.trim().toLowerCase()
    ) ||
    workoutPlans.find(
      (p) =>
        p.status === 'ACTIVE' &&
        Boolean(member.memberPhone) &&
        p.memberPhone === member.memberPhone &&
        !workoutPlans.some(
          (other) =>
            other.status === 'ACTIVE' &&
            other.memberName.trim().toLowerCase() === member.memberName.trim().toLowerCase()
        )
    ) ||
    null;

  const availableDays = myActivePlan
    ? Array.from(new Set(myActivePlan.items.map((i) => i.dayOfWeek))).sort((a, b) => a - b)
    : [2, 4, 6];

  const [selectedDay, setSelectedDay] = useState<number>(availableDays[0] || 2);
  const [expandedInstructionId, setExpandedInstructionId] = useState<number | null>(null);

  if (!myActivePlan) {
    return (
      <div className="bg-white rounded-2xl p-10 border border-slate-200 text-center space-y-3">
        <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
          <Dumbbell className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-[#111827]">Chưa có giáo án tập luyện</h3>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Huấn luyện viên phụ trách ({member.assignedPtName || 'Bộ phận PT CITYGYM'}) sẽ sớm thiết kế lịch tập phù hợp
          với thể trạng và cập nhật trực tiếp tại đây.
        </p>
      </div>
    );
  }

  const totalItems = myActivePlan.items.length;
  const completedItems = myActivePlan.items.filter((i) => i.isCompleted).length;
  const overallProgress = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  const dayItems: WorkoutPlanItemEntry[] = myActivePlan.items
    .filter((i) => i.dayOfWeek === selectedDay)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const dayCompleted = dayItems.filter((i) => i.isCompleted).length;
  const dayProgress = dayItems.length > 0 ? Math.round((dayCompleted / dayItems.length) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* HEADER GIÁO ÁN SÁNG TỐI GIẢN */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#E11D48]">Giáo án cá nhân hóa</p>
            <h2 className="text-xl sm:text-2xl font-bold text-[#111827] leading-tight">
              {myActivePlan.title}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 pt-0.5">
              <span className="flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5 text-slate-400" />
                HLV thiết kế: <strong className="text-[#111827]">{myActivePlan.ptName}</strong>
              </span>
              <span className="flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-slate-400" />
                Mục tiêu: <strong className="text-[#111827]">{myActivePlan.goal}</strong>
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                Thời gian: {formatDateVN(myActivePlan.startDate)} →{' '}
                {myActivePlan.endDate ? formatDateVN(myActivePlan.endDate) : 'Đang duy trì'}
              </span>
            </div>
          </div>

          {/* Tiến độ tổng */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 min-w-[230px]">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-slate-600">Tiến độ hoàn thành</span>
              <span className="font-bold text-[#111827]">{overallProgress}%</span>
            </div>
            <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#E11D48] rounded-full transition-all duration-300"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">
              Đã hoàn thành <strong className="text-[#111827]">{completedItems}/{totalItems}</strong> bài tập
            </p>
          </div>
        </div>

        {myActivePlan.notes && (
          <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-start gap-2">
            <Info className="w-4 h-4 text-[#E11D48] shrink-0 mt-0.5" />
            <span>
              <strong className="text-[#111827]">Lưu ý từ HLV {myActivePlan.ptName}:</strong> {myActivePlan.notes}
            </span>
          </div>
        )}
      </div>

      {/* CHỌN NGÀY TẬP & DANH SÁCH BÀI TẬP */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[2, 3, 4, 5, 6, 7, 8].map((day) => {
              const count = myActivePlan.items.filter((i) => i.dayOfWeek === day).length;
              const doneCount = myActivePlan.items.filter((i) => i.dayOfWeek === day && i.isCompleted).length;
              const isSelected = selectedDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-[#E11D48] text-white border-[#E11D48]'
                      : count > 0
                      ? 'bg-white text-[#111827] border-slate-200 hover:bg-slate-50'
                      : 'bg-slate-50 text-slate-400 border-slate-100 hover:text-slate-600'
                  }`}
                >
                  <span>{DAY_OF_WEEK_LABELS[day]}</span>
                  {count > 0 && (
                    <span
                      className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : doneCount === count
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {doneCount}/{count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {dayItems.length > 0 && (
            <span className="text-xs text-slate-500">
              {DAY_OF_WEEK_LABELS[selectedDay]}:{' '}
              <strong className="text-[#111827]">
                {dayCompleted}/{dayItems.length} bài ({dayProgress}%)
              </strong>
            </span>
          )}
        </div>

        {dayItems.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            {DAY_OF_WEEK_LABELS[selectedDay]} là ngày nghỉ phục hồi cơ bắp. Hãy ngủ đủ 7–8 tiếng và uống đủ nước.
          </div>
        ) : (
          <div className="space-y-3">
            {dayItems.map((item, index) => (
              <div
                key={item.id}
                className={`p-4 rounded-xl border transition ${
                  item.isCompleted
                    ? 'bg-slate-50/80 border-slate-200'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-16 h-16 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.exerciseName}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <Dumbbell className="w-6 h-6 text-slate-400" />
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-[#111827] text-white text-[10px] font-bold">
                          Bài {index + 1}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold">
                          {MUSCLE_GROUP_LABELS[item.muscleGroup] || item.muscleGroup}
                        </span>
                        <span className="text-[11px] text-slate-400">• {item.equipment}</span>
                      </div>

                      <h4
                        className={`text-sm font-bold ${
                          item.isCompleted ? 'line-through text-slate-400' : 'text-[#111827]'
                        }`}
                      >
                        {item.exerciseName}
                      </h4>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs">
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-[#111827] font-semibold">
                          {item.sets} hiệp × {item.reps}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium">
                          Mức tạ:{' '}
                          {item.targetWeightKg && item.targetWeightKg > 0
                            ? `${item.targetWeightKg} kg`
                            : 'Trọng lượng cơ thể'}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-slate-600 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          Nghỉ {item.restSeconds}s
                        </span>
                      </div>

                      {item.ptInstruction && (
                        <p className="text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 mt-1">
                          <strong className="text-[#111827]">Chỉ dẫn HLV:</strong> {item.ptInstruction}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleWorkoutItem(myActivePlan.id, item.id)}
                      className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                        item.isCompleted
                          ? 'bg-slate-200 text-[#111827] hover:bg-slate-300'
                          : 'bg-[#111827] text-white hover:bg-[#E11D48]'
                      }`}
                    >
                      {item.isCompleted ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#E11D48]" />
                          Đã hoàn thành
                        </>
                      ) : (
                        <>
                          <Circle className="w-3.5 h-3.5" />
                          Đánh dấu hoàn thành
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5">
                      {item.instructions && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedInstructionId(expandedInstructionId === item.id ? null : item.id)
                          }
                          className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-medium text-slate-600 flex items-center gap-1 transition"
                        >
                          <BookOpen className="w-3 h-3" />
                          Kỹ thuật
                        </button>
                      )}
                      {item.videoUrl && (
                        <a
                          href={item.videoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-lg border border-slate-200 hover:border-[#E11D48] hover:text-[#E11D48] text-[11px] font-medium text-slate-600 flex items-center gap-1 transition"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Video
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {expandedInstructionId === item.id && item.instructions && (
                  <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                    <strong className="text-[#111827]">Hướng dẫn kỹ thuật:</strong> {item.instructions}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
