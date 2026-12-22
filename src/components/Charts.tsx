import React, { useId, useState } from 'react';
import { formatCurrency } from '../utils/format';

export interface BarDatum {
  key?: string;
  label: string;
  value: number;
  secondaryValue?: number;
  color?: string;
}

interface BarChartProps {
  data: BarDatum[];
  height?: number;
  currency?: 'USD' | 'PHP';
  isCurrency?: boolean;
  primaryColor?: string;
  secondaryColor?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  onSelect?: (datum: BarDatum) => void;
}

export const InteractiveBarChart: React.FC<BarChartProps> = ({
  data,
  height = 240,
  currency = 'PHP',
  isCurrency = true,
  primaryColor = '#00a381',
  secondaryColor = '#3b82f6',
  primaryLabel = 'Sales',
  secondaryLabel = 'Target',
  onSelect,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(
    1,
    ...data.map((d) => Math.max(d.value, d.secondaryValue ?? 0))
  );

  const fmt = (v: number) => (isCurrency ? formatCurrency(v, currency) : v.toLocaleString());
  if (!data.length) return <p className="py-16 text-center text-sm text-slate-500">No matching records.</p>;

  return (
    <div className="w-full">
      <div className="relative flex items-end gap-2 sm:gap-3 pt-8 pb-2" style={{ height }}>
        {/* Horizontal grid lines */}
        <div className="absolute inset-x-0 top-8 bottom-7 flex flex-col justify-between pointer-events-none">
          {[1, 0.75, 0.5, 0.25, 0].map((tick, i) => (
            <div key={i} className="flex items-center w-full">
              <span className="text-[10px] text-slate-400 w-14 text-right pr-2 shrink-0 hidden sm:inline">
                {isCurrency
                  ? (() => {
                      const raw = currency === 'USD' ? (maxVal * tick) / 56 : maxVal * tick;
                      const sym = currency === 'PHP' ? '₱' : '$';
                      if (raw >= 1000000) return `${sym}${(raw / 1000000).toFixed(1)}M`;
                      if (raw >= 1000) return `${sym}${Math.round(raw / 1000)}k`;
                      return `${sym}${Math.round(raw)}`;
                    })()
                  : Math.round(maxVal * tick)}
              </span>
              <div className="flex-1 border-b border-dashed border-slate-200" />
            </div>
          ))}
        </div>

        <div className="relative z-10 flex-1 sm:pl-14 h-full flex items-end justify-around gap-1.5 sm:gap-3">
          {data.map((item, idx) => {
            const pct = Math.max(onSelect ? 0 : 4, (item.value / maxVal) * 100);
            const secPct =
              item.secondaryValue !== undefined
                ? Math.max(onSelect ? 0 : 4, (item.secondaryValue / maxVal) * 100)
                : null;
            const isHovered = hoveredIdx === idx;
            return (
              <div
                key={item.key ?? item.label}
                className="flex-1 min-w-0 flex flex-col items-center h-full justify-end group relative cursor-pointer rounded outline-emerald-600"
                role={onSelect ? 'button' : undefined}
                tabIndex={onSelect ? 0 : undefined}
                aria-label={onSelect ? item.label + ': ' + primaryLabel + ' ' + fmt(item.value) + (item.secondaryValue !== undefined ? ', ' + secondaryLabel + ' ' + fmt(item.secondaryValue) : '') + '. View transactions' : undefined}
                onClick={onSelect ? () => onSelect(item) : undefined}
                onKeyDown={onSelect ? e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(item); } } : undefined}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                {isHovered && (
                  <div className="absolute -top-7 left-1/2 -translate-x-1/2 z-20 bg-slate-900 text-white text-[11px] font-medium px-2.5 py-1 rounded-lg shadow-lg whitespace-nowrap pointer-events-none">
                    <div>
                      {primaryLabel}: {fmt(item.value)}
                    </div>
                    {item.secondaryValue !== undefined && (
                      <div className="text-slate-300">
                        {secondaryLabel}: {fmt(item.secondaryValue)}
                      </div>
                    )}
                  </div>
                )}
                <div className="w-full flex-1 flex items-end justify-center gap-1 pb-1">
                  <div
                    className="w-full max-w-[28px] rounded-t-md transition-all duration-300"
                    style={{
                      height: `${pct}%`,
                      backgroundColor: item.color || primaryColor,
                      opacity: hoveredIdx === null || isHovered ? 1 : 0.6,
                    }}
                  />
                  {secPct !== null && (
                    <div
                      className="w-full max-w-[20px] rounded-t-md transition-all duration-300"
                      style={{
                        height: `${secPct}%`,
                        backgroundColor: secondaryColor,
                        opacity: hoveredIdx === null || isHovered ? 0.85 : 0.45,
                      }}
                    />
                  )}
                </div>
                <span className={'text-[11px] font-medium text-slate-500 max-w-full pt-1 '+(onSelect?'text-center break-words leading-tight':'truncate')}>
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export interface LineDatum {
  label: string;
  value: number;
}

export const InteractiveAreaChart: React.FC<{
  data: LineDatum[];
  height?: number;
  color?: string;
  currency?: 'USD' | 'PHP';
  isCurrency?: boolean;
  onSelect?: (datum: LineDatum) => void;
}> = ({ data, height = 220, color = '#00a381', currency = 'PHP', isCurrency = true, onSelect }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const gradientId = useId();
  if (data.length === 0) return <p className="py-16 text-center text-sm text-slate-500">No matching records.</p>;

  const width = 640;
  const padX = 76;
  const rightPad = 24;
  const padY = 24;
  const innerW = width - padX - rightPad;
  const innerH = height - padY * 2;
  const peak = Math.max(1, ...data.map((d) => d.value));
  const magnitude = 10 ** Math.floor(Math.log10(peak / 4));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * magnitude).find((n) => n * 4 >= peak) ?? magnitude * 10;
  const maxVal = step * 4;
  const labelEvery = Math.max(1, Math.ceil(data.length / 6));
  const yearOf = (label: string) => label.match(/\b20\d{2}\b/)?.[0];
  const yearOnly = data.length > 24 && data.every((d) => Boolean(yearOf(d.label)));
  const axisFormat = (value: number) => {
    const amount = isCurrency && currency === 'USD' ? value / 56 : value;
    const prefix = isCurrency ? (currency === 'PHP' ? '₱' : String.fromCharCode(36)) : '';
    return prefix + new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(amount);
  };

  const pts = data.map((d, i) => {
    const x = padX + (data.length === 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
    const y = padY + innerH - (d.value / maxVal) * innerH;
    return { x, y, ...d };
  });

  const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${pts[pts.length - 1].x} ${padY + innerH} L ${pts[0].x} ${padY + innerH} Z`;

  return (
    <div className="relative w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible" role={onSelect?'group':undefined} aria-label={onSelect?'Monthly revenue. Select a month to inspect transactions.':undefined}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
          const y = padY + innerH * (1 - t);
          return (
            <g key={idx}>
            <text x={padX - 8} y={y + 4} textAnchor="end" className="fill-slate-500 text-[11px]">{axisFormat(maxVal * t)}</text>
            <line
              x1={padX}
              x2={width - rightPad}
              y1={y}
              y2={y}
              stroke="#e2e8f0"
              strokeDasharray="4 4"
            />
            </g>
          );
        })}

        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path d={linePath} fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {pts.map((p, idx) => (
          <g
            key={p.label}
            className="cursor-pointer outline-emerald-600"
            role={onSelect?'button':undefined}
            tabIndex={onSelect?0:undefined}
            aria-label={onSelect?p.label+': '+(isCurrency?formatCurrency(p.value,currency):p.value.toLocaleString())+'. View transactions':undefined}
            onClick={onSelect?()=>onSelect(p):undefined}
            onKeyDown={onSelect?e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onSelect(p);}}:undefined}
            onFocus={()=>setHoverIdx(idx)}
            onBlur={()=>setHoverIdx(null)}
            onMouseEnter={() => setHoverIdx(idx)}
            onMouseLeave={() => setHoverIdx(null)}
          >
            {onSelect&&<rect x={p.x-(data.length===1?innerW/2:innerW/(data.length-1)/2)} y={padY-8} width={data.length===1?innerW:innerW/(data.length-1)} height={innerH+16} fill="transparent"/>}
            <circle cx={p.x} cy={p.y} r={hoverIdx === idx ? 5 : data.length > 24 ? 2 : 4} fill="#fff" stroke={color} strokeWidth="2.5" />
            {(yearOnly ? idx === 0 || yearOf(p.label) !== yearOf(pts[idx - 1].label) : idx % labelEvery === 0) && <text
              x={p.x}
              y={height - 4}
              textAnchor="middle"
              className="fill-slate-500 text-[11px] font-medium"
            >
              {yearOnly ? yearOf(p.label) : p.label}
            </text>}
          </g>
        ))}

        {hoverIdx !== null && pts[hoverIdx] && (
          <g pointerEvents="none" transform={`translate(${Math.min(width - 200, Math.max(0, pts[hoverIdx].x - 95))}, ${Math.max(4, pts[hoverIdx].y - 42)})`}>
            <rect width="195" height="32" rx="8" fill="#0f172a" />
            <text x="97.5" y="20" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="600">
              {pts[hoverIdx].label}:{' '}
              {isCurrency
                ? formatCurrency(pts[hoverIdx].value, currency)
                : pts[hoverIdx].value.toLocaleString()}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
};

export interface DonutSlice {
  label: string;
  value: number;
  color: string;
}

export const InteractiveDonutChart: React.FC<{
  slices: DonutSlice[];
  currency?: 'USD' | 'PHP';
  isCurrency?: boolean;
}> = ({ slices, currency = 'PHP', isCurrency = true }) => {
  const [active, setActive] = useState<number | null>(null);
  const total = slices.reduce((s, d) => s + d.value, 0) || 1;
  const size = 180;
  const r = 64;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative shrink-0">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          {slices.map((s, idx) => {
            const len = (s.value / total) * c;
            const dashArray = `${len} ${c - len}`;
            const dashOffset = -offset;
            offset += len;
            return (
              <circle
                key={s.label}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={active === idx ? 26 : 22}
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                className="transition-all duration-200 cursor-pointer"
                onMouseEnter={() => setActive(idx)}
                onMouseLeave={() => setActive(null)}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
          <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">
            {active !== null ? slices[active].label.split(' ')[0] : 'Total'}
          </span>
          <span className="text-sm font-bold text-slate-900">
            {active !== null
              ? isCurrency
                ? formatCurrency(slices[active].value, currency)
                : slices[active].value.toLocaleString()
              : isCurrency
              ? formatCurrency(total, currency)
              : total.toLocaleString()}
          </span>
        </div>
      </div>
      <div className="flex-1 w-full space-y-2.5">
        {slices.map((s, idx) => {
          const pct = ((s.value / total) * 100).toFixed(1);
          return (
            <div
              key={s.label}
              onMouseEnter={() => setActive(idx)}
              onMouseLeave={() => setActive(null)}
              className={`flex items-center justify-between text-xs p-2 rounded-lg transition cursor-pointer ${
                active === idx ? 'bg-slate-100' : 'hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                <span className="font-medium text-slate-700 truncate">{s.label}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                <span className="font-semibold text-slate-900">
                  {isCurrency ? formatCurrency(s.value, currency) : s.value.toLocaleString()}
                </span>
                <span className="text-slate-400 w-10 text-right">{pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
