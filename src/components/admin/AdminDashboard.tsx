import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, ArrowUpRight, Download, RefreshCw, ShoppingBag, Package, Users, AlertTriangle, Receipt, TrendingUp } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ORGANIZATIONS } from '../../data/organizations';
import { OrganizationId } from '../../types';
import { supabase } from '../../lib/supabase';
import { exportToCsv, formatCurrency, formatNumber } from '../../utils/format';

type Line = { product: string; org: string; value: number; quantity: number };
type DataSource = 'live' | 'mock' | 'combined';
const sourceLabel: Record<DataSource, string> = { live: 'Live', mock: 'Mock', combined: 'Combined' };
type Row = { source: Exclude<DataSource, 'combined'>; id: string; date: string; customer: string; customerId: string; method: string; status: string; amount: number; lines: Line[] };
const customerKey = (row: Row) => row.source + ':' + row.customerId;
type Event = { id: string; title: string; message: string; date: string };
type Product = { id: string; organization: string; stock: number; restock_level: number; status: string };
type Live = { rows: Row[]; products: Product[]; customers: { id: string; favorite_organization: string }[]; events: Event[] };
type Slice = { label: string; value: number };
type Drill = { type: 'month' | 'product' | 'method' | 'status' | 'customer'; value: string };
type Demo = { id: string; transaction_date: string; organization: string; customer_label: string; product_label: string; payment_method: string; status: string; amount: number };
type Tx = { id: string; order_id: string; customer_id: string; customer_name: string; organizations: string[]; product_summary: string; total_quantity: number; txn_date: string; payment_method: string; status: string; amount: number };
type Order = { id: string; order_status: string; payment_status: string; created_at: string };
type Item = { order_id: string; product_name: string; organization: string; quantity: number; unit_price: number };
const EMPTY: Live = { rows: [], products: [], customers: [], events: [] };
const colors = ['#059669', '#0f766e', '#2563eb', '#d97706', '#7c3aed'];
const panel = 'min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs';
const field = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800';
const method = (value: string) => value === 'Cash on Delivery' ? 'Cash On Delivery' : value === 'GCash / E-Wallet' ? 'GCash' : value;
const total = (rows: Row[]) => rows.reduce((sum, r) => sum + (r.status === 'Completed' ? r.amount : 0), 0);
const group = (rows: Row[], key: (r: Row) => string, value: (r: Row) => number): Slice[] => {
  const m = new Map<string, number>();
  rows.forEach(r => m.set(key(r), (m.get(key(r)) ?? 0) + value(r)));
  return [...m.entries()].map(([label, value]) => ({ label, value }));
};
const safe = (s: string) => /^[\s]*[=+\-@\t\r]/.test(s) ? "'" + s : s;
const dateKey = (s: string) => s.slice(0,10);
const eventDate = (s: string) => new Date(s).toLocaleDateString('en-CA',{timeZone:'Asia/Manila'});
async function readAll<T>(table: string, columns: string, key = 'id'): Promise<T[]> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const result: T[] = [];
  for (let offset = 0; ; offset += 500) {
    const { data, error } = await supabase.from(table).select(columns).order(key).range(offset, offset + 499);
    if (error) throw new Error(table + ': ' + error.message);
    const page = (data ?? []) as unknown as T[];
    result.push(...page);
    if (page.length < 500) return result;
  }
}
const stamp = (s: string) => {
  const date = new Date(s);
  return Number.isNaN(date.valueOf()) ? s : date.toLocaleString('en-PH', { timeZone: 'Asia/Manila' });
};
async function loadLive(): Promise<Live> {
  const [tx, orders, items, products, customers, notifications] = await Promise.all([
    readAll<Tx>('transactions','id,order_id,customer_id,customer_name,organizations,product_summary,total_quantity,txn_date,payment_method,status,amount'),
    readAll<Order>('orders','id,order_status,payment_status,created_at'),
    readAll<Item>('order_items','order_id,product_name,organization,quantity,unit_price'),
    readAll<Product>('products','id,organization,stock,restock_level,status'),
    readAll<Live['customers'][number]>('customers','id,favorite_organization'),
    readAll<{id:string;title:string;message:string;created_at:string}>('admin_notifications','id,title,message,created_at'),
  ]);
  const byOrder = new Map(orders.map(o => [o.id,o]));
  const byItem = new Map<string,Item[]>();
  items.forEach(i => byItem.set(i.order_id,[...(byItem.get(i.order_id) ?? []),i]));
  const rows = tx.map(t => {
    const o = byOrder.get(t.order_id);
    const list = byItem.get(t.order_id) ?? [];
    const subtotal = list.reduce((sum,i) => sum + Number(i.unit_price)*Number(i.quantity),0);
    const amount = Number(t.amount);
    const lines = list.length ? list.map(i => ({ product:i.product_name, org:i.organization,
      value: subtotal ? amount * Number(i.unit_price)*Number(i.quantity)/subtotal : amount/list.length,
      quantity:Number(i.quantity) })) : [{product:t.product_summary || 'Unassigned product',org:t.organizations?.length===1?t.organizations[0]:'',value:amount,quantity:Number(t.total_quantity)}];
    return { source:'live' as const,id:t.id,date:dateKey(t.txn_date),customer:t.customer_name,customerId:t.customer_id,method:method(t.payment_method),
      status:o?.order_status==='Cancelled'?'Cancelled':o?.payment_status==='Refunded'?'Refunded':t.status,amount,lines };
  });
  const events: Event[] = notifications.map(n => ({ id:n.id,title:n.title,message:n.message,date:n.created_at }));
  // Recorded notifications only: do not invent status-change or inventory audit events.
  return {rows,products,customers,events};
}
function Status({ value }: { value: string }) {
  return <span className={'inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold '+(value==='Completed'?'bg-emerald-100 text-emerald-800':value==='Cancelled'||value==='Refunded'?'bg-rose-100 text-rose-800':'bg-amber-100 text-amber-800')}>{value}</span>;
}
function Metric({ label, value, note, onClick }: { label:string; value:string; note:string; onClick?:()=>void }) {
  const content = <><div className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</div><div className="mt-2 break-words text-2xl font-extrabold text-slate-900 tabular-nums">{value}</div><div className="mt-1 text-xs text-slate-500">{note}</div></>;
  return onClick ? <button type="button" onClick={onClick} className={panel+' text-left hover:border-emerald-500 focus-visible:outline-emerald-600'}>{content}</button> : <div className={panel}>{content}</div>;
}
function Bars({data,format,onClick,selected}:{data:Slice[];format:(n:number)=>string;onClick:(s:string)=>void;selected?:string}) {
  const max = Math.max(1,...data.map(d=>d.value));
  return <div className="space-y-3">{data.length===0?<p className="text-sm text-slate-500 py-10 text-center">No matching records</p>:data.map((d,i)=><button key={d.label} type="button" aria-pressed={selected===d.label} onClick={()=>onClick(d.label)} className={'block w-full text-left rounded-lg p-1.5 focus-visible:outline-emerald-600 '+(selected===d.label?'bg-emerald-50':'hover:bg-slate-50')}><div className="flex justify-between gap-3 text-xs sm:text-sm mb-1"><span className="min-w-0 break-words font-medium text-slate-700">{d.label}</span><strong className="shrink-0 tabular-nums">{format(d.value)}</strong></div><div className="h-3 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full" style={{width:(d.value/max*100)+'%',background:colors[i%colors.length]}}/></div></button>)}</div>;
}
function Trend({data,format,onClick,selected}:{data:Slice[];format:(n:number)=>string;onClick:(s:string)=>void;selected?:string}) {
  if(!data.length) return <p className="py-20 text-center text-sm text-slate-500">No matching records</p>;
  const w = Math.max(520, data.length*14+118), h=245, left=90, right=w-15, top=20, bottom=190;
  const max=Math.max(1,...data.map(d=>d.value));
  const x=(i:number)=>left+(right-left)*(data.length===1?0.5:i/(data.length-1));
  const y=(n:number)=>bottom-(bottom-top)*n/max;
  const stride=Math.max(1,Math.ceil(data.length/6));
  return <><div className="overflow-x-auto"><svg viewBox={'0 0 '+w+' '+h} style={{minWidth:w,width:'100%'}} role="group" aria-label="Monthly revenue; select a month to drill down">
    {[0,1,2,3,4].map(i=><g key={i}><line x1={left} x2={right} y1={y(max*i/4)} y2={y(max*i/4)} stroke="#e2e8f0" strokeDasharray="3 4"/><text x={left-9} y={y(max*i/4)+4} textAnchor="end" fill="#64748b" fontSize="10">{format(max*i/4)}</text></g>)}
    <polyline points={data.map((d,i)=>x(i)+','+y(d.value)).join(' ')} fill="none" stroke="#059669" strokeWidth="2.5" strokeLinejoin="round"/>
    {data.map((d,i)=><g key={d.label} role="button" tabIndex={0} aria-label={d.label+' '+format(d.value)} aria-pressed={selected===d.label} onClick={()=>onClick(d.label)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onClick(d.label);}}} className="cursor-pointer"><title>{d.label}: {format(d.value)}</title><rect x={x(i)-6} y={top} width="12" height={bottom-top+10} fill="transparent"/><circle cx={x(i)} cy={y(d.value)} r={selected===d.label?6:3.5} fill={selected===d.label?'#047857':'white'} stroke="#059669" strokeWidth="2"/>{(i%stride===0||i===data.length-1)&& !(i===data.length-1 && i%stride!==0 && i%stride<stride/2) ? <text x={x(i)} y={bottom+22} textAnchor="middle" fontSize="10" fill="#64748b">{d.label}</text>:null}</g>)}
  </svg></div><p className="text-xs text-slate-500">Select a point for the matching transactions. Scroll horizontally on small screens.</p></>;
}
function Payment({ data,format,onClick,selected }: {data:Slice[];format:(n:number)=>string;onClick:(s:string)=>void;selected?:string}) {
  const sum=data.reduce((s,d)=>s+d.value,0);let cumulative=0;
  return <div className="grid sm:grid-cols-[145px_1fr] gap-4 items-center">
    <svg viewBox="0 0 120 120" className="w-36 mx-auto" role="group" aria-label="Revenue by payment method">
      <circle cx="60" cy="60" r="42" fill="none" stroke="#e2e8f0" strokeWidth="23"/>
      {data.map((d,i)=>{const length=sum?d.value/sum*264:0;const start=cumulative;cumulative+=length;return length>0?<circle key={d.label} cx="60" cy="60" r="42" fill="none" stroke={colors[i%colors.length]} strokeWidth={selected===d.label?27:23} strokeDasharray={length+' '+(264-length)} strokeDashoffset={-start} transform="rotate(-90 60 60)" role="button" tabIndex={0} aria-label={d.label+' '+format(d.value)} onClick={()=>onClick(d.label)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onClick(d.label);}}} className="cursor-pointer"><title>{d.label}: {format(d.value)}</title></circle>:null;})}
      <text x="60" y="58" textAnchor="middle" fontSize="10" fill="#64748b">Revenue</text><text x="60" y="72" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#0f172a">{sum?data.length+' methods':'No sales'}</text>
    </svg><Bars data={data} format={format} onClick={onClick} selected={selected}/></div>;
}
export const AdminDashboard: React.FC = () => {
  const { selectedOrg,setSelectedOrg,adminSettings,setScreen }=useStore();
  const [source,setSource]=useState<DataSource>('live');
  const [live,setLive]=useState<Live>(EMPTY);
  const [demo,setDemo]=useState<Row[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [demoError,setDemoError]=useState('');
  const [refresh,setRefresh]=useState(0);
  const [from,setFrom]=useState('');
  const [to,setTo]=useState('');
  const [product,setProduct]=useState('');
  const [status,setStatus]=useState('');
  const [payment,setPayment]=useState('');
  const [drill,setDrill]=useState<Drill|null>(null);
  const [page,setPage]=useState(0);
  const [activityDay,setActivityDay]=useState('');
  const tableRef=useRef<HTMLDivElement>(null);
  const fmt=(n:number)=>formatCurrency(n,adminSettings.currency);
  const compact=(n:number)=>new Intl.NumberFormat('en-PH',{style:'currency',currency:adminSettings.currency,notation:'compact',maximumFractionDigits:1}).format(adminSettings.currency==='USD'?n/56:n);
  useEffect(()=>{let active=true;setLoading(true);setError('');setDemoError('');
    Promise.allSettled([loadLive(),readAll<Demo>('bi_historical_transactions','id,transaction_date,organization,customer_label,product_label,payment_method,status,amount')]).then(([l,d])=>{
      if(!active)return;
      if(l.status==='fulfilled')setLive(l.value);else {setLive(EMPTY);setError(String(l.reason));}
      if(d.status==='fulfilled') {setDemo(d.value.map(r=>({source:'mock' as const,id:r.id,date:r.transaction_date,customer:r.customer_label,customerId:r.customer_label,method:r.payment_method,status:r.status,amount:Number(r.amount),lines:[{product:r.product_label,org:r.organization,value:Number(r.amount),quantity:0}]})));if(!d.value.length)setDemoError('No historical records were returned. Verify administrator access.');}
      else {setDemo([]);setDemoError(String(d.reason));}
      setLoading(false);
    });return()=>{active=false;};},[refresh]);
  const changeSource=(s:DataSource)=>{setSource(s);setFrom('');setTo('');setProduct('');setStatus('');setPayment('');setDrill(null);setPage(0);};
  const sourceError=source==='live'?error:source==='mock'?demoError:[error?'Live: '+error:'',demoError?'Mock: '+demoError:''].filter(Boolean).join(' · ');
  const raw=useMemo(()=>source==='live'?live.rows:source==='mock'?demo:sourceError?[]:[...live.rows,...demo],[source,live.rows,demo,sourceError]);
  const productOptions=useMemo(()=>[...new Set(raw.flatMap(r=>r.lines.filter(l=>selectedOrg==='all'||l.org===selectedOrg).map(l=>l.product)))].sort(),[raw,selectedOrg]);
  const filtered=useMemo(()=>raw.flatMap(r=>{
    if ((from&&r.date<from)||(to&&r.date>to)||(status&&r.status!==status)||(payment&&r.method!==payment))return [];
    const lines=r.lines.filter(l=>(selectedOrg==='all'||l.org===selectedOrg)&&(!product||l.product===product));
    if(!lines.length)return [];
    return [{...r,lines,amount:selectedOrg==='all'&&!product?r.amount:lines.reduce((s,l)=>s+l.value,0)}];
  }).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id)),[raw,from,to,status,payment,selectedOrg,product]);
  const revenue=total(filtered),completed=filtered.filter(r=>r.status==='Completed');
  const avg=completed.length?revenue/completed.length:0;
  const monthly=useMemo(()=>{
    const m=new Map(group(filtered,r=>r.date.slice(0,7),r=>r.status==='Completed'?r.amount:0).map(x=>[x.label,x.value]));
    const keys=[...m.keys()].sort();
    if(!keys.length)return [];
    const start=from?from.slice(0,7):keys[0],end=to?to.slice(0,7):keys[keys.length-1];
    let cursor=new Date(start+'-01T00:00:00Z');const out:Slice[]=[];
    while(cursor.toISOString().slice(0,7)<=end&&out.length<600){const label=cursor.toISOString().slice(0,7);out.push({label,value:m.get(label)??0});cursor.setUTCMonth(cursor.getUTCMonth()+1);}return out;
  },[filtered,from,to]);
  const productRevenue=useMemo(()=>{const m=new Map<string,number>();completed.forEach(r=>r.lines.forEach(l=>m.set(l.product,(m.get(l.product)??0)+l.value)));return [...m.entries()].map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value).slice(0,8);},[completed]);
  const payments=group(completed,r=>r.method,r=>r.amount).sort((a,b)=>b.value-a.value);
  const statuses=['Completed','Pending','Cancelled','Refunded'].map(label=>({label,value:filtered.filter(r=>r.status===label).length}));
  const top=group(completed,customerKey,r=>r.amount).sort((a,b)=>b.value-a.value).slice(0,8);
  const drilled=filtered.filter(r=>!drill|| (drill.type==='month'?r.date.startsWith(drill.value):drill.type==='product'?r.lines.some(l=>l.product===drill.value):drill.type==='method'?r.method===drill.value:drill.type==='customer'?customerKey(r)===drill.value:r.status===drill.value)).map(r=>{if(drill?.type!=='product')return r;const lines=r.lines.filter(l=>l.product===drill.value);return {...r,lines,amount:lines.reduce((sum,l)=>sum+l.value,0)};});
  const choose=(type:Drill['type'],value:string)=>{setDrill({type,value});setPage(0);tableRef.current?.scrollIntoView({behavior:'smooth',block:'start'});};
  const clear=()=>{setDrill(null);setPage(0);};
  useEffect(()=>{setPage(0);setDrill(null);},[from,to,selectedOrg,product,status,payment]);
  const exportRows=()=>exportToCsv('velotech-'+source+'-transactions.csv',['Source','Transaction ID','Date','Customer','Products','Payment method','Status','Amount (PHP)'],drilled.map(r=>[r.source==='live'?'Live':'Mock (synthetic demo)',safe(r.id),r.date,safe(r.customer),safe(r.lines.map(l=>l.product).join('; ')),safe(r.method),r.status,Number(r.amount.toFixed(2))]));
  const liveProducts=live.products.filter(p=>selectedOrg==='all'||p.organization===selectedOrg);
  const liveRows=live.rows.filter(r=>selectedOrg==='all'||r.lines.some(l=>l.org===selectedOrg)).map(r=>selectedOrg==='all'?r:{...r,amount:r.lines.filter(l=>l.org===selectedOrg).reduce((s,l)=>s+l.value,0)});
  const liveCompleted=liveRows.filter(r=>r.status==='Completed');
  const liveSales=total(liveRows);
  const low=liveProducts.filter(p=>p.status==='Active'&&Number(p.stock)<=Number(p.restock_level)).length;
  const events=[...live.events].sort((a,b)=>b.date.localeCompare(a.date));
  const dayList=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return d.toLocaleDateString('en-CA',{timeZone:'Asia/Manila'});});
  const activity=dayList.map(label=>({label,value:events.filter(e=>eventDate(e.date)===label).length}));
  const recent=[...liveRows].sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id)).slice(0,5);
  const currentRows=drilled.slice(page*12,(page+1)*12);
  return <div className="space-y-6 pb-8">
    <header className="flex flex-wrap justify-between gap-3 items-center"><div><p className="text-xs uppercase tracking-widest font-bold text-emerald-700">VeloTech analytics</p><h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Dashboard</h1><p className="text-sm text-slate-500 mt-1">Sales, transactions and operational performance</p></div><button onClick={()=>setScreen('admin-reports')} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white flex gap-2 items-center"><TrendingUp size={16}/> BI Reports <ArrowUpRight size={14}/></button></header>
    <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-lg font-bold text-slate-900">Unified Sales Analytics</h2><p className="text-sm text-slate-500">Read-only analysis — no changes to orders, payments or inventory.</p></div><div className="flex flex-wrap items-end gap-2"><label className="text-xs font-semibold text-slate-600">Data source<select className={field} value={source} onChange={e=>changeSource(e.target.value as DataSource)}><option value="live">Live</option><option value="mock">Mock</option><option value="combined">Combined</option></select></label><button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold" disabled={loading} onClick={()=>setRefresh(v=>v+1)}><RefreshCw size={15}/>{loading?'Loading…':'Refresh'}</button><button className="flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={exportRows} disabled={loading||!!sourceError}><Download size={15}/> Export CSV</button></div></div>
      {source!=='live'&&<div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"><strong>{source==='mock'?'Mock · Synthetic data (2022–2026).':'Combined · Live + synthetic demo data.'}</strong> {source==='mock'?'Mock transactions are not real customer orders. Product and customer names are fictional labels.':'Totals include artificial revenue and customers for demonstration only.'} No changes to actual orders, payments, inventory or operational sales.</div>}
      {sourceError&&<p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{sourceError}{source==='combined'?' Combined results require both datasets.':''}</p>}
      <div className="grid grid-cols-2 xl:grid-cols-6 gap-3">
        <label className="text-xs font-semibold text-slate-600">From<input className={field} type="date" value={from} max={to||undefined} onChange={e=>setFrom(e.target.value)}/></label>
        <label className="text-xs font-semibold text-slate-600">To<input className={field} type="date" value={to} min={from||undefined} onChange={e=>setTo(e.target.value)}/></label>
        <label className="text-xs font-semibold text-slate-600">Organization<select className={field} value={selectedOrg} onChange={e=>{setProduct('');setSelectedOrg(e.target.value as OrganizationId|'all');}}><option value="all">All organizations</option>{ORGANIZATIONS.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600">Product<select className={field} value={product} onChange={e=>setProduct(e.target.value)}><option value="">All products</option>{productOptions.map(p=><option key={p}>{p}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600">Status<select className={field} value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{statuses.map(s=><option key={s.label}>{s.label}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600">Payment<select className={field} value={payment} onChange={e=>setPayment(e.target.value)}><option value="">All methods</option>{[...new Set(raw.map(r=>r.method))].sort().map(m=><option key={m}>{m}</option>)}</select></label>
      </div>
      <p className="text-xs text-slate-500 text-right">{loading?'Loading data…':formatNumber(filtered.length)+' matching transactions · '+sourceLabel[source]+(source==='combined'?' ('+formatNumber(filtered.filter(r=>r.source==='live').length)+' live + '+formatNumber(filtered.filter(r=>r.source==='mock').length)+' mock)':'')}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <Metric label={source==='live'?'Recognized revenue':source==='mock'?'Mock revenue':'Combined revenue'} value={fmt(revenue)} note="Completed transactions only"/>
        <Metric label="Transactions" value={formatNumber(filtered.length)} note="All matching statuses"/>
        <Metric label="Unique customers" value={formatNumber(new Set(filtered.map(customerKey)).size)} note="Within selected data"/>
        <Metric label="Average transaction value" value={fmt(avg)} note="Completed transactions only"/>
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        <article className={panel}><h3 className="font-bold mb-4">Monthly Revenue Trend</h3><Trend data={monthly} format={compact} onClick={v=>choose('month',v)} selected={drill?.type==='month'?drill.value:undefined}/></article>
        <article className={panel}><h3 className="font-bold mb-4">Revenue by Product · Top 8</h3><Bars data={productRevenue} format={fmt} onClick={v=>choose('product',v)} selected={drill?.type==='product'?drill.value:undefined}/></article>
        <article className={panel}><h3 className="font-bold mb-4">Revenue by Payment Method</h3><Payment data={payments} format={fmt} onClick={v=>choose('method',v)} selected={drill?.type==='method'?drill.value:undefined}/></article>
        <article className={panel}><h3 className="font-bold mb-4">Transactions by Status</h3><Bars data={statuses} format={formatNumber} onClick={v=>choose('status',v)} selected={drill?.type==='status'?drill.value:undefined}/></article>
        <article className={panel}><h3 className="font-bold mb-4">Top Customers by Revenue</h3><div className="divide-y divide-slate-100">{top.length?top.map(t=><button className="flex w-full items-center justify-between gap-3 py-3 text-left text-sm hover:text-emerald-700" key={t.label} onClick={()=>choose('customer',t.label)}><span>{completed.find(r=>customerKey(r)===t.label)?.customer}<span className="block text-xs text-slate-500">{completed.filter(r=>customerKey(r)===t.label).length} completed</span></span><strong>{fmt(t.value)}</strong></button>):<p className="text-sm text-slate-500">No completed transactions.</p>}</div></article>
      </div>
      <div ref={tableRef} className={panel+' scroll-mt-4'}>
        <div className="flex flex-wrap justify-between gap-2 mb-3"><div><h3 className="font-bold">Transaction Drill-down</h3><p className="text-xs text-slate-500">{drill?'Filtered by '+drill.type+': '+(drill.type==='customer'?(filtered.find(r=>customerKey(r)===drill.value)?.customer??drill.value):drill.value):'Latest matching transactions'} · {formatNumber(drilled.length)} rows · {fmt(total(drilled))} completed revenue</p></div>{drill&&<button onClick={clear} className="text-sm font-semibold text-emerald-700">Clear selection</button>}</div>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr>{['Source','Transaction ID','Date','Customer','Products','Payment','Amount','Status'].map(h=><th key={h} className="px-3 py-2 whitespace-nowrap">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{currentRows.map(r=><tr key={r.source+':'+r.id}><td className="px-3 py-3 text-xs font-bold"><span className={'inline-flex rounded px-2 py-1 '+(r.source==='live'?'bg-emerald-50 text-emerald-700':'bg-amber-50 text-amber-800')}>{sourceLabel[r.source]}</span></td><td className="px-3 py-3 text-xs font-mono">{r.id}</td><td className="px-3 py-3 whitespace-nowrap">{r.date}</td><td className="px-3 py-3">{r.customer}</td><td className="px-3 py-3 min-w-36">{r.lines.map(l=>l.product).join(', ')}</td><td className="px-3 py-3">{r.method}</td><td className="px-3 py-3 whitespace-nowrap font-semibold">{fmt(r.amount)}</td><td className="px-3 py-3"><Status value={r.status}/></td></tr>)}</tbody></table>{!currentRows.length&&<p className="py-8 text-center text-sm text-slate-500">{loading?'Loading…':'No matching transactions.'}</p>}</div>
        <div className="flex items-center justify-between gap-2 mt-3 text-xs text-slate-500"><span>{drilled.length?1+page*12:0}–{Math.min(drilled.length,(page+1)*12)} of {drilled.length}</span><div className="flex gap-2"><button className="rounded border px-3 py-1.5 disabled:opacity-40" disabled={page===0} onClick={()=>setPage(p=>p-1)}>Previous</button><button className="rounded border px-3 py-1.5 disabled:opacity-40" disabled={(page+1)*12>=drilled.length} onClick={()=>setPage(p=>p+1)}>Next</button></div></div>
      </div>
    </section>
    <section className="space-y-4"><div><h2 className="text-lg font-bold text-slate-900">Live Store Snapshot</h2><p className="text-xs text-slate-500">Operational records only · independent of historical filters</p></div>
      {error&&<p className="text-sm text-rose-700">Live store data unavailable: {error}</p>}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
       {([{label:'Products',value:formatNumber(liveProducts.length),note:'Catalog SKUs',icon:Package,screen:'admin-products'},{label:'Customers',value:formatNumber(selectedOrg==='all'?live.customers.length:new Set([...liveRows.map(r=>r.customerId),...live.customers.filter(c=>c.favorite_organization===selectedOrg).map(c=>c.id)]).size),note:'Customer accounts',icon:Users,screen:'admin-customers'},{label:'Transactions',value:formatNumber(liveRows.length),note:'All operational statuses',icon:Receipt,screen:'admin-transactions'},{label:'Total sales',value:fmt(liveSales),note:'Completed transactions',icon:ShoppingBag,screen:'admin-transactions'},{label:'Inventory units',value:formatNumber(liveProducts.reduce((s,p)=>s+Number(p.stock),0)),note:'Available stock',icon:Package,screen:'admin-inventory'},{label:'Low stock',value:formatNumber(low),note:'Active SKUs needing reorder',icon:AlertTriangle,screen:'admin-inventory'},{label:'Average transaction',value:fmt(liveCompleted.length?liveSales/liveCompleted.length:0),note:'Completed transactions',icon:TrendingUp,screen:'admin-transactions'}] as const).map(k=><button key={k.label} onClick={()=>setScreen(k.screen)} className={panel+' text-left hover:border-emerald-500'}><k.icon size={20} className="text-emerald-700 mb-2"/><p className="text-xs uppercase font-semibold text-slate-500">{k.label}</p><p className="text-xl font-extrabold tabular-nums break-words">{k.value}</p><p className="text-xs text-slate-500">{k.note}</p></button>)}
      </div>
      <article className={panel}><h3 className="font-bold flex items-center gap-2 mb-1"><Activity size={18} className="text-emerald-600"/> System Activity</h3><p className="text-xs text-slate-500 mb-3">Recorded admin notifications · last 7 days · all organizations</p><Bars data={activity} format={formatNumber} onClick={v=>setActivityDay(v===activityDay?'':v)} selected={activityDay}/></article>
      <article className={panel}><div className="flex justify-between mb-3"><h3 className="font-bold">Recent Live Transactions</h3><button onClick={()=>setScreen('admin-transactions')} className="text-sm font-semibold text-emerald-700">View all</button></div><div className="divide-y divide-slate-100">{recent.length?recent.map(r=><div key={r.id} className="flex justify-between gap-3 items-center py-3"><div><strong className="text-sm">{r.customer}</strong><p className="text-xs text-slate-500">{r.date} · {r.lines.map(l=>l.product).join(', ')}</p></div><div className="text-right shrink-0"><p className="font-bold text-sm">{fmt(r.amount)}</p><Status value={r.status}/></div></div>):<p className="text-sm text-slate-500">No live transactions.</p>}</div></article>
      <article className={panel}><div className="flex justify-between"><h3 className="font-bold">Recent Activity Log</h3>{activityDay&&<button className="text-xs text-emerald-700" onClick={()=>setActivityDay('')}>Clear {activityDay}</button>}</div><p className="text-xs text-slate-500 mb-3">Latest recorded admin notifications; not a complete inventory audit trail.</p><div className="divide-y divide-slate-100">{events.filter(e=>!activityDay||eventDate(e.date)===activityDay).slice(0,12).map(e=><div className="py-3 flex gap-3" key={e.id}><Activity size={16} className="mt-1 shrink-0 text-emerald-600"/><div><p className="text-sm font-semibold">{e.title}</p><p className="text-xs text-slate-600">{e.message}</p><p className="text-xs text-slate-400">{stamp(e.date)}</p></div></div>)}{!events.some(e=>!activityDay||eventDate(e.date)===activityDay)&&<p className="text-sm text-slate-500 py-3">No recorded activity for this selection.</p>}</div></article>
    </section>
  </div>;
};
