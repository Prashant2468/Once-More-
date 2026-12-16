import React, { useState, useMemo, useRef, useEffect } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  Users,
  Settings,
  LogOut,
  Search,
  Bell,
  ChevronRight,
  ChevronDown,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  CheckCheck,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { ConfirmDialog } from './ui';
import { useAdmin } from '../context/AdminContext';
import { getInitials, formatDateTime } from '../utils/formatters';

export function AdminLayout({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    shops,
    customers,
    shopMap,
    programMap,
    customerMap,
    memberships,
    adminProfile,
    platformSettings,
    activityFeed,
    unreadNotifications,
    markAllNotificationsRead,
    logout,
  } = useAdmin();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const [globalQuery, setGlobalQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
    setSearchFocused(false);
    setNotifOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleOutside(e) {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  // Build Page Title & Breadcrumbs dynamically from URL
  const { pageTitle, breadcrumbs } = useMemo(() => {
    const parts = location.pathname.split('/').filter(Boolean);
    if (parts.length === 0) {
      return {
        pageTitle: 'Dashboard',
        breadcrumbs: [{ label: 'Platform Overview', to: '/' }],
      };
    }

    if (parts[0] === 'shops') {
      const crumbs = [{ label: 'Dashboard', to: '/' }, { label: 'Shops', to: '/shops' }];
      if (parts.length === 1) {
        return { pageTitle: 'Shops Management', breadcrumbs: crumbs };
      }
      const shop = shopMap[parts[1]];
      crumbs.push({ label: shop?.name || parts[1], to: `/shops/${parts[1]}` });

      if (parts.length === 2) {
        return { pageTitle: shop?.name || 'Shop Details', breadcrumbs: crumbs };
      }

      if (parts[2] === 'programs' && parts[3]) {
        const prog = programMap[parts[3]];
        crumbs.push({
          label: prog?.name || parts[3],
          to: `/shops/${parts[1]}/programs/${parts[3]}`,
        });

        if (parts.length === 4) {
          return { pageTitle: prog?.name || 'Program Customers', breadcrumbs: crumbs };
        }

        if (parts[4] === 'memberships' && parts[5]) {
          const mem = memberships.find((m) => m.id === parts[5]);
          const cust = mem ? customerMap[mem.customerId] : null;
          crumbs.push({
            label: cust?.name || parts[5],
            to: location.pathname,
          });
          return {
            pageTitle: cust ? `${cust.name} — Membership` : 'Membership Details',
            breadcrumbs: crumbs,
          };
        }
      }
      return { pageTitle: shop?.name || 'Shop Details', breadcrumbs: crumbs };
    }

    if (parts[0] === 'customers') {
      const crumbs = [
        { label: 'Dashboard', to: '/' },
        { label: 'Customers', to: '/customers' },
      ];
      if (parts.length === 1) {
        return { pageTitle: 'Customers Directory', breadcrumbs: crumbs };
      }
      const cust = customerMap[parts[1]];
      crumbs.push({ label: cust?.name || parts[1], to: `/customers/${parts[1]}` });
      return { pageTitle: cust?.name || 'Customer Details', breadcrumbs: crumbs };
    }

    if (parts[0] === 'settings') {
      return {
        pageTitle: 'Settings',
        breadcrumbs: [
          { label: 'Dashboard', to: '/' },
          { label: 'Settings', to: '/settings' },
        ],
      };
    }

    return { pageTitle: 'Once More Admin', breadcrumbs: [{ label: 'Dashboard', to: '/' }] };
  }, [location.pathname, shopMap, programMap, customerMap, memberships]);

  // Global search results
  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return { shops: [], customers: [] };
    return {
      shops: shops
        .filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.ownerName.toLowerCase().includes(q) ||
            s.id.toLowerCase().includes(q) ||
            s.ownerMobile.toLowerCase().includes(q)
        )
        .slice(0, 4),
      customers: customers
        .filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.mobile.toLowerCase().includes(q) ||
            c.id.toLowerCase().includes(q)
        )
        .slice(0, 4),
    };
  }, [globalQuery, shops, customers]);

  const primaryNav = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/shops', label: 'Shops', icon: Store },
    { to: '/customers', label: 'Customers', icon: Users },
  ];

  const renderSidebarContent = (isMobile = false) => {
    const isCollapsed = !isMobile && collapsed;
    return (
      <div className="flex flex-col h-full bg-[#111317] text-white">
        {/* Brand Header */}
        <div
          className={`h-16 flex items-center border-b border-white/10 px-4 ${
            isCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link to="/" className="min-w-0">
            <BrandLogo
              size="sm"
              variant="light"
              showSubtitle={!isCollapsed}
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
              aria-label="Close navigation"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Main Navigation */}
        <div className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
          {!isCollapsed && (
            <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-gray-500">
              Main Menu
            </p>
          )}
          {primaryNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                title={isCollapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                    isCollapsed ? 'justify-center' : ''
                  } ${
                    isActive
                      ? 'bg-[#F75D3E] text-white shadow-sm shadow-[#F75D3E]/25'
                      : 'text-gray-400 hover:text-white hover:bg-white/[0.06]'
                  }`
                }
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                {!isCollapsed && <span>{item.label}</span>}
              </NavLink>
            );
          })}
        </div>

        {/* Bottom Navigation */}
        <div className="px-3 py-4 border-t border-white/10 space-y-1.5">
          <NavLink
            to="/settings"
            title={isCollapsed ? 'Settings' : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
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
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all duration-150 cursor-pointer ${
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
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-gray-500 hover:text-gray-200 hover:bg-white/[0.04] transition-colors cursor-pointer mt-2 ${
                isCollapsed ? 'justify-center' : ''
              }`}
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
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

  return (
    <div className="min-h-screen flex bg-[#F8F9FB]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 z-30 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/55 backdrop-blur-[2px] animate-fade-in"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-10 shadow-2xl animate-fade-in">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-md border-b border-[#E5E7EB] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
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
              <h1 className="text-base sm:text-lg font-display font-bold text-[#111317] truncate">
                {pageTitle}
              </h1>
              <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1 text-xs text-gray-500 truncate">
                {breadcrumbs.map((crumb, idx) => {
                  const isLast = idx === breadcrumbs.length - 1;
                  return (
                    <React.Fragment key={crumb.to + idx}>
                      {idx > 0 && <ChevronRight className="w-3 h-3 text-gray-400 shrink-0" />}
                      {isLast ? (
                        <span className="font-medium text-[#F75D3E] truncate max-w-[180px]">
                          {crumb.label}
                        </span>
                      ) : (
                        <Link
                          to={crumb.to}
                          className="hover:text-[#111317] transition-colors truncate max-w-[140px]"
                        >
                          {crumb.label}
                        </Link>
                      )}
                    </React.Fragment>
                  );
                })}
              </nav>
            </div>
          </div>

          {/* Right Controls: Global Search + Notifications + Admin Profile */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Global Search */}
            <div ref={searchRef} className="relative hidden md:block w-64 lg:w-72">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={globalQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setGlobalQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Search shops or customers..."
                className="w-full pl-9 pr-3 py-1.5 text-sm rounded-xl border border-gray-200 bg-[#F8F9FB] focus:bg-white focus:outline-none focus:border-[#F75D3E] focus:ring-2 focus:ring-[#F75D3E]/15 transition-all"
              />

              {searchFocused && globalQuery.trim() && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white border border-gray-200 shadow-xl overflow-hidden z-40 animate-scale-in">
                  {searchResults.shops.length === 0 && searchResults.customers.length === 0 ? (
                    <div className="p-4 text-center text-xs text-gray-500">
                      No matching shops or customers found.
                    </div>
                  ) : (
                    <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                      {searchResults.shops.length > 0 && (
                        <div className="p-2">
                          <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                            Shops
                          </p>
                          {searchResults.shops.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => {
                                setGlobalQuery('');
                                setSearchFocused(false);
                                navigate(`/shops/${s.id}`);
                              }}
                              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#FFF1EE]/60 text-left transition-colors cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#111317] truncate">
                                  {s.name}
                                </p>
                                <p className="text-[11px] text-gray-500 truncate">
                                  {s.ownerName} • {s.category}
                                </p>
                              </div>
                              <span className="text-[10px] font-mono text-gray-400">{s.id}</span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.customers.length > 0 && (
                        <div className="p-2">
                          <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                            Customers
                          </p>
                          {searchResults.customers.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                setGlobalQuery('');
                                setSearchFocused(false);
                                navigate(`/customers/${c.id}`);
                              }}
                              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#FFF1EE]/60 text-left transition-colors cursor-pointer"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-[#111317] truncate">
                                  {c.name}
                                </p>
                                <p className="text-[11px] text-gray-500 truncate">{c.mobile}</p>
                              </div>
                              <span className="text-[10px] font-mono text-gray-400">{c.id}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative p-2 rounded-xl border border-gray-200 bg-white text-gray-600 hover:text-[#111317] hover:bg-gray-50 transition-colors cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F75D3E] text-white text-[10px] font-bold flex items-center justify-center shadow-xs">
                    {unreadNotifications}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white border border-gray-200 shadow-xl overflow-hidden z-40 animate-scale-in">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50/60">
                    <div>
                      <p className="text-sm font-display font-bold text-[#111317]">
                        Platform Alerts
                      </p>
                      <p className="text-[11px] text-gray-500">Recent activity across Once More</p>
                    </div>
                    {unreadNotifications > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#F75D3E] hover:text-[#E5492B] cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark read
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 overflow-y-auto divide-y divide-gray-100">
                    {activityFeed.slice(0, 5).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          if (item.link) navigate(item.link);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#111317]">{item.title}</span>
                          <span className="text-[10px] text-gray-400 shrink-0">
                            {formatDateTime(item.timestamp)}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                          {item.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Admin Profile Dropdown */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-[#111317] text-white text-xs font-bold flex items-center justify-center">
                  {getInitials(adminProfile.name)}
                </div>
                <div className="hidden sm:block text-left leading-tight">
                  <p className="text-xs font-semibold text-[#111317]">{adminProfile.name}</p>
                  <p className="text-[10px] font-medium text-gray-500">{adminProfile.role}</p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 hidden sm:block" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white border border-gray-200 shadow-xl py-1.5 z-40 animate-scale-in">
                  <div className="px-4 py-2.5 border-b border-gray-100">
                    <p className="text-xs font-semibold text-[#111317] truncate">
                      {adminProfile.name}
                    </p>
                    <p className="text-[11px] text-gray-500 truncate">{adminProfile.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-gray-400" />
                    Platform & Profile Settings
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
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Logout Confirmation Dialog */}
      <ConfirmDialog
        open={logoutConfirmOpen}
        title="Sign out of Once More?"
        message="You will be signed out of the Super Admin panel and returned to the login screen."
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
