import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  DollarSign,
  Package,
  Receipt,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ORG_MAP, ORGANIZATIONS } from '../../data/organizations';
import { formatCurrency, formatNumber } from '../../utils/format';

export const AdminDashboard: React.FC = () => {
  const {
    products,
    customers,
    orders,
    transactions,
    selectedOrg,
    setSelectedOrg,
    adminSettings,
    setScreen,
  } = useStore();

  const filteredProducts = useMemo(
    () =>
      products.filter(
        (p) => selectedOrg === 'all' || p.organization === selectedOrg
      ),
    [products, selectedOrg]
  );

  const filteredOrders = useMemo(() => {
    if (selectedOrg === 'all') return orders;
    return orders.filter((o) =>
      o.items.some((it) => it.organization === selectedOrg)
    );
  }, [orders, selectedOrg]);

  const filteredTransactions = useMemo(() => {
    if (selectedOrg === 'all') return transactions;
    return transactions.filter((t) => t.organizations.includes(selectedOrg));
  }, [transactions, selectedOrg]);

  const totalSales = useMemo(() => {
    if (selectedOrg === 'all') {
      return orders.reduce((s, o) => s + o.total, 0);
    }
    return orders.reduce((s, o) => {
      const orgItemsSum = o.items
        .filter((it) => it.organization === selectedOrg)
        .reduce((acc, it) => acc + it.unitPrice * it.quantity, 0);
      return s + orgItemsSum;
    }, 0);
  }, [orders, selectedOrg]);

  const lowStockProducts = useMemo(
    () =>
      filteredProducts.filter(
        (p) => p.status === 'Active' && p.stock <= p.restockLevel
      ),
    [filteredProducts]
  );

  const filteredCustomersCount = useMemo(() => {
    if (selectedOrg === 'all') return customers.length;
    const customerIds = new Set(filteredOrders.map((o) => o.customerId));
    customers.forEach((c) => {
      if (c.favoriteOrganization === selectedOrg) customerIds.add(c.id);
    });
    return customerIds.size;
  }, [customers, filteredOrders, selectedOrg]);

  const bestSellingProducts = useMemo(() => {
    return [...filteredProducts]
      .sort((a, b) => b.soldQuantity - a.soldQuantity)
      .slice(0, 5);
  }, [filteredProducts]);

  const inventorySummaryByOrg = useMemo(() => {
    return ORGANIZATIONS.map((org) => {
      const orgProds = products.filter((p) => p.organization === org.id);
      const units = orgProds.reduce((s, p) => s + p.stock, 0);
      const low = orgProds.filter((p) => p.stock <= p.restockLevel).length;
      const value = orgProds.reduce((s, p) => s + p.stock * p.price, 0);
      return { ...org, count: orgProds.length, units, low, value };
    });
  }, [products]);

  const kpis = [
    {
      label: 'Total Products',
      value: formatNumber(filteredProducts.length),
      sub: `${filteredProducts.filter((p) => p.status === 'Active').length} active SKUs`,
      icon: Package,
      color: 'bg-blue-50 text-blue-600',
      onClick: () => setScreen('admin-products'),
    },
    {
      label: 'Total Customers',
      value: formatNumber(filteredCustomersCount),
      sub: 'Centralized accounts',
      icon: Users,
      color: 'bg-violet-50 text-violet-600',
      onClick: () => setScreen('admin-customers'),
    },
    {
      label: 'Total Sales (Dec)',
      value: formatCurrency(totalSales, adminSettings.currency),
      sub: 'Live synchronized revenue',
      icon: DollarSign,
      color: 'bg-emerald-50 text-emerald-600',
      onClick: () => setScreen('admin-reports'),
    },
    {
      label: 'Total Orders',
      value: formatNumber(filteredOrders.length),
      sub: `${filteredOrders.filter((o) => o.orderStatus === 'Pending').length} pending fulfillment`,
      icon: ShoppingBag,
      color: 'bg-teal-50 text-teal-600',
      onClick: () => setScreen('admin-transactions'),
    },
    {
      label: 'Total Transactions',
      value: formatNumber(filteredTransactions.length),
      sub: 'Verified payment records',
      icon: Receipt,
      color: 'bg-indigo-50 text-indigo-600',
      onClick: () => setScreen('admin-transactions'),
    },
    {
      label: 'Low Stock Products',
      value: formatNumber(lowStockProducts.length),
      sub: 'Needs immediate restock',
      icon: AlertTriangle,
      color: lowStockProducts.length > 0 ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600',
      onClick: () => setScreen('admin-inventory'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            VeloTech Management Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Viewing:{' '}
            <strong className="text-emerald-700">
              {selectedOrg === 'all'
                ? 'All 4 Organizations (Consolidated Enterprise View)'
                : ORG_MAP[selectedOrg].name}
            </strong>{' '}
            &bull; Managed by <strong>{adminSettings.staffName}</strong>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setScreen('admin-reports')}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            Open BI Reports
          </button>
          <button
            onClick={() => setScreen('admin-product-form')}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
          >
            + Add New Product
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              onClick={kpi.onClick}
              className="text-left bg-white rounded-2xl border border-slate-200 p-4 shadow-xs hover:border-emerald-400 hover:shadow-md transition cursor-pointer group"
            >
              <div className="flex items-center justify-between">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${kpi.color}`}>
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 transition" />
              </div>
              <div className="mt-3 text-xl font-extrabold text-slate-900 truncate">{kpi.value}</div>
              <div className="text-xs font-semibold text-slate-700 mt-0.5">{kpi.label}</div>
              <div className="text-[11px] text-slate-400 mt-0.5 truncate">{kpi.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Inventory Summary & Best-Selling Products */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* Inventory Summary */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Boxes className="w-4.5 h-4.5 text-emerald-600" />
              Inventory Summary by Organization
            </h2>
            <button
              onClick={() => setScreen('admin-inventory')}
              className="text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
            >
              View Full Inventory
            </button>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {inventorySummaryByOrg.map((org) => (
              <div
                key={org.id}
                onClick={() => setSelectedOrg(org.id)}
                className={`p-3.5 rounded-2xl border cursor-pointer transition ${
                  selectedOrg === org.id
                    ? 'border-emerald-500 bg-emerald-50/40'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900">{org.shortName}</span>
                  {org.low > 0 ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      {org.low} low stock
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                      Healthy
                    </span>
                  )}
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="text-lg font-extrabold text-slate-900">{org.units} units</span>
                  <span className="text-xs text-slate-500">{org.count} SKUs</span>
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  Valuation: <strong>{formatCurrency(org.value, adminSettings.currency)}</strong>
                </div>
              </div>
            ))}
          </div>

          {lowStockProducts.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5">
              <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5 mb-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Low Stock Alert Items ({lowStockProducts.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {lowStockProducts.slice(0, 6).map((p) => (
                  <span
                    key={p.id}
                    className="text-[11px] bg-white border border-amber-200 px-2.5 py-1 rounded-lg text-amber-900 font-medium"
                  >
                    {p.name} (<strong>{p.stock}</strong>/{p.restockLevel})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Best-Selling Products */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Best-Selling Products</h2>
            <button
              onClick={() => setScreen('admin-reports')}
              className="text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
            >
              Full Product Report
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {bestSellingProducts.map((p, i) => (
              <div key={p.id} className="py-2.5 flex items-center gap-3">
                <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <img
                  src={p.image}
                  alt={p.name}
                  className="w-11 h-11 rounded-xl bg-slate-100 object-contain p-1 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">{p.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {ORG_MAP[p.organization].shortName} &bull; {p.brand}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-extrabold text-emerald-700">{p.soldQuantity} sold</div>
                  <div className="text-[11px] text-slate-500">
                    {formatCurrency(p.price * p.soldQuantity, adminSettings.currency)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders & Recent Transactions */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Customer Orders</h2>
            <button
              onClick={() => setScreen('admin-transactions')}
              className="text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
            >
              Manage Orders
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-100 uppercase">
                <tr>
                  <th className="py-2">Order ID</th>
                  <th className="py-2">Customer</th>
                  <th className="py-2">Total</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrders.slice(0, 5).map((o) => (
                  <tr key={o.id}>
                    <td className="py-2.5 font-mono font-bold text-slate-900">{o.id}</td>
                    <td className="py-2.5 font-medium text-slate-700">{o.customerName}</td>
                    <td className="py-2.5 font-bold text-slate-900">
                      {formatCurrency(o.total, adminSettings.currency)}
                    </td>
                    <td className="py-2.5">
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">
                        {o.orderStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Recent Transactions</h2>
            <button
              onClick={() => setScreen('admin-transactions')}
              className="text-xs font-semibold text-emerald-600 hover:underline cursor-pointer"
            >
              View All Transactions
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-100 uppercase">
                <tr>
                  <th className="py-2">Txn ID</th>
                  <th className="py-2">Payment</th>
                  <th className="py-2">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTransactions.slice(0, 5).map((t) => (
                  <tr key={t.id}>
                    <td className="py-2.5 font-mono font-bold text-slate-900">{t.id}</td>
                    <td className="py-2.5 text-slate-600">{t.paymentMethod}</td>
                    <td className="py-2.5 font-bold text-slate-900">
                      {formatCurrency(t.amount, adminSettings.currency)}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          t.status === 'Completed'
                            ? 'bg-emerald-100 text-emerald-700'
                            : t.status === 'Refunded'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
