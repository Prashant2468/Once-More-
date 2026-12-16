import React, { useMemo, useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Phone,
  Calendar,
  Stamp,
  Gift,
  CheckCircle2,
  Clock,
  ExternalLink,
  ShieldCheck,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import {
  StatusBadge,
  ProgressBar,
  EmptyState,
  PageLoader,
  ShopAvatar,
} from '../components/ui';
import { formatDate, formatDateTime, getInitials } from '../utils/formatters';

export function MembershipDetailsPage() {
  const { shopId, programId, membershipId } = useParams();
  const navigate = useNavigate();
  const {
    shopMap,
    programMap,
    customerMap,
    memberships,
    stampTransactions,
    rewardRedemptions,
  } = useAdmin();

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 140);
    return () => clearTimeout(t);
  }, [membershipId]);

  const membership = memberships.find((m) => m.id === membershipId);
  const shop = shopMap[shopId];
  const program = programMap[programId];
  const customer = membership ? customerMap[membership.customerId] : null;

  const memStamps = useMemo(
    () =>
      stampTransactions
        .filter((t) => t.membershipId === membershipId)
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [stampTransactions, membershipId]
  );

  const memRedemptions = useMemo(
    () =>
      rewardRedemptions
        .filter((r) => r.membershipId === membershipId)
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [rewardRedemptions, membershipId]
  );

  const timeline = useMemo(() => {
    if (!membership || !program || !shop) return [];
    const items = [
      {
        id: `ENROLL-${membership.id}`,
        kind: 'enrolled',
        title: `Enrolled in ${program.name}`,
        detail: `Joined loyalty program at ${shop.name}`,
        timestamp: `${membership.enrollmentDate}T09:00:00`,
      },
      ...memStamps.map((t) => ({
        id: t.id,
        kind: 'stamp',
        title: `+${t.stampsIssued} Stamp Issued`,
        detail: `${t.note} • Issued by ${t.issuedBy}`,
        timestamp: t.timestamp,
      })),
      ...memRedemptions.map((r) => ({
        id: r.id,
        kind: 'redemption',
        title: `Reward Redeemed: ${r.rewardName}`,
        detail: `${r.stampsUsed} stamps redeemed • Verified by ${r.verifiedBy}`,
        timestamp: r.timestamp,
      })),
    ];
    items.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    return items;
  }, [membership, program, shop, memStamps, memRedemptions]);

  if (loading) {
    return <PageLoader label="Loading customer membership audit trail..." />;
  }

  if (!membership || !shop || !program || !customer) {
    return (
      <div className="rounded-2xl bg-white border border-gray-200 p-8">
        <EmptyState
          title="Membership record not found"
          description="This customer membership could not be located."
          action={
            <Link
              to={`/shops/${shopId}/programs/${programId}`}
              className="px-4 py-2 rounded-xl bg-[#111317] text-white text-xs font-semibold hover:bg-[#F75D3E]"
            >
              Back to Program
            </Link>
          }
        />
      </div>
    );
  }

  const remainingStamps = Math.max(0, program.requiredStamps - membership.currentStamps);
  const stampSlots = Array.from({ length: program.requiredStamps }, (_, i) => i + 1);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate(`/shops/${shop.id}/programs/${program.id}`)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-gray-600 hover:text-[#111317] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {program.name} Customers
        </button>

        <Link
          to={`/customers/${customer.id}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-gray-200 bg-white text-[#111317] hover:border-[#F75D3E] hover:text-[#F75D3E] transition-colors"
        >
          View Global Customer Profile
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Membership Summary Card */}
      <section className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3.5 sm:p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-5">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-[#111317] text-white font-display font-bold text-base sm:text-lg flex items-center justify-center shrink-0">
              {getInitials(customer.name)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-2xl font-display font-extrabold text-[#111317]">
                  {customer.name}
                </h2>
                <StatusBadge status={membership.rewardStatus} size="sm" />
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] sm:text-xs text-gray-500">
                <span className="inline-flex items-center gap-1 font-medium text-gray-700 tabular-nums">
                  <Phone className="w-3 h-3 text-[#F75D3E]" />
                  {customer.mobile}
                </span>
                <span>•</span>
                <span className="font-mono">{customer.id}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-gray-400" />
                  {formatDate(membership.enrollmentDate)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl bg-[#F8F9FB] border border-gray-200/80 px-3 py-2 sm:px-4 sm:py-3">
            <ShopAvatar name={shop.name} color={shop.logoColor} size="sm" />
            <div>
              <p className="text-xs font-bold text-[#111317]">{shop.name}</p>
              <p className="text-[11px] text-gray-500">
                Program: <span className="font-semibold text-[#F75D3E]">{program.name}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Read-only Monitoring Notice + Metrics */}
        <div className="mt-4 sm:mt-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
          <div className="rounded-xl bg-[#111317] text-white p-3.5">
            <p className="text-[11px] text-gray-400 font-medium">Current Balance</p>
            <p className="mt-1 text-xl font-display font-extrabold tabular-nums">
              {membership.currentStamps}
            </p>
          </div>
          <div className="rounded-xl bg-[#F8F9FB] border border-gray-100 p-3.5">
            <p className="text-[11px] text-gray-500 font-medium">Required Stamps</p>
            <p className="mt-1 text-xl font-display font-extrabold text-[#111317] tabular-nums">
              {program.requiredStamps}
            </p>
          </div>
          <div className="rounded-xl bg-[#FFF1EE] border border-[#F75D3E]/20 p-3.5">
            <p className="text-[11px] text-[#F75D3E] font-semibold">Remaining Stamps</p>
            <p className="mt-1 text-xl font-display font-extrabold text-[#111317] tabular-nums">
              {remainingStamps}
            </p>
          </div>
          <div className="rounded-xl bg-[#F8F9FB] border border-gray-100 p-3.5">
            <p className="text-[11px] text-gray-500 font-medium">Total Visits</p>
            <p className="mt-1 text-xl font-display font-extrabold text-[#111317] tabular-nums">
              {membership.totalVisits}
            </p>
          </div>
          <div className="rounded-xl bg-[#F8F9FB] border border-gray-100 p-3.5">
            <p className="text-[11px] text-gray-500 font-medium">Last Visit</p>
            <p className="mt-1.5 text-sm font-bold text-[#111317] tabular-nums">
              {formatDate(membership.lastVisitDate)}
            </p>
          </div>
          <div className="rounded-xl bg-[#F8F9FB] border border-gray-100 p-3.5">
            <p className="text-[11px] text-gray-500 font-medium">Program Reward</p>
            <p className="mt-1.5 text-xs font-bold text-[#111317] truncate">
              {program.rewardName}
            </p>
          </div>
        </div>
      </section>

      {/* Visual Stamp Card (Read-Only Monitoring) */}
      <section className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-5 sm:p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-base font-display font-bold text-[#111317]">
              Digital Stamp Card Preview
            </h3>
            <p className="text-xs text-gray-500">
              Read-only Super Admin audit view of {customer.name}'s active card
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-100 text-gray-600 text-[11px] font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-[#F75D3E]" />
            Monitoring Only (Shopkeeper Controlled)
          </span>
        </div>

        <ProgressBar current={membership.currentStamps} total={program.requiredStamps} />

        <div className="mt-5 grid grid-cols-5 sm:grid-cols-10 gap-2.5">
          {stampSlots.map((slot) => {
            const filled = slot <= membership.currentStamps;
            return (
              <div
                key={slot}
                className={`h-12 rounded-xl flex flex-col items-center justify-center border transition-all ${
                  filled
                    ? 'bg-[#F75D3E] border-[#F75D3E] text-white shadow-xs animate-stamp-pop'
                    : 'bg-[#F8F9FB] border-dashed border-gray-300 text-gray-400'
                }`}
                style={filled ? { animationDelay: `${slot * 30}ms` } : undefined}
              >
                {filled ? (
                  <Stamp className="w-4 h-4" />
                ) : (
                  <span className="text-xs font-semibold tabular-nums">{slot}</span>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Chronological Activity Timeline + Split Histories */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Chronological Timeline */}
        <div className="lg:col-span-2 rounded-2xl bg-white border border-[#E5E7EB]/90 p-5 sm:p-6 shadow-2xs">
          <h3 className="text-base font-display font-bold text-[#111317]">
            Chronological Activity Timeline
          </h3>
          <p className="text-xs text-gray-500 mt-0.5 mb-5">
            Combined stamp issuance and reward redemption history
          </p>

          <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-px before:bg-gray-200">
            {timeline.map((ev) => {
              const dotCls =
                ev.kind === 'redemption'
                  ? 'bg-emerald-500 ring-emerald-100'
                  : ev.kind === 'stamp'
                  ? 'bg-[#F75D3E] ring-[#FFF1EE]'
                  : 'bg-[#111317] ring-gray-200';
              return (
                <div key={ev.id} className="relative">
                  <span
                    className={`absolute -left-[21px] top-1.5 w-3 h-3 rounded-full ring-4 ${dotCls}`}
                  />
                  <div className="rounded-xl bg-[#F8F9FB] border border-gray-100 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#111317]">{ev.title}</p>
                      <p className="text-xs text-gray-600 mt-0.5">{ev.detail}</p>
                    </div>
                    <span className="text-[11px] font-medium text-gray-400 tabular-nums shrink-0 inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDateTime(ev.timestamp)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Reward Redemption & Stamp Summary */}
        <div className="space-y-5">
          <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-5 shadow-2xs">
            <h3 className="text-sm font-display font-bold text-[#111317] flex items-center gap-2">
              <Gift className="w-4 h-4 text-[#F75D3E]" />
              Reward Redemption History ({memRedemptions.length})
            </h3>
            {memRedemptions.length === 0 ? (
              <p className="mt-3 text-xs text-gray-500">
                No rewards have been redeemed in this membership yet.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {memRedemptions.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-emerald-900 inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        {r.rewardName}
                      </span>
                      <span className="font-mono text-[10px] text-emerald-700">{r.id}</span>
                    </div>
                    <p className="text-[11px] text-emerald-700 mt-1">
                      {r.stampsUsed} stamps used • {formatDateTime(r.timestamp)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-5 shadow-2xs">
            <h3 className="text-sm font-display font-bold text-[#111317] flex items-center gap-2">
              <Stamp className="w-4 h-4 text-[#F75D3E]" />
              Recent Stamp Transactions ({memStamps.length})
            </h3>
            <div className="mt-3 space-y-2 max-h-64 overflow-y-auto pr-1">
              {memStamps.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#F8F9FB] px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#111317] truncate">{t.note}</p>
                    <p className="text-[10px] text-gray-400">{formatDateTime(t.timestamp)}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-[#FFF1EE] text-[#F75D3E] font-bold shrink-0">
                    +{t.stampsIssued}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
