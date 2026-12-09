import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Filter,
  Search,
  ShoppingCart,
  SlidersHorizontal,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ORG_MAP, ORGANIZATIONS } from '../../data/organizations';
import { OrganizationId, Product } from '../../types';
import { formatCurrency } from '../../utils/format';

export const CustomerHome: React.FC = () => {
  const {
    products,
    selectedOrg,
    setSelectedOrg,
    adminSettings,
    addToCart,
    buyNow,
    setSelectedProductId,
    setScreen,
  } = useStore();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedBrand, setSelectedBrand] = useState<string>('all');
  const [priceRange, setPriceRange] = useState<'all' | 'under-5000' | '5000-25000' | '25000-80000' | 'over-80000'>('all');
  const [page, setPage] = useState(1);
  const [showAll, setShowAll] = useState(false);
  const PAGE_SIZE = 8;

  const activeProducts = useMemo(
    () => products.filter((p) => p.status === 'Active'),
    [products]
  );

  const availableCategories = useMemo(() => {
    if (selectedOrg === 'all') {
      return ORGANIZATIONS.flatMap((o) => o.categories);
    }
    return ORG_MAP[selectedOrg].categories;
  }, [selectedOrg]);

  const availableBrands = useMemo(() => {
    const set = new Set<string>();
    activeProducts.forEach((p) => {
      if (selectedOrg === 'all' || p.organization === selectedOrg) {
        set.add(p.brand);
      }
    });
    return Array.from(set).sort();
  }, [activeProducts, selectedOrg]);

  const filteredProducts = useMemo(() => {
    return activeProducts.filter((p) => {
      if (selectedOrg !== 'all' && p.organization !== selectedOrg) return false;
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;
      if (priceRange === 'under-5000' && p.price >= 5000) return false;
      if (priceRange === '5000-25000' && (p.price < 5000 || p.price > 25000)) return false;
      if (priceRange === '25000-80000' && (p.price <= 25000 || p.price > 80000)) return false;
      if (priceRange === 'over-80000' && p.price <= 80000) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.model.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeProducts, selectedOrg, selectedCategory, selectedBrand, priceRange, search]);

  useEffect(() => {
    setPage(1);
  }, [selectedOrg, selectedCategory, selectedBrand, priceRange, search]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const displayedProducts = useMemo(() => {
    if (showAll) return filteredProducts;
    const start = (page - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, page, showAll]);

  const handleSelectOrg = (org: OrganizationId | 'all') => {
    setSelectedOrg(org);
    setSelectedCategory('all');
    setSelectedBrand('all');
  };

  const handleBuyNow = (p: Product) => {
    buyNow(p.id, 1);
  };

  const openDetails = (p: Product) => {
    setSelectedProductId(p.id);
    setScreen('product-details');
  };

  const orgIcon = (id: OrganizationId, active: boolean) => {
    const cls = `w-5 h-5 ${active ? 'text-white' : ''}`;
    if (id === 'mountain-bikes') {
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={cls}>
          <path d="M3 18l5.5-9.5L13 15l3.5-5L21 18H3z" />
          <path d="M8.5 8.5l2.2 3.2" />
        </svg>
      );
    }
    if (id === 'bmx-bikes') {
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={cls}>
          <circle cx="6.5" cy="15.5" r="3.5" />
          <circle cx="17.5" cy="15.5" r="3.5" />
          <path d="M6.5 15.5L10.5 9h4l3 6.5M10.5 9L8.5 6.5M14.5 9l1-2.5h2" />
        </svg>
      );
    }
    if (id === 'bike-parts') {
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={cls}>
          <circle cx="12" cy="12" r="3" />
          <circle cx="12" cy="12" r="7.5" strokeDasharray="2.5 2.5" />
          <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={cls}>
        <path d="M4 14a8 8 0 0 1 16 0l2 1.5-4 1.5H6l-2-3z" />
        <path d="M9 9.5l2 2.5M14 9l1.5 2.5" />
      </svg>
    );
  };

  const orgIconTheme = (id: OrganizationId, active: boolean) => {
    if (active) {
      if (id === 'mountain-bikes') return 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/30';
      if (id === 'bmx-bikes') return 'bg-orange-500 text-white shadow-sm shadow-orange-500/30';
      if (id === 'bike-parts') return 'bg-blue-600 text-white shadow-sm shadow-blue-600/30';
      return 'bg-violet-600 text-white shadow-sm shadow-violet-600/30';
    }
    if (id === 'mountain-bikes') return 'bg-emerald-50/80 text-emerald-700 ring-1 ring-inset ring-emerald-200/70';
    if (id === 'bmx-bikes') return 'bg-orange-50/80 text-orange-600 ring-1 ring-inset ring-orange-200/70';
    if (id === 'bike-parts') return 'bg-blue-50/80 text-blue-600 ring-1 ring-inset ring-blue-200/70';
    return 'bg-violet-50/80 text-violet-600 ring-1 ring-inset ring-violet-200/70';
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white p-6 sm:p-10 shadow-xl">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
              Ride Further with <span className="text-emerald-400">VeloTech</span>
            </h1>
            <p className="text-slate-300 text-sm sm:text-base max-w-xl">
              Explore championship Mountain Bikes, street & race BMX rigs, precision Shimano & SRAM components, and protective cycling apparel—all synced in real time across our four product organizations.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                onClick={() => handleSelectOrg('mountain-bikes')}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm inline-flex items-center gap-2 transition cursor-pointer"
              >
                Shop Mountain Bikes <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleSelectOrg('all')}
                className="px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition cursor-pointer"
              >
                Browse All {activeProducts.length} Products
              </button>
            </div>
          </div>
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="rounded-2xl overflow-hidden bg-[#f6f6f4] p-2.5 shadow-lg">
              <img src="/images/mtb-fullsus.jpg" alt="Enduro MTB" className="w-full h-28 sm:h-32 object-contain mix-blend-multiply" />
              <div className="text-[11px] font-bold text-slate-800 px-1 pt-1 truncate">Mountain Bikes</div>
            </div>
            <div className="rounded-2xl overflow-hidden bg-[#f6f6f4] p-2.5 shadow-lg">
              <img src="/images/bmx-freestyle.jpg" alt="Freestyle BMX" className="w-full h-28 sm:h-32 object-contain mix-blend-multiply" />
              <div className="text-[11px] font-bold text-slate-800 px-1 pt-1 truncate">BMX Bikes</div>
            </div>
            <div className="rounded-2xl overflow-hidden bg-[#f6f6f4] p-2.5 shadow-lg">
              <img src="/images/parts-fork-brakes.jpg" alt="Bike Parts" className="w-full h-28 sm:h-32 object-contain mix-blend-multiply" />
              <div className="text-[11px] font-bold text-slate-800 px-1 pt-1 truncate">Parts & Components</div>
            </div>
            <div className="rounded-2xl overflow-hidden bg-[#f6f6f4] p-2.5 shadow-lg">
              <img src="/images/acc-helmet-gear.jpg" alt="Cycling Accessories" className="w-full h-28 sm:h-32 object-contain mix-blend-multiply" />
              <div className="text-[11px] font-bold text-slate-800 px-1 pt-1 truncate">Accessories & Apparel</div>
            </div>
          </div>
        </div>
      </section>

      {/* Four Product Organizations Selector */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">Shop by Product Organization</h2>
          {selectedOrg !== 'all' && (
            <button
              onClick={() => handleSelectOrg('all')}
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 cursor-pointer"
            >
              Show All Organizations
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {ORGANIZATIONS.map((org) => {
            const isActive = selectedOrg === org.id;
            return (
              <button
                key={org.id}
                onClick={() => handleSelectOrg(isActive ? 'all' : org.id)}
                className={`text-left p-4 rounded-2xl border transition-all duration-200 cursor-pointer group ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                    : 'bg-white text-slate-900 border-slate-200/90 hover:border-slate-300 hover:shadow-md hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${orgIconTheme(
                      org.id,
                      isActive
                    )}`}
                  >
                    {orgIcon(org.id, isActive)}
                  </div>
                  <ArrowUpRight
                    className={`w-4 h-4 transition-transform duration-200 ${
                      isActive
                        ? 'text-emerald-400 translate-x-0.5 -translate-y-0.5'
                        : 'text-slate-300 group-hover:text-slate-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
                    }`}
                  />
                </div>
                <div className="font-bold text-sm">{org.name}</div>
                <div className={`text-xs mt-0.5 line-clamp-1 ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                  {org.tagline}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Search & Filters */}
      <section className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bicycles, BMX, parts, helmets, brands, or SKU..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 lg:w-auto">
            <div className="relative">
              <Filter className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="all">All Categories ({availableCategories.length})</option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={priceRange}
                onChange={(e) => setPriceRange(e.target.value as typeof priceRange)}
                className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="all">Any Price (SRP)</option>
                <option value="under-5000">Under ₱5,000</option>
                <option value="5000-25000">₱5,000 – ₱25,000</option>
                <option value="25000-80000">₱25,000 – ₱80,000</option>
                <option value="over-80000">Over ₱80,000</option>
              </select>
            </div>

            <select
              value={selectedBrand}
              onChange={(e) => setSelectedBrand(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-medium bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Brands ({availableBrands.length})</option>
              {availableBrands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 pt-1">
          <span>
            Showing{' '}
            <strong className="text-slate-900">
              {showAll || filteredProducts.length <= PAGE_SIZE
                ? filteredProducts.length
                : `${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, filteredProducts.length)} of ${filteredProducts.length}`}
            </strong>{' '}
            products
            {selectedOrg !== 'all' ? ` in ${ORG_MAP[selectedOrg].name}` : ' across all 4 organizations'}
          </span>
          <div className="flex items-center gap-3">
            {filteredProducts.length > PAGE_SIZE && (
              <button
                onClick={() => setShowAll((v) => !v)}
                className="text-slate-600 hover:text-slate-900 font-semibold cursor-pointer"
              >
                {showAll ? 'Compact View (8/page)' : `View all ${filteredProducts.length}`}
              </button>
            )}
            {(search || selectedCategory !== 'all' || selectedBrand !== 'all' || priceRange !== 'all' || selectedOrg !== 'all') && (
              <button
                onClick={() => {
                  setSearch('');
                  setSelectedCategory('all');
                  setSelectedBrand('all');
                  setPriceRange('all');
                  setSelectedOrg('all');
                }}
                className="text-emerald-600 hover:underline font-medium cursor-pointer"
              >
                Reset all filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <p className="text-slate-700 font-semibold">No products match your current filter selection.</p>
          <button
            onClick={() => {
              setSearch('');
              setSelectedCategory('all');
              setSelectedBrand('all');
              setPriceRange('all');
            }}
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {displayedProducts.map((product) => {
              const orgMeta = ORG_MAP[product.organization];
              const outOfStock = product.stock <= 0;
              const lowStock = product.stock > 0 && product.stock <= product.restockLevel;
              const isSvg = product.image.endsWith('.svg');

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col hover:shadow-xl hover:shadow-slate-200/70 hover:-translate-y-0.5 hover:border-slate-300 transition-all duration-300 group"
                >
                  <div
                    onClick={() => openDetails(product)}
                    className="relative bg-[#f5f6f4] h-48 flex items-center justify-center cursor-pointer overflow-hidden"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      className={`w-full h-full group-hover:scale-105 transition-transform duration-500 ease-out ${
                        isSvg ? 'object-contain p-4 mix-blend-multiply' : 'object-cover'
                      }`}
                    />
                    <span className="absolute bottom-2.5 right-3 text-[11px] font-semibold text-slate-700 bg-white/85 backdrop-blur-xs px-2 py-0.5 rounded-md opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition-all duration-200">
                      Quick view &rarr;
                    </span>
                  </div>

                  <div className="p-4 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-1.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: orgMeta.accentColor }}
                        />
                        <span className="font-semibold text-slate-500 truncate">
                          {product.brand} &middot; {product.category}
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 font-semibold shrink-0 ${
                          outOfStock
                            ? 'text-rose-600'
                            : lowStock
                            ? 'text-amber-600'
                            : 'text-emerald-700'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            outOfStock
                              ? 'bg-rose-500'
                              : lowStock
                              ? 'bg-amber-500'
                              : 'bg-emerald-500'
                          }`}
                        />
                        {outOfStock ? 'Out' : lowStock ? `Low (${product.stock})` : `${product.stock} left`}
                      </span>
                    </div>

                    <h3
                      onClick={() => openDetails(product)}
                      className="font-bold text-slate-950 text-[15px] leading-snug mt-1.5 line-clamp-1 cursor-pointer hover:text-emerald-700 transition-colors"
                      title={product.name}
                    >
                      {product.name}
                    </h3>

                    <div className="mt-auto pt-3 flex items-center justify-between gap-2">
                      <div className="text-base font-extrabold tracking-tight text-slate-950">
                        {formatCurrency(product.price, adminSettings.currency)}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          disabled={outOfStock}
                          onClick={() => addToCart(product.id, 1)}
                          title="Add to Cart"
                          className="p-2 rounded-xl border border-slate-200 hover:border-slate-900 hover:bg-slate-50 text-slate-800 disabled:opacity-40 cursor-pointer"
                        >
                          <ShoppingCart className="w-4 h-4" />
                        </button>
                        <button
                          disabled={outOfStock}
                          onClick={() => handleBuyNow(product)}
                          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                        >
                          Buy Now
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </section>

          {!showAll && totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="text-xs text-slate-500">
                Page <strong className="text-slate-900">{page}</strong> of{' '}
                <strong className="text-slate-900">{totalPages}</strong>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  disabled={page === 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Prev
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                  <button
                    key={pNum}
                    onClick={() => setPage(pNum)}
                    className={`w-8 h-8 rounded-xl text-xs font-bold cursor-pointer ${
                      page === pNum
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {pNum}
                  </button>
                ))}
                <button
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1 cursor-pointer"
                >
                  Next <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
