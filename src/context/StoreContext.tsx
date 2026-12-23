import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdminSettings,
  AdminNotification,
  CartItem,
  Customer,
  Order,
  OrderStatus,
  OrganizationId,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductReview,
  ScreenId,
  Supplier,
  Transaction,
  UserRole,
} from '../types';
import {
  INITIAL_ADMIN_SETTINGS,
  INITIAL_CUSTOMERS,
  INITIAL_ORDERS,
  INITIAL_PRODUCTS,
  INITIAL_SUPPLIERS,
  INITIAL_TRANSACTIONS,
} from '../data/initialDatabase';

import { isSupabaseConfigured, supabase } from '../lib/supabase';
import {
  addReviewRemote,
  clearCartRemote,
  cancelCustomerOrderRemote,
  fetchAdminNotificationsRemote,
  markAdminNotificationReadRemote,
  deleteProductRemote,
  fetchAuthenticatedData,
  fetchPublicCatalog,
  fetchUserRole,
  placeOrderRemote,
  removeCartItemRemote,
  restockProductRemote,
  syncCartItemRemote,
  toggleCustomerStatusRemote,
  toggleProductStatusRemote,
  toggleSupplierStatusRemote,
  updateAdminSettingsRemote,
  updateCustomerProfileRemote,
  updateOrderStatusRemote,
  upsertProductRemote,
  upsertSupplierRemote,
} from '../lib/supabaseStore';

const STORAGE_KEY = 'velotech_central_db_v2';

interface PersistedState {
  products: Product[];
  suppliers: Supplier[];
  customers: Customer[];
  orders: Order[];
  transactions: Transaction[];
  cart: CartItem[];
  adminSettings: AdminSettings;
  activeCustomerId: string;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.products)) {
        return {
          products: parsed.products,
          suppliers: parsed.suppliers ?? INITIAL_SUPPLIERS,
          customers: parsed.customers ?? INITIAL_CUSTOMERS,
          orders: parsed.orders ?? INITIAL_ORDERS,
          transactions: parsed.transactions ?? INITIAL_TRANSACTIONS,
          cart: parsed.cart ?? [],
          adminSettings: parsed.adminSettings ?? INITIAL_ADMIN_SETTINGS,
          activeCustomerId: parsed.activeCustomerId ?? 'CUST-101',
        };
      }
    }
  } catch {
    // fallback to seed database
  }
  return {
    products: INITIAL_PRODUCTS,
    suppliers: INITIAL_SUPPLIERS,
    customers: INITIAL_CUSTOMERS,
    orders: INITIAL_ORDERS,
    transactions: INITIAL_TRANSACTIONS,
    cart: [],
    adminSettings: INITIAL_ADMIN_SETTINGS,
    activeCustomerId: 'CUST-101',
  };
}

type PendingAction =
  | { type: 'add-to-cart'; productId: string; quantity: number; size?: string; color?: string }
  | { type: 'buy-now'; productId: string; quantity: number; size?: string; color?: string }
  | { type: 'navigate'; screen: ScreenId }
  | null;

interface StoreContextValue {
  // Auth & Navigation
  isAuthenticated: boolean;
  isLoading: boolean;
  role: UserRole;
  screen: ScreenId;
  setScreen: (s: ScreenId) => void;
  authMode: 'login' | 'signup';
  setAuthMode: (m: 'login' | 'signup') => void;
  openAuth: (mode: 'login' | 'signup') => void;
  loginAs: (role: UserRole, customerId?: string) => void;
  loginWithSupabase: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  registerCustomer: (payload: {
    name: string;
    email: string;
    phone: string;
    address: string;
    favoriteOrganization: OrganizationId;
    password?: string;
  }) => Promise<{ ok: boolean; needsConfirmation?: boolean; error?: string }>;
  logout: () => void;
  showLogoutModal: boolean;
  setShowLogoutModal: (v: boolean) => void;
  pendingAuthMessage: string | null;
  clearPendingAuth: () => void;

  // Organization Selection (Centralized Multi-Org Filter)
  selectedOrg: OrganizationId | 'all';
  setSelectedOrg: (org: OrganizationId | 'all') => void;

  // Data Entities
  products: Product[];
  suppliers: Supplier[];
  customers: Customer[];
  orders: Order[];
  transactions: Transaction[];
  adminNotifications: AdminNotification[];
  cart: CartItem[];
  adminSettings: AdminSettings;
  activeCustomer: Customer;

  // Selection states for detail/edit screens
  selectedProductId: string | null;
  setSelectedProductId: (id: string | null) => void;
  editingProductId: string | null;
  setEditingProductId: (id: string | null) => void;
  lastPlacedOrderId: string | null;

  // Toast Notification
  toast: { message: string; type: 'success' | 'info' | 'warning' } | null;
  showToast: (message: string, type?: 'success' | 'info' | 'warning') => void;

  // Customer Actions
  addToCart: (productId: string, quantity?: number, size?: string, color?: string) => void;
  buyNow: (productId: string, quantity?: number, size?: string, color?: string) => void;
  updateCartQuantity: (productId: string, size: string, color: string, delta: number) => void;
  removeFromCart: (productId: string, size: string, color: string) => void;
  clearCart: () => void;
  cancelOrder: (orderId: string) => Promise<void>;
  markAdminNotificationRead: (notificationId: string) => void;
  placeOrder: (payload: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    deliveryAddress: string;
    paymentMethod: PaymentMethod;
  }) => Promise<Order | null>;
  addReview: (productId: string, review: Omit<ProductReview, 'id' | 'date'>) => void;
  updateActiveCustomerProfile: (updates: Partial<Customer>) => void;

  // Admin Management Actions
  saveProduct: (product: Omit<Product, 'id' | 'soldQuantity' | 'reviews'>, existingId?: string | null) => void;
  deleteOrToggleProduct: (productId: string, mode: 'toggle' | 'delete') => void;
  restockProduct: (productId: string, amount: number, size?: string, color?: string) => void;
  saveSupplier: (supplier: Omit<Supplier, 'id'>, existingId?: string | null) => void;
  toggleSupplierStatus: (supplierId: string) => void;
  toggleCustomerStatus: (customerId: string) => void;
  updateOrderAndTransactionStatus: (
    orderId: string,
    orderStatus: OrderStatus,
    paymentStatus: PaymentStatus
  ) => Promise<void>;
  updateAdminSettings: (updates: Partial<AdminSettings>) => void;
  resetDatabase: () => void;
}

const FALLBACK_CUSTOMER: Customer = {
  id: 'CUST-GUEST',
  name: 'VeloTech Customer',
  email: '',
  phone: '',
  address: '',
  totalOrders: 0,
  totalPurchases: 0,
  status: 'Active',
  joinedDate: new Date().toISOString().slice(0, 10),
  favoriteOrganization: 'mountain-bikes',
};

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initial = useMemo(() => loadInitialState(), []);

  const [products, setProducts] = useState<Product[]>(initial.products);
  const productsRef=useRef(products);
  useEffect(()=>{productsRef.current=products;},[products]);
  const [suppliers, setSuppliers] = useState<Supplier[]>(initial.suppliers);
  const [customers, setCustomers] = useState<Customer[]>(initial.customers);
  const [orders, setOrders] = useState<Order[]>(initial.orders);
  const [transactions, setTransactions] = useState<Transaction[]>(initial.transactions);
  const [adminNotifications, setAdminNotifications] = useState<AdminNotification[]>([]);
  const [cart, setCart] = useState<CartItem[]>(initial.cart);
  const [adminSettings, setAdminSettings] = useState<AdminSettings>(initial.adminSettings);
  const [activeCustomerId, setActiveCustomerId] = useState<string>(initial.activeCustomerId);

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [role, setRole] = useState<UserRole>('customer');
  const [screen, setScreenState] = useState<ScreenId>('customer-home');
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [selectedOrg, setSelectedOrgState] = useState<OrganizationId | 'all'>(
    initial.adminSettings.defaultOrganization || 'all'
  );
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [pendingAuthMessage, setPendingAuthMessage] = useState<string | null>(null);
  const loadTimerRef = useRef<number | null>(null);

  const triggerLoading = (ms = 320) => {
    if (loadTimerRef.current) window.clearTimeout(loadTimerRef.current);
    setIsLoading(true);
    loadTimerRef.current = window.setTimeout(() => {
      setIsLoading(false);
    }, ms);
  };

  useEffect(() => {
    triggerLoading(450);
    return () => {
      if (loadTimerRef.current) window.clearTimeout(loadTimerRef.current);
    };
  }, []);

  // Hydrate catalog & auth session from Supabase when configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let active = true;
    const hydratePublic = async () => {
      try {
        const { products: remoteProds, suppliers: remoteSups } = await fetchPublicCatalog();
        if (!active) return;
        if (remoteProds.length > 0) setProducts(remoteProds);
        if (remoteSups.length > 0) setSuppliers(remoteSups);
      } catch (err) {
        console.warn('Supabase public catalog fetch skipped:', err);
      }
    };

    const hydrateSession = async (userId: string) => {
      try {
        const nextRole = await fetchUserRole(userId);
        const data = await fetchAuthenticatedData(userId, nextRole);
        if (!active || !data) return;
        setRole(nextRole);
        setIsAuthenticated(true);
        if (nextRole === 'admin') {
          setScreenState((prev) =>
            prev === 'customer-home' || prev === 'login' ? 'admin-dashboard' : prev
          );
        }
        if (data.customers.length > 0) setCustomers(data.customers);
        if (data.activeCustomerId) setActiveCustomerId(data.activeCustomerId);
        setCart(data.cart);
        setOrders(data.orders);
        setTransactions(data.transactions);
        setAdminNotifications(data.adminNotifications ?? []);
        if (data.adminSettings) setAdminSettings(data.adminSettings);
      } catch (err) {
        console.warn('Supabase session hydration error:', err);
      }
    };

    hydratePublic();
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        hydrateSession(data.session.user.id);
      }
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        hydrateSession(session.user.id);
      } else {
        setIsAuthenticated(false);
        setRole('customer');
        setCart([]);
      }
    });

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const client=supabase;
    if (!isAuthenticated || role !== 'admin' || !isSupabaseConfigured || !client) return;
    let active=true;
    let refreshing=false;
    // Read live stock along with the notification feed, so customer purchases
    // and cancellations update the admin's variant alerts without a page reload.
    const refreshStock=async()=>{
      const snapshot=new Map(productsRef.current.map(p=>[p.id,p]));
      const levels=new Map<string,{stock:number;variantStock:Record<string,number>;restockLevel:number;soldQuantity:number;status:Product['status']}>();
      for(let offset=0;;offset+=500){
        const {data,error}=await client.from('products')
          .select('id,stock,variant_stock,restock_level,sold_quantity,status').order('id').range(offset,offset+499);
        if(error)throw error;
        const page=data??[];
        page.forEach(row=>levels.set(row.id,{stock:Number(row.stock),variantStock:(row.variant_stock??{}) as Record<string,number>,restockLevel:Number(row.restock_level??5),soldQuantity:Number(row.sold_quantity??0),status:row.status==='Inactive'?'Inactive':'Active'}));
        if(page.length<500)break;
      }
      if(active)setProducts(prev=>prev.map(p=>{const next=levels.get(p.id);return next&&snapshot.get(p.id)===p?{...p,...next}:p;}));
    };
    const refreshNotifications = () => {
      if(refreshing)return;
      refreshing=true;
      void Promise.allSettled([
        fetchAdminNotificationsRemote().then(rows=>{if(active)setAdminNotifications(rows);}),
        refreshStock(),
      ]).then(results=>results.forEach(result=>{if(result.status==='rejected')console.warn('Admin stock/notification refresh failed:',result.reason);}))
        .finally(()=>{refreshing=false;});
    };
    refreshNotifications();
    const intervalId = window.setInterval(refreshNotifications, 15000);
    return () => {active=false;window.clearInterval(intervalId);};
  }, [isAuthenticated, role]);

  const setScreen = (nextScreen: ScreenId) => {
    const protectedCustomerScreens: ScreenId[] = [
      'cart',
      'checkout',
      'order-confirmation',
      'customer-orders',
      'customer-profile',
    ];
    if (!isAuthenticated && protectedCustomerScreens.includes(nextScreen)) {
      setPendingAction({ type: 'navigate', screen: nextScreen });
      setPendingAuthMessage('Please log in to view your cart, orders, or profile.');
      showToast('Please log in to continue.', 'info');
      triggerLoading(240);
      setScreenState('login');
      return;
    }
    if (!isAuthenticated && nextScreen.startsWith('admin-')) {
      setPendingAction(null);
      setPendingAuthMessage('Please log in as Organization Admin (Lumabang, Alan) to access management.');
      triggerLoading(240);
      setScreenState('login');
      return;
    }
    if (nextScreen === 'login') {
      setScreenState('login');
      return;
    }
    triggerLoading(300);
    setScreenState(nextScreen);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const setSelectedOrg = (org: OrganizationId | 'all') => {
    if (org !== selectedOrg) {
      triggerLoading(260);
    }
    setSelectedOrgState(org);
  };

  const clearPendingAuth = () => {
    setPendingAction(null);
    setPendingAuthMessage(null);
  };

  const openAuth = (mode: 'login' | 'signup') => {
    setAuthMode(mode);
    setScreenState('login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const [selectedProductId, setSelectedProductId] = useState<string | null>('MTB-001');
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [lastPlacedOrderId, setLastPlacedOrderId] = useState<string | null>(null);
  const [showLogoutModal, setShowLogoutModal] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' | 'warning' } | null>(
    null
  );

  useEffect(() => {
    try {
      const payload: PersistedState = {
        products,
        suppliers,
        customers,
        orders,
        transactions,

        cart,
        adminSettings,
        activeCustomerId,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [products, suppliers, customers, orders, transactions, cart, adminSettings, activeCustomerId]);

  const showToast = (message: string, type: 'success' | 'info' | 'warning' = 'success') => {
    setToast({ message, type });
    window.setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  };

  const activeCustomer = useMemo(
    () => customers.find((c) => c.id === activeCustomerId) ?? customers[0] ?? FALLBACK_CUSTOMER,
    [customers, activeCustomerId]
  );

  const getVariantStock = (product: Product, size: string, color: string) =>
    product.variantStock?.[`${size}::${color}`] ?? product.stock;

  const commitAddToCart = (productId: string, quantity = 1, size?: string, color?: string) => {
    const product = products.find((p) => p.id === productId);
    if (!product || product.status === 'Inactive') {
      showToast('This product is currently unavailable.', 'warning');
      return false;
    }
    const chosenSize = size || product.sizes[0] || 'Standard';
    const chosenColor = color || product.colors[0] || 'Default';
    const variantAvailable = getVariantStock(product, chosenSize, chosenColor);
    if (variantAvailable <= 0) {
      showToast('The selected size and color are out of stock.', 'warning');
      return false;
    }

    setCart((prev) => {
      const existing = prev.find(
        (item) =>
          item.productId === productId &&
          item.selectedSize === chosenSize &&
          item.selectedColor === chosenColor
      );
      if (existing) {
        return prev.map((item) =>
          item.productId === productId &&
          item.selectedSize === chosenSize &&
          item.selectedColor === chosenColor
            ? { ...item, quantity: Math.min(variantAvailable, item.quantity + quantity) }
            : item
        );
      }
      return [
        ...prev,
        {
          productId,
          quantity: Math.min(variantAvailable, quantity),
          selectedSize: chosenSize,
          selectedColor: chosenColor,
        },
      ];
    });
    if (isSupabaseConfigured && activeCustomer?.id && activeCustomer.id !== 'CUST-GUEST') {
      const currentQty =
        cart.find(
          (i) =>
            i.productId === productId &&
            i.selectedSize === chosenSize &&
            i.selectedColor === chosenColor
        )?.quantity ?? 0;
      void syncCartItemRemote(activeCustomer.id, {
        productId,
        quantity: Math.min(variantAvailable, currentQty + quantity),
        selectedSize: chosenSize,
        selectedColor: chosenColor,
      });
    }
    showToast(`Added "${product.name}" to your cart.`, 'success');
    return true;
  };

  const loginAs = (nextRole: UserRole, customerId?: string) => {
    setRole(nextRole);
    setIsAuthenticated(true);
    setPendingAuthMessage(null);

    if (nextRole === 'customer') {
      if (customerId) setActiveCustomerId(customerId);
      setSelectedOrgState('all');
      const action = pendingAction;
      setPendingAction(null);

      triggerLoading(360);
      if (action?.type === 'add-to-cart') {
        commitAddToCart(action.productId, action.quantity, action.size, action.color);
        setScreenState('customer-home');
      } else if (action?.type === 'buy-now') {
        commitAddToCart(action.productId, action.quantity, action.size, action.color);
        setScreenState('checkout');
      } else if (action?.type === 'navigate') {
        setScreenState(action.screen);
      } else {
        setScreenState('customer-home');
        showToast('Welcome to VeloTech Storefront!', 'success');
      }
    } else {
      setPendingAction(null);
      setSelectedOrgState(adminSettings.defaultOrganization || 'all');
      triggerLoading(380);
      setScreenState('admin-dashboard');
      showToast(`Signed in as ${adminSettings.staffName} (Organization Admin)`, 'info');
    }
  };

  const loginWithSupabase = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isSupabaseConfigured || !supabase) {
      return { ok: false, error: 'Supabase is not configured.' };
    }
    const normalized =
      email.trim().toLowerCase() === 'admin'
        ? 'alan.lumabang@velotech.com'
        : email.trim();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalized,
      password,
    });
    if (error || !data.user) {
      const rawMsg = error?.message ?? 'Invalid email or password.';
      if (
        normalized.toLowerCase() === 'alan.lumabang@velotech.com' &&
        rawMsg.toLowerCase().includes('invalid login credentials')
      ) {
        return {
          ok: false,
          error:
            'Default admin user is not created in Supabase Auth yet. Create alan.lumabang@velotech.com (password: admin123) in Supabase → Authentication → Users with Auto Confirm User enabled.',
        };
      }
      return { ok: false, error: rawMsg };
    }
    const nextRole = await fetchUserRole(data.user.id);
    if (
      normalized.toLowerCase() === 'alan.lumabang@velotech.com' &&
      nextRole !== 'admin'
    ) {
      await supabase.auth.signOut();
      return {
        ok: false,
        error:
          "Your Supabase profile role is still 'customer'. Run `update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'alan.lumabang@velotech.com');` in Supabase SQL Editor, then sign in again.",
      };
    }
    const workspace = await fetchAuthenticatedData(data.user.id, nextRole);
    if (workspace) {
      if (workspace.customers.length > 0) setCustomers(workspace.customers);
      if (workspace.activeCustomerId) setActiveCustomerId(workspace.activeCustomerId);
      setCart(workspace.cart);
      setOrders(workspace.orders);
      setTransactions(workspace.transactions);
      if (workspace.adminSettings) setAdminSettings(workspace.adminSettings);
    }
    loginAs(nextRole, workspace?.activeCustomerId);
    return { ok: true };
  };

  const registerCustomer = async (payload: {
    name: string;
    email: string;
    phone: string;
    address: string;
    favoriteOrganization: OrganizationId;
    password?: string;
  }): Promise<{ ok: boolean; needsConfirmation?: boolean; error?: string }> => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: payload.email.trim(),
        password: payload.password || 'velotech123',
        options: {
          data: {
            name: payload.name.trim(),
            phone: payload.phone.trim(),
            address: payload.address.trim(),
            favorite_organization: payload.favoriteOrganization,
          },
        },
      });
      if (error) {
        const msg = error.message.toLowerCase().includes('rate limit')
          ? 'Supabase email rate limit reached. Turn OFF "Confirm email" in Supabase → Authentication → Providers → Email to allow instant sign-ups.'
          : error.message;
        showToast(msg, 'warning');
        return { ok: false, error: msg };
      }
      if (!data.session) {
        const msg = 'Account created! Please check your email to confirm your address, then sign in.';
        showToast(msg, 'info');
        setAuthMode('login');
        return { ok: true, needsConfirmation: true };
      }
      if (data.user) {
        const workspace = await fetchAuthenticatedData(data.user.id, 'customer');
        if (workspace) {
          if (workspace.customers.length > 0) setCustomers(workspace.customers);
          if (workspace.activeCustomerId) setActiveCustomerId(workspace.activeCustomerId);
        }
        loginAs('customer', workspace?.activeCustomerId);
        return { ok: true };
      }
    }

    const normalizedEmail = payload.email.trim().toLowerCase();
    const exists = customers.some((c) => c.email.toLowerCase() === normalizedEmail);
    if (exists) {
      const msg = 'An account with this email already exists. Please sign in.';
      showToast(msg, 'warning');
      setAuthMode('login');
      return { ok: false, error: msg };
    }

    const newId = `CUST-${101 + customers.length}`;
    const today = new Date().toISOString().slice(0, 10);
    const newCustomer: Customer = {
      id: newId,
      name: payload.name.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      address: payload.address.trim(),
      totalOrders: 0,
      totalPurchases: 0,
      status: 'Active',
      joinedDate: today,
      favoriteOrganization: payload.favoriteOrganization,
    };

    setCustomers((prev) => [newCustomer, ...prev]);
    setActiveCustomerId(newId);
    setRole('customer');
    setIsAuthenticated(true);
    setPendingAuthMessage(null);
    setAuthMode('login');

    const action = pendingAction;
    setPendingAction(null);
    triggerLoading(360);

    if (action?.type === 'add-to-cart') {
      commitAddToCart(action.productId, action.quantity, action.size, action.color);
      setScreenState('customer-home');
    } else if (action?.type === 'buy-now') {
      commitAddToCart(action.productId, action.quantity, action.size, action.color);
      setScreenState('checkout');
    } else if (action?.type === 'navigate') {
      setScreenState(action.screen);
    } else {
      setScreenState('customer-home');
    }
    showToast(`Welcome to VeloTech, ${newCustomer.name}! Account created.`, 'success');
    return { ok: true };
  };

  const logout = () => {
    if (isSupabaseConfigured && supabase) {
      void supabase.auth.signOut();
    }
    setShowLogoutModal(false);
    setIsAuthenticated(false);
    setRole('customer');
    setPendingAction(null);
    setPendingAuthMessage(null);
    triggerLoading(260);
    setScreenState('customer-home');
    showToast('You have been logged out. Browsing as guest.', 'info');
  };

  const addToCart = (productId: string, quantity = 1, size?: string, color?: string) => {
    if (!isAuthenticated) {
      setPendingAction({ type: 'add-to-cart', productId, quantity, size, color });
      setPendingAuthMessage('Please log in to add products to your shopping cart.');
      showToast('Please log in to add items to your cart.', 'info');
      triggerLoading(240);
      setScreenState('login');
      return;
    }
    commitAddToCart(productId, quantity, size, color);
  };

  const buyNow = (productId: string, quantity = 1, size?: string, color?: string) => {
    if (!isAuthenticated) {
      setPendingAction({ type: 'buy-now', productId, quantity, size, color });
      setPendingAuthMessage('Please log in to purchase products and proceed to checkout.');
      showToast('Please log in to buy this product.', 'info');
      triggerLoading(240);
      setScreenState('login');
      return;
    }
    const ok = commitAddToCart(productId, quantity, size, color);
    if (ok) {
      triggerLoading(300);
      setScreenState('checkout');
    }
  };

  const updateCartQuantity = (productId: string, size: string, color: string, delta: number) => {
    const product = products.find((p) => p.id === productId);
    const maxStock = product ? getVariantStock(product, size, color) : 99;
    const target = cart.find(
      (item) =>
        item.productId === productId &&
        item.selectedSize === size &&
        item.selectedColor === color
    );
    const computedNextQty = target ? Math.min(maxStock, target.quantity + delta) : 0;

    setCart((prev) =>
      prev
        .map((item) => {
          if (
            item.productId === productId &&
            item.selectedSize === size &&
            item.selectedColor === color
          ) {
            const nextQty = item.quantity + delta;
            if (nextQty <= 0) return null;
            return { ...item, quantity: Math.min(maxStock, nextQty) };
          }
          return item;
        })
        .filter((x): x is CartItem => x !== null)
    );

    if (isSupabaseConfigured && activeCustomer?.id && activeCustomer.id !== 'CUST-GUEST' && target) {
      if (computedNextQty <= 0) {
        void removeCartItemRemote(activeCustomer.id, productId, size, color);
      } else {
        void syncCartItemRemote(activeCustomer.id, {
          productId,
          quantity: computedNextQty,
          selectedSize: size,
          selectedColor: color,
        });
      }
    }
  };

  const removeFromCart = (productId: string, size: string, color: string) => {
    setCart((prev) =>
      prev.filter(
        (item) =>
          !(
            item.productId === productId &&
            item.selectedSize === size &&
            item.selectedColor === color
          )
      )
    );
    if (isSupabaseConfigured && activeCustomer?.id && activeCustomer.id !== 'CUST-GUEST') {
      void removeCartItemRemote(activeCustomer.id, productId, size, color);
    }
    showToast('Item removed from cart.', 'info');
  };

  const clearCart = () => {
    setCart([]);
    if (isSupabaseConfigured && activeCustomer?.id && activeCustomer.id !== 'CUST-GUEST') {
      void clearCartRemote(activeCustomer.id);
    }
  };

  const placeOrder = async (payload: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    deliveryAddress: string;
    paymentMethod: PaymentMethod;
  }): Promise<Order | null> => {
    if (cart.length === 0) return null;

    const orderItems = cart
      .map((c) => {
        const prod = products.find((p) => p.id === c.productId);
        if (!prod) return null;
        return {
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          organization: prod.organization,
          category: prod.category,
          image: prod.image,
          quantity: c.quantity,
          unitPrice: prod.price,
          selectedSize: c.selectedSize,
          selectedColor: c.selectedColor,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (orderItems.length === 0) return null;

    const subtotal = orderItems.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
    const shippingFee = subtotal >= 15000 ? 0 : 250;
    const total = subtotal + shippingFee;
    const today = new Date().toISOString().slice(0, 10);
    const orderNum = 1049 + orders.length;
    let orderId = `ORD-2026-${orderNum}`;
    const txnId = `TXN-${9041 + transactions.length}`;

    if (isSupabaseConfigured && supabase) {
      try {
        let targetCustomerId = activeCustomer?.id;
        const isUuid =
          typeof targetCustomerId === 'string' &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
            targetCustomerId
          );
        if (!isUuid) {
          const { data: userData } = await supabase.auth.getUser();
          if (userData.user) {
            const workspace = await fetchAuthenticatedData(userData.user.id, role);
            if (workspace?.activeCustomerId) {
              targetCustomerId = workspace.activeCustomerId;
              setActiveCustomerId(workspace.activeCustomerId);
              if (workspace.customers.length > 0) setCustomers(workspace.customers);
            }
          }
        }
        if (targetCustomerId && targetCustomerId !== 'CUST-GUEST') {
          await Promise.all(
            cart.map((item) => syncCartItemRemote(targetCustomerId!, item))
          );
        }
        const remoteOrderId = await placeOrderRemote(payload);
        if (remoteOrderId) {
          orderId = remoteOrderId;
        }
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : (err as { message?: string } | null)?.message ||
              'Unable to place order. Please try again.';
        showToast(message, 'warning');
        return null;
      }
    }

    const walletCheckout = ['GCash','PayMaya','Go-Tyme','GCash / E-Wallet'].includes(payload.paymentMethod);
    const paymentStatus: PaymentStatus = 'Pending';

    const newOrder: Order = {
      id: orderId,
      customerId: activeCustomer.id,
      customerName: payload.customerName,
      customerEmail: payload.customerEmail,
      customerPhone: payload.customerPhone,
      deliveryAddress: payload.deliveryAddress,
      items: orderItems,
      subtotal,
      shippingFee,
      total,
      paymentMethod: payload.paymentMethod,
      paymentStatus,
      recordedWalletPaymentStatus: walletCheckout ? 'Paid' : undefined,
      orderStatus: walletCheckout ? 'Processing' : 'Pending',
      orderDate: today,
      createdAt: new Date().toISOString(),
    };

    const newTxn: Transaction = {
      id: txnId,
      orderId,
      customerId: activeCustomer.id,
      customerName: payload.customerName,
      organizations: Array.from(new Set(orderItems.map((i) => i.organization))),
      productSummary:
        orderItems.length === 1
          ? orderItems[0].productName
          : `${orderItems[0].productName} (+${orderItems.length - 1} more)`,
      totalQuantity: orderItems.reduce((s, i) => s + i.quantity, 0),
      amount: total,
      paymentMethod: payload.paymentMethod,
      date: today,
      status: 'Pending',
    };

    // Centralized DB Sync: Deduct stock & update soldQuantity
    setProducts((prev) =>
      prev.map((p) => {
        const orderedQty = orderItems
          .filter((it) => it.productId === p.id)
          .reduce((s, it) => s + it.quantity, 0);
        if (orderedQty === 0) return p;
        const variantStock = { ...(p.variantStock ?? {}) };
        orderItems.filter((it) => it.productId === p.id).forEach((it) => {
          const key = `${it.selectedSize}::${it.selectedColor}`;
          if (key in variantStock) variantStock[key] = Math.max(0, (variantStock[key] ?? 0) - it.quantity);
        });
        return {
          ...p,
          stock: Math.max(0, p.stock - orderedQty),
          variantStock,
          soldQuantity: p.soldQuantity + orderedQty,
        };
      })
    );

    // Centralized DB Sync: Update customer totals
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === activeCustomer.id
          ? {
              ...c,
              name: payload.customerName,
              email: payload.customerEmail,
              phone: payload.customerPhone,
              address: payload.deliveryAddress,
              totalOrders: c.totalOrders + 1,
              totalPurchases: c.totalPurchases + total,
            }
          : c
      )
    );

    setOrders((prev) => [newOrder, ...prev]);
    setTransactions((prev) => [newTxn, ...prev]);
    setCart([]);
    setLastPlacedOrderId(orderId);
    setScreen('order-confirmation');
    showToast(`Order ${orderId} confirmed & synced with VeloTech Central DB!`, 'success');
    return newOrder;
  };

  const addReview = (productId: string, review: Omit<ProductReview, 'id' | 'date'>) => {
    const today = new Date().toISOString().slice(0, 10);
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
              ...p,
              reviews: [
                { id: `rev-${Date.now()}`, date: today, ...review },
                ...p.reviews,
              ],
            }
          : p
      )
    );
    if (isSupabaseConfigured) {
      void addReviewRemote(productId, activeCustomer?.id ?? null, review);
    }
    showToast('Thank you for your product review!', 'success');
  };

  const updateActiveCustomerProfile = (updates: Partial<Customer>) => {
    setCustomers((prev) =>
      prev.map((c) => (c.id === activeCustomer.id ? { ...c, ...updates } : c))
    );
    if (isSupabaseConfigured && activeCustomer?.id && activeCustomer.id !== 'CUST-GUEST') {
      void updateCustomerProfileRemote(activeCustomer.id, updates);
    }
    showToast('Customer profile updated.', 'success');
  };

  const saveProduct = (
    productData: Omit<Product, 'id' | 'soldQuantity' | 'reviews'>,
    existingId?: string | null
  ) => {
    if (existingId) {
      const existing = products.find((p) => p.id === existingId);
      setProducts((prev) =>
        prev.map((p) => (p.id === existingId ? { ...p, ...productData } : p))
      );
      if (isSupabaseConfigured && existing) {
        void upsertProductRemote({ ...existing, ...productData });
      }
      showToast(`Updated "${productData.name}" in centralized catalog.`, 'success');
    } else {
      const prefix =
        productData.organization === 'mountain-bikes'
          ? 'MTB'
          : productData.organization === 'bmx-bikes'
          ? 'BMX'
          : productData.organization === 'bike-parts'
          ? 'PRT'
          : 'ACC';
      const newProduct: Product = {
        ...productData,
        id: `${prefix}-${String(products.length + 1).padStart(3, '0')}-${Date.now().toString().slice(-3)}`,
        soldQuantity: 0,
        reviews: [],
      };
      setProducts((prev) => [newProduct, ...prev]);
      if (isSupabaseConfigured) {
        void upsertProductRemote(newProduct);
      }
      showToast(`Added "${newProduct.name}" to ${productData.organization}.`, 'success');
    }
    setEditingProductId(null);
    setScreen('admin-products');
  };

  const deleteOrToggleProduct = (productId: string, mode: 'toggle' | 'delete') => {
    if (mode === 'delete') {
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      if (isSupabaseConfigured) void deleteProductRemote(productId);
      showToast('Product permanently removed from catalog.', 'info');
    } else {
      const target = products.find((p) => p.id === productId);
      const nextStatus = target?.status === 'Active' ? 'Inactive' : 'Active';
      setProducts((prev) =>
        prev.map((p) =>
          p.id === productId ? { ...p, status: nextStatus } : p
        )
      );
      if (isSupabaseConfigured) void toggleProductStatusRemote(productId, nextStatus);
      showToast('Product availability status updated.', 'success');
    }
  };

  const restockProduct = (productId: string, amount: number, size?: string, color?: string) => {
    const key = size !== undefined && color !== undefined ? `${size}::${color}` : null;
    setProducts((prev) => prev.map((p) => {
      if (p.id !== productId) return p;
      return { ...p, stock: p.stock + amount,
        variantStock: key ? { ...(p.variantStock ?? {}), [key]: (p.variantStock?.[key] ?? 0) + amount } : p.variantStock };
    }));
    if (isSupabaseConfigured) void restockProductRemote(productId, amount, size, color);
    showToast(`Restocked +${amount} units${size && color ? ` for ${size} / ${color}` : ''}.`, 'success');
  };

  const saveSupplier = (supplierData: Omit<Supplier, 'id'>, existingId?: string | null) => {
    if (existingId) {
      setSuppliers((prev) =>
        prev.map((s) => (s.id === existingId ? { ...s, ...supplierData } : s))
      );
      setProducts((prev) =>
        prev.map((p) =>
          p.supplierId === existingId ? { ...p, supplierName: supplierData.name } : p
        )
      );
      if (isSupabaseConfigured) {
        void upsertSupplierRemote({ id: existingId, ...supplierData });
      }
      showToast(`Updated supplier "${supplierData.name}".`, 'success');
    } else {
      const newSup: Supplier = {
        ...supplierData,
        id: `SUP-${String(suppliers.length + 1).padStart(3, '0')}`,
      };
      setSuppliers((prev) => [newSup, ...prev]);
      if (isSupabaseConfigured) {
        void upsertSupplierRemote(newSup);
      }
      showToast(`Added new supplier "${newSup.name}".`, 'success');
    }
  };

  const toggleSupplierStatus = (supplierId: string) => {
    const target = suppliers.find((s) => s.id === supplierId);
    const nextStatus = target?.status === 'Active' ? 'Inactive' : 'Active';
    setSuppliers((prev) =>
      prev.map((s) => (s.id === supplierId ? { ...s, status: nextStatus } : s))
    );
    if (isSupabaseConfigured) void toggleSupplierStatusRemote(supplierId, nextStatus);
    showToast('Supplier status updated.', 'success');
  };

  const toggleCustomerStatus = (customerId: string) => {
    const target = customers.find((c) => c.id === customerId);
    const nextStatus = target?.status === 'Active' ? 'Inactive' : 'Active';
    setCustomers((prev) =>
      prev.map((c) => (c.id === customerId ? { ...c, status: nextStatus } : c))
    );
    if (isSupabaseConfigured) void toggleCustomerStatusRemote(customerId, nextStatus);
    showToast('Customer account status updated.', 'success');
  };

  const cancelOrder = async (orderId: string) => {
    const target = orders.find((o) => o.id === orderId && o.customerId === activeCustomer.id);
    if (!target) throw new Error('Order not found.');
    if (!['Pending', 'Processing'].includes(target.orderStatus)) throw new Error('This order can no longer be cancelled. Please contact the store.');
    if (isSupabaseConfigured) await cancelCustomerOrderRemote(orderId);
    setOrders((prev) => prev.map((o) => o.id === orderId ? {
      ...o, orderStatus: 'Cancelled',
      paymentStatus: o.paymentStatus === 'Pending' && ['GCash','PayMaya','Go-Tyme','GCash / E-Wallet'].includes(o.paymentMethod)
        ? o.recordedWalletPaymentStatus ?? o.paymentStatus : o.paymentStatus,
    } : o));
    setProducts((prev) => prev.map((p) => {
      const restore = target.items.filter((it) => it.productId === p.id);
      if (!restore.length) return p;
      const qty = restore.reduce((sum, it) => sum + it.quantity, 0);
      const variantStock = { ...(p.variantStock ?? {}) };
      restore.forEach((it) => {
        const key = `${it.selectedSize}::${it.selectedColor}`;
        if (key in variantStock) variantStock[key] = (variantStock[key] ?? 0) + it.quantity;
      });
      return { ...p, stock: p.stock + qty, variantStock };
    }));
    if (!isSupabaseConfigured) setAdminNotifications((prev) => [{
      id: `local-${Date.now()}`, type: 'order_cancellation',
      title: 'Customer cancellation request',
      message: `${target.customerName} cancelled order ${orderId}. Review the order details.`,
      orderId, customerId: target.customerId, isRead: false, createdAt: new Date().toISOString(),
    }, ...prev]);
    showToast(`Order ${orderId} has been cancelled.`, 'success');
  };

  const markAdminNotificationRead = (notificationId: string) => {
    setAdminNotifications((prev) => prev.map((n) => n.id === notificationId ? { ...n, isRead: true } : n));
    if (isSupabaseConfigured) void markAdminNotificationReadRemote(notificationId);
  };

  const updateOrderAndTransactionStatus = async (
    orderId: string,
    orderStatus: OrderStatus,
    paymentStatus: PaymentStatus
  ) => {
    const target = orders.find(o => o.id === orderId);
    if (!target || role !== 'admin') {
      showToast('Order not found or administrator access required.', 'warning');
      return;
    }
    if (target.orderStatus === 'Cancelled' && orderStatus !== 'Cancelled') {
      showToast('Cancelled orders cannot change fulfillment status.', 'warning');
      return;
    }
    if (target.orderStatus==='Delivered' && orderStatus==='Delivered' && target.paymentStatus!==paymentStatus) {
      showToast('Delivered orders have locked payment status.', 'warning');
      return;
    }
    if ((target.orderStatus==='Cancelled'||orderStatus==='Cancelled') &&
        target.paymentStatus!==paymentStatus &&
        !['GCash','PayMaya','Go-Tyme','GCash / E-Wallet'].includes(target.paymentMethod)) {
      showToast('Cancelled cash-on-delivery orders have locked payment status.', 'warning');
      return;
    }
    const isWallet = ['GCash','PayMaya','Go-Tyme','GCash / E-Wallet'].includes(target.paymentMethod);
    const inProgress = ['Pending','Processing','Shipped'].includes(orderStatus);
    let recordedWalletPaymentStatus = isWallet && target.paymentStatus !== 'Pending' ? target.paymentStatus : target.recordedWalletPaymentStatus;
    let effectivePaymentStatus: PaymentStatus = orderStatus === 'Delivered' ? 'Paid' : inProgress ? 'Pending' : paymentStatus;
    if (isWallet && orderStatus === 'Cancelled' && target.orderStatus !== 'Cancelled' && effectivePaymentStatus === 'Pending' && recordedWalletPaymentStatus) {
      effectivePaymentStatus = recordedWalletPaymentStatus;
    }
    if (isWallet && orderStatus === 'Cancelled' && effectivePaymentStatus !== 'Pending') recordedWalletPaymentStatus = effectivePaymentStatus;
    if (isSupabaseConfigured) {
      try {
        const saved = await updateOrderStatusRemote(orderId, orderStatus, effectivePaymentStatus);
        if (saved) {
          effectivePaymentStatus = saved.paymentStatus;
          recordedWalletPaymentStatus = saved.recordedWalletPaymentStatus;
        }
      } catch (error) {
        showToast(error instanceof Error ? error.message : 'Order status could not be updated.', 'warning');
        // Reconcile this order after a rejection, including a cancellation
        // submitted by the customer while an administrator had the page open.
        if (supabase) {
          const { data } = await supabase.from('orders').select('order_status,payment_status,recorded_wallet_payment_status').eq('id', orderId).maybeSingle();
          if (data) setOrders(prev => prev.map(o => o.id === orderId ? {
            ...o, orderStatus: data.order_status as OrderStatus, paymentStatus: data.payment_status as PaymentStatus,
            recordedWalletPaymentStatus: data.recorded_wallet_payment_status ?? undefined,
          } : o));
        }
        return;
      }
    }
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, orderStatus, paymentStatus: effectivePaymentStatus, recordedWalletPaymentStatus } : o))
    );
    setTransactions((prev) =>
      prev.map((t) =>
        t.orderId === orderId
          ? {
              ...t,
              status:
                effectivePaymentStatus === 'Paid'
                  ? 'Completed'
                  : effectivePaymentStatus === 'Refunded'
                  ? 'Refunded'
                  : 'Pending',
            }
          : t
      )
    );
    showToast(`Order ${orderId} status updated.`, 'success');
  };

  const updateAdminSettings = (updates: Partial<AdminSettings>) => {
    const next = { ...adminSettings, ...updates };
    setAdminSettings(next);
    if (isSupabaseConfigured) void updateAdminSettingsRemote(next);
    showToast('System preferences & profile saved.', 'success');
  };

  const resetDatabase = () => {
    localStorage.removeItem(STORAGE_KEY);
    setProducts(INITIAL_PRODUCTS);
    setSuppliers(INITIAL_SUPPLIERS);
    setCustomers(INITIAL_CUSTOMERS);
    setOrders(INITIAL_ORDERS);
    setTransactions(INITIAL_TRANSACTIONS);
    setCart([]);
    setAdminSettings(INITIAL_ADMIN_SETTINGS);
    setSelectedOrg('all');
    showToast('Centralized VeloTech demo database reset to initial state.', 'info');
  };

  return (
    <StoreContext.Provider
      value={{
        isAuthenticated,
        isLoading,
        role,
        screen,
        setScreen,
        authMode,
        setAuthMode,
        openAuth,
        loginAs,
        loginWithSupabase,
        registerCustomer,
        logout,
        showLogoutModal,
        setShowLogoutModal,
        pendingAuthMessage,
        clearPendingAuth,
        selectedOrg,
        setSelectedOrg,
        products,
        suppliers,
        customers,
        orders,
        transactions,
        adminNotifications,
        cart,
        adminSettings,
        activeCustomer,
        selectedProductId,
        setSelectedProductId,
        editingProductId,
        setEditingProductId,
        lastPlacedOrderId,
        toast,
        showToast,
        addToCart,
        buyNow,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        placeOrder,
        cancelOrder,
        markAdminNotificationRead,
        addReview,
        updateActiveCustomerProfile,
        saveProduct,
        deleteOrToggleProduct,
        restockProduct,
        saveSupplier,
        toggleSupplierStatus,
        toggleCustomerStatus,
        updateOrderAndTransactionStatus,
        updateAdminSettings,
        resetDatabase,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
