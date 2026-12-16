import React, { useState, useMemo, useRef, useEffect } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  Award,
  Palette,
  QrCode,
  Users,
  Stamp,
  Gift,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  Bell,
  CheckCheck,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ConfirmDialog, ShopAvatar, StatusBadge } from './ui';
import { useAdmin } from '../context/AdminContext';
import { getInitials } from '../utils/formatters';

export function ShopkeeperLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    shopMap,
    activeShopId,
    platformSettings,
    stampRequests,
    rewardRequests,
    shopkeeperNotifications,
    markShopkeeperNotificationsRead,
    customerMap,
    programMap,
    logout,
  } = useAdmin();

  const currentShop = shopMap[activeShopId];
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const profileRef = useRef(null);
  const notifRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setProfileOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleOutside(e) {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const pendingStampsCount = useMemo(
    () =>
      stampRequests.filter((r) => r.shopId === activeShopId && r.status === 'Pending').length,
    [stampRequests, activeShopId]
  );

  const pendingRewardsCount = useMemo(
    () =>
      rewardRequests.filter((r) => r.shopId === activeShopId && r.status === 'Pending').length,
    [rewardRequests, activeShopId]
  );

  const { pageTitle, breadcrumbs } = useMemo(() => {
    const p = location.pathname;
    const base = [{ label: currentShop?.name || 'My Shop', to: '/shopkeeper' }];
    if (p === '/shopkeeper' || p === '/shopkeeper/') {
      return { pageTitle: 'Shop Dashboard', breadcrumbs: base };
    }
    if (p.startsWith('/shopkeeper/my-shop')) {
      return { pageTitle: 'My Shop Profile', breadcrumbs: [...base, { label: 'My Shop', to: p }] };
    }
    if (p.startsWith('/shopkeeper/programs')) {
      return {
        pageTitle: 'Loyalty Programs',
        breadcrumbs: [...base, { label: 'Loyalty Programs', to: '/shopkeeper/programs' }],
      };
    }
    if (p.startsWith('/shopkeeper/card-designer')) {
      return {
        pageTitle: 'Wallet Card Designer',
        breadcrumbs: [...base, { label: 'Wallet Card Designer', to: p }],
      };
    }
    if (p.startsWith('/shopkeeper/qr-code')) {
      return { pageTitle: 'Shop QR Code', breadcrumbs: [...base, { label: 'QR Code', to: p }] };
    }
    if (p.startsWith('/shopkeeper/customers')) {
      const parts = p.split('/').filter(Boolean);
      const crumbs = [...base, { label: 'Customers', to: '/shopkeeper/customers' }];
      if (parts.length > 2) {
        crumbs.push({ label: parts[2], to: p });
        return { pageTitle: 'Customer Membership Profile', breadcrumbs: crumbs };
      }
      return { pageTitle: 'Shop Customers', breadcrumbs: crumbs };
    }
    if (p.startsWith('/shopkeeper/stamp-requests')) {
      return {
        pageTitle: 'Stamp Requests',
        breadcrumbs: [...base, { label: 'Stamp Requests', to: p }],
      };
    }
    if (p.startsWith('/shopkeeper/reward-requests')) {
      return {
        pageTitle: 'Reward Requests',
        breadcrumbs: [...base, { label: 'Reward Requests', to: p }],
      };
    }
    if (p.startsWith('/shopkeeper/reports')) {
      return { pageTitle: 'Shop Reports', breadcrumbs: [...base, { label: 'Reports', to: p }] };
    }
    if (p.startsWith('/shopkeeper/settings')) {
      return { pageTitle: 'Settings', breadcrumbs: [...base, { label: 'Settings', to: p }] };
    }
    return { pageTitle: 'Shopkeeper Panel', breadcrumbs: base };
  }, [location.pathname, currentShop]);

  const mainNav = [
    { to: '/shopkeeper', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/shopkeeper/my-shop', label: 'My Shop', icon: Store },
    { to: '/shopkeeper/programs', label: 'Loyalty Programs', icon: Award },
    { to: '/shopkeeper/card-designer', label: 'Wallet Card Designer', icon: Palette },
    { to: '/shopkeeper/qr-code', label: 'QR Code', icon: QrCode },
    { to: '/shopkeeper/customers', label: 'Customers', icon: Users },
    {
      to: '/shopkeeper/stamp-requests',
      label: 'Stamp Requests',
      icon: Stamp,
      badge: pendingStampsCount,
    },
    {
      to: '/shopkeeper/reward-requests',
      label: 'Reward Requests',
      icon: Gift,
      badge: pendingRewardsCount,
    },
    { to: '/shopkeeper/reports', label: 'Reports', icon: BarChart3 },
  ];

  const renderSidebar = (isMobile = false) => {
    const isCollapsed = !isMobile && collapsed;
    return (
      <div className="flex flex-col h-full bg-[#111317] text-white">
        <div
          className={`h-16 flex items-center border-b border-white/10 px-4 ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link to="/shopkeeper" className="min-w-0">
            <BrandLogo
              size="sm"
              variant="light"
              showSubtitle={!isCollapsed}
              subtitle="Shopkeeper"
              collapsed={isCollapsed}
              platformName={platformSettings.platformName}
              logoStyle={platformSettings.logoStyle}
            />
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Active Shop Pill */}
        {!isCollapsed && currentShop && (
          <div className="mx-3 mt-4 p-3 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center gap-2.5">
            <ShopAvatar name={currentShop.name} color={currentShop.logoColor} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{currentShop.name}</p>
              <p className="text-[10px] text-gray-400 truncate">
                {currentShop.category} • {currentShop.id}
              </p>
            </div>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {mainNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={isCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `group flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                    isCollapsed ? 'justify-center' : ''
                  } ${
                    isActive
                      ? 'bg-[#F75D3E] text-white shadow-sm shadow-[#F75D3E]/25'
                      : 'text-gray-400 hover:text-white hover:bg-white/[0.06]'
                  }`
                }
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  {!isCollapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!isCollapsed && item.badge > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-white text-[#111317] tabular-nums">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Navigation: Settings + Logout */}
        <div className="px-3 py-3 border-t border-white/10 space-y-1">
          <NavLink
            to="/shopkeeper/settings"
            title={isCollapsed ? 'Settings' : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isCollapsed ? 'justify-center' : ''
              } ${
                isActive
                  ? 'bg-[#F75D3E] text-white shadow-sm shadow-[#F75D3E]/25'
                  : 'text-gray-400 hover:text-white hover:bg-white/[0.06]'
              }`
            }
          >
            <Settings className="w-[18px] h-[18px] shrink-0" />
            {!isCollapsed && <span>Settings</span>}
          </NavLink>

          <button
            type="button"
            onClick={() => setLogoutConfirmOpen(true)}
            title={isCollapsed ? 'Logout' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all cursor-pointer ${
              isCollapsed ? 'justify-center' : ''
            }`}
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" />
            {!isCollapsed && <span>Logout</span>}
          </button>

          {!isMobile && (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-gray-500 hover:text-gray-200 hover:bg-white/[0.04] transition-colors cursor-pointer mt-1 ${
                isCollapsed ? 'justify-center' : ''
              }`}
            >
              {isCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <>
                  <PanelLeftClose className="w-4 h-4" />
                  <span>Collapse Menu</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    );
  };

  const unreadMsgCount = useMemo(
    () => shopkeeperNotifications.filter((n) => !n.read).length,
    [shopkeeperNotifications]
  );
  const totalPending = pendingStampsCount + pendingRewardsCount;
  const badgeCount = Math.max(totalPending, unreadMsgCount);

  const pendingNotifications = useMemo(() => {
    const sList = stampRequests
      .filter((r) => r.shopId === activeShopId && r.status === 'Pending')
      .map((r) => {
        const cust = customerMap[r.customerId];
        const prog = programMap[r.programId];
        return {
          id: r.id,
          title: `Stamp Request from ${cust?.name || 'Customer'}`,
          message: `${cust?.name || 'Customer'} requested +${r.stampsRequested} stamp for ${prog?.name || 'Program'}.`,
          time: r.requestedAt,
          link: '/shopkeeper/stamp-requests',
          read: false,
        };
      });
    const rList = rewardRequests
      .filter((r) => r.shopId === activeShopId && r.status === 'Pending')
      .map((r) => {
        const cust = customerMap[r.customerId];
        const prog = programMap[r.programId];
        return {
          id: r.id,
          title: `Reward Claim from ${cust?.name || 'Customer'}`,
          message: `${cust?.name || 'Customer'} wants to redeem "${r.rewardTitle}" (${prog?.name || 'Program'}).`,
          time: r.requestedAt,
          link: '/shopkeeper/reward-requests',
          read: false,
        };
      });
    const merged = [...shopkeeperNotifications, ...sList, ...rList];
    const seen = new Set();
    return merged.filter((item) => {
      const k = `${item.title}-${item.message}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }).slice(0, 8);
  }, [shopkeeperNotifications, stampRequests, rewardRequests, activeShopId, customerMap, programMap]);

  return (
    <div className="min-h-screen flex bg-[#F8F9FB]">
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 z-30 print:hidden ${
          collapsed ? 'w-[76px]' : 'w-[258px]'
        }`}
      >
        {renderSidebar(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px] animate-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-10 shadow-2xl animate-fade-in">
            {renderSidebar(true)}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-xl text-gray-600 hover:text-[#111317] hover:bg-gray-100 cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <h1 className="text-base sm:text-lg font-display font-bold text-[#111317] truncate">
                  {pageTitle}
                </h1>
                {currentShop && <StatusBadge status={currentShop.status} />}
              </div>
              <nav className="hidden sm:flex items-center gap-1 text-xs text-gray-500 truncate">
                {breadcrumbs.map((crumb, idx) => {
                  const isLast = idx === breadcrumbs.length - 1;
                  return (
                    <React.Fragment key={crumb.to + idx}>
                      {idx > 0 && <ChevronRight className="w-3 h-3 text-gray-400 shrink-0" />}
                      {isLast ? (
                        <span className="font-medium text-[#F75D3E] truncate">{crumb.label}</span>
                      ) : (
                        <Link to={crumb.to} className="hover:text-[#111317] truncate">
                          {crumb.label}
                        </Link>
                      )}
                    </React.Fragment>
                  );
                })}
              </nav>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-xl border border-gray-200 bg-white text-gray-600 hover:text-[#111317] hover:bg-gray-50 transition-colors cursor-pointer"
                title="Live Customer Messages & Requests"
              >
                <Bell className="w-4 h-4" />
                {badgeCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F75D3E] text-white text-[10px] font-bold flex items-center justify-center">
                    {badgeCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-gray-200 shadow-xl overflow-hidden z-40 animate-scale-in">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50/60">
                    <div>
                      <p className="text-sm font-display font-bold text-[#111317]">
                        Live Shop Notifications
                      </p>
                      <p className="text-[11px] text-gray-500">
                        Instant alerts when customers request stamps or rewards
                      </p>
                    </div>
                    {unreadMsgCount > 0 && (
                      <button
                        type="button"
                        onClick={markShopkeeperNotificationsRead}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#F75D3E] hover:text-[#E5492B] cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                    {pendingNotifications.length === 0 ? (
                      <div className="p-5 text-center text-xs text-gray-500">
                        No pending stamp or reward messages right now.
                      </div>
                    ) : (
                      pendingNotifications.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            markShopkeeperNotificationsRead();
                            navigate(item.link);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-[#FFF1EE]/40 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#111317]">{item.title}</span>
                            <span className="text-[10px] font-semibold text-[#F75D3E] shrink-0">
                              Live
                            </span>
                          </div>
                          <p className="text-xs text-gray-600 mt-0.5 leading-snug">
                            {item.message}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-[#111317] text-white text-xs font-bold flex items-center justify-center">
                  {getInitials(currentShop?.ownerName || 'SO')}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-xs font-semibold text-[#111317]">
                    {currentShop?.ownerName}
                  </p>
                  <p className="text-[10px] font-medium text-gray-500">Shop Owner</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 hidden sm:block" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-gray-200 shadow-xl py-1.5 z-40 animate-scale-in">
                  <div className="px-4 py-2.5 border-b border-gray-100">
                    <p className="text-xs font-semibold text-[#111317] truncate">
                      {currentShop?.name}
                    </p>
                    <p className="text-[11px] text-gray-500 truncate">
                      {currentShop?.ownerEmail}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/shopkeeper/my-shop');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    <Store className="w-3.5 h-3.5 text-gray-400" />
                    My Shop Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/shopkeeper/settings');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-gray-400" />
                    Shop Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      setLogoutConfirmOpen(true);
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Switch Role / Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto print:p-0">
          {children}
        </main>
      </div>

      <ConfirmDialog
        open={logoutConfirmOpen}
        title="Sign out of Shopkeeper Panel?"
        message="You will be returned to the Once More unified login screen where you can sign in as another role or shop."
        confirmLabel="Sign Out"
        tone="danger"
        onCancel={() => setLogoutConfirmOpen(false)}
        onConfirm={() => {
          setLogoutConfirmOpen(false);
          logout();
        }}
      />
    </div>
  );
}
