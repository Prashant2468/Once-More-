import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Edit3,
  Users,
  Power,
  Gift,
  Award,
  Palette,
  Loader2,
  Upload,
  Trash2,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import {
  StatusBadge,
  Modal,
  ConfirmDialog,
  EmptyState,
  PageLoader,
} from '../../components/ui';
import { formatDate, formatNumber } from '../../utils/formatters';
import { fileToBase64Image } from '../../utils/image';

const REWARD_TYPES = [
  'Free Item',
  'Discount Percentage',
  'Fixed Discount',
  'Custom Reward',
];

const EMPTY_FORM = {
  name: '',
  description: '',
  programImageUrl: '',
  requiredStamps: '10',
  rewardTitle: '',
  rewardDescription: '',
  rewardType: 'Free Item',
  rewardValue: '',
  minPurchaseAmount: '',
  earningRules: 'Collect 1 stamp on every eligible visit at the counter.',
  stampCooldownHours: '12',
  status: 'Active',
};

export function ShopkeeperProgramsPage() {
  const navigate = useNavigate();
  const {
    activeShopId,
    shopMap,
    programs,
    programStatsMap,
    createProgram,
    updateProgram,
    toggleProgramStatus,
    deleteProgram,
  } = useAdmin();

  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProgram, setEditingProgram] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmToggle, setConfirmToggle] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 150);
    return () => clearTimeout(t);
  }, [activeShopId]);

  const shop = shopMap[activeShopId];
  const shopPrograms = useMemo(
    () => programs.filter((p) => p.shopId === activeShopId),
    [programs, activeShopId]
  );

  const openCreate = () => {
    setEditingProgram(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setModalOpen(true);
  };

  const openEdit = (prog) => {
    setEditingProgram(prog);
    setForm({
      name: prog.name,
      description: prog.description,
      programImageUrl: prog.programImageUrl || '',
      requiredStamps: String(prog.requiredStamps),
      rewardTitle: prog.rewardTitle || prog.rewardName,
      rewardDescription: prog.rewardDescription || '',
      rewardType: REWARD_TYPES.includes(prog.rewardType) ? prog.rewardType : 'Free Item',
      rewardValue: prog.rewardValue || '',
      minPurchaseAmount: prog.minPurchaseAmount ? String(prog.minPurchaseAmount) : '',
      earningRules: prog.earningRules || '',
      stampCooldownHours:
        prog.stampCooldownHours !== undefined && prog.stampCooldownHours !== null
          ? String(prog.stampCooldownHours)
          : '12',
      status: prog.status,
    });
    setErrors({});
    setModalOpen(true);
  };

  const handleImage = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await fileToBase64Image(file);
      if (base64) setForm((p) => ({ ...p, programImageUrl: base64 }));
    } catch {
      // Ignore failed image read
    }
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Program name is required.';
    if (!form.description.trim()) e.description = 'Description is required.';
    const stamps = Number(form.requiredStamps);
    if (!stamps || stamps < 2 || stamps > 20) {
      e.requiredStamps = 'Stamps required must be between 2 and 20.';
    }
    const cooldown = Number(form.stampCooldownHours);
    if (form.stampCooldownHours === '' || Number.isNaN(cooldown) || cooldown < 0 || cooldown > 168) {
      e.stampCooldownHours = 'Cooldown timer must be between 0 and 168 hours.';
    }
    if (!form.rewardTitle.trim()) e.rewardTitle = 'Reward title is required.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      if (editingProgram) {
        await updateProgram(editingProgram.id, {
          name: form.name.trim(),
          description: form.description.trim(),
          programImageUrl: form.programImageUrl,
          requiredStamps: Number(form.requiredStamps),
          rewardTitle: form.rewardTitle.trim(),
          rewardDescription: form.rewardDescription.trim(),
          rewardType: form.rewardType,
          rewardValue: form.rewardValue.trim(),
          minPurchaseAmount: form.minPurchaseAmount ? Number(form.minPurchaseAmount) : 0,
          earningRules: form.earningRules.trim(),
          stampCooldownHours: Math.max(0, Math.min(168, Number(form.stampCooldownHours) || 0)),
          status: form.status,
        });
      } else {
        await createProgram(activeShopId, form);
      }
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteProgram(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <PageLoader label="Loading your loyalty programs..." />;
  }

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg sm:text-xl font-display font-bold text-[#111317]">
            {shop?.name} — Loyalty Programs
          </h2>
          <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">
            Create stamp cards for different products, combos, or VIP tiers.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F75D3E] hover:bg-[#E5492B] text-white text-xs sm:text-sm font-semibold shadow-sm shadow-[#F75D3E]/20 transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Create Loyalty Program
        </button>
      </div>

      {shopPrograms.length === 0 ? (
        <div className="rounded-2xl bg-white border border-gray-200">
          <EmptyState
            icon={Award}
            title="No loyalty programs yet"
            description="Create your first digital stamp card so customers can scan and collect stamps."
            action={
              <button
                type="button"
                onClick={openCreate}
                className="px-4 py-2 rounded-xl bg-[#F75D3E] text-white text-xs font-semibold cursor-pointer"
              >
                Create First Program
              </button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-5">
          {shopPrograms.map((prog) => {
            const pStats = programStatsMap[prog.id] || {
              totalEnrolled: 0,
              activeCustomers: 0,
              totalStampsIssued: 0,
              totalRewardsRedeemed: 0,
            };
            const nextStatus = prog.status === 'Active' ? 'Inactive' : 'Active';

            return (
              <div
                key={prog.id}
                className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3.5 sm:p-5 shadow-2xs flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
                      {prog.programImageUrl ? (
                        <img
                          src={prog.programImageUrl}
                          alt={prog.name}
                          className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl object-cover border border-gray-200 shrink-0"
                        />
                      ) : (
                        <div
                          className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center text-white shrink-0 font-display font-bold"
                          style={{ backgroundColor: prog.cardDesign?.bgColor || '#F75D3E' }}
                        >
                          <Award className="w-4 h-4 sm:w-5 sm:h-5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <StatusBadge status={prog.status} size="sm" />
                          <span className="text-[10px] font-mono text-gray-400">{prog.id}</span>
                        </div>
                        <h3 className="mt-1 text-sm sm:text-base font-display font-bold text-[#111317] truncate">
                          {prog.name}
                        </h3>
                      </div>
                    </div>

                    <div className="px-2.5 py-1 rounded-lg bg-[#FFF1EE] border border-[#F75D3E]/20 text-right shrink-0">
                      <p className="text-[9px] font-semibold uppercase tracking-wider text-[#F75D3E]">
                        Stamps
                      </p>
                      <p className="text-xs sm:text-sm font-display font-extrabold text-[#111317] tabular-nums">
                        {prog.requiredStamps}
                      </p>
                    </div>
                  </div>

                  <p className="mt-2 text-[11px] sm:text-xs text-gray-600 leading-relaxed line-clamp-2">
                    {prog.description}
                  </p>

                  <div className="mt-2.5 rounded-xl bg-[#F8F9FB] border border-gray-100 px-3 py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Gift className="w-3.5 h-3.5 text-[#F75D3E] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] sm:text-xs font-bold text-[#111317] truncate">
                          {prog.rewardTitle || prog.rewardName}
                        </p>
                        <p className="text-[10px] text-gray-500 truncate">
                          {prog.rewardType}
                          {prog.minPurchaseAmount > 0
                            ? ` • Min ₹${prog.minPurchaseAmount}`
                            : ''}
                          {' • '}
                          {(prog.stampCooldownHours ?? 12) > 0
                            ? `${prog.stampCooldownHours ?? 12}h cooldown`
                            : 'No cooldown'}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] text-gray-400 shrink-0">
                      {formatDate(prog.createdAt)}
                    </span>
                  </div>

                  {/* Performance Strip */}
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center py-1.5 sm:py-2 rounded-xl border border-gray-100">
                    <div>
                      <p className="text-[10px] text-gray-500">Enrolled</p>
                      <p className="text-xs sm:text-sm font-bold text-[#111317] tabular-nums">
                        {pStats.totalEnrolled}
                      </p>
                    </div>
                    <div className="border-x border-gray-100">
                      <p className="text-[10px] text-gray-500">Stamps</p>
                      <p className="text-xs sm:text-sm font-bold text-[#F75D3E] tabular-nums">
                        {formatNumber(pStats.totalStampsIssued)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] text-gray-500">Redeemed</p>
                      <p className="text-xs sm:text-sm font-bold text-emerald-600 tabular-nums">
                        {pStats.totalRewardsRedeemed}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Action Buttons - Cleanly arranged grid on mobile, inline row on desktop */}
                <div className="mt-3 pt-2.5 border-t border-gray-100 grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center sm:justify-between gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(prog)}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-gray-200 text-[#111317] hover:bg-gray-50 cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/shopkeeper/customers?programId=${prog.id}`)}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#111317] text-white hover:bg-[#F75D3E] transition-colors cursor-pointer"
                  >
                    <Users className="w-3 h-3" />
                    Customers ({pStats.totalEnrolled})
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/shopkeeper/card-designer?programId=${prog.id}`)}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-[#FFF1EE] text-[#F75D3E] hover:bg-[#F75D3E] hover:text-white transition-colors cursor-pointer"
                  >
                    <Palette className="w-3 h-3" />
                    Design Card
                  </button>
                  <div className="flex items-center gap-1.5 sm:ml-auto">
                    <button
                      type="button"
                      onClick={() => setConfirmToggle({ prog, nextStatus })}
                      className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                        prog.status === 'Active'
                          ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      <Power className="w-3 h-3" />
                      {prog.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(prog)}
                      title={`Delete ${prog.name}`}
                      className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Program Modal */}
      <Modal
        open={modalOpen}
        title={editingProgram ? `Edit ${editingProgram.name}` : 'Create Loyalty Program'}
        subtitle="Configure stamp target, reward rules, and program availability."
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Program Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Coffee Rewards"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Number of Stamps Required *
              </label>
              <input
                type="number"
                min={2}
                max={20}
                value={form.requiredStamps}
                onChange={(e) => setForm({ ...form, requiredStamps: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {errors.requiredStamps && (
                <p className="text-xs text-rose-600 mt-1">{errors.requiredStamps}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Reward Title *
              </label>
              <input
                type="text"
                value={form.rewardTitle}
                onChange={(e) => setForm({ ...form, rewardTitle: e.target.value })}
                placeholder="e.g. 1 Free Coffee"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {errors.rewardTitle && (
                <p className="text-xs text-rose-600 mt-1">{errors.rewardTitle}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Reward Type
              </label>
              <select
                value={form.rewardType}
                onChange={(e) => setForm({ ...form, rewardType: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              >
                {REWARD_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Reward Value (if applicable)
              </label>
              <input
                type="text"
                value={form.rewardValue}
                onChange={(e) => setForm({ ...form, rewardValue: e.target.value })}
                placeholder="e.g. 20% or ₹200"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Minimum Purchase Amount (₹, optional)
              </label>
              <input
                type="number"
                min={0}
                value={form.minPurchaseAmount}
                onChange={(e) => setForm({ ...form, minPurchaseAmount: e.target.value })}
                placeholder="e.g. 199"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Program Description *
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe how customers earn stamps and enjoy rewards..."
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
            {errors.description && (
              <p className="text-xs text-rose-600 mt-1">{errors.description}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Reward Description
              </label>
              <input
                type="text"
                value={form.rewardDescription}
                onChange={(e) => setForm({ ...form, rewardDescription: e.target.value })}
                placeholder="Valid on any regular beverage"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Stamp Earning Rules
              </label>
              <input
                type="text"
                value={form.earningRules}
                onChange={(e) => setForm({ ...form, earningRules: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Stamp Cooldown Timer (Hours)
              </label>
              <input
                type="number"
                min={0}
                max={168}
                value={form.stampCooldownHours}
                onChange={(e) => setForm({ ...form, stampCooldownHours: e.target.value })}
                placeholder="12"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              <p className="text-[10px] text-gray-400 mt-1">
                Wait time after stamp approval or reward redemption (default 12 hrs, 0 = instant)
              </p>
              {errors.stampCooldownHours && (
                <p className="text-xs text-rose-600 mt-1">{errors.stampCooldownHours}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Program Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Program Image (Optional)
              </label>
              <label className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-dashed border-gray-300 bg-[#F8F9FB] hover:bg-gray-100 text-xs font-semibold text-gray-700 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#F75D3E]" />
                {form.programImageUrl ? 'Image Selected (Change)' : 'Upload Program Image'}
                <input type="file" accept="image/*" className="hidden" onChange={handleImage} />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-gray-200 text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold bg-[#F75D3E] hover:bg-[#E5492B] text-white cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {editingProgram ? 'Save Changes' : 'Create Program'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmToggle)}
        title={
          confirmToggle?.nextStatus === 'Inactive'
            ? `Deactivate "${confirmToggle?.prog.name}"?`
            : `Activate "${confirmToggle?.prog.name}"?`
        }
        message={
          confirmToggle?.nextStatus === 'Inactive'
            ? 'Deactivating pauses new enrollments and stamps. All existing customer stamp balances and transaction histories are safely preserved.'
            : 'Activating makes this loyalty program visible and usable for customers.'
        }
        confirmLabel={
          confirmToggle?.nextStatus === 'Inactive' ? 'Deactivate Program' : 'Activate Program'
        }
        tone={confirmToggle?.nextStatus === 'Inactive' ? 'warning' : 'primary'}
        onCancel={() => setConfirmToggle(null)}
        onConfirm={async () => {
          await toggleProgramStatus(confirmToggle.prog.id, confirmToggle.nextStatus);
          setConfirmToggle(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name}"?`}
        message="This permanently removes this loyalty program, its card design, and enrolled memberships from MySQL."
        confirmLabel="Delete Program"
        tone="danger"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
