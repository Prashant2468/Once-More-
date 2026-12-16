import React, { useMemo, useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Save,
  RotateCcw,
  Eye,
  Upload,
  Trash2,
  Coffee,
  Star,
  Heart,
  Award,
  Stamp,
  Sparkles,
  Check,
  Loader2,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { WALLET_CARD_THEMES } from '../../utils/constants';
import { fileToBase64Image } from '../../utils/image';
import { WalletCardPreview } from '../../components/WalletCardPreview';
import { Modal, EmptyState, PageLoader } from '../../components/ui';

const STAMP_ICONS = [
  { key: 'coffee', label: 'Coffee', icon: Coffee },
  { key: 'stamp', label: 'Stamp', icon: Stamp },
  { key: 'star', label: 'Star', icon: Star },
  { key: 'heart', label: 'Heart', icon: Heart },
  { key: 'award', label: 'Award', icon: Award },
  { key: 'sparkles', label: 'Sparkle', icon: Sparkles },
];

export function WalletCardDesignerPage() {
  const [searchParams] = useSearchParams();
  const {
    activeShopId,
    shopMap,
    programs,
    updateShop,
    updateProgram,
    saveProgramCardDesign,
    showToast,
  } = useAdmin();

  const shop = shopMap[activeShopId];
  const shopPrograms = useMemo(
    () => programs.filter((p) => p.shopId === activeShopId),
    [programs, activeShopId]
  );

  const initialProgId =
    searchParams.get('programId') &&
    shopPrograms.some((p) => p.id === searchParams.get('programId'))
      ? searchParams.get('programId')
      : shopPrograms[0]?.id || '';

  const [selectedProgramId, setSelectedProgramId] = useState(initialProgId);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [sampleStamps, setSampleStamps] = useState(6);

  const selectedProgram = useMemo(
    () => shopPrograms.find((p) => p.id === selectedProgramId) || shopPrograms[0],
    [shopPrograms, selectedProgramId]
  );

  const [design, setDesign] = useState({});
  const [progMeta, setProgMeta] = useState({
    name: '',
    description: '',
    rewardTitle: '',
    requiredStamps: 10,
  });

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 150);
    return () => clearTimeout(t);
  }, [activeShopId]);

  useEffect(() => {
    if (selectedProgram) {
      setDesign({ ...(selectedProgram.cardDesign || {}) });
      setProgMeta({
        name: selectedProgram.name,
        description: selectedProgram.description,
        rewardTitle: selectedProgram.rewardTitle || selectedProgram.rewardName,
        requiredStamps: selectedProgram.requiredStamps,
      });
      setSampleStamps(Math.min(selectedProgram.requiredStamps, Math.max(2, Math.round(selectedProgram.requiredStamps * 0.6))));
    }
  }, [selectedProgram]);

  if (loading) {
    return <PageLoader label="Loading Wallet Card Designer..." />;
  }

  if (!selectedProgram) {
    return (
      <div className="rounded-2xl bg-white border border-gray-200 p-8">
        <EmptyState
          title="No loyalty programs found"
          description="Create a loyalty program first before designing its digital wallet card."
        />
      </div>
    );
  }

  const applyTheme = (themeKey) => {
    const theme = WALLET_CARD_THEMES[themeKey];
    if (!theme) return;
    setDesign((prev) => ({
      ...prev,
      themeKey,
      bgColor: theme.bgColor,
      gradientEnd: theme.gradientEnd,
      useGradient: theme.useGradient,
      primaryTextColor: theme.primaryTextColor,
      secondaryTextColor: theme.secondaryTextColor,
      borderStyle: theme.borderStyle,
      stampActiveColor: theme.stampActiveColor,
      stampInactiveColor: theme.stampInactiveColor,
    }));
  };

  const handleImageUpload = async (target, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const result = await fileToBase64Image(file);
      if (!result) return;
      if (target === 'logo') {
        updateShop(shop.id, { logoUrl: result });
      } else {
        setDesign((prev) => ({ ...prev, bgImageUrl: result }));
      }
    } catch {
      // Ignore failed image read
    }
  };

  const handleReset = () => {
    setDesign({ ...(selectedProgram.cardDesign || {}) });
    setProgMeta({
      name: selectedProgram.name,
      description: selectedProgram.description,
      rewardTitle: selectedProgram.rewardTitle || selectedProgram.rewardName,
      requiredStamps: selectedProgram.requiredStamps,
    });
    showToast('Design reset', 'Restored last saved card design.', 'info');
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateProgram(selectedProgram.id, {
        name: progMeta.name.trim() || selectedProgram.name,
        description: progMeta.description.trim() || selectedProgram.description,
        rewardTitle: progMeta.rewardTitle.trim() || selectedProgram.rewardTitle,
        requiredStamps: Math.min(20, Math.max(2, Number(progMeta.requiredStamps) || 10)),
      });
      await saveProgramCardDesign(selectedProgram.id, design);
    } finally {
      setSaving(false);
    }
  };

  const liveProgram = {
    ...selectedProgram,
    name: progMeta.name,
    description: progMeta.description,
    rewardTitle: progMeta.rewardTitle,
    requiredStamps: Math.min(20, Math.max(2, Number(progMeta.requiredStamps) || 10)),
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-2xl bg-white border border-[#E5E7EB]/90 p-3.5 sm:p-5 shadow-2xs">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
            Designing Card For Program
          </p>
          <select
            value={selectedProgram.id}
            onChange={(e) => setSelectedProgramId(e.target.value)}
            className="mt-1 w-full sm:w-auto px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E] cursor-pointer"
          >
            {shopPrograms.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.requiredStamps} stamps → {p.rewardTitle || p.rewardName})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center justify-center gap-1 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold border border-gray-200 bg-[#111317] text-white hover:bg-gray-800 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            Preview
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center justify-center gap-1 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold bg-[#F75D3E] hover:bg-[#E5492B] text-white shadow-sm shadow-[#F75D3E]/25 cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Save
          </button>
        </div>
      </div>

      {/* Split Workspace: Controls (Left) + Live Card Preview (Right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* Left: Customization Controls */}
        <div className="xl:col-span-7 rounded-2xl bg-white border border-[#E5E7EB]/90 p-3.5 sm:p-5 shadow-2xs space-y-5">
          {/* Predefined Themes */}
          <div>
            <h3 className="text-sm font-display font-bold text-[#111317] mb-3">
              Predefined Card Themes
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {Object.entries(WALLET_CARD_THEMES).map(([key, t]) => {
                const active = design.themeKey === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyTheme(key)}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'border-[#F75D3E] bg-[#FFF1EE]/60 text-[#111317]'
                        : 'border-gray-200 hover:bg-gray-50 text-gray-700'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span
                        className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${t.bgColor}, ${t.gradientEnd})`,
                        }}
                      />
                      <span className="truncate">{t.label}</span>
                    </span>
                    {active && <Check className="w-3.5 h-3.5 text-[#F75D3E] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card Text & Program Info */}
          <div className="pt-4 border-t border-gray-100 space-y-4">
            <h3 className="text-sm font-display font-bold text-[#111317]">
              Card Copy & Program Details
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Card Title
                </label>
                <input
                  type="text"
                  value={design.cardTitle || ''}
                  onChange={(e) => setDesign({ ...design, cardTitle: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Program Name
                </label>
                <input
                  type="text"
                  value={progMeta.name}
                  onChange={(e) => setProgMeta({ ...progMeta, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Reward Information
                </label>
                <input
                  type="text"
                  value={progMeta.rewardTitle}
                  onChange={(e) => setProgMeta({ ...progMeta, rewardTitle: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Total Stamps Required (2–20)
                </label>
                <input
                  type="number"
                  min={2}
                  max={20}
                  value={progMeta.requiredStamps}
                  onChange={(e) =>
                    setProgMeta({ ...progMeta, requiredStamps: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Program Description
              </label>
              <textarea
                rows={2}
                value={progMeta.description}
                onChange={(e) => setProgMeta({ ...progMeta, description: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
            </div>
          </div>

          {/* Colors, Gradient, Border, Radius, Font */}
          <div className="pt-4 border-t border-gray-100 space-y-4">
            <h3 className="text-sm font-display font-bold text-[#111317]">
              Colors, Typography & Layout
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  Background Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={design.bgColor || '#111317'}
                    onChange={(e) => setDesign({ ...design, bgColor: e.target.value, themeKey: 'custom' })}
                    className="w-9 h-9 rounded-lg border border-gray-200 cursor-pointer p-0.5"
                  />
                  <span className="text-xs font-mono text-gray-500">{design.bgColor}</span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  Gradient End
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={design.gradientEnd || '#272A34'}
                    disabled={!design.useGradient}
                    onChange={(e) =>
                      setDesign({ ...design, gradientEnd: e.target.value, themeKey: 'custom' })
                    }
                    className="w-9 h-9 rounded-lg border border-gray-200 cursor-pointer p-0.5 disabled:opacity-40"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs text-gray-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(design.useGradient)}
                      onChange={(e) => setDesign({ ...design, useGradient: e.target.checked })}
                      className="accent-[#F75D3E]"
                    />
                    Gradient
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  Primary Text
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={design.primaryTextColor || '#FFFFFF'}
                    onChange={(e) => setDesign({ ...design, primaryTextColor: e.target.value })}
                    className="w-9 h-9 rounded-lg border border-gray-200 cursor-pointer p-0.5"
                  />
                  <span className="text-xs font-mono text-gray-500">
                    {design.primaryTextColor}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  Secondary Text
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={design.secondaryTextColor || '#D1D5DB'}
                    onChange={(e) => setDesign({ ...design, secondaryTextColor: e.target.value })}
                    className="w-9 h-9 rounded-lg border border-gray-200 cursor-pointer p-0.5"
                  />
                  <span className="text-xs font-mono text-gray-500">
                    {design.secondaryTextColor}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  Stamp Active Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={design.stampActiveColor || '#F75D3E'}
                    onChange={(e) => setDesign({ ...design, stampActiveColor: e.target.value })}
                    className="w-9 h-9 rounded-lg border border-gray-200 cursor-pointer p-0.5"
                  />
                  <span className="text-xs font-mono text-gray-500">
                    {design.stampActiveColor}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                  Stamp Inactive Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={
                      design.stampInactiveColor?.startsWith('#')
                        ? design.stampInactiveColor
                        : '#374151'
                    }
                    onChange={(e) => setDesign({ ...design, stampInactiveColor: e.target.value })}
                    className="w-9 h-9 rounded-lg border border-gray-200 cursor-pointer p-0.5"
                  />
                  <span className="text-[11px] text-gray-500">Slot BG</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Border Style
                </label>
                <select
                  value={design.borderStyle || 'none'}
                  onChange={(e) => setDesign({ ...design, borderStyle: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-gray-200 bg-[#F8F9FB] cursor-pointer"
                >
                  <option value="none">Clean Minimal</option>
                  <option value="solid">Crisp Outline</option>
                  <option value="dashed">Dashed Ticket</option>
                  <option value="glow">Premium Glow</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Corner Radius
                </label>
                <select
                  value={design.cornerRadius || 'rounded-2xl'}
                  onChange={(e) => setDesign({ ...design, cornerRadius: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-gray-200 bg-[#F8F9FB] cursor-pointer"
                >
                  <option value="rounded-xl">Medium (12px)</option>
                  <option value="rounded-2xl">Large (16px)</option>
                  <option value="rounded-3xl">Extra Rounded (24px)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Font Style
                </label>
                <select
                  value={design.fontStyle || 'modern'}
                  onChange={(e) => setDesign({ ...design, fontStyle: e.target.value })}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-gray-200 bg-[#F8F9FB] cursor-pointer"
                >
                  <option value="modern">Modern Sans</option>
                  <option value="classic">Classic Serif</option>
                  <option value="mono">Technical Mono</option>
                </select>
              </div>
            </div>
          </div>

          {/* Stamp Icon + Optional Images */}
          <div className="pt-4 border-t border-gray-100 space-y-4">
            <h3 className="text-sm font-display font-bold text-[#111317]">
              Stamp Icon & Media
            </h3>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {STAMP_ICONS.map((item) => {
                const Icon = item.icon;
                const active = (design.stampIcon || 'stamp') === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setDesign({ ...design, stampIcon: item.key })}
                    className={`flex flex-col items-center justify-center gap-1 py-2.5 rounded-xl border text-[11px] font-semibold cursor-pointer transition-all ${
                      active
                        ? 'border-[#F75D3E] bg-[#FFF1EE] text-[#F75D3E]'
                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-gray-300 bg-[#F8F9FB] hover:bg-gray-100 text-xs font-semibold text-gray-700 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#F75D3E]" />
                Update Shop Logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload('logo', e)}
                />
              </label>

              <div className="flex items-center gap-2">
                <label className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-gray-300 bg-[#F8F9FB] hover:bg-gray-100 text-xs font-semibold text-gray-700 cursor-pointer">
                  <Upload className="w-3.5 h-3.5 text-[#F75D3E]" />
                  {design.bgImageUrl ? 'Change Background Image' : 'Card Background Image'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload('bg', e)}
                  />
                </label>
                {design.bgImageUrl && (
                  <button
                    type="button"
                    onClick={() => setDesign({ ...design, bgImageUrl: '' })}
                    className="p-2.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title="Clear background image"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Real-Time Live Card Preview */}
        <div className="xl:col-span-5 xl:sticky xl:top-22 space-y-4">
          <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-5 sm:p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-display font-bold text-[#111317]">
                  Live Customer Wallet Preview
                </h3>
                <p className="text-[11px] text-gray-500">
                  Updates instantaneously as you customize
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold border border-emerald-200">
                Real-Time
              </span>
            </div>

            <WalletCardPreview
              shop={shop}
              program={liveProgram}
              design={design}
              currentStamps={sampleStamps}
              customerName="Rahul Patel"
              membershipId="MEM-4001"
              showSocialLinks
            />

            {/* Interactive Stamp Simulator */}
            <div className="mt-5 pt-4 border-t border-gray-100">
              <div className="flex items-center justify-between text-xs font-semibold text-gray-700 mb-2">
                <span>Preview Stamp Progress</span>
                <span className="tabular-nums text-[#F75D3E]">
                  {sampleStamps} / {liveProgram.requiredStamps}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={liveProgram.requiredStamps}
                value={sampleStamps}
                onChange={(e) => setSampleStamps(Number(e.target.value))}
                className="w-full accent-[#F75D3E] cursor-pointer"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Full Preview Modal */}
      <Modal
        open={previewOpen}
        title="Customer Wallet Card Preview"
        subtitle={`How ${selectedProgram.name} appears in the Customer Dashboard`}
        onClose={() => setPreviewOpen(false)}
        maxWidth="max-w-md"
      >
        <WalletCardPreview
          shop={shop}
          program={liveProgram}
          design={design}
          currentStamps={sampleStamps}
          customerName="Rahul Patel"
          membershipId="MEM-4001"
          showSocialLinks
        />
      </Modal>
    </div>
  );
}
