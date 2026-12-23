import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  PlusCircle,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ORG_MAP } from '../../data/organizations';
import { Customer, Order, OrderStatus, PaymentMethod, PaymentStatus, Transaction } from '../../types';
import { formatCurrency, formatNumber } from '../../utils/format';
import { fetchMockTransactions, MockTransaction } from '../../lib/mockTransactions';
import { getLowStockVariants } from '../../utils/stockAlerts';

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
type LedgerSource = 'live' | 'mock' | 'combined';
type LedgerRow = {
  source: 'live' | 'mock';
  id: string;
  orderId: string | null;
  customerId: string;
  customerName: string;
  productSummary: string;
  organizations: string[];
  quantity: number | null;
  demoArea?: string;
  amount: number;
  paymentMethod: string;
  date: string;
  status: string;
  order?: Order;
};
const ledgerKey = (t: LedgerRow) => t.source + ':' + t.id;
const detailId = (t: LedgerRow) => 'transaction-details-'+t.source+'-'+t.id;
const prettyDate = (value: string) => {
  const date=new Date(value.slice(0,10)+'T00:00:00Z');
  return Number.isNaN(date.valueOf())?value:date.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
};
const displayPayment = (method: string) => method === 'Cash on Delivery' ? 'Cash On Delivery' : method === 'GCash / E-Wallet' ? 'GCash' : method;
const sourceName = (source: LedgerSource) => source === 'live' ? 'Live' : source === 'mock' ? 'Mock' : 'Combined';
const ledgerField = 'rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800';
const statusClass = (status: string) => status === 'Completed' ? 'bg-emerald-100 text-emerald-800' : status === 'Cancelled' || status === 'Refunded' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800';

function DetailField({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-3 min-w-0"><dt className="text-[10px] uppercase tracking-wide font-semibold text-slate-500">{label}</dt><dd className="mt-1.5 text-sm font-medium text-slate-800 break-words whitespace-normal">{value===null||value===undefined||value===''?'Not recorded':value}</dd></div>;
}

export const TransactionManagementScreen: React.FC = () => {
  const { transactions, orders, customers, selectedOrg, adminSettings, updateOrderAndTransactionStatus } = useStore();
  const [source, setSource] = useState<LedgerSource>('live');
  const [mock, setMock] = useState<MockTransaction[]>([]);
  const [mockLoading, setMockLoading] = useState(true);
  const [mockError, setMockError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [updatingOrder, setUpdatingOrder] = useState<string | null>(null);
  const changeOrderStatus = async (orderId: string, orderStatus: OrderStatus, paymentStatus: PaymentStatus) => {
    if (updatingOrder) return;
    setUpdatingOrder(orderId);
    try { await updateOrderAndTransactionStatus(orderId, orderStatus, paymentStatus); }
    finally { setUpdatingOrder(null); }
  };
  const [page, setPage] = useState(0);
  const pageSize = 20;
  const fmt = (n: number) => formatCurrency(n, adminSettings.currency);

  useEffect(() => {
    let active = true;
    setMockLoading(true); setMockError('');
    fetchMockTransactions().then(rows => {
      if (!active) return;
      setMock(rows);
      if (!rows.length) setMockError('No mock transactions were returned. Check administrator access.');
    }).catch(error => { if (active) { setMock([]); setMockError(String(error.message ?? error)); } })
      .finally(() => { if (active) setMockLoading(false); });
    return () => { active = false; };
  }, [refresh]);

  const customerById=useMemo(()=>new Map(customers.map(c=>[c.id,c])),[customers]);
  const liveRows = useMemo<LedgerRow[]>(() => {
    const orderMap = new Map(orders.map(o => [o.id, o]));
    return transactions.map(t => {
      const order = orderMap.get(t.orderId);
      return { source: 'live' as const, id: t.id, orderId: t.orderId, customerId: t.customerId, customerName: t.customerName,
        productSummary: t.productSummary, organizations: t.organizations, quantity: t.totalQuantity,
        amount: t.amount, paymentMethod: displayPayment(t.paymentMethod), date: t.date,
        status: order?.orderStatus === 'Cancelled' ? 'Cancelled' : order?.paymentStatus === 'Refunded' ? 'Refunded' : t.status, order };
    });
  }, [transactions, orders]);
  const mockRows = useMemo<LedgerRow[]>(() => mock.map(t => ({
    source: 'mock' as const, id: t.id, orderId: null, customerId: t.customer_code, customerName: t.customer_label,
    productSummary: t.product_label, organizations: [t.organization], quantity: t.quantity, demoArea: t.demo_area,
    amount: t.amount, paymentMethod: displayPayment(t.payment_method), date: t.transaction_date, status: t.status
  })), [mock]);
  const filtered = useMemo(() => {
    const rows = source === 'live' ? liveRows : source === 'mock' ? mockRows : mockError ? [] : [...liveRows, ...mockRows];
    const q = search.trim().toLowerCase();
    return rows.filter(t =>
      (selectedOrg === 'all' || t.organizations.includes(selectedOrg)) &&
      (statusFilter === 'all' || t.status === statusFilter) &&
      (paymentFilter === 'all' || t.paymentMethod === paymentFilter) &&
      (!from || t.date >= from) && (!to || t.date <= to) &&
      (!q || [t.id, t.orderId ?? '', t.customerId, t.customerName, t.productSummary,t.order?.customerPhone??'',...(t.order?.items.map(i=>i.productName)??[])].some(v => v.toLowerCase().includes(q)))
    ).sort((a,b) => b.date.localeCompare(a.date) || (a.source === b.source ? b.id.localeCompare(a.id) : a.source === 'live' ? -1 : 1));
  }, [source, liveRows, mockRows, mockError, selectedOrg, statusFilter, paymentFilter, from, to, search]);
  useEffect(() => { setPage(0); setExpanded(null); }, [source, selectedOrg, statusFilter, paymentFilter, from, to, search]);
  const maxPage = Math.max(0, Math.ceil(filtered.length / pageSize) - 1);
  const currentPage = Math.min(page, maxPage);
  const current = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize);

  const orderDetails = (t: LedgerRow) => {
    const o = t.order;
    const isMock = t.source === 'mock';
    const customer=isMock?undefined:customerById.get(t.customerId);
    const isWalletPayment=!!o&&['GCash','PayMaya','Go-Tyme','GCash / E-Wallet'].includes(o.paymentMethod);
    const cancelledWallet=!!o&&o.orderStatus==='Cancelled'&&isWalletPayment;
    const delivered=!!o&&o.orderStatus==='Delivered';
    const inProgress=!!o&&['Pending','Processing','Shipped'].includes(o.orderStatus);
    const paymentLocked=delivered||inProgress||(!!o&&o.orderStatus==='Cancelled'&&!isWalletPayment);
    const shownPaymentStatus: PaymentStatus | undefined = inProgress ? 'Pending' : delivered ? 'Paid' : o?.paymentStatus;
    const walletRefunded=isWalletPayment&&shownPaymentStatus==='Refunded';
    const paymentLabel=shownPaymentStatus==='Paid'&&isWalletPayment&&!delivered?'Paid / Not Refunded':shownPaymentStatus==='Pending'?'Pending':shownPaymentStatus;
    return <div id={detailId(t)} className="border-y border-emerald-100 bg-slate-50/90 px-4 py-5 sm:px-5">
      <div className="grid grid-cols-1 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-5">
      <section className="min-w-0 space-y-3">
        <div className="flex items-center justify-between gap-2"><h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Order &amp; customer details</h3><span className={'rounded-full px-2 py-1 text-[10px] font-bold '+(isMock?'bg-amber-100 text-amber-800':'bg-emerald-100 text-emerald-800')}>{isMock?'DEMO · READ ONLY':'LIVE'}</span></div>
        <dl className="grid grid-cols-2 gap-2.5">
          <DetailField label={isMock ? 'Mock transaction ID' : 'Order ID'} value={isMock ? t.id : <span className="font-mono text-xs">{t.orderId??'Not recorded'}</span>}/>
          <DetailField label="Order date" value={prettyDate(t.date)}/>
          <DetailField label="Customer ID" value={<span className="font-mono text-xs break-all">{t.customerId}</span>}/>
          <DetailField label="Customer name" value={t.customerName}/>
          <DetailField label={isMock?'Mock province / area':'Rider profile'} value={isMock?t.demoArea:customer?.riderProfile}/>
          <DetailField label="Contact number" value={o?.customerPhone}/>
          <DetailField label="Customer address" value={customer?.address}/>
          <DetailField label="Delivery address" value={o?.deliveryAddress}/>
          <DetailField label="Payment method" value={t.paymentMethod}/>
          <DetailField label="Payment status" value={o? <span className={walletRefunded?'inline-flex rounded-full px-2 py-1 font-bold bg-rose-100 text-rose-800':shownPaymentStatus==='Paid'?'font-semibold text-emerald-700':shownPaymentStatus==='Pending'?'font-semibold text-amber-700':''}>{paymentLabel}</span>:undefined}/>
          <DetailField label={isMock ? 'Transaction status' : 'Order status'} value={<span className={'inline-flex rounded-full px-2 py-1 text-xs font-semibold '+statusClass(isMock?t.status:o?.orderStatus==='Delivered'?'Completed':o?.orderStatus??t.status)}>{isMock?t.status:o?.orderStatus??'Not recorded'}</span>}/>
          <DetailField label={isMock?'Data source':'Transaction ID'} value={isMock?'Mock (synthetic, read-only)':<span className="font-mono text-xs break-all">{t.id}</span>}/>
        </dl>
        {!isMock && o && <div className="grid sm:grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-3">
          <label className="text-xs font-semibold text-slate-700">Order fulfillment status
            <select className={ledgerField+' block w-full mt-1 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500'} value={o.orderStatus} disabled={o.orderStatus === 'Cancelled' || !!updatingOrder} onChange={e=>void changeOrderStatus(o.id,e.target.value as OrderStatus,o.paymentStatus)}>
              {(o.orderStatus==='Cancelled'?['Cancelled']:['Pending','Processing','Shipped','Delivered','Cancelled']).map(s=><option key={s}>{s}</option>)}
            </select>
            {o.orderStatus==='Cancelled'&&<span className="mt-1 block text-xs font-medium text-rose-700">Cancelled order — fulfillment status locked.</span>}
          </label>
          <label className="text-xs font-semibold text-slate-700">Payment status
            <select className={'rounded-xl border px-3 py-2 text-sm block w-full mt-1 focus:outline-none focus:ring-2 '+(paymentLocked?'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-500':walletRefunded?'border-rose-300 bg-rose-50 text-rose-800 font-semibold focus:ring-rose-400 cursor-pointer':'border-slate-200 bg-white text-slate-800 focus:ring-emerald-400')+' disabled:cursor-not-allowed disabled:opacity-70'} value={shownPaymentStatus} disabled={paymentLocked||!!updatingOrder} onChange={e=>void changeOrderStatus(o.id,o.orderStatus,e.target.value as PaymentStatus)}>
              {paymentLocked ? <option value={shownPaymentStatus}>{shownPaymentStatus}</option> : <>
                {o.paymentStatus==='Pending'&&<option value="Pending" disabled>Pending</option>}
                <option value="Paid">Paid / Not Refunded</option>
                <option value="Refunded">Refunded</option>
              </>}
            </select>
            {delivered?<span className="mt-1 block text-xs font-medium text-emerald-700">Delivered order — automatically Paid; payment status locked.</span>:inProgress?<span className="mt-1 block text-xs font-medium text-amber-700">Automatically Pending until delivered; payment status locked.</span>:paymentLocked?<span className="mt-1 block text-xs font-medium text-rose-700">Cancelled Cash on Delivery order — payment status locked.</span>:cancelledWallet&&<span className={'mt-1 block text-xs '+(walletRefunded?'font-medium text-rose-700':'text-slate-500')}>{walletRefunded?'Refunded — payment status remains editable.':'Select Paid / Not Refunded or Refunded after verifying payment.'}</span>}
          </label>
        </div>}
      </section>
      <section className="min-w-0 space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Products &amp; order totals</h3>
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-xs text-left"><thead className="bg-slate-100 text-slate-500 uppercase text-[10px]"><tr><th className="px-3 py-2">Product</th><th className="px-3 py-2 text-right">Qty</th><th className="px-3 py-2 text-right whitespace-nowrap">Unit price</th><th className="px-3 py-2 text-right whitespace-nowrap">Line total</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{o?.items.length ? o.items.map((item,i)=><tr key={i}><td className="px-3 py-3 font-medium">{item.productName}<span className="block text-slate-500">{[item.selectedSize,item.selectedColor].filter(Boolean).join(' · ')}</span></td><td className="px-3 py-3 text-right">{item.quantity}</td><td className="px-3 py-3 text-right">{fmt(item.unitPrice)}</td><td className="px-3 py-3 text-right font-semibold">{fmt(item.unitPrice*item.quantity)}</td></tr>) : <tr><td className="px-3 py-3">{t.productSummary}</td><td className="px-3 py-3 text-right">{t.quantity ?? '—'}</td><td className="px-3 py-3 text-right">—</td><td className="px-3 py-3 text-right">{isMock ? fmt(t.amount) : '—'}</td></tr>}</tbody>
          </table>
        </div>
        <dl className="ml-auto w-full max-w-md rounded-lg bg-white border border-slate-200 p-4 text-sm space-y-3 tabular-nums">
          <div className="flex justify-between gap-3"><dt className="text-slate-500">Subtotal</dt><dd className="font-medium">{o ? fmt(o.subtotal) : 'Not recorded'}</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-slate-500">Discount</dt><dd className="text-slate-500">Not recorded</dd></div>
          <div className="flex justify-between gap-3"><dt className="text-slate-500">Shipping</dt><dd className="font-medium">{o ? fmt(o.shippingFee) : 'Not recorded'}</dd></div>
          <div className="flex justify-between gap-3 border-t border-slate-200 pt-3 font-extrabold text-slate-900"><dt>{o ? 'Grand total' : 'Transaction total'}</dt><dd className="text-emerald-800">{fmt(o?.total ?? t.amount)}</dd></div>
        </dl>
        {isMock && <p className="text-xs text-slate-500">Synthetic transaction for analytics. Location and quantity are simulated. No real contact, delivery address, unit price or operational order is recorded.</p>}
        {!isMock && !o && <p className="text-xs text-slate-500">Linked order details are unavailable; status editing is disabled.</p>}
      </section>
      </div>
    </div>;
  };

  return <div className="space-y-5">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-extrabold text-slate-900">Sales & Transaction Management</h1><p className="text-xs text-slate-500">Transaction ledger for <strong>{selectedOrg === 'all' ? 'All 4 Organizations' : ORG_MAP[selectedOrg].name}</strong></p></div>
      <div className="flex flex-wrap items-end gap-2"><label className="text-xs font-semibold text-slate-600">Data source<select className={ledgerField+' block min-w-32 mt-1'} value={source} onChange={e=>setSource(e.target.value as LedgerSource)}><option value="live">Live</option><option value="mock">Mock</option><option value="combined">Combined</option></select></label>
      {source !== 'live' && <button className={ledgerField+' font-semibold'} onClick={()=>setRefresh(v=>v+1)} disabled={mockLoading}>{mockLoading?'Loading…':'Refresh mock'}</button>}</div>
    </header>
    {source !== 'live' && <p className="text-xs text-slate-500">{source === 'mock' ? 'Synthetic historical transactions (2022–2026).' : 'Live and synthetic historical transactions.'} Mock customers are fictional and rows are read-only.</p>}
    {source !== 'live' && mockError && <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{mockError}</p>}
    <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
      <div className="relative"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search transaction, customer, order or product…" className={ledgerField+' w-full pl-9'} aria-label="Search transactions"/></div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <label className="text-xs font-semibold text-slate-600">From<input type="date" className={ledgerField+' block w-full mt-1'} value={from} max={to || undefined} onChange={e=>setFrom(e.target.value)}/></label>
        <label className="text-xs font-semibold text-slate-600">To<input type="date" className={ledgerField+' block w-full mt-1'} value={to} min={from || undefined} onChange={e=>setTo(e.target.value)}/></label>
        <label className="text-xs font-semibold text-slate-600">Payment method<select className={ledgerField+' block w-full mt-1'} value={paymentFilter} onChange={e=>setPaymentFilter(e.target.value)}><option value="all">All Payment Methods</option>{['GCash','PayMaya','Cash On Delivery','Go-Tyme'].map(m=><option key={m}>{m}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600">Status<select className={ledgerField+' block w-full mt-1'} value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">All Statuses</option>{['Completed','Pending','Refunded','Cancelled'].map(s=><option key={s}>{s}</option>)}</select></label>
      </div>
      <div className="flex flex-wrap gap-3 justify-between items-center text-xs text-slate-500"><span>{source !== 'live' && mockLoading ? 'Loading historical transactions…' : formatNumber(filtered.length)+' matching transactions · '+sourceName(source)}</span><span>{formatNumber(mockRows.length)} mock records available</span></div>
    </div>
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] table-fixed text-left text-xs">
          <colgroup><col style={{width:'13%'}}/><col style={{width:'16%'}}/><col style={{width:'10%'}}/><col style={{width:'19%'}}/><col style={{width:'10%'}}/><col style={{width:'10%'}}/><col style={{width:'14%'}}/><col style={{width:'8%'}}/></colgroup>
          <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase tracking-wide text-slate-500"><tr>{['Order / Transaction','Customer','Order Date','Products','Amount','Payment Method','Status / Fulfillment','Details'].map(h=><th className="px-3 py-3 font-semibold" key={h}>{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">
            {current.map(t=>{
              const isOpen=expanded===ledgerKey(t);
              const order=t.order;
              const productText=order?.items.length?order.items.map(item=>item.productName+' ×'+item.quantity).join(', '):t.productSummary;
              const countText=order?.items.length?formatNumber(order.items.length)+' product line'+(order.items.length===1?'':'s')+(t.quantity!==null?' · '+formatNumber(t.quantity)+' units':''):t.quantity!==null?formatNumber(t.quantity)+' units':null;
              return <React.Fragment key={ledgerKey(t)}>
              <tr className={isOpen?'bg-emerald-50/30':'hover:bg-slate-50/70'}>
                <td className="px-3 py-4 align-top">
                  <span className={'inline-flex rounded-full px-2 py-1 text-[10px] font-bold '+(t.source==='mock'?'bg-amber-100 text-amber-800':'bg-emerald-100 text-emerald-800')}>{sourceName(t.source)}</span>
                  <p className="mt-2 font-mono text-xs font-semibold text-slate-900 break-all">{t.orderId??t.id}</p>
                  {t.orderId&&<p className="mt-1 text-[10px] font-mono text-slate-500 break-all">{t.id}</p>}
                </td>
                <td className="px-3 py-4 align-top"><p className="font-semibold text-slate-800 break-words">{t.customerName}</p>
                  {order?.customerPhone&&<p className="mt-1 text-[11px] text-slate-600 break-all">{order.customerPhone}</p>}
                  <p title={t.customerId} className="mt-1 text-[10px] font-mono text-slate-400 break-all line-clamp-2">{t.customerId}</p>
                </td>
                <td className="px-3 py-4 align-top text-slate-600"><time dateTime={t.date}>{prettyDate(t.date)}</time></td>
                <td className="px-3 py-4 align-top"><p className="text-slate-700 leading-relaxed break-words line-clamp-2" title={productText}>{productText}</p>{countText&&<p className="mt-1 text-[10px] text-slate-500">{countText}</p>}</td>
                <td className="px-3 py-4 align-top font-bold text-slate-900 tabular-nums break-words">{fmt(t.amount)}</td>
                <td className="px-3 py-4 align-top text-slate-600 break-words">{t.paymentMethod}</td>
                <td className="px-3 py-4 align-top">
                  <span className={'inline-flex rounded-full px-2 py-1 text-[10px] font-bold '+statusClass(t.status)}>{t.status}</span>
                  {t.source==='live'&&order&&<select aria-label={'Order fulfillment for '+order.id} title="Order fulfillment status" className="mt-2 block w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs text-slate-800 focus:ring-2 focus:ring-emerald-400 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed" value={order.orderStatus} disabled={order.orderStatus==='Cancelled'||!!updatingOrder} onChange={e=>void changeOrderStatus(order.id,e.target.value as OrderStatus,order.paymentStatus)}>
                    {(order.orderStatus==='Cancelled'?['Cancelled']:['Pending','Processing','Shipped','Delivered','Cancelled']).map(status=><option key={status}>{status}</option>)}
                  </select>}
                  {t.source==='mock'&&<p className="mt-1 text-[10px] text-slate-500">Read-only</p>}
                </td>
                <td className="px-2 py-4 align-top text-right"><button type="button" className={'inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-2 text-xs font-semibold whitespace-nowrap '+(isOpen?'border-emerald-200 bg-emerald-50 text-emerald-800':'border-slate-200 bg-white text-slate-700 hover:border-emerald-400 hover:text-emerald-700')} aria-expanded={isOpen} aria-controls={isOpen?detailId(t):undefined} onClick={()=>setExpanded(v=>v===ledgerKey(t)?null:ledgerKey(t))}>{isOpen?'Hide':'View'}{isOpen?<ChevronUp size={13}/>:<ChevronDown size={13}/>}</button></td>
              </tr>
              {isOpen&&<tr><td colSpan={8} className="p-0">{orderDetails(t)}</td></tr>}
            </React.Fragment>;
            })}
          </tbody>
        </table>
      </div>
      {!current.length && <p className="py-10 text-center text-sm text-slate-500">{mockLoading&&source!=='live'?'Loading transactions…':'No matching transactions.'}</p>}
      <div className="flex items-center justify-between gap-3 border-t border-slate-100 p-4 text-xs text-slate-500">
        <span>{filtered.length?currentPage*pageSize+1:0}–{Math.min((currentPage+1)*pageSize,filtered.length)} of {formatNumber(filtered.length)}</span>
        <div className="flex gap-2"><button className="rounded-lg border px-3 py-2 disabled:opacity-40" disabled={currentPage===0} onClick={()=>{setPage(currentPage-1);setExpanded(null);}}>Previous</button><button className="rounded-lg border px-3 py-2 disabled:opacity-40" disabled={currentPage>=maxPage} onClick={()=>{setPage(currentPage+1);setExpanded(null);}}>Next</button></div>
      </div>
    </div>
  </div>;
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
      const variants=p.status==='Active'?getLowStockVariants(p):[];
      const isOut=p.stock<=0||variants.some(v=>v.quantity===0);
      const isLow=p.stock>0&&(p.stock<=p.restockLevel||variants.length>0);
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

  const alertProducts=products.filter(p=>p.status==='Active'&&(selectedOrg==='all'||p.organization===selectedOrg));
  const lowCount=alertProducts.filter(p=>p.stock<=p.restockLevel||getLowStockVariants(p).length>0).length;
  const lowVariantCount=alertProducts.reduce((sum,p)=>sum+getLowStockVariants(p).length,0);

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
            {lowCount} products need attention · {lowVariantCount} low size/color variants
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
          <option value="low">Low Stock Warning (includes variants)</option>
          <option value="out">Out of Stock (includes variants)</option>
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
                              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => {
                const isOut=p.stock<=0;
                const lowVariants=p.status==='Active'?getLowStockVariants(p):[];
                const variantOut=lowVariants.some(v=>v.quantity===0);
                const isLow=p.stock>0&&(p.stock<=p.restockLevel||lowVariants.length>0);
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
                      ) : variantOut ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-rose-100 text-rose-700">
                          <AlertTriangle className="w-3 h-3" /> Variant Out of Stock
                        </span>
                      ) : isLow ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                          <AlertTriangle className="w-3 h-3" /> {lowVariants.length>0?'Low Size/Color Stock':'Low Stock'}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" /> In Stock
                        </span>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td colSpan={8} className="px-4 pb-3 pt-0 bg-slate-50/60">
                      <div className="rounded-xl border border-slate-200 bg-white p-3">
                        <div className="text-[11px] font-extrabold uppercase tracking-wide text-slate-500 mb-2">Stock by Size & Color</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                          {variantSizes.flatMap((size) => variantColors.map((color) => {
                            const key = `${size}::${color}`;
                            const rowKey = `${p.id}::${key}`;
                            const quantity = p.variantStock?.[key];
                            const isTracked=typeof quantity==='number'&&Number.isFinite(quantity);
                            const isVariantOut=isTracked&&quantity===0;
                            const isVariantLow=isTracked&&quantity>0&&quantity<=p.restockLevel;
                            return <div key={rowKey} className={'flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs '+(isVariantOut?'border-rose-200 bg-rose-50':isVariantLow?'border-amber-200 bg-amber-50':'border-slate-100')}>
                              <div className="min-w-0"><div className="font-bold text-slate-800">{size} / {color}</div><div className={isVariantOut?'text-rose-700 font-semibold':isVariantLow?'text-amber-700 font-semibold':'text-slate-500'}>{!isTracked?'Not tracked':isVariantOut?'Out of stock':isVariantLow?quantity+' available · Low stock':quantity+' available'}</div></div>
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
