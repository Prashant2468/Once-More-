import React, { createContext, useContext, useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { REFERENCE_TODAY } from '../utils/formatters';
import { getCustomerCookie, setCustomerCookie } from '../utils/cookies';
import { api, getAuthToken, setAuthToken, getEventsUrl } from '../services/api';

const AdminContext = createContext(null);

const AUTH_STORAGE_KEY = 'once_more_auth_session_v1';

function loadAuthSession() {
  const defaults = {
    isAuthenticated: false,
    userRole: 'admin',
    activeShopId: '',
    activeCustomerId: getCustomerCookie()?.id || '',
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.isAuthenticated !== 'boolean') return defaults;
    if (parsed.isAuthenticated && !getAuthToken()) return defaults;
    return {
      ...defaults,
      ...parsed,
      activeCustomerId: parsed.activeCustomerId || defaults.activeCustomerId,
    };
  } catch {
    return defaults;
  }
}

export function AdminProvider({ children }) {
  const bootAuth = useMemo(() => loadAuthSession(), []);

  const [shops, setShops] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [stampTransactions, setStampTransactions] = useState([]);
  const [rewardRedemptions, setRewardRedemptions] = useState([]);
  const [stampRequests, setStampRequests] = useState([]);
  const [rewardRequests, setRewardRequests] = useState([]);
  const [shopkeeperPrefs, setShopkeeperPrefs] = useState({});

  const [adminProfile, setAdminProfile] = useState({
    name: 'Admin',
    email: 'admin@gmail.com',
    phone: '',
    role: 'Super Admin',
  });

  const [platformSettings, setPlatformSettings] = useState({
    platformName: 'Once More',
    logoStyle: 'coral',
    supportEmail: 'support@oncemore.in',
    supportPhone: '',
    supportAddress: '',
  });

  const [isAuthenticated, setIsAuthenticated] = useState(bootAuth.isAuthenticated);
  const [userRole, setUserRole] = useState(bootAuth.userRole);
  const [activeShopId, setActiveShopId] = useState(bootAuth.activeShopId);
  const [activeCustomerId, setActiveCustomerId] = useState(bootAuth.activeCustomerId);

  const [dbLoading, setDbLoading] = useState(true);
  const [dbConnected, setDbConnected] = useState(false);
  const [dbError, setDbError] = useState('');
  const [realtimeTick, setRealtimeTick] = useState(0);

  const [toasts, setToasts] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(4);
  const [shopkeeperNotifications, setShopkeeperNotifications] = useState([]);

  const liveSessionRef = useRef({
    isAuthenticated,
    userRole,
    activeShopId,
    activeCustomerId,
  });
  useEffect(() => {
    liveSessionRef.current = {
      isAuthenticated,
      userRole,
      activeShopId,
      activeCustomerId,
    };
  }, [isAuthenticated, userRole, activeShopId, activeCustomerId]);

  const showToast = useCallback((title, description = '', type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, title, description, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setUnreadNotifications(0);
  }, []);

  const markShopkeeperNotificationsRead = useCallback(() => {
    setShopkeeperNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  // Persist auth session across browser refreshes
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({
          isAuthenticated,
          userRole,
          activeShopId,
          activeCustomerId,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [isAuthenticated, userRole, activeShopId, activeCustomerId]);

  const syncFromDb = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setDbLoading(true);
    try {
      const data = await api.bootstrap();
      if (data.authenticated === false && liveSessionRef.current.isAuthenticated) {
        setAuthToken('');
        setIsAuthenticated(false);
        setActiveShopId('');
      }
      setShops(data.shops || []);
      setPrograms(data.programs || []);
      setCustomers(data.customers || []);
      setMemberships(data.memberships || []);
      setStampTransactions(data.stampTransactions || []);
      setRewardRedemptions(data.rewardRedemptions || []);
      setStampRequests(data.stampRequests || []);
      setRewardRequests(data.rewardRequests || []);
      setShopkeeperPrefs(data.shopkeeperPrefs || {});
      if (data.adminProfile) setAdminProfile(data.adminProfile);
      if (data.platformSettings) setPlatformSettings(data.platformSettings);
      setDbConnected(true);
      setDbError('');
      return true;
    } catch (err) {
      setDbConnected(false);
      setDbError(
        err.message ||
          'Unable to connect to Once More servers. Please try again in a moment.'
      );
      return false;
    } finally {
      if (!silent) setDbLoading(false);
    }
  }, []);

  useEffect(() => {
    syncFromDb();
  }, [syncFromDb]);

  // Real-time Server-Sent Events (SSE) subscription for zero-refresh updates
  useEffect(() => {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') return undefined;

    let es = null;
    let fallbackTimer = null;
    let sseActive = false;

    const handleRealtimeEvent = (ev) => {
      try {
        const payload = JSON.parse(ev.data);
        if (!payload || payload.type === 'connected') return;

        // Immediately re-sync state from MySQL for all open views
        setRealtimeTick((n) => n + 1);
        syncFromDb({ silent: true });

        const sess = liveSessionRef.current;
        const cookieCustId = getCustomerCookie()?.id;
        const currentCustId = cookieCustId || sess.activeCustomerId;

        // Shopkeeper live message notifications
        if (sess.isAuthenticated && sess.userRole === 'shopkeeper' && payload.shopCode === sess.activeShopId) {
          if (payload.type === 'stamp_request_created') {
            const msg = `${payload.customerName} requested +1 stamp for ${payload.programName}.`;
            setShopkeeperNotifications((prev) => [
              {
                id: `NTF-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                title: `Stamp Request from ${payload.customerName}`,
                message: msg,
                time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                link: '/shopkeeper/stamp-requests',
                read: false,
              },
              ...prev.slice(0, 19),
            ]);
            showToast(`New Stamp Request from ${payload.customerName}`, msg, 'info');
          } else if (payload.type === 'reward_request_created') {
            const msg = `${payload.customerName} wants to redeem "${payload.rewardTitle}" (${payload.programName}).`;
            setShopkeeperNotifications((prev) => [
              {
                id: `NTF-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                title: `Reward Claim from ${payload.customerName}`,
                message: msg,
                time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                link: '/shopkeeper/reward-requests',
                read: false,
              },
              ...prev.slice(0, 19),
            ]);
            showToast(`Reward Claim from ${payload.customerName}`, msg, 'info');
          }
        }

        // Customer live stamp & reward update notifications on /join/:shopId
        if (currentCustId && payload.customerCode === currentCustId) {
          if (payload.type === 'stamp_request_approved') {
            showToast(
              'Stamp Approved!',
              `+1 stamp added to ${payload.programName} (${payload.currentStamps}/${payload.requiredStamps}).`
            );
          } else if (payload.type === 'reward_request_approved') {
            showToast(
              'Reward Redeemed!',
              `"${payload.rewardTitle}" confirmed at ${payload.shopName}. New stamp cycle started!`
            );
          }
        }
      } catch {
        // Ignore malformed SSE frames
      }
    };

    try {
      es = new EventSource(getEventsUrl());
      es.onopen = () => {
        sseActive = true;
      };
      es.onmessage = handleRealtimeEvent;
      es.onerror = () => {
        sseActive = false;
      };
    } catch {
      sseActive = false;
    }

    // Resilient fallback sync if SSE isn't connected
    fallbackTimer = setInterval(() => {
      if (!sseActive) {
        syncFromDb({ silent: true });
      }
    }, 5000);

    return () => {
      if (es) es.close();
      if (fallbackTimer) clearInterval(fallbackTimer);
    };
  }, [syncFromDb, showToast]);

  // Derived lookup maps & dynamic aggregates computed straight from live MySQL rows
  const derived = useMemo(() => {
    const shopMap = Object.fromEntries(shops.map((s) => [s.id, s]));
    const programMap = Object.fromEntries(programs.map((p) => [p.id, p]));
    const customerMap = Object.fromEntries(customers.map((c) => [c.id, c]));

    const totalShops = shops.length;
    const activeShops = shops.filter((s) => s.status === 'Active').length;
    const inactiveShops = shops.filter((s) => s.status === 'Inactive').length;
    const suspendedShops = shops.filter((s) => s.status === 'Suspended').length;

    const totalCustomers = customers.length;
    const currentMonthPrefix = REFERENCE_TODAY.slice(0, 7);
    const newCustomersThisMonth = customers.filter((c) =>
      c.registrationDate?.startsWith(currentMonthPrefix)
    ).length;

    const totalPrograms = programs.length;
    const activePrograms = programs.filter((p) => p.status === 'Active').length;

    const totalStampsIssued = stampTransactions.reduce((sum, t) => sum + t.stampsIssued, 0);
    const stampsIssuedToday = stampTransactions
      .filter((t) => t.date === REFERENCE_TODAY)
      .reduce((sum, t) => sum + t.stampsIssued, 0);

    const totalRewardsRedeemed = rewardRedemptions.length;
    const activeMemberships = memberships.filter((m) => {
      const shop = shopMap[m.shopId];
      const prog = programMap[m.programId];
      const cust = customerMap[m.customerId];
      return shop?.status === 'Active' && prog?.status === 'Active' && cust?.status === 'Active';
    }).length;

    const shopStatsMap = {};
    shops.forEach((shop) => {
      const shopPrograms = programs.filter((p) => p.shopId === shop.id);
      const shopMemberships = memberships.filter((m) => m.shopId === shop.id);
      const uniqueCustomerIds = new Set(shopMemberships.map((m) => m.customerId));
      const shopStamps = stampTransactions
        .filter((t) => t.shopId === shop.id)
        .reduce((sum, t) => sum + t.stampsIssued, 0);
      const shopRedemptions = rewardRedemptions.filter((r) => r.shopId === shop.id).length;

      shopStatsMap[shop.id] = {
        totalPrograms: shopPrograms.length,
        activePrograms: shopPrograms.filter((p) => p.status === 'Active').length,
        totalUniqueCustomers: uniqueCustomerIds.size,
        totalStampsIssued: shopStamps,
        totalRewardsRedeemed: shopRedemptions,
      };
    });

    const programStatsMap = {};
    programs.forEach((prog) => {
      const progMemberships = memberships.filter((m) => m.programId === prog.id);
      const activeProgCustomers = progMemberships.filter(
        (m) => customerMap[m.customerId]?.status === 'Active' && m.currentStamps > 0
      ).length;
      const progStamps = stampTransactions
        .filter((t) => t.programId === prog.id)
        .reduce((sum, t) => sum + t.stampsIssued, 0);
      const progRedemptions = rewardRedemptions.filter((r) => r.programId === prog.id).length;

      programStatsMap[prog.id] = {
        totalEnrolled: progMemberships.length,
        activeCustomers: activeProgCustomers,
        totalStampsIssued: progStamps,
        totalRewardsRedeemed: progRedemptions,
      };
    });

    const customerStatsMap = {};
    customers.forEach((cust) => {
      const custMemberships = memberships.filter((m) => m.customerId === cust.id);
      const uniqueShopIds = new Set(custMemberships.map((m) => m.shopId));
      const totalCurrentStamps = custMemberships.reduce((sum, m) => sum + m.currentStamps, 0);
      const totalRewardsReady = custMemberships.filter(
        (m) => m.rewardStatus === 'Reward Ready'
      ).length;
      const custRedemptions = rewardRedemptions.filter((r) => r.customerId === cust.id).length;
      const totalVisits = custMemberships.reduce((sum, m) => sum + m.totalVisits, 0);
      const lastActivity = custMemberships.reduce((latest, m) => {
        return !latest || m.lastVisitDate > latest ? m.lastVisitDate : latest;
      }, cust.registrationDate);

      customerStatsMap[cust.id] = {
        totalShopMemberships: custMemberships.length,
        totalUniqueShops: uniqueShopIds.size,
        activeMemberships: custMemberships.filter(
          (m) =>
            shopMap[m.shopId]?.status === 'Active' && programMap[m.programId]?.status === 'Active'
        ).length,
        totalStampsCollected: totalCurrentStamps,
        totalRewardsReady,
        totalRewardsRedeemed: custRedemptions,
        totalVisits,
        lastActivity,
      };
    });

    const events = [];
    shops.forEach((s) => {
      events.push({
        id: `ACT-SHP-${s.id}`,
        type: 'shop_registered',
        title: 'New shop registered',
        description: `${s.name} (${s.category}) onboarded by ${s.ownerName}`,
        timestamp: `${s.registrationDate}T11:00:00`,
        date: s.registrationDate,
        link: `/shops/${s.id}`,
      });
    });

    customers.slice(0, 10).forEach((c) => {
      events.push({
        id: `ACT-CUS-${c.id}`,
        type: 'customer_registered',
        title: 'New customer registered',
        description: `${c.name} (${c.mobile}) joined Once More`,
        timestamp: `${c.registrationDate}T12:15:00`,
        date: c.registrationDate,
        link: `/customers/${c.id}`,
      });
    });

    programs.slice(0, 8).forEach((p) => {
      const shopName = shopMap[p.shopId]?.name || 'Shop';
      events.push({
        id: `ACT-PRG-${p.id}`,
        type: p.status === 'Active' ? 'program_activated' : 'program_created',
        title: p.status === 'Active' ? 'Loyalty program activated' : 'Loyalty program created',
        description: `${shopName} launched "${p.name}" (${p.requiredStamps} stamps → ${p.rewardName})`,
        timestamp: `${p.createdAt}T14:20:00`,
        date: p.createdAt,
        link: `/shops/${p.shopId}/programs/${p.id}`,
      });
    });

    stampTransactions.slice(0, 12).forEach((t) => {
      const shopName = shopMap[t.shopId]?.name || 'Shop';
      const custName = customerMap[t.customerId]?.name || 'Customer';
      const progName = programMap[t.programId]?.name || 'Program';
      events.push({
        id: `ACT-${t.id}`,
        type: 'stamp_issued',
        title: 'Stamp issued',
        description: `${custName} received +1 stamp at ${shopName} (${progName})`,
        timestamp: t.timestamp,
        date: t.date,
        link: `/shops/${t.shopId}/programs/${t.programId}/memberships/${t.membershipId}`,
      });
    });

    rewardRedemptions.slice(0, 8).forEach((r) => {
      const shopName = shopMap[r.shopId]?.name || 'Shop';
      const custName = customerMap[r.customerId]?.name || 'Customer';
      events.push({
        id: `ACT-${r.id}`,
        type: 'reward_redeemed',
        title: 'Reward redeemed',
        description: `${custName} redeemed "${r.rewardName}" at ${shopName}`,
        timestamp: r.timestamp,
        date: r.date,
        link: `/shops/${r.shopId}/programs/${r.programId}/memberships/${r.membershipId}`,
      });
    });

    events.sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    return {
      shopMap,
      programMap,
      customerMap,
      shopStatsMap,
      programStatsMap,
      customerStatsMap,
      platformStats: {
        totalShops,
        activeShops,
        inactiveShops,
        suspendedShops,
        totalCustomers,
        newCustomersThisMonth,
        totalPrograms,
        activePrograms,
        totalStampsIssued,
        stampsIssuedToday,
        totalRewardsRedeemed,
        activeMemberships,
      },
      activityFeed: events,
    };
  }, [shops, programs, customers, memberships, stampTransactions, rewardRedemptions]);

  // ============================================================================
  // AUTH ACTIONS (MySQL Verified)
  // ============================================================================

  const loginAdmin = useCallback(
    async ({ email, password }) => {
      try {
        const res = await api.adminLogin({ email, password });
        if (res.token) setAuthToken(res.token);
        setAdminProfile(res.admin);
        setUserRole('admin');
        setIsAuthenticated(true);
        await syncFromDb({ silent: true });
        showToast('Welcome back', `Signed in as ${res.admin.name}.`);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },
    [syncFromDb, showToast]
  );

  const sendShopkeeperOtp = useCallback(async ({ ownerName, email }) => {
    try {
      const res = await api.sendShopkeeperOtp({ ownerName, email });
      return { ok: true, ...res };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  }, []);

  const verifyShopkeeperOtp = useCallback(
    async ({ email, otp }) => {
      try {
        const res = await api.verifyShopkeeperOtp({ email, otp });
        if (res.token) setAuthToken(res.token);
        setUserRole('shopkeeper');
        setActiveShopId(res.shopCode);
        setShopkeeperNotifications([]);
        setIsAuthenticated(true);
        await syncFromDb({ silent: true });
        showToast('Welcome back', `Signed in as ${res.ownerName} (${res.shopName}).`);
        return { ok: true, shopCode: res.shopCode };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },
    [syncFromDb, showToast]
  );

  const logout = useCallback(() => {
    setAuthToken('');
    setIsAuthenticated(false);
    setActiveShopId('');
    setShops([]);
    setPrograms([]);
    setCustomers([]);
    setMemberships([]);
    setStampTransactions([]);
    setRewardRedemptions([]);
    setStampRequests([]);
    setRewardRequests([]);
    showToast('Logged out', 'You have signed out of Once More.', 'info');
  }, [showToast]);

  // ============================================================================
  // SHOPS CRUD
  // ============================================================================

  const addShop = useCallback(
    async (formData) => {
      const res = await api.addShop(formData);
      await syncFromDb({ silent: true });
      showToast('New shop registered', `${formData.name.trim()} has been created.`);
      return res.shopCode;
    },
    [syncFromDb, showToast]
  );

  const updateShop = useCallback(
    async (shopId, updates) => {
      await api.updateShop(shopId, updates);
      await syncFromDb({ silent: true });
      showToast('Shop details updated', 'Changes saved successfully.');
    },
    [syncFromDb, showToast]
  );

  const changeShopStatus = useCallback(
    async (shopId, newStatus) => {
      const target = derived.shopMap[shopId];
      await api.changeShopStatus(shopId, newStatus);
      await syncFromDb({ silent: true });
      showToast(`Shop ${newStatus}`, `${target?.name || shopId} is now ${newStatus}.`);
    },
    [derived.shopMap, syncFromDb, showToast]
  );

  const deleteShop = useCallback(
    async (shopId) => {
      const target = derived.shopMap[shopId];
      await api.deleteShop(shopId);
      await syncFromDb({ silent: true });
      showToast('Shop deleted', `${target?.name || shopId} has been removed.`, 'info');
    },
    [derived.shopMap, syncFromDb, showToast]
  );

  const updateShopkeeperPrefs = useCallback(
    async (shopId, prefs) => {
      await api.updateShopPrefs(shopId, prefs);
      await syncFromDb({ silent: true });
      showToast('Preferences saved', 'Shopkeeper settings updated successfully.');
    },
    [syncFromDb, showToast]
  );

  // ============================================================================
  // LOYALTY PROGRAMS & WALLET CARD DESIGNER CRUD
  // ============================================================================

  const createProgram = useCallback(
    async (shopId, data) => {
      const res = await api.createProgram({ shopId, ...data });
      await syncFromDb({ silent: true });
      showToast('Loyalty program created', `"${data.name.trim()}" is ready.`);
      return res.programCode;
    },
    [syncFromDb, showToast]
  );

  const updateProgram = useCallback(
    async (programId, updates) => {
      await api.updateProgram(programId, updates);
      await syncFromDb({ silent: true });
      showToast('Program updated', 'Loyalty program details saved.');
    },
    [syncFromDb, showToast]
  );

  const toggleProgramStatus = useCallback(
    async (programId, newStatus) => {
      const target = derived.programMap[programId];
      await api.toggleProgramStatus(programId, newStatus);
      await syncFromDb({ silent: true });
      showToast(
        `Program ${newStatus === 'Active' ? 'Activated' : 'Deactivated'}`,
        `"${target?.name || programId}" is now ${newStatus}.`
      );
    },
    [derived.programMap, syncFromDb, showToast]
  );

  const deleteProgram = useCallback(
    async (programId) => {
      const target = derived.programMap[programId];
      await api.deleteProgram(programId);
      await syncFromDb({ silent: true });
      showToast('Program deleted', `"${target?.name || programId}" removed.`, 'info');
    },
    [derived.programMap, syncFromDb, showToast]
  );

  const saveProgramCardDesign = useCallback(
    async (programId, cardDesign) => {
      await api.saveCardDesign(programId, cardDesign);
      await syncFromDb({ silent: true });
      showToast('Wallet card design saved', 'Design updated and live for customers.');
    },
    [syncFromDb, showToast]
  );

  // ============================================================================
  // CUSTOMERS & MEMBERSHIPS CRUD
  // ============================================================================

  const addCustomer = useCallback(
    async (payload) => {
      try {
        const res = await api.addCustomer(payload);
        await syncFromDb({ silent: true });
        showToast('Customer added', `${payload.name.trim()} has been added.`);
        return { ok: true, customerCode: res.customerCode };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },
    [syncFromDb, showToast]
  );

  const updateCustomer = useCallback(
    async (customerId, updates) => {
      try {
        await api.updateCustomer(customerId, updates);
        await syncFromDb({ silent: true });
        showToast('Customer updated', 'Customer profile saved successfully.');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },
    [syncFromDb, showToast]
  );

  const changeCustomerStatus = useCallback(
    async (customerId, newStatus) => {
      const target = derived.customerMap[customerId];
      await api.changeCustomerStatus(customerId, newStatus);
      await syncFromDb({ silent: true });
      showToast(
        `Customer ${newStatus === 'Blocked' ? 'Blocked' : 'Activated'}`,
        `${target?.name || customerId} is now ${newStatus}.`
      );
    },
    [derived.customerMap, syncFromDb, showToast]
  );

  const deleteCustomer = useCallback(
    async (customerId) => {
      const target = derived.customerMap[customerId];
      await api.deleteCustomer(customerId);
      await syncFromDb({ silent: true });
      showToast('Customer deleted', `${target?.name || customerId} removed.`, 'info');
    },
    [derived.customerMap, syncFromDb, showToast]
  );

  const addShopCustomer = useCallback(
    async (shopId, payload) => {
      try {
        const res = await api.addShopCustomer(shopId, payload);
        await syncFromDb({ silent: true });
        showToast('Customer enrolled', 'Customer added to your loyalty program.');
        return { ok: true, ...res };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },
    [syncFromDb, showToast]
  );

  const removeMembership = useCallback(
    async (membershipId) => {
      await api.deleteMembership(membershipId);
      await syncFromDb({ silent: true });
      showToast('Membership removed', 'Customer enrollment deleted.', 'info');
    },
    [syncFromDb, showToast]
  );

  // ============================================================================
  // CUSTOMER QR CHECK-IN, STAMPS & REWARDS
  // ============================================================================

  const customerQrLoginOrRegister = useCallback(
    async ({ name = '', mobile = '', email = '' }) => {
      try {
        const res = await api.customerQrAuth({ name, mobile, email });
        setCustomerCookie(res.customer);
        setActiveCustomerId(res.customer.id);
        await syncFromDb({ silent: true });
        showToast(
          res.isNew ? 'Account created' : 'Welcome back!',
          `Logged in as ${res.customer.name}.`
        );
        return { ok: true, customer: res.customer, isNew: res.isNew };
      } catch (err) {
        return { ok: false, error: err.message, needsProfile: err.payload?.needsProfile };
      }
    },
    [syncFromDb, showToast]
  );

  const ensureProgramMembership = useCallback(
    async ({ shopId, programId, customerId }) => {
      try {
        const res = await api.ensureMembership({ shopId, programId, customerId });
        await syncFromDb({ silent: true });
        return res;
      } catch {
        return null;
      }
    },
    [syncFromDb]
  );

  const requestCustomerStamp = useCallback(
    async ({ shopId, programId, customerId, note }) => {
      try {
        const res = await api.requestStamp({ shopId, programId, customerId, note });
        await syncFromDb({ silent: true });
        const shop = derived.shopMap[shopId];
        const prog = derived.programMap[programId];
        showToast(
          'Stamp request sent!',
          `${shop?.name || 'Shop'} will approve your +1 stamp for ${prog?.name || 'program'}.`
        );
        return { ok: true, ...res };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },
    [derived.shopMap, derived.programMap, syncFromDb, showToast]
  );

  const requestCustomerReward = useCallback(
    async ({ shopId, programId, customerId }) => {
      try {
        const res = await api.requestReward({ shopId, programId, customerId });
        await syncFromDb({ silent: true });
        showToast('Reward claim sent!', 'Show this at the counter to redeem.');
        return { ok: true, ...res };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },
    [syncFromDb, showToast]
  );

  const approveStampRequest = useCallback(
    async (requestId) => {
      try {
        await api.approveStampRequest(requestId);
        await syncFromDb({ silent: true });
        showToast('Stamp request approved', '+1 stamp issued and recorded.');
        return true;
      } catch (err) {
        showToast('Action failed', err.message, 'error');
        return false;
      }
    },
    [syncFromDb, showToast]
  );

  const rejectStampRequest = useCallback(
    async (requestId) => {
      await api.rejectStampRequest(requestId);
      await syncFromDb({ silent: true });
      showToast('Stamp request rejected', 'No stamp was awarded.', 'info');
    },
    [syncFromDb, showToast]
  );

  const deleteStampRequest = useCallback(
    async (requestId) => {
      await api.deleteStampRequest(requestId);
      await syncFromDb({ silent: true });
      showToast('Request deleted', 'Stamp request removed.', 'info');
    },
    [syncFromDb, showToast]
  );

  const issueManualStamp = useCallback(
    async ({ shopId, programId, customerId, note }) => {
      try {
        await api.issueManualStamp({ shopId, programId, customerId, note });
        await syncFromDb({ silent: true });
        showToast('Stamp issued', '+1 verified stamp recorded.');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },
    [syncFromDb, showToast]
  );

  const approveRewardRequest = useCallback(
    async (requestId) => {
      try {
        await api.approveRewardRequest(requestId);
        await syncFromDb({ silent: true });
        showToast('Reward redeemed!', 'Redemption recorded and new stamp cycle started.');
        return true;
      } catch (err) {
        showToast('Redemption failed', err.message, 'error');
        return false;
      }
    },
    [syncFromDb, showToast]
  );

  const rejectRewardRequest = useCallback(
    async (requestId) => {
      await api.rejectRewardRequest(requestId);
      await syncFromDb({ silent: true });
      showToast('Reward request rejected', 'Customer stamps remain intact.', 'info');
    },
    [syncFromDb, showToast]
  );

  const deleteRewardRequest = useCallback(
    async (requestId) => {
      await api.deleteRewardRequest(requestId);
      await syncFromDb({ silent: true });
      showToast('Request deleted', 'Reward request removed.', 'info');
    },
    [syncFromDb, showToast]
  );

  // ============================================================================
  // ADMIN SETTINGS
  // ============================================================================

  const updateAdminProfile = useCallback(
    async (updates) => {
      await api.updateAdminProfile(updates);
      await syncFromDb({ silent: true });
      showToast('Admin profile updated', 'Profile changes saved.');
    },
    [syncFromDb, showToast]
  );

  const changePassword = useCallback(
    async (currentPassword, newPassword) => {
      try {
        await api.changeAdminPassword({ currentPassword, newPassword });
        showToast('Password updated', 'Super Admin password changed successfully.');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: err.message };
      }
    },
    [showToast]
  );

  const updatePlatformSettings = useCallback(
    async (updates) => {
      const next = { ...platformSettings, ...updates };
      await api.updatePlatformSettings(next);
      await syncFromDb({ silent: true });
      showToast('Platform settings saved', 'Platform settings updated.');
    },
    [platformSettings, syncFromDb, showToast]
  );

  const value = {
    dbLoading,
    dbConnected,
    dbError,
    syncFromDb,
    shops,
    programs,
    customers,
    memberships,
    stampTransactions,
    rewardRedemptions,
    stampRequests,
    rewardRequests,
    shopkeeperPrefs,
    ...derived,
    isAuthenticated,
    userRole,
    activeShopId,
    activeCustomerId,
    setActiveShopId,
    setActiveCustomerId,
    adminProfile,
    platformSettings,
    toasts,
    unreadNotifications,
    shopkeeperNotifications,
    showToast,
    dismissToast,
    markAllNotificationsRead,
    markShopkeeperNotificationsRead,
    loginAdmin,
    sendShopkeeperOtp,
    verifyShopkeeperOtp,
    logout,
    realtimeTick,
    addShop,
    updateShop,
    changeShopStatus,
    deleteShop,
    updateShopkeeperPrefs,
    createProgram,
    updateProgram,
    toggleProgramStatus,
    deleteProgram,
    saveProgramCardDesign,
    addCustomer,
    updateCustomer,
    changeCustomerStatus,
    deleteCustomer,
    addShopCustomer,
    removeMembership,
    customerQrLoginOrRegister,
    ensureProgramMembership,
    requestCustomerStamp,
    requestCustomerReward,
    approveStampRequest,
    rejectStampRequest,
    deleteStampRequest,
    issueManualStamp,
    approveRewardRequest,
    rejectRewardRequest,
    deleteRewardRequest,
    updateAdminProfile,
    changePassword,
    updatePlatformSettings,
  };

  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminProvider');
  return ctx;
}
