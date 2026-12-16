import React, { useState, useEffect } from 'react';
import {
  Edit3,
  Upload,
  MapPin,
  Clock,
  Globe,
  Star,
  AtSign,
  Share2,
  Phone,
  Mail,
  User,
  Save,
  X,
  Loader2,
  Trash2,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { BUSINESS_CATEGORIES } from '../../utils/constants';
import { ShopAvatar, StatusBadge, PlanBadge, PageLoader } from '../../components/ui';
import { formatDate } from '../../utils/formatters';
import { fileToBase64Image } from '../../utils/image';

export function MyShopPage() {
  const { activeShopId, shopMap, updateShop } = useAdmin();
  const shop = shopMap[activeShopId];

  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const [form, setForm] = useState({});

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 140);
    return () => clearTimeout(t);
  }, [activeShopId]);

  useEffect(() => {
    if (shop) {
      setForm({
        name: shop.name || '',
        ownerName: shop.ownerName || '',
        ownerMobile: shop.ownerMobile || '',
        ownerEmail: shop.ownerEmail || '',
        category: shop.category || 'Cafe',
        description: shop.description || '',
        address: shop.address || '',
        city: shop.city || '',
        openingHours: shop.openingHours || '',
        websiteUrl: shop.websiteUrl || '',
        googleReviewUrl: shop.googleReviewUrl || '',
        instagramUrl: shop.instagramUrl || '',
        facebookUrl: shop.facebookUrl || '',
        logoUrl: shop.logoUrl || '',
        coverImageUrl: shop.coverImageUrl || '',
      });
    }
  }, [shop]);

  if (loading || !shop) {
    return <PageLoader label="Loading your shop profile..." />;
  }

  const handleImageUpload = async (field, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await fileToBase64Image(file);
      if (base64) {
        setForm((prev) => ({ ...prev, [field]: base64 }));
      }
    } catch {
      // Ignore failed image read
    }
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Shop name is required.';
    if (!form.ownerName.trim()) e.ownerName = 'Owner name is required.';
    if (!/^\+?[\d\s-]{10,16}$/.test(form.ownerMobile.trim())) {
      e.ownerMobile = 'Enter a valid contact number.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.ownerEmail.trim())) {
      e.ownerEmail = 'Enter a valid email address.';
    }
    if (!form.address.trim()) e.address = 'Shop address is required.';
    if (!form.city.trim()) e.city = 'City is required.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      await updateShop(shop.id, {
        ...form,
        name: form.name.trim(),
        ownerName: form.ownerName.trim(),
        ownerMobile: form.ownerMobile.trim(),
        ownerEmail: form.ownerEmail.trim(),
        description: form.description.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        openingHours: form.openingHours.trim(),
        websiteUrl: form.websiteUrl.trim(),
        googleReviewUrl: form.googleReviewUrl.trim(),
        instagramUrl: form.instagramUrl.trim(),
        facebookUrl: form.facebookUrl.trim(),
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl animate-fade-in">
      {/* Cover Banner + Shop Header */}
      <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 shadow-2xs overflow-hidden">
        <div className="relative h-40 sm:h-48 bg-gradient-to-r from-[#111317] via-[#1E222B] to-[#F75D3E]/85">
          {(editing ? form.coverImageUrl : shop.coverImageUrl) && (
            <img
              src={editing ? form.coverImageUrl : shop.coverImageUrl}
              alt={`${shop.name} cover`}
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />

          {editing && (
            <div className="absolute top-3 right-3 flex items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white text-[#111317] text-xs font-semibold shadow-sm cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#F75D3E]" />
                Upload Cover
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload('coverImageUrl', e)}
                />
              </label>
              {form.coverImageUrl && (
                <button
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, coverImageUrl: '' }))}
                  className="p-1.5 rounded-xl bg-white/90 text-rose-600 hover:bg-white cursor-pointer"
                  title="Remove cover image"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="px-4 sm:px-6 pb-4 sm:pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="flex flex-col sm:flex-row sm:items-end gap-3 sm:gap-4 min-w-0">
              <div className="relative w-fit shrink-0 -mt-9 sm:-mt-11 z-10">
                {(editing ? form.logoUrl : shop.logoUrl) ? (
                  <img
                    src={editing ? form.logoUrl : shop.logoUrl}
                    alt={shop.name}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-4 border-white shadow-md bg-white"
                  />
                ) : (
                  <div className="rounded-2xl border-4 border-white shadow-md bg-white">
                    <ShopAvatar name={shop.name} color={shop.logoColor} size="lg" />
                  </div>
                )}
                {editing && (
                  <label
                    className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#F75D3E] text-white flex items-center justify-center shadow-md cursor-pointer hover:bg-[#E5492B]"
                    title="Upload Shop Logo"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload('logoUrl', e)}
                    />
                  </label>
                )}
              </div>

              <div className="pt-1 sm:pt-3 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <h2 className="text-lg sm:text-2xl font-display font-extrabold text-[#111317] leading-tight">
                    {shop.name}
                  </h2>
                  <StatusBadge status={shop.status} size="sm" />
                  <PlanBadge plan={`${shop.subscriptionPlan} Plan`} />
                </div>
                <p className="text-[11px] sm:text-xs text-gray-500 mt-1">
                  {shop.category} • {shop.city} • Joined {formatDate(shop.registrationDate)}
                </p>
              </div>
            </div>

            <div className="sm:pt-3 shrink-0">
              {!editing ? (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111317] hover:bg-[#F75D3E] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit Shop Profile
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Cancel Editing
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* View Mode vs Edit Form */}
      {!editing ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
          <div className="lg:col-span-2 rounded-2xl bg-white border border-[#E5E7EB]/90 p-4 sm:p-6 shadow-2xs space-y-4">
            <div>
              <h3 className="text-xs sm:text-sm font-display font-bold text-[#111317]">About This Shop</h3>
              <p className="mt-1 text-xs sm:text-sm text-gray-600 leading-relaxed">{shop.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-3 border-t border-gray-100">
              <div className="flex items-start gap-3">
                <User className="w-4 h-4 text-[#F75D3E] mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    Owner Name
                  </p>
                  <p className="text-sm font-semibold text-[#111317]">{shop.ownerName}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#F75D3E] mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    Contact Number
                  </p>
                  <p className="text-sm font-semibold text-[#111317] tabular-nums">
                    {shop.ownerMobile}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-4 h-4 text-[#F75D3E] mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    Email Address
                  </p>
                  <p className="text-sm font-semibold text-[#111317]">{shop.ownerEmail}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#F75D3E] mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    Opening Hours
                  </p>
                  <p className="text-sm font-semibold text-[#111317]">{shop.openingHours}</p>
                </div>
              </div>
              <div className="sm:col-span-2 flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#F75D3E] mt-0.5 shrink-0" />
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                    Complete Address ({shop.city})
                  </p>
                  <p className="text-sm font-medium text-gray-700">{shop.address}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-6 shadow-2xs space-y-3">
            <h3 className="text-sm font-display font-bold text-[#111317]">
              Customer Card Links & Reviews
            </h3>
            <p className="text-xs text-gray-500">
              These links appear on your customers' digital wallet cards.
            </p>

            <div className="space-y-2.5 pt-2">
              {[
                { label: 'Google Review Link', url: shop.googleReviewUrl, icon: Star },
                { label: 'Website URL', url: shop.websiteUrl, icon: Globe },
                { label: 'Instagram', url: shop.instagramUrl, icon: AtSign },
                { label: 'Facebook', url: shop.facebookUrl, icon: Share2 },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="rounded-xl bg-[#F8F9FB] border border-gray-100 p-3 flex items-start gap-2.5"
                  >
                    <Icon className="w-4 h-4 text-[#F75D3E] mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-semibold text-gray-500">{item.label}</p>
                      <p className="text-xs font-medium text-[#111317] truncate">
                        {item.url || 'Not configured'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-6 shadow-2xs space-y-5"
        >
          <h3 className="text-base font-display font-bold text-[#111317]">
            Update Shop Information
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Shop Name *
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {errors.name && <p className="text-xs text-rose-600 mt-1">{errors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Shop Category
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
                Owner Name *
              </label>
              <input
                type="text"
                value={form.ownerName}
                onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {errors.ownerName && (
                <p className="text-xs text-rose-600 mt-1">{errors.ownerName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Contact Number *
              </label>
              <input
                type="text"
                value={form.ownerMobile}
                onChange={(e) => setForm({ ...form, ownerMobile: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {errors.ownerMobile && (
                <p className="text-xs text-rose-600 mt-1">{errors.ownerMobile}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Email Address *
              </label>
              <input
                type="email"
                value={form.ownerEmail}
                onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {errors.ownerEmail && (
                <p className="text-xs text-rose-600 mt-1">{errors.ownerEmail}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Opening Hours
              </label>
              <input
                type="text"
                value={form.openingHours}
                onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
                placeholder="08:00 AM – 10:30 PM"
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">City *</label>
              <input
                type="text"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {errors.city && <p className="text-xs text-rose-600 mt-1">{errors.city}</p>}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Complete Shop Address *
              </label>
              <input
                type="text"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {errors.address && <p className="text-xs text-rose-600 mt-1">{errors.address}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Shop Description
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gray-100">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Website URL
              </label>
              <input
                type="url"
                value={form.websiteUrl}
                onChange={(e) => setForm({ ...form, websiteUrl: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Google Review URL
              </label>
              <input
                type="url"
                value={form.googleReviewUrl}
                onChange={(e) => setForm({ ...form, googleReviewUrl: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Instagram URL
              </label>
              <input
                type="url"
                value={form.instagramUrl}
                onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Facebook URL
              </label>
              <input
                type="url"
                value={form.facebookUrl}
                onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#F75D3E] hover:bg-[#E5492B] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save Shop Profile
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
