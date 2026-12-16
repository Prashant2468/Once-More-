import React, { useMemo, useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Edit3,
  Power,
  Ban,
  Mail,
  Phone,
  MapPin,
  Calendar,
  User,
  Award,
  Users,
  Stamp,
  Gift,
  CheckCircle2,
  ArrowRight,
  Loader2,
  Trash2,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { BUSINESS_CATEGORIES, SUBSCRIPTION_PLANS } from '../utils/constants';
import {
  StatusBadge,
  PlanBadge,
  ShopAvatar,
  StatCard,
  ConfirmDialog,
  Modal,
  EmptyState,
  PageLoader,
} from '../components/ui';
import { formatDate, formatNumber } from '../utils/formatters';

export function ShopDetailsPage() {
  const { shopId } = useParams();
  const navigate = useNavigate();
  const {
    shopMap,
    programs,
    shopStatsMap,
    programStatsMap,
    updateShop,
    changeShopStatus,
    deleteShop,
  } = useAdmin();

  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmAction, setConfirmAction] = useState(null); // { type, status, title, message, tone, confirmLabel }
  const [actionLoading, setActionLoading] = useState(false);

  const shop = shopMap[shopId];

  const [editForm, setEditForm] = useState({
    name: '',
    ownerName: '',
    ownerMobile: '',
    ownerEmail: '',
    category: 'Cafe',
    address: '',
    subscriptionPlan: 'Growth',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 150);
    return () => clearTimeout(t);
  }, [shopId]);

  useEffect(() => {
    if (shop) {
      setEditForm({
        name: shop.name,
        ownerName: shop.ownerName,
        ownerMobile: shop.ownerMobile,
        ownerEmail: shop.ownerEmail,
        category: shop.category,
        address: shop.address,
        subscriptionPlan: shop.subscriptionPlan,
      });
    }
  }, [shop]);

  const shopPrograms = useMemo(
    () => programs.filter((p) => p.shopId === shopId),
    [programs, shopId]
  );

  if (loading) {
    return <PageLoader label="Loading shop profile and loyalty programs..." />;
  }

  if (!shop) {
    return (
      <div className="rounded-2xl bg-white border border-gray-200 p-8">
        <EmptyState
          title="Shop not found"
          description={`We couldn't find any shop matching ID "${shopId}".`}
          action={
            <Link
              to="/shops"
              className="px-4 py-2 rounded-xl bg-[#111317] text-white text-xs font-semibold hover:bg-[#F75D3E]"
            >
              Back to Shops
            </Link>
          }
        />
      </div>
    );
  }

  const stats = shopStatsMap[shop.id] || {
    totalPrograms: 0,
    activePrograms: 0,
    totalUniqueCustomers: 0,
    totalStampsIssued: 0,
    totalRewardsRedeemed: 0,
  };

  const validateEdit = () => {
    const e = {};
    if (!editForm.name.trim()) e.name = 'Shop name is required.';
    if (!editForm.ownerName.trim()) e.ownerName = 'Owner name is required.';
    if (!/^\+?[\d\s-]{10,16}$/.test(editForm.ownerMobile.trim())) {
      e.ownerMobile = 'Enter a valid mobile number.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editForm.ownerEmail.trim())) {
      e.ownerEmail = 'Enter a valid email address.';
    }
    if (!editForm.address.trim()) e.address = 'Address is required.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSaveEdit = async (ev) => {
    ev.preventDefault();
    if (!validateEdit()) return;
    setSaving(true);
    try {
      await updateShop(shop.id, {
        name: editForm.name.trim(),
        ownerName: editForm.ownerName.trim(),
        ownerMobile: editForm.ownerMobile.trim(),
        ownerEmail: editForm.ownerEmail.trim(),
        category: editForm.category,
        address: editForm.address.trim(),
        subscriptionPlan: editForm.subscriptionPlan,
      });
      setEditOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const triggerStatusChange = (targetStatus) => {
    if (targetStatus === 'Active') {
      setConfirmAction({
        type: 'status',
        status: 'Active',
        title: `Activate ${shop.name}?`,
        message: 'Activating this shop will re-enable its storefront and active loyalty programs.',
        tone: 'primary',
        confirmLabel: 'Activate Shop',
      });
    } else if (targetStatus === 'Inactive') {
      setConfirmAction({
        type: 'status',
        status: 'Inactive',
        title: `Deactivate ${shop.name}?`,
        message: 'Deactivating this shop pauses new stamp issuances while preserving all historical data.',
        tone: 'warning',
        confirmLabel: 'Deactivate Shop',
      });
    } else {
      setConfirmAction({
        type: 'status',
        status: 'Suspended',
        title: `Suspend ${shop.name}?`,
        message:
          'Suspending this shop will immediately lock all loyalty operations for this merchant until reviewed.',
        tone: 'danger',
        confirmLabel: 'Suspend Shop',
      });
    }
  };

  const triggerDeleteShop = () => {
    setConfirmAction({
      type: 'delete',
      title: `Delete ${shop.name}?`,
      message:
        'This permanently deletes this shop, its owner account, all loyalty programs, memberships, and transactions from MySQL.',
      tone: 'danger',
      confirmLabel: 'Delete Permanently',
    });
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    setActionLoading(true);
    try {
      if (confirmAction.type === 'delete') {
        await deleteShop(shop.id);
        setConfirmAction(null);
        navigate('/shops');
      } else {
        await changeShopStatus(shop.id, confirmAction.status);
        setConfirmAction(null);
      }
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Back Bar */}
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigate('/shops')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-gray-600 hover:text-[#111317] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to All Shops
        </button>
      </div>

      {/* Section 1: Shop Profile */}
      <section className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3.5 sm:p-6 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 sm:gap-6">
          <div className="flex items-start gap-3 sm:gap-5">
            <ShopAvatar name={shop.name} color={shop.logoColor} size="md" />
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
                <h2 className="text-base sm:text-2xl font-display font-extrabold text-[#111317]">
                  {shop.name}
                </h2>
                <StatusBadge status={shop.status} size="sm" />
                <PlanBadge plan={`${shop.subscriptionPlan} Plan`} />
              </div>
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] sm:text-xs text-gray-500">
                <span className="font-mono font-semibold text-gray-700">{shop.id}</span>
                <span>•</span>
                <span className="font-medium text-gray-700">{shop.category}</span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-gray-400" />
                  {formatDate(shop.registrationDate)}
                </span>
              </div>
            </div>
          </div>

          {/* Shop Actions - 2-col grid on mobile */}
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold border border-gray-200 bg-white text-[#111317] hover:bg-gray-50 transition-colors cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              Edit Details
            </button>

            {shop.status === 'Active' ? (
              <button
                type="button"
                onClick={() => triggerStatusChange('Inactive')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer"
              >
                <Power className="w-3.5 h-3.5" />
                Deactivate
              </button>
            ) : (
              <button
                type="button"
                onClick={() => triggerStatusChange('Active')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
              >
                <Power className="w-3.5 h-3.5" />
                Activate
              </button>
            )}

            {shop.status !== 'Suspended' && (
              <button
                type="button"
                onClick={() => triggerStatusChange('Suspended')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
              >
                <Ban className="w-3.5 h-3.5" />
                Suspend
              </button>
            )}

            <button
              type="button"
              onClick={triggerDeleteShop}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        </div>

        {/* Owner & Address Details Grid */}
        <div className="mt-4 sm:mt-6 pt-4 sm:pt-5 border-t border-gray-100 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          <div className="rounded-xl bg-[#F8F9FB] p-2.5 sm:p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1">
              <User className="w-3 h-3 text-[#F75D3E]" />
              Shop Owner
            </p>
            <p className="mt-1 text-xs sm:text-sm font-semibold text-[#111317] truncate">{shop.ownerName}</p>
          </div>

          <div className="rounded-xl bg-[#F8F9FB] p-2.5 sm:p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1">
              <Phone className="w-3 h-3 text-[#F75D3E]" />
              Mobile
            </p>
            <p className="mt-1 text-xs sm:text-sm font-semibold text-[#111317] tabular-nums truncate">
              {shop.ownerMobile}
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F9FB] p-2.5 sm:p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1">
              <Mail className="w-3 h-3 text-[#F75D3E]" />
              Email
            </p>
            <p className="mt-1 text-xs sm:text-sm font-semibold text-[#111317] truncate">
              {shop.ownerEmail}
            </p>
          </div>

          <div className="rounded-xl bg-[#F8F9FB] p-2.5 sm:p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#F75D3E]" />
              Address
            </p>
            <p className="mt-1 text-[11px] sm:text-xs font-medium text-gray-700 leading-snug line-clamp-2">{shop.address}</p>
          </div>
        </div>
      </section>

      {/* Section 2: Shop Statistics (2-col pairs on mobile) */}
      <section aria-label="Shop Statistics" className="grid grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-4">
        <StatCard
          title="Total Programs"
          value={formatNumber(stats.totalPrograms)}
          icon={Award}
        />
        <StatCard
          title="Active Programs"
          value={formatNumber(stats.activePrograms)}
          icon={CheckCircle2}
        />
        <StatCard
          title="Unique Customers"
          value={formatNumber(stats.totalUniqueCustomers)}
          icon={Users}
        />
        <StatCard
          title="Stamps Issued"
          value={formatNumber(stats.totalStampsIssued)}
          icon={Stamp}
          accent
        />
        <StatCard
          title="Rewards Redeemed"
          value={formatNumber(stats.totalRewardsRedeemed)}
          icon={Gift}
        />
      </section>

      {/* Section 3: Loyalty Programs */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-display font-bold text-[#111317]">
              Loyalty Programs ({shopPrograms.length})
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Select any loyalty program below to view enrolled customers and individual stamp progress.
            </p>
          </div>
        </div>

        {shopPrograms.length === 0 ? (
          <div className="rounded-2xl bg-white border border-gray-200">
            <EmptyState
              icon={Award}
              title="No loyalty programs created yet"
              description="This shop has not configured any digital stamp cards yet."
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {shopPrograms.map((program) => {
              const pStats = programStatsMap[program.id] || {
                totalEnrolled: 0,
                activeCustomers: 0,
                totalStampsIssued: 0,
                totalRewardsRedeemed: 0,
              };
              return (
                <Link
                  key={program.id}
                  to={`/shops/${shop.id}/programs/${program.id}`}
                  className="group rounded-2xl bg-white border border-[#E5E7EB]/90 p-3.5 sm:p-5 shadow-2xs hover:border-[#F75D3E]/50 hover:shadow-md transition-all duration-200 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2.5">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-md bg-gray-100 text-gray-600">
                            {program.id}
                          </span>
                          <StatusBadge status={program.status} size="sm" />
                        </div>
                        <h4 className="mt-1.5 text-sm sm:text-base font-display font-bold text-[#111317] group-hover:text-[#F75D3E] transition-colors">
                          {program.name}
                        </h4>
                      </div>
                      <div className="px-2.5 py-1 rounded-xl bg-[#FFF1EE] border border-[#F75D3E]/20 text-right shrink-0">
                        <p className="text-[9px] font-semibold uppercase tracking-wider text-[#F75D3E]">
                          Goal
                        </p>
                        <p className="text-xs sm:text-sm font-display font-extrabold text-[#111317] tabular-nums">
                          {program.requiredStamps} Stamps
                        </p>
                      </div>
                    </div>

                    <p className="mt-1.5 text-[11px] sm:text-xs text-gray-600 leading-relaxed line-clamp-2">
                      {program.description}
                    </p>

                    {/* Reward Highlight */}
                    <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#F8F9FB] border border-gray-100 px-3 py-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Gift className="w-3.5 h-3.5 text-[#F75D3E] shrink-0" />
                        <span className="text-[11px] sm:text-xs font-semibold text-[#111317] truncate">
                          {program.rewardName}
                        </span>
                      </div>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-white border border-gray-200 text-gray-600 shrink-0">
                        {program.rewardType}
                      </span>
                    </div>
                  </div>

                  {/* Program Metrics */}
                  <div className="mt-3 pt-2.5 border-t border-gray-100">
                    <div className="grid grid-cols-4 gap-1.5 text-center">
                      <div>
                        <p className="text-[10px] text-gray-500">Enrolled</p>
                        <p className="text-xs sm:text-sm font-bold text-[#111317] tabular-nums mt-0.5">
                          {pStats.totalEnrolled}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500">Active</p>
                        <p className="text-xs sm:text-sm font-bold text-emerald-600 tabular-nums mt-0.5">
                          {pStats.activeCustomers}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500">Stamps</p>
                        <p className="text-xs sm:text-sm font-bold text-[#F75D3E] tabular-nums mt-0.5">
                          {formatNumber(pStats.totalStampsIssued)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-gray-500">Redeemed</p>
                        <p className="text-sm font-bold text-[#111317] tabular-nums mt-0.5">
                          {pStats.totalRewardsRedeemed}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between text-xs">
                      <span className="text-gray-400">
                        Created {formatDate(program.createdAt)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#F75D3E] group-hover:translate-x-0.5 transition-transform">
                        Manage Customers
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Edit Shop Details Modal */}
      <Modal
        open={editOpen}
        title="Edit Shop Details"
        subtitle={`Updating profile for ${shop.name} (${shop.id})`}
        onClose={() => setEditOpen(false)}
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Shop Name *
              </label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Business Category
              </label>
              <select
                value={editForm.category}
                onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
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
                Owner Name *
              </label>
              <input
                type="text"
                value={editForm.ownerName}
                onChange={(e) => setEditForm({ ...editForm, ownerName: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {errors.ownerName && <p className="text-xs text-rose-600 mt-1">{errors.ownerName}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Owner Mobile *
              </label>
              <input
                type="text"
                value={editForm.ownerMobile}
                onChange={(e) => setEditForm({ ...editForm, ownerMobile: e.target.value })}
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
                value={editForm.ownerEmail}
                onChange={(e) => setEditForm({ ...editForm, ownerEmail: e.target.value })}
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
                value={editForm.subscriptionPlan}
                onChange={(e) => setEditForm({ ...editForm, subscriptionPlan: e.target.value })}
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
              Complete Address *
            </label>
            <textarea
              rows={2}
              value={editForm.address}
              onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
            {errors.address && <p className="text-xs text-rose-600 mt-1">{errors.address}</p>}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-gray-200 text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold bg-[#111317] hover:bg-[#F75D3E] text-white transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      {/* Status Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title}
        message={confirmAction?.message}
        confirmLabel={confirmAction?.confirmLabel}
        tone={confirmAction?.tone}
        loading={actionLoading}
        onCancel={() => setConfirmAction(null)}
        onConfirm={handleConfirmAction}
      />
    </div>
  );
}
