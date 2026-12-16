import React, { useState, useEffect } from 'react';
import {
  User,
  Lock,
  Globe,
  LogOut,
  Save,
  Loader2,
  Check,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { BrandLogo } from '../components/BrandLogo';
import { ConfirmDialog, PageLoader } from '../components/ui';

export function SettingsPage() {
  const {
    adminProfile,
    platformSettings,
    updateAdminProfile,
    changePassword,
    updatePlatformSettings,
    logout,
  } = useAdmin();

  const [loading, setLoading] = useState(true);
  const [logoutOpen, setLogoutOpen] = useState(false);

  // Admin profile form
  const [profileForm, setProfileForm] = useState({
    name: adminProfile.name,
    email: adminProfile.email,
    phone: adminProfile.phone,
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  // Change password form
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwdError, setPwdError] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);

  // Platform settings form
  const [platForm, setPlatForm] = useState({
    platformName: platformSettings.platformName,
    logoStyle: platformSettings.logoStyle,
    supportEmail: platformSettings.supportEmail,
    supportPhone: platformSettings.supportPhone,
    supportAddress: platformSettings.supportAddress,
  });
  const [platErrors, setPlatErrors] = useState({});
  const [savingPlat, setSavingPlat] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 140);
    return () => clearTimeout(t);
  }, []);

  if (loading) {
    return <PageLoader label="Loading Once More settings..." />;
  }

  const handleProfileSave = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!profileForm.name.trim()) errs.name = 'Admin name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileForm.email.trim())) {
      errs.email = 'Valid email is required.';
    }
    if (!/^\+?[\d\s-]{10,16}$/.test(profileForm.phone.trim())) {
      errs.phone = 'Valid phone number is required.';
    }
    setProfileErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingProfile(true);
    try {
      await updateAdminProfile({
        name: profileForm.name.trim(),
        email: profileForm.email.trim(),
        phone: profileForm.phone.trim(),
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setPwdError('');
    if (!pwdForm.currentPassword || !pwdForm.newPassword || !pwdForm.confirmPassword) {
      setPwdError('All password fields are required.');
      return;
    }
    if (pwdForm.newPassword.length < 6) {
      setPwdError('New password must be at least 6 characters.');
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdError('New password and confirmation do not match.');
      return;
    }

    setSavingPwd(true);
    const res = await changePassword(pwdForm.currentPassword, pwdForm.newPassword);
    setSavingPwd(false);
    if (!res.ok) {
      setPwdError(res.error);
    } else {
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    }
  };

  const handlePlatformSave = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!platForm.platformName.trim()) errs.platformName = 'Platform name is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(platForm.supportEmail.trim())) {
      errs.supportEmail = 'Valid support email is required.';
    }
    if (!platForm.supportPhone.trim()) errs.supportPhone = 'Support phone is required.';
    if (!platForm.supportAddress.trim()) errs.supportAddress = 'Contact address is required.';
    setPlatErrors(errs);
    if (Object.keys(errs).length > 0) return;

    setSavingPlat(true);
    try {
      await updatePlatformSettings({
        platformName: platForm.platformName.trim(),
        logoStyle: platForm.logoStyle,
        supportEmail: platForm.supportEmail.trim(),
        supportPhone: platForm.supportPhone.trim(),
        supportAddress: platForm.supportAddress.trim(),
      });
    } finally {
      setSavingPlat(false);
    }
  };

  const logoOptions = [
    { key: 'coral', label: 'Coral Brand (#F75D3E)' },
    { key: 'obsidian', label: 'Obsidian Dark (#111317)' },
    { key: 'minimal', label: 'Minimal White' },
  ];

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in">
      <div>
        <h2 className="text-xl font-display font-bold text-[#111317]">
          Platform & Admin Settings
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Manage your Super Admin profile, security credentials, and Once More branding.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Admin Profile */}
        <form
          onSubmit={handleProfileSave}
          className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-5 sm:p-6 shadow-2xs space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <div className="w-8 h-8 rounded-lg bg-[#FFF1EE] text-[#F75D3E] flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-display font-bold text-[#111317]">Admin Profile</h3>
              <p className="text-[11px] text-gray-500">Super Administrator details</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">Full Name</label>
            <input
              type="text"
              value={profileForm.name}
              onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
            {profileErrors.name && (
              <p className="text-xs text-rose-600 mt-1">{profileErrors.name}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">Email Address</label>
            <input
              type="email"
              value={profileForm.email}
              onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
            {profileErrors.email && (
              <p className="text-xs text-rose-600 mt-1">{profileErrors.email}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">Mobile Number</label>
            <input
              type="text"
              value={profileForm.phone}
              onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
            {profileErrors.phone && (
              <p className="text-xs text-rose-600 mt-1">{profileErrors.phone}</p>
            )}
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#111317] hover:bg-[#F75D3E] text-white transition-colors cursor-pointer disabled:opacity-60"
            >
              {savingProfile ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              Save Profile
            </button>
          </div>
        </form>

        {/* Change Password */}
        <form
          onSubmit={handlePasswordSave}
          className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-5 sm:p-6 shadow-2xs space-y-4"
        >
          <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
            <div className="w-8 h-8 rounded-lg bg-[#FFF1EE] text-[#F75D3E] flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-display font-bold text-[#111317]">Change Password</h3>
              <p className="text-[11px] text-gray-500">Demo current password: admin123</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              value={pwdForm.currentPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
              placeholder="••••••••"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              New Password
            </label>
            <input
              type="password"
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
              placeholder="Minimum 6 characters"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              value={pwdForm.confirmPassword}
              onChange={(e) => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
              placeholder="Re-enter new password"
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
            />
          </div>

          {pwdError && <p className="text-xs font-medium text-rose-600">{pwdError}</p>}

          <div className="pt-2">
            <button
              type="submit"
              disabled={savingPwd}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[#111317] hover:bg-[#F75D3E] text-white transition-colors cursor-pointer disabled:opacity-60"
            >
              {savingPwd ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
              Update Password
            </button>
          </div>
        </form>
      </div>

      {/* Platform Branding & Contact Info */}
      <form
        onSubmit={handlePlatformSave}
        className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-5 sm:p-6 shadow-2xs space-y-5"
      >
        <div className="flex items-center gap-2.5 pb-3 border-b border-gray-100">
          <div className="w-8 h-8 rounded-lg bg-[#FFF1EE] text-[#F75D3E] flex items-center justify-center">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-display font-bold text-[#111317]">
              Platform Identity & Contact Information
            </h3>
            <p className="text-[11px] text-gray-500">
              Platform name, logo badge style, and official support contact details
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Platform Name
              </label>
              <input
                type="text"
                value={platForm.platformName}
                onChange={(e) => setPlatForm({ ...platForm, platformName: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {platErrors.platformName && (
                <p className="text-xs text-rose-600 mt-1">{platErrors.platformName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Support Email
              </label>
              <input
                type="email"
                value={platForm.supportEmail}
                onChange={(e) => setPlatForm({ ...platForm, supportEmail: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {platErrors.supportEmail && (
                <p className="text-xs text-rose-600 mt-1">{platErrors.supportEmail}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Support Phone
              </label>
              <input
                type="text"
                value={platForm.supportPhone}
                onChange={(e) => setPlatForm({ ...platForm, supportPhone: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {platErrors.supportPhone && (
                <p className="text-xs text-rose-600 mt-1">{platErrors.supportPhone}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Office Address
              </label>
              <textarea
                rows={2}
                value={platForm.supportAddress}
                onChange={(e) => setPlatForm({ ...platForm, supportAddress: e.target.value })}
                className="w-full px-3.5 py-2 text-sm rounded-xl border border-gray-200 focus:outline-none focus:border-[#F75D3E]"
              />
              {platErrors.supportAddress && (
                <p className="text-xs text-rose-600 mt-1">{platErrors.supportAddress}</p>
              )}
            </div>
          </div>

          {/* Platform Logo Preview & Variant Picker */}
          <div className="space-y-3">
            <label className="block text-xs font-semibold text-gray-700">Platform Logo</label>
            <div className="rounded-2xl bg-[#F8F9FB] border border-gray-200/80 p-5 flex items-center justify-center">
              <BrandLogo
                size="lg"
                variant="dark"
                showSubtitle
                platformName={platForm.platformName || 'Once More'}
                logoStyle={platForm.logoStyle}
              />
            </div>

            <div className="space-y-2 pt-1">
              {logoOptions.map((opt) => {
                const active = platForm.logoStyle === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setPlatForm({ ...platForm, logoStyle: opt.key })}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'border-[#F75D3E] bg-[#FFF1EE]/60 text-[#111317]'
                        : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {active && <Check className="w-4 h-4 text-[#F75D3E]" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={savingPlat}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#F75D3E] hover:bg-[#E5492B] text-white transition-colors cursor-pointer disabled:opacity-60"
          >
            {savingPlat ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5" />
            )}
            Save Platform Settings
          </button>
        </div>
      </form>

      {/* Session / Logout Section */}
      <div className="rounded-2xl bg-white border border-rose-200/80 p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-display font-bold text-[#111317]">Admin Session</h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Sign out of your active Super Admin session on this device.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLogoutOpen(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>

      <ConfirmDialog
        open={logoutOpen}
        title="Sign out of Once More?"
        message="You will be signed out of the Super Admin panel and returned to the login screen."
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
