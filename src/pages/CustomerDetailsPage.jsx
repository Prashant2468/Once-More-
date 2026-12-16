import React, { useMemo, useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Phone,
  Mail,
  Calendar,
  Ban,
  CheckCircle2,
  Store,
  Gift,
  Stamp,
  Layers,
  Clock,
  ArrowRight,
  Award,
  Edit3,
  Trash2,
  Loader2,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import {
  StatusBadge,
  ShopAvatar,
  ProgressBar,
  ConfirmDialog,
  Modal,
  EmptyState,
  PageLoader,
} from '../components/ui';
import { formatDate, formatDateTime, formatNumber, getInitials } from '../utils/formatters';

export function CustomerDetailsPage() {
  const { customerId } = useParams();
  const navigate = useNavigate();
  const {
    customerMap,
    customerStatsMap,
    memberships,
    shopMap,
    programMap,
    stampTransactions,
    rewardRedemptions,
    changeCustomerStatus,
    updateCustomer,
    deleteCustomer,
  } = useAdmin();

  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ name: '', mobile: '', email: '' });
  const [editError, setEditError] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 150);
    return () => clearTimeout(t);
  }, [customerId]);

  const customer = customerMap[customerId];

  const customerMemberships = useMemo(() => {
    if (!customer) return [];
    return memberships
      .filter((m) => m.customerId === customer.id)
      .map((m) => {
        const shop = shopMap[m.shopId];
        const program = programMap[m.programId];
        const required = program?.requiredStamps || 0;
        const remaining = Math.max(0, required - m.currentStamps);
        const pct = required > 0 ? Math.round((m.currentStamps / required) * 100) : 0;
        return {
          ...m,
          shop,
          program,
          required,
          remaining,
          pct,
        };
      });
  }, [customer, memberships, shopMap, programMap]);

  const customerActivity = useMemo(() => {
    if (!customer) return [];
    const events = [
      {
        id: `REG-${customer.id}`,
        kind: 'registered',
        title: 'Registered on Once More',
        detail: `Account created with mobile ${customer.mobile}`,
        timestamp: `${customer.registrationDate}T09:00:00`,
      },
    ];

    customerMemberships.forEach((m) => {
      events.push({
        id: `JOIN-${m.id}`,
        kind: 'joined',
        title: `Joined ${m.shop?.name}'s ${m.program?.name} program`,
        detail: `Target: ${m.required} stamps for ${m.program?.rewardName}`,
        timestamp: `${m.enrollmentDate}T10:15:00`,
      });
    });

    stampTransactions
      .filter((t) => t.customerId === customer.id)
      .forEach((t) => {
        const shop = shopMap[t.shopId];
        const prog = programMap[t.programId];
        events.push({
          id: t.id,
          kind: 'stamp',
          title: `Received +${t.stampsIssued} stamp at ${shop?.name || 'Shop'}`,
          detail: `${prog?.name || 'Program'} • ${t.note}`,
          timestamp: t.timestamp,
        });
      });

    rewardRedemptions
      .filter((r) => r.customerId === customer.id)
      .forEach((r) => {
        const shop = shopMap[r.shopId];
        events.push({
          id: r.id,
          kind: 'redemption',
          title: `Redeemed "${r.rewardName}" at ${shop?.name || 'Shop'}`,
          detail: `Completed loyalty card (${r.stampsUsed} stamps redeemed)`,
          timestamp: r.timestamp,
        });
      });

    events.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    return events;
  }, [customer, customerMemberships, stampTransactions, rewardRedemptions, shopMap, programMap]);

  if (loading) {
    return <PageLoader label="Loading customer profile and memberships..." />;
  }

  if (!customer) {
    return (
      <div className="rounded-2xl bg-white border border-gray-200 p-8">
        <EmptyState
          title="Customer not found"
          description={`No customer found with ID "${customerId}".`}
          action={
            <Link
              to="/customers"
              className="px-4 py-2 rounded-xl bg-[#111317] text-white text-xs font-semibold hover:bg-[#F75D3E]"
            >
              Back to Customers
            </Link>
          }
        />
      </div>
    );
  }

  const summary = customerStatsMap[customer.id] || {
    totalShopMemberships: 0,
    totalUniqueShops: 0,
    activeMemberships: 0,
    totalStampsCollected: 0,
    totalRewardsReady: 0,
    totalRewardsRedeemed: 0,
    lastActivity: customer.registrationDate,
  };

  const targetStatus = customer.status === 'Active' ? 'Blocked' : 'Active';

  const handleConfirmStatus = async () => {
    setActionLoading(true);
    await changeCustomerStatus(customer.id, targetStatus);
    setActionLoading(false);
    setConfirmOpen(false);
  };

  const handleOpenEdit = () => {
    setEditForm({
      name: customer.name,
      mobile: customer.mobile,
      email: customer.email || '',
    });
    setEditError('');
    setEditOpen(true);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setEditError('');
    if (!editForm.name.trim()) {
      setEditError('Customer name is required.');
      return;
    }
    setSaving(true);
    const res = await updateCustomer(customer.id, editForm);
    setSaving(false);
    if (!res.ok) {
      setEditError(res.error);
      return;
    }
    setEditOpen(false);
  };

  const handleConfirmDelete = async () => {
    setActionLoading(true);
    await deleteCustomer(customer.id);
    setActionLoading(false);
    setDeleteOpen(false);
    navigate('/customers');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('/customers')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-gray-600 hover:text-[#111317] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to All Customers
        </button>
      </div>

      {/* Section 1: Customer Profile */}
      <section className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3.5 sm:p-6 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-[#F75D3E] text-white font-display font-bold text-base sm:text-lg flex items-center justify-center shrink-0 shadow-xs">
              {getInitials(customer.name)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-2xl font-display font-extrabold text-[#111317]">
                  {customer.name}
                </h2>
                <StatusBadge status={customer.status} size="sm" />
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] sm:text-xs text-gray-600">
                <span className="font-mono font-semibold text-gray-700">{customer.id}</span>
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
                  Joined {formatDate(customer.registrationDate)}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenEdit}
              className="inline-flex items-center justify-center gap-1 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold border border-gray-200 bg-white text-[#111317] hover:bg-gray-50 cursor-pointer"
            >
              <Edit3 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              Edit
            </button>

            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className={`inline-flex items-center justify-center gap-1 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold border transition-colors cursor-pointer ${
                customer.status === 'Active'
                  ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              }`}
            >
              {customer.status === 'Active' ? (
                <>
                  <Ban className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  Block
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  Activate
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="inline-flex items-center justify-center gap-1 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              Delete
            </button>
          </div>
        </div>

        {/* Section 4: Customer Summary Strip */}
        <div className="mt-4 sm:mt-6 pt-4 sm:pt-5 border-t border-gray-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3.5">
          <div className="rounded-xl bg-[#F8F9FB] p-3.5">
            <p className="text-[11px] text-gray-500 font-medium">Total Shops Joined</p>
            <p className="mt-1 text-lg font-display font-extrabold text-[#111317] tabular-nums">
              {summary.totalUniqueShops}
            </p>
          </div>
          <div className="rounded-xl bg-[#F8F9FB] p-3.5">
            <p className="text-[11px] text-gray-500 font-medium">Active Memberships</p>
            <p className="mt-1 text-lg font-display font-extrabold text-[#111317] tabular-nums">
              {summary.activeMemberships}
            </p>
          </div>
          <div className="rounded-xl bg-[#FFF1EE] border border-[#F75D3E]/20 p-3.5">
            <p className="text-[11px] text-[#F75D3E] font-semibold">Stamps Collected</p>
            <p className="mt-1 text-lg font-display font-extrabold text-[#111317] tabular-nums">
              {formatNumber(summary.totalStampsCollected)}
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/70 p-3.5">
            <p className="text-[11px] text-emerald-700 font-semibold">Rewards Ready</p>
            <p className="mt-1 text-lg font-display font-extrabold text-emerald-900 tabular-nums">
              {summary.totalRewardsReady}
            </p>
          </div>
          <div className="rounded-xl bg-[#F8F9FB] p-3.5">
            <p className="text-[11px] text-gray-500 font-medium">Rewards Redeemed</p>
            <p className="mt-1 text-lg font-display font-extrabold text-[#111317] tabular-nums">
              {summary.totalRewardsRedeemed}
            </p>
          </div>
          <div className="rounded-xl bg-[#F8F9FB] p-3.5">
            <p className="text-[11px] text-gray-500 font-medium">Last Activity</p>
            <p className="mt-1.5 text-xs font-bold text-[#111317] tabular-nums">
              {formatDate(summary.lastActivity)}
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: Enrolled Shops and Loyalty Programs */}
      <section className="space-y-4">
        <div>
          <h3 className="text-lg font-display font-bold text-[#111317]">
            Enrolled Shops & Loyalty Programs ({customerMemberships.length})
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Each shop membership maintains an independent stamp balance and reward lifecycle.
          </p>
        </div>

        {customerMemberships.length === 0 ? (
          <div className="rounded-2xl bg-white border border-gray-200">
            <EmptyState
              icon={Layers}
              title="No shop memberships yet"
              description="This customer has not enrolled in any shop loyalty program."
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-5">
            {customerMemberships.map((m, idx) => (
              <div
                key={m.id}
                className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3.5 sm:p-5 shadow-2xs hover:border-[#F75D3E]/50 hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <ShopAvatar
                        name={m.shop?.name || 'Shop'}
                        color={m.shop?.logoColor}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 truncate">
                          #{idx + 1} • {m.shop?.category}
                        </p>
                        <Link
                          to={`/shops/${m.shop?.id}`}
                          className="text-sm sm:text-base font-display font-bold text-[#111317] hover:text-[#F75D3E] transition-colors truncate block"
                        >
                          {m.shop?.name}
                        </Link>
                      </div>
                    </div>
                    <StatusBadge status={m.rewardStatus} size="sm" />
                  </div>

                  <div className="mt-3 rounded-xl bg-[#F8F9FB] border border-gray-100 px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] sm:text-xs font-bold text-[#111317] flex items-center gap-1 truncate">
                        <Award className="w-3 h-3 text-[#F75D3E] shrink-0" />
                        <span className="truncate">{m.program?.name}</span>
                      </span>
                      <span className="text-[10px] font-medium text-gray-500 shrink-0">
                        {formatDate(m.enrollmentDate)}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-gray-600 flex items-center gap-1 truncate">
                      <Gift className="w-3 h-3 text-[#F75D3E] shrink-0" />
                      <span className="font-semibold text-[#111317] truncate">{m.program?.rewardName}</span>
                    </p>
                  </div>

                  <div className="mt-3">
                    <ProgressBar size="sm" current={m.currentStamps} total={m.required} />
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 text-center rounded-xl border border-gray-100 py-2.5 px-2">
                    <div>
                      <p className="text-[10px] text-gray-500">Remaining</p>
                      <p className="text-sm font-bold text-[#F75D3E] tabular-nums">
                        {m.remaining}
                      </p>
                    </div>
                    <div className="border-x border-gray-100">
                      <p className="text-[10px] text-gray-500">Total Visits</p>
                      <p className="text-sm font-bold text-[#111317] tabular-nums">
                        {m.totalVisits}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-500">Last Visit</p>
                      <p className="text-[11px] font-semibold text-[#111317] tabular-nums mt-0.5">
                        {formatDate(m.lastVisitDate)}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                  <span className="font-mono text-[11px] text-gray-400">{m.id}</span>
                  <Link
                    to={`/shops/${m.shopId}/programs/${m.programId}/memberships/${m.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#F75D3E] hover:text-[#E5492B]"
                  >
                    Stamp History
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 3: Customer Activity History */}
      <section className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-5 sm:p-6 shadow-2xs">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-base font-display font-bold text-[#111317]">
              Customer Activity History
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Complete chronological platform activity across all shops
            </p>
          </div>
          <span className="text-xs font-semibold text-gray-500 tabular-nums">
            {customerActivity.length} Events
          </span>
        </div>

        <div className="relative pl-6 space-y-4 max-h-[420px] overflow-y-auto pr-2 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-px before:bg-gray-200">
          {customerActivity.map((ev) => {
            const dotCls =
              ev.kind === 'redemption'
                ? 'bg-emerald-500 ring-emerald-100'
                : ev.kind === 'stamp'
                ? 'bg-[#F75D3E] ring-[#FFF1EE]'
                : ev.kind === 'joined'
                ? 'bg-blue-500 ring-blue-100'
                : 'bg-[#111317] ring-gray-200';
            return (
              <div key={ev.id} className="relative">
                <span
                  className={`absolute -left-[21px] top-1.5 w-3 h-3 rounded-full ring-4 ${dotCls}`}
                />
                <div className="rounded-xl bg-[#F8F9FB] border border-gray-100 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#111317]">{ev.title}</p>
                    <p className="text-xs text-gray-600 mt-0.5">{ev.detail}</p>
                  </div>
                  <span className="text-[11px] text-gray-400 tabular-nums shrink-0 inline-flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatDateTime(ev.timestamp)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title={
          customer.status === 'Active'
            ? `Block ${customer.name}?`
            : `Activate ${customer.name}?`
        }
        message={
          customer.status === 'Active'
            ? 'Blocking this customer prevents them from earning or redeeming stamps across Once More until reactivated.'
            : 'Activating this customer restores access to all their loyalty memberships.'
        }
        confirmLabel={customer.status === 'Active' ? 'Block Customer' : 'Activate Customer'}
        tone={customer.status === 'Active' ? 'danger' : 'primary'}
        loading={actionLoading}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleConfirmStatus}
      />

      <ConfirmDialog
        open={deleteOpen}
        title={`Delete ${customer.name}?`}
        message="This permanently removes this customer and all their memberships, stamp transactions, and redemptions from MySQL."
        confirmLabel="Delete Permanently"
        tone="danger"
        loading={actionLoading}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
      />

      <Modal
        open={editOpen}
        title={`Edit ${customer.name}`}
        subtitle={`Updating customer profile (${customer.id})`}
        onClose={() => setEditOpen(false)}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name *</label>
            <input
              type="text"
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Mobile *</label>
            <input
              type="text"
              value={editForm.mobile}
              onChange={(e) => setEditForm({ ...editForm, mobile: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Email</label>
            <input
              type="email"
              value={editForm.email}
              onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
          </div>
          {editError && <p className="text-xs font-medium text-rose-600">{editError}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#111317] hover:bg-[#F75D3E] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Changes
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
