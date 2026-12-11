import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  CreditCard,
  Eye,
  MapPin,
  Minus,
  Package,
  Plus,
  Save,
  ShoppingBag,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { ORG_MAP, ORGANIZATIONS } from '../../data/organizations';
import { Order, OrganizationId, PaymentMethod } from '../../types';
import { formatCurrency } from '../../utils/format';

export const ShoppingCartScreen: React.FC = () => {
  const {
    cart,
    products,
    adminSettings,
    updateCartQuantity,
    removeFromCart,
    setScreen,
  } = useStore();

  const items = cart
    .map((c) => {
      const product = products.find((p) => p.id === c.productId);
      return product ? { ...c, product } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = items.reduce((s, it) => s + it.product.price * it.quantity, 0);
  const shipping = subtotal === 0 || subtotal >= 15000 ? 0 : 250;
  const total = subtotal + shipping;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-slate-900">Shopping Cart</h1>
        <button
          onClick={() => setScreen('customer-home')}
          className="text-sm font-semibold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Continue Shopping
        </button>
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Your VeloTech cart is empty</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Browse our Mountain Bikes, BMX Bikes, Bike Parts, and Cycling Accessories to build your order.
          </p>
          <button
            onClick={() => setScreen('customer-home')}
            className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm cursor-pointer"
          >
            Browse Products
          </button>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 divide-y divide-slate-100 shadow-xs">
            {items.map((item) => (
              <div
                key={`${item.productId}-${item.selectedSize}-${item.selectedColor}`}
                className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4"
              >
                <img
                  src={item.product.image}
                  alt={item.product.name}
                  className="w-24 h-20 object-contain rounded-xl bg-slate-100 p-2 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-bold text-emerald-600 uppercase">
                    {ORG_MAP[item.product.organization].shortName} &bull; {item.product.brand}
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm truncate">{item.product.name}</h3>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Size: {item.selectedSize} &bull; Color: {item.selectedColor}
                  </div>
                  <div className="text-xs font-semibold text-slate-700 mt-1">
                    Unit Price: {formatCurrency(item.product.price, adminSettings.currency)}
                  </div>
                </div>

                <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                  <div className="inline-flex items-center border border-slate-200 rounded-xl bg-slate-50">
                    <button
                      onClick={() =>
                        updateCartQuantity(item.productId, item.selectedSize, item.selectedColor, -1)
                      }
                      className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-8 text-center text-xs font-bold">{item.quantity}</span>
                    <button
                      onClick={() =>
                        updateCartQuantity(item.productId, item.selectedSize, item.selectedColor, 1)
                      }
                      className="p-2 text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="text-right min-w-[90px]">
                    <div className="font-extrabold text-sm text-slate-900">
                      {formatCurrency(item.product.price * item.quantity, adminSettings.currency)}
                    </div>
                  </div>

                  <button
                    onClick={() =>
                      removeFromCart(item.productId, item.selectedSize, item.selectedColor)
                    }
                    className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Order Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal ({items.reduce((s, i) => s + i.quantity, 0)} items)</span>
                <span className="font-semibold text-slate-900">
                  {formatCurrency(subtotal, adminSettings.currency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                <span className="font-semibold text-emerald-600">
                  {shipping === 0 ? 'FREE' : formatCurrency(shipping, adminSettings.currency)}
                </span>
              </div>
              <div className="border-t border-slate-100 pt-3 flex justify-between text-base font-extrabold text-slate-900">
                <span>Total Amount</span>
                <span>{formatCurrency(total, adminSettings.currency)}</span>
              </div>
            </div>
            <button
              onClick={() => setScreen('checkout')}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm cursor-pointer transition"
            >
              Proceed to Checkout
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const CheckoutScreen: React.FC = () => {
  const {
    cart,
    products,
    activeCustomer,
    adminSettings,
    placeOrder,
    setScreen,
  } = useStore();

  const [customerName, setCustomerName] = useState(activeCustomer.name);
  const [customerEmail, setCustomerEmail] = useState(activeCustomer.email);
  const [customerPhone, setCustomerPhone] = useState(activeCustomer.phone);
  const [deliveryAddress, setDeliveryAddress] = useState(activeCustomer.address);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('GCash');
  const [paymentReference, setPaymentReference] = useState('');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  useEffect(() => {
    setCustomerName((prev) => prev || activeCustomer.name);
    setCustomerEmail((prev) => prev || activeCustomer.email);
    setCustomerPhone((prev) => prev || activeCustomer.phone);
    setDeliveryAddress((prev) => prev || activeCustomer.address);
  }, [activeCustomer]);

  const items = cart
    .map((c) => {
      const product = products.find((p) => p.id === c.productId);
      return product ? { ...c, product } : null;
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = items.reduce((s, it) => s + it.product.price * it.quantity, 0);
  const shipping = subtotal === 0 || subtotal >= 15000 ? 0 : 250;
  const total = subtotal + shipping;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPlacingOrder) return;
    setIsPlacingOrder(true);
    try {
      await placeOrder({
        customerName,
        customerEmail,
        customerPhone,
        deliveryAddress,
        paymentMethod,
        paymentReference: ['GCash', 'PayMaya', 'Go-Tyme'].includes(paymentMethod) ? paymentReference.trim() : '',
      });
    } finally {
      setIsPlacingOrder(false);
    }
  };

  if (items.length === 0) {
    return <ShoppingCartScreen />;
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <button
        onClick={() => setScreen('cart')}
        className="text-sm font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Shopping Cart
      </button>

      <h1 className="text-2xl font-extrabold text-slate-900">Checkout</h1>

      <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900">Customer & Delivery Information</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Contact Number</label>
                <input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address</label>
                <input
                  required
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Delivery Address</label>
                <textarea
                  required
                  rows={2}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-600" /> Payment Method
            </h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {(
                [
                  'GCash',
                  'PayMaya',
                  'Cash On Delivery',
                  'Go-Tyme',
                ] as PaymentMethod[]
              ).map((method) => (
                <label
                  key={method}
                  className={`p-3.5 rounded-2xl border flex items-center gap-3 cursor-pointer transition ${
                    paymentMethod === method
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === method}
                    onChange={() => setPaymentMethod(method)}
                    className="accent-emerald-600"
                  />
                  <span className="text-sm font-semibold">{method}</span>
                </label>
              ))}
            </div>
            {['GCash', 'PayMaya', 'Go-Tyme'].includes(paymentMethod) && (
              <div className="pt-2 space-y-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">{paymentMethod} Receipt / Transaction Reference Number</label>
                <input required value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} placeholder="Enter the reference number from your payment receipt" maxLength={100} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
                <p className="text-[11px] text-amber-700">Your payment will remain Pending Verification until the admin checks your reference number and confirms the payment.</p>
              </div>
            )}
            {paymentMethod === 'Cash On Delivery' && <p className="text-[11px] text-slate-500">Pay when your order is delivered. Only the admin can update the payment status after collection.</p>}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-slate-900">Order Summary</h2>
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
            {items.map((item) => (
              <div
                key={`${item.productId}-${item.selectedSize}-${item.selectedColor}`}
                className="py-3 flex items-center gap-3"
              >
                <img
                  src={item.product.image}
                  alt={item.product.name}
                  className="w-12 h-12 rounded-lg bg-slate-100 object-contain p-1 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">{item.product.name}</div>
                  <div className="text-[11px] text-slate-500">
                    Qty {item.quantity} &bull; {item.selectedSize}
                  </div>
                </div>
                <div className="text-xs font-bold text-slate-900">
                  {formatCurrency(item.product.price * item.quantity, adminSettings.currency)}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-100 pt-3 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal, adminSettings.currency)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Shipping</span>
              <span>{shipping === 0 ? 'FREE' : formatCurrency(shipping, adminSettings.currency)}</span>
            </div>
            <div className="flex justify-between text-lg font-extrabold text-slate-900 pt-2 border-t border-slate-100">
              <span>Total Amount</span>
              <span>{formatCurrency(total, adminSettings.currency)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={isPlacingOrder}
            className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-bold text-sm shadow-md shadow-emerald-600/20 cursor-pointer transition"
          >
            {isPlacingOrder ? 'Placing Order...' : 'Place Order'}
          </button>
          <p className="text-[11px] text-slate-400 text-center">
            Orders immediately sync with VeloTech Central Inventory, Transactions & BI Dashboard.
          </p>
        </div>
      </form>
    </div>
  );
};

export const OrderConfirmationScreen: React.FC = () => {
  const { orders, lastPlacedOrderId, adminSettings, setScreen } = useStore();
  const order = orders.find((o) => o.id === lastPlacedOrderId) ?? orders[0];

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Order Confirmation
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            Thank you for your order, {order.customerName}!
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Your order <strong className="text-slate-900">{order.id}</strong> has been recorded in the centralized VeloTech database.
          </p>
        </div>

        <div className="bg-slate-50 rounded-2xl p-4 text-left text-xs space-y-2 border border-slate-100">
          <div className="flex justify-between">
            <span className="text-slate-500">Order Date</span>
            <span className="font-semibold text-slate-900">{order.orderDate}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Payment Method</span>
            <span className="font-semibold text-slate-900">{order.paymentMethod}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Payment Status</span>
            <span className="font-bold text-emerald-600">{order.paymentStatus}</span>
          </div>
          {order.paymentReference && <div className="flex justify-between gap-4"><span className="text-slate-500">Receipt / Reference No.</span><span className="font-semibold text-slate-900 text-right break-all">{order.paymentReference}</span></div>}
          <div className="flex justify-between">
            <span className="text-slate-500">Delivery Address</span>
            <span className="font-semibold text-slate-900 text-right max-w-xs">{order.deliveryAddress}</span>
          </div>
          <div className="flex justify-between border-t border-slate-200 pt-2 text-sm">
            <span className="font-bold text-slate-900">Total Paid / Due</span>
            <span className="font-extrabold text-slate-900">
              {formatCurrency(order.total, adminSettings.currency)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <button
            onClick={() => setScreen('customer-orders')}
            className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
          >
            View My Orders
          </button>
          <button
            onClick={() => setScreen('customer-home')}
            className="px-5 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold cursor-pointer"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );
};

export const CustomerOrdersScreen: React.FC = () => {
  const { orders, activeCustomer, adminSettings, setScreen } = useStore();
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const myOrders = orders.filter((o) => o.customerId === activeCustomer.id);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Customer Orders</h1>
          <p className="text-sm text-slate-500">
            Order history for <strong>{activeCustomer.name}</strong>
          </p>
        </div>
        <button
          onClick={() => setScreen('customer-home')}
          className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
        >
          Shop More Products
        </button>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Order ID</th>
                <th className="px-5 py-3.5">Product(s)</th>
                <th className="px-5 py-3.5">Quantity</th>
                <th className="px-5 py-3.5">Total</th>
                <th className="px-5 py-3.5">Order Date</th>
                <th className="px-5 py-3.5">Payment Status</th>
                <th className="px-5 py-3.5">Order Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myOrders.map((ord) => {
                const totalQty = ord.items.reduce((s, it) => s + it.quantity, 0);
                return (
                  <tr key={ord.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-slate-900">{ord.id}</td>
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{ord.items[0]?.productName}</div>
                      {ord.items.length > 1 && (
                        <div className="text-xs text-slate-500">+{ord.items.length - 1} more item(s)</div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 font-medium">{totalQty}</td>
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      {formatCurrency(ord.total, adminSettings.currency)}
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{ord.orderDate}</td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          ord.paymentStatus === 'Paid'
                            ? 'bg-emerald-100 text-emerald-700'
                            : ord.paymentStatus === 'Refunded'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {ord.paymentStatus === 'Pending' && ['GCash', 'PayMaya', 'Go-Tyme'].includes(ord.paymentMethod) ? 'Pending Verification' : ord.paymentStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                        {ord.orderStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        onClick={() => setSelectedOrder(ord)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" /> View Details
                      </button>
                    </td>
                  </tr>
                );
              })}
              {myOrders.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-500">
                    No orders found for this customer account yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-lg text-slate-900">Order {selectedOrder.id}</h3>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              {selectedOrder.items.map((it, idx) => (
                <div key={idx} className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50">
                  <img src={it.image} alt={it.productName} className="w-14 h-12 object-contain rounded-lg bg-white p-1" />
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-sm text-slate-900">{it.productName}</div>
                    <div className="text-xs text-slate-500">
                      {it.selectedSize} &bull; {it.selectedColor} &bull; Qty: {it.quantity}
                    </div>
                  </div>
                  <div className="font-bold text-sm">
                    {formatCurrency(it.unitPrice * it.quantity, adminSettings.currency)}
                  </div>
                </div>
              ))}
            </div>
            <div className="text-xs space-y-1.5 bg-slate-50 p-4 rounded-2xl">
              <div className="flex justify-between">
                <span className="text-slate-500">Delivery Address</span>
                <span className="font-semibold text-right">{selectedOrder.deliveryAddress}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Method</span>
                <span className="font-semibold">{selectedOrder.paymentMethod}</span>
              </div>
              {selectedOrder.paymentReference && <div className="flex justify-between gap-3"><span className="text-slate-500">Receipt / Reference No.</span><span className="font-semibold text-right break-all">{selectedOrder.paymentReference}</span></div>}
              <div className="flex justify-between"><span className="text-slate-500">Payment Status</span><span className="font-bold">{selectedOrder.paymentStatus === 'Pending' && ['GCash', 'PayMaya', 'Go-Tyme'].includes(selectedOrder.paymentMethod) ? 'Pending Verification' : selectedOrder.paymentStatus}</span></div>
              <div className="flex justify-between text-sm font-extrabold pt-2 border-t border-slate-200">
                <span>Total</span>
                <span>{formatCurrency(selectedOrder.total, adminSettings.currency)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const CustomerProfileScreen: React.FC = () => {
  const {
    activeCustomer,
    updateActiveCustomerProfile,
    adminSettings,
    setScreen,
    showToast,
  } = useStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState(activeCustomer.name);
  const [email, setEmail] = useState(activeCustomer.email);
  const [phone, setPhone] = useState(activeCustomer.phone);
  const [address, setAddress] = useState(activeCustomer.address);
  const [favoriteOrganization, setFavoriteOrganization] = useState<OrganizationId>(
    activeCustomer.favoriteOrganization
  );
  const [preferredPayment, setPreferredPayment] = useState<PaymentMethod>(
    activeCustomer.preferredPayment ?? 'GCash / E-Wallet'
  );
  const [deliveryNotes, setDeliveryNotes] = useState(
    activeCustomer.deliveryNotes ?? 'Call upon arrival at gate / guardhouse.'
  );
  const [riderProfile, setRiderProfile] = useState(
    activeCustomer.riderProfile ?? 'Trail & Weekend Rider • Frame Size M'
  );
  const [avatar, setAvatar] = useState<string | undefined>(activeCustomer.avatar);

  const initials = activeCustomer.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file.', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : undefined;
      if (result) {
        setAvatar(result);
        updateActiveCustomerProfile({ avatar: result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePicture = () => {
    setAvatar(undefined);
    updateActiveCustomerProfile({ avatar: undefined });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateActiveCustomerProfile({
      name,
      email,
      phone,
      address,
      favoriteOrganization,
      preferredPayment,
      deliveryNotes,
      riderProfile,
      avatar,
    });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">My Profile &amp; Preferences</h1>
          <p className="text-xs text-slate-500">
            Manage your personal information, delivery address, and cycling preferences
          </p>
        </div>
        <button
          onClick={() => setScreen('customer-home')}
          className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Storefront
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left Summary & Avatar Card */}
        <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="h-24 bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-900" />
          <div className="px-6 pb-6 -mt-12 space-y-4">
            <div className="flex items-end justify-between gap-3">
              <div className="w-24 h-24 rounded-2xl border-4 border-white bg-emerald-50 text-emerald-700 shadow-md overflow-hidden flex items-center justify-center shrink-0">
                {avatar ? (
                  <img src={avatar} alt={name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl font-extrabold tracking-tight">{initials || <User className="w-8 h-8" />}</span>
                )}
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 pb-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                {activeCustomer.status} Member
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                {avatar ? 'Change Picture' : 'Add Picture'}
              </button>
              {avatar && (
                <button
                  type="button"
                  onClick={handleRemovePicture}
                  className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-600 text-xs font-semibold cursor-pointer"
                >
                  Remove
                </button>
              )}
            </div>

            <div>
              <h2 className="text-lg font-extrabold text-slate-900">{name}</h2>
              <p className="text-xs text-slate-500">{email}</p>
              <p className="text-[11px] text-slate-400 mt-1">
                Member since {activeCustomer.joinedDate}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              <div className="p-3 rounded-2xl bg-slate-50">
                <div className="text-[11px] text-slate-500 font-medium">Total Orders</div>
                <div className="text-lg font-extrabold text-slate-900 mt-0.5">
                  {activeCustomer.totalOrders}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-slate-50">
                <div className="text-[11px] text-slate-500 font-medium">Lifetime Spend</div>
                <div className="text-sm font-extrabold text-emerald-700 mt-1 truncate">
                  {formatCurrency(activeCustomer.totalPurchases, adminSettings.currency)}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setScreen('customer-orders')}
              className="w-full py-2.5 rounded-xl border border-slate-200 hover:border-slate-900 hover:bg-slate-50 text-slate-800 text-xs font-semibold cursor-pointer"
            >
              View Order History
            </button>
          </div>
        </div>

        {/* Right Details Form */}
        <form
          onSubmit={handleSave}
          className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6"
        >
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-600" />
              Personal &amp; Contact Details
            </h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Contact Number</label>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Preferred Organization
                </label>
                <select
                  value={favoriteOrganization}
                  onChange={(e) => setFavoriteOrganization(e.target.value as OrganizationId)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {ORGANIZATIONS.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Default Payment Method
                </label>
                <select
                  value={preferredPayment}
                  onChange={(e) => setPreferredPayment(e.target.value as PaymentMethod)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value="GCash / E-Wallet">GCash / E-Wallet</option>
                  <option value="Cash on Delivery">Cash on Delivery</option>
                </select>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-600" />
              Delivery &amp; Rider Preferences
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Default Delivery Address
                </label>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Delivery Notes / Landmark
                  </label>
                  <input
                    value={deliveryNotes}
                    onChange={(e) => setDeliveryNotes(e.target.value)}
                    placeholder="e.g., Gate 2, call upon arrival"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Riding Style &amp; Frame Size
                  </label>
                  <input
                    value={riderProfile}
                    onChange={(e) => setRiderProfile(e.target.value)}
                    placeholder="e.g., Enduro / Frame Size M"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <Save className="w-4 h-4" />
              Save Profile Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
