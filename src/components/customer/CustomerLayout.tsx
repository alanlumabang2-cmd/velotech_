import React from 'react';
import {
  ClipboardList,
  LogIn,
  LogOut,
  ShieldCheck,
  ShoppingCart,
  Store,
  User,
  UserPlus,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BrandLogo } from '../BrandLogo';

export const CustomerLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    isAuthenticated,
    role,
    screen,
    setScreen,
    cart,
    activeCustomer,
    setShowLogoutModal,
    openAuth,
  } = useStore();

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      {/* Main Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            onClick={() => setScreen('customer-home')}
            className="text-left cursor-pointer"
          >
            <BrandLogo />
          </button>

          <nav className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={() => setScreen('customer-home')}
              className={`px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition cursor-pointer ${
                screen === 'customer-home' || screen === 'product-details'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Store className="w-4 h-4" />
              <span className="hidden md:inline">Shop</span>
            </button>

            <button
              onClick={() => setScreen('customer-orders')}
              className={`px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition cursor-pointer ${
                screen === 'customer-orders'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              <span className="hidden md:inline">My Orders</span>
            </button>

            {isAuthenticated ? (
              <button
                onClick={() => setScreen('customer-profile')}
                className={`px-3 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition cursor-pointer ${
                  screen === 'customer-profile'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {activeCustomer.avatar ? (
                  <img
                    src={activeCustomer.avatar}
                    alt={activeCustomer.name}
                    className="w-5 h-5 rounded-full object-cover"
                  />
                ) : (
                  <User className="w-4 h-4" />
                )}
                <span className="hidden lg:inline">{activeCustomer.name.split(' ')[0]}</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => openAuth('login')}
                  className="px-3 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Log In</span>
                </button>
                <button
                  onClick={() => openAuth('signup')}
                  className="px-3 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span className="hidden sm:inline">Sign Up</span>
                </button>
              </div>
            )}

            <button
              onClick={() => setScreen('cart')}
              className={`relative px-3.5 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                screen === 'cart' || screen === 'checkout'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="hidden sm:inline">Cart</span>
              {isAuthenticated && cartCount > 0 && (
                <span className="ml-0.5 bg-emerald-400 text-slate-950 text-[11px] font-bold px-1.5 py-0.5 rounded-full leading-none">
                  {cartCount}
                </span>
              )}
            </button>

            {isAuthenticated && (
              <button
                onClick={() => setShowLogoutModal(true)}
                className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                title="Log out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-slate-900 text-slate-400 text-xs py-8 px-4 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo variant="light" size="sm" subtitle="Managed by Lumabang, Alan" />
          <div className="text-center sm:text-right">
            <p className="text-slate-300 font-medium">
              VeloTech Multi-Organization Bicycle & Cycling Products System
            </p>
            <p className="mt-0.5">
              Mountain Bikes &bull; BMX Bikes &bull; Bike Parts & Components &bull; Cycling Accessories & Apparel
            </p>
            <div className="mt-2">
              <button
                onClick={() =>
                  isAuthenticated && role === 'admin'
                    ? setScreen('admin-dashboard')
                    : openAuth('login')
                }
                className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-slate-300 transition cursor-pointer"
                title="Staff & Organization Management Access"
              >
                <ShieldCheck className="w-3 h-3" />
                Staff / Admin Portal
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
