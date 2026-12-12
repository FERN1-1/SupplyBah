import { useState } from 'react';
import {
  Users, Truck, Package, ClipboardList, Zap, DollarSign, TrendingUp, ShieldCheck, XCircle, Search, Star, Check,
} from 'lucide-react';
import { SUPPLIERS, formatRM } from '../lib/data';
import { useStore } from '../lib/store';
import { PageHeader } from './PortalShell';
import { Badge, StatCard, StatusBadge, SectionTitle } from './ui';

export default function AdminDashboard() {
  const store = useStore();
  const [tab, setTab] = useState('dashboard');
  const [query, setQuery] = useState('');
  const [productTab, setProductTab] = useState(false);

  const customers = [
    { id: 'c-1', name: 'Warisan Square Kopitiam', type: 'Café', location: 'Kota Kinabalu', orders: 42, spent: 4820 },
    { id: 'c-2', name: 'The Sandakan Lobster House', type: 'Restaurant', location: 'Sandakan', orders: 118, spent: 22600 },
    { id: 'c-3', name: 'Bistro 202', type: 'Restaurant', location: 'Kota Kinabalu', orders: 67, spent: 9340 },
    { id: 'c-4', name: 'Nasi Katik Corner', type: 'Food stall', location: 'Tuaran', orders: 29, spent: 2140 },
    { id: 'c-5', name: 'Grand Berjaya Catering', type: 'Catering', location: 'Penampang', orders: 88, spent: 15750 },
  ];

  const revenueSeries = [8200, 9400, 7600, 11000, 13200, 16800, 14500];
  const maxRev = Math.max(...revenueSeries);
  const totalRevenue = revenueSeries.reduce((a, b) => a + b, 0);

  const tabs = [
    { id: 'dashboard', label: 'Overview' },
    { id: 'customers', label: 'Customers' },
    { id: 'suppliers', label: 'Suppliers' },
    { id: 'products', label: 'Products' },
    { id: 'orders', label: 'Orders' },
    { id: 'urgent', label: 'Urgent Requests' },
    { id: 'revenue', label: 'Revenue' },
  ];

  const filteredSuppliers = SUPPLIERS.filter((s) => s.name.toLowerCase().includes(query.toLowerCase()));
  const filteredCustomers = customers.filter((c) => c.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <PageHeader
          title="Admin Dashboard"
          subtitle="SupplyBah platform management · Sabah, Malaysia"
          action={<Badge tone="orange">Admin prototype</Badge>}
        />

        <div className="flex gap-2 mb-8 overflow-x-auto pb-1 scrollbar-thin">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition cursor-pointer ${
                tab === t.id ? 'bg-accent-500 text-white shadow-lg shadow-accent-500/25' : 'bg-white dark:bg-neutral-900 border border-neutral-100 dark:border-neutral-800 text-neutral-500 hover:text-accent-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'dashboard' && (
          <div className="space-y-8 animate-fade-in">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard icon={<Users size={18} />} label="Customers" value="1,240" sub="+86 this month" />
              <StatCard icon={<Truck size={18} />} label="Suppliers" value={String(SUPPLIERS.length)} sub="3 pending approval" tone="orange" />
              <StatCard icon={<ClipboardList size={18} />} label="Orders this week" value="412" sub="95% success rate" tone="blue" />
              <StatCard icon={<DollarSign size={18} />} label="Commission earned" value={formatRM(totalRevenue * 0.05)} sub="5% service fee" tone="amber" />
            </div>
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card p-6">
                <SectionTitle>Platform GMV this week</SectionTitle>
                <div className="flex items-end gap-3 h-44">
                  {revenueSeries.map((v, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center gap-2">
                      <div className={`w-full rounded-t-lg ${i === 5 ? 'bg-accent-500' : 'bg-primary-500'}`} style={{ height: `${(v / maxRev) * 100}%` }} />
                      <span className="text-[10px] text-neutral-400">{['M', 'T', 'W', 'T', 'F', 'S', 'S'][i]}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card p-6">
                <SectionTitle>Pending actions</SectionTitle>
                <div className="space-y-3 text-sm">
                  <button className="w-full flex items-center justify-between rounded-2xl bg-accent-50 dark:bg-accent-900/25 p-4 text-left cursor-pointer hover:shadow-soft transition" onClick={() => setTab('suppliers')}>
                    <span className="flex items-center gap-3"><Truck size={17} className="text-accent-600" /> <span className="font-semibold text-neutral-900 dark:text-white">3 suppliers awaiting approval</span></span>
                    <span className="text-neutral-400">›</span>
                  </button>
                  <button className="w-full flex items-center justify-between rounded-2xl bg-primary-50 dark:bg-primary-900/25 p-4 text-left cursor-pointer hover:shadow-soft transition" onClick={() => setTab('urgent')}>
                    <span className="flex items-center gap-3"><Zap size={17} className="text-primary-600" /> <span className="font-semibold text-neutral-900 dark:text-white">{store.urgentRequests.filter((r) => r.status === 'Waiting for Suppliers').length} urgent requests need attention</span></span>
                    <span className="text-neutral-400">›</span>
                  </button>
                  <button className="w-full flex items-center justify-between rounded-2xl bg-sky-50 dark:bg-sky-900/25 p-4 text-left cursor-pointer hover:shadow-soft transition" onClick={() => setTab('orders')}>
                    <span className="flex items-center gap-3"><ClipboardList size={17} className="text-sky-600" /> <span className="font-semibold text-neutral-900 dark:text-white">{store.orders.filter((o) => o.status === 'Pending').length} orders pending supplier acceptance</span></span>
                    <span className="text-neutral-400">›</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'customers' && (
          <div className="animate-fade-in">
            <div className="relative mb-5 max-w-sm">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input className="input !pl-10" placeholder="Search customers..." value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="card overflow-x-auto">
              <table className="w-full text-sm min-w-[640px]">
                <thead>
                  <tr className="text-left text-xs text-neutral-400 uppercase tracking-wider border-b border-neutral-100 dark:border-neutral-800">
                    <th className="px-5 py-3">Business</th><th className="px-5 py-3">Type</th><th className="px-5 py-3">Location</th>
                    <th className="px-5 py-3 text-right">Orders</th><th className="px-5 py-3 text-right">Total spent</th><th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((c) => (
                    <tr key={c.id} className="border-b border-neutral-50 dark:border-neutral-800/60 last:border-0">
                      <td className="px-5 py-3 font-semibold text-neutral-900 dark:text-white">{c.name}</td>
                      <td className="px-5 py-3"><Badge tone="gray">{c.type}</Badge></td>
                      <td className="px-5 py-3 text-neutral-500 dark:text-neutral-400">{c.location}</td>
                      <td className="px-5 py-3 text-right text-neutral-700 dark:text-neutral-200">{c.orders}</td>
                      <td className="px-5 py-3 text-right font-bold text-neutral-900 dark:text-white">{formatRM(c.spent)}</td>
                      <td className="px-5 py-3 text-right">
                        <button className="btn-ghost !py-1 !text-xs text-accent-600" onClick={() => store.showToast(`Viewing ${c.name} (simulated)`)}>Manage</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'suppliers' && (
          <div className="animate-fade-in">
            <div className="relative mb-5 max-w-sm">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input className="input !pl-10" placeholder="Search suppliers..." value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              {filteredSuppliers.map((s) => {
                const approved = store.supplierApprovals[s.id];
                return (
                  <div key={s.id} className="card p-5">
                    <div className="flex items-start gap-3">
                      <span className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 text-white flex items-center justify-center font-display font-extrabold text-sm shrink-0">
                        {s.logo}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-sm text-neutral-900 dark:text-white truncate">{s.name}</p>
                        <div className="flex items-center gap-1.5 text-xs text-neutral-400">
                          <Star size={11} className="text-amber-400" fill="currentColor" /> {s.rating} · {s.location} · {s.products} products
                        </div>
                      </div>
                      {approved ? <Badge tone="green"><ShieldCheck size={11} /> Approved</Badge> : <Badge tone="amber">Pending</Badge>}
                    </div>
                    <div className="mt-4 flex gap-2">
                      {approved ? (
                        <button className="btn-outline flex-1 !py-2 !text-xs !text-red-500 hover:!border-red-300" onClick={() => store.approveSupplier(s.id, false)}>
                          <XCircle size={14} /> Suspend
                        </button>
                      ) : (
                        <button className="btn-primary flex-1 !py-2 !text-xs" onClick={() => { store.approveSupplier(s.id, true); store.showToast(`${s.name} approved`); }}>
                          <Check size={14} /> Approve
                        </button>
                      )}
                      <button className="btn-outline flex-1 !py-2 !text-xs" onClick={() => store.showToast(`Opening ${s.name} storefront (simulated)`)}>View store</button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'products' && (
          <div className="animate-fade-in">
            <button className="btn-outline mb-5" onClick={() => setProductTab(!productTab)}>
              <Package size={16} /> {productTab ? 'Show all' : 'Show low stock only'}
            </button>
            <div className="card overflow-x-auto">
              <table className="w-full text-sm min-w-[720px]">
                <thead>
                  <tr className="text-left text-xs text-neutral-400 uppercase tracking-wider border-b border-neutral-100 dark:border-neutral-800">
                    <th className="px-5 py-3">Product</th><th className="px-5 py-3">Category</th><th className="px-5 py-3">Supplier</th>
                    <th className="px-5 py-3 text-right">Price</th><th className="px-5 py-3 text-right">Stock</th><th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {store.products
                    .filter((p) => (productTab ? p.stock < 60 : true))
                    .slice(0, 12)
                    .map((p) => {
                      const sup = SUPPLIERS.find((s) => s.id === p.supplierId);
                      return (
                        <tr key={p.id} className="border-b border-neutral-50 dark:border-neutral-800/60 last:border-0">
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <img src={p.image} alt="" className="w-9 h-9 rounded-lg object-cover" loading="lazy" />
                              <span className="font-semibold text-neutral-900 dark:text-white">{p.name}</span>
                            </div>
                          </td>
                          <td className="px-5 py-3 text-neutral-500 dark:text-neutral-400">{p.category}</td>
                          <td className="px-5 py-3 text-neutral-500 dark:text-neutral-400">{sup?.name}</td>
                          <td className="px-5 py-3 text-right text-neutral-700 dark:text-neutral-200">{formatRM(p.price)}</td>
                          <td className="px-5 py-3 text-right font-semibold text-neutral-900 dark:text-white">{p.stock}</td>
                          <td className="px-5 py-3 text-right">
                            {p.active === false ? <Badge tone="red">Delisted</Badge> : p.stock < 60 ? <Badge tone="orange">Low</Badge> : <Badge tone="green">Active</Badge>}
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'orders' && (
          <div className="animate-fade-in space-y-3">
            {store.orders.map((o) => (
              <div key={o.id} className="card p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-sm text-neutral-900 dark:text-white">{o.id}</p>
                    <StatusBadge status={o.status} />
                  </div>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {new Date(o.date).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })} · {o.items.length} items · {o.paymentMethod}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="font-bold text-sm text-neutral-900 dark:text-white">{formatRM(o.total)}</p>
                  {['Pending', 'Accepted', 'Preparing', 'Ready For Delivery', 'Out For Delivery'].includes(o.status) && (
                    <button className="btn-ghost !py-1.5 !text-xs text-red-500" onClick={() => { store.setOrderStatus(o.id, 'Cancelled'); store.showToast(`Order ${o.id} cancelled by admin`); }}>
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'urgent' && (
          <div className="animate-fade-in space-y-3">
            {store.urgentRequests.map((r) => (
              <div key={r.id} className="card p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-sm text-neutral-900 dark:text-white">{r.ingredient}</p>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-xs text-neutral-400 mt-0.5">{r.id} · {r.customerName} · {r.quantity} · {r.location}</p>
                </div>
                <div className="flex items-center gap-2">
                  <p className="text-xs text-neutral-400">Budget: <strong className="text-neutral-800 dark:text-neutral-100">{r.budget}</strong></p>
                  {r.status === 'Waiting for Suppliers' && (
                    <button className="btn-ghost !py-1.5 !text-xs text-red-500" onClick={() => store.showToast(`${r.id} marked as expired (simulated)`)}>
                      Expire
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'revenue' && (
          <div className="animate-fade-in">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <StatCard icon={<DollarSign size={18} />} label="GMV this week" value={formatRM(totalRevenue)} />
              <StatCard icon={<TrendingUp size={18} />} label="Commission (5%)" value={formatRM(totalRevenue * 0.05)} tone="orange" />
              <StatCard icon={<Truck size={18} />} label="Delivery collected" value={formatRM(1240)} tone="blue" />
              <StatCard icon={<ClipboardList size={18} />} label="Avg order value" value={formatRM(totalRevenue / 412)} tone="amber" />
            </div>
            <div className="card p-6">
              <SectionTitle>Daily GMV</SectionTitle>
              <div className="flex items-end gap-3 h-52">
                {revenueSeries.map((v, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-2">
                    <span className="text-[10px] text-neutral-400 font-semibold">RM{v.toLocaleString()}</span>
                    <div className={`w-full rounded-t-lg ${i === 5 ? 'bg-accent-500' : 'bg-primary-500'}`} style={{ height: `${(v / maxRev) * 100}%` }} />
                    <span className="text-[10px] text-neutral-400">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
