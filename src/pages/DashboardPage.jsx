import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Store,
  Users,
  Award,
  Stamp,
  Gift,
  Layers,
  ArrowRight,
  UserPlus,
  Sparkles,
  CheckCircle2,
  PlusCircle,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { StatCard, StatusBadge, ShopAvatar, PageLoader } from '../components/ui';
import { PlatformOverviewChart } from '../components/PlatformOverviewChart';
import { formatDate, formatDateTime, formatNumber, getInitials } from '../utils/formatters';

export function DashboardPage() {
  const navigate = useNavigate();
  const {
    shops,
    customers,
    platformStats,
    shopStatsMap,
    customerStatsMap,
    activityFeed,
  } = useAdmin();

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 180);
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return <PageLoader label="Loading Once More platform metrics..." />;
  }

  const recentShops = [...shops]
    .sort((a, b) => b.registrationDate.localeCompare(a.registrationDate))
    .slice(0, 5);

  const recentCustomers = [...customers]
    .sort((a, b) => b.registrationDate.localeCompare(a.registrationDate))
    .slice(0, 5);

  const activityMeta = {
    shop_registered: { icon: Store, bg: 'bg-[#111317]', text: 'text-white' },
    customer_registered: { icon: UserPlus, bg: 'bg-blue-50', text: 'text-blue-600' },
    program_created: { icon: PlusCircle, bg: 'bg-amber-50', text: 'text-amber-600' },
    program_activated: { icon: Sparkles, bg: 'bg-emerald-50', text: 'text-emerald-600' },
    stamp_issued: { icon: Stamp, bg: 'bg-[#FFF1EE]', text: 'text-[#F75D3E]' },
    reward_redeemed: { icon: CheckCircle2, bg: 'bg-emerald-50', text: 'text-emerald-600' },
  };

  return (
    <div className="space-y-4 sm:space-y-6 animate-fade-in">
      {/* 6 Core Statistics Cards (2-col pairs on mobile) */}
      <section aria-label="Platform Statistics" className="grid grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-5">
        <StatCard
          title="Total Shops"
          value={formatNumber(platformStats.totalShops)}
          icon={Store}
          accent
          delay={0}
          subtext={
            <>
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                {platformStats.activeShops} Active
              </span>
              <span className="text-gray-500">•</span>
              <span className="text-gray-300">
                {platformStats.inactiveShops + platformStats.suspendedShops} Inactive / Suspended
              </span>
            </>
          }
        />

        <StatCard
          title="Total Customers"
          value={formatNumber(platformStats.totalCustomers)}
          icon={Users}
          delay={40}
          subtext={
            <>
              <span className="text-[#F75D3E] font-semibold">
                +{platformStats.newCustomersThisMonth} new
              </span>
              <span>registered this month</span>
            </>
          }
        />

        <StatCard
          title="Total Loyalty Programs"
          value={formatNumber(platformStats.totalPrograms)}
          icon={Award}
          delay={80}
          subtext={
            <>
              <span className="text-emerald-600 font-semibold">
                {platformStats.activePrograms} active
              </span>
              <span>programs running</span>
            </>
          }
        />

        <StatCard
          title="Total Stamps Issued"
          value={formatNumber(platformStats.totalStampsIssued)}
          icon={Stamp}
          delay={120}
          subtext={
            <>
              <span className="text-[#F75D3E] font-semibold">
                +{platformStats.stampsIssuedToday} today
              </span>
              <span>across all active shops</span>
            </>
          }
        />

        <StatCard
          title="Total Rewards Redeemed"
          value={formatNumber(platformStats.totalRewardsRedeemed)}
          icon={Gift}
          delay={160}
          subtext={<span>Completed customer reward redemptions</span>}
        />

        <StatCard
          title="Active Memberships"
          value={formatNumber(platformStats.activeMemberships)}
          icon={Layers}
          delay={200}
          subtext={<span>Active customer-program enrollments</span>}
        />
      </section>

      {/* Chart + Recent Activity */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2">
          <PlatformOverviewChart shops={shops} customers={customers} />
        </div>

        {/* Recent Platform Activity Feed */}
        <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-5 sm:p-6 shadow-2xs flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-display font-bold text-[#111317]">
                Recent Platform Activity
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">Live chronological events</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-[#FFF1EE] text-[#F75D3E] text-[11px] font-semibold">
              Latest
            </span>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto max-h-[310px] pr-1">
            {activityFeed.slice(0, 8).map((ev) => {
              const meta = activityMeta[ev.type] || activityMeta.stamp_issued;
              const Icon = meta.icon;
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => ev.link && navigate(ev.link)}
                  className="w-full text-left flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#F8F9FB] transition-colors cursor-pointer group"
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${meta.bg} ${meta.text}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#111317] group-hover:text-[#F75D3E] transition-colors truncate">
                        {ev.title}
                      </p>
                      <span className="text-[10px] text-gray-400 shrink-0 tabular-nums">
                        {formatDate(ev.date)}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{ev.description}</p>
                    <p className="text-[10px] text-gray-400 mt-1">{formatDateTime(ev.timestamp)}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Recent Registered Shops */}
      <section className="rounded-2xl bg-white border border-[#E5E7EB]/90 shadow-2xs overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-3.5 sm:px-5 py-3 sm:py-4 border-b border-gray-100">
          <div>
            <h2 className="text-sm sm:text-base font-display font-bold text-[#111317]">
              Recent Registered Shops
            </h2>
            <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">
              Latest businesses onboarded onto Once More
            </p>
          </div>
          <Link
            to="/shops"
            className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-[#F75D3E] hover:text-[#E5492B] transition-colors shrink-0"
          >
            View All
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Mobile Compact Cards */}
        <div className="md:hidden divide-y divide-gray-100">
          {recentShops.map((shop) => {
            const stats = shopStatsMap[shop.id] || {};
            return (
              <div key={shop.id} className="p-3 space-y-2 hover:bg-[#F8F9FB]/80">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <ShopAvatar name={shop.name} color={shop.logoColor} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111317] truncate">{shop.name}</p>
                      <p className="text-[10px] text-gray-500 truncate">
                        {shop.ownerName} • {shop.category}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={shop.status} size="sm" />
                </div>
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-gray-100 text-[10px] text-gray-500">
                  <span>
                    <strong className="text-[#111317]">{stats.totalPrograms ?? 0}</strong> prog •{' '}
                    <strong className="text-[#111317]">{stats.totalUniqueCustomers ?? 0}</strong> cust •{' '}
                    {formatDate(shop.registrationDate)}
                  </span>
                  <Link
                    to={`/shops/${shop.id}`}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-[#111317] text-white hover:bg-[#F75D3E] shrink-0"
                  >
                    View
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-100 text-[10.5px] font-semibold uppercase tracking-wider text-gray-500">
                <th className="py-2.5 px-4">Shop Name</th>
                <th className="py-2.5 px-3">Owner Name</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Registration Date</th>
                <th className="py-2.5 px-3 text-center">Programs</th>
                <th className="py-2.5 px-3 text-center">Customers</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {recentShops.map((shop) => {
                const stats = shopStatsMap[shop.id] || {};
                return (
                  <tr
                    key={shop.id}
                    className="hover:bg-[#F8F9FB]/80 transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <ShopAvatar name={shop.name} color={shop.logoColor} size="sm" />
                        <div>
                          <p className="font-semibold text-[#111317]">{shop.name}</p>
                          <p className="text-[10px] font-mono text-gray-400">{shop.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-gray-700 font-medium">{shop.ownerName}</td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex px-2 py-0.5 rounded-lg bg-gray-100 text-gray-700 text-[11px] font-medium">
                        {shop.category}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-gray-600 tabular-nums">
                      {formatDate(shop.registrationDate)}
                    </td>
                    <td className="py-2.5 px-3 text-center font-semibold text-[#111317] tabular-nums">
                      {stats.totalPrograms ?? 0}
                    </td>
                    <td className="py-2.5 px-3 text-center font-semibold text-[#111317] tabular-nums">
                      {stats.totalUniqueCustomers ?? 0}
                    </td>
                    <td className="py-2.5 px-3">
                      <StatusBadge status={shop.status} size="sm" />
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <Link
                        to={`/shops/${shop.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#111317] text-white hover:bg-[#F75D3E] transition-colors"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Customer Registrations */}
      <section className="rounded-2xl bg-white border border-[#E5E7EB]/90 shadow-2xs overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-3.5 sm:px-5 py-3 sm:py-4 border-b border-gray-100">
          <div>
            <h2 className="text-sm sm:text-base font-display font-bold text-[#111317]">
              Recent Customer Registrations
            </h2>
            <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">
              Latest unique customers across Once More
            </p>
          </div>
          <Link
            to="/customers"
            className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-[#F75D3E] hover:text-[#E5492B] transition-colors shrink-0"
          >
            View All
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Mobile Compact Cards */}
        <div className="md:hidden divide-y divide-gray-100">
          {recentCustomers.map((cust) => {
            const stats = customerStatsMap[cust.id] || {};
            return (
              <div key={cust.id} className="p-3 flex items-center justify-between gap-2.5 hover:bg-[#F8F9FB]/80">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-[#FFF1EE] text-[#F75D3E] border border-[#F75D3E]/20 text-[10px] font-bold flex items-center justify-center shrink-0">
                    {getInitials(cust.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#111317] truncate">{cust.name}</p>
                    <p className="text-[10px] text-gray-500 tabular-nums truncate">
                      {cust.mobile} • {stats.activeMemberships ?? 0} shops • {formatDate(cust.registrationDate)}
                    </p>
                  </div>
                </div>
                <Link
                  to={`/customers/${cust.id}`}
                  className="px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-[#111317] text-white hover:bg-[#F75D3E] shrink-0"
                >
                  View
                </Link>
              </div>
            );
          })}
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/70 border-b border-gray-100 text-[10.5px] font-semibold uppercase tracking-wider text-gray-500">
                <th className="py-2.5 px-4">Customer Name</th>
                <th className="py-2.5 px-3">Mobile Number</th>
                <th className="py-2.5 px-3">Registration Date</th>
                <th className="py-2.5 px-3 text-center">Active Memberships</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-xs">
              {recentCustomers.map((cust) => {
                const stats = customerStatsMap[cust.id] || {};
                return (
                  <tr
                    key={cust.id}
                    className="hover:bg-[#F8F9FB]/80 transition-colors"
                  >
                    <td className="py-2.5 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-[#FFF1EE] text-[#F75D3E] border border-[#F75D3E]/20 text-[11px] font-bold flex items-center justify-center shrink-0">
                          {getInitials(cust.name)}
                        </div>
                        <div>
                          <p className="font-semibold text-[#111317]">{cust.name}</p>
                          <p className="text-[10px] font-mono text-gray-400">{cust.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-gray-700 font-medium tabular-nums">
                      {cust.mobile}
                    </td>
                    <td className="py-2.5 px-3 text-gray-600 tabular-nums">
                      {formatDate(cust.registrationDate)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F8F9FB] border border-gray-200 text-[#111317] tabular-nums">
                        {stats.activeMemberships ?? 0}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <Link
                        to={`/customers/${cust.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#111317] text-white hover:bg-[#F75D3E] transition-colors"
                      >
                        View Details
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
