import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CUSTOMER_ORDERS, PRODUCTS, SUPPLIERS, SUPPLIER_PAYMENTS } from './data';
import type {
  AppUser, CartItem, CartLine, Notification, Offer, Order, OrderStatus, Product,
  RegisterInput, Role, SupplierPayment, UrgentRequest,
} from './types';
import { CLOUD } from './supabase';
import * as auth from './auth';
import * as cloud from './db';

export const DELIVERY_FEE = 12;
export const SERVICE_FEE_RATE = 0.05;

interface StoreState {
  role: Role;
  /** Logged-in user (null = guest). */
  user: AppUser | null;
  authReady: boolean;
  /** true = data is stored in Supabase; false = local demo mode (browser only). */
  cloud: boolean;
  /** `suppliers.id` owned by the logged-in supplier (replaces the old hard-coded 'sup-1'). */
  mySupplierId: string;
  login: (email: string, password: string) => Promise<AppUser>;
  register: (input: RegisterInput) => Promise<AppUser>;
  demoLogin: (role: AppUser['role']) => Promise<AppUser>;
  logout: () => Promise<void>;
  dark: boolean;
  toggleDark: () => void;
  cart: CartItem[];
  cartLines: CartLine[];
  cartCount: number;
  subtotal: number;
  deliveryFee: number;
  serviceFee: number;
  total: number;
  addToCart: (productId: string, qty?: number) => void;
  updateQty: (productId: string, qty: number) => boolean;
  getMoq: (productId: string) => number;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  lastOrderId: string | null;
  setLastOrderId: (id: string | null) => void;
  orders: Order[];
  placeOrder: (order: Omit<Order, 'id' | 'date' | 'invoiceNo'>) => Order;
  advanceOrderStatus: (orderId: string) => void;
  setOrderStatus: (orderId: string, status: OrderStatus) => void;
  rejectOrderBySupplier: (orderId: string) => void;
  rateOrder: (orderId: string, rating: number) => void;
  urgentRequests: UrgentRequest[];
  createUrgentRequest: (
    req: Pick<UrgentRequest, 'ingredient' | 'quantity' | 'unit' | 'location' | 'deliveryTime' | 'budget' | 'notes'>,
  ) => void;
  acceptOffer: (requestId: string, offerId: string) => void;
  rejectOffer: (requestId: string, offerId: string) => void;
  advanceUrgentStatus: (requestId: string) => void;
  supplierRespondToRequest: (
    requestId: string,
    quote: { price: number; quantity: number; moq: number; deliveryFee: number; estimate: string; remarks: string },
  ) => void;
  products: Product[];
  addProduct: (p: Omit<Product, 'id'>) => void;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  supplierPayments: SupplierPayment[];
  withdraw: (amount: number) => void;
  notifications: Notification[];
  markAllRead: () => void;
  savedSuppliers: string[];
  toggleSaveSupplier: (id: string) => void;
  supplierApprovals: Record<string, boolean>;
  approveSupplier: (id: string, approved: boolean) => void;
  toast: string | null;
  showToast: (msg: string) => void;
}

const StoreContext = createContext<StoreState | null>(null);

const nowISO = () => new Date().toISOString();
const today = () => new Date().toISOString().slice(0, 10);

const seedUrgent: UrgentRequest[] = [
  {
    id: 'UR-2201',
    ingredient: 'Fresh Mackerel (Kembung)',
    quantity: '15',
    unit: 'kg',
    location: 'Warisan Square, Jalan Sultan Abdul Aziz, 88000 Kota Kinabalu',
    deliveryTime: 'Today, 6:00 PM',
    budget: 'RM 220',
    notes: 'Needed for tonight dinner service. Gilled and gutted please.',
    status: 'Offers Received',
    createdAt: '2026-12-10T08:05:00',
    customerName: 'Warisan Square Kopitiam',
    customerId: 'local-customer',
    offers: [
      { id: 'OF-1', supplierId: 'sup-2', requestId: 'UR-2201', quantity: 15, moq: 5, price: 198, deliveryFee: 20, deliveryEstimate: '3 hrs', remarks: 'Same-day catch, iced on dispatch.', status: 'Pending' },
      { id: 'OF-2', supplierId: 'sup-5', requestId: 'UR-2201', quantity: 12, moq: 6, price: 214, deliveryFee: 15, deliveryEstimate: '5 hrs', remarks: 'Can clean and gut before delivery.', status: 'Pending' },
    ],
  },
];

const seedNotifications: Notification[] = [
  { id: 'n-1', title: 'Offers received for urgent request', body: '2 suppliers responded to your mackerel request UR-2201.', time: '8 min ago', type: 'urgent', read: false },
  { id: 'n-2', title: 'Order SB-1042 delivered', body: 'Your order from KK Fresh Market was delivered and signed.', time: '1 hr ago', type: 'order', read: false },
  { id: 'n-3', title: 'Weekly savings report', body: 'You saved RM 84.20 vs retail prices this week.', time: 'Yesterday', type: 'info', read: true },
];

const seedProducts: Product[] = PRODUCTS.map((p) => ({ ...p, active: true }));

const STATUS_FLOW: OrderStatus[] = ['Pending', 'Accepted', 'Preparing', 'Ready For Delivery', 'Out For Delivery', 'Delivered'];

const LOCAL_CUSTOMER = 'local-customer';
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36).toUpperCase().slice(-5)}${Math.random().toString(36).slice(2, 4).toUpperCase()}`;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dark, setDark] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [rawOrders, setRawOrders] = useState<Order[]>(
    CLOUD ? [] : CUSTOMER_ORDERS.map((o) => ({ ...o, customerId: LOCAL_CUSTOMER, driverName: 'Roslan H.', driverVehicle: 'Suzuki carry — SAB 4120' })),
  );
  const [rawUrgent, setRawUrgent] = useState<UrgentRequest[]>(CLOUD ? [] : seedUrgent);
  const [products, setProducts] = useState<Product[]>(CLOUD ? [] : seedProducts);
  const [supplierPayments, setSupplierPayments] = useState<SupplierPayment[]>(SUPPLIER_PAYMENTS);
  const [notifications, setNotifications] = useState<Notification[]>(seedNotifications);
  const [savedSuppliers, setSavedSuppliers] = useState<string[]>(['sup-1', 'sup-3']);
  const [supplierApprovals, setSupplierApprovals] = useState<Record<string, boolean>>(
    Object.fromEntries(SUPPLIERS.map((s) => [s.id, s.verified])),
  );
  const [toast, setToast] = useState<string | null>(null);
  const [suppliersVersion, setSuppliersVersion] = useState(0);

  // Latest-state refs so callbacks stay stable and never read stale data.
  const productsRef = useRef(products); productsRef.current = products;
  const ordersRef = useRef(rawOrders); ordersRef.current = rawOrders;
  const urgentRef = useRef(rawUrgent); urgentRef.current = rawUrgent;
  const userRef = useRef(user); userRef.current = user;

  const role: Role = user?.role ?? 'guest';
  const mySupplierId = user?.supplierId ?? '';

  // Customers only ever see their own orders/requests (RLS enforces the same rule in Supabase).
  const orders = useMemo(
    () => (role === 'customer' ? rawOrders.filter((o) => o.customerId === user?.id) : rawOrders),
    [rawOrders, role, user?.id],
  );
  const urgentRequests = useMemo(
    () => (role === 'customer' ? rawUrgent.filter((r) => r.customerId === user?.id) : rawUrgent),
    [rawUrgent, role, user?.id],
  );

  const suppliersById = useMemo(
    () => Object.fromEntries(SUPPLIERS.map((s) => [s.id, s])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [suppliersVersion],
  );

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }, []);

  // ---------- Auth ----------
  useEffect(() => {
    auth.restoreSession().then(setUser).catch(() => setUser(null)).finally(() => setAuthReady(true));
  }, []);

  const login = useCallback(async (email: string, password: string) => { const u = await auth.signIn(email, password); setUser(u); return u; }, []);
  const register = useCallback(async (input: RegisterInput) => { const u = await auth.signUp(input); setUser(u); return u; }, []);
  const demoLogin = useCallback(async (r: AppUser['role']) => { const u = await auth.demoLogin(r); setUser(u); return u; }, []);
  const logout = useCallback(async () => { await auth.signOut(); setUser(null); setCart([]); }, []);

  // ---------- Cloud sync ----------
  const reload = useCallback(async () => {
    if (!CLOUD) return;
    try {
      const d = await cloud.fetchAll();
      if (d.suppliers.length) { SUPPLIERS.splice(0, SUPPLIERS.length, ...d.suppliers); setSuppliersVersion((v) => v + 1); }
      setProducts(d.products.map((p) => ({ ...p, active: p.active ?? true })));
      setRawOrders(d.orders);
      setRawUrgent(d.urgent);
    } catch (e) {
      showToast(`Could not load data: ${(e as Error).message}`);
    }
  }, [showToast]);

  useEffect(() => {
    if (!CLOUD || !authReady) return;
    void reload();
    let t: number | undefined;
    const off = cloud.subscribeChanges(() => { window.clearTimeout(t); t = window.setTimeout(() => void reload(), 300); });
    return () => { window.clearTimeout(t); off(); };
  }, [authReady, user?.id, reload]);

  /** Fire-and-forget cloud write; on failure tell the user and resync from the server. */
  const sync = useCallback((job: () => Promise<unknown>) => {
    if (!CLOUD) return;
    job().catch((e: Error) => { showToast(`Could not save: ${e.message}`); void reload(); });
  }, [showToast, reload]);

  const cartLines: CartLine[] = useMemo(
    () =>
      cart
        .map((c) => {
          const product = products.find((p) => p.id === c.productId);
          if (!product) return null;
          const supplier = suppliersById[product.supplierId];
          if (!supplier) return null;
          return { ...product, quantity: c.quantity, supplier };
        })
        .filter((l): l is CartLine => l !== null),
    [cart, products, suppliersById],
  );

  const subtotal = useMemo(() => cartLines.reduce((s, l) => s + l.price * l.quantity, 0), [cartLines]);
  const deliveryFee = cart.length > 0 ? DELIVERY_FEE : 0;
  const serviceFee = subtotal * SERVICE_FEE_RATE;
  const total = subtotal + deliveryFee + serviceFee;

  const moqOf = (productId: string) => productsRef.current.find((p) => p.id === productId)?.moq ?? 1;

  const addToCart = useCallback(
    (productId: string, qty?: number) => {
      const product = productsRef.current.find((p) => p.id === productId);
      const moq = product?.moq ?? 1;
      setCart((prev) => {
        const existing = prev.find((c) => c.productId === productId);
        if (existing) {
          return prev.map((c) =>
            c.productId === productId ? { ...c, quantity: c.quantity + (qty ?? moq) } : c,
          );
        }
        return [...prev, { productId, quantity: qty ?? moq }];
      });
      showToast(`${product?.name ?? 'Product'} added to cart`);
    },
    [showToast],
  );

  const updateQty = useCallback(
    (productId: string, qty: number): boolean => {
      const moq = moqOf(productId);
      const safeQty = Math.max(moq, Math.floor(qty) || moq);
      const belowMoq = qty < moq;
      setCart((prev) => prev.map((c) => (c.productId === productId ? { ...c, quantity: safeQty } : c)));
      return belowMoq;
    },
    [],
  );

  const getMoq = useCallback((productId: string) => moqOf(productId), []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prev) => prev.filter((c) => c.productId !== productId));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const pushNotification = useCallback((n: Omit<Notification, 'id' | 'read'>) => {
    setNotifications((prev) => [{ ...n, id: `n-${Date.now()}`, read: false }, ...prev]);
  }, []);

  /** Update one order locally and (in cloud mode) in Supabase. */
  const patchOrder = useCallback((orderId: string, patch: Partial<Order>) => {
    setRawOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...patch } : o)));
    sync(() => cloud.patchOrder(orderId, patch));
  }, [sync]);

  const placeOrder: StoreState['placeOrder'] = useCallback(
    (orderData) => {
      const code = uid('').slice(1);
      const newOrder: Order = {
        ...orderData,
        id: `SB-${code}`,
        customerId: userRef.current?.id ?? LOCAL_CUSTOMER,
        date: nowISO(),
        invoiceNo: `INV-${new Date().getFullYear()}-${code}`,
        paymentStatus: 'Paid',
        driverName: 'Roslan H.',
        driverVehicle: 'Suzuki Carry — SAB 4120',
      };
      setRawOrders((prev) => [newOrder, ...prev]);
      setLastOrderId(newOrder.id);
      sync(() => cloud.insertOrder(newOrder, newOrder.customerId!));
      pushNotification({
        title: `Order ${newOrder.id} confirmed`,
        body: `Payment received via ${newOrder.paymentMethod}. Suppliers notified.`,
        time: 'Just now',
        type: 'payment',
      });
      return newOrder;
    },
    [pushNotification, sync],
  );

  const advanceOrderStatus = useCallback(
    (orderId: string) => {
      const o = ordersRef.current.find((x) => x.id === orderId);
      if (!o) return;
      const idx = STATUS_FLOW.indexOf(o.status);
      if (idx === -1 || idx === STATUS_FLOW.length - 1) return;
      patchOrder(orderId, { status: STATUS_FLOW[idx + 1] });
    },
    [patchOrder],
  );

  const setOrderStatus = useCallback((orderId: string, status: OrderStatus) => patchOrder(orderId, { status }), [patchOrder]);

  const rejectOrderBySupplier = useCallback(
    (orderId: string) => {
      patchOrder(orderId, { status: 'Rejected', paymentStatus: 'Refund Pending (Prototype Simulation)' });
      pushNotification({
        title: `Order ${orderId} rejected by supplier`,
        body: 'Your refund is being processed — status: Refund Pending (Prototype Simulation).',
        time: 'Just now',
        type: 'order',
      });
      showToast(`Order ${orderId} rejected — refund pending`);
    },
    [patchOrder, pushNotification, showToast],
  );

  const rateOrder = useCallback((orderId: string, rating: number) => patchOrder(orderId, { rating }), [patchOrder]);

  const patchUrgent = useCallback((id: string, patch: Partial<UrgentRequest>) => {
    setRawUrgent((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    sync(() => cloud.patchUrgent(id, patch));
  }, [sync]);

  const createUrgentRequest: StoreState['createUrgentRequest'] = useCallback(
    (req) => {
      const id = uid('UR');
      const customerId = userRef.current?.id ?? LOCAL_CUSTOMER;
      const created: UrgentRequest = {
        ...req, id, status: 'Waiting for Suppliers', createdAt: nowISO(),
        customerName: userRef.current?.name ?? 'Guest', customerId, offers: [],
      };
      setRawUrgent((prev) => [created, ...prev]);
      sync(() => cloud.insertUrgent(created, customerId));
      pushNotification({
        title: `Urgent request ${id} broadcast`,
        body: 'Notifying suppliers near your location. Offers usually arrive within minutes.',
        time: 'Just now',
        type: 'urgent',
      });
      // Local demo mode only: simulate two supplier replies. In cloud mode real suppliers respond.
      if (!CLOUD) {
        window.setTimeout(() => {
          setRawUrgent((prev) =>
            prev.map((r) =>
              r.id === id
                ? {
                    ...r,
                    status: 'Offers Received',
                    offers: [
                      { id: `OF-${id}-1`, supplierId: 'sup-2', requestId: id, quantity: 20, moq: 5, price: 185, deliveryFee: 20, deliveryEstimate: '3 hrs', remarks: 'Fresh stock reserved from today’s auction.', status: 'Pending' },
                      { id: `OF-${id}-2`, supplierId: 'sup-1', requestId: id, quantity: 15, moq: 3, price: 204, deliveryFee: 12, deliveryEstimate: '4 hrs', remarks: 'Can portion and pack to your kitchen spec.', status: 'Pending' },
                    ],
                  }
                : r,
            ),
          );
          pushNotification({
            title: '2 offers received',
            body: 'Sabah Seafood Direct and KK Fresh Market responded to your urgent request.',
            time: 'Just now',
            type: 'urgent',
          });
        }, 4000);
      }
      showToast(`Urgent request ${id} sent to nearby suppliers`);
    },
    [pushNotification, showToast, sync],
  );

  const acceptOffer = useCallback(
    (requestId: string, offerId: string) => {
      const req = urgentRef.current.find((r) => r.id === requestId);
      if (!req) return;
      const accepted = req.offers.find((o) => o.id === offerId);
      setRawUrgent((prev) =>
        prev.map((r) =>
          r.id === requestId
            ? {
                ...r, status: 'Supplier Selected', acceptedSupplierId: accepted?.supplierId,
                offers: r.offers.map((o) => (o.id === offerId ? { ...o, status: 'Accepted' } : { ...o, status: 'Rejected' as const })),
              }
            : r,
        ),
      );
      sync(async () => {
        await cloud.patchUrgent(requestId, { status: 'Supplier Selected', acceptedSupplierId: accepted?.supplierId });
        await Promise.all(req.offers.map((o) => cloud.patchOffer(o.id, o.id === offerId ? 'Accepted' : 'Rejected')));
      });
      pushNotification({ title: 'Offer accepted', body: `Supplier confirmed for ${requestId}. Proceed to checkout when ready.`, time: 'Just now', type: 'urgent' });
      showToast('Offer accepted — supplier is confirming the order');
    },
    [pushNotification, showToast, sync],
  );

  const rejectOffer = useCallback(
    (requestId: string, offerId: string) => {
      setRawUrgent((prev) =>
        prev.map((r) =>
          r.id === requestId ? { ...r, offers: r.offers.map((o) => (o.id === offerId ? { ...o, status: 'Rejected' } : o)) } : r,
        ),
      );
      sync(() => cloud.patchOffer(offerId, 'Rejected'));
      showToast('Offer rejected');
    },
    [showToast, sync],
  );

  const advanceUrgentStatus = useCallback((requestId: string) => {
    const flow: UrgentRequest['status'][] = ['Supplier Selected', 'Preparing Order', 'Driver Assigned', 'Delivered'];
    const r = urgentRef.current.find((x) => x.id === requestId);
    if (!r) return;
    const idx = flow.indexOf(r.status);
    if (idx === -1 || idx === flow.length - 1) return;
    patchUrgent(requestId, { status: flow[idx + 1] });
  }, [patchUrgent]);

  const supplierRespondToRequest: StoreState['supplierRespondToRequest'] = useCallback(
    (requestId, quote) => {
      const supplierId = userRef.current?.supplierId;
      if (!supplierId) { showToast('Only supplier accounts can send quotations'); return; }
      const offer: Offer = {
        id: uid('OF'), supplierId, requestId, quantity: quote.quantity, moq: quote.moq, price: quote.price,
        deliveryFee: quote.deliveryFee, deliveryEstimate: quote.estimate, remarks: quote.remarks, status: 'Pending',
      };
      const req = urgentRef.current.find((r) => r.id === requestId);
      const becomesOffered = req?.status === 'Waiting for Suppliers';
      setRawUrgent((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status: becomesOffered ? 'Offers Received' : r.status, offers: [...r.offers, offer] } : r)),
      );
      sync(async () => {
        await cloud.insertOffer(offer);
        if (becomesOffered) await cloud.patchUrgent(requestId, { status: 'Offers Received' });
      });
      showToast('Quotation sent to customer');
    },
    [showToast, sync],
  );

  const addProduct = useCallback(
    (p: Omit<Product, 'id'>) => {
      const created: Product = { ...p, id: uid('p').toLowerCase(), active: true };
      setProducts((prev) => [created, ...prev]);
      sync(() => cloud.upsertProduct(created));
      showToast('Product added to your catalogue');
    },
    [showToast, sync],
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Product>) => {
      const current = productsRef.current.find((p) => p.id === id);
      if (!current) return;
      const next = { ...current, ...patch };
      setProducts((prev) => prev.map((p) => (p.id === id ? next : p)));
      sync(() => cloud.upsertProduct(next));
      showToast('Product updated');
    },
    [showToast, sync],
  );

  const deleteProduct = useCallback(
    (id: string) => {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      setCart((prev) => prev.filter((c) => c.productId !== id));
      sync(() => cloud.removeProduct(id));
      showToast('Product deleted');
    },
    [showToast, sync],
  );

  const withdraw = useCallback(
    (amount: number) => {
      setSupplierPayments((prev) => [
        { id: `pay-${Date.now()}`, date: today(), description: 'Withdrawal to Maybank ****8821', amount, status: 'Pending', type: 'Withdrawal' },
        ...prev,
      ]);
      showToast(`Withdrawal of RM ${amount.toFixed(2)} requested`);
    },
    [showToast],
  );

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const toggleSaveSupplier = useCallback(
    (id: string) => {
      setSavedSuppliers((prev) => {
        const has = prev.includes(id);
        showToast(has ? 'Removed from saved suppliers' : 'Supplier saved');
        return has ? prev.filter((s) => s !== id) : [...prev, id];
      });
    },
    [showToast],
  );

  const approveSupplier = useCallback((id: string, approved: boolean) => {
    setSupplierApprovals((prev) => ({ ...prev, [id]: approved }));
  }, []);

  const toggleDark = useCallback(() => setDark((d) => !d), []);

  const value: StoreState = {
    role, user, authReady, cloud: CLOUD, mySupplierId, login, register, demoLogin, logout,
    dark, toggleDark,
    cart, cartLines, cartCount: cart.reduce((s, c) => s + c.quantity, 0),
    subtotal, deliveryFee, serviceFee, total,
    addToCart, updateQty, getMoq, removeFromCart, clearCart,
    lastOrderId, setLastOrderId,
    orders, placeOrder, advanceOrderStatus, setOrderStatus, rejectOrderBySupplier, rateOrder,
    urgentRequests, createUrgentRequest, acceptOffer, rejectOffer, advanceUrgentStatus, supplierRespondToRequest,
    products, addProduct, updateProduct, deleteProduct,
    supplierPayments, withdraw,
    notifications, markAllRead,
    savedSuppliers, toggleSaveSupplier,
    supplierApprovals, approveSupplier,
    toast, showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
