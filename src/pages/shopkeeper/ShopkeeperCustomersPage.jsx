import React, { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, RotateCcw, Users, Plus, Trash2, Loader2 } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import {
  StatusBadge,
  ProgressBar,
  Pagination,
  EmptyState,
  Modal,
  ConfirmDialog,
  PageLoader,
} from '../../components/ui';
import { formatDate, getInitials } from '../../utils/formatters';

const PAGE_SIZE = 8;

export function ShopkeeperCustomersPage() {
  const [searchParams] = useSearchParams();
  const {
    activeShopId,
    shopMap,
    programs,
    memberships,
    customerMap,
    addShopCustomer,
    removeMembership,
  } = useAdmin();

  const shop = shopMap[activeShopId];
  const shopPrograms = useMemo(
    () => programs.filter((p) => p.shopId === activeShopId),
    [programs, activeShopId]
  );

  const initialProg = searchParams.get('programId') || 'All';
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [programFilter, setProgramFilter] = useState(initialProg);
  const [statusFilter, setStatusFilter] = useState('All');
  const [page, setPage] = useState(1);

  const [enrollOpen, setEnrollOpen] = useState(false);
  const [enrollForm, setEnrollForm] = useState({
    name: '',
    mobile: '',
    email: '',
    programId: '',
  });
  const [enrollError, setEnrollError] = useState('');
  const [savingEnroll, setSavingEnroll] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null);
  const [removing, setRemoving] = useState(false);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 150);
    return () => clearTimeout(t);
  }, [activeShopId]);

  const rows = useMemo(() => {
    const progMap = Object.fromEntries(shopPrograms.map((p) => [p.id, p]));
    return memberships
      .filter((m) => m.shopId === activeShopId)
      .map((m) => {
        const customer = customerMap[m.customerId];
        const program = progMap[m.programId];
        const required = program?.requiredStamps || 0;
        const remaining = Math.max(0, required - m.currentStamps);
        return {
          ...m,
          customer,
          program,
          required,
          remaining,
        };
      });
  }, [memberships, activeShopId, shopPrograms, customerMap]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (q) {
        const match =
          r.customer?.name.toLowerCase().includes(q) ||
          r.customer?.mobile.toLowerCase().includes(q) ||
          r.customer?.id.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (programFilter !== 'All' && r.programId !== programFilter) return false;
      if (statusFilter !== 'All' && r.rewardStatus !== statusFilter) return false;
      return true;
    });
  }, [rows, search, programFilter, statusFilter]);

  const paginated = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  useEffect(() => {
    setPage(1);
  }, [search, programFilter, statusFilter]);

  if (loading) {
    return <PageLoader label="Loading your shop's customers..." />;
  }

  const resetFilters = () => {
    setSearch('');
    setProgramFilter('All');
    setStatusFilter('All');
  };

  const handleEnrollSubmit = async (e) => {
    e.preventDefault();
    setEnrollError('');
    const programId = enrollForm.programId || shopPrograms[0]?.id;
    if (!programId) {
      setEnrollError('Create a loyalty program first.');
      return;
    }
    setSavingEnroll(true);
    const res = await addShopCustomer(activeShopId, { ...enrollForm, programId });
    setSavingEnroll(false);
    if (!res.ok) {
      setEnrollError(res.error);
      return;
    }
    setEnrollOpen(false);
    setEnrollForm({ name: '', mobile: '', email: '', programId: '' });
  };

  const handleConfirmRemove = async () => {
    if (!removeTarget) return;
    setRemoving(true);
    await removeMembership(removeTarget.id);
    setRemoving(false);
    setRemoveTarget(null);
  };

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div>
          <h2 className="text-lg sm:text-xl font-display font-bold text-[#111317]">
            {shop?.name} — Enrolled Customers
          </h2>
          <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">
            Showing {rows.length} customer memberships within {shop?.name}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEnrollForm({
              name: '',
              mobile: '',
              email: '',
              programId: shopPrograms[0]?.id || '',
            });
            setEnrollError('');
            setEnrollOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F75D3E] hover:bg-[#E5492B] text-white text-xs sm:text-sm font-semibold shadow-sm cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Enroll Customer
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3 sm:p-4 shadow-2xs">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-3">
          <div className="col-span-2 relative">
            <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or phone..."
              className="w-full pl-9 pr-3 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E]"
            />
          </div>

          <select
            value={programFilter}
            onChange={(e) => setProgramFilter(e.target.value)}
            className="w-full px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E] cursor-pointer"
          >
            <option value="All">All Programs</option>
            {shopPrograms.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="flex-1 min-w-0 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E] cursor-pointer"
            >
              <option value="All">All Statuses</option>
              <option value="In Progress">In Progress</option>
              <option value="Reward Ready">Reward Ready</option>
              <option value="Redeemed">Redeemed</option>
            </select>

            {(search || programFilter !== 'All' || statusFilter !== 'All') && (
              <button
                type="button"
                onClick={resetFilters}
                title="Reset filters"
                className="p-1.5 sm:p-2 rounded-xl border border-gray-200 text-gray-500 hover:text-[#111317] cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Customers List (Compact Mobile Cards + Desktop Table) */}
      <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 shadow-2xs overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No customers found"
            description="Try adjusting your search query or loyalty program filter."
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
                <div key={row.id} className="p-3 space-y-2.5 hover:bg-[#F8F9FB]/70">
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
                          {row.customer?.mobile} • {row.program?.name}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={row.rewardStatus} size="sm" />
                  </div>

                  <div className="grid grid-cols-12 items-center gap-2.5">
                    <div className="col-span-7">
                      <ProgressBar size="sm" current={row.currentStamps} total={row.required} />
                    </div>
                    <div className="col-span-5 text-right text-[10px] text-gray-500">
                      <span className="font-semibold text-[#F75D3E] tabular-nums">
                        {row.remaining} left
                      </span>
                      {' • '}
                      <span className="tabular-nums">{formatDate(row.lastVisitDate)}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-gray-100">
                    <span className="text-[10px] font-mono text-gray-400">
                      {row.customer?.id}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/shopkeeper/customers/${row.customerId}`}
                        className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#111317] text-white hover:bg-[#F75D3E] transition-colors"
                      >
                        View Details
                      </Link>
                      <button
                        type="button"
                        onClick={() => setRemoveTarget(row)}
                        title="Remove customer membership"
                        className="p-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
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
                    <th className="py-2.5 px-3">Email</th>
                    <th className="py-2.5 px-3">Loyalty Program</th>
                    <th className="py-2.5 px-3 min-w-[140px]">Stamps</th>
                    <th className="py-2.5 px-3 text-center">Remaining</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Joined</th>
                    <th className="py-2.5 px-3">Last Visit</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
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
                      <td className="py-2.5 px-3 text-gray-700 font-medium tabular-nums whitespace-nowrap">
                        {row.customer?.mobile}
                      </td>
                      <td className="py-2.5 px-3 text-[11px] text-gray-500 whitespace-nowrap">
                        {row.customer?.email || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-xs font-semibold text-[#111317] whitespace-nowrap">
                        {row.program?.name}
                      </td>
                      <td className="py-2.5 px-3">
                        <ProgressBar size="sm" current={row.currentStamps} total={row.required} />
                      </td>
                      <td className="py-2.5 px-3 text-center font-semibold text-[#F75D3E] tabular-nums">
                        {row.remaining}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <StatusBadge status={row.rewardStatus} size="sm" />
                      </td>
                      <td className="py-2.5 px-3 text-gray-600 tabular-nums whitespace-nowrap">
                        {formatDate(row.enrollmentDate)}
                      </td>
                      <td className="py-2.5 px-3 text-gray-600 tabular-nums whitespace-nowrap">
                        {formatDate(row.lastVisitDate)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            to={`/shopkeeper/customers/${row.customerId}`}
                            className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#111317] text-white hover:bg-[#F75D3E] transition-colors"
                          >
                            View Details
                          </Link>
                          <button
                            type="button"
                            onClick={() => setRemoveTarget(row)}
                            title="Remove customer membership"
                            className="p-1 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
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
      </div>

      <Modal
        open={enrollOpen}
        title={`Enroll Customer in ${shop?.name}`}
        subtitle="Add a new or existing customer to one of your loyalty programs."
        onClose={() => setEnrollOpen(false)}
      >
        <form onSubmit={handleEnrollSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Loyalty Program *
            </label>
            <select
              value={enrollForm.programId}
              onChange={(e) => setEnrollForm({ ...enrollForm, programId: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200"
            >
              {shopPrograms.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.requiredStamps} stamps)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Mobile Number *
            </label>
            <input
              type="text"
              value={enrollForm.mobile}
              onChange={(e) => setEnrollForm({ ...enrollForm, mobile: e.target.value })}
              placeholder="+91 98765 43210"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Customer Name (Required for new customers)
            </label>
            <input
              type="text"
              value={enrollForm.name}
              onChange={(e) => setEnrollForm({ ...enrollForm, name: e.target.value })}
              placeholder="e.g. Meera Patel"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Email (Optional)
            </label>
            <input
              type="email"
              value={enrollForm.email}
              onChange={(e) => setEnrollForm({ ...enrollForm, email: e.target.value })}
              placeholder="customer@example.com"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
          </div>
          {enrollError && <p className="text-xs font-medium text-rose-600">{enrollError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEnrollOpen(false)}
              className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEnroll}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#F75D3E] hover:bg-[#E5492B] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {savingEnroll && <Loader2 className="w-4 h-4 animate-spin" />}
              Enroll Customer
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        title={`Remove ${removeTarget?.customer?.name} from ${removeTarget?.program?.name}?`}
        message="This deletes this customer's membership and stamp balance for this program in MySQL."
        confirmLabel="Remove Membership"
        tone="danger"
        loading={removing}
        onCancel={() => setRemoveTarget(null)}
        onConfirm={handleConfirmRemove}
      />
    </div>
  );
}
