import React, { useState } from 'react';
import { TrendingDown, TrendingUp, Activity, Calendar } from 'lucide-react';
import { InBodyHistoricalRecord } from '../../types';
import { formatDateVN } from '../../utils/dateFormat';

const SAMPLE_INBODY_HISTORY: InBodyHistoricalRecord[] = [
  {
    date: '2026-09-10',
    monthLabel: 'Tháng 09/2026',
    weight: 73.5,
    bodyFatPercent: 22.5,
    skeletalMuscleKg: 31.2,
    bmi: 24.8,
    bmr: 1610,
    inbodyScore: 72,
    coachNote: 'Giai đoạn bắt đầu thích nghi khối lượng tạ, ưu tiên kỹ thuật cơ bản.',
  },
  {
    date: '2026-10-15',
    monthLabel: 'Tháng 10/2026',
    weight: 70.8,
    bodyFatPercent: 19.8,
    skeletalMuscleKg: 32.5,
    bmi: 23.9,
    bmr: 1645,
    inbodyScore: 81,
    coachNote: 'Giảm mỡ tốt, sức bền tim mạch tăng rõ rệt sau 15 buổi tập.',
  },
  {
    date: '2026-11-15',
    monthLabel: 'Tháng 11/2026',
    weight: 68.2,
    bodyFatPercent: 17.2,
    skeletalMuscleKg: 33.8,
    bmi: 23.1,
    bmr: 1675,
    inbodyScore: 89,
    coachNote: 'Tỷ lệ cơ tăng và mỡ giảm đều đặn. Tiếp tục duy trì chế độ ăn hiện tại.',
  },
];

export const InBodyProgression: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'PROGRESS' | 'HISTORY'>('PROGRESS');

  const latest = SAMPLE_INBODY_HISTORY[SAMPLE_INBODY_HISTORY.length - 1];
  const initial = SAMPLE_INBODY_HISTORY[0];

  const weightDiff = (latest.weight - initial.weight).toFixed(1);
  const fatDiff = (latest.bodyFatPercent - initial.bodyFatPercent).toFixed(1);
  const muscleDiff = (latest.skeletalMuscleKg - initial.skeletalMuscleKg).toFixed(1);
  const latestTdee = Math.round(latest.bmr * 1.42);

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-5">
      {/* Header gọn gàng */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#E11D48]" />
            <h3 className="text-sm font-bold text-[#111827]">Chỉ số thể chất InBody</h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Lần đo gần nhất: <span className="font-semibold text-slate-700">{formatDateVN(latest.date)}</span> • BMI{' '}
            {latest.bmi} (Chuẩn)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="text-[11px] text-slate-500 block">Điểm thể chất</span>
            <span className="text-sm font-bold text-[#111827]">
              {latest.inbodyScore}<span className="text-slate-400 font-medium">/100</span>
            </span>
          </div>

          {/* 2 Tab chuyển đổi tối giản */}
          <div className="inline-flex bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('PROGRESS')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'PROGRESS'
                  ? 'bg-white text-[#111827] shadow-sm'
                  : 'text-slate-500 hover:text-[#111827]'
              }`}
            >
              Biểu đồ tiến trình
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('HISTORY')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === 'HISTORY'
                  ? 'bg-white text-[#111827] shadow-sm'
                  : 'text-slate-500 hover:text-[#111827]'
              }`}
            >
              Lịch sử đo
            </button>
          </div>
        </div>
      </div>

      {/* Hàng trên: 4 chỉ số mới nhất (Cân nặng, % Mỡ, Khối lượng cơ, TDEE) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <span className="text-[11px] font-medium text-slate-500">Cân nặng</span>
          <p className="text-lg font-bold text-[#111827] mt-1">
            {latest.weight} <span className="text-xs font-medium text-slate-400">kg</span>
          </p>
          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-600 mt-0.5">
            <TrendingDown className="w-3 h-3 text-[#E11D48]" />
            {weightDiff} kg
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <span className="text-[11px] font-medium text-slate-500">Tỷ lệ mỡ</span>
          <p className="text-lg font-bold text-[#111827] mt-1">
            {latest.bodyFatPercent}<span className="text-xs font-medium text-slate-400">%</span>
          </p>
          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-600 mt-0.5">
            <TrendingDown className="w-3 h-3 text-[#E11D48]" />
            {fatDiff}%
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <span className="text-[11px] font-medium text-slate-500">Khối lượng cơ</span>
          <p className="text-lg font-bold text-[#111827] mt-1">
            {latest.skeletalMuscleKg} <span className="text-xs font-medium text-slate-400">kg</span>
          </p>
          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-600 mt-0.5">
            <TrendingUp className="w-3 h-3 text-[#111827]" />
            +{muscleDiff} kg
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <span className="text-[11px] font-medium text-slate-500">Năng lượng TDEE</span>
          <p className="text-lg font-bold text-[#111827] mt-1">
            {latestTdee.toLocaleString('vi-VN')} <span className="text-xs font-medium text-slate-400">kcal</span>
          </p>
          <span className="text-[11px] text-slate-500 mt-0.5 block">BMR {latest.bmr} kcal</span>
        </div>
      </div>

      {/* Hàng dưới: Nội dung theo 2 tab */}
      {activeTab === 'PROGRESS' ? (
        <div className="space-y-4 pt-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Tiến trình Cân nặng */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111827]">Cân nặng (kg)</span>
                <span className="text-[11px] text-slate-500">
                  {initial.weight} → {latest.weight}
                </span>
              </div>
              <div className="space-y-2">
                {SAMPLE_INBODY_HISTORY.map((rec) => (
                  <div key={`w-${rec.date}`} className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>{rec.monthLabel}</span>
                      <span className="font-semibold text-[#111827]">{rec.weight} kg</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#111827] rounded-full"
                        style={{ width: `${Math.min(100, (rec.weight / 85) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tiến trình % Mỡ */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111827]">Tỷ lệ mỡ (%)</span>
                <span className="text-[11px] text-slate-500">
                  {initial.bodyFatPercent}% → {latest.bodyFatPercent}%
                </span>
              </div>
              <div className="space-y-2">
                {SAMPLE_INBODY_HISTORY.map((rec) => (
                  <div key={`f-${rec.date}`} className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>{rec.monthLabel}</span>
                      <span className="font-semibold text-[#E11D48]">{rec.bodyFatPercent}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#E11D48] rounded-full"
                        style={{ width: `${Math.min(100, (rec.bodyFatPercent / 30) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tiến trình Cơ xương */}
            <div className="p-3.5 rounded-xl border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111827]">Khối lượng cơ (kg)</span>
                <span className="text-[11px] text-slate-500">
                  {initial.skeletalMuscleKg} → {latest.skeletalMuscleKg}
                </span>
              </div>
              <div className="space-y-2">
                {SAMPLE_INBODY_HISTORY.map((rec) => (
                  <div key={`m-${rec.date}`} className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>{rec.monthLabel}</span>
                      <span className="font-semibold text-[#111827]">{rec.skeletalMuscleKg} kg</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-slate-600 rounded-full"
                        style={{ width: `${Math.min(100, (rec.skeletalMuscleKg / 42) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600">
            <span className="font-semibold text-[#111827]">Đánh giá mới nhất:</span> {latest.coachNote}
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Ngày đo</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">Cân nặng</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">Tỷ lệ mỡ</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">Cơ xương</th>
                <th className="px-3.5 py-2.5 font-semibold text-right">Điểm</th>
                <th className="px-3.5 py-2.5 font-semibold">Nhận xét HLV</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {[...SAMPLE_INBODY_HISTORY].reverse().map((rec) => (
                <tr key={rec.date} className="hover:bg-slate-50/70">
                  <td className="px-3.5 py-2.5 font-medium text-[#111827] whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {formatDateVN(rec.date)}
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-semibold">{rec.weight} kg</td>
                  <td className="px-3.5 py-2.5 text-right font-semibold text-[#E11D48]">{rec.bodyFatPercent}%</td>
                  <td className="px-3.5 py-2.5 text-right font-semibold">{rec.skeletalMuscleKg} kg</td>
                  <td className="px-3.5 py-2.5 text-right font-bold text-[#111827]">{rec.inbodyScore}/100</td>
                  <td className="px-3.5 py-2.5 text-slate-500 max-w-xs">{rec.coachNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
