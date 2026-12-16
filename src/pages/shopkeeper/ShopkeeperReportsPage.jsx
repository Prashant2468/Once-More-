import React, { useMemo, useState, useEffect } from 'react';
import { Users, UserPlus, Stamp, Sparkles, Gift } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { StatCard, ProgressBar, PageLoader } from '../../components/ui';
import { formatNumber, isWithinDays, REFERENCE_TODAY } from '../../utils/formatters';

const DATE_RANGES = [
  { key: '7d', label: 'Last 7 Days', days: 7 },
  { key: '30d', label: 'Last 30 Days', days: 30 },
  { key: '90d', label: 'Last 90 Days', days: 90 },
  { key: 'year', label: 'This Year', days: 365 },
];

export function ShopkeeperReportsPage() {
  const {
    activeShopId,
    shopMap,
    programs,
    memberships,
    customerMap,
    stampTransactions,
    rewardRedemptions,
  } = useAdmin();

  const [loading, setLoading] = useState(true);
  const [rangeKey, setRangeKey] = useState('30d');

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 150);
    return () => clearTimeout(t);
  }, [activeShopId]);

  const shop = shopMap[activeShopId];
  const selectedRange = DATE_RANGES.find((r) => r.key === rangeKey) || DATE_RANGES[1];

  const report = useMemo(() => {
    const shopPrograms = programs.filter((p) => p.shopId === activeShopId);
    const shopMemberships = memberships.filter((m) => m.shopId === activeShopId);
    const totalCustomers = new Set(shopMemberships.map((m) => m.customerId)).size;

    const inPeriod = (d) =>
      rangeKey === 'year'
        ? d?.startsWith(REFERENCE_TODAY.slice(0, 4))
        : isWithinDays(d, selectedRange.days);

    const newMembershipsInPeriod = shopMemberships.filter((m) => inPeriod(m.enrollmentDate));
    const newCustomers = new Set(newMembershipsInPeriod.map((m) => m.customerId)).size;

    const stampsInPeriod = stampTransactions.filter(
      (t) => t.shopId === activeShopId && inPeriod(t.date)
    );
    const totalStampsIssued = stampsInPeriod.reduce((s, t) => s + t.stampsIssued, 0);

    const redemptionsInPeriod = rewardRedemptions.filter(
      (r) => r.shopId === activeShopId && inPeriod(r.date)
    );
    const totalRewardsRedeemed = redemptionsInPeriod.length;
    const readyRewards = shopMemberships.filter((m) => m.rewardStatus === 'Reward Ready').length;
    const totalRewardsEarned = totalRewardsRedeemed + readyRewards;

    const programBreakdown = shopPrograms.map((p) => {
      const pMems = shopMemberships.filter((m) => m.programId === p.id);
      const pStamps = stampTransactions
        .filter((t) => t.programId === p.id && inPeriod(t.date))
        .reduce((s, t) => s + t.stampsIssued, 0);
      const pReds = rewardRedemptions.filter(
        (r) => r.programId === p.id && inPeriod(r.date)
      ).length;
      return {
        program: p,
        enrolled: pMems.length,
        stamps: pStamps,
        redeemed: pReds,
      };
    });

    // Customer participation summary (by customer within this shop)
    const custAgg = {};
    shopMemberships.forEach((m) => {
      if (!custAgg[m.customerId]) {
        custAgg[m.customerId] = {
          customer: customerMap[m.customerId],
          programsCount: 0,
          totalVisits: 0,
          activeStamps: 0,
        };
      }
      custAgg[m.customerId].programsCount += 1;
      custAgg[m.customerId].totalVisits += m.totalVisits;
      custAgg[m.customerId].activeStamps += m.currentStamps;
    });

    const topParticipants = Object.values(custAgg)
      .sort((a, b) => b.totalVisits - a.totalVisits)
      .slice(0, 6);

    return {
      totalCustomers,
      newCustomers,
      totalStampsIssued,
      totalRewardsEarned,
      totalRewardsRedeemed,
      programBreakdown,
      topParticipants,
    };
  }, [
    activeShopId,
    programs,
    memberships,
    customerMap,
    stampTransactions,
    rewardRedemptions,
    rangeKey,
    selectedRange.days,
  ]);

  if (loading) {
    return <PageLoader label="Generating shop analytics report..." />;
  }

  const maxProgStamps = Math.max(1, ...report.programBreakdown.map((x) => x.stamps));

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-display font-bold text-[#111317]">
            {shop?.name} — Reports
          </h2>
          <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">
            Customer growth, stamp issuance, and program participation.
          </p>
        </div>

        <div className="inline-flex flex-wrap p-1 rounded-xl bg-white border border-gray-200 shadow-2xs self-start sm:self-auto">
          {DATE_RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRangeKey(r.key)}
              className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold cursor-pointer transition-colors ${
                rangeKey === r.key
                  ? 'bg-[#111317] text-white'
                  : 'text-gray-600 hover:text-[#111317]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards (2-col pairs on mobile) */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-4">
        <StatCard
          compact
          title="Total Customers"
          value={formatNumber(report.totalCustomers)}
          icon={Users}
        />
        <StatCard
          compact
          title="New Customers"
          value={formatNumber(report.newCustomers)}
          icon={UserPlus}
          subtext={<span>{selectedRange.label}</span>}
        />
        <StatCard
          compact
          title="Stamps Issued"
          value={formatNumber(report.totalStampsIssued)}
          icon={Stamp}
          accent
          subtext={<span>{selectedRange.label}</span>}
        />
        <StatCard
          compact
          title="Rewards Earned"
          value={formatNumber(report.totalRewardsEarned)}
          icon={Sparkles}
        />
        <div className="col-span-2 lg:col-span-1">
          <StatCard
            compact
            title="Redeemed"
            value={formatNumber(report.totalRewardsRedeemed)}
            icon={Gift}
          />
        </div>
      </section>

      {/* Program Performance Chart + Customer Participation */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3.5 sm:p-5 shadow-2xs space-y-3">
          <div>
            <h3 className="text-sm sm:text-base font-display font-bold text-[#111317]">
              Loyalty Program Performance
            </h3>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Stamps &amp; redemptions ({selectedRange.label})
            </p>
          </div>

          <div className="space-y-2.5">
            {report.programBreakdown.map((item) => (
              <div
                key={item.program.id}
                className="rounded-xl bg-[#F8F9FB] border border-gray-100 p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#111317] truncate">{item.program.name}</p>
                    <p className="text-[10px] text-gray-500">
                      {item.enrolled} enrolled • {item.redeemed} redeemed
                    </p>
                  </div>
                  <span className="text-xs font-display font-extrabold text-[#F75D3E] tabular-nums shrink-0">
                    {item.stamps} stamps
                  </span>
                </div>
                <ProgressBar size="sm" current={item.stamps} total={maxProgStamps} showLabel={false} />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3.5 sm:p-5 shadow-2xs space-y-3">
          <div>
            <h3 className="text-sm sm:text-base font-display font-bold text-[#111317]">
              Top Customer Participation
            </h3>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Most frequent visitors at {shop?.name}
            </p>
          </div>

          <div className="divide-y divide-gray-100">
            {report.topParticipants.map((p, i) => (
              <div key={p.customer?.id || i} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#111317] truncate">{p.customer?.name}</p>
                  <p className="text-[10px] text-gray-500 tabular-nums truncate">
                    {p.customer?.mobile} • {p.programsCount} program(s)
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-[#111317] tabular-nums">
                    {p.totalVisits} visits
                  </p>
                  <p className="text-[10px] text-[#F75D3E] font-semibold tabular-nums">
                    {p.activeStamps} stamps
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
