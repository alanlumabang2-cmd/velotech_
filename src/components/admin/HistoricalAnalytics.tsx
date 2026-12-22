import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Download, RefreshCw } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ORGANIZATIONS } from '../../data/organizations';
import { OrganizationId } from '../../types';
import { fetchMockTransactions, MockTransaction } from '../../lib/mockTransactions';
import { exportToCsv, formatCurrency, formatNumber } from '../../utils/format';

const selectClass = 'mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800';
const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const revenue = (rows: MockTransaction[]) => rows.reduce((sum,r)=>sum+(r.status==='Completed'?r.amount:0),0);
const sold = (rows: MockTransaction[]) => rows.reduce((sum,r)=>sum+(r.status==='Completed'?r.quantity:0),0);
const quarterOf = (date: string) => 'Q'+Math.ceil(Number(date.slice(5,7))/3);
const dateLabel = (date: string) => new Date(date+'T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'long',day:'numeric',year:'numeric'});
const csvSafe = (s: string) => /^[\s]*[=+\-@\t\r]/.test(s) ? "'"+s : s;
type Bucket = { key: string; label: string; value: number };
type MetricMode = 'revenue' | 'orders';

function HistoricalBars({ data, mode, compact, exact, onSelect, hint }: { data: Bucket[]; mode:MetricMode; compact:(n:number)=>string; exact:(n:number)=>string; onSelect:(key:string)=>void; hint:string }) {
  const [hovered,setHovered]=useState<string|null>(null);
  const active=data.find(d=>d.key===hovered);
  const w=Math.max(720,data.length*29+100),h=270,left=90,right=w-16,top=20,bottom=226;
  const rawMax=Math.max(0,...data.map(d=>d.value));
  const step=mode==='orders'?Math.max(1,Math.ceil(rawMax/4)):Math.max(1,Math.ceil(rawMax/4));
  const max=step*4;
  const span=(right-left)/Math.max(1,data.length);
  const barWidth=Math.min(170,span*0.72);
  const y=(value:number)=>bottom-(bottom-top)*value/max;
  return <div>
    <div className="min-h-7 text-right text-xs text-slate-600" aria-live="polite">{active?active.label+' · '+exact(active.value):hint}</div>
    <div className="overflow-x-auto">
      <svg viewBox={'0 0 '+w+' '+h} style={{minWidth:w,width:'100%'}} role="group" aria-label={hint}>
        {[0,1,2,3,4].map(i=><g key={i}><line x1={left} x2={right} y1={y(step*i)} y2={y(step*i)} stroke="#e2e8f0" strokeDasharray="3 4"/><text x={left-9} y={y(step*i)+4} textAnchor="end" fontSize="11" fill="#64748b">{compact(step*i)}</text></g>)}
        {data.map((d,i)=>{
          const center=left+span*(i+.5);
          const activeBar=d.key===hovered;
          return <g key={d.key} role="button" tabIndex={0} aria-label={d.label+': '+exact(d.value)+'. '+hint} onClick={()=>onSelect(d.key)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(d.key)}}} onMouseEnter={()=>setHovered(d.key)} onMouseLeave={()=>setHovered(null)} onFocus={()=>setHovered(d.key)} onBlur={()=>setHovered(null)} className="cursor-pointer">
            <title>{d.label}: {exact(d.value)}</title>
            <rect x={left+i*span+1} y={top} width={Math.max(0,span-2)} height={bottom-top} rx="4" fill={activeBar?'#ecfdf5':'transparent'}/>
            <rect x={center-barWidth/2} y={y(d.value)} width={barWidth} height={Math.max(0,bottom-y(d.value))} rx="4" fill={activeBar?'#047857':'#059669'}/>
            <text x={center} y={bottom+20} textAnchor="middle" fill="#64748b" fontSize={data.length>24?10:11}>{d.label}</text>
          </g>;
        })}
      </svg>
    </div>
  </div>;
}
function Tile({title,value}:{title:string;value:string}) {
  return <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 min-w-0"><p className="text-[10px] font-bold tracking-wide uppercase text-slate-500">{title}</p><p className="mt-2 text-xl font-extrabold tabular-nums text-slate-900 break-words">{value}</p></div>;
}

export const HistoricalAnalytics: React.FC = () => {
  const { selectedOrg,setSelectedOrg,adminSettings }=useStore();
  const [rows,setRows]=useState<MockTransaction[]>([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');
  const [refresh,setRefresh]=useState(0);
  const [product,setProduct]=useState('');
  const [area,setArea]=useState('');
  const [status,setStatus]=useState('');
  const [from,setFrom]=useState('2022-01-01');
  const [to,setTo]=useState('2026-12-31');
  const [path,setPath]=useState<string[]>([]);
  const [mode,setMode]=useState<MetricMode>('revenue');
  const [expanded,setExpanded]=useState<string|null>(null);
  const [year,quarter,month,day]=path;
  const fmt=(n:number)=>formatCurrency(n,adminSettings.currency);
  const compact=(n:number)=> mode==='orders'?formatNumber(n):new Intl.NumberFormat('en-PH',{style:'currency',currency:adminSettings.currency,notation:'compact',maximumFractionDigits:1}).format(adminSettings.currency==='USD'?n/56:n);
  const exact=(n:number)=>mode==='orders'?formatNumber(n)+' transactions':fmt(n);
  useEffect(()=>{let active=true;setLoading(true);setError('');fetchMockTransactions().then(data=>{if(!active)return;setRows(data);if(!data.length)setError('No historical transactions were returned. Verify administrator access.');}).catch(e=>{if(active){setError(String(e.message??e));setRows([]);}}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[refresh]);
  useEffect(()=>{setPath([]);setExpanded(null);},[product,area,status,from,to,selectedOrg]);
  const availableProducts=useMemo(()=>[...new Set(rows.filter(r=>selectedOrg==='all'||r.organization===selectedOrg).map(r=>r.product_label))].sort(),[rows,selectedOrg]);
  const areas=useMemo(()=>[...new Set(rows.map(r=>r.demo_area))].sort(),[rows]);
  const filtered=useMemo(()=>rows.filter(r=>
    (selectedOrg==='all'||r.organization===selectedOrg)&&(!product||r.product_label===product)&&(!area||r.demo_area===area)&&(!status||r.status===status)&&(!from||r.transaction_date>=from)&&(!to||r.transaction_date<=to)
  ),[rows,selectedOrg,product,area,status,from,to]);
  const scope=useMemo(()=>filtered.filter(r=>(!year||r.transaction_date.startsWith(year))&&(!quarter||quarterOf(r.transaction_date)===quarter)&&(!month||r.transaction_date.slice(5,7)===month)&&(!day||r.transaction_date===day)),[filtered,year,quarter,month,day]);
  const bucketKeys=useMemo(()=>{
    if(!year)return [2022,2023,2024,2025,2026].map(y=>({key:String(y),label:String(y)}));
    if(!quarter)return ['Q1','Q2','Q3','Q4'].map(q=>({key:q,label:q}));
    if(!month){const offset=(Number(quarter.slice(1))-1)*3;return [offset,offset+1,offset+2].map(m=>({key:String(m+1).padStart(2,'0'),label:monthNames[m].slice(0,3)}));}
    if(!day){const last=new Date(Date.UTC(Number(year),Number(month),0)).getUTCDate();return Array.from({length:last},(_,i)=>({key:year+'-'+month+'-'+String(i+1).padStart(2,'0'),label:String(i+1)}));}
    return [];
  },[year,quarter,month,day]);
  const chartData=useMemo(()=>{
    const grouped=new Map<string,number>();
    scope.forEach(r=>{const key=!year?r.transaction_date.slice(0,4):!quarter?quarterOf(r.transaction_date):!month?r.transaction_date.slice(5,7):r.transaction_date;grouped.set(key,(grouped.get(key)??0)+(mode==='orders'?1:r.status==='Completed'?r.amount:0));});
    return bucketKeys.map(b=>({...b,value:grouped.get(b.key)??0}));
  },[scope,bucketKeys,year,quarter,month,mode]);
  const descend=(key:string)=>{setPath(p=>[...p,key]);setExpanded(null);};
  const up=(length:number)=>{setPath(p=>p.slice(0,length));setExpanded(null);};
  const title=(!year?'Annual':!quarter?'Quarterly':!month?'Monthly':'Daily')+' '+(mode==='revenue'?'Revenue':'Transactions')+(!year?'':!quarter?' · '+year:!month?' · '+quarter+' '+year:' · '+monthNames[Number(month)-1]+' '+year);
  const hint=!year?'Select a year to explore quarters.':!quarter?'Select a quarter to explore months.':!month?'Select a month to explore days.':'Select a day to view transactions.';
  const exportCsv=()=>exportToCsv('velotech-historical-'+(path.join('-')||'all')+'.csv',['Source','Transaction ID','Date','Customer ID','Customer name','Mock area','Organization','Product','Quantity','Payment','Status','Transaction amount (PHP)','Recognized revenue (PHP)'],scope.map(r=>['Mock / synthetic',csvSafe(r.id),r.transaction_date,csvSafe(r.customer_code),csvSafe(r.customer_label),csvSafe(r.demo_area),r.organization,csvSafe(r.product_label),r.quantity,r.payment_method,r.status,r.amount,r.status==='Completed'?r.amount:0]));
  return <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
    <header className="flex flex-wrap justify-between gap-3 items-end">
      <div><div className="flex flex-wrap items-center gap-2"><h2 className="font-bold text-lg text-slate-900">Historical Sales Explorer</h2><span className="rounded-md bg-amber-50 px-2 py-1 text-[10px] font-semibold uppercase text-amber-800">Mock data · Read-only</span></div><p className="mt-1 text-sm text-slate-500">Explore synthetic VeloTech transactions from 2022–2026. Select a bar to drill down.</p></div>
      <div className="flex gap-2 flex-wrap"><button disabled={loading} onClick={()=>setRefresh(v=>v+1)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold flex items-center gap-2"><RefreshCw size={15}/>{loading?'Loading…':'Refresh'}</button><button disabled={loading||!!error} onClick={exportCsv} className="rounded-lg bg-emerald-700 px-3.5 py-2 text-sm text-white font-semibold flex items-center gap-2 disabled:opacity-50"><Download size={15}/> Export Historical CSV</button></div>
    </header>
    {error&&<p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3"><Tile title="Recognized revenue" value={loading?'—':fmt(revenue(scope))}/><Tile title="Transactions" value={loading?'—':formatNumber(scope.length)}/><Tile title="Unique customers" value={loading?'—':formatNumber(new Set(scope.map(r=>r.customer_code)).size)}/><Tile title="Units sold" value={loading?'—':formatNumber(sold(scope))}/></div>
    <div className="grid grid-cols-2 xl:grid-cols-6 gap-3">
      <label className="text-xs font-semibold text-slate-600">Product<select className={selectClass} value={product} onChange={e=>setProduct(e.target.value)}><option value="">All products</option>{availableProducts.map(p=><option key={p}>{p}</option>)}</select></label>
      <label className="text-xs font-semibold text-slate-600">Province / area<select className={selectClass} value={area} onChange={e=>setArea(e.target.value)}><option value="">All mock areas</option>{areas.map(a=><option key={a}>{a}</option>)}</select></label>
      <label className="text-xs font-semibold text-slate-600">Organization<select className={selectClass} value={selectedOrg} onChange={e=>{setProduct('');setSelectedOrg(e.target.value as OrganizationId|'all')}}><option value="all">All organizations</option>{ORGANIZATIONS.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select></label>
      <label className="text-xs font-semibold text-slate-600">Status<select className={selectClass} value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option><option>Completed</option><option>Cancelled</option></select></label>
      <label className="text-xs font-semibold text-slate-600">From<input className={selectClass} type="date" min="2022-01-01" max={to||'2026-12-31'} value={from} onChange={e=>setFrom(e.target.value)}/></label>
      <label className="text-xs font-semibold text-slate-600">To<input className={selectClass} type="date" min={from||'2022-01-01'} max="2026-12-31" value={to} onChange={e=>setTo(e.target.value)}/></label>
    </div>
    <div className="flex flex-wrap items-center gap-3 justify-between">
      <nav aria-label="Historical drill-down" className="flex flex-wrap items-center gap-1.5 text-sm">
        <button className="font-semibold text-emerald-700 hover:underline" onClick={()=>up(0)}>All Years</button>
        {path.map((key,i)=><React.Fragment key={i}><ChevronRight size={14} className="text-slate-400"/><button className="font-semibold text-emerald-700 hover:underline" aria-current={i===path.length-1?'page':undefined} onClick={()=>up(i+1)}>{i===2?monthNames[Number(key)-1]:i===3?dateLabel(key):key}</button></React.Fragment>)}
      </nav>
      <div className="flex rounded-lg bg-slate-100 p-1" aria-label="Chart measure">{(['revenue','orders'] as const).map(m=><button key={m} aria-pressed={mode===m} className={'rounded-md px-3 py-1.5 text-xs font-semibold '+(mode===m?'bg-white text-emerald-800 shadow-xs':'text-slate-500')} onClick={()=>setMode(m)}>{m==='revenue'?'Revenue':'Orders'}</button>)}</div>
    </div>
    {!day ? <div className="rounded-xl border border-slate-200 p-3 sm:p-4"><h3 className="font-bold text-slate-900">{title}</h3>{loading?<p className="py-20 text-center text-sm text-slate-500">Loading historical data…</p>:<HistoricalBars key={path.join('-')+'-'+mode} data={chartData} mode={mode} compact={compact} exact={exact} onSelect={descend} hint={hint}/>}</div> :
      <div className="rounded-xl border border-slate-200 p-3 sm:p-4">
        <div className="flex flex-wrap justify-between gap-2 items-center mb-3"><div><h3 className="font-bold">Transactions on {dateLabel(day)}</h3><p className="text-xs text-slate-500">{formatNumber(scope.length)} mock transactions · View details for each record.</p></div><button className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold" onClick={()=>up(3)}>Back to days</button></div>
        <div className="overflow-x-auto"><table className="w-full text-left text-xs sm:text-sm"><thead className="bg-slate-50 text-slate-500"><tr>{['Transaction ID','Customer','Mock area','Status','Product','Quantity','Total','Details'].map(h=><th className="px-3 py-2 whitespace-nowrap" key={h}>{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{scope.map(r=><React.Fragment key={r.id}><tr><td className="px-3 py-3 text-emerald-700 font-mono font-semibold">{r.id}</td><td className="px-3 py-3 font-medium">{r.customer_label}<span className="block text-[10px] text-slate-500">{r.customer_code}</span></td><td className="px-3 py-3">{r.demo_area}</td><td className="px-3 py-3">{r.status}</td><td className="px-3 py-3">{r.product_label}</td><td className="px-3 py-3">{r.quantity}</td><td className="px-3 py-3 whitespace-nowrap font-semibold">{fmt(r.amount)}</td><td className="px-3 py-3"><button aria-expanded={expanded===r.id} onClick={()=>setExpanded(v=>v===r.id?null:r.id)} className="rounded-lg border px-3 py-1.5 text-xs font-semibold hover:border-emerald-400">{expanded===r.id?'Hide':'View'}</button></td></tr>{expanded===r.id&&<tr><td colSpan={8} className="p-3 bg-slate-50"><dl className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3 text-xs">{[['Source','Mock (synthetic)'],['Customer',r.customer_label],['Mock area',r.demo_area],['Product',r.product_label],['Quantity',formatNumber(r.quantity)],['Payment method',r.payment_method],['Status',r.status],['Recognized revenue',fmt(r.status==='Completed'?r.amount:0)],['Transaction total',fmt(r.amount)]].map(([label,value])=><div className="rounded-lg border border-slate-200 bg-white p-3" key={label}><dt className="text-slate-500">{label}</dt><dd className="font-semibold mt-1">{value}</dd></div>)}</dl></td></tr>}</React.Fragment>)}</tbody></table>{!scope.length&&<p className="py-8 text-center text-sm text-slate-500">No matching transactions on this day.</p>}</div>
      </div>}
    <p className="text-xs text-slate-500">Historical records and areas are synthetic. Revenue and units sold exclude cancellations; nothing here modifies live transactions, customer accounts or inventory.</p>
  </section>;
};
