import React, { useState, useMemo } from 'react';
import {
  TrendingUp, Users, DollarSign, Flame,
  Download, Award, CheckCircle2, Wallet, Receipt
} from 'lucide-react';
import { Membership, Lead, CheckInLog, PtBooking } from '../../types';
import { formatDateVN } from '../../utils/dateFormat';

interface AnalyticsDashboardProps {
  memberships?: Membership[];
  leads?: Lead[];
  checkinLogs?: CheckInLog[];
  ptBookings?: PtBooking[];
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({
  memberships = [],
  leads = [],
  checkinLogs = [],
  ptBookings = [],
}) => {
  const [timeRange, setTimeRange] = useState<'today' | 'week' | 'month' | 'all'>('all');

  const todayStr = new Date().toISOString().split('T')[0];

  const isWithinRange = (dateStr?: string) => {
    if (timeRange === 'all' || !dateStr) return true;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return true;
    const now = new Date();
    if (timeRange === 'today') return dateStr === todayStr;
    if (timeRange === 'week') {
      const diffDays = (now.getTime() - d.getTime()) / 86400000;
      return diffDays <= 7 && diffDays >= -1;
    }
    if (timeRange === 'month') {
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    return true;
  };

  // 1. Lọc dữ liệu doanh thu theo thời gian
  const filteredMemberships = useMemo(
    () => memberships.filter((m) => m.status !== 'CANCELLED' && isWithinRange(m.startDate)),
    [memberships, timeRange]
  );

  const filteredPendingPaidLeads = useMemo(
    () => leads.filter((l) => l.status === 'PAID_PENDING_APPROVAL' && isWithinRange(l.date)),
    [leads, timeRange]
  );

  // 2. Tính Tổng Doanh Thu Realtime
  const confirmedRevenue = useMemo(
    () => filteredMemberships.reduce((sum, m) => sum + (Number(m.packagePrice) || 0), 0),
    [filteredMemberships]
  );

  const pendingRevenue = useMemo(
    () => filteredPendingPaidLeads.reduce((sum, l) => sum + (Number(l.packagePrice) || 0), 0),
    [filteredPendingPaidLeads]
  );

  const totalRevenue = confirmedRevenue + pendingRevenue;

  // 3. Chi phí hoa hồng PT (150.000đ / buổi hoàn thành) & Doanh thu ròng
  const completedBookings = useMemo(
    () => ptBookings.filter((b) => b.status === 'COMPLETED'),
    [ptBookings]
  );
  const totalPtCommission = completedBookings.length * 150000;
  const netRevenue = Math.max(0, totalRevenue - totalPtCommission);

  // 4. Các chỉ số KPI vận hành thực tế
  const activeMembersCount = memberships.filter((m) => m.status === 'ACTIVE').length;
  const successCheckins = checkinLogs.filter((c) => c.status === 'SUCCESS').length;
  const convertedLeadsCount = leads.filter((l) => l.status === 'CONVERTED').length;
  const conversionRate = leads.length > 0 ? ((convertedLeadsCount / leads.length) * 100).toFixed(1) : '0';

  // 5. Cơ cấu doanh thu theo từng gói tập
  const packageBreakdown = useMemo(() => {
    const map = new Map<string, { name: string; count: number; revenue: number }>();
    filteredMemberships.forEach((m) => {
      const key = m.packageName || 'Gói khác';
      const cur = map.get(key) || { name: key, count: 0, revenue: 0 };
      cur.count += 1;
      cur.revenue += Number(m.packagePrice) || 0;
      map.set(key, cur);
    });
    filteredPendingPaidLeads.forEach((l) => {
      const key = l.packageName || l.service || 'Gói VietQR';
      const cur = map.get(key) || { name: key, count: 0, revenue: 0 };
      cur.count += 1;
      cur.revenue += Number(l.packagePrice) || 0;
      map.set(key, cur);
    });

    const colors = ['bg-[#E11D48]', 'bg-[#111827]', 'bg-slate-600', 'bg-slate-400', 'bg-slate-300'];
    return Array.from(map.values())
      .sort((a, b) => b.revenue - a.revenue)
      .map((item, idx) => ({
        ...item,
        percent: totalRevenue > 0 ? Math.round((item.revenue / totalRevenue) * 100) : 0,
        color: colors[idx % colors.length],
      }));
  }, [filteredMemberships, filteredPendingPaidLeads, totalRevenue]);

  // 6. Hiệu suất & Hoa hồng từng PT từ lịch dạy thực tế
  const trainersPerformance = useMemo(() => {
    const map = new Map<string, { name: string; sessions: number; commission: number; scheduled: number }>();
    ptBookings.forEach((b) => {
      const name = b.trainerName || 'HLV PT';
      const cur = map.get(name) || { name, sessions: 0, commission: 0, scheduled: 0 };
      if (b.status === 'COMPLETED') {
        cur.sessions += 1;
        cur.commission += 150000;
      } else if (b.status === 'CONFIRMED' || b.status === 'SCHEDULED' || b.status === 'PENDING_CONFIRM') {
        cur.scheduled += 1;
      }
      map.set(name, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.commission - a.commission);
  }, [ptBookings]);

  // 7. Xuất báo cáo doanh thu ra CSV (UTF-8 BOM cho Excel)
  const handleExportCsv = () => {
    const rows = [
      ['Ma Hop Dong / Don', 'Khach Hang', 'So Dien Thoai', 'Goi Tap', 'Ngay', 'Trang Thai', 'Doanh Thu (VND)'],
      ...filteredMemberships.map((m) => [
        m.contractCode,
        m.memberName,
        m.memberPhone,
        m.packageName,
        formatDateVN(m.startDate),
        'Da kich hoat HD',
        String(m.packagePrice),
      ]),
      ...filteredPendingPaidLeads.map((l) => [
        l.ticketCode,
        l.fullName,
        l.phone,
        l.packageName || l.service,
        formatDateVN(l.date),
        'Cho duyet VietQR',
        String(l.packagePrice || 0),
      ]),
      ['', '', '', '', '', 'TONG DOANH THU', String(totalRevenue)],
    ];
    const csvContent = '\uFEFF' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CITYGYM_BaoCaoDoanhThu_${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Header trắng tối giản */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200">
        <div>
          <p className="text-xs font-semibold text-[#E11D48]">Tổng quan kinh doanh</p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#111827] mt-0.5">
            Báo cáo doanh thu &amp; hiệu suất vận hành
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Tổng hợp tự động từ hợp đồng kích hoạt, giao dịch VietQR và công dạy huấn luyện viên.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'today', label: 'Hôm nay' },
              { id: 'week', label: '7 ngày' },
              { id: 'month', label: 'Tháng này' },
            ].map((r) => (
              <button
                key={r.id}
                onClick={() => setTimeRange(r.id as any)}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  timeRange === r.id
                    ? 'bg-white text-[#111827] shadow-sm'
                    : 'text-slate-500 hover:text-[#111827]'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl bg-[#111827] hover:bg-[#E11D48] text-white text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất Excel</span>
          </button>
        </div>
      </div>

      {/* 4 Thẻ KPI đồng bộ nền trắng viền mảnh */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Tổng doanh thu (đồng bộ nền trắng viền mảnh, nhấn ở icon & số liệu) */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-slate-500">Tổng doanh thu</span>
            <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-emerald-600 tabular-nums">
            {totalRevenue.toLocaleString('vi-VN')} đ
          </p>
          <div className="text-[11px] text-slate-500 space-y-0.5 pt-1 border-t border-slate-100">
            <p>
              Đã duyệt: <strong className="text-[#111827]">{confirmedRevenue.toLocaleString('vi-VN')} đ</strong> ({filteredMemberships.length} HĐ)
            </p>
            {pendingRevenue > 0 && (
              <p>
                Chờ duyệt VietQR: <strong className="text-[#111827]">{pendingRevenue.toLocaleString('vi-VN')} đ</strong>
              </p>
            )}
          </div>
        </div>

        {/* Lợi nhuận ròng sau hoa hồng PT */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-slate-500">Lợi nhuận ròng (sau PT)</span>
            <span className="w-8 h-8 rounded-lg bg-slate-100 text-[#111827] flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#111827] tabular-nums">
            {netRevenue.toLocaleString('vi-VN')} đ
          </p>
          <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
            Hoa hồng PT: <strong className="text-[#E11D48]">-{totalPtCommission.toLocaleString('vi-VN')} đ</strong> ({completedBookings.length} buổi)
          </p>
        </div>

        {/* Hợp đồng đang hoạt động */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-slate-500">Hợp đồng đang hoạt động</span>
            <span className="w-8 h-8 rounded-lg bg-rose-50 text-[#E11D48] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-bold text-[#111827] tabular-nums">{activeMembersCount}</p>
          <div className="flex items-center gap-1 text-[11px] text-slate-500 pt-1 border-t border-slate-100">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
            <span>Tổng {memberships.length} hợp đồng trên hệ thống</span>
          </div>
        </div>

        {/* Check-in & Chuyển đổi */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-slate-500">Check-in &amp; Chuyển đổi</span>
            <span className="w-8 h-8 rounded-lg bg-rose-50 text-[#E11D48] flex items-center justify-center">
              <Flame className="w-4 h-4" />
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-bold text-[#E11D48] tabular-nums">{successCheckins}</p>
            <span className="text-xs text-slate-500">lượt vào tập</span>
          </div>
          <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-100">
            Chốt gói từ khách tập thử: <strong className="text-[#111827]">{conversionRate}%</strong> ({convertedLeadsCount}/{leads.length})
          </p>
        </div>
      </div>

      {/* Hiệu suất PT & Cơ cấu doanh thu theo gói */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-bold text-[#111827] text-sm">Hiệu suất &amp; hoa hồng huấn luyện viên</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Tổng hợp từ số buổi dạy đã hoàn thành (150.000đ/buổi).
              </p>
            </div>
            <Award className="w-4 h-4 text-slate-400" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-y border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Huấn luyện viên</th>
                  <th className="py-2.5 px-3 text-center">Đã hoàn thành</th>
                  <th className="py-2.5 px-3 text-center">Lịch sắp tới</th>
                  <th className="py-2.5 px-3 text-right">Tổng hoa hồng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {trainersPerformance.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-slate-400">
                      Chưa có dữ liệu buổi dạy PT.
                    </td>
                  </tr>
                ) : (
                  trainersPerformance.map((t, idx) => (
                    <tr key={t.name} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 font-semibold text-[#111827] flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-100 text-[#111827] text-[10px] flex items-center justify-center font-bold">
                          {idx + 1}
                        </span>
                        <span>{t.name}</span>
                      </td>
                      <td className="py-3 px-3 text-center font-semibold text-[#111827]">{t.sessions} buổi</td>
                      <td className="py-3 px-3 text-center text-slate-500">{t.scheduled} lịch</td>
                      <td className="py-3 px-3 text-right font-bold text-[#E11D48] tabular-nums">
                        {t.commission.toLocaleString('vi-VN')} đ
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 space-y-4">
          <div>
            <h3 className="font-bold text-[#111827] text-sm">Cơ cấu doanh thu theo gói</h3>
            <p className="text-xs text-slate-500 mt-0.5">Tỷ trọng đóng góp của từng gói tập.</p>
          </div>

          <div className="space-y-3.5 pt-1">
            {packageBreakdown.length === 0 ? (
              <p className="text-xs text-slate-400">Chưa có giao dịch trong khoảng thời gian này.</p>
            ) : (
              packageBreakdown.map((pkg) => (
                <div key={pkg.name} className="space-y-1.5 text-xs">
                  <div className="flex justify-between items-center gap-2">
                    <span className="font-medium text-slate-700 truncate">
                      {pkg.name} ({pkg.count})
                    </span>
                    <span className="font-semibold text-[#111827] whitespace-nowrap tabular-nums">
                      {pkg.revenue.toLocaleString('vi-VN')} đ ({pkg.percent}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${pkg.percent}%` }}
                      className={`h-full rounded-full ${pkg.color}`}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Sổ quỹ doanh thu */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#E11D48]" />
            <div>
              <h3 className="font-bold text-sm text-[#111827]">Sổ quỹ doanh thu hợp đồng &amp; VietQR</h3>
              <p className="text-xs text-slate-500">
                {filteredMemberships.length + filteredPendingPaidLeads.length} khoản thu • Tổng:{' '}
                <strong className="text-[#111827]">{totalRevenue.toLocaleString('vi-VN')} đ</strong>
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold sticky top-0">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">Mã HĐ / Đơn</th>
                <th className="py-3 px-4">Khách hàng</th>
                <th className="py-3 px-4">Gói tập</th>
                <th className="py-3 px-4 whitespace-nowrap">Ngày ghi nhận</th>
                <th className="py-3 px-4">Trạng thái</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Số tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredPendingPaidLeads.map((l) => (
                <tr key={`lead-${l.id}`} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 font-mono font-semibold text-amber-700 whitespace-nowrap">
                    {l.ticketCode}
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#111827]">{l.fullName}</td>
                  <td className="py-3 px-4">{l.packageName || l.service}</td>
                  <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{formatDateVN(l.date)}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                      Chờ duyệt VietQR
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-[#111827] whitespace-nowrap tabular-nums">
                    {(Number(l.packagePrice) || 0).toLocaleString('vi-VN')} đ
                  </td>
                </tr>
              ))}
              {filteredMemberships.map((m) => (
                <tr key={`mem-${m.id}`} className="hover:bg-slate-50/80">
                  <td className="py-3 px-4 font-mono font-semibold text-[#E11D48] whitespace-nowrap">
                    {m.contractCode}
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#111827]">{m.memberName}</td>
                  <td className="py-3 px-4">{m.packageName}</td>
                  <td className="py-3 px-4 text-slate-500 whitespace-nowrap">{formatDateVN(m.startDate)}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-[#111827] inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Đã thu
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-[#111827] whitespace-nowrap tabular-nums">
                    {(Number(m.packagePrice) || 0).toLocaleString('vi-VN')} đ
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
