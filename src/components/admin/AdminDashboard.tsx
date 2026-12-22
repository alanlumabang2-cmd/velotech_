import React, { useEffect, useMemo, useRef, useState, useId } from 'react';
import { Activity, ArrowUpRight, Download, RefreshCw, ShoppingBag, Package, Users, AlertTriangle, Receipt, TrendingUp, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ORGANIZATIONS } from '../../data/organizations';
import { OrganizationId } from '../../types';
import { supabase } from '../../lib/supabase';
import { fetchMockTransactions } from '../../lib/mockTransactions';
import { exportToCsv, formatCurrency, formatNumber } from '../../utils/format';

type Line = { product: string; org: string; value: number; quantity: number };
type DataSource = 'live' | 'mock' | 'combined';
const sourceLabel: Record<DataSource, string> = { live: 'Live', mock: 'Mock', combined: 'Combined' };
type Row = { source: Exclude<DataSource, 'combined'>; id: string; orderId?: string; date: string; customer: string; customerId: string; method: string; status: string; amount: number; lines: Line[] };
const customerKey = (row: Row) => row.source + ':' + row.customerId;
type Event = { id: string; title: string; message: string; date: string };
type Product = { id: string; organization: string; stock: number; restock_level: number; status: string };
type Live = { rows: Row[]; products: Product[]; customers: { id: string; favorite_organization: string }[]; events: Event[] };
type Slice = { label: string; value: number };
type Drill = { type: 'month' | 'product' | 'method' | 'status' | 'customer'; value: string };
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
// Manila is UTC+8 year-round; calculate day boundaries without the browser's local time zone.
const manilaToday = () => new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0,10);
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
    return { source:'live' as const,id:t.id,orderId:t.order_id,date:dateKey(t.txn_date),customer:t.customer_name,customerId:t.customer_id,method:method(t.payment_method),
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
type ChartProps = {data:Slice[];format:(n:number)=>string;onClick:(s:string)=>void;selected?:string};
const emptyChart = <p className="py-16 text-center text-sm text-slate-500">No matching records</p>;
function ProductBars({data,format,compact,onClick,selected}:ChartProps & {compact:(n:number)=>string}) {
  const [hover,setHover]=useState('');
  if(!data.length)return emptyChart;
  const max=Math.max(1,...data.map(d=>d.value));
  const active=data.find(d=>d.label===hover);
  return <div>
    <div className="min-h-6 text-right text-xs text-slate-600" aria-live="polite">{active?active.label+' · '+format(active.value):'Select a product to see transactions'}</div>
    <div className="space-y-1">
      {data.map(d=><button key={d.label} type="button" title={d.label+' · '+format(d.value)} aria-label={d.label+', '+format(d.value)+', view transactions'} aria-pressed={selected===d.label} onClick={()=>onClick(d.label)} onMouseEnter={()=>setHover(d.label)} onMouseLeave={()=>setHover('')} onFocus={()=>setHover(d.label)} onBlur={()=>setHover('')} className="grid grid-cols-[minmax(96px,36%)_1fr] gap-2 items-center w-full text-left py-1 rounded-lg focus-visible:outline-2 focus-visible:outline-emerald-600 hover:bg-emerald-50/60">
        <span className="text-xs font-medium leading-tight break-words text-slate-700 text-right">{d.label}</span>
        <span className="relative h-5 border-l border-slate-300" style={{backgroundImage:'linear-gradient(to right,#e2e8f0 1px,transparent 1px)',backgroundSize:'25% 100%'}}><span className="block h-full rounded-r-md bg-emerald-600 hover:bg-emerald-700" style={{width:(d.value/max*100)+'%'}}/></span>
      </button>)}
    </div>
    <div className="grid grid-cols-[minmax(96px,36%)_1fr] gap-2 mt-1"><div/><div className="flex justify-between gap-1 text-[10px] tabular-nums text-slate-500 border-t border-slate-200 pt-2">{[0,1,2,3,4].map(i=><span key={i}>{compact(max*i/4)}</span>)}</div></div>
  </div>;
}
function Trend({data,format,exact,onClick,selected}:ChartProps & {exact:(n:number)=>string}) {
  const [hover,setHover]=useState('');
  if(!data.length)return emptyChart;
  const singleYear=data.every(d=>d.label.slice(0,4)===data[0].label.slice(0,4));
  const w=Math.max(520,data.length*13+110), h=245,left=73,right=w-24,top=22,bottom=191;
  const max=Math.max(1,...data.map(d=>d.value));
  const step=(right-left)/Math.max(1,data.length-1);
  const x=(i:number)=>data.length===1?(left+right)/2:left+step*i;
  const y=(n:number)=>bottom-(bottom-top)*n/max;
  const stride=singleYear?1:Math.max(1,Math.ceil(data.length/9));
  const monthLabel=(label:string)=>singleYear?new Date(label+'-01T00:00:00Z').toLocaleDateString('en-US',{month:'short',timeZone:'UTC'}):label;
  const active=data.find(d=>d.label===hover);
  return <><div className="min-h-6 text-right text-xs text-slate-600" aria-live="polite">{active?active.label+' · '+exact(active.value):'Select a month to see transactions'}</div><div className="overflow-x-auto"><svg viewBox={'0 0 '+w+' '+h} style={{minWidth:singleYear?0:w,width:'100%'}} role="group" aria-label="Monthly revenue; select a month to view transactions">
    {[0,1,2,3,4].map(i=><g key={i}><line x1={left} x2={right} y1={y(max*i/4)} y2={y(max*i/4)} stroke="#e2e8f0" strokeDasharray="3 4"/><text x={left-9} y={y(max*i/4)+4} textAnchor="end" fill="#64748b" fontSize="11">{format(max*i/4)}</text></g>)}
    <polyline points={data.map((d,i)=>x(i)+','+y(d.value)).join(' ')} fill="none" stroke="#059669" strokeWidth="2.5" strokeLinejoin="round"/>
    {data.map((d,i)=><g key={d.label} role="button" tabIndex={0} aria-label={d.label+' '+exact(d.value)+', view transactions'} aria-pressed={selected===d.label} onClick={()=>onClick(d.label)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onClick(d.label);}}} onFocus={()=>setHover(d.label)} onBlur={()=>setHover('')} onMouseEnter={()=>setHover(d.label)} onMouseLeave={()=>setHover('')} className="cursor-pointer"><title>{d.label}: {exact(d.value)}</title><rect x={x(i)-Math.min(18,step/2)} y={top-7} width={Math.min(36,step)} height={bottom-top+16} fill="transparent"/><circle cx={x(i)} cy={y(d.value)} r={selected===d.label||hover===d.label?5:3.2} fill={selected===d.label||hover===d.label?'#047857':'white'} stroke="#059669" strokeWidth="2"/>{(i%stride===0||i===data.length-1)&& !(i===data.length-1 && i%stride!==0 && i%stride<stride/2) ? <text x={x(i)} y={bottom+22} textAnchor="middle" fontSize="11" fill="#64748b">{monthLabel(d.label)}</text>:null}</g>)}
  </svg></div></>;
}
function VerticalBars({data,format,onClick,selected,shortDate=false}:ChartProps & {shortDate?:boolean}) {
  const [hover,setHover]=useState('');
  if(!data.length)return emptyChart;
  const w=520,h=245,left=52,right=w-15,top=22,bottom=190;
  const step=Math.max(1,Math.ceil(Math.max(0,...data.map(d=>d.value))/4));
  const max=step*4,span=(right-left)/data.length,barWidth=Math.min(115,span*0.73);
  const y=(n:number)=>bottom-(bottom-top)*n/max;
  const active=data.find(d=>d.label===hover);
  return <><div className="min-h-6 text-right text-xs text-slate-600" aria-live="polite">{active?active.label+' · '+format(active.value):'Select a bar to see details'}</div><div className="overflow-x-auto"><svg viewBox={'0 0 '+w+' '+h} style={{minWidth:shortDate?440:390,width:'100%'}} role="group" aria-label="Interactive bar chart">
    {[0,1,2,3,4].map(i=><g key={i}><line x1={left} x2={right} y1={y(step*i)} y2={y(step*i)} stroke="#e2e8f0" strokeDasharray="3 4"/><text x={left-8} y={y(step*i)+4} textAnchor="end" fontSize="11" fill="#64748b">{format(step*i)}</text></g>)}
    {data.map((d,i)=>{const center=left+span*(i+0.5),chosen=selected===d.label||hover===d.label;return <g key={d.label} role="button" tabIndex={0} aria-label={d.label+' '+format(d.value)+', view details'} aria-pressed={selected===d.label} className="cursor-pointer" onClick={()=>onClick(d.label)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onClick(d.label);}}} onFocus={()=>setHover(d.label)} onBlur={()=>setHover('')} onMouseEnter={()=>setHover(d.label)} onMouseLeave={()=>setHover('')}><title>{d.label}: {format(d.value)}</title><rect x={left+i*span+1} y={top} width={span-2} height={bottom-top} rx="4" fill={chosen?'#ecfdf5':'transparent'}/><rect x={center-barWidth/2} y={y(d.value)} width={barWidth} height={Math.max(0,bottom-y(d.value))} rx="4" fill={chosen?'#047857':shortDate?'#0f766e':'#6366f1'}/><text x={center} y={bottom+22} textAnchor="middle" fill="#64748b" fontSize="11">{shortDate?d.label.slice(5):d.label}</text></g>})}
  </svg></div></>;
}
function Payment({ data,format,onClick,selected }: ChartProps) {
  const [hover,setHover]=useState('');
  const sum=data.reduce((s,d)=>s+d.value,0);
  const circumference=2*Math.PI*42;
  let cumulative=0;
  if(!data.length)return emptyChart;
  const active=data.find(d=>d.label===hover);
  return <div className="space-y-3">
    <div className="min-h-6 text-right text-xs text-slate-600" aria-live="polite">{active?active.label+' · '+format(active.value):'Select a payment method to see transactions'}</div>
    <svg viewBox="0 0 120 120" className="w-40 sm:w-44 mx-auto block" role="group" aria-label="Revenue by payment method">
      <circle cx="60" cy="60" r="42" fill="none" stroke="#e2e8f0" strokeWidth="23"/>
      {data.map((d,i)=>{const length=sum?d.value/sum*circumference:0;const start=cumulative;cumulative+=length;return length>0?<circle key={d.label} cx="60" cy="60" r="42" fill="none" stroke={colors[i%colors.length]} strokeWidth={selected===d.label||hover===d.label?26:23} strokeDasharray={length+' '+Math.max(0,circumference-length)} strokeDashoffset={-start} transform="rotate(-90 60 60)" role="button" tabIndex={0} aria-label={d.label+' '+format(d.value)+', view transactions'} aria-pressed={selected===d.label} onClick={()=>onClick(d.label)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onClick(d.label);}}} onFocus={()=>setHover(d.label)} onBlur={()=>setHover('')} onMouseEnter={()=>setHover(d.label)} onMouseLeave={()=>setHover('')} className="cursor-pointer"><title>{d.label}: {format(d.value)}</title></circle>:null;})}
      <text x="60" y="58" textAnchor="middle" fontSize="9" fill="#64748b" pointerEvents="none">Revenue</text><text x="60" y="72" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#0f172a" pointerEvents="none">{sum?data.length+' methods':'No sales'}</text>
    </svg>
    <div className="flex flex-wrap justify-center gap-2">{data.map((d,i)=><button key={d.label} onClick={()=>onClick(d.label)} onFocus={()=>setHover(d.label)} onBlur={()=>setHover('')} onMouseEnter={()=>setHover(d.label)} onMouseLeave={()=>setHover('')} aria-label={d.label+', '+format(d.value)+', view transactions'} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs hover:border-emerald-500"><span className="w-2.5 h-2.5 rounded-sm" style={{background:colors[i%colors.length]}}/>{d.label}<span className="text-slate-500">{sum?(d.value/sum*100).toFixed(1):'0'}%</span></button>)}</div>
  </div>;
}
function DetailsDrawer({title,subtitle,onClose,children,footer}:{title:string;subtitle:string;onClose:()=>void;children:React.ReactNode;footer?:React.ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null);
  const closeRef=useRef<HTMLButtonElement>(null);
  const id=useId();
  useEffect(()=>{
    const dialog=ref.current;
    const previous=document.activeElement as HTMLElement|null;
    if(dialog&&!dialog.open){dialog.showModal();closeRef.current?.focus();}
    return()=>{if(dialog?.open)dialog.close();previous?.focus?.({preventScroll:true});};
  },[]);
  return <dialog ref={ref} aria-labelledby={id} onCancel={e=>{e.preventDefault();onClose();}} onClick={e=>{if(e.target===e.currentTarget)onClose();}} className="p-0 bg-white text-slate-900 border-l border-slate-200 shadow-2xl backdrop:bg-slate-900/45 overflow-hidden" style={{position:'fixed',top:0,right:0,bottom:0,left:'auto',margin:0,height:'100dvh',width:'min(100vw, 730px)',maxWidth:'none',maxHeight:'none'}}>
    <div className="h-full flex flex-col">
      <header className="p-4 sm:p-5 flex justify-between gap-3 border-b border-slate-200 shrink-0">
        <div className="min-w-0"><p className="text-[10px] uppercase tracking-widest font-bold text-emerald-700">Chart details</p><h2 id={id} className="mt-1 text-lg font-bold break-words">{title}</h2><p className="mt-1 text-xs text-slate-500">{subtitle}</p></div>
        <button ref={closeRef} type="button" aria-label="Close chart details" onClick={onClose} className="shrink-0 h-9 w-9 rounded-lg bg-slate-100 hover:bg-slate-200 flex items-center justify-center"><X size={18}/></button>
      </header>
      <div className="flex-1 min-h-0 overflow-y-auto">{children}</div>
      <footer className="shrink-0 border-t border-slate-200 bg-white p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">{footer}<button onClick={onClose} className="ml-auto rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800">Close details</button></footer>
    </div>
  </dialog>;
}
export function DrillTransactions({rows,title,source,fmt,product,onClose,onExport}:{rows:Row[];title:string;source:DataSource;fmt:(n:number)=>string;product:boolean;onClose:()=>void;onExport:()=>void}) {
  const [page,setPage]=useState(0);
  const size=20,currentPage=Math.min(page,Math.max(0,Math.ceil(rows.length/size)-1)),start=currentPage*size;
  return <DetailsDrawer title={title} subtitle={formatNumber(rows.length)+' matching transactions · '+sourceLabel[source]+' · '+fmt(total(rows))+' completed revenue'} onClose={onClose} footer={<><button onClick={onExport} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold"><Download size={14}/> Export selection</button><div className="flex items-center gap-2 text-xs text-slate-500"><button disabled={currentPage===0} className="rounded border px-2 py-1.5 disabled:opacity-40" onClick={()=>setPage(currentPage-1)}>Previous</button><span>{rows.length?start+1:0}–{Math.min(start+size,rows.length)} of {formatNumber(rows.length)}</span><button disabled={start+size>=rows.length} className="rounded border px-2 py-1.5 disabled:opacity-40" onClick={()=>setPage(currentPage+1)}>Next</button></div></>}>
    {product&&<p className="px-4 py-3 text-xs text-slate-500 bg-slate-50">Amount reflects the selected product's share of the transaction.</p>}
    <div className="overflow-x-auto"><table className="w-full text-left text-xs">
      <thead className="bg-slate-50 text-[10px] text-slate-500 uppercase border-b border-slate-200"><tr>{['Source','Transaction / order','Date','Customer','Amount','Status'].map(h=><th key={h} className="px-3 py-3 whitespace-nowrap">{h}</th>)}</tr></thead>
      <tbody className="divide-y divide-slate-100">{rows.slice(start,start+size).map(r=><tr key={r.source+':'+r.id} className="hover:bg-slate-50"><td className="px-3 py-3"><span className={'rounded-md px-2 py-1 font-semibold '+(r.source==='live'?'bg-emerald-50 text-emerald-700':'bg-amber-50 text-amber-800')}>{sourceLabel[r.source]}</span></td><td className="px-3 py-3 font-mono text-[10px] break-all min-w-[105px]">{r.id}{r.orderId&&<div className="mt-1 text-slate-500">{r.orderId}</div>}</td><td className="px-3 py-3 whitespace-nowrap text-slate-600">{r.date}</td><td className="px-3 py-3 min-w-[85px] font-medium">{r.customer}</td><td className="px-3 py-3 font-bold whitespace-nowrap">{fmt(r.amount)}</td><td className="px-3 py-3"><Status value={r.status}/></td></tr>)}</tbody>
    </table></div>{!rows.length&&<p className="p-10 text-center text-sm text-slate-500">No transactions match this selection.</p>}
  </DetailsDrawer>;
}
export const AdminDashboard: React.FC<{ analyticsOnly?: boolean }> = ({ analyticsOnly = false }) => {
  const { selectedOrg,setSelectedOrg,adminSettings,setScreen }=useStore();
  const [source,setSource]=useState<DataSource>('live');
  const [trendYear,setTrendYear]=useState('');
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
  const [activitySource,setActivitySource]=useState<DataSource>('mock');
  const fmt=(n:number)=>formatCurrency(n,adminSettings.currency);
  const compact=(n:number)=>new Intl.NumberFormat('en-PH',{style:'currency',currency:adminSettings.currency,notation:'compact',maximumFractionDigits:1}).format(adminSettings.currency==='USD'?n/56:n);
  useEffect(()=>{let active=true;setLoading(true);setError('');setDemoError('');
    Promise.allSettled([loadLive(),fetchMockTransactions()]).then(([l,d])=>{
      if(!active)return;
      if(l.status==='fulfilled')setLive(l.value);else {setLive(EMPTY);setError(String(l.reason));}
      if(d.status==='fulfilled') {setDemo(d.value.map(r=>({source:'mock' as const,id:r.id,date:r.transaction_date,customer:r.customer_label,customerId:r.customer_code,method:r.payment_method,status:r.status,amount:Number(r.amount),lines:[{product:r.product_label,org:r.organization,value:Number(r.amount),quantity:r.quantity}]})));if(!d.value.length)setDemoError('No historical records were returned. Verify administrator access.');}
      else {setDemo([]);setDemoError(String(d.reason));}
      setLoading(false);
    });return()=>{active=false;};},[refresh]);
  const changeSource=(s:DataSource)=>{setSource(s);setTrendYear('');setFrom('');setTo('');setProduct('');setStatus('');setPayment('');setDrill(null);setPage(0);};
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
    if(loading||sourceError)return [];
    const m=new Map(group(filtered,r=>r.date.slice(0,7),r=>r.status==='Completed'?r.amount:0).map(x=>[x.label,x.value]));
    // Use the dataset's calendar years, rather than only months with matching sales.
    // Date and other filters still constrain the transactions and recognized revenue.
    const keys=[...new Set(raw.map(r=>r.date.slice(0,7)))].sort();
    const currentYear=manilaToday().slice(0,4);
    const firstYear=keys.length?keys[0].slice(0,4):currentYear;
    const lastYear=keys.length?keys[keys.length-1].slice(0,4):currentYear;
    const baseStart=(source==='mock'||firstYear<currentYear?firstYear:currentYear)+'-01';
    const baseEnd=(source==='mock'||lastYear>currentYear?lastYear:currentYear)+'-12';
    const start=from?from.slice(0,7):to&&to.slice(0,7)<baseStart?to.slice(0,4)+'-01':baseStart;
    const end=to?to.slice(0,7):from&&from.slice(0,7)>baseEnd?from.slice(0,4)+'-12':baseEnd;
    let cursor=new Date(start+'-01T00:00:00Z');const out:Slice[]=[];
    while(!Number.isNaN(cursor.valueOf())&&cursor.toISOString().slice(0,7)<=end&&out.length<600){const label=cursor.toISOString().slice(0,7);out.push({label,value:m.get(label)??0});cursor.setUTCMonth(cursor.getUTCMonth()+1);}return out;
  },[filtered,raw,from,to,source,loading,sourceError]);
  const trendYears=[...new Set(monthly.map(m=>m.label.slice(0,4)))];
  const visibleTrendYear=trendYears.includes(trendYear)?trendYear:'';
  const visibleMonths=visibleTrendYear?monthly.filter(m=>m.label.startsWith(visibleTrendYear+'-')):monthly;
  const productRevenue=useMemo(()=>{const m=new Map<string,number>();completed.forEach(r=>r.lines.forEach(l=>m.set(l.product,(m.get(l.product)??0)+l.value)));return [...m.entries()].map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value).slice(0,8);},[completed]);
  const payments=group(completed,r=>r.method,r=>r.amount).sort((a,b)=>b.value-a.value);
  const statuses=['Completed','Pending','Cancelled','Refunded'].map(label=>({label,value:filtered.filter(r=>r.status===label).length}));
  const top=group(completed,customerKey,r=>r.amount).sort((a,b)=>b.value-a.value).slice(0,8);
  const drilled=filtered.filter(r=>!drill|| (drill.type==='month'?r.date.startsWith(drill.value):drill.type==='product'?r.lines.some(l=>l.product===drill.value):drill.type==='method'?r.method===drill.value:drill.type==='customer'?customerKey(r)===drill.value:r.status===drill.value)).map(r=>{if(drill?.type!=='product')return r;const lines=r.lines.filter(l=>l.product===drill.value);return {...r,lines,amount:lines.reduce((sum,l)=>sum+l.value,0)};});
  const choose=(type:Drill['type'],value:string)=>{setActivityDay('');setDrill({type,value});};
  const clear=()=>{setDrill(null);setActivityDay('');};
  useEffect(()=>{setPage(0);setDrill(null);setActivityDay('');},[source,from,to,selectedOrg,product,status,payment]);
  const exportSelection=(rows:Row[],name:string)=>exportToCsv(name,['Source','Transaction ID','Order ID','Date','Customer','Products','Payment method','Status','Amount (PHP)'],rows.map(r=>[r.source==='live'?'Live':'Mock (synthetic demo)',safe(r.id),safe(r.orderId??''),r.date,safe(r.customer),safe(r.lines.map(l=>l.product).join('; ')),safe(r.method),r.status,Number(r.amount.toFixed(2))]));
  const exportRows=()=>exportSelection(filtered,'velotech-'+source+'-transactions.csv');
  const drillTitle=drill?({month:'Month',product:'Product',method:'Payment method',status:'Status',customer:'Customer'}[drill.type]+' · '+(drill.type==='customer'?(filtered.find(r=>customerKey(r)===drill.value)?.customer??drill.value):drill.value)):'';
  const exportDrill=()=>exportSelection(drilled,'velotech-'+source+'-chart-'+(drill?.type??'selection')+'.csv');
  const liveProducts=live.products.filter(p=>selectedOrg==='all'||p.organization===selectedOrg);
  const liveRows=live.rows.filter(r=>selectedOrg==='all'||r.lines.some(l=>l.org===selectedOrg)).map(r=>selectedOrg==='all'?r:{...r,amount:r.lines.filter(l=>l.org===selectedOrg).reduce((s,l)=>s+l.value,0)});
  const liveCompleted=liveRows.filter(r=>r.status==='Completed');
  const liveSales=total(liveRows);
  const low=liveProducts.filter(p=>p.status==='Active'&&Number(p.stock)<=Number(p.restock_level)).length;
  const events=[...live.events].sort((a,b)=>b.date.localeCompare(a.date));
  const today=manilaToday();
  const dayList=Array.from({length:7},(_,i)=>new Date(Date.parse(today+'T00:00:00Z')-(6-i)*86400000).toISOString().slice(0,10));
  const activityError=activitySource==='live'?error:activitySource==='mock'?demoError:[error?'Live: '+error:'',demoError?'Mock: '+demoError:''].filter(Boolean).join(' · ');
  const activityRows=(activitySource==='live'?live.rows:activitySource==='mock'?demo:[...live.rows,...demo])
    .filter(r=>r.date>=dayList[0]&&r.date<=today)
    .sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
  const activity=dayList.map(label=>({label,value:activityRows.filter(r=>r.date===label).length}));
  const recent=[...liveRows].sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id)).slice(0,5);
  const currentPage=Math.min(page,Math.max(0,Math.ceil(filtered.length/12)-1));
  const currentRows=filtered.slice(currentPage*12,(currentPage+1)*12);
  const activityDetails=activityRows.filter(r=>r.date===activityDay);
  return <div className="space-y-6 pb-8">
    {!analyticsOnly && <header className="flex flex-wrap justify-between gap-3 items-center"><div><p className="text-xs uppercase tracking-widest font-bold text-emerald-700">VeloTech analytics</p><h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Dashboard</h1><p className="text-sm text-slate-500 mt-1">Sales, transactions and operational performance</p></div><button onClick={()=>setScreen('admin-reports')} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white flex gap-2 items-center"><TrendingUp size={16}/> BI Reports <ArrowUpRight size={14}/></button></header>}
    <section className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold text-slate-900">Unified Sales Analytics</h2><span className="rounded-md bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">Read-only</span></div><p className="mt-1 text-sm text-slate-500">{source==='live'?'Actual customer transactions.':source==='mock'?'Synthetic historical transactions (2022–2026). Not actual sales.':'Live and synthetic historical transactions. Includes demo data.'}</p></div><div className="flex flex-wrap items-end gap-2"><label className="text-xs font-semibold text-slate-600">Data source<select className={field} value={source} onChange={e=>changeSource(e.target.value as DataSource)}><option value="live">Live</option><option value="mock">Mock</option><option value="combined">Combined</option></select></label><button className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold" disabled={loading} onClick={()=>setRefresh(v=>v+1)}><RefreshCw size={15}/>{loading?'Loading…':'Refresh'}</button><button className="flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={exportRows} disabled={loading||!!sourceError}><Download size={15}/> Export CSV</button></div></div>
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
        <article className={panel}>
          <h3 className="font-bold mb-2">Monthly Revenue Trend</h3>
          <p className="mb-3 text-xs text-slate-500">{sourceLabel[source]} data · calendar months with no matching revenue show {fmt(0)}.</p>
          <div className="grid grid-cols-2 gap-2 mb-3">
            <label className="text-xs font-semibold text-slate-600">View year<select className={field} value={visibleTrendYear} onChange={e=>{setTrendYear(e.target.value);setDrill(null);}} disabled={!trendYears.length}><option value="">All years</option>{trendYears.map(y=><option key={y} value={y}>{y}</option>)}</select></label>
            <label className="text-xs font-semibold text-slate-600">View month<select className={field} value={drill?.type==='month'?drill.value:''} onChange={e=>{if(e.target.value)choose('month',e.target.value);}} disabled={!visibleMonths.length}><option value="">Select month</option>{visibleMonths.map(m=><option key={m.label} value={m.label}>{new Date(m.label+'-01T00:00:00Z').toLocaleDateString('en-US',{month:'long',year:'numeric',timeZone:'UTC'})}</option>)}</select></label>
          </div>
          {loading?<p className="py-16 text-center text-sm text-slate-500">Loading transactions…</p>:<Trend data={visibleMonths} format={compact} exact={fmt} onClick={v=>choose('month',v)} selected={drill?.type==='month'?drill.value:undefined}/>}
          {source==='live'&&!loading&&!sourceError&&<p className="mt-2 text-xs text-slate-500">Live shows actual recorded transactions only. <button type="button" className="font-semibold text-emerald-700 underline hover:text-emerald-800" onClick={()=>changeSource('mock')}>Explore 2022–2026 demo history</button>.</p>}
        </article>
        <article className={panel}><h3 className="font-bold mb-4">Revenue by Product · Top 8</h3><ProductBars data={productRevenue} format={fmt} compact={compact} onClick={v=>choose('product',v)} selected={drill?.type==='product'?drill.value:undefined}/></article>
        <article className={panel}><h3 className="font-bold mb-4">Revenue by Payment Method</h3><Payment data={payments} format={fmt} onClick={v=>choose('method',v)} selected={drill?.type==='method'?drill.value:undefined}/></article>
        <article className={panel}><h3 className="font-bold mb-4">Transactions by Status</h3><VerticalBars data={statuses} format={formatNumber} onClick={v=>choose('status',v)} selected={drill?.type==='status'?drill.value:undefined}/></article>
        <article className={panel}><h3 className="font-bold mb-4">Top Customers by Revenue</h3><div className="divide-y divide-slate-100">{top.length?top.map(t=><button className="flex w-full items-center justify-between gap-3 py-3 text-left text-sm hover:text-emerald-700" key={t.label} onClick={()=>choose('customer',t.label)}><span>{completed.find(r=>customerKey(r)===t.label)?.customer}<span className="block text-xs text-slate-500">{completed.filter(r=>customerKey(r)===t.label).length} completed</span></span><strong>{fmt(t.value)}</strong></button>):<p className="text-sm text-slate-500">No completed transactions.</p>}</div></article>
      </div>
      <div className={panel}>
        <div className="mb-3"><h3 className="font-bold">Transaction Preview</h3><p className="text-xs text-slate-500">Latest matching transactions · {formatNumber(filtered.length)} rows · {fmt(total(filtered))} completed revenue</p></div>
        <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr>{['Source','Transaction ID','Date','Customer','Products','Payment','Amount','Status'].map(h=><th key={h} className="px-3 py-2 whitespace-nowrap">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{currentRows.map(r=><tr key={r.source+':'+r.id}><td className="px-3 py-3 text-xs font-bold"><span className={'inline-flex rounded px-2 py-1 '+(r.source==='live'?'bg-emerald-50 text-emerald-700':'bg-amber-50 text-amber-800')}>{sourceLabel[r.source]}</span></td><td className="px-3 py-3 text-xs font-mono">{r.id}</td><td className="px-3 py-3 whitespace-nowrap">{r.date}</td><td className="px-3 py-3">{r.customer}</td><td className="px-3 py-3 min-w-36">{r.lines.map(l=>l.product).join(', ')}</td><td className="px-3 py-3">{r.method}</td><td className="px-3 py-3 whitespace-nowrap font-semibold">{fmt(r.amount)}</td><td className="px-3 py-3"><Status value={r.status}/></td></tr>)}</tbody></table>{!currentRows.length&&<p className="py-8 text-center text-sm text-slate-500">{loading?'Loading…':'No matching transactions.'}</p>}</div>
        <div className="flex items-center justify-between gap-2 mt-3 text-xs text-slate-500"><span>{filtered.length?1+currentPage*12:0}–{Math.min(filtered.length,(currentPage+1)*12)} of {formatNumber(filtered.length)}</span><div className="flex gap-2"><button className="rounded border px-3 py-1.5 disabled:opacity-40" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Previous</button><button className="rounded border px-3 py-1.5 disabled:opacity-40" disabled={(currentPage+1)*12>=filtered.length} onClick={()=>setPage(currentPage+1)}>Next</button></div></div>
      </div>
    </section>
    {!analyticsOnly && <section className="space-y-4"><div><h2 className="text-lg font-bold text-slate-900">Live Store Snapshot</h2><p className="text-xs text-slate-500">Operational records only · independent of historical filters</p></div>
      {error&&<p className="text-sm text-rose-700">Live store data unavailable: {error}</p>}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
       {([{label:'Products',value:formatNumber(liveProducts.length),note:'Catalog SKUs',icon:Package,screen:'admin-products'},{label:'Customers',value:formatNumber(selectedOrg==='all'?live.customers.length:new Set([...liveRows.map(r=>r.customerId),...live.customers.filter(c=>c.favorite_organization===selectedOrg).map(c=>c.id)]).size),note:'Customer accounts',icon:Users,screen:'admin-customers'},{label:'Transactions',value:formatNumber(liveRows.length),note:'All operational statuses',icon:Receipt,screen:'admin-transactions'},{label:'Total sales',value:fmt(liveSales),note:'Completed transactions',icon:ShoppingBag,screen:'admin-transactions'},{label:'Inventory units',value:formatNumber(liveProducts.reduce((s,p)=>s+Number(p.stock),0)),note:'Available stock',icon:Package,screen:'admin-inventory'},{label:'Low stock',value:formatNumber(low),note:'Active SKUs needing reorder',icon:AlertTriangle,screen:'admin-inventory'},{label:'Average transaction',value:fmt(liveCompleted.length?liveSales/liveCompleted.length:0),note:'Completed transactions',icon:TrendingUp,screen:'admin-transactions'}] as const).map(k=><button key={k.label} onClick={()=>setScreen(k.screen)} className={panel+' text-left hover:border-emerald-500'}><k.icon size={20} className="text-emerald-700 mb-2"/><p className="text-xs uppercase font-semibold text-slate-500">{k.label}</p><p className="text-xl font-extrabold tabular-nums break-words">{k.value}</p><p className="text-xs text-slate-500">{k.note}</p></button>)}
      </div>
    </section>}
    {!analyticsOnly && <article className={panel}>
      <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
        <div><h3 className="font-bold flex items-center gap-2 mb-1"><Activity size={18} className="text-emerald-600"/> System Activity — Last 7 Days</h3><p className="text-xs text-slate-500">Daily transaction count · {dayList[0]} to {today} · all organizations</p></div>
        <label className="text-xs font-semibold text-slate-600">Activity data source<select className={field} value={activitySource} onChange={e=>{setActivitySource(e.target.value as DataSource);setActivityDay('');}}><option value="live">Live</option><option value="mock">Mock (demo)</option><option value="combined">Combined</option></select></label>
      </div>
      <p className={'mb-3 text-xs font-medium '+(activitySource==='live'?'text-slate-600':'text-amber-800')}>{activitySource==='live'?'Real transactions only.':activitySource==='mock'?'Synthetic demo transactions only — not real orders.':'Live and synthetic demo transactions — not operational sales totals.'}</p>
      {loading?<p className="py-12 text-center text-sm text-slate-500">Loading transactions…</p>:activityError?<p role="alert" className="py-8 text-center text-sm text-rose-700">{activityError}</p>:<><p className="mb-1 text-sm font-semibold text-slate-700">{formatNumber(activityRows.length)} transactions {activitySource==='combined'?'('+formatNumber(activityRows.filter(r=>r.source==='live').length)+' live + '+formatNumber(activityRows.filter(r=>r.source==='mock').length)+' mock)':''}</p><VerticalBars data={activity} format={formatNumber} shortDate onClick={v=>{setDrill(null);setActivityDay(v);}} selected={activityDay}/>{!activityRows.length&&<p className="text-sm text-slate-500 text-center">No transactions recorded in the last seven days for this source.</p>}</>}
    </article>}
    {!analyticsOnly && <section className="space-y-4">
      <article className={panel}><div className="flex justify-between mb-3"><h3 className="font-bold">Recent Live Transactions</h3><button onClick={()=>setScreen('admin-transactions')} className="text-sm font-semibold text-emerald-700">View all</button></div><div className="divide-y divide-slate-100">{recent.length?recent.map(r=><div key={r.id} className="flex justify-between gap-3 items-center py-3"><div><strong className="text-sm">{r.customer}</strong><p className="text-xs text-slate-500">{r.date} · {r.lines.map(l=>l.product).join(', ')}</p></div><div className="text-right shrink-0"><p className="font-bold text-sm">{fmt(r.amount)}</p><Status value={r.status}/></div></div>):<p className="text-sm text-slate-500">No live transactions.</p>}</div></article>
      <article className={panel}><div className="flex justify-between"><h3 className="font-bold">Recent Activity Log</h3></div><p className="text-xs text-slate-500 mb-3">Latest recorded admin notifications; not a complete inventory audit trail.</p><div className="divide-y divide-slate-100">{events.slice(0,12).map(e=><div className="py-3 flex gap-3" key={e.id}><Activity size={16} className="mt-1 shrink-0 text-emerald-600"/><div><p className="text-sm font-semibold">{e.title}</p><p className="text-xs text-slate-600">{e.message}</p><p className="text-xs text-slate-400">{stamp(e.date)}</p></div></div>)}{!events.length&&<p className="text-sm text-slate-500 py-3">No recorded activity.</p>}</div></article>
    </section>}
    {drill&&<DrillTransactions key={drill.type+':'+drill.value} rows={drilled} title={drillTitle} source={source} fmt={fmt} product={drill.type==='product'} onClose={clear} onExport={exportDrill}/>}
    {activityDay&&!drill&&<DrillTransactions key={'activity:'+activitySource+':'+activityDay} rows={activityDetails} title={'Daily transactions · '+activityDay} source={activitySource} fmt={fmt} product={false} onClose={clear} onExport={()=>exportSelection(activityDetails,'velotech-'+activitySource+'-transactions-'+activityDay+'.csv')}/>}
  </div>;
};
