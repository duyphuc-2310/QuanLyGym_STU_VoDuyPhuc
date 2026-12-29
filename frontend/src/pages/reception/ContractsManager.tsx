import React, { useState } from 'react';
import { 
  CreditCard, Search, Plus, Snowflake, Play, Printer, 
  CheckCircle2, XCircle, Clock, AlertTriangle, Filter, Sparkles,
  Bell, Archive, RotateCcw, Eye, X, User, Phone, Calendar, Dumbbell
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Membership, MembershipStatus } from '../../types';
import { NewContractModal } from '../../components/modals/NewContractModal';
import { PrintContractModal } from '../../components/modals/PrintContractModal';
import { formatDateVN } from '../../utils/dateFormat';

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
  const [detailContract, setDetailContract] = useState<Membership | null>(null);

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

  const getStatusLabel = (status: MembershipStatus) => {
    switch (status) {
      case 'ACTIVE':
        return 'Đang hoạt động';
      case 'FROZEN':
        return 'Đang bảo lưu';
      case 'EXPIRED':
        return 'Đã hết hạn';
      case 'ARCHIVED':
        return 'Đã lưu trữ';
      default:
        return status;
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200">
        <div>
          <p className="text-xs font-semibold text-[#E11D48]">Quản lý hợp đồng &amp; gia hạn</p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#111827] mt-0.5">
            Hợp đồng, bảo lưu &amp; lưu trữ thẻ
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Theo dõi hợp đồng sắp hết hạn (≤15 ngày), gửi thông báo gia hạn, bảo lưu cộng bù ngày hoặc lưu trữ.
          </p>
        </div>

        <button
          onClick={() => setIsNewModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-white font-semibold text-xs flex items-center gap-1.5 transition shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Lập hợp đồng mới</span>
        </button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => setStatusFilter('ACTIVE')}
          className="cursor-pointer bg-white p-5 rounded-2xl border border-slate-200 hover:border-slate-300 flex items-center justify-between transition"
        >
          <div>
            <span className="text-xs font-semibold text-slate-500">Đang hoạt động</span>
            <p className="text-2xl font-bold text-[#111827] mt-1 tabular-nums">{activeCount}</p>
            <p className="text-[11px] text-slate-400">Check-in tự do qua cổng</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div
          onClick={() => setStatusFilter('EXPIRING_SOON')}
          className="cursor-pointer bg-white p-5 rounded-2xl border border-amber-200 hover:border-amber-300 flex items-center justify-between transition"
        >
          <div>
            <span className="text-xs font-semibold text-amber-700">Sắp hết hạn (≤15 ngày)</span>
            <p className="text-2xl font-bold text-amber-600 mt-1 tabular-nums">{expiringSoonCount}</p>
            <p className="text-[11px] text-slate-500">Bấm để lọc &amp; gửi báo gia hạn</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div
          onClick={() => setStatusFilter('FROZEN')}
          className="cursor-pointer bg-white p-5 rounded-2xl border border-slate-200 hover:border-slate-300 flex items-center justify-between transition"
        >
          <div>
            <span className="text-xs font-semibold text-slate-500">Đang bảo lưu</span>
            <p className="text-2xl font-bold text-[#111827] mt-1 tabular-nums">{frozenCount}</p>
            <p className="text-[11px] text-slate-400">Tạm ngưng quyền ra vào</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
            <Snowflake className="w-5 h-5" />
          </div>
        </div>

        <div
          onClick={() => setStatusFilter('ARCHIVED')}
          className="cursor-pointer bg-white p-5 rounded-2xl border border-slate-200 hover:border-slate-300 flex items-center justify-between transition"
        >
          <div>
            <span className="text-xs font-semibold text-slate-500">Đã lưu trữ</span>
            <p className="text-2xl font-bold text-[#111827] mt-1 tabular-nums">{archivedCount}</p>
            <p className="text-[11px] text-slate-400">Hợp đồng không gia hạn</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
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
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">Mã HĐ</th>
                <th className="py-3 px-4">Hội viên</th>
                <th className="py-3 px-4">Gói dịch vụ</th>
                <th className="py-3 px-4 whitespace-nowrap">Hạn thẻ</th>
                <th className="py-3 px-4 whitespace-nowrap">Buổi PT</th>
                <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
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
                          ? 'bg-amber-50/30 hover:bg-amber-50/60'
                          : m.status === 'ARCHIVED'
                          ? 'bg-slate-50/60 opacity-80'
                          : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-3.5 px-4 font-mono font-semibold text-[#E11D48] whitespace-nowrap">
                        {m.contractCode}
                      </td>
                      
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#111827] text-sm whitespace-nowrap">{m.memberName}</p>
                        <p className="text-slate-500 text-[11px] mt-0.5 whitespace-nowrap">{m.memberPhone}</p>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#111827]">{m.packageName}</p>
                        {m.assignedPtName && (
                          <p className="text-[11px] text-slate-400">PT: {m.assignedPtName}</p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-medium text-[#111827] whitespace-nowrap">{formatDateVN(m.endDate)}</p>
                        {m.status === 'ACTIVE' && soon && (
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
                            {daysLeft <= 0 ? 'Đã đến hạn' : `Còn ${daysLeft} ngày`}
                          </span>
                        )}
                        {m.status === 'ARCHIVED' && m.archivedAt && (
                          <p className="text-[10px] text-slate-400 whitespace-nowrap">
                            Lưu trữ: {formatDateVN(m.archivedAt)}
                          </p>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-semibold text-[#111827] bg-slate-100 px-2.5 py-1 rounded-md whitespace-nowrap">
                          {m.remainingSessions} / {m.totalSessions || m.remainingSessions} buổi
                        </span>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {m.status === 'ACTIVE' && !soon && (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                            Đang hoạt động
                          </span>
                        )}
                        {m.status === 'ACTIVE' && soon && (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
                            Sắp hết hạn
                          </span>
                        )}
                        {m.status === 'FROZEN' && (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
                            Bảo lưu ({m.frozenDaysUsed} ngày)
                          </span>
                        )}
                        {m.status === 'EXPIRED' && (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-50 text-[#E11D48] border border-rose-200 whitespace-nowrap">
                            Đã hết hạn
                          </span>
                        )}
                        {m.status === 'ARCHIVED' && (
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 border border-slate-200 whitespace-nowrap">
                            Đã lưu trữ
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
                          onClick={() => setDetailContract(m)}
                          className="px-2.5 py-1.5 rounded-xl font-bold bg-slate-900 hover:bg-slate-800 text-white transition-colors inline-flex items-center gap-1"
                          title="Xem chi tiết toàn bộ thông tin hợp đồng"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Chi Tiết</span>
                        </button>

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

      {/* ==================== MODAL XEM CHI TIẾT HỢP ĐỒNG ==================== */}
      {detailContract && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            
            {/* Header */}
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between sticky top-0 z-10">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-city-red text-white flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-black text-sm">Chi Tiết Hợp Đồng • {detailContract.contractCode}</h4>
                  <p className="text-[10px] text-slate-400">Thông tin đầy đủ gói tập, bảo lưu & QR Check-in</p>
                </div>
              </div>
              <button
                onClick={() => setDetailContract(null)}
                className="w-7 h-7 rounded-full bg-white/10 text-slate-300 hover:text-white flex items-center justify-center text-xs"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                
                {/* Cột trái: Thông tin chi tiết */}
                <div className="md:col-span-7 space-y-3">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <p className="font-black text-slate-900 uppercase text-[11px] flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-city-red" />
                      <span>Thông Tin Hội Viên</span>
                    </p>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Họ và tên:</span>
                      <strong className="text-slate-900">{detailContract.memberName}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Số điện thoại:</span>
                      <strong className="font-mono text-slate-900">{detailContract.memberPhone}</strong>
                    </div>
                    {detailContract.memberEmail && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Email:</span>
                        <span className="text-slate-700">{detailContract.memberEmail}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-500">Trạng thái:</span>
                      <strong className="text-[#E11D48]">{getStatusLabel(detailContract.status)}</strong>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <p className="font-bold text-[#111827] text-xs flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#E11D48]" />
                      <span>Chi tiết gói &amp; thời hạn</span>
                    </p>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Gói đăng ký:</span>
                      <strong className="text-[#111827]">{detailContract.packageName}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Giá trị HĐ:</span>
                      <strong className="text-emerald-700 font-bold">
                        {(Number(detailContract.packagePrice) || 0).toLocaleString('vi-VN')} đ
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Ngày bắt đầu:</span>
                      <span className="font-semibold text-slate-800 whitespace-nowrap">{formatDateVN(detailContract.startDate)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Ngày hết hạn:</span>
                      <strong className="text-[#111827] whitespace-nowrap">
                        {formatDateVN(detailContract.endDate)} ({getDaysLeft(detailContract.endDate) <= 0 ? 'Đã hết hạn' : `Còn ${getDaysLeft(detailContract.endDate)} ngày`})
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Buổi tập PT 1-1:</span>
                      <strong className="text-[#E11D48]">
                        {detailContract.remainingSessions} / {detailContract.totalSessions || detailContract.remainingSessions} buổi
                      </strong>
                    </div>
                    {detailContract.assignedPtName && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">HLV phụ trách:</span>
                        <strong className="text-slate-800">{detailContract.assignedPtName}</strong>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-500">Hạn mức bảo lưu:</span>
                      <span className="font-semibold text-slate-700">
                        Đã dùng {detailContract.frozenDaysUsed} / {detailContract.maxFreezeDays} ngày
                      </span>
                    </div>
                    {detailContract.archivedAt && (
                      <div className="flex justify-between text-slate-500 pt-1 border-t border-slate-200">
                        <span>Lưu trữ lúc:</span>
                        <span className="whitespace-nowrap">{formatDateVN(detailContract.archivedAt)} ({detailContract.archiveReason})</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Cột phải: QR Check-in của HĐ */}
                <div className="md:col-span-5 bg-red-50/40 p-4 rounded-2xl border border-red-200 flex flex-col items-center justify-center text-center space-y-3">
                  <span className="text-[10px] font-black uppercase tracking-wider text-city-red">
                    Mã QR Check-in Hợp Đồng
                  </span>
                  <div className="bg-white p-3 rounded-2xl shadow-sm border border-slate-200">
                    <QRCodeSVG
                      value={`CG|H|${detailContract.contractCode}|${detailContract.memberName}|${detailContract.memberPhone}|${detailContract.packageName}|${detailContract.endDate}|${detailContract.remainingSessions}`}
                      size={136}
                      level="L"
                    />
                  </div>
                  <p className="font-mono font-black text-xs text-slate-900">{detailContract.contractCode}</p>
                  <p className="text-[10px] text-slate-500">
                    Quét mã này tại quầy Lễ tân để kiểm tra & check-in hợp đồng.
                  </p>
                </div>

              </div>

              {/* Quick Actions */}
              <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  onClick={() => {
                    const c = detailContract;
                    setDetailContract(null);
                    handleOpenPrint(c);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In Hợp Đồng</span>
                </button>
                {(isExpiringSoon(detailContract) || detailContract.status === 'EXPIRED') && onSendRenewalNotice && (
                  <button
                    onClick={() => {
                      const c = detailContract;
                      setDetailContract(null);
                      onSendRenewalNotice(c, getDaysLeft(c.endDate));
                    }}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold flex items-center gap-1.5"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>Báo Gia Hạn</span>
                  </button>
                )}
                <button
                  onClick={() => setDetailContract(null)}
                  className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold"
                >
                  Đóng
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
