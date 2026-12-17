import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Gift,
  MapPin,
  Clock,
  Star,
  AtSign,
  Globe,
  Loader2,
  Stamp,
  Cookie,
  Award,
  ChevronRight,
  QrCode,
  Sparkles,
  AlertTriangle,
  Timer,
  CheckCircle2,
} from 'lucide-react';
import { useAdmin } from '../context/AdminContext';
import { api } from '../services/api';
import { BrandLogo } from '../components/BrandLogo';
import { WalletCardPreview } from '../components/WalletCardPreview';
import { ShopAvatar, StatusBadge, EmptyState, PageLoader } from '../components/ui';
import { getCustomerCookie, setCustomerCookie } from '../utils/cookies';
import { getInitials } from '../utils/formatters';

function parseLocalTsMs(ts) {
  if (!ts) return 0;
  const d = new Date(String(ts).replace(' ', 'T'));
  const ms = d.getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

function formatCountdownHMS(ms) {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(
    2,
    '0'
  )}s`;
}

export function JoinShopPage() {
  const { qrToken } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isPreviewMode = searchParams.get('preview') === '1';
  const {
    isAuthenticated,
    userRole,
    realtimeTick,
    customerQrLoginOrRegister,
    ensureProgramMembership,
    requestCustomerStamp,
    requestCustomerReward,
  } = useAdmin();

  const [publicLoading, setPublicLoading] = useState(true);
  const [publicData, setPublicData] = useState(null);

  // Check browser cookie on mount / shop change
  const [loggedCustomerId, setLoggedCustomerId] = useState(() => getCustomerCookie()?.id || '');
  const [autoLoggedViaCookie, setAutoLoggedViaCookie] = useState(() => Boolean(getCustomerCookie()?.id));

  // Login / First-time Registration Form state
  const [mobile, setMobile] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [needsProfile, setNeedsProfile] = useState(false);
  const [authError, setAuthError] = useState('');
  const [submittingAuth, setSubmittingAuth] = useState(false);

  // Selected program & wallet card state
  const [selectedProgramId, setSelectedProgramId] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [publicSyncedAtMs, setPublicSyncedAtMs] = useState(() => Date.now());

  const loadPublicData = useCallback(
    async (explicitCustId, { silent = false } = {}) => {
      if (!silent) setPublicLoading(true);
      const custId = explicitCustId ?? getCustomerCookie()?.id ?? '';
      try {
        const res = await api.publicJoin(qrToken, custId);
        setPublicData(res);
        setPublicSyncedAtMs(Date.now());
        if (res.customer) {
          setLoggedCustomerId(res.customer.id);
        }
      } catch {
        setPublicData(null);
      } finally {
        if (!silent) setPublicLoading(false);
      }
    },
    [qrToken]
  );

  useEffect(() => {
    setSelectedProgramId(null);
    loadPublicData(getCustomerCookie()?.id || '');
  }, [qrToken, loadPublicData]);

  // Live SSE sync without page refresh
  useEffect(() => {
    if (realtimeTick > 0) {
      loadPublicData(loggedCustomerId || getCustomerCookie()?.id || '', { silent: true });
    }
  }, [realtimeTick, loggedCustomerId, loadPublicData]);

  const shop = publicData?.shop || null;
  const shopId = shop?.id || '';
  const shopPrograms = publicData?.programs || [];
  const loggedCustomer = publicData?.customer || null;
  const memberships = publicData?.memberships || [];
  const stampTransactions = publicData?.stampTransactions || [];
  const rewardRedemptions = publicData?.rewardRedemptions || [];
  const stampRequests = publicData?.stampRequests || [];
  const rewardRequests = publicData?.rewardRequests || [];

  const selectedProgram = useMemo(
    () => shopPrograms.find((p) => p.id === selectedProgramId) || null,
    [shopPrograms, selectedProgramId]
  );

  const selectedMembership = useMemo(() => {
    if (!loggedCustomer || !selectedProgram) return null;
    return (
      memberships.find(
        (m) =>
          m.customerId === loggedCustomer.id &&
          m.shopId === shopId &&
          m.programId === selectedProgram.id
      ) || null
    );
  }, [memberships, loggedCustomer, selectedProgram, shopId]);

  const pendingStampReq = useMemo(() => {
    if (!loggedCustomer || !selectedProgram) return null;
    return (
      stampRequests.find(
        (r) =>
          r.customerId === loggedCustomer.id &&
          r.shopId === shopId &&
          r.programId === selectedProgram.id &&
          r.status === 'Pending'
      ) || null
    );
  }, [stampRequests, loggedCustomer, selectedProgram, shopId]);

  const pendingRewardReq = useMemo(() => {
    if (!loggedCustomer || !selectedProgram) return null;
    return (
      rewardRequests.find(
        (r) =>
          r.customerId === loggedCustomer.id &&
          r.shopId === shopId &&
          r.programId === selectedProgram.id &&
          r.status === 'Pending'
      ) || null
    );
  }, [rewardRequests, loggedCustomer, selectedProgram, shopId]);

  // All successful redemptions for this customer in the selected program
  const programRedemptions = useMemo(() => {
    if (!loggedCustomer || !selectedProgram) return [];
    return rewardRedemptions
      .filter(
        (r) =>
          r.customerId === loggedCustomer.id &&
          r.shopId === shopId &&
          r.programId === selectedProgram.id
      )
      .sort((a, b) => String(b.timestamp || '').localeCompare(String(a.timestamp || '')));
  }, [rewardRedemptions, loggedCustomer, selectedProgram, shopId]);

  // Latest approved stamp or successful redemption timestamp for cooldown calculation
  const cooldownInfo = useMemo(() => {
    if (!loggedCustomer || !selectedProgram) {
      return { cooldownHours: 12, cooldownEndsMs: 0, reason: null };
    }

    const serverCooldown = publicData?.cooldownByProgram?.[selectedProgram.id];
    if (serverCooldown) {
      const cooldownHours =
        serverCooldown.cooldownHours !== undefined && serverCooldown.cooldownHours !== null
          ? Number(serverCooldown.cooldownHours)
          : 12;
      if (cooldownHours <= 0) {
        return { cooldownHours: 0, cooldownEndsMs: 0, reason: null };
      }
      const remainingMs = Math.max(0, Number(serverCooldown.remainingMs || 0));
      return {
        cooldownHours,
        cooldownEndsMs: remainingMs > 0 ? publicSyncedAtMs + remainingMs : 0,
        reason: serverCooldown.reason || null,
      };
    }

    const cooldownHours =
      selectedProgram.stampCooldownHours !== undefined &&
      selectedProgram.stampCooldownHours !== null
        ? Number(selectedProgram.stampCooldownHours)
        : 12;

    if (cooldownHours <= 0) {
      return { cooldownHours: 0, cooldownEndsMs: 0, reason: null };
    }

    let latestStampMs = 0;
    stampTransactions
      .filter(
        (t) =>
          t.customerId === loggedCustomer.id &&
          t.shopId === shopId &&
          t.programId === selectedProgram.id
      )
      .forEach((t) => {
        latestStampMs = Math.max(latestStampMs, parseLocalTsMs(t.timestamp));
      });
    stampRequests
      .filter(
        (r) =>
          r.customerId === loggedCustomer.id &&
          r.shopId === shopId &&
          r.programId === selectedProgram.id &&
          r.status === 'Approved'
      )
      .forEach((r) => {
        latestStampMs = Math.max(latestStampMs, parseLocalTsMs(r.processedAt));
      });

    let latestRedeemMs = 0;
    programRedemptions.forEach((r) => {
      latestRedeemMs = Math.max(latestRedeemMs, parseLocalTsMs(r.timestamp));
    });
    rewardRequests
      .filter(
        (r) =>
          r.customerId === loggedCustomer.id &&
          r.shopId === shopId &&
          r.programId === selectedProgram.id &&
          r.status === 'Redeemed'
      )
      .forEach((r) => {
        latestRedeemMs = Math.max(latestRedeemMs, parseLocalTsMs(r.processedAt));
      });

    const latestActionMs = Math.max(latestStampMs, latestRedeemMs);
    if (!latestActionMs) {
      return { cooldownHours, cooldownEndsMs: 0, reason: null };
    }

    const reason = latestRedeemMs >= latestStampMs ? 'redeemed' : 'stamp';
    return {
      cooldownHours,
      cooldownEndsMs: latestActionMs + cooldownHours * 60 * 60 * 1000,
      reason,
    };
  }, [
    loggedCustomer,
    selectedProgram,
    publicData,
    publicSyncedAtMs,
    shopId,
    stampTransactions,
    stampRequests,
    programRedemptions,
    rewardRequests,
  ]);

  const cooldownRemainingMs = Math.max(0, cooldownInfo.cooldownEndsMs - nowMs);
  const isCooldownActive = cooldownInfo.cooldownHours > 0 && cooldownRemainingMs > 0;

  useEffect(() => {
    setNowMs(Date.now());
    if (!cooldownInfo.cooldownEndsMs || cooldownInfo.cooldownEndsMs <= Date.now()) {
      return undefined;
    }
    const timer = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= cooldownInfo.cooldownEndsMs) {
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldownInfo.cooldownEndsMs]);

  if (publicLoading) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] flex items-center justify-center p-4">
        <PageLoader label="Loading shop loyalty check-in..." />
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-2xl bg-white border border-gray-200 p-8">
          <EmptyState
            icon={AlertTriangle}
            title="Invalid or Unverified QR Link"
            description="This link cannot be opened directly. Please scan the official QR code placed at the shop counter."
          />
        </div>
      </div>
    );
  }

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setSubmittingAuth(true);
    const res = await customerQrLoginOrRegister({
      name,
      mobile,
      email,
    });
    setSubmittingAuth(false);
    if (!res.ok) {
      if (res.needsProfile) setNeedsProfile(true);
      setAuthError(res.error);
      return;
    }
    setCustomerCookie(res.customer);
    setLoggedCustomerId(res.customer.id);
    setAutoLoggedViaCookie(false);
    await loadPublicData(res.customer.id, { silent: true });
  };

  const handleSelectProgram = async (prog) => {
    if (!loggedCustomer) return;
    setSelectedProgramId(prog.id);
    setActionError('');
    await ensureProgramMembership({
      shopId: shop.id,
      programId: prog.id,
      customerId: loggedCustomer.id,
    });
    await loadPublicData(loggedCustomer.id, { silent: true });
  };

  const handleRequestStamp = async () => {
    if (!loggedCustomer || !selectedProgram || actionBusy || isCooldownActive) return;
    setActionError('');
    setActionBusy(true);
    const res = await requestCustomerStamp({
      shopId: shop.id,
      programId: selectedProgram.id,
      customerId: loggedCustomer.id,
      note: `QR check-in at ${shop.name}`,
    });
    await loadPublicData(loggedCustomer.id, { silent: true });
    setActionBusy(false);
    if (res && !res.ok && res.error) {
      setActionError(res.error);
    }
  };

  const handleRequestReward = async () => {
    if (!loggedCustomer || !selectedProgram || actionBusy) return;
    setActionError('');
    setActionBusy(true);
    const res = await requestCustomerReward({
      shopId: shop.id,
      programId: selectedProgram.id,
      customerId: loggedCustomer.id,
    });
    await loadPublicData(loggedCustomer.id, { silent: true });
    setActionBusy(false);
    if (res && !res.ok && res.error) {
      setActionError(res.error);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FB] py-6 px-4">
      <div className="max-w-xl mx-auto space-y-4">
        {/* Top Navigation */}
        <div className="flex items-center justify-between gap-3">
          {isPreviewMode && isAuthenticated ? (
            <button
              type="button"
              onClick={() =>
                navigate(
                  userRole === 'shopkeeper'
                    ? '/shopkeeper/qr-code'
                    : userRole === 'customer'
                    ? '/customer'
                    : '/'
                )
              }
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#111317] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              {userRole === 'shopkeeper'
                ? 'Back to Shopkeeper Panel'
                : userRole === 'customer'
                ? 'Back to My Wallet'
                : 'Back to Admin Panel'}
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-gray-200 text-[11px] font-semibold text-gray-600">
              <QrCode className="w-3.5 h-3.5 text-[#F75D3E]" />
              Customer Loyalty Check-In
            </span>
          )}
          <BrandLogo size="sm" variant="dark" />
        </div>

        {/* Shop Header Card */}
        <div className="rounded-3xl bg-white border border-gray-200 shadow-lg overflow-hidden animate-scale-in">
          <div className="relative h-32 bg-gradient-to-r from-[#111317] to-[#F75D3E]">
            {shop.coverImageUrl && (
              <img
                src={shop.coverImageUrl}
                alt={shop.name}
                className="w-full h-full object-cover"
              />
            )}
            <div className="absolute inset-0 bg-black/30" />
          </div>

          <div className="px-4 sm:px-6 pb-5 sm:pb-6">
            <div className="relative flex flex-col sm:flex-row sm:items-end gap-2.5 sm:gap-3.5">
              <div className="relative w-fit shrink-0 -mt-9 z-10">
                {shop.logoUrl ? (
                  <img
                    src={shop.logoUrl}
                    alt={shop.name}
                    className="w-16 h-16 rounded-2xl object-cover border-4 border-white shadow-md bg-white"
                  />
                ) : (
                  <div className="rounded-2xl border-4 border-white shadow-md bg-white">
                    <ShopAvatar name={shop.name} color={shop.logoColor} size="lg" />
                  </div>
                )}
              </div>
              <div className="pt-0.5 sm:pt-2.5 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#F75D3E]">
                  {shop.category} • {shop.city}
                </span>
                <h1 className="text-lg sm:text-xl font-display font-extrabold text-[#111317] leading-tight">
                  {shop.name}
                </h1>
              </div>
            </div>

            <p className="mt-3 text-xs text-gray-600 leading-relaxed">{shop.description}</p>

            <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-gray-500">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#F75D3E]" />
                {shop.address}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#F75D3E]" />
                {shop.openingHours}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {shop.googleReviewUrl && (
                <a
                  href={shop.googleReviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F8F9FB] border border-gray-200 text-[11px] font-semibold text-[#111317] hover:border-[#F75D3E]"
                >
                  <Star className="w-3 h-3 text-amber-500" />
                  Google Review
                </a>
              )}
              {shop.instagramUrl && (
                <a
                  href={shop.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F8F9FB] border border-gray-200 text-[11px] font-semibold text-[#111317]"
                >
                  <AtSign className="w-3 h-3 text-[#F75D3E]" />
                  Instagram
                </a>
              )}
              {shop.websiteUrl && (
                <a
                  href={shop.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F8F9FB] border border-gray-200 text-[11px] font-semibold text-[#111317]"
                >
                  <Globe className="w-3 h-3 text-gray-500" />
                  Website
                </a>
              )}
            </div>
          </div>
        </div>

        {/* STEP 1: Customer Cookie Check / Login Form */}
        {!loggedCustomer ? (
          <div className="rounded-3xl bg-white border border-gray-200 shadow-lg p-6 space-y-4 animate-fade-in">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFF1EE] text-[#F75D3E] text-[11px] font-bold">
                <Cookie className="w-3.5 h-3.5" />
                Customer Check-In
              </span>
              <h2 className="mt-2 text-lg font-display font-extrabold text-[#111317]">
                Enter Your Details to Continue
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                First-time visitors enter Name, Mobile &amp; Email once. We save your session in
                browser cookies so future shop QR scans log you in automatically.
              </p>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Mobile Number *
                </label>
                <input
                  type="text"
                  value={mobile}
                  onChange={(e) => {
                    setMobile(e.target.value);
                    setAuthError('');
                  }}
                  placeholder="+91 98765 43210"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E]"
                />
                <p className="mt-1 text-[10.5px] text-gray-400">
                  Already registered? Just enter your mobile number and submit.
                </p>
              </div>

              {(needsProfile || name || email) && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Rahul Patel"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Email Address (Optional)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E]"
                    />
                  </div>
                </>
              )}

              {authError && <p className="text-xs font-medium text-rose-600">{authError}</p>}

              <button
                type="submit"
                disabled={submittingAuth}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#F75D3E] hover:bg-[#E5492B] text-white shadow-sm cursor-pointer disabled:opacity-60"
              >
                {submittingAuth && <Loader2 className="w-4 h-4 animate-spin" />}
                {needsProfile ? 'Register & View Shop Loyalty Programs' : 'Login & View Shop Loyalty Programs'}
              </button>
            </form>
          </div>
        ) : (
          <>
            {/* STEP 2: Logged-in Customer Detail Card (Locked session, no account switch) */}
            <div className="rounded-2xl bg-white border border-gray-200 p-3.5 sm:p-5 shadow-2xs flex items-center justify-between gap-2.5 animate-fade-in">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#111317] text-white font-display font-bold text-xs sm:text-sm flex items-center justify-center shrink-0">
                  {getInitials(loggedCustomer.name)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <p className="text-xs sm:text-sm font-bold text-[#111317]">{loggedCustomer.name}</p>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[9.5px] font-semibold">
                      <Cookie className="w-2.5 h-2.5" />
                      {autoLoggedViaCookie ? 'Verified Cookie Session' : 'Verified Member'}
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-gray-500 tabular-nums mt-0.5 truncate">
                    {loggedCustomer.mobile}
                    {loggedCustomer.email ? ` • ${loggedCustomer.email}` : ''}
                  </p>
                </div>
              </div>
            </div>

            {/* STEP 3: Loyalty Programs ONLY when shop is Active */}
            {shop.status !== 'Active' ? (
              <div className="rounded-3xl bg-white border border-amber-200 p-6 shadow-2xs text-center space-y-2.5 animate-fade-in">
                <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <h2 className="text-base font-display font-bold text-[#111317]">
                  {shop.name} is Currently {shop.status}
                </h2>
                <p className="text-xs text-gray-600 max-w-sm mx-auto leading-relaxed">
                  Loyalty programs, wallet cards, and stamp requests for this shop are temporarily
                  unavailable while the shop is {shop.status.toLowerCase()}.
                </p>
              </div>
            ) : (
              <>
                <div className="rounded-2xl sm:rounded-3xl bg-white border border-gray-200 p-3.5 sm:p-6 shadow-2xs space-y-3">
                  <div>
                    <h2 className="text-sm sm:text-base font-display font-extrabold text-[#111317]">
                      {shop.name} Loyalty Programs ({shopPrograms.length})
                    </h2>
                    <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">
                      Tap any program below to open your wallet card and request a stamp.
                    </p>
                  </div>

                  {shopPrograms.length === 0 ? (
                    <EmptyState
                      icon={Award}
                      title="No active programs at this shop"
                      description="This shop has not activated any loyalty cards yet."
                    />
                  ) : (
                    <div className="space-y-2">
                      {shopPrograms.map((prog) => {
                        const mem = memberships.find(
                          (m) =>
                            m.customerId === loggedCustomer.id &&
                            m.shopId === shopId &&
                            m.programId === prog.id
                        );
                        const isSelected = selectedProgram?.id === prog.id;

                        return (
                          <button
                            key={prog.id}
                            type="button"
                            onClick={() => handleSelectProgram(prog)}
                            className={`w-full text-left p-3 sm:p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                              isSelected
                                ? 'border-[#F75D3E] bg-[#FFF1EE]/65 shadow-xs'
                                : 'border-gray-200 hover:border-[#F75D3E]/50 hover:bg-[#F8F9FB]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs sm:text-sm font-display font-bold text-[#111317]">
                                  {prog.name}
                                </span>
                                {mem && <StatusBadge status={mem.rewardStatus} size="sm" />}
                              </div>
                              <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-1">
                                {prog.description}
                              </p>
                              <p className="text-[11px] font-semibold text-[#F75D3E] mt-1 inline-flex items-center gap-1">
                                <Gift className="w-3 h-3" />
                                {prog.requiredStamps} stamps → {prog.rewardTitle || prog.rewardName}
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="px-2 py-0.5 rounded-lg bg-[#111317] text-white text-[11px] font-bold tabular-nums">
                                {mem ? `${mem.currentStamps}/${prog.requiredStamps}` : `0/${prog.requiredStamps}`}
                              </span>
                              <ChevronRight className="w-4 h-4 text-gray-400" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* STEP 4: Selected Program Wallet Card + Request Stamp Button */}
                {selectedProgram && (
              <div className="rounded-2xl sm:rounded-3xl bg-white border border-gray-200 p-3.5 sm:p-6 shadow-lg space-y-4 animate-scale-in">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#F75D3E]">
                      Your Digital Wallet Card
                    </p>
                    <h3 className="text-sm sm:text-base font-display font-bold text-[#111317] truncate">
                      {shop.name} — {selectedProgram.name}
                    </h3>
                  </div>
                  {selectedMembership && <StatusBadge status={selectedMembership.rewardStatus} size="sm" />}
                </div>

                <WalletCardPreview
                  shop={shop}
                  program={selectedProgram}
                  design={selectedProgram.cardDesign}
                  currentStamps={selectedMembership?.currentStamps || 0}
                  customerName={loggedCustomer.name}
                  membershipId={selectedMembership?.id || 'NEW'}
                  totalRedeems={programRedemptions.length}
                  showSocialLinks
                />

                {programRedemptions.length > 0 && (
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      {selectedMembership?.currentStamps === 0
                        ? 'Reward redeemed successfully! Collect stamps for your next reward.'
                        : `You have redeemed ${programRedemptions.length} reward${
                            programRedemptions.length === 1 ? '' : 's'
                          } in this program.`}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold tabular-nums shrink-0">
                      {programRedemptions.length} Redeemed
                    </span>
                  </div>
                )}

                {actionError && (
                  <p className="text-xs font-medium text-rose-600 text-center">{actionError}</p>
                )}

                {/* Stamp Request / Reward Claim Action */}
                {selectedMembership?.rewardStatus === 'Reward Ready' ? (
                  pendingRewardReq ? (
                    <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-center space-y-1">
                      <p className="text-xs font-bold text-amber-900">
                        Reward Redemption Request Pending Owner Confirmation
                      </p>
                      <p className="text-[11px] text-amber-800">
                        Show your card at {shop.name}&apos;s counter to claim{' '}
                        <strong>{selectedProgram.rewardTitle || selectedProgram.rewardName}</strong>.
                      </p>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={handleRequestReward}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm cursor-pointer disabled:opacity-60"
                    >
                      {actionBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Sparkles className="w-4 h-4" />
                      )}
                      Claim Reward ({selectedProgram.rewardTitle || selectedProgram.rewardName})
                    </button>
                  )
                ) : pendingStampReq ? (
                  <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-center space-y-1">
                    <p className="text-xs font-bold text-amber-900 flex items-center justify-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-600" />
                      Stamp Request Sent — Waiting for Shop Owner Approval
                    </p>
                    <p className="text-[11px] text-amber-800">
                      Live sync active — as soon as {shop.ownerName} clicks Approve, +1 stamp will
                      appear automatically on this card without refreshing.
                    </p>
                  </div>
                ) : isCooldownActive ? (
                  <div className="space-y-2.5">
                    <div className="rounded-2xl bg-[#FFF1EE] border border-[#F75D3E]/25 p-3.5 text-center space-y-1">
                      <p className="text-xs font-bold text-[#111317] flex items-center justify-center gap-1.5">
                        <Timer className="w-4 h-4 text-[#F75D3E]" />
                        {cooldownInfo.reason === 'redeemed'
                          ? 'Reward Redeemed! Next stamp request unlocks in'
                          : 'Stamp Approved! Next stamp request unlocks in'}
                      </p>
                      <p className="text-lg font-display font-extrabold text-[#F75D3E] tabular-nums">
                        {formatCountdownHMS(cooldownRemainingMs)}
                      </p>
                      <p className="text-[10.5px] text-gray-600">
                        This program has a {cooldownInfo.cooldownHours}-hour cooldown between
                        requests. The button below enables automatically when the timer ends.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs sm:text-sm font-bold bg-gray-200 text-gray-500 cursor-not-allowed tabular-nums"
                    >
                      <Timer className="w-4 h-4" />
                      Redeem / Request Stamp ({formatCountdownHMS(cooldownRemainingMs)})
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={handleRequestStamp}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl text-sm font-bold bg-[#F75D3E] hover:bg-[#E5492B] text-white shadow-sm shadow-[#F75D3E]/25 cursor-pointer disabled:opacity-60"
                  >
                    {actionBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Stamp className="w-4 h-4" />
                    )}
                    Redeem / Request Stamp
                  </button>
                )}
              </div>
            )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
