import React, { useState } from 'react';
import {
  Search, UserCheck, Phone, Calendar,
  CheckCircle2, QrCode, Filter, Sparkles
} from 'lucide-react';
import { Lead, Membership } from '../../types';
import { NewContractModal } from '../../components/modals/NewContractModal';
import { formatDateVN } from '../../utils/dateFormat';

interface LeadCRMProps {
  leads: Lead[];
  onConvertLead: (leadId: number) => void;
  onAddMembership: (newM: Membership) => void;
  onApprovePaidLead?: (lead: Lead) => void;
}

export const LeadCRM: React.FC<LeadCRMProps> = ({
  leads,
  onConvertLead,
  onAddMembership,
  onApprovePaidLead,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | string>('ALL');
  const [selectedLeadForConvert, setSelectedLeadForConvert] = useState<Lead | null>(null);

  const filteredLeads = leads.filter((l) => {
    const matchesSearch =
      l.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.phone.includes(searchTerm) ||
      l.ticketCode.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || l.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalLeads = leads.length;
  const checkedInLeads = leads.filter((l) => l.status === 'TRIAL_CHECKED_IN').length;
  const convertedLeads = leads.filter((l) => l.status === 'CONVERTED').length;
  const pendingApprovalLeads = leads.filter((l) => l.status === 'PAID_PENDING_APPROVAL').length;
  const conversionRate = totalLeads > 0 ? ((convertedLeads / totalLeads) * 100).toFixed(1) : '0';

  return (
    <div className="max-w-7xl mx-auto space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200">
        <div>
          <p className="text-xs font-semibold text-[#E11D48]">Chăm sóc khách hàng &amp; chuyển đổi</p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#111827] mt-0.5">
            Khách tập thử (CRM) &amp; duyệt đơn VietQR
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Khách hàng đăng ký tập thử hoặc thanh toán gói từ trang chủ được đồng bộ trực tiếp tại đây.
          </p>
        </div>

        <div className="px-3.5 py-2 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-1.5 text-[#E11D48] font-semibold text-xs shrink-0">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Tỷ lệ chuyển đổi: {conversionRate}%</span>
        </div>
      </div>

      {/* KPI Funnel */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200">
          <span className="text-xs font-semibold text-slate-500">Tổng đăng ký mới</span>
          <p className="text-2xl font-bold text-[#111827] mt-1 tabular-nums">{totalLeads}</p>
          <p className="text-[11px] text-slate-400">Từ trang giới thiệu</p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-amber-200">
          <span className="text-xs font-semibold text-amber-700">Chờ kích hoạt HĐ</span>
          <p className="text-2xl font-bold text-amber-600 mt-1 tabular-nums">{pendingApprovalLeads}</p>
          <p className="text-[11px] text-slate-500">Đã thanh toán VietQR</p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200">
          <span className="text-xs font-semibold text-slate-500">Đã đến tập thử</span>
          <p className="text-2xl font-bold text-[#111827] mt-1 tabular-nums">{checkedInLeads}</p>
          <p className="text-[11px] text-slate-400">Đã check-in trải nghiệm</p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200">
          <span className="text-xs font-semibold text-slate-500">Đã chốt hội viên</span>
          <p className="text-2xl font-bold text-emerald-600 mt-1 tabular-nums">{convertedLeads}</p>
          <p className="text-[11px] text-slate-400">Đã chuyển đổi thành công</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex-1 min-w-[240px] relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Tìm theo tên khách hàng, số điện thoại, mã vé..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-xs text-[#111827] focus:outline-none focus:border-[#E11D48]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-slate-400 font-semibold mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            Trạng thái:
          </span>
          {[
            { id: 'ALL', label: 'Tất cả' },
            { id: 'NEW', label: 'Mới đăng ký' },
            { id: 'PAID_PENDING_APPROVAL', label: `Chờ duyệt VietQR (${pendingApprovalLeads})` },
            { id: 'TRIAL_CHECKED_IN', label: 'Đã tập thử' },
            { id: 'CONVERTED', label: 'Đã mua gói' },
          ].map((st) => (
            <button
              key={st.id}
              onClick={() => setStatusFilter(st.id)}
              className={`px-3 py-1.5 rounded-xl font-semibold text-[11px] transition ${
                statusFilter === st.id
                  ? 'bg-[#111827] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">Mã vé</th>
                <th className="py-3 px-4">Khách hàng</th>
                <th className="py-3 px-4 whitespace-nowrap">Số điện thoại</th>
                <th className="py-3 px-4">Dịch vụ quan tâm</th>
                <th className="py-3 px-4 whitespace-nowrap">Ngày đăng ký</th>
                <th className="py-3 px-4 whitespace-nowrap">Trạng thái</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredLeads.map((lead) => (
                <tr key={lead.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-semibold text-[#E11D48] whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <QrCode className="w-3.5 h-3.5 text-[#E11D48] shrink-0" />
                      {lead.ticketCode}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 font-semibold text-[#111827] text-sm whitespace-nowrap">
                    {lead.fullName}
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <a
                      href={`tel:${lead.phone}`}
                      className="text-slate-700 hover:text-[#E11D48] font-medium inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>{lead.phone}</span>
                    </a>
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="font-medium text-[#111827]">{lead.service}</span>
                  </td>

                  <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                      {formatDateVN(lead.date)}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    {lead.status === 'NEW' && (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
                        Mới đăng ký
                      </span>
                    )}
                    {lead.status === 'PAID_PENDING_APPROVAL' && (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
                        Chờ duyệt VietQR
                      </span>
                    )}
                    {lead.status === 'TRIAL_CHECKED_IN' && (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-[#111827] border border-slate-200 whitespace-nowrap">
                        Đã tập thử
                      </span>
                    )}
                    {lead.status === 'CONVERTED' && (
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                        Đã mua gói
                      </span>
                    )}
                  </td>

                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    {lead.status === 'PAID_PENDING_APPROVAL' ? (
                      <button
                        onClick={() => {
                          if (onApprovePaidLead) {
                            onApprovePaidLead(lead);
                          } else {
                            setSelectedLeadForConvert(lead);
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl font-semibold bg-[#111827] hover:bg-[#E11D48] text-white inline-flex items-center gap-1.5 text-xs transition whitespace-nowrap"
                        title="Xác nhận thanh toán và kích hoạt hợp đồng hội viên"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Duyệt &amp; kích hoạt HĐ</span>
                      </button>
                    ) : lead.status !== 'CONVERTED' ? (
                      <button
                        onClick={() => setSelectedLeadForConvert(lead)}
                        className="px-3 py-1.5 rounded-xl font-semibold bg-[#E11D48] hover:bg-[#BE123C] text-white inline-flex items-center gap-1.5 text-xs transition whitespace-nowrap"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Chốt gói hội viên</span>
                      </button>
                    ) : (
                      <span className="text-emerald-600 font-semibold text-xs inline-flex items-center gap-1 whitespace-nowrap">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Đã kích hoạt HĐ
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Convert to Contract Modal */}
      {selectedLeadForConvert && (
        <NewContractModal
          isOpen={true}
          onClose={() => setSelectedLeadForConvert(null)}
          prefillName={selectedLeadForConvert.fullName}
          prefillPhone={selectedLeadForConvert.phone}
          onSave={(newM) => {
            onAddMembership(newM);
            onConvertLead(selectedLeadForConvert.id);
            setSelectedLeadForConvert(null);
          }}
        />
      )}
    </div>
  );
};
