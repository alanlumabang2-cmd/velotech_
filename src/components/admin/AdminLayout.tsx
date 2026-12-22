import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  Boxes,
  Building2,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Receipt,
  Settings,
  Store,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ORGANIZATIONS } from '../../data/organizations';
import { OrganizationId, ScreenId } from '../../types';
import { BrandLogo } from '../BrandLogo';
import { getLowStockVariants } from '../../utils/stockAlerts';

const NAV_ITEMS: { id: ScreenId; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'admin-dashboard', label: 'Management Dashboard', icon: LayoutDashboard },
  { id: 'admin-products', label: 'Product Management', icon: Package },
  { id: 'admin-suppliers', label: 'Supplier Management', icon: Truck },
  { id: 'admin-customers', label: 'Customer Management', icon: Users },
  { id: 'admin-transactions', label: 'Sales & Transactions', icon: Receipt },
  { id: 'admin-inventory', label: 'Inventory Management', icon: Boxes },
  { id: 'admin-reports', label: 'Reports & BI', icon: BarChart3 },
  { id: 'admin-settings', label: 'Profile / Settings', icon: Settings },
];

export const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    screen,
    setScreen,
    selectedOrg,
    setSelectedOrg,
    products,
    adminNotifications,
    markAdminNotificationRead,
    adminSettings,
    setShowLogoutModal,
    loginAs,
    setEditingProductId,
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const lowStockItems = useMemo(
    () => products.filter(p=>p.status==='Active')
      .map(p=>({...p,lowVariants:getLowStockVariants(p),totalLow:p.stock<=p.restockLevel}))
      .filter(p=>p.totalLow||p.lowVariants.length>0)
      .sort((a,b)=>Number(b.lowVariants.some(v=>v.quantity===0)||b.stock===0)-Number(a.lowVariants.some(v=>v.quantity===0)||a.stock===0)||a.name.localeCompare(b.name)),
    [products]
  );
  const lowVariantCount=lowStockItems.reduce((sum,p)=>sum+p.lowVariants.length,0);
  const unreadCount=adminNotifications.filter(n=>!n.isRead).length;
  const alertCount=unreadCount+(adminSettings.lowStockNotifications?lowStockItems.length:0);
  const inventoryAlertCount=lowStockItems.filter(p=>selectedOrg==='all'||p.organization===selectedOrg).length;

  const handleNav = (id: ScreenId) => {
    if (id === 'admin-products') setEditingProductId(null);
    setScreen(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-68 bg-slate-900 text-slate-200 shrink-0 no-print">
        <div className="p-5 border-b border-slate-800">
          <BrandLogo variant="light" subtitle="Central Management BI" />
        </div>

        <div className="p-4 border-b border-slate-800/80">
          <div className="bg-slate-800/80 rounded-2xl p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 text-slate-950 font-extrabold text-sm flex items-center justify-center shrink-0">
              LA
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white truncate">{adminSettings.staffName}</div>
              <div className="text-[11px] text-emerald-400 truncate">Organization Admin</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              screen === item.id ||
              (item.id === 'admin-products' && screen === 'admin-product-form');
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
                {item.id === 'admin-inventory' && inventoryAlertCount > 0 && (
                  <span className="ml-auto bg-amber-400 text-slate-950 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                    {inventoryAlertCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-1.5">
          <button
            onClick={() => loginAs('customer')}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-emerald-300 hover:bg-slate-800 transition cursor-pointer"
          >
            <Store className="w-4 h-4" />
            Customer Storefront
          </button>
          <button
            onClick={() => setShowLogoutModal(true)}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-950/50 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-slate-900 text-slate-200 flex flex-col z-10">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <BrandLogo variant="light" size="sm" />
              <button onClick={() => setMobileMenuOpen(false)} className="p-1.5 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active =
                  screen === item.id ||
                  (item.id === 'admin-products' && screen === 'admin-product-form');
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium cursor-pointer ${
                      active ? 'bg-emerald-500 text-slate-950 font-bold' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-800 space-y-1.5">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  loginAs('customer');
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-emerald-300 hover:bg-slate-800"
              >
                <Store className="w-4 h-4" /> Customer Storefront
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setShowLogoutModal(true);
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-rose-300 hover:bg-rose-950/50"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar with Centralized Organization Filter */}
        <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 py-3 no-print">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <div className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" />
                  Centralized Multi-Organization Database
                </div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                  VeloTech Management Portal
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {/* Admin and low-stock notifications */}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen((o) => !o)}
                  className="relative p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
                  title="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {alertCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center" aria-label={alertCount+' alerts'}>
                      {alertCount>99?'99+':alertCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl p-3 z-40 space-y-2">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-xs font-bold text-slate-900">Admin Notifications ({unreadCount} unread)</span>
                      <button
                        onClick={() => { setNotifOpen(false); setScreen('admin-inventory'); }}
                        className="text-[11px] font-semibold text-emerald-600 hover:underline cursor-pointer"
                      >Inventory</button>
                    </div>
                    {adminNotifications.length === 0 ? (
                      <p className="text-xs text-slate-500 py-2">No recorded notifications yet.</p>
                    ) : (
                      <div className="max-h-52 overflow-y-auto divide-y divide-slate-100">
                        {adminNotifications.map((notification) => (
                          <button
                            key={notification.id}
                            onClick={() => {
                              markAdminNotificationRead(notification.id);
                              setNotifOpen(false);
                              if(notification.type==='variant_low_stock'){setSelectedOrg('all');setScreen('admin-inventory');}
                              else setScreen('admin-transactions');
                            }}
                            className={`w-full text-left py-2 px-1 text-xs hover:bg-slate-50 ${notification.isRead ? 'opacity-60' : 'bg-emerald-50/50'}`}
                          >
                            <div className="font-bold text-slate-900">{notification.title}</div>
                            <div className="text-slate-600 mt-0.5">{notification.message}</div>
                            <div className="text-[10px] text-slate-400 mt-1">{new Date(notification.createdAt).toLocaleString()}</div>
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="border-t border-slate-100 pt-2">
                      <div className="text-[11px] font-bold text-slate-700 mb-1">Low-Stock Alerts · all organizations</div>
                      {!adminSettings.lowStockNotifications?<p className="text-xs text-slate-500 py-1">Low-stock notifications are disabled in Settings.</p>:lowStockItems.length===0?(
                        <p className="text-xs text-slate-500 py-1">All active stock levels are healthy.</p>
                      ):<>
                        <p className="text-xs text-slate-500 mb-1">{lowStockItems.length} products · {lowVariantCount} low or out-of-stock size/color variants</p>
                        <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                          {lowStockItems.map(item=>(
                            <button key={item.id} type="button" onClick={()=>{setSelectedOrg(item.organization);setNotifOpen(false);setScreen('admin-inventory');}} className="w-full text-left py-2 text-xs hover:bg-slate-50 rounded">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0"><div className="font-semibold text-slate-900 break-words">{item.name}</div><div className="text-[11px] text-slate-500">{item.sku} · threshold {item.restockLevel} per variant</div></div>
                                {item.totalLow&&<span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold shrink-0">{item.stock} total left</span>}
                              </div>
                              {item.lowVariants.length>0&&<div className="mt-1.5 space-y-1">{item.lowVariants.map(v=><div key={v.key} className="flex justify-between gap-2 items-center text-[11px]"><span className="text-slate-700 break-words">{v.size} / {v.color}</span><span className={'shrink-0 rounded-full px-2 py-0.5 font-bold '+(v.quantity===0?'bg-rose-100 text-rose-800':'bg-amber-100 text-amber-800')}>{v.quantity===0?'Out of stock':v.quantity+' left'}</span></div>)}</div>}
                            </button>
                          ))}
                        </div>
                      </>}
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={() => setScreen('admin-settings')}
                className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-[10px] font-bold">
                  LA
                </span>
                {adminSettings.staffName}
              </button>
            </div>
          </div>

          {/* Organization Filter Strip */}
          <div className="mt-3 flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              onClick={() => setSelectedOrg('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                selectedOrg === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All Organizations (Consolidated)
            </button>
            {ORGANIZATIONS.map((org) => (
              <button
                key={org.id}
                onClick={() => setSelectedOrg(org.id as OrganizationId)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  selectedOrg === org.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {org.name}
              </button>
            ))}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
