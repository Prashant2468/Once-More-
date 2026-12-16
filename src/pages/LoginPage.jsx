import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Loader2,
  ArrowRight,
  ShieldCheck,
  Store,
  Mail,
  KeyRound,
  RotateCcw,
  ExternalLink,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { BrandLogo } from '../components/BrandLogo';

const ROLES = [
  { key: 'admin', label: 'Main Admin', icon: ShieldCheck },
  { key: 'shopkeeper', label: 'Shop Owner', icon: Store },
];

export function LoginPage() {
  const navigate = useNavigate();
  const { loginAdmin, sendShopkeeperOtp, verifyShopkeeperOtp, platformSettings } = useAdmin();

  const [role, setRole] = useState('shopkeeper');

  // Admin fields
  const [adminEmail, setAdminEmail] = useState('admin@gmail.com');
  const [adminPassword, setAdminPassword] = useState('');

  // Shopkeeper Email + OTP fields
  const [ownerName, setOwnerName] = useState('');
  const [shopEmail, setShopEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpMeta, setOtpMeta] = useState(null);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRoleChange = (nextRole) => {
    setRole(nextRole);
    setError('');
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!adminEmail.trim() || !adminPassword.trim()) {
      setError('Please enter admin email and password.');
      return;
    }
    setSubmitting(true);
    const res = await loginAdmin({ email: adminEmail, password: adminPassword });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate('/');
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (!ownerName.trim() || !shopEmail.trim()) {
      setError('Please enter both Shopkeeper Name and Email Address.');
      return;
    }
    setSubmitting(true);
    const res = await sendShopkeeperOtp({ ownerName, email: shopEmail });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setOtpSent(true);
    setOtpCode('');
    setOtpMeta({
      shopName: res.shopName,
      ownerName: res.ownerName,
      message: res.message,
      isTestInbox: res.isTestInbox,
      previewUrl: res.previewUrl,
      devOtp: res.devOtp,
    });
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setError('Please enter the 6-digit OTP sent to your email.');
      return;
    }
    setSubmitting(true);
    const res = await verifyShopkeeperOtp({ email: shopEmail, otp: otpCode });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate('/shopkeeper');
  };

  const handleResetOtp = () => {
    setOtpSent(false);
    setOtpCode('');
    setOtpMeta(null);
    setError('');
  };

  const subtitleText = role === 'shopkeeper' ? 'Shopkeeper Panel' : 'Super Admin';

  return (
    <div className="min-h-screen bg-[#F8F9FB] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white border border-[#E5E7EB] shadow-xl p-6 sm:p-8 animate-scale-in">
        <div className="flex justify-center mb-4">
          <BrandLogo
            size="lg"
            variant="dark"
            showSubtitle
            subtitle={subtitleText}
            platformName={platformSettings.platformName}
            logoStyle={platformSettings.logoStyle}
          />
        </div>

        <div className="text-center mb-5">
          <h1 className="text-xl font-display font-extrabold text-[#111317]">
            Sign in to {platformSettings.platformName}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            Role-based access for Main Admin and Shop Owners
          </p>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#F8F9FB] border border-gray-200/80 mb-5">
          {ROLES.map((r) => {
            const Icon = r.icon;
            const active = role === r.key;
            return (
              <button
                key={r.key}
                type="button"
                onClick={() => handleRoleChange(r.key)}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#111317] text-white shadow-xs'
                    : 'text-gray-600 hover:text-[#111317]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{r.label}</span>
              </button>
            );
          })}
        </div>

        {role === 'admin' ? (
          <form onSubmit={handleAdminSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Admin Email
              </label>
              <input
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@gmail.com"
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E]"
              />
            </div>

            {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#F75D3E] hover:bg-[#E5492B] text-white shadow-sm shadow-[#F75D3E]/25 transition-all cursor-pointer disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  Enter Super Admin Panel
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <form onSubmit={handleSendOtp} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Shopkeeper Name
                </label>
                <input
                  type="text"
                  disabled={otpSent}
                  value={ownerName}
                  onChange={(e) => {
                    setOwnerName(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter your registered name"
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E] disabled:opacity-70"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  disabled={otpSent}
                  value={shopEmail}
                  onChange={(e) => {
                    setShopEmail(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter your registered email"
                  className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E] disabled:opacity-70"
                />
              </div>

              {!otpSent && (
                <>
                  <p className="text-[11px] text-gray-500 leading-relaxed">
                    We will send a 6-digit verification OTP to your registered email address.
                  </p>
                  {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#F75D3E] hover:bg-[#E5492B] text-white shadow-sm shadow-[#F75D3E]/25 transition-all cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Sending OTP...
                      </>
                    ) : (
                      <>
                        <Mail className="w-4 h-4" />
                        Send OTP to Email
                      </>
                    )}
                  </button>
                </>
              )}
            </form>

            {otpSent && (
              <form
                onSubmit={handleVerifyOtp}
                className="pt-4 border-t border-gray-100 space-y-3.5 animate-fade-in"
              >
                <div className="rounded-xl bg-[#FFF1EE] border border-[#F75D3E]/20 p-3 space-y-1">
                  <p className="text-xs font-bold text-[#111317]">
                    OTP sent for {otpMeta?.shopName}
                  </p>
                  <p className="text-[11px] text-gray-600">{otpMeta?.message}</p>
                  {otpMeta?.isTestInbox && (
                    <div className="pt-1.5 mt-1.5 border-t border-[#F75D3E]/15 text-[11px] text-amber-800 space-y-1">
                      <p>
                        SMTP not configured yet — using Ethereal test inbox
                        {otpMeta.devOtp ? (
                          <>
                            {' '}(Dev OTP: <strong className="font-mono">{otpMeta.devOtp}</strong>)
                          </>
                        ) : null}
                        .
                      </p>
                      {otpMeta.previewUrl && (
                        <a
                          href={otpMeta.previewUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#F75D3E] hover:underline"
                        >
                          Open Ethereal Preview Email
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Enter 6-Digit Email OTP
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otpCode}
                      onChange={(e) => {
                        setOtpCode(e.target.value.replace(/\D/g, ''));
                        setError('');
                      }}
                      placeholder="6-digit OTP"
                      className="w-full pl-10 pr-4 py-2.5 text-sm font-mono tracking-widest rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E]"
                    />
                  </div>
                </div>

                {error && <p className="text-xs font-medium text-rose-600">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#111317] hover:bg-[#F75D3E] text-white transition-all cursor-pointer disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Verifying OTP...
                    </>
                  ) : (
                    <>
                      Verify OTP &amp; Enter Panel
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                <div className="flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={submitting}
                    className="inline-flex items-center gap-1 font-semibold text-[#F75D3E] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Resend OTP
                  </button>
                  <button
                    type="button"
                    onClick={handleResetOtp}
                    className="font-semibold text-gray-500 hover:text-[#111317] cursor-pointer"
                  >
                    Change Email / Name
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-gray-100 flex items-center justify-center gap-2 text-[11px] text-gray-400">
          <ShieldCheck className="w-3.5 h-3.5 text-[#F75D3E]" />
          <span>Once More Console • Secured with Scrypt &amp; Email OTP</span>
        </div>
      </div>
    </div>
  );
}
