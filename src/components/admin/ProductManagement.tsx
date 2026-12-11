import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  Plus,
  Power,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { PRODUCT_IMAGE_GALLERY } from '../../data/initialDatabase';
import { ORG_MAP, ORGANIZATIONS } from '../../data/organizations';
import { OrganizationId, ProductStatus } from '../../types';
import { formatCurrency } from '../../utils/format';

export const ProductManagementScreen: React.FC = () => {
  const {
    products,
    suppliers,
    selectedOrg,
    adminSettings,
    setScreen,
    setEditingProductId,
    deleteOrToggleProduct,
  } = useStore();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [supplierFilter, setSupplierFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ProductStatus>('all');

  const categories = useMemo(() => {
    if (selectedOrg === 'all') return ORGANIZATIONS.flatMap((o) => o.categories);
    return ORG_MAP[selectedOrg].categories;
  }, [selectedOrg]);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      if (selectedOrg !== 'all' && p.organization !== selectedOrg) return false;
      if (catFilter !== 'all' && p.category !== catFilter) return false;
      if (supplierFilter !== 'all' && p.supplierId !== supplierFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.model.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          p.supplierName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, selectedOrg, catFilter, supplierFilter, statusFilter, search]);

  const handleAdd = () => {
    setEditingProductId(null);
    setScreen('admin-product-form');
  };

  const handleEdit = (id: string) => {
    setEditingProductId(id);
    setScreen('admin-product-form');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Product Management</h1>
          <p className="text-xs text-slate-500">
            Centralized catalog for{' '}
            <strong>{selectedOrg === 'all' ? 'All 4 Organizations' : ORG_MAP[selectedOrg].name}</strong> ({filtered.length} products)
          </p>
        </div>
        <button
          onClick={handleAdd}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name, brand, model, or SKU..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={supplierFilter}
          onChange={(e) => setSupplierFilter(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white"
        >
          <option value="all">All Suppliers</option>
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ProductStatus)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Brand / Model</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((p) => {
                const orgMeta = ORG_MAP[p.organization];
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.image}
                          alt={p.name}
                          className="w-12 h-10 rounded-xl bg-slate-100 object-contain p-1 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate max-w-[220px]">
                            {p.name}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400">{p.sku}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{p.brand}</div>
                      <div className="text-[11px] text-slate-500">{p.model}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800 text-xs">{p.supplierName}</div>
                      <div className="text-[10px] font-mono text-slate-400">{p.supplierId}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border mb-0.5 ${orgMeta.badgeBg} ${orgMeta.badgeText}`}
                      >
                        {orgMeta.shortName}
                      </span>
                      <div className="text-xs text-slate-700">{p.category}</div>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {formatCurrency(p.price, adminSettings.currency)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`font-bold ${
                          p.stock <= 0
                            ? 'text-rose-600'
                            : p.stock <= p.restockLevel
                            ? 'text-amber-600'
                            : 'text-emerald-700'
                        }`}
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                          p.status === 'Active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => handleEdit(p.id)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-blue-50 hover:text-blue-600 cursor-pointer"
                          title="Edit Product"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteOrToggleProduct(p.id, 'toggle')}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-amber-50 hover:text-amber-600 cursor-pointer"
                          title={p.status === 'Active' ? 'Deactivate Product' : 'Activate Product'}
                        >
                          <Power className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => deleteOrToggleProduct(p.id, 'delete')}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          title="Delete Product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const makeInitialVariantStock = (product?: import('../../types').Product | null) => {
  const sizes = product?.sizes?.length ? product.sizes : ['S', 'M', 'L'];
  const colors = product?.colors?.length ? product.colors : ['Matte Black', 'Emerald Green'];
  const pairs = sizes.flatMap((size) => colors.map((color) => `${size}::${color}`));
  if (product?.variantStock && Object.keys(product.variantStock).length) return product.variantStock;
  const total = product?.stock ?? 15;
  return Object.fromEntries(pairs.map((key, index) => [
    key, Math.floor(total / pairs.length) + (index < total % pairs.length ? 1 : 0),
  ]));
};

export const AddEditProductScreen: React.FC = () => {
  const {
    products,
    suppliers,
    editingProductId,
    selectedOrg,
    saveProduct,
    setScreen,
  } = useStore();

  const existing = editingProductId
    ? products.find((p) => p.id === editingProductId)
    : null;

  const initialOrg: OrganizationId =
    existing?.organization ?? (selectedOrg !== 'all' ? selectedOrg : 'mountain-bikes');

  const [organization, setOrganization] = useState<OrganizationId>(initialOrg);
  const [name, setName] = useState(existing?.name ?? '');
  const [brand, setBrand] = useState(existing?.brand ?? '');
  const [model, setModel] = useState(existing?.model ?? '');
  const [category, setCategory] = useState(
    existing?.category ?? ORG_MAP[initialOrg].categories[0]
  );
  const [supplierId, setSupplierId] = useState(
    existing?.supplierId ?? (suppliers[0]?.id || 'SUP-001')
  );
  const [description, setDescription] = useState(existing?.description ?? '');
  const [price, setPrice] = useState(existing ? String(existing.price) : '15000');
  const [restockLevel, setRestockLevel] = useState(
    existing ? String(existing.restockLevel) : '5'
  );
  const [sku, setSku] = useState(
    existing?.sku ?? `ETM-NEW-${Math.floor(100 + Math.random() * 899)}`
  );
  const [image, setImage] = useState(existing?.image ?? '/images/mtb-hardtail.jpg');
  const [sizesText, setSizesText] = useState(
    existing?.sizes?.length ? existing.sizes.join(', ') : 'S, M, L'
  );
  const [colorsText, setColorsText] = useState(
    existing?.colors?.length ? existing.colors.join(', ') : 'Matte Black, Emerald Green'
  );
  const [variantStock, setVariantStock] = useState<Record<string, number>>(() => makeInitialVariantStock(existing));
  const sizeOptions = sizesText.split(',').map((value) => value.trim()).filter(Boolean);
  const colorOptions = colorsText.split(',').map((value) => value.trim()).filter(Boolean);
  const totalVariantStock = sizeOptions.flatMap((size) => colorOptions.map((color) => variantStock[`${size}::${color}`] ?? 0)).reduce((sum, qty) => sum + qty, 0);
  const [specsText, setSpecsText] = useState(
    existing
      ? Object.entries(existing.specifications)
          .map(([k, v]) => `${k}: ${v}`)
          .join('\n')
      : 'Material: Alloy / Carbon\nWarranty: 2 Years'
  );
  const [status, setStatus] = useState<ProductStatus>(existing?.status ?? 'Active');

  const handleOrgChange = (nextOrg: OrganizationId) => {
    setOrganization(nextOrg);
    setCategory(ORG_MAP[nextOrg].categories[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const specifications: Record<string, string> = {};
    specsText.split('\n').forEach((line) => {
      const idx = line.indexOf(':');
      if (idx > 0) {
        const k = line.slice(0, idx).trim();
        const v = line.slice(idx + 1).trim();
        if (k && v) specifications[k] = v;
      }
    });

    const chosenSupplier = suppliers.find((s) => s.id === supplierId) ?? suppliers[0];
    const sizes = sizeOptions;
    const colors = colorOptions;
    const savedVariantStock = Object.fromEntries(sizes.flatMap((size) => colors.map((color) => {
      const key = `${size}::${color}`;
      return [key, Math.max(0, Math.floor(variantStock[key] ?? 0))];
    })));

    saveProduct(
      {
        sku: sku.trim(),
        name: name.trim(),
        brand: brand.trim(),
        model: model.trim(),
        organization,
        category,
        supplierId: chosenSupplier?.id ?? 'SUP-001',
        supplierName: chosenSupplier?.name ?? 'Apex Trail Distribution PH',
        description: description.trim(),
        price: Math.max(1, Number(price) || 0),
        stock: Object.values(savedVariantStock).reduce((sum, qty) => sum + qty, 0),
        variantStock: savedVariantStock,
        restockLevel: Math.max(1, Math.floor(Number(restockLevel) || 5)),
        image,
        specifications,
        sizes,
        colors,
        status,
      },
      existing?.id
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      <button
        onClick={() => setScreen('admin-products')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Product Management
      </button>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        <h1 className="text-2xl font-extrabold text-slate-900 mb-6">
          {existing ? `Edit Product: ${existing.name}` : 'Add New Product'}
        </h1>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Organization</label>
              <select
                value={organization}
                onChange={(e) => handleOrgChange(e.target.value as OrganizationId)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {ORGANIZATIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {ORG_MAP[organization].categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Authorized Supplier</label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.id} — {s.contactPerson})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Product Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., TrailBlazer Pro 29 Carbon Hardtail"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Brand</label>
              <input
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g., Trek, Shimano, Haro"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Model</label>
              <input
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="e.g., X-Caliber 9"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">SRP Price (PHP ₱)</label>
              <input
                required
                type="number"
                step="0.01"
                min="1"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Restock Alert</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={restockLevel}
                  onChange={(e) => setRestockLevel(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">SKU</label>
              <input
                required
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ProductStatus)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Size Options (comma separated)
              </label>
              <input
                value={sizesText}
                onChange={(e) => setSizesText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Color Options (comma separated)
              </label>
              <input
                value={colorsText}
                onChange={(e) => setColorsText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-4">
              <div className="flex items-center justify-between gap-3 mb-3">
                <div><h3 className="text-sm font-extrabold text-slate-900">Size & Color Stock</h3><p className="text-[11px] text-slate-500">Set the available quantity for every size and color combination.</p></div>
                <span className="text-xs font-bold text-emerald-800">Total: {totalVariantStock}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {sizeOptions.flatMap((size) => colorOptions.map((color) => {
                  const key = `${size}::${color}`;
                  return <label key={key} className="flex items-center justify-between gap-3 bg-white rounded-xl border border-slate-200 px-3 py-2 text-xs">
                    <span className="font-semibold text-slate-700">{size} / {color}</span>
                    <input type="number" min="0" value={variantStock[key] ?? 0}
                      onChange={(e) => setVariantStock((prev) => ({ ...prev, [key]: Math.max(0, Math.floor(Number(e.target.value) || 0)) }))}
                      className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 text-right font-bold" />
                  </label>;
                }))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Product Image</label>
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                <img
                  src={image}
                  alt="Preview"
                  className="w-20 h-16 rounded-xl bg-slate-100 object-contain p-1 border border-slate-200 shrink-0"
                />
                <select
                  value={image}
                  onChange={(e) => setImage(e.target.value)}
                  className="flex-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                >
                  {PRODUCT_IMAGE_GALLERY.map((g) => (
                    <option key={g.url} value={g.url}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter detailed product description..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Product Specifications (one `Key: Value` per line)
              </label>
              <textarea
                rows={3}
                value={specsText}
                onChange={(e) => setSpecsText(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setScreen('admin-products')}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save Product
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
