import React, { useMemo, useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Phone,
  Mail,
  Calendar,
  Award,
  Gift,
  Stamp,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { StatusBadge, ProgressBar, EmptyState, PageLoader } from '../../components/ui';
import { formatDate, formatDateTime, getInitials } from '../../utils/formatters';

export function ShopkeeperCustomerDetailsPage() {
  const { customerId } = useParams();
  const navigate = useNavigate();
  const {
    activeShopId,
    shopMap,
    customerMap,
    memberships,
    programs,
    stampTransactions,
    rewardRedemptions,
  } = useAdmin();

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 140);
    return () => clearTimeout(t);
  }, [customerId, activeShopId]);

  const shop = shopMap[activeShopId];
  const customer = customerMap[customerId];

  // Strictly isolated to activeShopId!
  const shopMemberships = useMemo(() => {
    const shopProgMap = Object.fromEntries(
      programs.filter((p) => p.shopId === activeShopId).map((p) => [p.id, p])
    );
    return memberships
      .filter((m) => m.shopId === activeShopId && m.customerId === customerId)
      .map((m) => {
        const program = shopProgMap[m.programId];
        const required = program?.requiredStamps || 0;
        const remaining = Math.max(0, required - m.currentStamps);
        return { ...m, program, required, remaining };
      });
  }, [memberships, programs, activeShopId, customerId]);

  const shopStamps = useMemo(
    () =>
      stampTransactions
        .filter((t) => t.shopId === activeShopId && t.customerId === customerId)
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [stampTransactions, activeShopId, customerId]
  );

  const shopRedemptions = useMemo(
    () =>
      rewardRedemptions
        .filter((r) => r.shopId === activeShopId && r.customerId === customerId)
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [rewardRedemptions, activeShopId, customerId]
  );

  if (loading) {
    return <PageLoader label="Loading customer membership profile..." />;
  }

  if (!customer || shopMemberships.length === 0) {
    return (
      <div className="rounded-2xl bg-white border border-gray-200 p-8">
        <EmptyState
          title="Customer not enrolled in your shop"
          description={`No active or historical memberships found for this customer at ${shop?.name}.`}
          action={
            <Link
              to="/shopkeeper/customers"
              className="px-4 py-2 rounded-xl bg-[#111317] text-white text-xs font-semibold hover:bg-[#F75D3E]"
            >
              Back to Customers
            </Link>
          }
        />
      </div>
    );
  }

  const totalVisitsAtShop = shopMemberships.reduce((s, m) => s + m.totalVisits, 0);
  const availableRewards = shopMemberships.filter((m) => m.rewardStatus === 'Reward Ready').length;
  const earliestJoined = [...shopMemberships].sort((a, b) =>
    a.enrollmentDate.localeCompare(b.enrollmentDate)
  )[0]?.enrollmentDate;

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-in">
      <div>
        <button
          type="button"
          onClick={() => navigate('/shopkeeper/customers')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#111317] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to {shop?.name} Customers
        </button>
      </div>

      {/* Customer Profile */}
      <section className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3.5 sm:p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-[#F75D3E] text-white font-display font-bold text-sm sm:text-base flex items-center justify-center shrink-0">
              {getInitials(customer.name)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-xl font-display font-extrabold text-[#111317]">
                  {customer.name}
                </h2>
                <StatusBadge status={customer.status} size="sm" />
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-gray-600">
                <span className="inline-flex items-center gap-1 font-medium tabular-nums">
                  <Phone className="w-3 h-3 text-[#F75D3E]" />
                  {customer.mobile}
                </span>
                <span className="inline-flex items-center gap-1 truncate">
                  <Mail className="w-3 h-3 text-gray-400" />
                  {customer.email || 'No email'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-gray-400" />
                  Since {formatDate(earliestJoined)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 shrink-0">
            <div className="rounded-xl bg-[#F8F9FB] px-2.5 sm:px-3.5 py-2 text-center">
              <p className="text-[10px] text-gray-500">Programs</p>
              <p className="text-sm sm:text-base font-display font-extrabold text-[#111317] tabular-nums">
                {shopMemberships.length}
              </p>
            </div>
            <div className="rounded-xl bg-[#F8F9FB] px-2.5 sm:px-3.5 py-2 text-center">
              <p className="text-[10px] text-gray-500">Visits</p>
              <p className="text-sm sm:text-base font-display font-extrabold text-[#111317] tabular-nums">
                {totalVisitsAtShop}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50 px-2.5 sm:px-3.5 py-2 text-center">
              <p className="text-[10px] text-emerald-700 font-semibold">Ready</p>
              <p className="text-sm sm:text-base font-display font-extrabold text-emerald-900 tabular-nums">
                {availableRewards}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Enrolled Loyalty Programs at this Shop */}
      <section className="space-y-3">
        <h3 className="text-sm sm:text-base font-display font-bold text-[#111317]">
          Enrolled Loyalty Programs at {shop?.name}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4">
          {shopMemberships.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3.5 sm:p-4 shadow-2xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[10px] font-mono text-gray-400">{m.id}</p>
                  <h4 className="text-sm sm:text-base font-display font-bold text-[#111317] flex items-center gap-1.5 mt-0.5 truncate">
                    <Award className="w-3.5 h-3.5 text-[#F75D3E] shrink-0" />
                    <span className="truncate">{m.program?.name}</span>
                  </h4>
                </div>
                <StatusBadge status={m.rewardStatus} size="sm" />
              </div>

              <ProgressBar size="sm" current={m.currentStamps} total={m.required} />

              <div className="grid grid-cols-3 gap-1.5 text-center rounded-xl bg-[#F8F9FB] py-2 px-1.5 text-[11px]">
                <div>
                  <p className="text-[10px] text-gray-500">Remaining</p>
                  <p className="font-bold text-[#F75D3E] tabular-nums">{m.remaining}</p>
                </div>
                <div className="border-x border-gray-200">
                  <p className="text-[10px] text-gray-500">Visits</p>
                  <p className="font-bold text-[#111317] tabular-nums">{m.totalVisits}</p>
                </div>
                <div>
                  <p className="text-[10px] text-gray-500">Last Visit</p>
                  <p className="font-semibold text-[#111317] tabular-nums">
                    {formatDate(m.lastVisitDate)}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] pt-0.5">
                <span className="inline-flex items-center gap-1 text-gray-600 truncate">
                  <Gift className="w-3 h-3 text-[#F75D3E] shrink-0" />
                  <strong className="text-[#111317] truncate">
                    {m.program?.rewardTitle || m.program?.rewardName}
                  </strong>
                </span>
                <span className="text-gray-400 shrink-0 ml-2">
                  Joined {formatDate(m.enrollmentDate)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Stamp Transaction History + Reward Redemption History */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3.5 sm:p-4 shadow-2xs">
          <h3 className="text-xs sm:text-sm font-display font-bold text-[#111317] flex items-center gap-1.5 mb-3">
            <Stamp className="w-3.5 h-3.5 text-[#F75D3E]" />
            Stamp History ({shopStamps.length})
          </h3>
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {shopStamps.map((t) => {
              const prog = programs.find((p) => p.id === t.programId);
              return (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-[#F8F9FB] border border-gray-100 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#111317] truncate">
                      {prog?.name} • {t.note}
                    </p>
                    <p className="text-[11px] text-gray-400 inline-flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" />
                      {formatDateTime(t.timestamp)}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#FFF1EE] text-[#F75D3E] text-xs font-bold shrink-0">
                    +{t.stampsIssued}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-5 shadow-2xs">
          <h3 className="text-sm font-display font-bold text-[#111317] flex items-center gap-2 mb-4">
            <Gift className="w-4 h-4 text-emerald-600" />
            Reward Redemption History ({shopRedemptions.length})
          </h3>
          {shopRedemptions.length === 0 ? (
            <p className="text-xs text-gray-500">
              No rewards redeemed by this customer at {shop?.name} yet.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {shopRedemptions.map((r) => {
                const prog = programs.find((p) => p.id === r.programId);
                return (
                  <div
                    key={r.id}
                    className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 px-3.5 py-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-emerald-950 inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        {r.rewardName}
                      </span>
                      <span className="text-[10px] font-mono text-emerald-700">{r.id}</span>
                    </div>
                    <p className="text-[11px] text-emerald-800 mt-1">
                      {prog?.name} • {r.stampsUsed} stamps redeemed • {formatDateTime(r.timestamp)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
