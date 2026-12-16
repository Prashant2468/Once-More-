import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Store,
  Bell,
  Lock,
  LogOut,
  Save,
  Loader2,
  User,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { ConfirmDialog, PageLoader } from '../../components/ui';

export function ShopkeeperSettingsPage() {
  const {
    activeShopId,
    shopMap,
    shopkeeperPrefs,
    updateShopkeeperPrefs,
    showToast,
    logout,
  } = useAdmin();

  const shop = shopMap[activeShopId];
  const savedPrefs = shopkeeperPrefs[activeShopId] || {};

  const [loading, setLoading] = useState(true);
  const [logoutOpen, setLogoutOpen] = useState(false);

  const [prefs, setPrefs] = useState({
    notifyStampRequests: savedPrefs.notifyStampRequests ?? true,
    notifyRewardClaims: savedPrefs.notifyRewardClaims ?? true,
    notifyNewCustomers: savedPrefs.notifyNewCustomers ?? true,
    showSocialOnCard: savedPrefs.showSocialOnCard ?? true,
    requireVisitNote: savedPrefs.requireVisitNote ?? false,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  const [pwdForm, setPwdForm] = useState({
    current: '',
    next: '',
    confirm: '',
  });
  const [pwdError, setPwdError] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 140);
    return () => clearTimeout(t);
  }, [activeShopId]);

  if (loading || !shop) {
    return <PageLoader label="Loading shopkeeper settings..." />;
  }

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      await updateShopkeeperPrefs(activeShopId, prefs);
    } finally {
      setSavingPrefs(false);
    }
  };

  const handlePasswordChange = (e) => {
    e.preventDefault();
    setPwdError('');
    if (!pwdForm.current || !pwdForm.next || !pwdForm.confirm) {
      setPwdError('All password fields are required.');
      return;
    }
    if (pwdForm.next.length < 6) {
      setPwdError('New password must be at least 6 characters.');
      return;
    }
    if (pwdForm.next !== pwdForm.confirm) {
      setPwdError('Passwords do not match.');
      return;
    }
    setSavingPwd(true);
    setTimeout(() => {
      setSavingPwd(false);
      setPwdForm({ current: '', next: '', confirm: '' });
      showToast('Password updated', 'Your shopkeeper account password has been updated.');
    }, 280);
  };

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      <div>
        <h2 className="text-xl font-display font-bold text-[#111317]">Shopkeeper Settings</h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Manage notifications, shop preferences, and security for {shop.name}.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Account Information */}
        <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <div className="w-8 h-8 rounded-lg bg-[#FFF1EE] text-[#F75D3E] flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-display font-bold text-[#111317]">Account Information</h3>
              <p className="text-[11px] text-gray-500">Authenticated shop owner details</p>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500 text-xs">Shop Name</span>
              <span className="font-semibold text-[#111317]">{shop.name}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500 text-xs">Owner Name</span>
              <span className="font-semibold text-[#111317]">{shop.ownerName}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500 text-xs">Email</span>
              <span className="font-semibold text-[#111317]">{shop.ownerEmail}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-100">
              <span className="text-gray-500 text-xs">Mobile</span>
              <span className="font-semibold text-[#111317] tabular-nums">{shop.ownerMobile}</span>
            </div>
          </div>

          <Link
            to="/shopkeeper/my-shop"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F75D3E] hover:text-[#E5492B]"
          >
            <Store className="w-3.5 h-3.5" />
            Edit full shop profile →
          </Link>
        </div>

        {/* Password Change */}
        <form
          onSubmit={handlePasswordChange}
          className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-5 sm:p-6 shadow-2xs space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <div className="w-8 h-8 rounded-lg bg-[#FFF1EE] text-[#F75D3E] flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-display font-bold text-[#111317]">Change Password</h3>
              <p className="text-[11px] text-gray-500">Update your login credentials</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Current Password
            </label>
            <input
              type="password"
              value={pwdForm.current}
              onChange={(e) => setPwdForm({ ...pwdForm, current: e.target.value })}
              placeholder="••••••••"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">New Password</label>
            <input
              type="password"
              value={pwdForm.next}
              onChange={(e) => setPwdForm({ ...pwdForm, next: e.target.value })}
              placeholder="Minimum 6 characters"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Confirm Password
            </label>
            <input
              type="password"
              value={pwdForm.confirm}
              onChange={(e) => setPwdForm({ ...pwdForm, confirm: e.target.value })}
              placeholder="Re-enter new password"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
          </div>
          {pwdError && <p className="text-xs font-medium text-rose-600">{pwdError}</p>}

          <button
            type="submit"
            disabled={savingPwd}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#111317] hover:bg-[#F75D3E] text-white cursor-pointer disabled:opacity-60"
          >
            {savingPwd ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
            Update Password
          </button>
        </form>
      </div>

      {/* Preferences */}
      <form
        onSubmit={handleSavePrefs}
        className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-5 sm:p-6 shadow-2xs space-y-4"
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
          <div className="w-8 h-8 rounded-lg bg-[#FFF1EE] text-[#F75D3E] flex items-center justify-center">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-display font-bold text-[#111317]">
              Notification & Shop Profile Preferences
            </h3>
            <p className="text-[11px] text-gray-500">Choose what alerts you receive</p>
          </div>
        </div>

        <div className="space-y-3">
          {[
            {
              key: 'notifyStampRequests',
              label: 'New Stamp Request Alerts',
              desc: 'Show live counter badge when customers request stamps.',
            },
            {
              key: 'notifyRewardClaims',
              label: 'Reward Redemption Alerts',
              desc: 'Notify when a customer completes a card and requests a reward.',
            },
            {
              key: 'notifyNewCustomers',
              label: 'New Customer Joins via QR',
              desc: 'Receive alerts whenever someone joins via your counter QR.',
            },
            {
              key: 'showSocialOnCard',
              label: 'Display Google Review & Social Links on Wallet Cards',
              desc: 'Include your shop links at the bottom of digital wallet cards.',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-start justify-between gap-4 p-3 rounded-xl bg-[#F8F9FB] border border-gray-100 cursor-pointer"
            >
              <div>
                <p className="text-xs font-bold text-[#111317]">{item.label}</p>
                <p className="text-[11px] text-gray-500 mt-0.5">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(prefs[item.key])}
                onChange={(e) => setPrefs({ ...prefs, [item.key]: e.target.checked })}
                className="mt-1 w-4 h-4 accent-[#F75D3E] cursor-pointer"
              />
            </label>
          ))}
        </div>

        <button
          type="submit"
          disabled={savingPrefs}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#F75D3E] hover:bg-[#E5492B] text-white cursor-pointer disabled:opacity-60"
        >
          {savingPrefs ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save Preferences
        </button>
      </form>

      {/* Logout */}
      <div className="rounded-2xl bg-white border border-rose-200/80 p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-display font-bold text-[#111317]">Sign Out</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Return to the unified Once More login screen to switch accounts or roles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        title="Sign out of Shopkeeper Panel?"
        message="You will be returned to the Once More unified login screen."
        confirmLabel="Sign Out"
        tone="danger"
        onCancel={() => setLogoutOpen(false)}
        onConfirm={() => {
          setLogoutOpen(false);
          logout();
        }}
      />
    </div>
  );
}
