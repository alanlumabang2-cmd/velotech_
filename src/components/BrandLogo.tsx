import React from 'react';

interface BrandLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'dark',
  size = 'md',
  subtitle,
}) => {
  const dims = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';
  const titleSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';
  const textColor = variant === 'light' ? 'text-white' : 'text-slate-900';
  const subColor = variant === 'light' ? 'text-slate-300' : 'text-slate-500';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={`${dims} rounded-xl bg-white border border-slate-200/80 overflow-hidden flex items-center justify-center shadow-xs shrink-0`}
      >
        <img
          src="/images/logo.jpg"
          alt="VeloTech Logo"
          className="w-full h-full object-contain p-0.5"
        />
      </div>
      <div className="leading-tight">
        <div className={`font-display font-extrabold tracking-tight ${titleSize} ${textColor}`}>
          Velo<span className="text-emerald-500">Tech</span>
        </div>
        {subtitle && (
          <div className={`text-[11px] font-medium ${subColor}`}>{subtitle}</div>
        )}
      </div>
    </div>
  );
};
