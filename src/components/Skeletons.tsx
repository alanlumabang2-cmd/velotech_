import React from 'react';
import { ScreenId } from '../types';

const ShimmerBlock: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`skeleton-shimmer rounded-xl ${className}`} />
);

export const CustomerHomeSkeleton: React.FC = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8 animate-fade-in">
    {/* Hero Skeleton */}
    <div className="rounded-3xl bg-slate-900/90 p-6 sm:p-10 grid lg:grid-cols-12 gap-8 items-center">
      <div className="lg:col-span-7 space-y-4">
        <ShimmerBlock className="h-6 w-56 opacity-25" />
        <ShimmerBlock className="h-11 w-4/5 opacity-25" />
        <ShimmerBlock className="h-4 w-full opacity-20" />
        <ShimmerBlock className="h-4 w-3/4 opacity-20" />
        <div className="flex gap-3 pt-2">
          <ShimmerBlock className="h-10 w-44 opacity-30" />
          <ShimmerBlock className="h-10 w-40 opacity-20" />
        </div>
      </div>
      <div className="lg:col-span-5 grid grid-cols-2 gap-3">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="rounded-2xl bg-white/10 p-2 space-y-2">
            <ShimmerBlock className="h-28 w-full opacity-20" />
            <ShimmerBlock className="h-3 w-24 opacity-25" />
          </div>
        ))}
      </div>
    </div>

    {/* Org Cards Skeleton */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <div className="flex justify-between">
            <ShimmerBlock className="w-9 h-9" />
            <ShimmerBlock className="w-16 h-5 rounded-full" />
          </div>
          <ShimmerBlock className="h-4 w-36" />
          <ShimmerBlock className="h-3 w-48" />
        </div>
      ))}
    </div>

    {/* Filter Bar Skeleton */}
    <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row gap-3">
      <ShimmerBlock className="h-10 flex-1" />
      <div className="grid grid-cols-3 gap-2.5 lg:w-[440px]">
        <ShimmerBlock className="h-10" />
        <ShimmerBlock className="h-10" />
        <ShimmerBlock className="h-10" />
      </div>
    </div>

    {/* Product Grid Skeleton */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
        <div key={n} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <ShimmerBlock className="h-48 w-full rounded-none" />
          <div className="p-4 space-y-2.5">
            <ShimmerBlock className="h-3 w-28" />
            <ShimmerBlock className="h-4 w-full" />
            <ShimmerBlock className="h-3 w-24" />
            <ShimmerBlock className="h-6 w-32 mt-2" />
            <div className="grid grid-cols-2 gap-2 pt-2">
              <ShimmerBlock className="h-9" />
              <ShimmerBlock className="h-9" />
            </div>
          </div>
        </div>
      ))}
    </div>
  </div>
);

export const ProductDetailsSkeleton: React.FC = () => (
  <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8 animate-fade-in">
    <ShimmerBlock className="h-5 w-48" />
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 grid lg:grid-cols-12 gap-8">
      <ShimmerBlock className="lg:col-span-6 h-[380px] rounded-2xl" />
      <div className="lg:col-span-6 space-y-4">
        <div className="flex gap-2">
          <ShimmerBlock className="h-6 w-32 rounded-full" />
          <ShimmerBlock className="h-6 w-36 rounded-full" />
        </div>
        <ShimmerBlock className="h-4 w-44" />
        <ShimmerBlock className="h-9 w-4/5" />
        <ShimmerBlock className="h-9 w-40" />
        <ShimmerBlock className="h-16 w-full" />
        <div className="flex gap-2 pt-2">
          <ShimmerBlock className="h-9 w-20" />
          <ShimmerBlock className="h-9 w-20" />
          <ShimmerBlock className="h-9 w-20" />
        </div>
        <div className="flex gap-3 pt-4">
          <ShimmerBlock className="h-12 w-28" />
          <ShimmerBlock className="h-12 flex-1" />
          <ShimmerBlock className="h-12 flex-1" />
        </div>
      </div>
    </div>
  </div>
);

export const DashboardSkeleton: React.FC = () => (
  <div className="space-y-6 animate-fade-in">
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2">
        <ShimmerBlock className="h-8 w-80" />
        <ShimmerBlock className="h-4 w-64" />
      </div>
      <div className="flex gap-2">
        <ShimmerBlock className="h-9 w-36" />
        <ShimmerBlock className="h-9 w-36" />
      </div>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <div key={n} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
          <ShimmerBlock className="w-9 h-9" />
          <ShimmerBlock className="h-6 w-24" />
          <ShimmerBlock className="h-3.5 w-28" />
          <ShimmerBlock className="h-3 w-20" />
        </div>
      ))}
    </div>

    <div className="grid lg:grid-cols-12 gap-5">
      <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <ShimmerBlock className="h-5 w-56" />
        <div className="grid sm:grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <ShimmerBlock key={n} className="h-24 rounded-2xl" />
          ))}
        </div>
      </div>
      <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <ShimmerBlock className="h-5 w-48" />
        {[1, 2, 3, 4, 5].map((n) => (
          <div key={n} className="flex items-center gap-3 py-1">
            <ShimmerBlock className="w-11 h-11" />
            <div className="flex-1 space-y-1.5">
              <ShimmerBlock className="h-4 w-48" />
              <ShimmerBlock className="h-3 w-32" />
            </div>
            <ShimmerBlock className="h-5 w-20" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

export const TablePageSkeleton: React.FC = () => (
  <div className="space-y-5 animate-fade-in">
    <div className="flex justify-between items-center">
      <div className="space-y-2">
        <ShimmerBlock className="h-7 w-64" />
        <ShimmerBlock className="h-3.5 w-80" />
      </div>
      <ShimmerBlock className="h-9 w-32" />
    </div>
    <div className="bg-white rounded-2xl border border-slate-200 p-4 flex gap-3">
      <ShimmerBlock className="h-10 flex-1" />
      <ShimmerBlock className="h-10 w-36" />
      <ShimmerBlock className="h-10 w-36" />
    </div>
    <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
      {[1, 2, 3, 4, 5, 6, 7].map((n) => (
        <div key={n} className="flex items-center gap-4 py-2 border-b border-slate-100 last:border-0">
          <ShimmerBlock className="w-10 h-10 shrink-0" />
          <ShimmerBlock className="h-4 flex-1" />
          <ShimmerBlock className="h-4 w-28" />
          <ShimmerBlock className="h-4 w-24" />
          <ShimmerBlock className="h-6 w-20 rounded-full" />
        </div>
      ))}
    </div>
  </div>
);

export const ScreenSkeleton: React.FC<{ screen: ScreenId }> = ({ screen }) => {
  if (screen === 'customer-home') return <CustomerHomeSkeleton />;
  if (screen === 'product-details') return <ProductDetailsSkeleton />;
  if (screen === 'admin-dashboard') return <DashboardSkeleton />;
  return <TablePageSkeleton />;
};
