import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  PlusCircle,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ORG_MAP } from '../../data/organizations';
import { Customer, OrderStatus, PaymentMethod, PaymentStatus, Transaction } from '../../types';
import { formatCurrency } from '../../utils/format';

// ==================== SCREEN 10: CUSTOMER MANAGEMENT ====================
export const CustomerManagementScreen: React.FC = () => {
  const { customers, orders, selectedOrg, adminSettings, toggleCustomerStatus } = useStore();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Active' | 'Inactive'>('all');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      if (selectedOrg !== 'all' && c.favoriteOrganization !== selectedOrg) {
        const hasOrgOrder = orders.some(
          (o) =>
            o.customerId === c.id &&
            o.items.some((it) => it.organization === selectedOrg)
        );
        if (!hasOrgOrder) return false;
      }
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [customers, orders, selectedOrg, statusFilter, search]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Customer Management</h1>
        <p className="text-xs text-slate-500">
          Centralized customer directory connected across all four VeloTech product organizations
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name, email, or contact number..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'Active' | 'Inactive')}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white"
        >
          <option value="all">All Account Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Customer Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Contact Number</th>
                <th className="px-4 py-3">Total Orders</th>
                <th className="px-4 py-3">Total Purchases</th>
                <th className="px-4 py-3">Account Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{c.name}</div>
                    <div className="text-[11px] text-slate-400">
                      Prefers {ORG_MAP[c.favoriteOrganization].shortName}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{c.email}</td>
                  <td className="px-4 py-3 text-slate-600">{c.phone}</td>
                  <td className="px-4 py-3 font-bold text-slate-900">{c.totalOrders}</td>
                  <td className="px-4 py-3 font-bold text-emerald-700">
                    {formatCurrency(c.totalPurchases, adminSettings.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleCustomerStatus(c.id)}
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full cursor-pointer ${
                        c.status === 'Active'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {c.status}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setSelectedCustomer(c)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-lg text-slate-900">{selectedCustomer.name}</h3>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl">
              <div>
                <span className="text-slate-400">Customer ID</span>
                <div className="font-bold text-slate-900">{selectedCustomer.id}</div>
              </div>
              <div>
                <span className="text-slate-400">Joined</span>
                <div className="font-bold text-slate-900">{selectedCustomer.joinedDate}</div>
              </div>
              <div>
                <span className="text-slate-400">Email</span>
                <div className="font-semibold text-slate-900">{selectedCustomer.email}</div>
              </div>
              <div>
                <span className="text-slate-400">Phone</span>
                <div className="font-semibold text-slate-900">{selectedCustomer.phone}</div>
              </div>
              <div className="col-span-2">
                <span className="text-slate-400">Delivery Address</span>
                <div className="font-semibold text-slate-900">{selectedCustomer.address}</div>
              </div>
            </div>
            <div>
              <div className="text-xs font-bold text-slate-700 uppercase mb-2">Order History</div>
              <div className="space-y-2">
                {orders
                  .filter((o) => o.customerId === selectedCustomer.id)
                  .map((ord) => (
                    <div
                      key={ord.id}
                      className="p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-mono font-bold text-slate-900">{ord.id}</div>
                        <div className="text-slate-500">{ord.orderDate} &bull; {ord.paymentMethod}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-emerald-700">
                          {formatCurrency(ord.total, adminSettings.currency)}
                        </div>
                        <div className="text-[11px] text-slate-500">{ord.orderStatus}</div>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== SCREEN 11: SALES / TRANSACTION MANAGEMENT ====================
export const TransactionManagementScreen: React.FC = () => {
  const {
    transactions,
    orders,
    selectedOrg,
    adminSettings,
    updateOrderAndTransactionStatus,
  } = useStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Completed' | 'Pending' | 'Refunded'>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | PaymentMethod>('all');
  const [selectedTxn, setSelectedTxn] = useState<Transaction | null>(null);

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (selectedOrg !== 'all' && !t.organizations.includes(selectedOrg)) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (paymentFilter !== 'all' && t.paymentMethod !== paymentFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          t.id.toLowerCase().includes(q) ||
          t.orderId.toLowerCase().includes(q) ||
          t.customerName.toLowerCase().includes(q) ||
          t.productSummary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [transactions, selectedOrg, statusFilter, paymentFilter, search]);

  const linkedOrder = selectedTxn
    ? orders.find((o) => o.id === selectedTxn.orderId)
    : null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Sales & Transaction Management</h1>
        <p className="text-xs text-slate-500">
          Real-time sales ledger for{' '}
          <strong>{selectedOrg === 'all' ? 'All 4 Organizations' : ORG_MAP[selectedOrg].name}</strong>
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search transaction ID, order ID, customer, or product..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value as 'all' | PaymentMethod)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white"
        >
          <option value="all">All Payment Methods</option>
          <option value="GCash">GCash</option>
          <option value="PayMaya">PayMaya</option>
          <option value="Cash On Delivery">Cash On Delivery</option>
          <option value="Go-Tyme">Go-Tyme</option>
          <option value="GCash / E-Wallet">Legacy: GCash / E-Wallet</option>
          <option value="Cash on Delivery">Legacy: Cash on Delivery</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="Completed">Completed</option>
          <option value="Pending">Pending</option>
          <option value="Refunded">Refunded</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Transaction ID</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Products</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Payment Method</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono font-bold text-slate-900">{t.id}</td>
                  <td className="px-4 py-3 font-semibold text-slate-800">{t.customerName}</td>
                  <td className="px-4 py-3 text-slate-700 max-w-[200px] truncate">
                    {t.productSummary}
                  </td>
                  <td className="px-4 py-3 font-semibold">{t.totalQuantity}</td>
                  <td className="px-4 py-3 font-bold text-slate-900">
                    {formatCurrency(t.amount, adminSettings.currency)}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{t.paymentMethod}</td>
                  <td className="px-4 py-3 text-slate-500">{t.date}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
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
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setSelectedTxn(t)}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedTxn && linkedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-lg text-slate-900">
                  Transaction {selectedTxn.id}
                </h3>
                <p className="text-xs text-slate-500">Order Reference: {linkedOrder.id}</p>
              </div>
              <button
                onClick={() => setSelectedTxn(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              {linkedOrder.items.map((it, idx) => (
                <div key={idx} className="p-3 rounded-2xl bg-slate-50 flex items-center gap-3 text-xs">
                  <img src={it.image} alt={it.productName} className="w-12 h-10 object-contain rounded bg-white p-1" />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-slate-900">{it.productName}</div>
                    <div className="text-slate-500">
                      {ORG_MAP[it.organization].shortName} &bull; Qty {it.quantity}
                    </div>
                  </div>
                  <div className="font-bold">{formatCurrency(it.unitPrice * it.quantity, adminSettings.currency)}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Order Fulfillment Status
                </label>
                <select
                  value={linkedOrder.orderStatus}
                  onChange={(e) => {
                    updateOrderAndTransactionStatus(
                      linkedOrder.id,
                      e.target.value as OrderStatus,
                      linkedOrder.paymentStatus
                    );
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                >
                  <option value="Pending">Pending</option>
                  <option value="Processing">Processing</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Payment Status
                </label>
                <select
                  value={linkedOrder.paymentStatus}
                  onChange={(e) => {
                    const nextPay = e.target.value as PaymentStatus;
                    updateOrderAndTransactionStatus(
                      linkedOrder.id,
                      linkedOrder.orderStatus,
                      nextPay
                    );
                    setSelectedTxn((prev) =>
                      prev
                        ? {
                            ...prev,
                            status:
                              nextPay === 'Paid'
                                ? 'Completed'
                                : nextPay === 'Refunded'
                                ? 'Refunded'
                                : 'Pending',
                          }
                        : null
                    );
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                >
                  <option value="Pending">Pending / Not Yet Verified</option>
                  <option value="Paid">Paid / Verified by Admin</option>
                  <option value="Refunded">Refunded</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ==================== SCREEN 12: INVENTORY MANAGEMENT ====================
export const InventoryManagementScreen: React.FC = () => {
  const { products, selectedOrg, restockProduct } = useStore();
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out' | 'healthy'>('all');
  const [restockChoices, setRestockChoices] = useState<Record<string, number>>({});

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (selectedOrg !== 'all' && p.organization !== selectedOrg) return false;
      const isOut = p.stock <= 0;
      const isLow = p.stock > 0 && p.stock <= p.restockLevel;
      if (stockFilter === 'low' && !isLow) return false;
      if (stockFilter === 'out' && !isOut) return false;
      if (stockFilter === 'healthy' && (isOut || isLow)) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, selectedOrg, stockFilter, search]);

  const lowCount = products.filter(
    (p) => (selectedOrg === 'all' || p.organization === selectedOrg) && p.stock <= p.restockLevel
  ).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Inventory Management</h1>
          <p className="text-xs text-slate-500">
            Real-time multi-organization stock tracking, sold quantities, and automated restock alerts
          </p>
        </div>
        {lowCount > 0 && (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            {lowCount} item(s) at or below restock threshold
          </div>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Inventory search by product name, SKU, or brand..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value as typeof stockFilter)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white"
        >
          <option value="all">All Stock Levels</option>
          <option value="low">Low Stock Warning</option>
          <option value="out">Out of Stock</option>
          <option value="healthy">Healthy Stock</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Organization</th>
                <th className="px-4 py-3">Current Stock</th>
                <th className="px-4 py-3">Restock Level</th>
                <th className="px-4 py-3">Sold Qty</th>
                <th className="px-4 py-3">Stock Status</th>
                <th className="px-4 py-3 text-right">Quick Restock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => {
                const isOut = p.stock <= 0;
                const isLow = p.stock > 0 && p.stock <= p.restockLevel;
                const orgMeta = ORG_MAP[p.organization];
                const variantSizes = p.sizes.length ? p.sizes : ['Standard'];
                const variantColors = p.colors.length ? p.colors : ['Default'];
                return (
                  <React.Fragment key={p.id}>
                  <tr className={isLow || isOut ? 'bg-amber-50/30' : 'hover:bg-slate-50/70'}>
                    <td className="px-4 py-3 font-bold text-slate-900">{p.name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{p.sku}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">{p.supplierName}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${orgMeta.badgeBg} ${orgMeta.badgeText}`}
                      >
                        {orgMeta.shortName}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-extrabold text-slate-900">{p.stock}</td>
                    <td className="px-4 py-3 text-slate-500">{p.restockLevel}</td>
                    <td className="px-4 py-3 font-semibold text-slate-700">{p.soldQuantity}</td>
                    <td className="px-4 py-3">
                      {isOut ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-700">
                          <AlertTriangle className="w-3 h-3" /> Out of Stock
                        </span>
                      ) : isLow ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                          <AlertTriangle className="w-3 h-3" /> Low Stock
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" /> In Stock
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          aria-label={`Restock quantity for ${p.name}`}
                          value={restockChoices[p.id] ?? 10}
                          onChange={(e) =>
                            setRestockChoices((prev) => ({
                              ...prev,
                              [p.id]: Math.max(1, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-16 px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 text-center focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        <button
                          onClick={() => restockProduct(p.id, Math.max(1, restockChoices[p.id] ?? 10))}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          <PlusCircle className="w-3.5 h-3.5" /> Restock
                        </button>
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={9} className="px-4 pb-3 pt-0 bg-slate-50/60">
                      <div className="rounded-xl border border-slate-200 bg-white p-3">
                        <div className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500 mb-2">Stock by Size & Color</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                          {variantSizes.flatMap((size) => variantColors.map((color) => {
                            const key = `${size}::${color}`;
                            const rowKey = `${p.id}::${key}`;
                            const quantity = p.variantStock?.[key] ?? 0;
                            return <div key={rowKey} className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 text-xs">
                              <div className="min-w-0"><div className="font-bold text-slate-800">{size} / {color}</div><div className={quantity <= p.restockLevel ? 'text-amber-700 font-semibold' : 'text-slate-500'}>{quantity} available</div></div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <input type="number" min={1} aria-label={`Restock ${p.name} ${size} ${color}`} value={restockChoices[rowKey] ?? 5} onChange={(e) => setRestockChoices((prev) => ({ ...prev, [rowKey]: Math.max(1, Number(e.target.value) || 1) }))} className="w-14 px-2 py-1.5 rounded-lg border border-slate-200 text-center" />
                                <button onClick={() => restockProduct(p.id, Math.max(1, restockChoices[rowKey] ?? 5), size, color)} className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">Restock</button>
                              </div>
                            </div>;
                          }))}
                        </div>
                      </div>
                    </td>
                  </tr>
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
