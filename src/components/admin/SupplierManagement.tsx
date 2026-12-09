import React, { useMemo, useState } from 'react';
import {
  Building2,
  Clock,
  Edit3,
  Eye,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  Search,
  Truck,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ORG_MAP, ORGANIZATIONS } from '../../data/organizations';
import { OrganizationId, Supplier } from '../../types';
import { formatCurrency } from '../../utils/format';

export const SupplierManagementScreen: React.FC = () => {
  const {
    suppliers,
    products,
    selectedOrg,
    adminSettings,
    saveSupplier,
    toggleSupplierStatus,
  } = useStore();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Active' | 'Inactive'>('all');
  const [viewingSupplier, setViewingSupplier] = useState<Supplier | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [orgs, setOrgs] = useState<OrganizationId[]>(['mountain-bikes']);
  const [leadTimeDays, setLeadTimeDays] = useState('5');
  const [paymentTerms, setPaymentTerms] = useState('Net 30');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');

  const openAdd = () => {
    setEditingSupplier(null);
    setName('');
    setContactPerson('');
    setEmail('');
    setPhone('');
    setAddress('');
    setOrgs(selectedOrg !== 'all' ? [selectedOrg] : ['mountain-bikes']);
    setLeadTimeDays('5');
    setPaymentTerms('Net 30');
    setStatus('Active');
    setFormOpen(true);
  };

  const openEdit = (sup: Supplier) => {
    setEditingSupplier(sup);
    setName(sup.name);
    setContactPerson(sup.contactPerson);
    setEmail(sup.email);
    setPhone(sup.phone);
    setAddress(sup.address);
    setOrgs(sup.organizations);
    setLeadTimeDays(String(sup.leadTimeDays));
    setPaymentTerms(sup.paymentTerms);
    setStatus(sup.status);
    setFormOpen(true);
  };

  const toggleOrgSelection = (orgId: OrganizationId) => {
    setOrgs((prev) =>
      prev.includes(orgId) ? (prev.length > 1 ? prev.filter((o) => o !== orgId) : prev) : [...prev, orgId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveSupplier(
      {
        name: name.trim(),
        contactPerson: contactPerson.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: address.trim(),
        organizations: orgs,
        leadTimeDays: Math.max(1, Number(leadTimeDays) || 5),
        paymentTerms: paymentTerms.trim(),
        status,
      },
      editingSupplier?.id
    );
    setFormOpen(false);
  };

  const filtered = useMemo(() => {
    return suppliers.filter((s) => {
      if (selectedOrg !== 'all' && !s.organizations.includes(selectedOrg)) {
        const suppliesInOrg = products.some(
          (p) => p.supplierId === s.id && p.organization === selectedOrg
        );
        if (!suppliesInOrg) return false;
      }
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          s.contactPerson.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [suppliers, products, selectedOrg, statusFilter, search]);

  const activeCount = filtered.filter((s) => s.status === 'Active').length;
  const coveredProductsCount = products.filter(
    (p) =>
      (selectedOrg === 'all' || p.organization === selectedOrg) &&
      filtered.some((s) => s.id === p.supplierId)
  ).length;
  const avgLeadTime =
    filtered.length > 0
      ? (filtered.reduce((sum, s) => sum + s.leadTimeDays, 0) / filtered.length).toFixed(1)
      : '0';

  const viewingProducts = viewingSupplier
    ? products.filter((p) => p.supplierId === viewingSupplier.id)
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Supplier Management</h1>
          <p className="text-xs text-slate-500">
            Authorized bicycle &amp; cycling product distributors mapped across all 62+ VeloTech products
          </p>
        </div>
        <button
          onClick={openAdd}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Supplier
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-extrabold text-slate-900">{filtered.length}</div>
            <div className="text-xs font-semibold text-slate-600">
              Suppliers ({activeCount} Active)
            </div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-extrabold text-slate-900">{coveredProductsCount}</div>
            <div className="text-xs font-semibold text-slate-600">Products Sourced</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xl font-extrabold text-slate-900">{avgLeadTime} days</div>
            <div className="text-xs font-semibold text-slate-600">Average Restock Lead Time</div>
          </div>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search supplier name, ID, contact person, or email..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'Active' | 'Inactive')}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium bg-white"
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {/* Supplier Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Contact Person</th>
                <th className="px-4 py-3">Organizations</th>
                <th className="px-4 py-3">Products</th>
                <th className="px-4 py-3">Lead Time / Terms</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => {
                const suppliedProds = products.filter((p) => p.supplierId === s.id);
                return (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{s.name}</div>
                      <div className="text-[11px] font-mono text-slate-400">{s.id}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{s.contactPerson}</div>
                      <div className="text-[11px] text-slate-500">{s.phone}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {s.organizations.map((orgId) => (
                          <span
                            key={orgId}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${ORG_MAP[orgId].badgeBg} ${ORG_MAP[orgId].badgeText}`}
                          >
                            {ORG_MAP[orgId].shortName}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {suppliedProds.length} SKUs
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-800">{s.leadTimeDays} days</div>
                      <div className="text-[11px] text-slate-500">{s.paymentTerms}</div>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleSupplierStatus(s.id)}
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full cursor-pointer ${
                          s.status === 'Active'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {s.status}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => setViewingSupplier(s)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                          title="View Supplied Products"
                        >
                          <Eye className="w-3.5 h-3.5" /> Products
                        </button>
                        <button
                          onClick={() => openEdit(s)}
                          className="p-1.5 rounded-lg text-slate-600 hover:bg-blue-50 hover:text-blue-600 cursor-pointer"
                          title="Edit Supplier"
                        >
                          <Edit3 className="w-4 h-4" />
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

      {/* View Supplier & Products Modal */}
      {viewingSupplier && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-900">{viewingSupplier.name}</h3>
                  <p className="text-xs text-slate-500">
                    {viewingSupplier.id} &bull; {viewingSupplier.paymentTerms} &bull;{' '}
                    {viewingSupplier.leadTimeDays}-day lead time
                  </p>
                </div>
              </div>
              <button
                onClick={() => setViewingSupplier(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl text-xs">
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate font-medium">{viewingSupplier.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="font-medium">{viewingSupplier.phone}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate font-medium">{viewingSupplier.address}</span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-700 uppercase mb-2">
                Supplied Products ({viewingProducts.length})
              </h4>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl max-h-72 overflow-y-auto">
                {viewingProducts.map((p) => (
                  <div key={p.id} className="p-3 flex items-center gap-3 text-xs">
                    <img
                      src={p.image}
                      alt={p.name}
                      className="w-10 h-10 rounded-lg bg-slate-100 object-contain p-1 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-slate-900 truncate">{p.name}</div>
                      <div className="text-[11px] text-slate-500">
                        {p.sku} &bull; {p.category}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-bold text-slate-900">
                        {formatCurrency(p.price, adminSettings.currency)}
                      </div>
                      <div className="text-[11px] text-slate-500">Stock: {p.stock}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Supplier Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-lg text-slate-900">
                {editingSupplier ? `Edit Supplier: ${editingSupplier.name}` : 'Add New Supplier'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5 text-sm">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Supplier Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Contact Person</label>
                <input
                  required
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Contact Number</label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Address</label>
                <input
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Lead Time (Days)</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={leadTimeDays}
                  onChange={(e) => setLeadTimeDays(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Payment Terms</label>
                <input
                  required
                  value={paymentTerms}
                  onChange={(e) => setPaymentTerms(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Organizations Supplied
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {ORGANIZATIONS.map((o) => (
                    <label
                      key={o.id}
                      className="flex items-center gap-2 text-xs font-medium p-2 rounded-xl bg-slate-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={orgs.includes(o.id)}
                        onChange={() => toggleOrgSelection(o.id)}
                        className="accent-emerald-600"
                      />
                      {o.shortName}
                    </label>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'Active' | 'Inactive')}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                Save Supplier
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
