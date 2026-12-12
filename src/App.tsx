import { useEffect, useState } from 'react';
import { StoreProvider, SERVICE_FEE_RATE, useStore } from './lib/store';
import { Toast } from './components/ui';
import Landing from './components/Landing';
import RoleSelect from './components/RoleSelect';
import AuthPage from './components/AuthPage';
import { PortalShell, CustomerNavItems, SupplierNavItems } from './components/PortalShell';
import Marketplace from './components/Marketplace';
import CartPage from './components/CartPage';
import UrgentRequestPage from './components/UrgentRequestPage';
import CheckoutPage, { type CheckoutDetails } from './components/CheckoutPage';
import PaymentPage from './components/PaymentPage';
import { InvoiceView, PaymentSuccessPage, TrackingPage } from './components/PaymentFlow';
import { CustomerHome, OrdersPage, ProfilePage, SuppliersPage } from './components/CustomerPages';
import {
  SupplierAnalytics, SupplierDashboard, SupplierInventory, SupplierOrders,
  SupplierPayments, SupplierProducts, SupplierReviews, SupplierSettings, SupplierUrgentRequests,
} from './components/SupplierPages';
import AdminDashboard from './components/AdminDashboard';
import type { AppUser, CustomerPage, SupplierPage } from './lib/types';
import { DELIVERY_OPTIONS } from './components/CheckoutPage';

type Screen =
  | { name: 'landing' }
  | { name: 'roleSelect' }
  | { name: 'auth'; role: AppUser['role'] }
  | { name: 'customer'; page: CustomerPage }
  | { name: 'supplier'; page: SupplierPage }
  | { name: 'admin' };

type CustomerView =
  | { kind: 'page' }
  | { kind: 'invoice'; orderId: string }
  | { kind: 'tracking'; orderId: string }
  | { kind: 'success'; orderId: string };

function Shell() {
  const store = useStore();
  const [screen, setScreen] = useState<Screen>({ name: 'landing' });
  const [customerView, setCustomerView] = useState<CustomerView>({ kind: 'page' });
  const [checkoutDetails, setCheckoutDetails] = useState<CheckoutDetails | null>(null);
  const [checkoutFee, setCheckoutFee] = useState(0);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', store.dark);
  }, [store.dark]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as { portal?: string; page?: string } | null;
      if (detail?.portal === 'customer' && detail.page) {
        setScreen({ name: 'customer', page: detail.page as CustomerPage });
        setCustomerView({ kind: 'page' });
        window.scrollTo(0, 0);
      }
    };
    window.addEventListener('supplybah:navigate', handler);
    return () => window.removeEventListener('supplybah:navigate', handler);
  }, []);

  const scrollTop = () => window.scrollTo(0, 0);

  const goLanding = () => { setScreen({ name: 'landing' }); scrollTop(); };
  const goRoleSelect = () => { setScreen({ name: 'roleSelect' }); scrollTop(); };
  const enterPortal = (r: AppUser['role']) => {
    setCustomerView({ kind: 'page' });
    if (r === 'customer') setScreen({ name: 'customer', page: 'home' });
    else if (r === 'supplier') setScreen({ name: 'supplier', page: 'dashboard' });
    else setScreen({ name: 'admin' });
    scrollTop();
  };
  // Logged-in users go straight to their portal; everyone else goes through sign in / register.
  const chooseRole = (r: AppUser['role']) => {
    if (store.user && store.user.role === r) enterPortal(r);
    else { setScreen({ name: 'auth', role: r }); scrollTop(); }
  };
  const handleLogout = async () => { await store.logout(); goLanding(); };
  const goCustomerPage = (p: string) => {
    setScreen({ name: 'customer', page: p as CustomerPage });
    setCustomerView({ kind: 'page' });
    scrollTop();
  };
  const goSupplierPage = (p: string) => {
    setScreen({ name: 'supplier', page: p as SupplierPage });
    scrollTop();
  };

  // ---------- Landing / role select ----------
  if (screen.name === 'landing') {
    return (
      <>
        <Landing onGetStarted={goRoleSelect} onSupplier={() => chooseRole('supplier')} />
        <Toast />
      </>
    );
  }

  if (screen.name === 'roleSelect') {
    return (
      <>
        <RoleSelect onBack={goLanding} onChoose={chooseRole} />
        <Toast />
      </>
    );
  }

  if (screen.name === 'auth') {
    return (
      <>
        <AuthPage intendedRole={screen.role} onBack={goRoleSelect} onDone={(u) => enterPortal(u.role)} />
        <Toast />
      </>
    );
  }

  // Portals need a logged-in user of the matching role.
  const portalRole = screen.name === 'admin' ? 'admin' : screen.name === 'supplier' ? 'supplier' : 'customer';
  if (!store.authReady) return <div className="min-h-screen grid place-items-center text-neutral-400">Loading…</div>;
  if (!store.user || store.user.role !== portalRole) {
    return (
      <>
        <AuthPage intendedRole={portalRole} onBack={goLanding} onDone={(u) => enterPortal(u.role)} />
        <Toast />
      </>
    );
  }

  if (screen.name === 'admin') {
    return (
      <>
        <AdminBar onExit={handleLogout} />
        <AdminDashboard />
        <Toast />
      </>
    );
  }

  if (screen.name === 'supplier') {
    const p = screen.page;
    const page =
      p === 'dashboard' ? <SupplierDashboard go={goSupplierPage} /> :
      p === 'products' ? <SupplierProducts /> :
      p === 'inventory' ? <SupplierInventory /> :
      p === 'orders' ? <SupplierOrders /> :
      p === 'urgent' ? <SupplierUrgentRequests /> :
      p === 'payments' ? <SupplierPayments /> :
      p === 'analytics' ? <SupplierAnalytics /> :
      p === 'reviews' ? <SupplierReviews /> :
      <SupplierSettings />;
    return (
      <>
        <PortalShell
          items={SupplierNavItems()}
          active={p}
          onNavigate={goSupplierPage}
          portalLabel="Supplier Portal"
          exitTo={handleLogout}
        >
          {page}
        </PortalShell>
        <Toast />
      </>
    );
  }

  // ---------- Customer ----------
  const cp = screen.page;

  if (customerView.kind === 'invoice') {
    const order = store.orders.find((o) => o.id === customerView.orderId);
    if (order) {
      return (
        <>
          <PortalShell items={CustomerNavItems()} active={cp} onNavigate={goCustomerPage} portalLabel="Customer Portal" exitTo={goLanding}>
            <InvoiceView
              order={order}
              onBack={() => setCustomerView({ kind: 'page' })}
              onDownload={() => store.showToast('Invoice PDF downloaded (simulated)')}
            />
          </PortalShell>
          <Toast />
        </>
      );
    }
  }

  if (customerView.kind === 'tracking') {
    const order = store.orders.find((o) => o.id === customerView.orderId);
    if (order) {
      return (
        <>
          <PortalShell items={CustomerNavItems()} active={cp} onNavigate={goCustomerPage} portalLabel="Customer Portal" exitTo={goLanding}>
            <TrackingPage
              order={order}
              onBack={() => { setCustomerView({ kind: 'page' }); goCustomerPage('orders'); }}
              onInvoice={() => { setCustomerView({ kind: 'invoice', orderId: order.id }); scrollTop(); }}
            />
          </PortalShell>
          <Toast />
        </>
      );
    }
  }

  if (customerView.kind === 'success') {
    const order = store.orders.find((o) => o.id === customerView.orderId);
    if (order) {
      return (
        <>
          <PortalShell items={CustomerNavItems()} active="orders" onNavigate={goCustomerPage} portalLabel="Customer Portal" exitTo={goLanding}>
            <PaymentSuccessPage
              order={order}
              onTrack={() => { setCustomerView({ kind: 'tracking', orderId: order.id }); scrollTop(); }}
              onInvoice={() => { setCustomerView({ kind: 'invoice', orderId: order.id }); scrollTop(); }}
              onDashboard={() => { setCustomerView({ kind: 'page' }); goCustomerPage('home'); }}
            />
          </PortalShell>
          <Toast />
        </>
      );
    }
  }

  if (cp === 'checkout') {
    return (
      <>
        <PortalShell items={CustomerNavItems()} active="cart" onNavigate={goCustomerPage} portalLabel="Customer Portal" exitTo={goLanding}>
          <CheckoutPage
            onBack={() => goCustomerPage('cart')}
            onPay={(details, fee) => { setCheckoutDetails(details); setCheckoutFee(fee); goCustomerPage('payment'); }}
          />
        </PortalShell>
        <Toast />
      </>
    );
  }

  if (cp === 'payment') {
    if (!checkoutDetails) {
      // direct nav to payment without checkout — fall back to checkout
      return (
        <>
          <PortalShell items={CustomerNavItems()} active="cart" onNavigate={goCustomerPage} portalLabel="Customer Portal" exitTo={goLanding}>
            <CheckoutPage onBack={() => goCustomerPage('cart')} onPay={(d, f) => { setCheckoutDetails(d); setCheckoutFee(f); goCustomerPage('payment'); }} />
          </PortalShell>
          <Toast />
        </>
      );
    }
    return (
      <>
        <PortalShell items={CustomerNavItems()} active="cart" onNavigate={goCustomerPage} portalLabel="Customer Portal" exitTo={goLanding}>
          <PaymentPage
            total={store.subtotal + checkoutFee + store.subtotal * SERVICE_FEE_RATE}
            details={checkoutDetails}
            onBack={() => goCustomerPage('checkout')}
            onConfirmed={(methodName) => {
              const option =
                DELIVERY_OPTIONS.find((o) => o.name === checkoutDetails.deliveryOption) ?? DELIVERY_OPTIONS[0];
              const arrival =
                option.id === 'urgent' ? 'Today, within 3-6 hours'
                : option.id === 'sameday' ? 'Today, by 8:00 PM'
                : 'Scheduled date, 10:00 AM - 12:00 PM';
              const order = store.placeOrder({
                items: store.cartLines.map((l) => ({
                  productId: l.id, name: l.name, supplierId: l.supplierId, supplierName: l.supplier.name,
                  quantity: l.quantity, price: l.price, unit: l.unit,
                })),
                subtotal: store.subtotal,
                deliveryFee: checkoutFee,
                serviceFee: store.subtotal * SERVICE_FEE_RATE,
                total: store.subtotal + checkoutFee + store.subtotal * SERVICE_FEE_RATE,
                paymentMethod: methodName,
                status: 'Pending',
                address: checkoutDetails.address,
                deliveryOption: option.name,
                estimatedArrival: arrival,
              });
              store.clearCart();
              setCheckoutDetails(null);
              setCheckoutFee(0);
              setCustomerView({ kind: 'success', orderId: order.id });
              scrollTop();
            }}
          />
        </PortalShell>
        <Toast />
      </>
    );
  }

  let page: React.ReactNode;
  switch (cp) {
    case 'home':
      page = <CustomerHome go={goCustomerPage} />;
      break;
    case 'products':
      page = <Marketplace />;
      break;
    case 'urgent':
      page = <UrgentRequestPage onTrack={() => goCustomerPage('orders')} />;
      break;
    case 'cart':
      page = <CartPage onCheckout={() => goCustomerPage('checkout')} onContinue={() => goCustomerPage('products')} />;
      break;
    case 'orders':
      page = (
        <OrdersPage
          onTrack={(id) => { setCustomerView({ kind: 'tracking', orderId: id }); scrollTop(); }}
          onInvoice={(id) => { setCustomerView({ kind: 'invoice', orderId: id }); scrollTop(); }}
        />
      );
      break;
    case 'suppliers':
      page = <SuppliersPage />;
      break;
    default:
      page = <ProfilePage onLogout={handleLogout} />;
  }

  return (
    <>
      <PortalShell items={CustomerNavItems()} active={cp} onNavigate={goCustomerPage} portalLabel="Customer Portal" exitTo={goLanding}>
        {page}
      </PortalShell>
      <Toast />
    </>
  );
}

function AdminBar({ onExit }: { onExit: () => void }) {
  return (
    <div className="flex justify-center bg-neutral-900 py-2 text-xs text-white">
      <button className="underline cursor-pointer" onClick={onExit}>
        Log out of admin demo
      </button>
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
