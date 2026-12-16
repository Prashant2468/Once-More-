import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Loader2,
  ArrowRight,
  ShieldCheck,
  Store,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { BrandLogo } from '../components/BrandLogo';

const ROLES = [
  { key: 'admin', label: 'Main Admin', icon: ShieldCheck },
  { key: 'shopkeeper', label: 'Shop Owner', icon: Store },
];

export function LoginPage() {
  const navigate = useNavigate();
  const { loginAdmin, loginShopkeeper, platformSettings } = useAdmin();

  const [role, setRole] = useState('shopkeeper');

  // Admin fields
  const [adminEmail, setAdminEmail] = useState('admin@oncemore.in');
  const [adminPassword, setAdminPassword] = useState('');

  // Shopkeeper fields (Name + Email only, provided by Main Admin)
  const [ownerName, setOwnerName] = useState('');
  const [shopEmail, setShopEmail] = useState('');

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

  const handleShopkeeperSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!ownerName.trim() || !shopEmail.trim()) {
      setError('Please enter both Shopkeeper Name and Email Address.');
      return;
    }
    setSubmitting(true);
    const res = await loginShopkeeper({ ownerName, email: shopEmail });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    navigate('/shopkeeper');
  };

  const subtitleText = role === 'shopkeeper' ? 'Shopkeeper Panel' : 'Super Admin';

  return (
    <div className="min-h-screen bg-[#F8F9FB] flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-white border border-[#E5E7EB] shadow-xl p-7 sm:p-9 animate-scale-in">
        <div className="flex justify-center mb-5">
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
                placeholder="admin@oncemore.in"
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
          <form onSubmit={handleShopkeeperSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Shopkeeper Name
              </label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => {
                  setOwnerName(e.target.value);
                  setError('');
                }}
                placeholder="Enter your registered name"
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={shopEmail}
                onChange={(e) => {
                  setShopEmail(e.target.value);
                  setError('');
                }}
                placeholder="Enter your registered email"
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E]"
              />
            </div>

            <p className="text-[11px] text-gray-500 leading-relaxed">
              Use the Shop Owner Name and Email shared with you by the Main Admin.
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
                  Signing in...
                </>
              ) : (
                <>
                  Enter Shopkeeper Panel
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-gray-100 flex items-center justify-center gap-2 text-[11px] text-gray-400">
          <ShieldCheck className="w-3.5 h-3.5 text-[#F75D3E]" />
          <span>Once More Console • Connected to MySQL (oncemore_db)</span>
        </div>
      </div>
    </div>
  );
}
