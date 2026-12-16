import React, { useMemo, useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users,
  Award,
  Stamp,
  Clock,
  Sparkles,
  Gift,
  ArrowRight,
  UserPlus,
  CheckCircle2,
  Check,
  X,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { StatCard, StatusBadge, ProgressBar, PageLoader } from '../../components/ui';
import {
  addDays,
  formatDateTime,
  formatNumber,
  getInitials,
  getLocalTodayDateStr,
} from '../../utils/formatters';

export function ShopkeeperDashboardPage() {
  const navigate = useNavigate();
  const {
    activeShopId,
    shopMap,
    programs,
    memberships,
    customerMap,
    stampTransactions,
    rewardRedemptions,
    stampRequests,
    rewardRequests,
    programStatsMap,
    approveStampRequest,
    rejectStampRequest,
  } = useAdmin();

  const [loading, setLoading] = useState(true);
  const [chartRange, setChartRange] = useState('7d');
  const [hoveredChartIdx, setHoveredChartIdx] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 160);
    return () => clearTimeout(t);
  }, [activeShopId]);

  const shop = shopMap[activeShopId];

  const shopData = useMemo(() => {
    const shopPrograms = programs.filter((p) => p.shopId === activeShopId);
    const shopMemberships = memberships.filter((m) => m.shopId === activeShopId);
    const uniqueCustomers = new Set(shopMemberships.map((m) => m.customerId));
    const shopStamps = stampTransactions.filter((t) => t.shopId === activeShopId);
    const shopRedemptions = rewardRedemptions.filter((r) => r.shopId === activeShopId);
    const shopStampReqs = stampRequests.filter((r) => r.shopId === activeShopId);
    const shopRewardReqs = rewardRequests.filter((r) => r.shopId === activeShopId);

    const pendingStampRequests = shopStampReqs
      .filter((r) => r.status === 'Pending')
      .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));
    const pendingStamps = pendingStampRequests.length;
    const rewardsAvailable = shopMemberships.filter((m) => m.rewardStatus === 'Reward Ready').length;
    const totalStampsIssued = shopStamps.reduce((s, t) => s + t.stampsIssued, 0);

    // Recent Activity for this shop only
    const events = [];
    shopMemberships.forEach((m) => {
      const cust = customerMap[m.customerId];
      const prog = shopPrograms.find((p) => p.id === m.programId);
      events.push({
        id: `JOIN-${m.id}`,
        type: 'joined',
        title: 'New customer joined',
        description: `${cust?.name || 'Customer'} joined ${prog?.name || 'Program'}`,
        timestamp: `${m.enrollmentDate}T10:00:00`,
      });
      if (m.rewardStatus === 'Reward Ready') {
        events.push({
          id: `EARN-${m.id}`,
          type: 'earned',
          title: 'Reward earned',
          description: `${cust?.name || 'Customer'} unlocked "${prog?.rewardTitle || prog?.rewardName}"`,
          timestamp: `${m.lastVisitDate}T14:00:00`,
        });
      }
    });

    shopStampReqs.forEach((r) => {
      const cust = customerMap[r.customerId];
      const prog = shopPrograms.find((p) => p.id === r.programId);
      events.push({
        id: `REQ-${r.id}`,
        type: 'request',
        title: `Stamp request (${r.status})`,
        description: `${cust?.name || 'Customer'} requested +${r.stampsRequested} stamp on ${prog?.name || 'Program'}`,
        timestamp: r.requestedAt,
      });
    });

    shopStamps.slice(0, 10).forEach((t) => {
      const cust = customerMap[t.customerId];
      const prog = shopPrograms.find((p) => p.id === t.programId);
      events.push({
        id: t.id,
        type: 'stamp',
        title: 'Stamp issued',
        description: `${cust?.name || 'Customer'} received +${t.stampsIssued} stamp (${prog?.name || 'Program'})`,
        timestamp: t.timestamp,
      });
    });

    shopRedemptions.slice(0, 8).forEach((r) => {
      const cust = customerMap[r.customerId];
      events.push({
        id: r.id,
        type: 'redeemed',
        title: 'Reward redeemed',
        description: `${cust?.name || 'Customer'} redeemed "${r.rewardName}"`,
        timestamp: r.timestamp,
      });
    });

    events.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    const recentMemberships = [...shopMemberships]
      .sort((a, b) => b.lastVisitDate.localeCompare(a.lastVisitDate))
      .slice(0, 5);

    return {
      shopPrograms,
      shopMemberships,
      uniqueCustomerCount: uniqueCustomers.size,
      activeProgramsCount: shopPrograms.filter((p) => p.status === 'Active').length,
      totalStampsIssued,
      pendingStamps,
      pendingStampRequests,
      pendingRewards: shopRewardReqs.filter((r) => r.status === 'Pending').length,
      rewardsAvailable,
      totalRewardsRedeemed: shopRedemptions.length,
      shopStamps,
      shopRedemptions,
      events: events.slice(0, 8),
      recentMemberships,
    };
  }, [
    activeShopId,
    programs,
    memberships,
    customerMap,
    stampTransactions,
    rewardRedemptions,
    stampRequests,
    rewardRequests,
  ]);

  const chartBuckets = useMemo(() => {
    const todayStr = getLocalTodayDateStr();
    const txDate = (item) => String(item?.date || item?.timestamp || '').slice(0, 10);

    if (chartRange === '7d') {
      const arr = [];
      for (let i = 6; i >= 0; i--) {
        const d = addDays(todayStr, -i);
        const dt = new Date(`${d}T00:00:00`);
        const stamps = shopData.shopStamps
          .filter((t) => txDate(t) === d)
          .reduce((s, t) => s + (Number(t.stampsIssued) || 1), 0);
        const redemptions = shopData.shopRedemptions.filter((r) => txDate(r) === d).length;
        arr.push({
          key: d,
          label: dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
          stamps,
          redemptions,
        });
      }
      return arr;
    }

    // 30d in 6 buckets of 5 days each
    const arr = [];
    for (let b = 5; b >= 0; b--) {
      const end = addDays(todayStr, -b * 5);
      const start = addDays(end, -4);
      const dtEnd = new Date(`${end}T00:00:00`);
      const stamps = shopData.shopStamps
        .filter((t) => {
          const d = txDate(t);
          return d >= start && d <= end;
        })
        .reduce((s, t) => s + (Number(t.stampsIssued) || 1), 0);
      const redemptions = shopData.shopRedemptions.filter((r) => {
        const d = txDate(r);
        return d >= start && d <= end;
      }).length;
      arr.push({
        key: `${start}_${end}`,
        label: dtEnd.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        stamps,
        redemptions,
      });
    }
    return arr;
  }, [chartRange, shopData.shopStamps, shopData.shopRedemptions]);

  const maxChartVal = useMemo(() => {
    const m = Math.max(2, ...chartBuckets.map((b) => Math.max(b.stamps, b.redemptions)));
    return Math.ceil(m * 1.2);
  }, [chartBuckets]);

  const totalChartStamps = chartBuckets.reduce((s, b) => s + b.stamps, 0);
  const totalChartRedemptions = chartBuckets.reduce((s, b) => s + b.redemptions, 0);

  if (loading) {
    return <PageLoader label="Loading your shop dashboard..." />;
  }

  const iconMap = {
    joined: { icon: UserPlus, cls: 'bg-blue-50 text-blue-600' },
    stamp: { icon: Stamp, cls: 'bg-[#FFF1EE] text-[#F75D3E]' },
    request: { icon: Clock, cls: 'bg-amber-50 text-amber-600' },
    earned: { icon: Sparkles, cls: 'bg-emerald-50 text-emerald-600' },
    redeemed: { icon: CheckCircle2, cls: 'bg-emerald-50 text-emerald-600' },
  };

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-in">
      {/* Welcome Banner */}
      <div className="rounded-2xl bg-[#111317] text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#F75D3E]">
            {shop?.name} • Merchant Console
          </p>
          <h2 className="mt-0.5 text-lg sm:text-2xl font-display font-extrabold">
            Welcome back, {shop?.ownerName}
          </h2>
          <p className="mt-0.5 text-[11px] sm:text-xs text-gray-300">
            <span className="font-bold text-white">{shopData.pendingStamps} stamp request(s)</span>{' '}
            and{' '}
            <span className="font-bold text-white">{shopData.pendingRewards} reward request(s)</span>{' '}
            awaiting counter approval.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/shopkeeper/stamp-requests"
            className="text-center px-3 sm:px-4 py-2 rounded-xl bg-[#F75D3E] hover:bg-[#E5492B] text-white text-xs font-semibold transition-colors"
          >
            Stamp Requests
          </Link>
          <Link
            to="/shopkeeper/qr-code"
            className="text-center px-3 sm:px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors"
          >
            View Shop QR
          </Link>
        </div>
      </div>

      {/* 6 Statistics Cards (2-column pairs on mobile) */}
      <section className="grid grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-4">
        <StatCard
          compact
          title="Total Customers"
          value={formatNumber(shopData.uniqueCustomerCount)}
          icon={Users}
          subtext={<span className="truncate">Enrolled at {shop?.name}</span>}
        />
        <StatCard
          compact
          title="Active Programs"
          value={formatNumber(shopData.activeProgramsCount)}
          icon={Award}
          subtext={<span>Of {shopData.shopPrograms.length} total</span>}
        />
        <StatCard
          compact
          title="Stamps Issued"
          value={formatNumber(shopData.totalStampsIssued)}
          icon={Stamp}
          accent
          subtext={<span>Verified stamps</span>}
        />
        <StatCard
          compact
          title="Pending Stamps"
          value={formatNumber(shopData.pendingStamps)}
          icon={Clock}
          subtext={
            <Link
              to="/shopkeeper/stamp-requests"
              className="text-[#F75D3E] font-semibold hover:underline"
            >
              Approve queue →
            </Link>
          }
        />
        <StatCard
          compact
          title="Rewards Ready"
          value={formatNumber(shopData.rewardsAvailable)}
          icon={Sparkles}
          subtext={<span>Ready to redeem</span>}
        />
        <StatCard
          compact
          title="Redeemed"
          value={formatNumber(shopData.totalRewardsRedeemed)}
          icon={Gift}
          subtext={<span>Completed rewards</span>}
        />
      </section>

      {/* Pending Stamp Requests Quick Approval Queue */}
      {shopData.pendingStampRequests.length > 0 && (
        <section className="rounded-2xl bg-white border border-[#F75D3E]/30 shadow-2xs overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-4 bg-[#FFF1EE]/60 border-b border-[#F75D3E]/15">
            <div className="flex items-center gap-2.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F75D3E] animate-pulse" />
              <div>
                <h3 className="text-sm font-display font-bold text-[#111317]">
                  Incoming Stamp Requests ({shopData.pendingStampRequests.length})
                </h3>
                <p className="text-[11px] text-gray-600">
                  Customers at your counter requesting a stamp — click Approve to add +1 stamp to their card
                </p>
              </div>
            </div>
            <Link
              to="/shopkeeper/stamp-requests"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#F75D3E] hover:text-[#E5492B]"
            >
              View All Requests
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-gray-100">
            {shopData.pendingStampRequests.slice(0, 5).map((req) => {
              const cust = customerMap[req.customerId];
              const prog = shopData.shopPrograms.find((p) => p.id === req.programId);
              const mem = shopData.shopMemberships.find((m) => m.id === req.membershipId);
              return (
                <div
                  key={req.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8F9FB]/80"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#FFF1EE] text-[#F75D3E] text-xs font-bold flex items-center justify-center shrink-0">
                      {getInitials(cust?.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#111317] truncate">
                        {cust?.name}{' '}
                        <span className="text-xs font-normal text-gray-500 tabular-nums">
                          ({cust?.mobile})
                        </span>
                      </p>
                      <p className="text-xs text-gray-600 truncate">
                        Program: <strong className="text-[#111317]">{prog?.name}</strong> •{' '}
                        <span className="tabular-nums">
                          {mem?.currentStamps ?? 0}/{prog?.requiredStamps ?? 10} stamps
                        </span>{' '}
                        • {req.note}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => approveStampRequest(req.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer transition-colors"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve (+1 Stamp)
                    </button>
                    <button
                      type="button"
                      onClick={() => rejectStampRequest(req.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 cursor-pointer transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Chart + Recent Activity */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-5">
        <div className="xl:col-span-2 rounded-2xl bg-white border border-[#E5E7EB]/90 p-4 sm:p-5 shadow-2xs flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3.5">
            <div>
              <h3 className="text-sm sm:text-base font-display font-bold text-[#111317]">
                Stamps & Rewards Activity
              </h3>
              <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">
                {totalChartStamps} stamps issued, {totalChartRedemptions} redeemed in period
              </p>
            </div>
            <div className="inline-flex self-start sm:self-auto p-1 rounded-xl bg-[#F8F9FB] border border-gray-200">
              {[
                { k: '7d', l: 'Last 7 Days' },
                { k: '30d', l: 'Last 30 Days' },
              ].map((r) => (
                <button
                  key={r.k}
                  type="button"
                  onClick={() => {
                    setChartRange(r.k);
                    setHoveredChartIdx(null);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                    chartRange === r.k
                      ? 'bg-[#111317] text-white'
                      : 'text-gray-600 hover:text-[#111317]'
                  }`}
                >
                  {r.l}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4 mb-2.5 text-[11px] font-medium text-gray-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#F75D3E]" />
              Stamps Issued
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-[#111317]" />
              Rewards Redeemed
            </span>
          </div>

          {(() => {
            const width = 560;
            const height = 200;
            const padLeft = 32;
            const padRight = 14;
            const padTop = 20;
            const padBottom = 30;
            const plotW = width - padLeft - padRight;
            const plotH = height - padTop - padBottom;
            const groupW = plotW / Math.max(1, chartBuckets.length);
            const barW = Math.min(18, Math.max(9, groupW * 0.28));
            const yTicks = [0, Math.round(maxChartVal / 2), maxChartVal];

            return (
              <div className="relative w-full">
                <svg
                  viewBox={`0 0 ${width} ${height}`}
                  className="w-full h-auto select-none"
                  role="img"
                  aria-label="Stamps issued and rewards redeemed chart"
                >
                  {yTicks.map((tick) => {
                    const y = padTop + plotH - (tick / maxChartVal) * plotH;
                    return (
                      <g key={tick}>
                        <line
                          x1={padLeft}
                          y1={y}
                          x2={width - padRight}
                          y2={y}
                          stroke="#F1F3F6"
                          strokeWidth="1.2"
                        />
                        <text
                          x={padLeft - 7}
                          y={y + 3.5}
                          textAnchor="end"
                          className="fill-gray-400 text-[10px] font-medium tabular-nums"
                        >
                          {tick}
                        </text>
                      </g>
                    );
                  })}

                  {chartBuckets.map((b, idx) => {
                    const centerX = padLeft + idx * groupW + groupW / 2;
                    const stampH = (b.stamps / maxChartVal) * plotH;
                    const redH = (b.redemptions / maxChartVal) * plotH;
                    const stampY = padTop + plotH - stampH;
                    const redY = padTop + plotH - redH;
                    const isHovered = hoveredChartIdx === idx;

                    return (
                      <g
                        key={b.key}
                        onMouseEnter={() => setHoveredChartIdx(idx)}
                        onMouseLeave={() => setHoveredChartIdx(null)}
                        onClick={() =>
                          setHoveredChartIdx(hoveredChartIdx === idx ? null : idx)
                        }
                        className="cursor-pointer"
                      >
                        <rect
                          x={padLeft + idx * groupW + 2}
                          y={padTop}
                          width={Math.max(10, groupW - 4)}
                          height={plotH}
                          rx="6"
                          fill={isHovered ? '#F8F9FB' : 'transparent'}
                        />

                        <rect
                          x={centerX - barW - 2}
                          y={b.stamps > 0 ? stampY : padTop + plotH - 2}
                          width={barW}
                          height={b.stamps > 0 ? Math.max(4, stampH) : 2}
                          rx="4"
                          fill={isHovered ? '#E5492B' : '#F75D3E'}
                        />
                        {b.stamps > 0 && (
                          <text
                            x={centerX - barW / 2 - 2}
                            y={Math.max(11, stampY - 4)}
                            textAnchor="middle"
                            className="fill-[#F75D3E] text-[9.5px] font-bold tabular-nums"
                          >
                            {b.stamps}
                          </text>
                        )}

                        <rect
                          x={centerX + 2}
                          y={b.redemptions > 0 ? redY : padTop + plotH - 2}
                          width={barW}
                          height={b.redemptions > 0 ? Math.max(4, redH) : 2}
                          rx="4"
                          fill={isHovered ? '#2A2F3B' : '#111317'}
                        />
                        {b.redemptions > 0 && (
                          <text
                            x={centerX + barW / 2 + 2}
                            y={Math.max(11, redY - 4)}
                            textAnchor="middle"
                            className="fill-[#111317] text-[9.5px] font-bold tabular-nums"
                          >
                            {b.redemptions}
                          </text>
                        )}

                        <text
                          x={centerX}
                          y={height - 8}
                          textAnchor="middle"
                          className={`text-[10px] font-medium ${
                            isHovered ? 'fill-[#111317] font-semibold' : 'fill-gray-500'
                          }`}
                        >
                          {b.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                {hoveredChartIdx !== null && chartBuckets[hoveredChartIdx] && (
                  <div className="pointer-events-none absolute top-1 right-2 rounded-xl bg-[#111317] text-white px-3 py-2 shadow-lg text-[11px] border border-white/10">
                    <p className="font-semibold text-gray-200 mb-0.5">
                      {chartBuckets[hoveredChartIdx].label}
                    </p>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#F75D3E]">Stamps:</span>
                      <span className="font-bold tabular-nums">
                        {chartBuckets[hoveredChartIdx].stamps}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-gray-300">Redeemed:</span>
                      <span className="font-bold tabular-nums">
                        {chartBuckets[hoveredChartIdx].redemptions}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Recent Activity */}
        <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-4 sm:p-5 shadow-2xs flex flex-col">
          <h3 className="text-sm sm:text-base font-display font-bold text-[#111317]">Recent Activity</h3>
          <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5 mb-3">Latest events in {shop?.name}</p>
          <div className="space-y-2 overflow-y-auto max-h-[240px] pr-1">
            {shopData.events.length === 0 ? (
              <p className="text-xs text-gray-400 py-8 text-center">No recent activity yet.</p>
            ) : (
              shopData.events.map((ev) => {
                const meta = iconMap[ev.type] || iconMap.stamp;
                const Icon = meta.icon;
                return (
                  <div
                    key={ev.id}
                    className="flex items-start gap-2.5 p-2 rounded-xl bg-[#F8F9FB] border border-gray-100"
                  >
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${meta.cls}`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-[#111317]">{ev.title}</p>
                      <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-2">{ev.description}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        {formatDateTime(ev.timestamp)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Program Performance + Recent Customers (Compact UI) */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
        {/* Program Performance */}
        <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 shadow-2xs overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2.5 sm:px-4 sm:py-3 border-b border-gray-100">
            <div>
              <h3 className="text-xs sm:text-sm font-display font-bold text-[#111317]">
                Program Performance
              </h3>
              <p className="text-[10px] sm:text-[11px] text-gray-500">
                Metrics across your loyalty cards
              </p>
            </div>
            <Link
              to="/shopkeeper/programs"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F75D3E] hover:text-[#E5492B]"
            >
              Manage
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {shopData.shopPrograms.length === 0 ? (
            <p className="text-xs text-gray-400 py-6 text-center">No loyalty programs yet.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              <div className="grid grid-cols-12 gap-2 px-3.5 sm:px-4 py-1.5 bg-gray-50/80 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                <div className="col-span-6">Program</div>
                <div className="col-span-2 text-center">Users</div>
                <div className="col-span-2 text-center">Stamps</div>
                <div className="col-span-2 text-center">Redeem</div>
              </div>
              {shopData.shopPrograms.map((p) => {
                const ps = programStatsMap[p.id] || {};
                return (
                  <div
                    key={p.id}
                    className="grid grid-cols-12 gap-2 items-center px-3.5 sm:px-4 py-2 hover:bg-[#F8F9FB]/80 text-[11px]"
                  >
                    <div className="col-span-6 min-w-0">
                      <p className="font-semibold text-[#111317] text-xs truncate">{p.name}</p>
                      <p className="text-[10px] text-gray-500 truncate">
                        {p.rewardTitle || p.rewardName}
                      </p>
                    </div>
                    <div className="col-span-2 text-center font-semibold text-[#111317] tabular-nums">
                      {ps.totalEnrolled ?? 0}
                    </div>
                    <div className="col-span-2 text-center font-semibold text-[#F75D3E] tabular-nums">
                      {formatNumber(ps.totalStampsIssued ?? 0)}
                    </div>
                    <div className="col-span-2 text-center font-semibold text-[#111317] tabular-nums">
                      {ps.totalRewardsRedeemed ?? 0}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Customers */}
        <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 shadow-2xs overflow-hidden">
          <div className="flex items-center justify-between px-3.5 py-2.5 sm:px-4 sm:py-3 border-b border-gray-100">
            <div>
              <h3 className="text-xs sm:text-sm font-display font-bold text-[#111317]">
                Recent Customers
              </h3>
              <p className="text-[10px] sm:text-[11px] text-gray-500">Latest active memberships</p>
            </div>
            <Link
              to="/shopkeeper/customers"
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F75D3E] hover:text-[#E5492B]"
            >
              All
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {shopData.recentMemberships.length === 0 ? (
            <p className="text-xs text-gray-400 py-6 text-center">No enrolled customers yet.</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {shopData.recentMemberships.map((m) => {
                const cust = customerMap[m.customerId];
                const prog = shopData.shopPrograms.find((p) => p.id === m.programId);
                return (
                  <div
                    key={m.id}
                    onClick={() => navigate(`/shopkeeper/customers/${m.customerId}`)}
                    className="flex items-center justify-between gap-2.5 px-3.5 sm:px-4 py-2 hover:bg-[#F8F9FB]/80 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <div className="w-6 h-6 rounded-md bg-[#FFF1EE] text-[#F75D3E] text-[10px] font-bold flex items-center justify-center shrink-0">
                        {getInitials(cust?.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[#111317] truncate">
                          {cust?.name}
                        </p>
                        <p className="text-[10px] text-gray-500 truncate tabular-nums">
                          {cust?.mobile} • {prog?.name}
                        </p>
                      </div>
                    </div>

                    <div className="w-20 sm:w-24 shrink-0">
                      <ProgressBar
                        size="sm"
                        current={m.currentStamps}
                        total={prog?.requiredStamps || 10}
                      />
                    </div>

                    <div className="shrink-0">
                      <StatusBadge status={m.rewardStatus} size="sm" />
                    </div>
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
