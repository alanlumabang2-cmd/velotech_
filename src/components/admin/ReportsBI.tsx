import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Download,
  Printer,
  TrendingUp,
} from 'lucide-react';
import { AdminDashboard } from './AdminDashboard';
import { HistoricalAnalytics } from './HistoricalAnalytics';
import { useStore } from '../../context/StoreContext';
import { supabase } from '../../lib/supabase';
import { ORG_MAP, ORGANIZATIONS } from '../../data/organizations';
import { OrganizationId } from '../../types';
import { exportToCsv, formatCurrency, formatNumber } from '../../utils/format';
import {
  InteractiveAreaChart,
  InteractiveBarChart,
  InteractiveDonutChart,
} from '../Charts';

type ReportTab =
  | 'unified-analytics'
  | 'historical-analytics'
  | 'daily-sales'
  | 'weekly-sales'
  | 'monthly-sales'
  | 'product-sales'
  | 'best-bicycles'
  | 'best-parts'
  | 'inventory'
  | 'customer'
  | 'transaction'
  | 'org-performance'
  | 'five-year-history';

const REPORT_TABS: { id: ReportTab; label: string }[] = [
  { id: 'unified-analytics', label: 'Unified Analytics' },
  { id: 'daily-sales', label: 'Daily Sales Report' },
  { id: 'weekly-sales', label: 'Weekly Sales Report' },
  { id: 'monthly-sales', label: 'Monthly Sales Report' },
  { id: 'product-sales', label: 'Product Sales Report' },
  { id: 'best-bicycles', label: 'Best-Selling Bicycle Report' },
  { id: 'best-parts', label: 'Best-Selling Parts Report' },
  { id: 'inventory', label: 'Inventory Report' },
  { id: 'customer', label: 'Customer Report' },
  { id: 'transaction', label: 'Transaction Report' },
  { id: 'org-performance', label: 'Organization Performance Report' },
  { id: 'historical-analytics', label: 'Historical Analytics' },
  { id: 'five-year-history', label: '5-Year Historical Summary' },
];

interface HistoricalSalesRow {
  month_start: string;
  organization: OrganizationId;
  revenue: number;
  units_sold: number;
  order_count: number;
  target_revenue: number;
  dataset_source: 'synthetic_demo';
}

export const ReportsBIScreen: React.FC = () => {
  const {
    products,
    customers,
    orders,
    transactions,
    selectedOrg,
    adminSettings,
    showToast,
  } = useStore();

  const [activeReport, setActiveReport] = useState<ReportTab>('unified-analytics');
  const [dateFrom, setDateFrom] = useState('2022-01-01');
  const [dateTo, setDateTo] = useState('2026-12-31');
  const [historicalRows, setHistoricalRows] = useState<HistoricalSalesRow[]>([]);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase
      .from('bi_historical_sales')
      .select('month_start, organization, revenue, units_sold, order_count, target_revenue, dataset_source')
      .gte('month_start', '2022-01-01')
      .lte('month_start', '2026-12-31')
      .order('month_start', { ascending: true })
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error('Unable to load the five-year BI dataset:', error.message);
          return;
        }
        setHistoricalRows((data ?? []).map((row) => ({
          ...row,
          revenue: Number(row.revenue),
          units_sold: Number(row.units_sold),
          order_count: Number(row.order_count),
          target_revenue: Number(row.target_revenue),
        })) as HistoricalSalesRow[]);
      });
    return () => { active = false; };
  }, []);

  const cur = adminSettings.currency;

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (o.orderDate < dateFrom || o.orderDate > dateTo) return false;
      if (o.orderStatus === 'Cancelled' || o.paymentStatus !== 'Paid') return false;
      if (selectedOrg !== 'all') {
        return o.items.some((it) => it.organization === selectedOrg);
      }
      return true;
    });
  }, [orders, dateFrom, dateTo, selectedOrg]);

  const filteredProducts = useMemo(
    () => products.filter((p) => selectedOrg === 'all' || p.organization === selectedOrg),
    [products, selectedOrg]
  );

  // Organization Performance Metrics
  const orgPerformance = useMemo(() => {
    return ORGANIZATIONS.map((org) => {
      const orgProds = products.filter((p) => p.organization === org.id);
      const histRev = historicalRows.filter((row) => row.organization === org.id && row.month_start >= dateFrom.slice(0,7)+'-01' && row.month_start <= dateTo.slice(0,7)+'-31').reduce((sum, row) => sum + row.revenue, 0);
      const unitsSold = orgProds.reduce((s, p) => s + p.soldQuantity, 0);
      const stockUnits = orgProds.reduce((s, p) => s + p.stock, 0);
      const stockValue = orgProds.reduce((s, p) => s + p.stock * p.price, 0);
      return {
        ...org,
        skuCount: orgProds.length,
        unitsSold,
        stockUnits,
        stockValue,
        totalRevenue: histRev,
      };
    });
  }, [products, historicalRows, dateFrom, dateTo]);

  // Daily Sales Aggregation
  const dailySeries = useMemo(() => {
    const map = new Map<string, number>();
    filteredOrders.forEach((o) => {
      const amt =
        selectedOrg === 'all'
          ? o.total
          : o.items
              .filter((it) => it.organization === selectedOrg)
              .reduce((a, it) => a + it.unitPrice * it.quantity, 0);
      map.set(o.orderDate, (map.get(o.orderDate) ?? 0) + amt);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, value]) => ({ label: date.slice(5), fullDate: date, value }));
  }, [filteredOrders, selectedOrg]);

  // Actual paid, non-cancelled orders, grouped by Monday.
  const weeklySeries = useMemo(() => {
    const weeks = new Map<string, number>();
    filteredOrders.forEach(o => {
      const date = new Date(o.orderDate + 'T00:00:00Z');
      date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
      const label = date.toISOString().slice(0,10);
      const amount = selectedOrg === 'all' ? o.total : o.items.filter(i => i.organization === selectedOrg).reduce((sum,i)=>sum+i.unitPrice*i.quantity,0);
      weeks.set(label, (weeks.get(label) ?? 0) + amount);
    });
    return Array.from(weeks.entries()).sort(([a],[b]) => a.localeCompare(b)).map(([label,value])=>({label,value}));
  }, [filteredOrders, selectedOrg]);

  // Five-year monthly historical sales series (synthetic demo dataset).
  const filteredHistoricalRows = useMemo(
    () => historicalRows.filter((row) =>
      row.month_start >= dateFrom.slice(0, 7) + '-01' &&
      row.month_start <= dateTo.slice(0, 7) + '-31' &&
      (selectedOrg === 'all' || row.organization === selectedOrg)
    ),
    [historicalRows, dateFrom, dateTo, selectedOrg]
  );

  const monthlySeries = useMemo(() => {
    const grouped = new Map<string, number>();
    filteredHistoricalRows.forEach((row) => {
      const month = row.month_start.slice(0, 7);
      grouped.set(month, (grouped.get(month) ?? 0) + row.revenue);
    });
    return Array.from(grouped.entries()).sort(([a], [b]) => a.localeCompare(b))
      .map(([month, value]) => ({ label: month, value }));
  }, [filteredHistoricalRows]);

  const yearlyHistoricalSeries = useMemo(() => {
    const years = new Map<number, { revenue: number; target: number; units: number; orders: number }>();
    filteredHistoricalRows.forEach((row) => {
      const year = Number(row.month_start.slice(0, 4));
      const current = years.get(year) ?? { revenue: 0, target: 0, units: 0, orders: 0 };
      current.revenue += row.revenue;
      current.target += row.target_revenue;
      current.units += row.units_sold;
      current.orders += row.order_count;
      years.set(year, current);
    });
    return Array.from(years.entries()).sort(([a], [b]) => a - b).map(([year, value]) => ({
      label: String(year), value: value.revenue, secondaryValue: value.target,
      units: value.units, orders: value.orders,
    }));
  }, [filteredHistoricalRows]);

  const bestBicycles = useMemo(
    () =>
      products
        .filter((p) => p.organization === 'mountain-bikes' || p.organization === 'bmx-bikes')
        .sort((a, b) => b.soldQuantity - a.soldQuantity),
    [products]
  );

  const bestParts = useMemo(
    () =>
      products
        .filter((p) => p.organization === 'bike-parts')
        .sort((a, b) => b.soldQuantity - a.soldQuantity),
    [products]
  );

  const productSalesList = useMemo(
    () => [...filteredProducts].sort((a, b) => b.soldQuantity * b.price - a.soldQuantity * a.price),
    [filteredProducts]
  );

  const handleExportCsv = () => {
    const filePrefix = `velotech-${activeReport}-${new Date().toISOString().slice(0, 10)}.csv`;
    if (activeReport === 'five-year-history') {
      exportToCsv(
        filePrefix,
        ['Year', 'Revenue (PHP)', 'Target Revenue (PHP)', 'Units Sold', 'Order Count', 'Dataset Type'],
        yearlyHistoricalSeries.map((row) => [row.label, row.value, row.secondaryValue, row.units, row.orders, 'Synthetic demo data'])
      );
    } else if (activeReport === 'org-performance') {
      exportToCsv(
        filePrefix,
        ['Organization', 'SKUs', 'Units Sold', 'Current Stock', 'Synthetic Revenue (PHP)'],
        orgPerformance.map((o) => [o.name, o.skuCount, o.unitsSold, o.stockUnits, o.totalRevenue])
      );
    } else if (activeReport === 'daily-sales') {
      exportToCsv(
        filePrefix,
        ['Date', 'Sales Amount (PHP)'],
        dailySeries.map((d) => [d.fullDate, d.value])
      );
    } else if (activeReport === 'weekly-sales') {
      exportToCsv(
        filePrefix,
        ['Week starting', 'Paid Sales (PHP)'],
        weeklySeries.map((w) => [w.label, w.value])
      );
    } else if (activeReport === 'monthly-sales') {
      exportToCsv(
        filePrefix,
        ['Month', 'Synthetic Sales (PHP)'],
        monthlySeries.map((m) => [m.label, m.value])
      );
    } else if (activeReport === 'best-bicycles') {
      exportToCsv(
        filePrefix,
        ['Product', 'Organization', 'Category', 'Units Sold', 'Revenue (PHP)'],
        bestBicycles.map((p) => [
          p.name,
          ORG_MAP[p.organization].name,
          p.category,
          p.soldQuantity,
          p.soldQuantity * p.price,
        ])
      );
    } else if (activeReport === 'best-parts') {
      exportToCsv(
        filePrefix,
        ['Part Name', 'Brand', 'Category', 'Units Sold', 'Revenue (PHP)'],
        bestParts.map((p) => [p.name, p.brand, p.category, p.soldQuantity, p.soldQuantity * p.price])
      );
    } else if (activeReport === 'inventory') {
      exportToCsv(
        filePrefix,
        ['SKU', 'Product', 'Organization', 'Stock', 'Restock Level', 'Sold Qty', 'Valuation (PHP)'],
        filteredProducts.map((p) => [
          p.sku,
          p.name,
          ORG_MAP[p.organization].name,
          p.stock,
          p.restockLevel,
          p.soldQuantity,
          p.stock * p.price,
        ])
      );
    } else if (activeReport === 'customer') {
      exportToCsv(
        filePrefix,
        ['Customer ID', 'Name', 'Email', 'Total Orders', 'Total Purchases (PHP)', 'Status'],
        customers.map((c) => [c.id, c.name, c.email, c.totalOrders, c.totalPurchases, c.status])
      );
    } else if (activeReport === 'transaction') {
      exportToCsv(
        filePrefix,
        ['Txn ID', 'Order ID', 'Customer', 'Amount (PHP)', 'Payment Method', 'Date', 'Status'],
        transactions.map((t) => [
          t.id,
          t.orderId,
          t.customerName,
          t.amount,
          t.paymentMethod,
          t.date,
          orders.find(o => o.id === t.orderId)?.orderStatus === 'Cancelled' ? 'Cancelled' : t.status,
        ])
      );
    } else {
      exportToCsv(
        filePrefix,
        ['SKU', 'Product', 'Organization', 'SRP (PHP)', 'Units Sold', 'Total Revenue (PHP)'],
        productSalesList.map((p) => [
          p.sku,
          p.name,
          ORG_MAP[p.organization].name,
          p.price,
          p.soldQuantity,
          p.soldQuantity * p.price,
        ])
      );
    }
    showToast(`Exported ${filePrefix}`, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-emerald-600" />
            Reports & Business Intelligence
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Data Warehousing &amp; BI Analytics across Mountain Bikes, BMX Bikes, Bike Parts, and Cycling Accessories
          </p>
        </div>
        {activeReport !== 'unified-analytics' && activeReport !== 'historical-analytics' && <div className="flex flex-wrap items-center gap-2 no-print">
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="focus:outline-none text-slate-700 font-medium"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="focus:outline-none text-slate-700 font-medium"
            />
          </div>
          <button
            onClick={() => window.print()}
            className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
          <button
            onClick={handleExportCsv}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Report (CSV)
          </button>
        </div>}
      </div>

      {/* Report Selector Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-2.5 flex flex-wrap gap-1.5 no-print">
        {REPORT_TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveReport(tab.id)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
              activeReport === tab.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeReport === 'unified-analytics' ? <AdminDashboard analyticsOnly /> : activeReport === 'historical-analytics' ? <HistoricalAnalytics /> : <>
      {activeReport === 'weekly-sales' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-1">Weekly Paid Sales Report</h2>
            <p className="text-xs text-slate-500 mb-3">
              Paid non-cancelled orders, grouped by week
            </p>
            <InteractiveBarChart
              data={weeklySeries}
              currency={cur}
              primaryLabel="Paid sales"
            />
          </div>
        </div>
      )}

      {/* Historical overview belongs only to the dedicated historical summary tab. */}
      {activeReport === 'five-year-history' && (
        <>
          {/* Five-year historical dataset overview */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Five-Year Historical Sales Dataset</h2>
                <p className="text-xs text-slate-500">January 2022 – December 2026 · Monthly records across all four organizations</p>
              </div>
              <span className="inline-flex items-center rounded-full bg-amber-50 text-amber-800 px-2.5 py-1 text-[10px] font-bold">SIMULATED DEMO DATA</span>
            </div>
            <div className="grid lg:grid-cols-2 gap-5">
              <div>
                <h3 className="text-sm font-bold text-slate-800 mb-1">Annual Revenue vs Target</h3>
                <p className="text-xs text-slate-500 mb-3">Yearly totals for the selected organization filter</p>
                <InteractiveBarChart data={yearlyHistoricalSeries} currency={cur} primaryLabel="Revenue" secondaryLabel="Target" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800 mb-1">Monthly Revenue Trend</h3>
                <p className="text-xs text-slate-500 mb-3">Synthetic monthly historical revenue</p>
                <InteractiveAreaChart data={monthlySeries} currency={cur} />
              </div>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-100">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
                  <tr><th className="px-3 py-2.5">Year</th><th className="px-3 py-2.5">Revenue</th><th className="px-3 py-2.5">Target</th><th className="px-3 py-2.5">Units Sold</th><th className="px-3 py-2.5">Orders</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {yearlyHistoricalSeries.map((row) => (
                    <tr key={row.label}>
                      <td className="px-3 py-2.5 font-bold text-slate-800">{row.label}</td>
                      <td className="px-3 py-2.5 font-semibold text-emerald-700">{formatCurrency(row.value, cur)}</td>
                      <td className="px-3 py-2.5">{formatCurrency(row.secondaryValue ?? 0, cur)}</td>
                      <td className="px-3 py-2.5">{formatNumber(row.units ?? 0)}</td>
                      <td className="px-3 py-2.5">{formatNumber(row.orders ?? 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[10px] text-slate-400">Historical values are generated for academic demonstration and BI testing. They are not verified VeloTech sales transactions.</p>
          </div>

          {/* Executive Sales Overview & Organization Comparison (Moved from Dashboard) */}
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Sales Overview Trend (2022–2026)</h2>
                  <p className="text-xs text-slate-500">
                    Monthly sales trajectory {selectedOrg === 'all' ? 'across all 4 organizations' : `for ${ORG_MAP[selectedOrg].name}`}
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                  Synthetic demo
                </span>
              </div>
              <InteractiveAreaChart data={monthlySeries} currency={cur} />
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Sales by Product Organization</h2>
                  <p className="text-xs text-slate-500">Consolidated five-year comparison</p>
                </div>
              </div>
              <InteractiveBarChart
                data={orgPerformance.map((o) => ({
                  label: o.shortName,
                  value: o.totalRevenue,
                  color: o.accentColor,
                }))}
                currency={cur}
                primaryLabel="Org Sales"
              />
            </div>
          </div>

        </>
      )}

      {/* Report Content */}
      {activeReport === 'org-performance' && (
        <div className="space-y-5">
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <h2 className="text-base font-bold text-slate-900 mb-1">
                Synthetic Organization Revenue (2022–2026)
              </h2>
              <p className="text-xs text-slate-500 mb-3">
                Consolidated five-year revenue performance across all 4 product organizations
              </p>
              <InteractiveBarChart
                data={orgPerformance.map((o) => ({
                  label: o.shortName,
                  value: o.totalRevenue,
                  color: o.accentColor,
                }))}
                currency={cur}
              />
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <h2 className="text-base font-bold text-slate-900 mb-3">
                Synthetic Revenue Share by Organization
              </h2>
              <InteractiveDonutChart
                slices={orgPerformance.map((o) => ({
                  label: o.shortName,
                  value: o.totalRevenue,
                  color: o.accentColor,
                }))}
                currency={cur}
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Active SKUs</th>
                  <th className="px-4 py-3">Units Sold</th>
                  <th className="px-4 py-3">Stock on Hand</th>
                  <th className="px-4 py-3">Inventory Valuation</th>
                  <th className="px-4 py-3">Synthetic Revenue (2022–2026)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orgPerformance.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3 font-bold text-slate-900">{o.name}</td>
                    <td className="px-4 py-3">{o.skuCount}</td>
                    <td className="px-4 py-3 font-semibold">{formatNumber(o.unitsSold)}</td>
                    <td className="px-4 py-3">{formatNumber(o.stockUnits)}</td>
                    <td className="px-4 py-3">{formatCurrency(o.stockValue, cur)}</td>
                    <td className="px-4 py-3 font-extrabold text-emerald-700">
                      {formatCurrency(o.totalRevenue, cur)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeReport === 'daily-sales' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-1">Daily Sales Report</h2>
            <p className="text-xs text-slate-500 mb-3">
              Daily revenue from {dateFrom} to {dateTo}
            </p>
            <InteractiveBarChart data={dailySeries} currency={cur} primaryColor="#059669" />
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Order Date</th>
                  <th className="px-4 py-3">Orders Count</th>
                  <th className="px-4 py-3">Daily Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dailySeries.map((d) => (
                  <tr key={d.fullDate}>
                    <td className="px-4 py-3 font-semibold">{d.fullDate}</td>
                    <td className="px-4 py-3">
                      {filteredOrders.filter((o) => o.orderDate === d.fullDate).length}
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-700">
                      {formatCurrency(d.value, cur)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeReport === 'monthly-sales' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-1">Monthly Sales Trend Report</h2>
            <p className="text-xs text-slate-500 mb-3">Synthetic five-year revenue trajectory (Jan 2022 – Dec 2026)</p>
            <InteractiveAreaChart data={monthlySeries} currency={cur} />
          </div>
        </div>
      )}

      {(activeReport === 'product-sales' ||
        activeReport === 'best-bicycles' ||
        activeReport === 'best-parts') && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
              <TrendingUp className="w-4.5 h-4.5 text-emerald-600" />
              {REPORT_TABS.find((t) => t.id === activeReport)?.label} — Top 8 Units Sold
            </h2>
            <InteractiveBarChart
              data={(activeReport === 'best-bicycles'
                ? bestBicycles
                : activeReport === 'best-parts'
                ? bestParts
                : productSalesList
              )
                .slice(0, 8)
                .map((p) => ({
                  label: p.name.split(' ').slice(0, 2).join(' '),
                  value: p.soldQuantity,
                  color: ORG_MAP[p.organization].accentColor,
                }))}
              isCurrency={false}
              primaryLabel="Units Sold"
            />
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Unit Price</th>
                  <th className="px-4 py-3">Units Sold</th>
                  <th className="px-4 py-3">Gross Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(activeReport === 'best-bicycles'
                  ? bestBicycles
                  : activeReport === 'best-parts'
                  ? bestParts
                  : productSalesList
                )
                  .slice(0, 15)
                  .map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-bold text-slate-900">{p.name}</td>
                      <td className="px-4 py-3 text-slate-600">{ORG_MAP[p.organization].shortName}</td>
                      <td className="px-4 py-3 text-slate-600">{p.category}</td>
                      <td className="px-4 py-3">{formatCurrency(p.price, cur)}</td>
                      <td className="px-4 py-3 font-bold">{p.soldQuantity}</td>
                      <td className="px-4 py-3 font-extrabold text-emerald-700">
                        {formatCurrency(p.price * p.soldQuantity, cur)}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeReport === 'inventory' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Inventory Valuation &amp; Stock Health Report</h2>
            <span className="text-xs font-semibold text-slate-500">
              Total Valuation:{' '}
              <strong className="text-slate-900">
                {formatCurrency(
                  filteredProducts.reduce((s, p) => s + p.stock * p.price, 0),
                  cur
                )}
              </strong>
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Organization</th>
                  <th className="px-4 py-3">Stock</th>
                  <th className="px-4 py-3">Restock Level</th>
                  <th className="px-4 py-3">Valuation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProducts.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2.5 font-mono text-xs">{p.sku}</td>
                    <td className="px-4 py-2.5 font-bold text-slate-900">{p.name}</td>
                    <td className="px-4 py-2.5">{ORG_MAP[p.organization].shortName}</td>
                    <td className="px-4 py-2.5 font-bold">{p.stock}</td>
                    <td className="px-4 py-2.5 text-slate-500">{p.restockLevel}</td>
                    <td className="px-4 py-2.5 font-bold">
                      {formatCurrency(p.stock * p.price, cur)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeReport === 'customer' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-3">
              Top Customers by Lifetime Purchases
            </h2>
            <InteractiveBarChart
              data={[...customers]
                .sort((a, b) => b.totalPurchases - a.totalPurchases)
                .map((c) => ({
                  label: c.name.split(' ')[0],
                  value: c.totalPurchases,
                  color: '#7c3aed',
                }))}
              currency={cur}
              primaryLabel="Purchases"
            />
          </div>
        </div>
      )}

      {activeReport === 'transaction' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              Transaction Audit Report ({transactions.length} records)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Txn ID</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Method</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-2.5 font-mono font-bold">{t.id}</td>
                    <td className="px-4 py-2.5 font-semibold">{t.customerName}</td>
                    <td className="px-4 py-2.5">{t.paymentMethod}</td>
                    <td className="px-4 py-2.5">{t.date}</td>
                    <td className="px-4 py-2.5 font-bold">{formatCurrency(t.amount, cur)}</td>
                    <td className="px-4 py-2.5">{orders.find(o => o.id === t.orderId)?.orderStatus === 'Cancelled' ? 'Cancelled' : t.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      </>}
    </div>
  );
};
