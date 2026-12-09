import React from 'react';
import { StoreProvider, useStore } from './context/StoreContext';
import { LoginScreen, AdminSettingsScreen, LogoutModal } from './components/SettingsAndAuth';
import { CustomerLayout } from './components/customer/CustomerLayout';
import { CustomerHome } from './components/customer/CustomerHome';
import { ProductDetails } from './components/customer/ProductDetails';
import {
  CheckoutScreen,
  CustomerOrdersScreen,
  CustomerProfileScreen,
  OrderConfirmationScreen,
  ShoppingCartScreen,
} from './components/customer/CartAndCheckout';
import { AdminLayout } from './components/admin/AdminLayout';
import { AdminDashboard } from './components/admin/AdminDashboard';
import {
  AddEditProductScreen,
  ProductManagementScreen,
} from './components/admin/ProductManagement';
import { SupplierManagementScreen } from './components/admin/SupplierManagement';
import {
  CustomerManagementScreen,
  InventoryManagementScreen,
  TransactionManagementScreen,
} from './components/admin/CustomerAndTransactions';
import { ReportsBIScreen } from './components/admin/ReportsBI';
import { ScreenSkeleton } from './components/Skeletons';
import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';

const AppRouter: React.FC = () => {
  const { isAuthenticated, isLoading, screen, toast } = useStore();

  const renderContent = () => {
    if (screen === 'login') {
      return (
        <div key="login" className="animate-section-enter">
          <LoginScreen />
        </div>
      );
    }

    // Customer & Guest Storefront Screens
    if (
      screen === 'customer-home' ||
      screen === 'product-details' ||
      screen === 'cart' ||
      screen === 'checkout' ||
      screen === 'order-confirmation' ||
      screen === 'customer-orders' ||
      screen === 'customer-profile'
    ) {
      return (
        <CustomerLayout>
          {isLoading ? (
            <ScreenSkeleton screen={screen} />
          ) : (
            <div key={screen} className="animate-section-enter">
              {screen === 'customer-home' && <CustomerHome />}
              {screen === 'product-details' && <ProductDetails />}
              {screen === 'cart' && <ShoppingCartScreen />}
              {screen === 'checkout' && <CheckoutScreen />}
              {screen === 'order-confirmation' && <OrderConfirmationScreen />}
              {screen === 'customer-orders' && <CustomerOrdersScreen />}
              {screen === 'customer-profile' && <CustomerProfileScreen />}
            </div>
          )}
        </CustomerLayout>
      );
    }

    // Admin / Management Screens (Lumabang, Alan)
    if (!isAuthenticated) {
      return (
        <div key="login-fallback" className="animate-section-enter">
          <LoginScreen />
        </div>
      );
    }

    return (
      <AdminLayout>
        {isLoading ? (
          <ScreenSkeleton screen={screen} />
        ) : (
          <div key={screen} className="animate-section-enter">
            {screen === 'admin-dashboard' && <AdminDashboard />}
            {screen === 'admin-products' && <ProductManagementScreen />}
            {screen === 'admin-product-form' && <AddEditProductScreen />}
            {screen === 'admin-suppliers' && <SupplierManagementScreen />}
            {screen === 'admin-customers' && <CustomerManagementScreen />}
            {screen === 'admin-transactions' && <TransactionManagementScreen />}
            {screen === 'admin-inventory' && <InventoryManagementScreen />}
            {screen === 'admin-reports' && <ReportsBIScreen />}
            {screen === 'admin-settings' && <AdminSettingsScreen />}
          </div>
        )}
      </AdminLayout>
    );
  };

  return (
    <>
      {renderContent()}
      <LogoutModal />
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-slate-900 text-white px-4 py-3 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-2.5 text-xs font-semibold animate-modal-in">
          {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
          {toast.type === 'info' && <Info className="w-4 h-4 text-sky-400 shrink-0" />}
          {toast.type === 'warning' && <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}
    </>
  );
};

export function App() {
  return (
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}

export default App;
