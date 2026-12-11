import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Star,
  Truck,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ORG_MAP } from '../../data/organizations';
import { formatCurrency } from '../../utils/format';

export const ProductDetails: React.FC = () => {
  const {
    isAuthenticated,
    products,
    selectedProductId,
    setScreen,
    addToCart,
    buyNow,
    addReview,
    adminSettings,
    activeCustomer,
    showToast,
  } = useStore();

  const product = products.find((p) => p.id === selectedProductId) ?? products[0];
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || 'Standard');
  const [selectedColor, setSelectedColor] = useState(product.colors[0] || 'Default');
  const [quantity, setQuantity] = useState(1);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  useEffect(() => {
    setSelectedSize(product.sizes[0] || 'Standard');
    setSelectedColor(product.colors[0] || 'Default');
    setQuantity(1);
  }, [product.id]);

  const orgMeta = ORG_MAP[product.organization];
  const availableStock = product.variantStock?.[`${selectedSize}::${selectedColor}`] ?? product.stock;
  const outOfStock = availableStock <= 0;

  const handleBuyNow = () => {
    buyNow(product.id, quantity, selectedSize, selectedColor);
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      showToast('Please log in to submit a product review.', 'info');
      setScreen('login');
      return;
    }
    if (!reviewComment.trim()) return;
    addReview(product.id, {
      author: activeCustomer.name,
      rating: reviewRating,
      comment: reviewComment.trim(),
    });
    setReviewComment('');
  };

  const avgRating =
    product.reviews.length > 0
      ? (
          product.reviews.reduce((s, r) => s + r.rating, 0) / product.reviews.length
        ).toFixed(1)
      : '5.0';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8">
      <button
        onClick={() => setScreen('customer-home')}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to VeloTech Catalog
      </button>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs grid lg:grid-cols-12 gap-8">
        {/* Large Product Image */}
        <div className="lg:col-span-6 bg-[#f6f6f4] rounded-2xl p-6 flex items-center justify-center min-h-[320px] sm:min-h-[420px]">
          <img
            src={product.image}
            alt={product.name}
            className="max-h-[380px] w-full object-contain mix-blend-multiply"
          />
        </div>

        {/* Info & Controls */}
        <div className="lg:col-span-6 flex flex-col space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className="w-1.5 h-3.5 rounded-xs shrink-0"
              style={{ backgroundColor: orgMeta.accentColor }}
            />
            <span className="font-bold uppercase tracking-wider text-slate-600">
              {orgMeta.name}
            </span>
            <span className="text-slate-300">/</span>
            <span className="font-medium text-slate-500">{product.category}</span>
            <span className="text-xs font-mono text-slate-400 ml-auto">SKU: {product.sku}</span>
          </div>

          <div>
            <div className="text-sm font-bold text-emerald-600 uppercase tracking-wide">
              {product.brand} &bull; Model: {product.model}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              {product.name}
            </h1>
            <div className="flex items-center gap-2 mt-2 text-sm">
              <div className="flex items-center text-amber-500">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${star <= Math.round(Number(avgRating)) ? 'fill-amber-400' : ''}`}
                  />
                ))}
              </div>
              <span className="font-semibold text-slate-700">{avgRating}</span>
              <span className="text-slate-400">
                ({product.reviews.length} customer {product.reviews.length === 1 ? 'review' : 'reviews'})
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-4 pb-4 border-b border-slate-100">
            <span className="text-3xl font-extrabold text-slate-900">
              {formatCurrency(product.price, adminSettings.currency)}
            </span>
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                outOfStock
                  ? 'bg-rose-100 text-rose-700'
                  : product.stock <= product.restockLevel
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-700'
              }`}
            >
              {outOfStock ? 'Out of Stock' : `${availableStock} units available for this option`}
            </span>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">{product.description}</p>

          {/* Size Options */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Size Option
            </label>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  onClick={() => { setSelectedSize(size); setQuantity(1); }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    selectedSize === size
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Color Options */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Color Option
            </label>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((color) => (
                <button
                  key={color}
                  onClick={() => { setSelectedColor(color); setQuantity(1); }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition cursor-pointer ${
                    selectedColor === color
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-500'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {selectedColor === color && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                  {color}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity + Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <div className="inline-flex items-center border border-slate-200 rounded-xl bg-slate-50">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2.5 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-sm font-bold text-slate-900">{quantity}</span>
              <button
                onClick={() => setQuantity((q) => Math.min(Math.max(1, availableStock), q + 1))}
                className="p-2.5 text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              disabled={outOfStock}
              onClick={() => addToCart(product.id, quantity, selectedSize, selectedColor)}
              className="flex-1 min-w-[140px] py-3 px-5 rounded-xl border border-slate-900 text-slate-900 hover:bg-slate-100 font-bold text-sm inline-flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer transition"
            >
              <ShoppingCart className="w-4 h-4" />
              Add to Cart
            </button>

            <button
              disabled={outOfStock}
              onClick={handleBuyNow}
              className="flex-1 min-w-[140px] py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm disabled:opacity-40 cursor-pointer transition"
            >
              Buy Now
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Free shipping on orders over ₱15,000</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Official VeloTech 2-Year Warranty</span>
            </div>
          </div>
        </div>
      </div>

      {/* Specifications & Reviews */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Technical Specifications */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Technical Specifications</h2>
          <div className="divide-y divide-slate-100">
            <div className="py-2.5 flex items-center justify-between gap-4 text-sm">
              <span className="font-medium text-slate-500">Supplier</span>
              <span className="font-semibold text-emerald-700 text-right">{product.supplierName}</span>
            </div>
            {Object.entries(product.specifications).map(([key, val]) => (
              <div key={key} className="py-2.5 flex items-center justify-between gap-4 text-sm">
                <span className="font-medium text-slate-500">{key}</span>
                <span className="font-semibold text-slate-900 text-right">{val}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Customer Reviews */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
          <h2 className="text-lg font-bold text-slate-900">Customer Reviews</h2>

          {product.reviews.length === 0 ? (
            <p className="text-sm text-slate-500">
              No reviews yet for this product. Be the first rider to leave feedback!
            </p>
          ) : (
            <div className="space-y-3">
              {product.reviews.map((rev) => (
                <div key={rev.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">{rev.author}</span>
                    <span className="text-xs text-slate-400">{rev.date}</span>
                  </div>
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className={`w-3.5 h-3.5 ${s <= rev.rating ? 'fill-amber-400' : 'text-slate-300'}`} />
                    ))}
                  </div>
                  <p className="text-sm text-slate-600 pt-1">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmitReview} className="pt-4 border-t border-slate-100 space-y-3">
            <div className="text-sm font-bold text-slate-800">Write a Review</div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500">Rating:</span>
              {[1, 2, 3, 4, 5].map((r) => (
                <button
                  type="button"
                  key={r}
                  onClick={() => setReviewRating(r)}
                  className="cursor-pointer"
                >
                  <Star
                    className={`w-4 h-4 ${r <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                  />
                </button>
              ))}
            </div>
            <textarea
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              rows={2}
              placeholder="Share your riding experience..."
              className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              Submit Review
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
