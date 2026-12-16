import React, { useMemo, useState, useEffect } from 'react';
import {
  Check,
  X,
  Search,
  Clock,
  Loader2,
  Trash2,
  RotateCcw,
  Calendar,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import {
  StatusBadge,
  ConfirmDialog,
  EmptyState,
  PageLoader,
} from '../../components/ui';
import { formatDateTime, getInitials } from '../../utils/formatters';

export function StampRequestsPage() {
  const {
    activeShopId,
    shopMap,
    programs,
    customerMap,
    stampRequests,
    approveStampRequest,
    rejectStampRequest,
    deleteStampRequest,
  } = useAdmin();

  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState('Pending');
  const [requestSearch, setRequestSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 140);
    return () => clearTimeout(t);
  }, [activeShopId]);

  const shop = shopMap[activeShopId];
  const shopPrograms = useMemo(
    () => programs.filter((p) => p.shopId === activeShopId),
    [programs, activeShopId]
  );

  const shopRequests = useMemo(() => {
    const q = requestSearch.trim().toLowerCase();
    const qDigits = requestSearch.replace(/\D/g, '');
    return stampRequests
      .filter((r) => r.shopId === activeShopId)
      .filter((r) => statusTab === 'All' || r.status === statusTab)
      .filter((r) => {
        if (q) {
          const cust = customerMap[r.customerId];
          const nameMatch = cust?.name?.toLowerCase().includes(q);
          const mobMatch =
            cust?.mobile?.toLowerCase().includes(q) ||
            (qDigits && cust?.mobile?.replace(/\D/g, '').includes(qDigits));
          if (!nameMatch && !mobMatch) return false;
        }
        if (dateFilter) {
          const reqDate = String(r.requestedAt || '').slice(0, 10);
          if (reqDate !== dateFilter) return false;
        }
        return true;
      })
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  }, [stampRequests, activeShopId, statusTab, requestSearch, dateFilter, customerMap]);

  if (loading) {
    return <PageLoader label="Loading stamp requests..." />;
  }

  const handleApprove = async (req) => {
    if (processingId || req.status !== 'Pending') return;
    setProcessingId(req.id);
    await approveStampRequest(req.id);
    setProcessingId(null);
  };

  const pendingCount = stampRequests.filter(
    (r) => r.shopId === activeShopId && r.status === 'Pending'
  ).length;

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-display font-bold text-[#111317]">
            Stamp Requests
          </h2>
          <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">
            Verify customer visits at {shop?.name}. Approving updates their card live.
          </p>
        </div>

        <div className="inline-flex flex-wrap p-1 rounded-xl bg-white border border-gray-200 shadow-2xs self-start sm:self-auto">
          {['Pending', 'Approved', 'Rejected', 'All'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusTab(tab)}
              className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold cursor-pointer transition-colors ${
                statusTab === tab
                  ? 'bg-[#111317] text-white'
                  : 'text-gray-600 hover:text-[#111317]'
              }`}
            >
              {tab}
              {tab === 'Pending' && pendingCount > 0 ? ` (${pendingCount})` : ''}
            </button>
          ))}
        </div>
      </div>

      {/* Stamp Requests Filters (Mobile/Name + Date only) */}
      <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3 sm:p-4 shadow-2xs">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2 sm:gap-3">
          <div className="md:col-span-2 relative">
            <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={requestSearch}
              onChange={(e) => setRequestSearch(e.target.value)}
              placeholder="Search customer name or mobile..."
              className="w-full pl-9 pr-3 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E]"
            />
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="relative flex-1">
              <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                aria-label="Filter requests by date"
                className="w-full pl-9 pr-2.5 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E]"
              />
            </div>
            {(requestSearch || dateFilter) && (
              <button
                type="button"
                onClick={() => {
                  setRequestSearch('');
                  setDateFilter('');
                }}
                title="Clear filters"
                className="p-1.5 sm:p-2 rounded-xl border border-gray-200 text-gray-500 hover:text-[#111317] hover:bg-gray-50 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Stamp Requests List (Compact Mobile Cards + Desktop Table) */}
      <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 shadow-2xs overflow-hidden">
        {shopRequests.length === 0 ? (
          <EmptyState
            icon={Clock}
            title={`No ${statusTab === 'All' ? '' : statusTab.toLowerCase()} stamp requests`}
            description={
              requestSearch || dateFilter
                ? 'No requests match your search or selected date. Clear filters to view requests.'
                : 'When customers check in at your counter and request a stamp, it will appear here.'
            }
          />
        ) : (
          <>
            {/* Mobile Compact Cards */}
            <div className="md:hidden divide-y divide-gray-100">
              {shopRequests.map((req) => {
                const cust = customerMap[req.customerId];
                const prog = shopPrograms.find((p) => p.id === req.programId);
                const isPending = req.status === 'Pending';
                const isBusy = processingId === req.id;

                return (
                  <div key={req.id} className="p-3 space-y-2 hover:bg-[#F8F9FB]/70">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-[#FFF1EE] text-[#F75D3E] text-[10px] font-bold flex items-center justify-center shrink-0">
                          {getInitials(cust?.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#111317] truncate">{cust?.name}</p>
                          <p className="text-[10px] text-gray-500 tabular-nums truncate">
                            {cust?.mobile} • {prog?.name}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={req.status} size="sm" />
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[10px] text-gray-500">
                      <span className="truncate">
                        {req.note}
                        {req.billAmount > 0 ? ` • ₹${req.billAmount}` : ''}
                      </span>
                      <span className="tabular-nums shrink-0">
                        {formatDateTime(req.requestedAt)}
                      </span>
                    </div>

                    {isPending ? (
                      <div className="grid grid-cols-2 gap-1.5 pt-1">
                        <button
                          type="button"
                          disabled={Boolean(processingId)}
                          onClick={() => handleApprove(req)}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Check className="w-3 h-3" />
                          )}
                          Approve
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(processingId)}
                          onClick={() => setRejectTarget(req)}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
                        >
                          <X className="w-3 h-3" />
                          Reject
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-gray-100">
                        <span className="text-[10px] text-gray-400 tabular-nums">
                          {req.processedAt ? formatDateTime(req.processedAt) : 'Processed'}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteStampRequest(req.id)}
                          title="Delete processed request"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-rose-200 bg-rose-50 text-[10px] font-semibold text-rose-600 hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-100 text-[10.5px] font-semibold uppercase tracking-wider text-gray-500 whitespace-nowrap">
                    <th className="py-2.5 px-4">Customer</th>
                    <th className="py-2.5 px-3">Mobile Number</th>
                    <th className="py-2.5 px-3">Loyalty Program</th>
                    <th className="py-2.5 px-3">Visit Note / Bill</th>
                    <th className="py-2.5 px-3">Requested At</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {shopRequests.map((req) => {
                    const cust = customerMap[req.customerId];
                    const prog = shopPrograms.find((p) => p.id === req.programId);
                    const isPending = req.status === 'Pending';
                    const isBusy = processingId === req.id;

                    return (
                      <tr key={req.id} className="hover:bg-[#F8F9FB]/80 transition-colors">
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-[#FFF1EE] text-[#F75D3E] text-[11px] font-bold flex items-center justify-center shrink-0">
                              {getInitials(cust?.name)}
                            </div>
                            <div>
                              <p className="font-semibold text-[#111317]">{cust?.name}</p>
                              <p className="text-[10px] font-mono text-gray-400">{req.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-gray-700 tabular-nums whitespace-nowrap">
                          {cust?.mobile}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-[#111317] whitespace-nowrap">
                          {prog?.name}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-gray-600">
                          <p>{req.note}</p>
                          {req.billAmount > 0 && (
                            <p className="text-[10px] font-semibold text-gray-400">
                              Bill: ₹{req.billAmount}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-gray-600 tabular-nums whitespace-nowrap">
                          {formatDateTime(req.requestedAt)}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <StatusBadge status={req.status} size="sm" />
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          {isPending ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={Boolean(processingId)}
                                onClick={() => handleApprove(req)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer disabled:opacity-50"
                              >
                                {isBusy ? (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                ) : (
                                  <Check className="w-3 h-3" />
                                )}
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={Boolean(processingId)}
                                onClick={() => setRejectTarget(req)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
                              >
                                <X className="w-3 h-3" />
                                Reject
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <span className="text-[11px] text-gray-400">
                                {req.processedAt ? formatDateTime(req.processedAt) : 'Processed'}
                              </span>
                              <button
                                type="button"
                                onClick={() => deleteStampRequest(req.id)}
                                title="Delete processed request"
                                className="p-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        title="Reject stamp request?"
        message="Rejecting this request declines the stamp for this visit. This cannot be undone."
        confirmLabel="Reject Request"
        tone="danger"
        onCancel={() => setRejectTarget(null)}
        onConfirm={() => {
          rejectStampRequest(rejectTarget.id);
          setRejectTarget(null);
        }}
      />
    </div>
  );
}
