import React, { useState } from 'react';
import { 
  CreditCard, Search, Plus, Snowflake, Play, Printer, 
  CheckCircle2, XCircle, Clock, AlertTriangle, Filter, Sparkles,
  Bell, Archive, RotateCcw
} from 'lucide-react';
import { Membership, MembershipStatus } from '../../types';
import { NewContractModal } from '../../components/modals/NewContractModal';
import { PrintContractModal } from '../../components/modals/PrintContractModal';

interface ContractsManagerProps {
  memberships: Membership[];
  onAddMembership: (membership: Membership) => void;
  onUpdateMembership: (updated: Membership) => void;
  onSendRenewalNotice?: (membership: Membership, daysLeft: number) => void;
}

export const ContractsManager: React.FC<ContractsManagerProps> = ({
  memberships,
  onAddMembership,
  onUpdateMembership,
  onSendRenewalNotice,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'EXPIRING_SOON' | MembershipStatus>('ALL');
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [selectedContract, setSelectedContract] = useState<Membership | null>(null);

  const getDaysLeft = (endDate: string) => {
    const end = new Date(endDate).getTime();
    if (isNaN(end)) return 999;
    return Math.ceil((end - Date.now()) / 86400000);
  };

  const isExpiringSoon = (m: Membership) =>
    m.status === 'ACTIVE' && getDaysLeft(m.endDate) <= 15;

  // Freeze action logic
  const handleFreeze = (m: Membership) => {
    if (m.status !== 'ACTIVE') {
      alert('Chỉ có thể đóng băng bảo lưu cho hợp đồng đang hoạt động (ACTIVE).');
      return;
    }

    const availableDays = m.maxFreezeDays - m.frozenDaysUsed;
    if (availableDays <= 0) {
      alert(`Hợp đồng ${m.contractCode} đã dùng hết toàn bộ ${m.maxFreezeDays} ngày hạn mức bảo lưu!`);
      return;
    }

    const inputDays = prompt(
      `Hợp đồng còn được bảo lưu tối đa ${availableDays} ngày.\nNhập số ngày bạn muốn bảo lưu:`,
      '15'
    );
    if (!inputDays) return;

    const days = parseInt(inputDays);
    if (isNaN(days) || days <= 0 || days > availableDays) {
      alert(`Số ngày không hợp lệ! Vui lòng nhập từ 1 đến ${availableDays} ngày.`);
      return;
    }

    const updated: Membership = {
      ...m,
      status: 'FROZEN',
      frozenDaysUsed: m.frozenDaysUsed + days,
    };
    onUpdateMembership(updated);
  };

  // Unfreeze action logic (Auto-extend end date)
  const handleUnfreeze = (m: Membership) => {
    if (m.status !== 'FROZEN') return;

    const extendDays = m.frozenDaysUsed || 15;
    const oldEnd = new Date(m.endDate);
    oldEnd.setDate(oldEnd.getDate() + extendDays);
    const newEndDateStr = oldEnd.toISOString().split('T')[0];

    const updated: Membership = {
      ...m,
      status: 'ACTIVE',
      endDate: newEndDateStr,
    };
    onUpdateMembership(updated);
  };

  // Gia hạn hợp đồng (+30 / +180 / +365 ngày)
  const handleRenewContract = (m: Membership) => {
    const addDays = m.packageName.includes('12') ? 365 : m.packageName.includes('6') ? 180 : 30;
    const baseTime = Math.max(Date.now(), new Date(m.endDate).getTime() || Date.now());
    const nextEnd = new Date(baseTime + addDays * 86400000).toISOString().split('T')[0];

    const updated: Membership = {
      ...m,
      status: 'ACTIVE',
      endDate: nextEnd,
      archivedAt: undefined,
      archiveReason: undefined,
    };
    onUpdateMembership(updated);
  };

  // Lưu trữ hợp đồng vào dữ liệu lịch sử khi hội viên không gia hạn
  const handleArchiveContract = (m: Membership) => {
    const today = new Date().toISOString().split('T')[0];
    const updated: Membership = {
      ...m,
      status: 'ARCHIVED',
      archivedAt: today,
      archiveReason: 'Hội viên không gia hạn',
    };
    onUpdateMembership(updated);
  };

  const handleOpenPrint = (m: Membership) => {
    setSelectedContract(m);
    setIsPrintModalOpen(true);
  };

  // Filtered list
  const filtered = memberships.filter((m) => {
    const matchesSearch =
      m.memberName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.memberPhone.includes(searchTerm) ||
      m.contractCode.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'EXPIRING_SOON'
        ? isExpiringSoon(m) || m.status === 'EXPIRED'
        : m.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const activeCount = memberships.filter((m) => m.status === 'ACTIVE').length;
  const expiringSoonCount = memberships.filter((m) => isExpiringSoon(m) || m.status === 'EXPIRED').length;
  const frozenCount = memberships.filter((m) => m.status === 'FROZEN').length;
  const archivedCount = memberships.filter((m) => m.status === 'ARCHIVED').length;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2 text-city-red font-black text-xs uppercase tracking-wider">
            <CreditCard className="w-4 h-4" />
            <span>Phân Hệ Quản Lý Hợp Đồng & Gia Hạn</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            Hợp Đồng, Sắp Hết Hạn & Lưu Trữ Dữ Liệu
          </h1>
          <p className="text-xs text-slate-500">
            Theo dõi gói sắp hết hạn (≤15 ngày), gửi thông báo gia hạn qua App & Zalo, hoặc lưu trữ hợp đồng không gia hạn.
          </p>
        </div>

        <button
          onClick={() => setIsNewModalOpen(true)}
          className="px-5 py-3 rounded-2xl bg-gradient-to-r from-city-red to-city-accent hover:from-city-darkred hover:to-city-red text-white font-bold text-xs shadow-lg shadow-city-red/30 flex items-center gap-2 transition-all hover:scale-[1.02]"
        >
          <Plus className="w-4 h-4" />
          <span>Lập Hợp Đồng Mới</span>
        </button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => setStatusFilter('ACTIVE')}
          className="cursor-pointer bg-white p-5 rounded-2xl border border-slate-200 hover:border-emerald-400 shadow-sm flex items-center justify-between transition-all"
        >
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Đang Hoạt Động</span>
            <p className="text-2xl font-black text-emerald-600 mt-1">{activeCount}</p>
            <p className="text-[10px] text-slate-500">Check-in tự do qua cửa</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div
          onClick={() => setStatusFilter('EXPIRING_SOON')}
          className="cursor-pointer bg-amber-50/70 p-5 rounded-2xl border-2 border-amber-300 hover:border-amber-500 shadow-sm flex items-center justify-between transition-all"
        >
          <div>
            <span className="text-[11px] font-black uppercase text-amber-800">Sắp Hết Hạn (≤15 ngày)</span>
            <p className="text-2xl font-black text-amber-600 mt-1">{expiringSoonCount}</p>
            <p className="text-[10px] text-amber-800 font-semibold">Bấm để lọc & gửi báo gia hạn</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold shadow">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div
          onClick={() => setStatusFilter('FROZEN')}
          className="cursor-pointer bg-white p-5 rounded-2xl border border-slate-200 hover:border-blue-400 shadow-sm flex items-center justify-between transition-all"
        >
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Đang Bảo Lưu</span>
            <p className="text-2xl font-black text-blue-600 mt-1">{frozenCount}</p>
            <p className="text-[10px] text-slate-500">Tạm ngưng quyền ra vào</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
            <Snowflake className="w-5 h-5" />
          </div>
        </div>

        <div
          onClick={() => setStatusFilter('ARCHIVED')}
          className="cursor-pointer bg-white p-5 rounded-2xl border border-slate-200 hover:border-slate-400 shadow-sm flex items-center justify-between transition-all"
        >
          <div>
            <span className="text-[11px] font-bold uppercase text-slate-400">Đã Lưu Trữ Dữ Liệu</span>
            <p className="text-2xl font-black text-slate-700 mt-1">{archivedCount}</p>
            <p className="text-[10px] text-slate-500">HĐ không gia hạn được lưu lại</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center font-bold">
            <Archive className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap gap-3 items-center justify-between">
        <div className="flex-1 min-w-[240px] relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo tên hội viên, số điện thoại hoặc mã HĐ..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:border-city-red"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-400 font-bold mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            Lọc:
          </span>
          {[
            { id: 'ALL', label: 'Tất cả' },
            { id: 'EXPIRING_SOON', label: `⏳ Sắp hết hạn (${expiringSoonCount})` },
            { id: 'ACTIVE', label: 'Đang tập' },
            { id: 'FROZEN', label: 'Bảo lưu' },
            { id: 'EXPIRED', label: 'Hết hạn' },
            { id: 'ARCHIVED', label: `🗄️ Lưu trữ (${archivedCount})` },
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id as any)}
              className={`px-3 py-1.5 rounded-xl font-bold text-[11px] transition-all ${
                statusFilter === st.id
                  ? 'bg-slate-900 text-white shadow'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contracts Table */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[11px]">
              <tr>
                <th className="p-4">Mã Hợp Đồng</th>
                <th className="p-4">Hội Viên</th>
                <th className="p-4">Gói Dịch Vụ</th>
                <th className="p-4">Thời Hạn Thẻ</th>
                <th className="p-4">Số Buổi PT</th>
                <th className="p-4">Trạng Thái</th>
                <th className="p-4 text-right">Nghiệp Vụ & Gia Hạn</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-400">
                    Không có hợp đồng nào trong mục này.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const daysLeft = getDaysLeft(m.endDate);
                  const soon = isExpiringSoon(m);

                  return (
                    <tr
                      key={m.id}
                      className={`transition-colors ${
                        soon || m.status === 'EXPIRED'
                          ? 'bg-amber-50/40 hover:bg-amber-50'
                          : m.status === 'ARCHIVED'
                          ? 'bg-slate-50/70 opacity-80'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="p-4 font-mono font-bold text-city-red">{m.contractCode}</td>
                      
                      <td className="p-4">
                        <p className="font-bold text-slate-900 text-sm">{m.memberName}</p>
                        <p className="text-slate-500 text-[11px] mt-0.5">{m.memberPhone}</p>
                      </td>

                      <td className="p-4">
                        <p className="font-bold text-slate-900">{m.packageName}</p>
                        {m.assignedPtName && (
                          <p className="text-[10px] text-slate-400">PT: {m.assignedPtName}</p>
                        )}
                      </td>

                      <td className="p-4">
                        <p className="font-semibold text-slate-800">Đến: {m.endDate}</p>
                        {m.status === 'ACTIVE' && soon && (
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300 animate-pulse">
                            {daysLeft <= 0 ? 'Đã đến hạn!' : `⏳ Còn ${daysLeft} ngày`}
                          </span>
                        )}
                        {m.status === 'ARCHIVED' && m.archivedAt && (
                          <p className="text-[10px] text-slate-500">Lưu trữ: {m.archivedAt}</p>
                        )}
                      </td>

                      <td className="p-4">
                        <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                          {m.remainingSessions} / {m.totalSessions || m.remainingSessions} buổi
                        </span>
                      </td>

                      <td className="p-4">
                        {m.status === 'ACTIVE' && !soon && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-700 border border-emerald-200">
                            Đang Hoạt Động
                          </span>
                        )}
                        {m.status === 'ACTIVE' && soon && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-amber-100 text-amber-800 border border-amber-300">
                            Sắp Hết Hạn
                          </span>
                        )}
                        {m.status === 'FROZEN' && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-blue-100 text-blue-700 border border-blue-200">
                            Đang Bảo Lưu ({m.frozenDaysUsed}d)
                          </span>
                        )}
                        {m.status === 'EXPIRED' && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-red-100 text-red-700 border border-red-200">
                            Đã Hết Hạn
                          </span>
                        )}
                        {m.status === 'ARCHIVED' && (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-black bg-slate-200 text-slate-700 border border-slate-300">
                            🗄️ Đã Lưu Trữ
                          </span>
                        )}
                      </td>

                      <td className="p-4 text-right space-x-1.5 whitespace-nowrap">
                        {(soon || m.status === 'EXPIRED') && (
                          <>
                            <button
                              onClick={() => onSendRenewalNotice && onSendRenewalNotice(m, daysLeft)}
                              className="px-2.5 py-1.5 rounded-xl font-bold bg-amber-500 hover:bg-amber-600 text-white shadow-sm transition-colors inline-flex items-center gap-1"
                              title="Gửi thông báo nhắc gia hạn qua App Hội Viên và Zalo"
                            >
                              <Bell className="w-3.5 h-3.5" />
                              <span>Báo Gia Hạn</span>
                            </button>

                            <button
                              onClick={() => handleRenewContract(m)}
                              className="px-2.5 py-1.5 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition-colors inline-flex items-center gap-1"
                              title="Gia hạn thêm thời gian cho hợp đồng"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Gia Hạn</span>
                            </button>

                            <button
                              onClick={() => handleArchiveContract(m)}
                              className="px-2.5 py-1.5 rounded-xl font-bold bg-slate-200 hover:bg-slate-300 text-slate-800 transition-colors inline-flex items-center gap-1"
                              title="Khách không gia hạn -> Lưu hợp đồng vào dữ liệu lịch sử"
                            >
                              <Archive className="w-3.5 h-3.5" />
                              <span>Lưu Trữ</span>
                            </button>
                          </>
                        )}

                        {m.status === 'ACTIVE' && !soon && (
                          <button
                            onClick={() => handleFreeze(m)}
                            className="px-2.5 py-1.5 rounded-xl font-bold bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 transition-colors inline-flex items-center gap-1"
                          >
                            <Snowflake className="w-3.5 h-3.5" />
                            <span>Bảo Lưu</span>
                          </button>
                        )}

                        {m.status === 'FROZEN' && (
                          <button
                            onClick={() => handleUnfreeze(m)}
                            className="px-2.5 py-1.5 rounded-xl font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 transition-colors inline-flex items-center gap-1"
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span>Mở Lại</span>
                          </button>
                        )}

                        {m.status === 'ARCHIVED' && (
                          <button
                            onClick={() => handleRenewContract(m)}
                            className="px-2.5 py-1.5 rounded-xl font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition-colors inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Kích Hoạt Lại</span>
                          </button>
                        )}

                        <button
                          onClick={() => handleOpenPrint(m)}
                          className="px-2.5 py-1.5 rounded-xl font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors inline-flex items-center gap-1"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>In HĐ</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* New Contract Modal */}
      <NewContractModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        onSave={(newM) => {
          onAddMembership(newM);
        }}
      />

      {/* Print Contract Modal */}
      <PrintContractModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        membership={selectedContract}
      />

    </div>
  );
};
