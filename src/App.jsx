import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { RefreshCw, Database } from 'lucide-react';
import { AdminProvider, useAdmin } from './context/AdminContext';
import { AdminLayout } from './components/AdminLayout';
import { ShopkeeperLayout } from './components/ShopkeeperLayout';
import { ToastContainer, PageLoader } from './components/ui';
import { DashboardPage } from './pages/DashboardPage';
import { ShopsListPage } from './pages/ShopsListPage';
import { ShopDetailsPage } from './pages/ShopDetailsPage';
import { ProgramCustomersPage } from './pages/ProgramCustomersPage';
import { MembershipDetailsPage } from './pages/MembershipDetailsPage';
import { CustomersListPage } from './pages/CustomersListPage';
import { CustomerDetailsPage } from './pages/CustomerDetailsPage';
import { SettingsPage } from './pages/SettingsPage';
import { LoginPage } from './pages/LoginPage';
import { JoinShopPage } from './pages/JoinShopPage';
import { ShopkeeperDashboardPage } from './pages/shopkeeper/ShopkeeperDashboardPage';
import { MyShopPage } from './pages/shopkeeper/MyShopPage';
import { ShopkeeperProgramsPage } from './pages/shopkeeper/ShopkeeperProgramsPage';
import { WalletCardDesignerPage } from './pages/shopkeeper/WalletCardDesignerPage';
import { QrCodePage } from './pages/shopkeeper/QrCodePage';
import { ShopkeeperCustomersPage } from './pages/shopkeeper/ShopkeeperCustomersPage';
import { ShopkeeperCustomerDetailsPage } from './pages/shopkeeper/ShopkeeperCustomerDetailsPage';
import { StampRequestsPage } from './pages/shopkeeper/StampRequestsPage';
import { RewardRequestsPage } from './pages/shopkeeper/RewardRequestsPage';
import { ShopkeeperReportsPage } from './pages/shopkeeper/ShopkeeperReportsPage';
import { ShopkeeperSettingsPage } from './pages/shopkeeper/ShopkeeperSettingsPage';

function AppRoutes() {
  const {
    dbLoading,
    dbError,
    syncFromDb,
    isAuthenticated,
    userRole,
    toasts,
    dismissToast,
  } = useAdmin();

  if (dbLoading) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] flex items-center justify-center">
        <PageLoader label="Connecting to Once More MySQL database (oncemore_db)..." />
      </div>
    );
  }

  if (dbError) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-3xl bg-white border border-gray-200 shadow-xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <Database className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-display font-bold text-[#111317]">
            Database Server Not Reachable
          </h1>
          <p className="text-xs text-gray-600 leading-relaxed">{dbError}</p>
          <p className="text-[11px] font-mono bg-[#F8F9FB] border border-gray-200 rounded-xl p-2.5 text-gray-700">
            npm run server
          </p>
          <button
            type="button"
            onClick={() => syncFromDb()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F75D3E] hover:bg-[#E5492B] text-white text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <Routes>
        {/* Customer QR Check-in & Wallet Route (Secure Token) */}
        <Route path="/join/:qrToken" element={<JoinShopPage />} />

        {!isAuthenticated ? (
          <Route path="*" element={<LoginPage />} />
        ) : userRole === 'shopkeeper' ? (
          <Route
            path="*"
            element={
              <ShopkeeperLayout>
                <Routes>
                  <Route path="/shopkeeper" element={<ShopkeeperDashboardPage />} />
                  <Route path="/shopkeeper/my-shop" element={<MyShopPage />} />
                  <Route path="/shopkeeper/programs" element={<ShopkeeperProgramsPage />} />
                  <Route
                    path="/shopkeeper/card-designer"
                    element={<WalletCardDesignerPage />}
                  />
                  <Route path="/shopkeeper/qr-code" element={<QrCodePage />} />
                  <Route path="/shopkeeper/customers" element={<ShopkeeperCustomersPage />} />
                  <Route
                    path="/shopkeeper/customers/:customerId"
                    element={<ShopkeeperCustomerDetailsPage />}
                  />
                  <Route path="/shopkeeper/stamp-requests" element={<StampRequestsPage />} />
                  <Route path="/shopkeeper/reward-requests" element={<RewardRequestsPage />} />
                  <Route path="/shopkeeper/reports" element={<ShopkeeperReportsPage />} />
                  <Route path="/shopkeeper/settings" element={<ShopkeeperSettingsPage />} />
                  <Route path="*" element={<Navigate to="/shopkeeper" replace />} />
                </Routes>
              </ShopkeeperLayout>
            }
          />
        ) : (
          <Route
            path="*"
            element={
              <AdminLayout>
                <Routes>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/shops" element={<ShopsListPage />} />
                  <Route path="/shops/:shopId" element={<ShopDetailsPage />} />
                  <Route
                    path="/shops/:shopId/programs/:programId"
                    element={<ProgramCustomersPage />}
                  />
                  <Route
                    path="/shops/:shopId/programs/:programId/memberships/:membershipId"
                    element={<MembershipDetailsPage />}
                  />
                  <Route path="/customers" element={<CustomersListPage />} />
                  <Route path="/customers/:customerId" element={<CustomerDetailsPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </AdminLayout>
            }
          />
        )}
      </Routes>
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AdminProvider>
        <AppRoutes />
      </AdminProvider>
    </BrowserRouter>
  );
}
