import { supabase } from './supabase';
import {
  AdminSettings,
  AdminNotification,
  CartItem,
  Customer,
  Order,
  OrderItem,
  OrderStatus,
  OrganizationId,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductReview,
  ProductStatus,
  Supplier,
  Transaction,
  UserRole,
} from '../types';

/* eslint-disable @typescript-eslint/no-explicit-any */

export function mapSupplierRow(row: any): Supplier {
  return {
    id: row.id,
    name: row.name,
    contactPerson: row.contact_person,
    email: row.email,
    phone: row.phone,
    address: row.address,
    organizations: (row.organizations ?? []) as OrganizationId[],
    leadTimeDays: Number(row.lead_time_days ?? 5),
    paymentTerms: row.payment_terms ?? 'Net 30',
    status: row.status === 'Inactive' ? 'Inactive' : 'Active',
  };
}

export function mapProductRow(row: any, reviews: ProductReview[] = []): Product {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    brand: row.brand,
    model: row.model,
    organization: row.organization as OrganizationId,
    category: row.category,
    supplierId: row.supplier_id,
    supplierName: row.supplier_name,
    description: row.description ?? '',
    price: Number(row.price),
    stock: Number(row.stock),
    variantStock: (row.variant_stock ?? {}) as Record<string, number>,
    soldQuantity: Number(row.sold_quantity ?? 0),
    restockLevel: Number(row.restock_level ?? 5),
    image: row.image,
    specifications: (row.specifications ?? {}) as Record<string, string>,
    sizes: (row.sizes ?? []) as string[],
    colors: (row.colors ?? []) as string[],
    status: row.status === 'Inactive' ? 'Inactive' : 'Active',
    reviews,
    featured: Boolean(row.featured),
  };
}

export function mapCustomerRow(row: any): Customer {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone ?? '',
    address: row.address ?? '',
    totalOrders: Number(row.total_orders ?? 0),
    totalPurchases: Number(row.total_purchases ?? 0),
    status: row.status === 'Inactive' ? 'Inactive' : 'Active',
    joinedDate: row.joined_date ?? new Date().toISOString().slice(0, 10),
    favoriteOrganization: (row.favorite_organization ?? 'mountain-bikes') as OrganizationId,
    avatar: row.avatar_url ?? undefined,
    preferredPayment: row.preferred_payment ?? undefined,
    deliveryNotes: row.delivery_notes ?? undefined,
    riderProfile: row.rider_profile ?? undefined,
  };
}

export function mapOrderRow(row: any, items: OrderItem[]): Order {
  return {
    id: row.id,
    customerId: row.customer_id,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    customerPhone: row.customer_phone,
    deliveryAddress: row.delivery_address,
    items,
    subtotal: Number(row.subtotal),
    shippingFee: Number(row.shipping_fee),
    total: Number(row.total),
    paymentMethod: row.payment_method as PaymentMethod,
    paymentStatus: row.payment_status as PaymentStatus,
    recordedWalletPaymentStatus: row.recorded_wallet_payment_status ?? undefined,
    orderStatus: row.order_status as OrderStatus,
    orderDate: row.order_date,
    createdAt: row.created_at,
  };
}

export function mapTransactionRow(row: any): Transaction {
  return {
    id: row.id,
    orderId: row.order_id,
    customerId: row.customer_id,
    customerName: row.customer_name,
    organizations: (row.organizations ?? []) as OrganizationId[],
    productSummary: row.product_summary,
    totalQuantity: Number(row.total_quantity),
    amount: Number(row.amount),
    paymentMethod: row.payment_method as PaymentMethod,
    date: row.txn_date,
    status: row.status,
  };
}

export function mapAdminSettingsRow(row: any): AdminSettings {
  return {
    staffName: row.staff_name,
    roleTitle: row.role_title,
    email: row.email,
    phone: row.phone,
    lowStockNotifications: Boolean(row.low_stock_notifications),
    newOrderAlerts: Boolean(row.new_order_alerts),
    dailyBIDigest: Boolean(row.daily_bi_digest),
    currency: row.currency === 'USD' ? 'USD' : 'PHP',
    defaultOrganization: row.default_organization ?? 'all',
    compactTables: Boolean(row.compact_tables),
  };
}

export async function fetchPublicCatalog(): Promise<{
  products: Product[];
  suppliers: Supplier[];
}> {
  if (!supabase) return { products: [], suppliers: [] };

  const [supRes, prodRes, revRes] = await Promise.all([
    supabase.from('suppliers').select('*').order('id'),
    supabase.from('products').select('*').order('id'),
    supabase.from('product_reviews').select('*').order('created_at', { ascending: false }),
  ]);

  if (supRes.error) throw supRes.error;
  if (prodRes.error) throw prodRes.error;
  if (revRes.error) throw revRes.error;

  const reviewsByProduct = new Map<string, ProductReview[]>();
  for (const r of revRes.data ?? []) {
    const list = reviewsByProduct.get(r.product_id) ?? [];
    list.push({
      id: r.id,
      author: r.author,
      rating: Number(r.rating),
      date: r.review_date,
      comment: r.comment,
    });
    reviewsByProduct.set(r.product_id, list);
  }

  return {
    suppliers: (supRes.data ?? []).map(mapSupplierRow),
    products: (prodRes.data ?? []).map((p) =>
      mapProductRow(p, reviewsByProduct.get(p.id) ?? [])
    ),
  };
}

export async function fetchUserRole(userId: string): Promise<UserRole> {
  if (!supabase) return 'customer';
  const { data } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle();
  return data?.role === 'admin' ? 'admin' : 'customer';
}

export async function fetchAuthenticatedData(userId: string, role: UserRole) {
  if (!supabase) return null;

  const [custRes, ordersRes, itemsRes, txnRes] = await Promise.all([
    supabase.from('customers').select('*').order('joined_date', { ascending: false }),
    supabase.from('orders').select('*').order('created_at', { ascending: false }),
    supabase.from('order_items').select('*'),
    supabase.from('transactions').select('*').order('txn_date', { ascending: false }),
  ]);

  const customers = (custRes.data ?? []).map(mapCustomerRow);
  let myCustomerRow = (custRes.data ?? []).find((c) => c.auth_user_id === userId);

  // Ensure every authenticated user has a linked row in public.customers (with a real UUID)
  if (!myCustomerRow) {
    const { data: userData } = await supabase.auth.getUser();
    const authUser = userData.user;
    if (authUser && authUser.id === userId) {
      const email = authUser.email ?? `${userId}@velotech.local`;
      const metaName =
        (authUser.user_metadata?.name as string | undefined) ||
        email.split('@')[0] ||
        'VeloTech Customer';
      const { data: inserted } = await supabase
        .from('customers')
        .insert({
          auth_user_id: userId,
          name: metaName,
          email,
          phone: (authUser.user_metadata?.phone as string | undefined) ?? '',
          address: (authUser.user_metadata?.address as string | undefined) ?? '',
          favorite_organization:
            (authUser.user_metadata?.favorite_organization as string | undefined) ??
            'mountain-bikes',
        })
        .select('*')
        .maybeSingle();

      if (inserted) {
        myCustomerRow = inserted;
        customers.unshift(mapCustomerRow(inserted));
      }
    }
  }

  const activeCustomerId = myCustomerRow?.id ?? customers[0]?.id ?? '';

  let cart: CartItem[] = [];
  if (myCustomerRow?.id) {
    const cartRes = await supabase
      .from('cart_items')
      .select('*')
      .eq('customer_id', myCustomerRow.id);
    cart = (cartRes.data ?? []).map((c) => ({
      productId: c.product_id,
      quantity: Number(c.quantity),
      selectedSize: c.selected_size,
      selectedColor: c.selected_color,
    }));
  }

  const itemsByOrder = new Map<string, OrderItem[]>();
  for (const it of itemsRes.data ?? []) {
    const list = itemsByOrder.get(it.order_id) ?? [];
    list.push({
      productId: it.product_id,
      productName: it.product_name,
      sku: it.sku,
      organization: it.organization as OrganizationId,
      category: it.category,
      image: it.image,
      quantity: Number(it.quantity),
      unitPrice: Number(it.unit_price),
      selectedSize: it.selected_size,
      selectedColor: it.selected_color,
    });
    itemsByOrder.set(it.order_id, list);
  }

  const orders = (ordersRes.data ?? []).map((o) =>
    mapOrderRow(o, itemsByOrder.get(o.id) ?? [])
  );
  const transactions = (txnRes.data ?? []).map(mapTransactionRow);

  let adminSettings: AdminSettings | null = null;
  if (role === 'admin') {
    const settingsRes = await supabase
      .from('admin_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle();
    if (settingsRes.data) {
      adminSettings = mapAdminSettingsRow(settingsRes.data);
    }
  }

  return {
    customers,
    activeCustomerId,
    cart,
    orders,
    transactions,
    adminNotifications: role === 'admin' ? (await fetchAdminNotificationsRemote()) : [],
    adminSettings,
  };
}

export async function syncCartItemRemote(customerId: string, item: CartItem) {
  if (!supabase || !customerId) return;
  const { error } = await supabase.from('cart_items').upsert(
    {
      customer_id: customerId,
      product_id: item.productId,
      quantity: item.quantity,
      selected_size: item.selectedSize,
      selected_color: item.selectedColor,
    },
    { onConflict: 'customer_id,product_id,selected_size,selected_color' }
  );
  if (error) throw error;
}

export async function removeCartItemRemote(
  customerId: string,
  productId: string,
  size: string,
  color: string
) {
  if (!supabase || !customerId) return;
  await supabase
    .from('cart_items')
    .delete()
    .match({
      customer_id: customerId,
      product_id: productId,
      selected_size: size,
      selected_color: color,
    });
}

export async function clearCartRemote(customerId: string) {
  if (!supabase || !customerId) return;
  await supabase.from('cart_items').delete().eq('customer_id', customerId);
}

export async function upsertProductRemote(product: Product) {
  if (!supabase) return;
  await supabase.from('products').upsert({
    id: product.id,
    sku: product.sku,
    name: product.name,
    brand: product.brand,
    model: product.model,
    organization: product.organization,
    category: product.category,
    supplier_id: product.supplierId,
    supplier_name: product.supplierName,
    description: product.description,
    price: product.price,
    stock: product.stock,
    sold_quantity: product.soldQuantity,
    restock_level: product.restockLevel,
    image: product.image,
    specifications: product.specifications,
    sizes: product.sizes,
    colors: product.colors,
    status: product.status,
    featured: Boolean(product.featured),
    variant_stock: product.variantStock ?? {},
  });
}

export async function toggleProductStatusRemote(productId: string, nextStatus: ProductStatus) {
  if (!supabase) return;
  await supabase.from('products').update({ status: nextStatus }).eq('id', productId);
}

export async function deleteProductRemote(productId: string) {
  if (!supabase) return;
  await supabase.from('products').delete().eq('id', productId);
}

export async function restockProductRemote(productId: string, amount: number, size?: string, color?: string) {
  if (!supabase) return;
  const { error } = await supabase.rpc('restock_product', {
    p_product_id: productId,
    p_amount: amount,
    p_size: size ?? null,
    p_color: color ?? null,
  });
  if (error) throw error;
}

export async function upsertSupplierRemote(supplier: Supplier) {
  if (!supabase) return;
  await supabase.from('suppliers').upsert({
    id: supplier.id,
    name: supplier.name,
    contact_person: supplier.contactPerson,
    email: supplier.email,
    phone: supplier.phone,
    address: supplier.address,
    organizations: supplier.organizations,
    lead_time_days: supplier.leadTimeDays,
    payment_terms: supplier.paymentTerms,
    status: supplier.status,
  });
}

export async function toggleSupplierStatusRemote(
  supplierId: string,
  nextStatus: 'Active' | 'Inactive'
) {
  if (!supabase) return;
  await supabase.from('suppliers').update({ status: nextStatus }).eq('id', supplierId);
}

export async function toggleCustomerStatusRemote(
  customerId: string,
  nextStatus: 'Active' | 'Inactive'
) {
  if (!supabase) return;
  await supabase.from('customers').update({ status: nextStatus }).eq('id', customerId);
}

export async function updateCustomerProfileRemote(
  customerId: string,
  updates: Partial<Customer>
) {
  if (!supabase || !customerId) return;
  const payload: Record<string, unknown> = {};
  if (updates.name !== undefined) payload.name = updates.name;
  if (updates.email !== undefined) payload.email = updates.email;
  if (updates.phone !== undefined) payload.phone = updates.phone;
  if (updates.address !== undefined) payload.address = updates.address;
  if (updates.favoriteOrganization !== undefined)
    payload.favorite_organization = updates.favoriteOrganization;
  if (updates.avatar !== undefined) payload.avatar_url = updates.avatar;
  if (updates.preferredPayment !== undefined)
    payload.preferred_payment = updates.preferredPayment;
  if (updates.deliveryNotes !== undefined) payload.delivery_notes = updates.deliveryNotes;
  if (updates.riderProfile !== undefined) payload.rider_profile = updates.riderProfile;

  if (Object.keys(payload).length > 0) {
    await supabase.from('customers').update(payload).eq('id', customerId);
  }
}

export async function addReviewRemote(
  productId: string,
  customerId: string | null,
  review: Omit<ProductReview, 'id' | 'date'>
) {
  if (!supabase) return;
  await supabase.from('product_reviews').insert({
    product_id: productId,
    customer_id: customerId,
    author: review.author,
    rating: review.rating,
    comment: review.comment,
  });
}


export async function cancelCustomerOrderRemote(orderId: string) {
  if (!supabase) return;
  const { error } = await supabase.rpc('cancel_customer_order', { p_order_id: orderId });
  if (error) throw error;
}

export async function fetchAdminNotificationsRemote(): Promise<AdminNotification[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('admin_notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(30);
  if (error) throw error;
  return (data ?? []).map((row: any) => ({
    id: row.id,
    type: row.type,
    title: row.title,
    message: row.message,
    orderId: row.order_id ?? null,
    customerId: row.customer_id ?? null,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  }));
}

export async function markAdminNotificationReadRemote(notificationId: string) {
  if (!supabase) return;
  const { error } = await supabase.from('admin_notifications')
    .update({ is_read: true }).eq('id', notificationId);
  if (error) throw error;
}

export async function placeOrderRemote(payload: {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  deliveryAddress: string;
  paymentMethod: PaymentMethod;
}): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('place_order', {
    p_customer_name: payload.customerName,
    p_customer_email: payload.customerEmail,
    p_customer_phone: payload.customerPhone,
    p_delivery_address: payload.deliveryAddress,
    p_payment_method: payload.paymentMethod,
  });
  if (error) throw error;
  return typeof data === 'string' ? data : null;
}

export async function updateOrderStatusRemote(
  orderId: string,
  orderStatus: OrderStatus,
  paymentStatus: PaymentStatus
) {
  if (!supabase) return;
  // Read back the authoritative payment state: Supabase also enforces
  // Delivered = Paid and completes its transaction in the same update.
  const { data: updated, error: orderError } = await supabase
    .from('orders')
    .update({ order_status: orderStatus, payment_status: paymentStatus })
    .eq('id', orderId)
    .select('id,payment_status,recorded_wallet_payment_status')
    .single();
  if (orderError) throw new Error(orderError.message);
  if (!updated) throw new Error('The updated order was not returned.');
  const txnStatus = updated.payment_status === 'Paid' ? 'Completed' : updated.payment_status === 'Refunded' ? 'Refunded' : 'Pending';
  const { error: txnError } = await supabase.from('transactions')
    .update({ status: txnStatus }).eq('order_id', orderId).neq('status', txnStatus);
  if (txnError) throw new Error(txnError.message);
  return {
    paymentStatus: updated.payment_status as PaymentStatus,
    recordedWalletPaymentStatus: (updated.recorded_wallet_payment_status ?? undefined) as PaymentStatus | undefined,
  };
}

export async function updateAdminSettingsRemote(settings: AdminSettings) {
  if (!supabase) return;
  await supabase
    .from('admin_settings')
    .update({
      staff_name: settings.staffName,
      role_title: settings.roleTitle,
      email: settings.email,
      phone: settings.phone,
      low_stock_notifications: settings.lowStockNotifications,
      new_order_alerts: settings.newOrderAlerts,
      daily_bi_digest: settings.dailyBIDigest,
      currency: settings.currency,
      default_organization: settings.defaultOrganization,
      compact_tables: settings.compactTables,
    })
    .eq('id', 1);
}
