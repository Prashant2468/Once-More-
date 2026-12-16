import React, { useMemo, useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Search,
  RotateCcw,
  Award,
  Gift,
  Users,
  Stamp,
  CheckCircle2,
  ArrowUpDown,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import {
  StatusBadge,
  ProgressBar,
  Pagination,
  EmptyState,
  PageLoader,
  ShopAvatar,
} from '../components/ui';
import { formatDate, formatNumber, getInitials } from '../utils/formatters';

const PAGE_SIZE = 8;

export function ProgramCustomersPage() {
  const { shopId, programId } = useParams();
  const navigate = useNavigate();
  const {
    shopMap,
    programMap,
    customerMap,
    memberships,
    programStatsMap,
  } = useAdmin();

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [progressFilter, setProgressFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 150);
    return () => clearTimeout(t);
  }, [shopId, programId]);

  const shop = shopMap[shopId];
  const program = programMap[programId];

  const programMemberships = useMemo(() => {
    if (!program) return [];
    return memberships
      .filter((m) => m.programId === program.id && m.shopId === program.shopId)
      .map((m) => {
        const customer = customerMap[m.customerId];
        const remaining = Math.max(0, program.requiredStamps - m.currentStamps);
        const pct =
          program.requiredStamps > 0
            ? Math.round((m.currentStamps / program.requiredStamps) * 100)
            : 0;
        return {
          ...m,
          customer,
          remaining,
          pct,
        };
      });
  }, [memberships, program, customerMap]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = programMemberships.filter((row) => {
      if (q) {
        const match =
          row.customer?.name.toLowerCase().includes(q) ||
          row.customer?.mobile.toLowerCase().includes(q) ||
          row.customer?.id.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (statusFilter !== 'All' && row.rewardStatus !== statusFilter) return false;
      if (progressFilter === 'low' && row.pct >= 50) return false;
      if (progressFilter === 'mid' && (row.pct < 50 || row.pct >= 100)) return false;
      if (progressFilter === 'full' && row.pct < 100) return false;
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'stamps_desc') return b.currentStamps - a.currentStamps;
      if (sortBy === 'visits_desc') return b.totalVisits - a.totalVisits;
      return b.enrollmentDate.localeCompare(a.enrollmentDate);
    });

    return list;
  }, [programMemberships, search, statusFilter, progressFilter, sortBy]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, progressFilter, sortBy]);

  if (loading) {
    return <PageLoader label="Loading program customers..." />;
  }

  if (!shop || !program || program.shopId !== shop.id) {
    return (
      <div className="rounded-2xl bg-white border border-gray-200 p-8">
        <EmptyState
          title="Loyalty program not found"
          description="The selected loyalty program could not be located for this shop."
          action={
            <Link
              to={`/shops/${shopId}`}
              className="px-4 py-2 rounded-xl bg-[#111317] text-white text-xs font-semibold hover:bg-[#F75D3E]"
            >
              Back to Shop
            </Link>
          }
        />
      </div>
    );
  }

  const pStats = programStatsMap[program.id] || {
    totalEnrolled: 0,
    activeCustomers: 0,
    totalStampsIssued: 0,
    totalRewardsRedeemed: 0,
  };

  const resetFilters = () => {
    setSearch('');
    setProgressFilter('all');
    setStatusFilter('All');
    setSortBy('newest');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate(`/shops/${shop.id}`)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-gray-600 hover:text-[#111317] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {shop.name}
        </button>
      </div>

      {/* Program Overview Banner */}
      <section className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3.5 sm:p-5 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-5">
          <div className="flex items-start gap-3">
            <ShopAvatar name={shop.name} color={shop.logoColor} size="sm" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-[#F75D3E]">{shop.name}</span>
                <span className="text-gray-300">→</span>
                <span className="font-mono text-[10px] text-gray-500">{program.id}</span>
                <StatusBadge status={program.status} size="sm" />
              </div>
              <h2 className="mt-1 text-base sm:text-xl font-display font-extrabold text-[#111317]">
                {program.name}
              </h2>
              <p className="mt-0.5 text-[11px] sm:text-xs text-gray-600 max-w-2xl line-clamp-2">{program.description}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
            <div className="px-3 py-2 rounded-xl bg-[#F8F9FB] border border-gray-200/80">
              <p className="text-[9px] font-semibold uppercase tracking-wider text-gray-400">
                Required Stamps
              </p>
              <p className="text-xs sm:text-base font-display font-extrabold text-[#111317] tabular-nums">
                {program.requiredStamps} Stamps
              </p>
            </div>
            <div className="px-3 py-2 rounded-xl bg-[#FFF1EE] border border-[#F75D3E]/20">
              <p className="text-[9px] font-semibold uppercase tracking-wider text-[#F75D3E]">
                Reward
              </p>
              <p className="text-xs sm:text-base font-display font-extrabold text-[#111317] flex items-center gap-1 truncate">
                <Gift className="w-3.5 h-3.5 text-[#F75D3E] shrink-0" />
                <span className="truncate">{program.rewardName}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Mini KPI Strip */}
        <div className="mt-4 pt-3.5 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gray-100 text-[#111317] flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] text-gray-500">Enrolled Customers</p>
              <p className="text-base font-bold text-[#111317] tabular-nums">
                {pStats.totalEnrolled}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] text-gray-500">Active Customers</p>
              <p className="text-base font-bold text-emerald-600 tabular-nums">
                {pStats.activeCustomers}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FFF1EE] text-[#F75D3E] flex items-center justify-center">
              <Stamp className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] text-gray-500">Total Stamps Issued</p>
              <p className="text-base font-bold text-[#F75D3E] tabular-nums">
                {formatNumber(pStats.totalStampsIssued)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <p className="text-[11px] text-gray-500">Rewards Redeemed</p>
              <p className="text-base font-bold text-[#111317] tabular-nums">
                {pStats.totalRewardsRedeemed}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Filters Bar */}
      <section className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3 sm:p-4 shadow-2xs">
        <div className="grid grid-cols-2 xl:grid-cols-5 gap-2 sm:gap-3">
          <div className="col-span-2 relative">
            <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer name or mobile..."
              className="w-full pl-9 pr-3 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E]"
            />
          </div>

          <select
            value={progressFilter}
            onChange={(e) => setProgressFilter(e.target.value)}
            className="w-full px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E] cursor-pointer"
            aria-label="Filter by stamp progress"
          >
            <option value="all">All Progress</option>
            <option value="low">0% – 49%</option>
            <option value="mid">50% – 99%</option>
            <option value="full">100% Completed</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E] cursor-pointer"
            aria-label="Filter by reward status"
          >
            <option value="All">All Statuses</option>
            <option value="In Progress">In Progress</option>
            <option value="Reward Ready">Reward Ready</option>
            <option value="Redeemed">Redeemed</option>
          </select>

          <div className="col-span-2 xl:col-span-1 flex items-center gap-1.5 sm:gap-2">
            <div className="relative flex-1 min-w-0">
              <ArrowUpDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-gray-400 absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full pl-7 sm:pl-8 pr-2 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E] cursor-pointer"
                aria-label="Sort customers"
              >
                <option value="newest">Latest Enrollment</option>
                <option value="stamps_desc">Highest Stamps</option>
                <option value="visits_desc">Most Visits</option>
              </select>
            </div>

            {(search || progressFilter !== 'all' || statusFilter !== 'All' || sortBy !== 'newest') && (
              <button
                type="button"
                onClick={resetFilters}
                title="Reset filters"
                className="p-1.5 sm:p-2 rounded-xl border border-gray-200 text-gray-500 hover:text-[#111317] hover:bg-gray-50 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Program Customers List (Compact Mobile Cards + Desktop Table) */}
      <section className="rounded-2xl bg-white border border-[#E5E7EB]/90 shadow-2xs overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No enrolled customers found"
            description="No customer memberships match the selected progress or reward status filters."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl bg-[#111317] text-white text-xs font-semibold hover:bg-[#F75D3E] cursor-pointer"
              >
                Reset Filters
              </button>
            }
          />
        ) : (
          <>
            {/* Mobile Compact Card List */}
            <div className="md:hidden divide-y divide-gray-100">
              {paginated.map((row) => (
                <div key={row.id} className="p-3 space-y-2 hover:bg-[#F8F9FB]/80">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-[#FFF1EE] text-[#F75D3E] text-[10px] font-bold flex items-center justify-center shrink-0">
                        {getInitials(row.customer?.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#111317] truncate">
                          {row.customer?.name}
                        </p>
                        <p className="text-[10px] text-gray-500 tabular-nums truncate">
                          {row.customer?.mobile} • {row.totalVisits} visits
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={row.rewardStatus} size="sm" />
                  </div>

                  <div className="grid grid-cols-12 items-center gap-2.5">
                    <div className="col-span-7">
                      <ProgressBar
                        size="sm"
                        current={row.currentStamps}
                        total={program.requiredStamps}
                      />
                    </div>
                    <div className="col-span-5 text-right text-[10px] text-gray-500">
                      <span className="font-semibold text-[#F75D3E] tabular-nums">
                        {row.remaining} left
                      </span>
                      {' • '}
                      <span className="tabular-nums">{formatDate(row.lastVisitDate)}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-gray-100">
                    <span className="text-[10px] font-mono text-gray-400">
                      {row.customer?.id}
                    </span>
                    <Link
                      to={`/shops/${shop.id}/programs/${program.id}/memberships/${row.id}`}
                      className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#111317] text-white hover:bg-[#F75D3E]"
                    >
                      View Customer
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-100 text-[10.5px] font-semibold uppercase tracking-wider text-gray-500 whitespace-nowrap">
                    <th className="py-2.5 px-4">Customer ID</th>
                    <th className="py-2.5 px-3">Customer Name</th>
                    <th className="py-2.5 px-3">Mobile Number</th>
                    <th className="py-2.5 px-3">Enrolled</th>
                    <th className="py-2.5 px-3 min-w-[140px]">Stamps</th>
                    <th className="py-2.5 px-3 text-center">Remaining</th>
                    <th className="py-2.5 px-3 text-center">Visits</th>
                    <th className="py-2.5 px-3">Last Visit</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {paginated.map((row) => (
                    <tr key={row.id} className="hover:bg-[#F8F9FB]/80 transition-colors">
                      <td className="py-2.5 px-4 font-mono text-[11px] text-gray-500 whitespace-nowrap">
                        {row.customer?.id}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-[#FFF1EE] text-[#F75D3E] text-[11px] font-bold flex items-center justify-center shrink-0">
                            {getInitials(row.customer?.name)}
                          </div>
                          <span className="font-semibold text-[#111317]">
                            {row.customer?.name}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-gray-600 tabular-nums whitespace-nowrap">
                        {row.customer?.mobile}
                      </td>
                      <td className="py-2.5 px-3 text-gray-600 tabular-nums whitespace-nowrap">
                        {formatDate(row.enrollmentDate)}
                      </td>
                      <td className="py-2.5 px-3">
                        <ProgressBar
                          size="sm"
                          current={row.currentStamps}
                          total={program.requiredStamps}
                        />
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold text-[#111317] tabular-nums">
                        {row.remaining}
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold text-gray-700 tabular-nums">
                        {row.totalVisits}
                      </td>
                      <td className="py-2.5 px-3 text-gray-600 tabular-nums whitespace-nowrap">
                        {formatDate(row.lastVisitDate)}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <StatusBadge status={row.rewardStatus} size="sm" />
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <Link
                          to={`/shops/${shop.id}/programs/${program.id}/memberships/${row.id}`}
                          className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#111317] text-white hover:bg-[#F75D3E] transition-colors"
                        >
                          View Customer
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={page}
              totalItems={filtered.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </section>
    </div>
  );
}
