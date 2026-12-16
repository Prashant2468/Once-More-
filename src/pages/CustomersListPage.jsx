import React, { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  RotateCcw,
  Users,
  ArrowUpDown,
  Plus,
  Trash2,
  Loader2,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import {
  StatusBadge,
  Pagination,
  EmptyState,
  Modal,
  ConfirmDialog,
  PageLoader,
} from '../components/ui';
import { formatDate, formatNumber, getInitials, isWithinDays } from '../utils/formatters';

const PAGE_SIZE = 10;

export function CustomersListPage() {
  const { customers, customerStatsMap, addCustomer, deleteCustomer } = useAdmin();

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('all');
  const [membershipFilter, setMembershipFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', mobile: '', email: '' });
  const [addError, setAddError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 160);
    return () => clearTimeout(t);
  }, []);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = customers.filter((c) => {
      const stats = customerStatsMap[c.id] || {};
      if (q) {
        const match =
          c.name.toLowerCase().includes(q) ||
          c.mobile.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q) ||
          (c.email && c.email.toLowerCase().includes(q));
        if (!match) return false;
      }
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (dateFilter === '7d' && !isWithinDays(c.registrationDate, 7)) return false;
      if (dateFilter === '30d' && !isWithinDays(c.registrationDate, 30)) return false;
      if (dateFilter === '90d' && !isWithinDays(c.registrationDate, 90)) return false;
      if (dateFilter === 'year' && !c.registrationDate.startsWith('2026-')) return false;

      const count = stats.totalShopMemberships ?? 0;
      if (membershipFilter === '1' && count !== 1) return false;
      if (membershipFilter === '2+' && count < 2) return false;
      if (membershipFilter === '3+' && count < 3) return false;

      return true;
    });

    list.sort((a, b) => {
      const sa = customerStatsMap[a.id] || {};
      const sb = customerStatsMap[b.id] || {};
      if (sortBy === 'active') {
        return (sb.totalVisits ?? 0) - (sa.totalVisits ?? 0);
      }
      if (sortBy === 'memberships') {
        return (sb.totalShopMemberships ?? 0) - (sa.totalShopMemberships ?? 0);
      }
      return b.registrationDate.localeCompare(a.registrationDate);
    });

    return list;
  }, [customers, customerStatsMap, search, statusFilter, dateFilter, membershipFilter, sortBy]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredCustomers.slice(start, start + PAGE_SIZE);
  }, [filteredCustomers, page]);

  useEffect(() => {
    setPage(1);
  }, [search, statusFilter, dateFilter, membershipFilter, sortBy]);

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setDateFilter('all');
    setMembershipFilter('all');
    setSortBy('newest');
  };

  const handleAddCustomer = async (e) => {
    e.preventDefault();
    setAddError('');
    setSaving(true);
    const res = await addCustomer(addForm);
    setSaving(false);
    if (!res.ok) {
      setAddError(res.error);
      return;
    }
    setAddOpen(false);
    setAddForm({ name: '', mobile: '', email: '' });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    await deleteCustomer(deleteTarget.id);
    setDeleting(false);
    setDeleteTarget(null);
  };

  if (loading) {
    return <PageLoader label="Loading unique platform customers..." />;
  }

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-display font-bold text-[#111317]">
            Platform Customers Directory
          </h2>
          <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">
            Showing {customers.length} unique registered customers across Once More.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F75D3E] hover:bg-[#E5492B] text-white text-xs sm:text-sm font-semibold shadow-sm cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Customer
        </button>
      </div>

      {/* Search & Filters */}
      <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3 sm:p-4 shadow-2xs">
        <div className="grid grid-cols-2 xl:grid-cols-6 gap-2 sm:gap-3">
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
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E] cursor-pointer"
            aria-label="Filter by customer status"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Blocked">Blocked</option>
          </select>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-full px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E] cursor-pointer"
            aria-label="Filter by registration date"
          >
            <option value="all">Any Reg. Date</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
            <option value="year">This Year (2026)</option>
          </select>

          <select
            value={membershipFilter}
            onChange={(e) => setMembershipFilter(e.target.value)}
            className="w-full px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E] cursor-pointer"
            aria-label="Filter by number of shop memberships"
          >
            <option value="all">All Memberships</option>
            <option value="1">1 Membership</option>
            <option value="2+">2+ Memberships</option>
            <option value="3+">3+ Memberships</option>
          </select>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <div className="relative flex-1 min-w-0">
              <ArrowUpDown className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-gray-400 absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full pl-7 sm:pl-8 pr-2 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E] cursor-pointer"
                aria-label="Sort customers"
              >
                <option value="newest">Newest</option>
                <option value="active">Most Active</option>
                <option value="memberships">Most Shops</option>
              </select>
            </div>

            {(search ||
              statusFilter !== 'All' ||
              dateFilter !== 'all' ||
              membershipFilter !== 'all' ||
              sortBy !== 'newest') && (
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
      </div>

      {/* Customers List (Compact Mobile Cards + Desktop Table) */}
      <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 shadow-2xs overflow-hidden">
        {filteredCustomers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No customers match your filters"
            description="Try adjusting the search text, account status, or membership filter."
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
              {paginated.map((cust) => {
                const stats = customerStatsMap[cust.id] || {};
                return (
                  <div key={cust.id} className="p-3 space-y-2 hover:bg-[#F8F9FB]/80">
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/customers/${cust.id}`} className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-[#FFF1EE] text-[#F75D3E] border border-[#F75D3E]/20 text-[10px] font-bold flex items-center justify-center shrink-0">
                          {getInitials(cust.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#111317] truncate">{cust.name}</p>
                          <p className="text-[10px] text-gray-500 tabular-nums truncate">
                            {cust.mobile} {cust.email ? `• ${cust.email}` : ''}
                          </p>
                        </div>
                      </Link>
                      <StatusBadge status={cust.status} size="sm" />
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-center rounded-lg bg-[#F8F9FB] py-1.5 px-2 text-[10px]">
                      <div>
                        <span className="text-gray-400">Shops </span>
                        <strong className="text-[#111317] tabular-nums">{stats.totalShopMemberships ?? 0}</strong>
                      </div>
                      <div className="border-x border-gray-200">
                        <span className="text-gray-400">Stamps </span>
                        <strong className="text-[#F75D3E] tabular-nums">{formatNumber(stats.totalStampsCollected ?? 0)}</strong>
                      </div>
                      <div>
                        <span className="text-gray-400">Redeem </span>
                        <strong className="text-[#111317] tabular-nums">{stats.totalRewardsRedeemed ?? 0}</strong>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[10px] text-gray-400">
                        <span className="font-mono">{cust.id}</span> • {formatDate(cust.registrationDate)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Link
                          to={`/customers/${cust.id}`}
                          className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#111317] text-white hover:bg-[#F75D3E]"
                        >
                          View Details
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(cust)}
                          title={`Delete ${cust.name}`}
                          className="p-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-100 text-[10.5px] font-semibold uppercase tracking-wider text-gray-500 whitespace-nowrap">
                    <th className="py-2.5 px-4">Customer ID</th>
                    <th className="py-2.5 px-3">Customer Name</th>
                    <th className="py-2.5 px-3">Mobile Number</th>
                    <th className="py-2.5 px-3">Email</th>
                    <th className="py-2.5 px-3">Reg. Date</th>
                    <th className="py-2.5 px-3 text-center">Memberships</th>
                    <th className="py-2.5 px-3 text-center">Active Stamps</th>
                    <th className="py-2.5 px-3 text-center">Redeemed</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {paginated.map((cust) => {
                    const stats = customerStatsMap[cust.id] || {};
                    return (
                      <tr
                        key={cust.id}
                        className="hover:bg-[#F8F9FB]/80 transition-colors group"
                      >
                        <td className="py-2.5 px-4 font-mono text-[11px] text-gray-500 whitespace-nowrap">
                          {cust.id}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <Link
                            to={`/customers/${cust.id}`}
                            className="flex items-center gap-2"
                          >
                            <div className="w-7 h-7 rounded-lg bg-[#FFF1EE] text-[#F75D3E] border border-[#F75D3E]/20 text-[11px] font-bold flex items-center justify-center shrink-0">
                              {getInitials(cust.name)}
                            </div>
                            <span className="font-semibold text-[#111317] group-hover:text-[#F75D3E] transition-colors">
                              {cust.name}
                            </span>
                          </Link>
                        </td>
                        <td className="py-2.5 px-3 text-gray-700 font-medium tabular-nums whitespace-nowrap">
                          {cust.mobile}
                        </td>
                        <td className="py-2.5 px-3 text-gray-500 text-[11px] whitespace-nowrap">
                          {cust.email || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-gray-600 tabular-nums whitespace-nowrap">
                          {formatDate(cust.registrationDate)}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-[#111317] tabular-nums">
                          {stats.totalShopMemberships ?? 0}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-[#F75D3E] tabular-nums">
                          {formatNumber(stats.totalStampsCollected ?? 0)}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-[#111317] tabular-nums">
                          {stats.totalRewardsRedeemed ?? 0}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <StatusBadge status={cust.status} size="sm" />
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              to={`/customers/${cust.id}`}
                              className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#111317] text-white hover:bg-[#F75D3E] transition-colors"
                            >
                              View Details
                            </Link>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(cust)}
                              title={`Delete ${cust.name}`}
                              className="p-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={page}
              totalItems={filteredCustomers.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <Modal
        open={addOpen}
        title="Add New Customer"
        subtitle="Create a new unique customer record in MySQL."
        onClose={() => setAddOpen(false)}
      >
        <form onSubmit={handleAddCustomer} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name *</label>
            <input
              type="text"
              value={addForm.name}
              onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
              placeholder="e.g. Kabir Sharma"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Mobile Number *
            </label>
            <input
              type="text"
              value={addForm.mobile}
              onChange={(e) => setAddForm({ ...addForm, mobile: e.target.value })}
              placeholder="+91 98765 43210"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Email (Optional)
            </label>
            <input
              type="email"
              value={addForm.email}
              onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
              placeholder="customer@example.com"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
          </div>
          {addError && <p className="text-xs font-medium text-rose-600">{addError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#F75D3E] hover:bg-[#E5492B] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Customer
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name}?`}
        message="This permanently removes the customer and all their shop memberships, stamp transactions, and reward histories from MySQL."
        confirmLabel="Delete Customer"
        tone="danger"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
