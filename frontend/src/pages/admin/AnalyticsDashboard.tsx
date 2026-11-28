import React, { useState, useMemo } from 'react';
import { 
  BarChart3, TrendingUp, Users, DollarSign, Flame, 
  Download, Award, Zap, CheckCircle2, Wallet, Receipt
} from 'lucide-react';
import { Membership, Lead, CheckInLog, PtBooking } from '../../types';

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

    const colors = ['bg-city-red', 'bg-amber-500', 'bg-emerald-600', 'bg-blue-600', 'bg-slate-600'];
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
        m.startDate,
        'Da kich hoat HD',
        String(m.packagePrice),
      ]),
      ...filteredPendingPaidLeads.map((l) => [
        l.ticketCode,
        l.fullName,
        l.phone,
        l.packageName || l.service,
        l.date,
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
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-city-red font-black text-xs uppercase tracking-wider">
            <BarChart3 className="w-4 h-4" />
            <span>Phân Hệ Quản Trị & Tổng Hợp Doanh Thu Realtime</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            Báo Cáo Doanh Thu & Hiệu Suất Vận Hành
          </h1>
          <p className="text-xs text-slate-500">
            Tự động cộng dồn doanh thu từ hợp đồng đã kích hoạt và giao dịch VietQR theo thời gian thực.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
            {[
              { id: 'all', label: 'Tất Cả' },
              { id: 'today', label: 'Hôm Nay' },
              { id: 'week', label: '7 Ngày' },
              { id: 'month', label: 'Tháng Này' },
            ].map((r) => (
              <button
                key={r.id}
                onClick={() => setTimeRange(r.id as any)}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  timeRange === r.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleExportCsv}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 shadow transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Xuất Excel (CSV)</span>
          </button>
        </div>
      </div>

      {/* KPI Cards (Dữ liệu thật 100% từ hệ thống) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Tổng Doanh Thu */}
        <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-6 rounded-3xl shadow-lg shadow-emerald-600/20 space-y-2">
          <div className="flex justify-between items-center text-emerald-100">
            <span className="text-[11px] font-bold uppercase tracking-wider">Tổng Doanh Thu</span>
            <DollarSign className="w-5 h-5 text-white" />
          </div>
          <p className="text-2xl sm:text-3xl font-black">{totalRevenue.toLocaleString('vi-VN')} đ</p>
          <div className="text-[11px] text-emerald-100 space-y-0.5 pt-1 border-t border-white/15">
            <p>• Đã duyệt HĐ: <strong>{confirmedRevenue.toLocaleString('vi-VN')} đ</strong> ({filteredMemberships.length} HĐ)</p>
            {pendingRevenue > 0 && (
              <p>• Chờ duyệt VietQR: <strong>{pendingRevenue.toLocaleString('vi-VN')} đ</strong></p>
            )}
          </div>
        </div>

        {/* Doanh Thu Ròng Sau Hoa Hồng PT */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Lợi Nhuận Ròng (Sau PT)</span>
            <Wallet className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl sm:text-3xl font-black text-slate-900">{netRevenue.toLocaleString('vi-VN')} đ</p>
          <p className="text-[11px] text-slate-500 font-medium">
            Đã trừ hoa hồng PT: <strong className="text-city-red">-{totalPtCommission.toLocaleString('vi-VN')} đ</strong> ({completedBookings.length} buổi)
          </p>
        </div>

        {/* Hội Viên Hoạt Động */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Hợp Đồng Đang Hoạt Động</span>
            <Users className="w-4 h-4 text-city-red" />
          </div>
          <p className="text-3xl font-black text-slate-900">{activeMembersCount}</p>
          <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-bold">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Tổng {memberships.length} hợp đồng trên hệ thống</span>
          </div>
        </div>

        {/* Check-in & Chuyển đổi */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-2">
          <div className="flex justify-between items-center text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Check-in & Chuyển Đổi</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="flex items-baseline gap-3">
            <p className="text-3xl font-black text-city-red">{successCheckins}</p>
            <span className="text-xs font-bold text-slate-500">lượt vào tập</span>
          </div>
          <p className="text-[11px] text-slate-500 font-medium">
            Tỷ lệ chốt gói từ Lead: <strong className="text-emerald-600">{conversionRate}%</strong> ({convertedLeadsCount}/{leads.length})
          </p>
        </div>

      </div>

      {/* Trainer Performance & Package Revenue Share */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Trainer Commission Table */}
        <div className="lg:col-span-7 bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-black text-slate-900 text-base">Hiệu Suất & Hoa Hồng Huấn Luyện Viên (PT)</h3>
              <p className="text-xs text-slate-500">Tự động tổng hợp từ số buổi tập PT đã xác nhận hoàn thành (150.000đ/buổi).</p>
            </div>
            <Award className="w-5 h-5 text-amber-500" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold uppercase text-[11px] border-b border-slate-200">
                <tr>
                  <th className="p-3">Huấn Luyện Viên</th>
                  <th className="p-3 text-center">Đã Hoàn Thành</th>
                  <th className="p-3 text-center">Lịch Sắp Tới</th>
                  <th className="p-3 text-right">Tổng Hoa Hồng</th>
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
                    <tr key={t.name} className="hover:bg-slate-50">
                      <td className="p-3 font-bold text-slate-900 flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-900 text-white text-[10px] flex items-center justify-center font-bold">
                          {idx + 1}
                        </span>
                        <span>{t.name}</span>
                      </td>
                      <td className="p-3 text-center font-bold text-emerald-700">{t.sessions} buổi</td>
                      <td className="p-3 text-center font-semibold text-slate-500">{t.scheduled} lịch</td>
                      <td className="p-3 text-right font-black text-city-red text-sm">
                        {t.commission.toLocaleString('vi-VN')} đ
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Package Revenue Share */}
        <div className="lg:col-span-5 bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-sm space-y-4">
          <h3 className="font-black text-slate-900 text-base">Cơ Cấu Doanh Thu Theo Gói</h3>
          <p className="text-xs text-slate-500">Tỷ trọng đóng góp của từng gói tập vào tổng doanh thu.</p>

          <div className="space-y-4 pt-2">
            {packageBreakdown.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Chưa có giao dịch trong khoảng thời gian này.</p>
            ) : (
              packageBreakdown.map((pkg) => (
                <div key={pkg.name} className="space-y-1.5 text-xs">
                  <div className="flex justify-between items-center font-bold">
                    <span className="text-slate-800">{pkg.name} ({pkg.count})</span>
                    <span className="text-slate-900 font-black">
                      {pkg.revenue.toLocaleString('vi-VN')} đ ({pkg.percent}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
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

      {/* Live Revenue Ledger Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-emerald-600" />
            <div>
              <h3 className="font-black text-sm text-slate-900">Chi Tiết Sổ Quỹ Doanh Thu Hợp Đồng & VietQR</h3>
              <p className="text-[11px] text-slate-400">
                Tổng cộng {filteredMemberships.length + filteredPendingPaidLeads.length} khoản thu • Tổng: {totalRevenue.toLocaleString('vi-VN')} đ
              </p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] sticky top-0">
              <tr>
                <th className="p-3.5">Mã HĐ / Đơn</th>
                <th className="p-3.5">Khách Hàng</th>
                <th className="p-3.5">Gói Tập</th>
                <th className="p-3.5">Ngày Ghi Nhận</th>
                <th className="p-3.5">Trạng Thái</th>
                <th className="p-3.5 text-right">Số Tiền</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredPendingPaidLeads.map((l) => (
                <tr key={`lead-${l.id}`} className="hover:bg-amber-50/40">
                  <td className="p-3.5 font-mono font-bold text-amber-700">{l.ticketCode}</td>
                  <td className="p-3.5 font-bold text-slate-900">{l.fullName}</td>
                  <td className="p-3.5">{l.packageName || l.service}</td>
                  <td className="p-3.5 text-slate-500">{l.date}</td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800">
                      Chờ Duyệt VietQR
                    </span>
                  </td>
                  <td className="p-3.5 text-right font-black text-amber-700">
                    {(Number(l.packagePrice) || 0).toLocaleString('vi-VN')} đ
                  </td>
                </tr>
              ))}
              {filteredMemberships.map((m) => (
                <tr key={`mem-${m.id}`} className="hover:bg-slate-50">
                  <td className="p-3.5 font-mono font-bold text-city-red">{m.contractCode}</td>
                  <td className="p-3.5 font-bold text-slate-900">{m.memberName}</td>
                  <td className="p-3.5 font-semibold">{m.packageName}</td>
                  <td className="p-3.5 text-slate-500">{m.startDate}</td>
                  <td className="p-3.5">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-700 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      Đã Thu ({m.status})
                    </span>
                  </td>
                  <td className="p-3.5 text-right font-black text-emerald-700">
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
