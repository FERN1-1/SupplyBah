import React, { useState } from 'react';
import { ShoppingCart, Store, Home, Package, Zap, ClipboardList, Truck, User, LayoutDashboard, Boxes, Wallet, BarChart3, Star, Settings, Users, Receipt, Menu, X, LogOut } from 'lucide-react';
import { useStore } from '../lib/store';
import { DarkToggle } from './ui';
import NotificationCenter from './NotificationCenter';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

export function CustomerNavItems(): NavItem[] {
  const { cartCount } = useStore();
  return [
    { id: 'home', label: 'Home', icon: <Home size={18} /> },
    { id: 'products', label: 'Products', icon: <Package size={18} /> },
    { id: 'urgent', label: 'Urgent Request', icon: <Zap size={18} /> },
    { id: 'cart', label: 'Cart', icon: <ShoppingCart size={18} />, badge: cartCount },
    { id: 'orders', label: 'Orders', icon: <ClipboardList size={18} /> },
    { id: 'suppliers', label: 'Suppliers', icon: <Truck size={18} /> },
    { id: 'profile', label: 'Profile', icon: <User size={18} /> },
  ];
}

export function SupplierNavItems(): NavItem[] {
  return [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
    { id: 'products', label: 'Products', icon: <Package size={18} /> },
    { id: 'inventory', label: 'Inventory', icon: <Boxes size={18} /> },
    { id: 'orders', label: 'Orders', icon: <ClipboardList size={18} /> },
    { id: 'urgent', label: 'Urgent Requests', icon: <Zap size={18} /> },
    { id: 'payments', label: 'Payments', icon: <Wallet size={18} /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 size={18} /> },
    { id: 'reviews', label: 'Reviews', icon: <Star size={18} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={18} /> },
  ];
}

export function AdminNavItems(): NavItem[] {
  return [
    { id: 'dashboard', label: 'Overview', icon: <LayoutDashboard size={18} /> },
    { id: 'customers', label: 'Customers', icon: <Users size={18} /> },
    { id: 'suppliers', label: 'Suppliers', icon: <Truck size={18} /> },
    { id: 'products', label: 'Products', icon: <Package size={18} /> },
    { id: 'orders', label: 'Orders', icon: <ClipboardList size={18} /> },
    { id: 'urgent', label: 'Urgent Requests', icon: <Zap size={18} /> },
    { id: 'revenue', label: 'Revenue', icon: <Receipt size={18} /> },
  ];
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span className="w-9 h-9 rounded-xl bg-primary-600 text-white flex items-center justify-center">
        <Store size={18} />
      </span>
      <span className="font-display font-extrabold text-xl text-neutral-900 dark:text-white tracking-tight hidden sm:block">
        Supply<span className="text-accent-500">Bah</span>
      </span>
    </span>
  );
}

export function PortalShell({
  items,
  active,
  onNavigate,
  portalLabel,
  exitTo,
  children,
}: {
  items: NavItem[];
  active: string;
  onNavigate: (id: string) => void;
  portalLabel: string;
  exitTo?: () => void;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeLabel = items.find((i) => i.id === active)?.label ?? '';

  const nav = (
    <nav className="flex flex-col gap-1">
      {items.map((item) => (
        <button
          key={item.id}
          onClick={() => { onNavigate(item.id); setMobileOpen(false); window.scrollTo(0, 0); }}
          className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 cursor-pointer ${
            active === item.id
              ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/25'
              : 'text-neutral-600 dark:text-neutral-300 hover:bg-primary-50 dark:hover:bg-neutral-800 hover:text-primary-700 dark:hover:text-white'
          }`}
        >
          {item.icon}
          <span className="flex-1 text-left">{item.label}</span>
          {item.badge !== undefined && item.badge > 0 && (
            <span className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center ${active === item.id ? 'bg-white text-primary-700' : 'bg-accent-500 text-white'}`}>
              {item.badge}
            </span>
          )}
        </button>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950">
      <header className="sticky top-0 z-40 glass border-b border-neutral-100 dark:border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button className="lg:hidden btn-ghost !px-2" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Menu">
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <Logo />
            <span className="badge bg-accent-50 dark:bg-accent-900/40 text-accent-700 dark:text-accent-300 hidden sm:inline-flex">{portalLabel}</span>
          </div>
          <div className="flex items-center gap-1">
            {exitTo && (
              <button className="btn-ghost !px-2.5 text-xs" onClick={exitTo} title="Leave portal">
                <LogOut size={16} />
              </button>
            )}
            <NotificationCenter />
            <DarkToggle />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex gap-6">
        <aside className="hidden lg:block w-56 shrink-0">
          <div className="sticky top-24 card p-3">{nav}</div>
        </aside>
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-30 pt-24 px-4 animate-fade-in" onClick={() => setMobileOpen(false)}>
            <div className="card p-3" onClick={(e) => e.stopPropagation()}>{nav}</div>
          </div>
        )}
        <main className="flex-1 min-w-0">
          <div className="lg:hidden mb-4">
            <h1 className="text-xl font-extrabold font-display text-neutral-900 dark:text-white">{activeLabel}</h1>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-neutral-900 dark:text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
