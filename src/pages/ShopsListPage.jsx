import React, { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Filter,
  RotateCcw,
  Plus,
  Store,
  Loader2,
  Trash2,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { BUSINESS_CATEGORIES, SUBSCRIPTION_PLANS } from '../utils/constants';
import {
  StatusBadge,
  ShopAvatar,
  Pagination,
  EmptyState,
  Modal,
  ConfirmDialog,
  PageLoader,
} from '../components/ui';
import { formatDate, formatNumber, isWithinDays } from '../utils/formatters';

const PAGE_SIZE = 8;

export function ShopsListPage() {
  const { shops, shopStatsMap, addShop, deleteShop } = useAdmin();

  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Add Shop Modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '',
    ownerName: '',
    ownerMobile: '',
    ownerEmail: '',
    category: 'Cafe',
    address: '',
    subscriptionPlan: 'Growth',
    status: 'Active',
    initialProgramName: '',
    requiredStamps: '10',
    rewardName: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 160);
    return () => clearTimeout(t);
  }, []);

  const filteredShops = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shops.filter((s) => {
      if (q) {
        const match =
          s.name.toLowerCase().includes(q) ||
          s.ownerName.toLowerCase().includes(q) ||
          s.ownerMobile.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (categoryFilter !== 'All' && s.category !== categoryFilter) return false;
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      if (dateFilter === '7d' && !isWithinDays(s.registrationDate, 7)) return false;
      if (dateFilter === '30d' && !isWithinDays(s.registrationDate, 30)) return false;
      if (dateFilter === '90d' && !isWithinDays(s.registrationDate, 90)) return false;
      if (dateFilter === 'year' && !s.registrationDate.startsWith('2026-')) return false;
      return true;
    });
  }, [shops, search, categoryFilter, statusFilter, dateFilter]);

  const paginatedShops = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredShops.slice(start, start + PAGE_SIZE);
  }, [filteredShops, page]);

  useEffect(() => {
    setPage(1);
  }, [search, categoryFilter, statusFilter, dateFilter]);

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('All');
    setStatusFilter('All');
    setDateFilter('all');
  };

  const validateAddShop = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Shop name is required.';
    if (!form.ownerName.trim()) e.ownerName = 'Owner name is required.';
    if (!/^\+?[\d\s-]{10,16}$/.test(form.ownerMobile.trim())) {
      e.ownerMobile = 'Enter a valid mobile number (e.g. +91 98765 43210).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.ownerEmail.trim())) {
      e.ownerEmail = 'Enter a valid email address.';
    }
    if (!form.address.trim()) e.address = 'Shop address is required.';
    if (form.initialProgramName.trim() && (!form.requiredStamps || Number(form.requiredStamps) < 2)) {
      e.requiredStamps = 'Minimum 2 stamps required.';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleAddSubmit = async (ev) => {
    ev.preventDefault();
    if (!validateAddShop()) return;
    setSubmitting(true);
    try {
      await addShop(form);
      setAddModalOpen(false);
      setForm({
        name: '',
        ownerName: '',
        ownerMobile: '',
        ownerEmail: '',
        category: 'Cafe',
        address: '',
        subscriptionPlan: 'Growth',
        status: 'Active',
        initialProgramName: '',
        requiredStamps: '10',
        rewardName: '',
      });
      setErrors({});
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteShop(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <PageLoader label="Loading registered shops..." />;
  }

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-in">
      {/* Header Summary Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-display font-bold text-[#111317]">All Registered Shops</h2>
          <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">
            Manage {shops.length} onboarded merchant businesses &amp; loyalty programs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddModalOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F75D3E] hover:bg-[#E5492B] text-white text-xs sm:text-sm font-semibold shadow-sm shadow-[#F75D3E]/20 transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Register New Shop
        </button>
      </div>

      {/* Search & Filters Card */}
      <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3 sm:p-4 shadow-2xs">
        <div className="grid grid-cols-2 xl:grid-cols-5 gap-2 sm:gap-3">
          {/* Search */}
          <div className="col-span-2 relative">
            <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search shop, owner, or mobile..."
              className="w-full pl-9 pr-3 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E]"
            />
          </div>

          {/* Category Filter */}
          <div className="relative">
            <Filter className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-gray-400 absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full pl-8 pr-2 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E] cursor-pointer"
              aria-label="Filter by business category"
            >
              <option value="All">All Categories</option>
              {BUSINESS_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E] cursor-pointer"
            aria-label="Filter by account status"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
            <option value="Suspended">Suspended</option>
          </select>

          {/* Date Filter */}
          <div className="col-span-2 xl:col-span-1 flex items-center gap-1.5 sm:gap-2">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="flex-1 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E] cursor-pointer"
              aria-label="Filter by registration date"
            >
              <option value="all">Any Registration Date</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="year">This Year (2026)</option>
            </select>

            {(search || categoryFilter !== 'All' || statusFilter !== 'All' || dateFilter !== 'all') && (
              <button
                type="button"
                onClick={resetFilters}
                title="Reset filters"
                className="p-1.5 sm:p-2 rounded-xl border border-gray-200 text-gray-500 hover:text-[#111317] hover:bg-gray-50 transition-colors cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Shops List (Compact Mobile Cards + Desktop Table) */}
      <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 shadow-2xs overflow-hidden">
        {filteredShops.length === 0 ? (
          <EmptyState
            icon={Store}
            title="No shops match your filters"
            description="Try clearing your search query or adjusting the category, status, or registration date filter."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-xl bg-[#111317] text-white text-xs font-semibold hover:bg-[#F75D3E] transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            }
          />
        ) : (
          <>
            {/* Mobile Compact Card List */}
            <div className="md:hidden divide-y divide-gray-100">
              {paginatedShops.map((shop) => {
                const stats = shopStatsMap[shop.id] || {};
                return (
                  <div key={shop.id} className="p-3 space-y-2 hover:bg-[#F8F9FB]/80">
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/shops/${shop.id}`} className="flex items-center gap-2 min-w-0">
                        <ShopAvatar name={shop.name} color={shop.logoColor} size="sm" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#111317] truncate">{shop.name}</p>
                          <p className="text-[10px] text-gray-500 truncate">
                            {shop.ownerName} • {shop.ownerMobile}
                          </p>
                        </div>
                      </Link>
                      <StatusBadge status={shop.status} size="sm" />
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-center rounded-lg bg-[#F8F9FB] py-1.5 px-2 text-[10px]">
                      <div>
                        <span className="text-gray-400">Programs </span>
                        <strong className="text-[#111317] tabular-nums">{stats.totalPrograms ?? 0}</strong>
                      </div>
                      <div className="border-x border-gray-200">
                        <span className="text-gray-400">Users </span>
                        <strong className="text-[#111317] tabular-nums">{stats.totalUniqueCustomers ?? 0}</strong>
                      </div>
                      <div>
                        <span className="text-gray-400">Stamps </span>
                        <strong className="text-[#F75D3E] tabular-nums">{formatNumber(stats.totalStampsIssued ?? 0)}</strong>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[10px] text-gray-400">
                        <span className="font-mono">{shop.id}</span> • {shop.category}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Link
                          to={`/shops/${shop.id}`}
                          className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#111317] text-white hover:bg-[#F75D3E]"
                        >
                          View Details
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(shop)}
                          title={`Delete ${shop.name}`}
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
                    <th className="py-2.5 px-4">Shop ID</th>
                    <th className="py-2.5 px-3">Shop Name</th>
                    <th className="py-2.5 px-3">Owner Name</th>
                    <th className="py-2.5 px-3">Mobile Number</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3 text-center">Programs</th>
                    <th className="py-2.5 px-3 text-center">Customers</th>
                    <th className="py-2.5 px-3 text-center">Total Stamps</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Reg. Date</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {paginatedShops.map((shop) => {
                    const stats = shopStatsMap[shop.id] || {};
                    return (
                      <tr
                        key={shop.id}
                        className="hover:bg-[#F8F9FB]/80 transition-colors group"
                      >
                        <td className="py-2.5 px-4 font-mono text-[11px] text-gray-500 whitespace-nowrap">
                          {shop.id}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <Link
                            to={`/shops/${shop.id}`}
                            className="flex items-center gap-2.5 group-hover:text-[#F75D3E] transition-colors"
                          >
                            <ShopAvatar name={shop.name} color={shop.logoColor} size="sm" />
                            <span className="font-semibold text-[#111317] group-hover:text-[#F75D3E] transition-colors">
                              {shop.name}
                            </span>
                          </Link>
                        </td>
                        <td className="py-2.5 px-3 text-gray-700 font-medium whitespace-nowrap">
                          {shop.ownerName}
                        </td>
                        <td className="py-2.5 px-3 text-gray-600 tabular-nums whitespace-nowrap">
                          {shop.ownerMobile}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="inline-flex px-2 py-0.5 rounded-lg bg-gray-100 text-gray-700 text-[11px] font-medium">
                            {shop.category}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-[#111317] tabular-nums">
                          {stats.totalPrograms ?? 0}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-[#111317] tabular-nums">
                          {stats.totalUniqueCustomers ?? 0}
                        </td>
                        <td className="py-2.5 px-3 text-center font-semibold text-[#F75D3E] tabular-nums">
                          {formatNumber(stats.totalStampsIssued ?? 0)}
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <StatusBadge status={shop.status} size="sm" />
                        </td>
                        <td className="py-2.5 px-3 text-gray-600 tabular-nums whitespace-nowrap">
                          {formatDate(shop.registrationDate)}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              to={`/shops/${shop.id}`}
                              className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#111317] text-white hover:bg-[#F75D3E] transition-colors"
                            >
                              View Details
                            </Link>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(shop)}
                              title={`Delete ${shop.name}`}
                              className="p-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 transition-colors cursor-pointer"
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
              totalItems={filteredShops.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Add New Shop Modal */}
      <Modal
        open={addModalOpen}
        title="Register New Shop"
        subtitle="Onboard a new merchant business and owner onto Once More."
        onClose={() => setAddModalOpen(false)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleAddSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Shop Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Aroma Coffee Roasters"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Business Category *
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              >
                {BUSINESS_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Owner Full Name *
              </label>
              <input
                type="text"
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                placeholder="e.g. Siddharth Desai"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {errors.ownerName && <p className="text-xs text-rose-600 mt-1">{errors.ownerName}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Owner Mobile Number *
              </label>
              <input
                type="text"
                value={form.ownerMobile}
                onChange={(e) => setForm({ ...form, ownerMobile: e.target.value })}
                placeholder="+91 98765 43210"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {errors.ownerMobile && (
                <p className="text-xs text-rose-600 mt-1">{errors.ownerMobile}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Owner Email *
              </label>
              <input
                type="email"
                value={form.ownerEmail}
                onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
                placeholder="owner@shop.in"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {errors.ownerEmail && (
                <p className="text-xs text-rose-600 mt-1">{errors.ownerEmail}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Subscription Plan
              </label>
              <select
                value={form.subscriptionPlan}
                onChange={(e) => setForm({ ...form, subscriptionPlan: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              >
                {SUBSCRIPTION_PLANS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Complete Shop Address *
            </label>
            <textarea
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Shop No, Street, Area, City, State, Pincode"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
            {errors.address && <p className="text-xs text-rose-600 mt-1">{errors.address}</p>}
          </div>

          <div className="rounded-xl bg-[#F8F9FB] border border-gray-200/80 p-4 space-y-3">
            <p className="text-xs font-semibold text-[#111317]">
              Optional Starter Loyalty Program
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-gray-600 mb-1">
                  Program Name
                </label>
                <input
                  type="text"
                  value={form.initialProgramName}
                  onChange={(e) => setForm({ ...form, initialProgramName: e.target.value })}
                  placeholder="e.g. Coffee Club"
                  className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-200 bg-white focus:outline-none focus:border-[#F75D3E]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-gray-600 mb-1">
                  Required Stamps
                </label>
                <input
                  type="number"
                  min={2}
                  max={20}
                  value={form.requiredStamps}
                  onChange={(e) => setForm({ ...form, requiredStamps: e.target.value })}
                  className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-200 bg-white focus:outline-none focus:border-[#F75D3E]"
                />
                {errors.requiredStamps && (
                  <p className="text-[11px] text-rose-600 mt-1">{errors.requiredStamps}</p>
                )}
              </div>
              <div>
                <label className="block text-[11px] font-medium text-gray-600 mb-1">
                  Reward Name
                </label>
                <input
                  type="text"
                  value={form.rewardName}
                  onChange={(e) => setForm({ ...form, rewardName: e.target.value })}
                  placeholder="e.g. 1 Free Coffee"
                  className="w-full px-3 py-1.5 text-sm rounded-lg border border-gray-200 bg-white focus:outline-none focus:border-[#F75D3E]"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-gray-200 text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold bg-[#F75D3E] hover:bg-[#E5492B] text-white cursor-pointer disabled:opacity-60"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Register Shop
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name}?`}
        message="This will permanently delete this shop, its owner account, all loyalty programs, memberships, and stamp histories from MySQL."
        confirmLabel="Delete Shop"
        tone="danger"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
