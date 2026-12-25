import React, { useState } from 'react';
import {
  Dumbbell, CheckCircle2, Circle, Clock, Flame, UserCheck,
  ExternalLink, Info, Calendar, Award, BookOpen
} from 'lucide-react';
import { Membership, WorkoutPlanEntry, WorkoutPlanItemEntry } from '../../types';
import { DAY_OF_WEEK_LABELS, MUSCLE_GROUP_LABELS } from '../../data/v4SeedData';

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
        !workoutPlans.some((other) => other.status === 'ACTIVE' && other.memberName.trim().toLowerCase() === member.memberName.trim().toLowerCase())
    ) ||
    null;

  const availableDays = myActivePlan
    ? Array.from(new Set(myActivePlan.items.map((i) => i.dayOfWeek))).sort((a, b) => a - b)
    : [2, 4, 6];

  const [selectedDay, setSelectedDay] = useState<number>(availableDays[0] || 2);
  const [expandedInstructionId, setExpandedInstructionId] = useState<number | null>(null);

  if (!myActivePlan) {
    return (
      <div className="bg-white rounded-3xl p-10 border border-slate-200 text-center space-y-3 shadow-sm">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
          <Dumbbell className="w-7 h-7" />
        </div>
        <h3 className="text-xl font-black text-slate-900">Chưa Có Giáo Án Cá Nhân Hóa Được Giao</h3>
        <p className="text-sm text-slate-500 max-w-md mx-auto">
          Huấn luyện viên phụ trách ({member.assignedPtName || 'Bộ phận PT CITYGYM'}) sẽ thiết kế lịch tập cá nhân hóa
          từ kho bài tập chuẩn Free Exercise DB và giao trực tiếp vào tài khoản của bạn.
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
    <div className="space-y-6">
      {/* HEADER GIÁO ÁN */}
      <div className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-white rounded-3xl p-6 md:p-8 shadow-xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-600/20 border border-red-500/40 text-red-400 text-xs font-black uppercase">
              <Award className="w-3.5 h-3.5" />
              Giáo Án Cá Nhân Hóa • Free Exercise DB (GitHub)
            </span>
            <h2 className="text-2xl font-black leading-tight">{myActivePlan.title}</h2>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                HLV Thiết kế: <strong className="text-white">{myActivePlan.ptName}</strong>
              </span>
              <span className="flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-400" />
                Mục tiêu: <strong className="text-white">{myActivePlan.goal}</strong>
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-sky-400" />
                Áp dụng: {myActivePlan.startDate} → {myActivePlan.endDate || 'Đang duy trì'}
              </span>
            </div>
          </div>

          {/* Tiến độ tuần */}
          <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-4 min-w-[230px]">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-slate-300">TIẾN ĐỘ TUÂN THỦ GIÁO ÁN</span>
              <span className="text-emerald-400 font-black">{overallProgress}%</span>
            </div>
            <div className="h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-500 to-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-300 mt-1.5">
              Đã hoàn thành <strong className="text-white">{completedItems}/{totalItems}</strong> hạng mục bài tập
            </p>
          </div>
        </div>

        {myActivePlan.notes && (
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              <strong>Lưu ý từ HLV {myActivePlan.ptName}:</strong> {myActivePlan.notes}
            </span>
          </div>
        )}
      </div>

      {/* CHỌN NGÀY TẬP TRONG TUẦN (day_of_week: 2..8) */}
      <div className="bg-white rounded-3xl p-5 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[2, 3, 4, 5, 6, 7, 8].map((day) => {
              const count = myActivePlan.items.filter((i) => i.dayOfWeek === day).length;
              const doneCount = myActivePlan.items.filter((i) => i.dayOfWeek === day && i.isCompleted).length;
              const isSelected = selectedDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`px-3.5 py-2 rounded-2xl text-xs font-black border transition flex items-center gap-2 ${
                    isSelected
                      ? 'bg-red-600 text-white border-red-600 shadow'
                      : count > 0
                      ? 'bg-slate-50 text-slate-800 border-slate-200 hover:border-red-300'
                      : 'bg-white text-slate-400 border-slate-100'
                  }`}
                >
                  <span>{DAY_OF_WEEK_LABELS[day]}</span>
                  {count > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                        isSelected
                          ? 'bg-white/20 text-white'
                          : doneCount === count
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-700'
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
            <span className="text-xs font-extrabold text-slate-600">
              Tiến độ {DAY_OF_WEEK_LABELS[selectedDay]}:{' '}
              <strong className="text-emerald-600">
                {dayCompleted}/{dayItems.length} bài ({dayProgress}%)
              </strong>
            </span>
          )}
        </div>

        {/* DANH SÁCH BÀI TẬP TRONG NGÀY */}
        {dayItems.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
            {DAY_OF_WEEK_LABELS[selectedDay]} là ngày nghỉ phục hồi cơ (Rest & Active Recovery). Hãy ngủ đủ 7–8 tiếng!
          </div>
        ) : (
          <div className="space-y-4">
            {dayItems.map((item, index) => (
              <div
                key={item.id}
                className={`p-4 sm:p-5 rounded-2xl border-2 transition ${
                  item.isCompleted
                    ? 'bg-emerald-50/50 border-emerald-300'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    {/* Ảnh minh họa bài tập từ Free Exercise DB */}
                    <div className="w-20 h-20 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center">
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
                        <Dumbbell className="w-7 h-7 text-slate-400" />
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-slate-900 text-white text-[10px] font-black">
                          Bài #{index + 1}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-200 text-[10px] font-bold">
                          {MUSCLE_GROUP_LABELS[item.muscleGroup] || item.muscleGroup}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                          {item.equipment}
                        </span>
                      </div>

                      <h4
                        className={`text-base font-black ${
                          item.isCompleted ? 'line-through text-slate-500' : 'text-slate-900'
                        }`}
                      >
                        {item.exerciseName}
                      </h4>

                      {/* Thông số cá nhân hóa: Sets - Reps - Target Weight - Rest */}
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-900 text-xs font-black">
                          {item.sets} hiệp × {item.reps}
                        </span>
                        <span className="px-3 py-1 rounded-xl bg-amber-100 text-amber-900 text-xs font-black">
                          Mức tạ: {item.targetWeightKg && item.targetWeightKg > 0 ? `${item.targetWeightKg} kg` : 'Bodyweight'}
                        </span>
                        <span className="px-3 py-1 rounded-xl bg-sky-50 text-sky-800 text-xs font-bold flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Nghỉ {item.restSeconds}s
                        </span>
                      </div>

                      {item.ptInstruction && (
                        <p className="text-xs text-slate-600 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/80 mt-1">
                          <strong className="text-slate-800">Chỉ dẫn HLV:</strong> {item.ptInstruction}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Cụm nút Hướng dẫn / Video & Tick hoàn thành */}
                  <div className="flex flex-row md:flex-col items-center md:items-end justify-between gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleWorkoutItem(myActivePlan.id, item.id)}
                      className={`px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2 transition shadow-sm ${
                        item.isCompleted
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-slate-900 text-white hover:bg-red-600'
                      }`}
                    >
                      {item.isCompleted ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          Đã Hoàn Thành
                        </>
                      ) : (
                        <>
                          <Circle className="w-4 h-4" />
                          Tick Hoàn Thành
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-2">
                      {item.instructions && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedInstructionId(expandedInstructionId === item.id ? null : item.id)
                          }
                          className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-[11px] font-bold text-slate-700 flex items-center gap-1"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          Kỹ thuật
                        </button>
                      )}
                      {item.videoUrl && (
                        <a
                          href={item.videoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-red-50 hover:text-red-600 text-[11px] font-bold text-slate-700 flex items-center gap-1"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Video
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                {expandedInstructionId === item.id && item.instructions && (
                  <div className="mt-3 pt-3 border-t border-slate-200 text-xs text-slate-700 leading-relaxed">
                    <strong>Hướng dẫn kỹ thuật chuẩn (Free Exercise DB Việt hóa):</strong> {item.instructions}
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
