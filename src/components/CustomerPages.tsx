import { useState } from 'react';
import {
  Heart, MapPin, Clock, Package, Bell, Zap, TrendingUp, Search, Store, User, LogOut, Settings, ShieldCheck,
} from 'lucide-react';
import { SUPPLIERS, formatRM } from '../lib/data';
import { useStore } from '../lib/store';
import { PageHeader } from './PortalShell';
import { ProductCard } from './Marketplace';
import { Rating, SectionTitle, StatCard, StatusBadge, StarRatingInput } from './ui';
import { RecentOrdersWidget } from './NotificationCenter';

export function CustomerHome({ go }: { go: (page: string) => void }) {
  const store = useStore();
  const nearby = SUPPLIERS.slice(0, 4);
  const recommended = store.products.filter((p) => p.active !== false).slice(0, 4);
  const popular = store.products.filter((p) => p.active !== false).slice(4, 8);
  const saved = SUPPLIERS.filter((s) => store.savedSuppliers.includes(s.id));

  return (
    <div>
      <PageHeader
        title={`Good day, Ahmad`}
        subtitle="Warisan Square Kopitiam · Kota Kinabalu"
        action={
          <button className="btn-accent" onClick={() => go('urgent')}>
            <Zap size={16} fill="currentColor" /> Urgent Request
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={<Store size={18} />} label="Nearby suppliers" value={String(SUPPLIERS.length)} sub="within delivery range" />
        <StatCard icon={<Clock size={18} />} label="Avg delivery" value="4.2 hrs" tone="orange" />
        <StatCard icon={<Package size={18} />} label="Active orders" value={String(store.orders.filter((o) => !['Completed', 'Cancelled', 'Delivered'].includes(o.status)).length)} tone="blue" />
        <StatCard icon={<TrendingUp size={18} />} label="Saved this month" value="RM 84" sub="vs retail pricing" tone="amber" />
      </div>

      <div className="card overflow-hidden mb-8">
        <div className="bg-gradient-to-r from-primary-700 to-primary-900 p-6 sm:p-8 text-white flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-extrabold font-display">Out of stock mid-service?</h3>
            <p className="text-primary-100/90 text-sm mt-1">Broadcast an urgent request and get supplier offers in minutes.</p>
          </div>
          <button className="btn bg-white text-primary-700 hover:bg-primary-50 !px-6" onClick={() => go('urgent')}>
            <Zap size={16} fill="currentColor" /> Create Urgent Request
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <div>
          <SectionTitle action={<button className="text-xs font-semibold text-primary-600 cursor-pointer" onClick={() => go('suppliers')}>View all</button>}>
            Nearby suppliers
          </SectionTitle>
          <div className="space-y-3">
            {nearby.map((s) => (
              <div key={s.id} className="card p-4 flex items-center gap-4 hover:shadow-lift transition">
                <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 text-white flex items-center justify-center font-display font-extrabold text-sm shrink-0">
                  {s.logo}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-neutral-900 dark:text-white truncate">{s.name}</p>
                  <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <Rating value={s.rating} size={11} /> · <MapPin size={10} /> {s.location}
                  </div>
                </div>
                <span className="badge bg-accent-50 dark:bg-accent-900/40 text-accent-700 dark:text-accent-300 shrink-0">{s.deliveryTime}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-6">
          <RecentOrdersWidget />
          <div>
            <SectionTitle>Saved suppliers</SectionTitle>
            {saved.length === 0 ? (
              <div className="card p-5 text-sm text-neutral-400">No saved suppliers yet. Tap the heart on a supplier to save them.</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {saved.map((s) => (
                  <span key={s.id} className="badge bg-primary-50 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 !py-2 !px-3">
                    <Heart size={11} fill="currentColor" /> {s.name}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-2">
              <Bell size={16} className="text-accent-500" />
              <h3 className="font-bold text-sm text-neutral-900 dark:text-white">Notifications</h3>
            </div>
            {store.notifications.slice(0, 2).map((n) => (
              <div key={n.id} className="py-2 border-b border-neutral-50 dark:border-neutral-800 last:border-0">
                <p className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">{n.title}</p>
                <p className="text-xs text-neutral-400">{n.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mb-8">
        <SectionTitle action={<button className="text-xs font-semibold text-primary-600 cursor-pointer" onClick={() => go('products')}>View all</button>}>
          Recommended products
        </SectionTitle>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {recommended.map((p) => <ProductCard key={p.id} product={p} onAdd={(prod) => store.addToCart(prod.id)} />)}
        </div>
      </div>

      <div>
        <SectionTitle>Popular ingredients this week</SectionTitle>
        <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {popular.map((p) => <ProductCard key={p.id} product={p} onAdd={(prod) => store.addToCart(prod.id)} />)}
        </div>
      </div>
    </div>
  );
}

export function SuppliersPage() {
  const store = useStore();
  const [query, setQuery] = useState('');
  const suppliers = SUPPLIERS.filter((s) => s.name.toLowerCase().includes(query.toLowerCase()) || s.location.toLowerCase().includes(query.toLowerCase()));

  return (
    <div>
      <PageHeader title="Suppliers" subtitle="Verified wholesalers and farms across Sabah" />
      <div className="relative mb-6 max-w-md">
        <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
        <input className="input !pl-10" placeholder="Search by name or location..." value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {suppliers.map((s) => {
          const isSaved = store.savedSuppliers.includes(s.id);
          return (
            <div key={s.id} className="card p-5 hover:shadow-lift transition">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 text-white flex items-center justify-center font-display font-extrabold">
                    {s.logo}
                  </span>
                  <div>
                    <p className="font-bold text-sm text-neutral-900 dark:text-white">{s.name}</p>
                    <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                      <Rating value={s.rating} size={11} /> ({s.reviews})
                    </div>
                  </div>
                </div>
                <button onClick={() => store.toggleSaveSupplier(s.id)} className="cursor-pointer" aria-label="Save supplier">
                  <Heart size={18} className={isSaved ? 'text-accent-500' : 'text-neutral-300 dark:text-neutral-600'} fill={isSaved ? 'currentColor' : 'none'} />
                </button>
              </div>
              <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">{s.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {s.categories.map((c) => (
                  <span key={c} className="badge bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">{c}</span>
                ))}
              </div>
              <div className="mt-4 pt-3 border-t border-neutral-50 dark:border-neutral-800 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                <span className="flex items-center gap-1"><MapPin size={12} /> {s.location}</span>
                <span className="flex items-center gap-1 text-accent-600 font-semibold"><Clock size={12} /> {s.deliveryTime}</span>
                <span className="flex items-center gap-1"><Package size={12} /> {s.products} items</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function OrdersPage({ onTrack, onInvoice }: { onTrack: (id: string) => void; onInvoice: (id: string) => void }) {
  const store = useStore();
  const [tab, setTab] = useState<'active' | 'completed' | 'cancelled'>('active');
  const [rating, setRating] = useState<{ orderId: string; value: number } | null>(null);

  const filtered = store.orders.filter((o) =>
    tab === 'active' ? !['Completed', 'Cancelled'].includes(o.status) : tab === 'completed' ? o.status === 'Completed' : o.status === 'Cancelled',
  );

  return (
    <div>
      <PageHeader title="My Orders" subtitle="Track deliveries, reorder favourites and download invoices" />
      <div className="flex gap-2 mb-6">
        {(['active', 'completed', 'cancelled'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold capitalize transition cursor-pointer ${
              tab === t ? 'bg-primary-600 text-white' : 'bg-white dark:bg-neutral-900 text-neutral-500 dark:text-neutral-400 border border-neutral-100 dark:border-neutral-800 hover:text-primary-600'
            }`}
          >
            {t} orders
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card p-10 text-center text-sm text-neutral-400">No {tab} orders.</div>
      ) : (
        <div className="space-y-4">
          {filtered.map((o) => (
            <div key={o.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-neutral-900 dark:text-white">{o.id}</p>
                    <StatusBadge status={o.status} />
                  </div>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {new Date(o.date).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })} · {o.items.length} items · {o.paymentMethod}
                  </p>
                </div>
                <p className="font-extrabold font-display text-lg text-neutral-900 dark:text-white">{formatRM(o.total)}</p>
              </div>
              <div className="mt-3 space-y-1">
                {o.items.map((it) => (
                  <p key={it.productId} className="text-sm text-neutral-600 dark:text-neutral-300">
                    {it.quantity} × {it.name} <span className="text-neutral-400 text-xs">— {it.supplierName}</span>
                  </p>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {o.status !== 'Cancelled' && !['Delivered', 'Completed'].includes(o.status) && (
                  <button className="btn-primary !py-2 !text-xs" onClick={() => onTrack(o.id)}>Track Order</button>
                )}
                {!o.cancelled && (
                  <>
                    <button className="btn-outline !py-2 !text-xs" onClick={() => onInvoice(o.id)}>View Invoice</button>
                    <button
                      className="btn-outline !py-2 !text-xs"
                      onClick={() => {
                        for (const it of o.items) store.addToCart(it.productId, it.quantity);
                        store.showToast('Items added back to your cart');
                      }}
                    >
                      Reorder
                    </button>
                  </>
                )}
                {o.status === 'Completed' && !o.rating && (
                  <button className="btn-ghost !py-2 !text-xs text-accent-600" onClick={() => setRating({ orderId: o.id, value: 5 })}>
                    Rate this order
                  </button>
                )}
                {o.rating && <span className="badge bg-amber-50 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 !py-2">You rated {o.rating} stars</span>}
              </div>
            </div>
          ))}
        </div>
      )}

      {rating && (
        <div className="fixed inset-0 z-50 bg-neutral-950/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setRating(null)}>
          <div className="card p-6 w-full max-w-sm text-center animate-pop" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-bold text-lg text-neutral-900 dark:text-white">Rate order {rating.orderId}</h3>
            <div className="flex justify-center my-5">
              <StarRatingInput value={rating.value} onChange={(v) => setRating({ ...rating, value: v })} />
            </div>
            <div className="flex gap-3">
              <button className="btn-outline flex-1" onClick={() => setRating(null)}>Cancel</button>
              <button
                className="btn-primary flex-1"
                onClick={() => {
                  store.rateOrder(rating.orderId, rating.value);
                  store.showToast('Thanks for your feedback!');
                  setRating(null);
                }}
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ProfilePage({ onLogout }: { onLogout: () => void }) {
  const store = useStore();
  return (
    <div className="max-w-2xl">
      <PageHeader title="Profile" subtitle="Manage your business account" />
      <div className="card p-6 mb-5 flex items-center gap-5">
        <span className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-800 text-white flex items-center justify-center font-display font-extrabold text-xl">
          {(store.user?.name ?? 'Guest').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
        </span>
        <div>
          <p className="font-bold text-lg text-neutral-900 dark:text-white">{store.user?.name}</p>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 flex items-center gap-1"><MapPin size={12} /> {store.user?.email}</p>
          <span className="badge bg-primary-50 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 mt-1"><ShieldCheck size={11} /> Verified business</span>
        </div>
      </div>
      <div className="card divide-y divide-neutral-50 dark:divide-neutral-800">
        {[
          { icon: <Store size={17} />, label: 'Business information', desc: 'Name, registration number, business hours' },
          { icon: <MapPin size={17} />, label: 'Delivery addresses', desc: store.user?.address || 'Add a delivery address at checkout' },
          { icon: <Bell size={17} />, label: 'Notification preferences', desc: 'Urgent offers, order updates, promotions' },
          { icon: <User size={17} />, label: 'Account settings', desc: `Phone: ${store.user?.phone || 'not set'}` },
          { icon: <Settings size={17} />, label: 'App settings', desc: 'Language, dark mode, accessibility' },
        ].map((row) => (
          <button key={row.label} className="w-full flex items-center gap-4 p-4 text-left hover:bg-neutral-50 dark:hover:bg-neutral-800/60 transition cursor-pointer" onClick={() => store.showToast('Profile editing is simulated in this prototype')}>
            <span className="text-primary-600">{row.icon}</span>
            <span className="flex-1">
              <span className="block font-semibold text-sm text-neutral-900 dark:text-white">{row.label}</span>
              <span className="block text-xs text-neutral-400">{row.desc}</span>
            </span>
            <span className="text-neutral-300">›</span>
          </button>
        ))}
      </div>
      <button className="btn-outline mt-5 text-red-500 hover:!border-red-300 hover:!text-red-600 w-full" onClick={onLogout}>
        <LogOut size={16} /> Log out
      </button>
    </div>
  );
}
