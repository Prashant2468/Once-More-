import React, { useMemo, useState, useEffect } from 'react';
import { Gift, CheckCircle2, X, Loader2, Trash2 } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import {
  StatusBadge,
  ConfirmDialog,
  EmptyState,
  PageLoader,
} from '../../components/ui';
import { formatDateTime, getInitials } from '../../utils/formatters';

export function RewardRequestsPage() {
  const {
    activeShopId,
    shopMap,
    programs,
    memberships,
    customerMap,
    rewardRequests,
    approveRewardRequest,
    rejectRewardRequest,
    deleteRewardRequest,
  } = useAdmin();

  const [loading, setLoading] = useState(true);
  const [statusTab, setStatusTab] = useState('Pending');
  const [confirmRedeem, setConfirmRedeem] = useState(null);
  const [confirmReject, setConfirmReject] = useState(null);
  const [processing, setProcessing] = useState(false);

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

  const requests = useMemo(() => {
    return rewardRequests
      .filter((r) => r.shopId === activeShopId)
      .filter((r) => statusTab === 'All' || r.status === statusTab)
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
  }, [rewardRequests, activeShopId, statusTab]);

  if (loading) {
    return <PageLoader label="Loading reward redemption requests..." />;
  }

  const pendingCount = rewardRequests.filter(
    (r) => r.shopId === activeShopId && r.status === 'Pending'
  ).length;

  const handleConfirmRedemption = async () => {
    if (!confirmRedeem) return;
    setProcessing(true);
    await approveRewardRequest(confirmRedeem.id);
    setProcessing(false);
    setConfirmRedeem(null);
  };

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-display font-bold text-[#111317]">
            Reward Redemption Requests
          </h2>
          <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">
            Verify completed stamp cards at {shop?.name}. Confirming starts a fresh cycle.
          </p>
        </div>

        <div className="inline-flex flex-wrap p-1 rounded-xl bg-white border border-gray-200 shadow-2xs self-start sm:self-auto">
          {['Pending', 'Redeemed', 'Rejected', 'All'].map((tab) => (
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

      <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 shadow-2xs overflow-hidden">
        {requests.length === 0 ? (
          <EmptyState
            icon={Gift}
            title={`No ${statusTab === 'All' ? '' : statusTab.toLowerCase()} reward requests`}
            description="When customers complete all required stamps and request to claim their reward, it will appear here."
          />
        ) : (
          <>
            {/* Mobile Compact Cards */}
            <div className="md:hidden divide-y divide-gray-100">
              {requests.map((req) => {
                const cust = customerMap[req.customerId];
                const prog = shopPrograms.find((p) => p.id === req.programId);
                const mem = memberships.find((m) => m.id === req.membershipId);
                const isPending = req.status === 'Pending';
                const canRedeem = isPending && mem?.rewardStatus === 'Reward Ready';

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

                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="inline-flex items-center gap-1 font-bold text-[#F75D3E] truncate">
                        <Gift className="w-3 h-3 shrink-0" />
                        {req.rewardTitle}
                      </span>
                      <span className="text-gray-400 tabular-nums shrink-0">
                        {formatDateTime(req.requestedAt)}
                      </span>
                    </div>

                    {isPending ? (
                      <div className="grid grid-cols-3 gap-1.5 pt-1">
                        <button
                          type="button"
                          disabled={!canRedeem}
                          onClick={() => setConfirmRedeem({ ...req, customerName: cust?.name })}
                          className="col-span-2 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#F75D3E] hover:bg-[#E5492B] text-white cursor-pointer disabled:opacity-45"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Confirm Redeem
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReject(req)}
                          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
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
                          onClick={() => deleteRewardRequest(req.id)}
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
                    <th className="py-2.5 px-3">Loyalty Program</th>
                    <th className="py-2.5 px-3">Reward Title</th>
                    <th className="py-2.5 px-3">Request Date</th>
                    <th className="py-2.5 px-3">Card Status</th>
                    <th className="py-2.5 px-3">Request Status</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {requests.map((req) => {
                    const cust = customerMap[req.customerId];
                    const prog = shopPrograms.find((p) => p.id === req.programId);
                    const mem = memberships.find((m) => m.id === req.membershipId);
                    const isPending = req.status === 'Pending';
                    const canRedeem = isPending && mem?.rewardStatus === 'Reward Ready';

                    return (
                      <tr key={req.id} className="hover:bg-[#F8F9FB]/80 transition-colors">
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-[#FFF1EE] text-[#F75D3E] text-[11px] font-bold flex items-center justify-center shrink-0">
                              {getInitials(cust?.name)}
                            </div>
                            <div>
                              <p className="font-semibold text-[#111317]">{cust?.name}</p>
                              <p className="text-[10px] text-gray-500 tabular-nums">{cust?.mobile}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-[#111317] whitespace-nowrap">
                          {prog?.name}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-[#F75D3E]">
                            <Gift className="w-3.5 h-3.5" />
                            {req.rewardTitle}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-[11px] text-gray-600 tabular-nums whitespace-nowrap">
                          {formatDateTime(req.requestedAt)}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <StatusBadge
                            size="sm"
                            status={
                              req.status === 'Redeemed'
                                ? 'Redeemed'
                                : mem?.rewardStatus || 'In Progress'
                            }
                          />
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <StatusBadge status={req.status} size="sm" />
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          {isPending ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={!canRedeem}
                                onClick={() => setConfirmRedeem({ ...req, customerName: cust?.name })}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#F75D3E] hover:bg-[#E5492B] text-white cursor-pointer disabled:opacity-45"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                Confirm Redemption
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmReject(req)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer"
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
                                onClick={() => deleteRewardRequest(req.id)}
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
        open={Boolean(confirmRedeem)}
        title={`Confirm reward redemption for ${confirmRedeem?.customerName}?`}
        message={`This marks "${confirmRedeem?.rewardTitle}" as redeemed, records it in redemption history, and resets the customer's stamp card to 0 to begin a new cycle.`}
        confirmLabel="Confirm Redemption"
        tone="primary"
        loading={processing}
        onCancel={() => setConfirmRedeem(null)}
        onConfirm={handleConfirmRedemption}
      />

      <ConfirmDialog
        open={Boolean(confirmReject)}
        title="Reject reward request?"
        message="The reward will not be marked as redeemed and the customer's completed stamps will remain untouched."
        confirmLabel="Reject Request"
        tone="danger"
        onCancel={() => setConfirmReject(null)}
        onConfirm={() => {
          rejectRewardRequest(confirmReject.id);
          setConfirmReject(null);
        }}
      />
    </div>
  );
}
