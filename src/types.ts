export type OrganizationId =
  | 'mountain-bikes'
  | 'bmx-bikes'
  | 'bike-parts'
  | 'cycling-accessories';

export interface OrganizationMeta {
  id: OrganizationId;
  name: string;
  shortName: string;
  tagline: string;
  accentColor: string;
  badgeBg: string;
  badgeText: string;
  categories: string[];
}

export type UserRole = 'customer' | 'admin';

export type ProductStatus = 'Active' | 'Inactive';

export interface ProductReview {
  id: string;
  author: string;
  rating: number;
  date: string;
  comment: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  organizations: OrganizationId[];
  leadTimeDays: number;
  paymentTerms: string;
  status: 'Active' | 'Inactive';
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  model: string;
  organization: OrganizationId;
  category: string;
  supplierId: string;
  supplierName: string;
  description: string;
  price: number;
  stock: number;
  variantStock?: Record<string, number>;
  soldQuantity: number;
  restockLevel: number;
  image: string;
  specifications: Record<string, string>;
  sizes: string[];
  colors: string[];
  status: ProductStatus;
  reviews: ProductReview[];
  featured?: boolean;
}

export interface CartItem {
  productId: string;
  quantity: number;
  selectedSize: string;
  selectedColor: string;
}

export type PaymentMethod =
  | 'GCash'
  | 'PayMaya'
  | 'Cash On Delivery'
  | 'Go-Tyme'
  | 'GCash / E-Wallet'
  | 'Cash on Delivery';

export type PaymentStatus = 'Paid' | 'Pending' | 'Refunded';
export type OrderStatus = 'Pending' | 'Processing' | 'Shipped' | 'Delivered' | 'Cancelled';

export interface OrderItem {
  productId: string;
  productName: string;
  sku: string;
  organization: OrganizationId;
  category: string;
  image: string;
  quantity: number;
  unitPrice: number;
  selectedSize: string;
  selectedColor: string;
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  recordedWalletPaymentStatus?: PaymentStatus;
  orderStatus: OrderStatus;
  orderDate: string; // YYYY-MM-DD
  createdAt: string;
}

export interface AdminNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  orderId: string | null;
  customerId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  orderId: string;
  customerId: string;
  customerName: string;
  organizations: OrganizationId[];
  productSummary: string;
  totalQuantity: number;
  amount: number;
  paymentMethod: PaymentMethod;
  date: string; // YYYY-MM-DD
  status: 'Completed' | 'Pending' | 'Refunded';
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  totalOrders: number;
  totalPurchases: number;
  status: 'Active' | 'Inactive';
  joinedDate: string;
  favoriteOrganization: OrganizationId;
  avatar?: string;
  preferredPayment?: PaymentMethod;
  deliveryNotes?: string;
  riderProfile?: string;
}

export interface AdminSettings {
  staffName: string;
  roleTitle: string;
  email: string;
  phone: string;
  lowStockNotifications: boolean;
  newOrderAlerts: boolean;
  dailyBIDigest: boolean;
  currency: 'USD' | 'PHP';
  defaultOrganization: OrganizationId | 'all';
  compactTables: boolean;
}

export type ScreenId =
  | 'login'
  | 'customer-home'
  | 'product-details'
  | 'cart'
  | 'checkout'
  | 'order-confirmation'
  | 'customer-orders'
  | 'customer-profile'
  | 'admin-dashboard'
  | 'admin-products'
  | 'admin-product-form'
  | 'admin-suppliers'
  | 'admin-customers'
  | 'admin-transactions'
  | 'admin-inventory'
  | 'admin-reports'
  | 'admin-settings';
