import { useState } from 'react';
import {
  ClipboardList, Clock, Zap, TrendingUp, Package, Plus, Pencil, Trash2, ImagePlus,
  CheckCircle2, Wallet, ArrowDownToLine, Star, Save, AlertTriangle, ChevronRight, Send,
} from 'lucide-react';
import { CATEGORIES, SUPPLIERS, formatRM } from '../lib/data';
import { useStore } from '../lib/store';
import { PageHeader } from './PortalShell';
import { Badge, EmptyState, Modal, SectionTitle, StatCard, StatusBadge, StarRatingInput } from './ui';
import type { Product } from '../lib/types';


export function SupplierDashboard({ go }: { go: (p: string) => void }) {
  const store = useStore();
  const myOrders = store.orders.filter((o) => o.items.some((i) => i.supplierId === store.mySupplierId));
  const pending = myOrders.filter((o) => ['Pending', 'Accepted'].includes(o.status));
  const me = SUPPLIERS.find((x) => x.id === store.mySupplierId);
  const live = myOrders.filter((o) => !['Rejected', 'Cancelled'].includes(o.status));
  const myLines = live.flatMap((o) => o.items.filter((i) => i.supplierId === store.mySupplierId));
  const revenue = myLines.reduce((s, i) => s + i.price * i.quantity, 0);
  const sold = myLines.reduce((s, i) => s + i.quantity, 0);
  const verified = store.supplierApprovals[store.mySupplierId] ?? me?.verified ?? false;

  return (
    <div>
      <PageHeader
        title="Supplier Dashboard"
        subtitle={`${me?.name ?? store.user?.name ?? ''} · ${me?.location ?? ''}`}
        action={verified ? <Badge tone="green"><CheckCircle2 size={11} /> Verified supplier</Badge> : <Badge tone="amber">Pending verification</Badge>}
      />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
        <StatCard icon={<ClipboardList size={18} />} label="Today's orders" value={String(myOrders.length)} tone="green" />
        <StatCard icon={<Clock size={18} />} label="Pending orders" value={String(pending.length)} tone="amber" />
        <StatCard icon={<Zap size={18} />} label="Urgent requests" value={String(store.urgentRequests.filter((r) => r.status === 'Waiting for Suppliers' || r.status === 'Offers Received').length)} tone="orange" />
        <StatCard icon={<TrendingUp size={18} />} label="Revenue" value={formatRM(revenue)} tone="blue" />
        <StatCard icon={<Package size={18} />} label="Products sold" value={sold.toLocaleString()} sub="this month" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div>
          <SectionTitle>Recent orders</SectionTitle>
          <div className="space-y-3">
            {myOrders.slice(0, 4).map((o) => (
              <button key={o.id} className="card p-4 w-full text-left hover:shadow-lift transition cursor-pointer" onClick={() => go('orders')}>
                <div className="flex items-center justify-between">
                  <p className="font-bold text-sm text-neutral-900 dark:text-white">{o.id}</p>
                  <StatusBadge status={o.status} />
                </div>
                <p className="text-xs text-neutral-400 mt-1">{o.items.filter((i) => i.supplierId === store.mySupplierId).map((i) => `${i.quantity} × ${i.name}`).join(', ')}</p>
                <p className="text-sm font-bold text-primary-700 dark:text-primary-400 mt-1">
                  {formatRM(o.items.filter((i) => i.supplierId === store.mySupplierId).reduce((s, i) => s + i.price * i.quantity, 0))}
                </p>
              </button>
            ))}
          </div>
        </div>
        <div>
          <SectionTitle action={<button className="text-xs font-semibold text-primary-600 cursor-pointer" onClick={() => go('urgent')}>View all</button>}>
            Latest urgent requests
          </SectionTitle>
          <div className="space-y-3">
            {store.urgentRequests.slice(0, 3).map((r) => (
              <button key={r.id} className="card p-4 w-full text-left hover:shadow-lift transition cursor-pointer" onClick={() => go('urgent')}>
                <div className="flex items-center justify-between">
                  <p className="font-bold text-sm text-neutral-900 dark:text-white">{r.ingredient}</p>
                  <StatusBadge status={r.status} />
                </div>
                <p className="text-xs text-neutral-400 mt-1">{r.customerName} · {r.quantity} · {r.location}</p>
                <p className="text-xs text-accent-600 dark:text-accent-400 font-semibold mt-1 flex items-center gap-1">
                  Needed by: {r.deliveryTime} <ChevronRight size={12} />
                </p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const emptyForm = {
  name: '', category: CATEGORIES[0], price: '', unit: 'kg', stock: '', moq: '', deliveryEstimate: '3-4 hrs', description: '', image: '',
};

export function SupplierProducts() {
  const store = useStore();
  const [modal, setModal] = useState<{ mode: 'add' | 'edit'; product?: Product } | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [confirmDelete, setConfirmDelete] = useState<Product | null>(null);
  const mine = store.products.filter((p) => p.supplierId === store.mySupplierId);

  const openAdd = () => { setForm(emptyForm); setModal({ mode: 'add' }); };
  const openEdit = (p: Product) => {
    setForm({ name: p.name, category: p.category, price: String(p.price), unit: p.unit, stock: String(p.stock), moq: String(p.moq), deliveryEstimate: p.deliveryEstimate, description: p.description, image: p.image });
    setModal({ mode: 'edit', product: p });
  };

  const save = () => {
    if (!form.name || !form.price || !form.stock) { store.showToast('Please fill in name, price and stock'); return; }
    const base = {
      name: form.name,
      category: form.category,
      price: Number(form.price) || 0,
      unit: form.unit,
      stock: Number(form.stock) || 0,
      moq: Number(form.moq) || 1,
      supplierId: store.mySupplierId,
      image: form.image || 'https://images.pexels.com/photos/33214226/pexels-photo-33214226.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
      deliveryEstimate: form.deliveryEstimate,
      description: form.description || `Freshly listed product from ${store.user?.name ?? 'our supplier'}.`,
      active: true,
    };
    if (modal?.mode === 'edit' && modal.product) store.updateProduct(modal.product.id, base);
    else store.addProduct(base);
    setModal(null);
  };

  const f = (label: string, key: keyof typeof form, placeholder: string, type = 'text') => (
    <div>
      <label className="label">{label}</label>
      <input className="input" type={type} placeholder={placeholder} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </div>
  );

  return (
    <div>
      <PageHeader
        title="My Products"
        subtitle={`${mine.length} products listed`}
        action={<button className="btn-primary" onClick={openAdd}><Plus size={16} /> Add Product</button>}
      />
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {mine.map((p) => (
          <div key={p.id} className="card overflow-hidden">
            <div className="relative h-36">
              <img src={p.image} alt={p.name} className="w-full h-full object-cover" loading="lazy" />
              <span className="absolute top-3 left-3 badge bg-white/90 text-neutral-800 shadow">{p.category}</span>
            </div>
            <div className="p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold text-sm text-neutral-900 dark:text-white">{p.name}</h3>
                <StatusBadge status={p.active === false ? 'Cancelled' : 'Delivered'} />
              </div>
              <p className="mt-1 text-sm font-bold text-primary-700 dark:text-primary-400">{formatRM(p.price)} <span className="text-xs font-normal text-neutral-400">/ {p.unit}</span></p>
              <p className="text-xs text-neutral-400 mt-0.5">Stock {p.stock} · MOQ {p.moq} · {p.deliveryEstimate}</p>
              <div className="mt-3 flex gap-2">
                <button className="btn-outline flex-1 !py-2 !text-xs" onClick={() => openEdit(p)}><Pencil size={13} /> Edit</button>
                <button className="btn-outline flex-1 !py-2 !text-xs !text-red-500 hover:!border-red-300" onClick={() => setConfirmDelete(p)}><Trash2 size={13} /> Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modal !== null} onClose={() => setModal(null)} wide>
        <h3 className="font-bold text-lg text-neutral-900 dark:text-white mb-5">{modal?.mode === 'edit' ? 'Edit product' : 'Add new product'}</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">{f('Product name', 'name', 'e.g. Baby Kailan')}</div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>{f('Price (RM)', 'price', '0.00', 'number')}</div>
          <div>{f('Unit', 'unit', 'kg / tray / sack')}</div>
          <div>{f('Stock', 'stock', '100', 'number')}</div>
          <div>{f('Minimum order qty', 'moq', '5', 'number')}</div>
          <div>
            <label className="label">Delivery estimate</label>
            <select className="input" value={form.deliveryEstimate} onChange={(e) => setForm({ ...form, deliveryEstimate: e.target.value })}>
              {['3-4 hrs', '4-6 hrs', '3-5 hrs', '5-6 hrs'].map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label">Product image URL (optional upload placeholder)</label>
            <div className="flex gap-2">
              <input className="input" placeholder="https://..." value={form.image} onChange={(e) => setForm({ ...form, image: e.target.value })} />
              <button className="btn-outline shrink-0" onClick={() => store.showToast('Image picker is simulated in this prototype')}>
                <ImagePlus size={16} /> Upload
              </button>
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="label">Description</label>
            <textarea className="input min-h-[70px] resize-none" placeholder="Short description shown to buyers" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button className="btn-outline flex-1" onClick={() => setModal(null)}>Cancel</button>
          <button className="btn-primary flex-1" onClick={save}><Save size={16} /> Save product</button>
        </div>
      </Modal>

      <Modal open={confirmDelete !== null} onClose={() => setConfirmDelete(null)}>
        <div className="text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-red-50 dark:bg-red-900/30 text-red-500 flex items-center justify-center">
            <AlertTriangle size={26} />
          </div>
          <h3 className="mt-4 font-bold text-lg text-neutral-900 dark:text-white">Delete "{confirmDelete?.name}"?</h3>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">This removes the product from your storefront.</p>
          <div className="flex gap-3 mt-6">
            <button className="btn-outline flex-1" onClick={() => setConfirmDelete(null)}>Cancel</button>
            <button className="btn-primary flex-1 !bg-red-500 hover:!bg-red-600" onClick={() => { if (confirmDelete) store.deleteProduct(confirmDelete.id); setConfirmDelete(null); }}>Delete</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function SupplierInventory() {
  const store = useStore();
  const mine = store.products.filter((p) => p.supplierId === store.mySupplierId);
  const lowStock = mine.filter((p) => p.stock < 60);

  return (
    <div>
      <PageHeader title="Inventory" subtitle="Live stock levels across your catalogue" />
      {lowStock.length > 0 && (
        <div className="card p-4 mb-6 border-l-4 !border-l-accent-500 flex items-center gap-3">
          <AlertTriangle size={18} className="text-accent-500 shrink-0" />
          <p className="text-sm text-neutral-700 dark:text-neutral-200">
            <strong>{lowStock.length} products</strong> are running low (&lt;60 units). Restock soon to avoid missed orders.
          </p>
        </div>
      )}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead>
            <tr className="text-left text-xs text-neutral-400 uppercase tracking-wider border-b border-neutral-100 dark:border-neutral-800">
              <th className="px-5 py-3">Product</th>
              <th className="px-5 py-3">Category</th>
              <th className="px-5 py-3 text-right">Stock</th>
              <th className="px-5 py-3 text-right">MOQ</th>
              <th className="px-5 py-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {mine.map((p) => (
              <tr key={p.id} className="border-b border-neutral-50 dark:border-neutral-800/60 last:border-0">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <img src={p.image} alt="" className="w-9 h-9 rounded-lg object-cover" loading="lazy" />
                    <span className="font-semibold text-neutral-900 dark:text-white">{p.name}</span>
                  </div>
                </td>
                <td className="px-5 py-3 text-neutral-500 dark:text-neutral-400">{p.category}</td>
                <td className="px-5 py-3 text-right">
                  <input
                    type="number"
                    className="input !w-24 !py-1.5 text-right"
                    value={p.stock}
                    onChange={(e) => store.updateProduct(p.id, { stock: Math.max(0, Number(e.target.value)) })}
                  />
                </td>
                <td className="px-5 py-3 text-right text-neutral-500 dark:text-neutral-400">{p.moq} {p.unit}</td>
                <td className="px-5 py-3 text-right">
                  <Badge tone={p.stock < 60 ? 'orange' : 'green'}>{p.stock < 60 ? 'Low stock' : 'In stock'}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SupplierOrders() {
  const store = useStore();
  const mine = store.orders.filter((o) => o.items.some((i) => i.supplierId === store.mySupplierId));

  if (mine.length === 0) {
    return (
      <div>
        <PageHeader title="Orders" />
        <EmptyState icon={<ClipboardList size={28} />} title="No orders yet" body="Paid orders from customers will appear here the moment they happen." />
      </div>
    );
  }

  const advance = (id: string, status: string) => {
    store.setOrderStatus(id, status as never);
    store.showToast(`Order ${id} marked as ${status}`);
  };

  return (
    <div>
      <PageHeader title="Orders" subtitle="Paid orders from SupplyBah customers" />
      <div className="space-y-4">
        {mine.map((o) => {
          const myItems = o.items.filter((i) => i.supplierId === store.mySupplierId);
          return (
            <div key={o.id} className="card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-neutral-900 dark:text-white">{o.id}</p>
                    <StatusBadge status={o.status} />
                  </div>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {new Date(o.date).toLocaleDateString('en-MY', { day: 'numeric', month: 'short' })} · {o.deliveryOption} · Deliver to {o.address.split(',')[0]}
                  </p>
                </div>
                <p className="font-extrabold font-display text-primary-700 dark:text-primary-400">
                  {formatRM(myItems.reduce((s, i) => s + i.price * i.quantity, 0))}
                </p>
              </div>
              <div className="mt-3 space-y-1">
                {myItems.map((i) => (
                  <p key={i.productId} className="text-sm text-neutral-600 dark:text-neutral-300">{i.quantity} × {i.name} <span className="text-xs text-neutral-400">({i.unit})</span></p>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {o.status === 'Pending' && <button className="btn-primary !py-2 !text-xs" onClick={() => advance(o.id, 'Accepted')}>Accept Order</button>}
                {o.status === 'Accepted' && <button className="btn-primary !py-2 !text-xs" onClick={() => advance(o.id, 'Preparing')}>Start Preparing</button>}
                {o.status === 'Preparing' && <button className="btn-primary !py-2 !text-xs" onClick={() => advance(o.id, 'Ready For Delivery')}>Ready For Delivery</button>}
                {o.status === 'Ready For Delivery' && <button className="btn-primary !py-2 !text-xs" onClick={() => advance(o.id, 'Out For Delivery')}>Hand to Driver</button>}
                {o.status === 'Out For Delivery' && <button className="btn-primary !py-2 !text-xs" onClick={() => advance(o.id, 'Delivered')}>Mark Delivered</button>}
                {['Delivered', 'Completed'].includes(o.status) && <Badge tone="green"><CheckCircle2 size={11} /> Order fulfilled</Badge>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SupplierUrgentRequests() {
  const store = useStore();
  const [quote, setQuote] = useState<{ requestId: string; price: string; quantity: string; moq: string; deliveryFee: string; estimate: string; remarks: string } | null>(null);
  const [declined, setDeclined] = useState<string[]>([]);

  const visible = store.urgentRequests.filter((r) => !declined.includes(r.id));

  return (
    <div>
      <PageHeader title="Urgent Requests" subtitle="Emergency ingredient needs from nearby food businesses" />
      {visible.length === 0 && (
        <EmptyState icon={<Zap size={28} />} title="No open urgent requests" body="New emergency requests from customers near you will appear here." />
      )}
      <div className="space-y-4">
        {visible.map((r) => (
          <div key={r.id} className="card p-5 border-l-4 !border-l-accent-500 animate-fade-up">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-bold text-lg text-neutral-900 dark:text-white">{r.ingredient}</p>
                  <Badge tone="red"><Zap size={11} fill="currentColor" /> Urgent</Badge>
                  <StatusBadge status={r.status} />
                </div>
                <p className="text-xs text-neutral-400 mt-1">{r.id} · {r.customerName}</p>
              </div>
              <div className="text-right text-xs text-neutral-500 dark:text-neutral-400 space-y-0.5">
                <p>Quantity: <strong className="text-neutral-800 dark:text-neutral-100">{r.quantity}</strong></p>
                <p>Location: <strong className="text-neutral-800 dark:text-neutral-100">{r.location}</strong></p>
                <p>Needed by: <strong className="text-accent-600">{r.deliveryTime}</strong></p>
                <p>Budget: <strong className="text-neutral-800 dark:text-neutral-100">{r.budget}</strong></p>
              </div>
            </div>
            {r.notes !== 'No additional notes' && (
              <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl p-3">"{r.notes}"</p>
            )}
            {r.status === 'Delivered' ? (
              <Badge tone="green"><CheckCircle2 size={11} /> Request fulfilled</Badge>
            ) : r.status === 'Supplier Selected' || r.status === 'Preparing Order' || r.status === 'Driver Assigned' ? (
              <div className="mt-4 flex gap-2">
                <Badge tone="green">Customer accepted an offer</Badge>
                <button className="btn-outline !py-2 !text-xs" onClick={() => store.advanceUrgentStatus(r.id)}>Simulate next status</button>
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn-primary !py-2 !text-xs" onClick={() => setQuote({ requestId: r.id, price: '', quantity: r.quantity, moq: '5', deliveryFee: '15', estimate: '4 hrs', remarks: '' })}>
                  Send Quotation
                </button>
                <button className="btn-outline !py-2 !text-xs" onClick={() => { setDeclined([...declined, r.id]); store.showToast('Request accepted — preparing to quote'); }}>
                  Accept Request
                </button>
                <button className="btn-outline !py-2 !text-xs !text-red-500 hover:!border-red-300" onClick={() => { setDeclined([...declined, r.id]); store.showToast('Request rejected'); }}>
                  Reject Request
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      <Modal open={quote !== null} onClose={() => setQuote(null)}>
        <h3 className="font-bold text-lg text-neutral-900 dark:text-white mb-1">Send quotation</h3>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-5">The customer compares price, quantity and delivery time.</p>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Price quotation (RM)</label>
              <input className="input" type="number" placeholder="e.g. 190" value={quote?.price ?? ''} onChange={(e) => setQuote(q => q ? { ...q, price: e.target.value } : q)} />
            </div>
            <div>
              <label className="label">Delivery fee (RM)</label>
              <input className="input" type="number" placeholder="e.g. 15" value={quote?.deliveryFee ?? ''} onChange={(e) => setQuote(q => q ? { ...q, deliveryFee: e.target.value } : q)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Available quantity</label>
              <input className="input" type="number" value={quote?.quantity ?? ''} onChange={(e) => setQuote(q => q ? { ...q, quantity: e.target.value } : q)} />
            </div>
            <div>
              <label className="label">Supplier MOQ</label>
              <input className="input" type="number" value={quote?.moq ?? ''} onChange={(e) => setQuote(q => q ? { ...q, moq: e.target.value } : q)} />
            </div>
          </div>
          <div>
            <label className="label">Estimated delivery time</label>
            <select className="input" value={quote?.estimate ?? '4 hrs'} onChange={(e) => setQuote(q => q ? { ...q, estimate: e.target.value } : q)}>
              {['2-3 hrs', '3 hrs', '4 hrs', '5 hrs', '6 hrs'].map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Additional remarks</label>
            <textarea className="input min-h-[64px] resize-none" placeholder="e.g. Fresh stock reserved from today's auction" value={quote?.remarks ?? ''} onChange={(e) => setQuote(q => q ? { ...q, remarks: e.target.value } : q)} />
          </div>
          <button
            className="btn-accent w-full !py-3"
            onClick={() => {
              if (!quote) return;
              if (!quote.price) { store.showToast('Enter a price first'); return; }
              store.supplierRespondToRequest(quote.requestId, {
                price: Number(quote.price),
                quantity: Number(quote.quantity) || 10,
                moq: Number(quote.moq) || 5,
                deliveryFee: Number(quote.deliveryFee) || 0,
                estimate: quote.estimate,
                remarks: quote.remarks || 'No additional remarks',
              });
              setQuote(null);
            }}
          >
            <Send size={16} /> Send to customer
          </button>
        </div>
      </Modal>
    </div>
  );
}
export function SupplierPayments() {
  const store = useStore();
  const pending = store.supplierPayments.filter((p) => p.status === 'Pending');
  const completed = store.supplierPayments.filter((p) => p.status === 'Completed' && p.type === 'Sale');
  const revenue = store.supplierPayments.filter((p) => p.type === 'Sale').reduce((s, p) => s + p.amount, 0);
  const balance = 3240.5;

  return (
    <div>
      <PageHeader title="Payments" subtitle="Sales, withdrawals and payouts" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={<Wallet size={18} />} label="Available balance" value={formatRM(balance)} tone="green" />
        <StatCard icon={<Clock size={18} />} label="Pending payments" value={String(pending.length)} sub={formatRM(pending.reduce((s, p) => s + p.amount, 0))} tone="amber" />
        <StatCard icon={<CheckCircle2 size={18} />} label="Completed sales" value={String(completed.length)} tone="blue" />
        <StatCard icon={<TrendingUp size={18} />} label="Total revenue" value={formatRM(revenue)} tone="orange" />
      </div>
      <div className="card p-5 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-bold text-neutral-900 dark:text-white">Withdraw funds</p>
          <p className="text-xs text-neutral-400">Maybank ****8821 · 1-3 working days</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-outline !py-2 !text-xs" onClick={() => store.withdraw(500)}>Withdraw RM 500</button>
          <button className="btn-primary !py-2 !text-xs" onClick={() => store.withdraw(balance)}><ArrowDownToLine size={14} /> Withdraw all</button>
        </div>
      </div>
      <SectionTitle>Transaction history</SectionTitle>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[560px]">
          <thead>
            <tr className="text-left text-xs text-neutral-400 uppercase tracking-wider border-b border-neutral-100 dark:border-neutral-800">
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3">Description</th>
              <th className="px-5 py-3">Type</th>
              <th className="px-5 py-3 text-right">Amount</th>
              <th className="px-5 py-3 text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {store.supplierPayments.map((p) => (
              <tr key={p.id} className="border-b border-neutral-50 dark:border-neutral-800/60 last:border-0">
                <td className="px-5 py-3 text-neutral-500 dark:text-neutral-400">{p.date}</td>
                <td className="px-5 py-3 font-medium text-neutral-900 dark:text-white">{p.description}</td>
                <td className="px-5 py-3">
                  <Badge tone={p.type === 'Sale' ? 'green' : 'gray'}>{p.type}</Badge>
                </td>
                <td className={`px-5 py-3 text-right font-bold ${p.type === 'Sale' ? 'text-primary-700 dark:text-primary-400' : 'text-neutral-600 dark:text-neutral-300'}`}>
                  {p.type === 'Sale' ? '+' : '-'}{formatRM(p.amount)}
                </td>
                <td className="px-5 py-3 text-right"><Badge tone={p.status === 'Completed' ? 'green' : 'amber'}>{p.status}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SupplierAnalytics() {
  const store = useStore();
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const data = [820, 940, 760, 1100, 1320, 1680, 1450];
  const max = Math.max(...data);
  const catData = [
    { name: 'Fresh Vegetables', pct: 30 }, { name: 'Seafood', pct: 24 }, { name: 'Chicken', pct: 20 }, { name: 'Eggs & Dairy', pct: 16 }, { name: 'Herbs & Fruits', pct: 10 },
  ];

  return (
    <div>
      <PageHeader title="Analytics" subtitle={`Sales performance for ${store.user?.name ?? "your business"}`} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={<TrendingUp size={18} />} label="Weekly revenue" value={formatRM(8070)} sub="+12% vs last week" />
        <StatCard icon={<ClipboardList size={18} />} label="Orders" value="64" sub="+9 vs last week" tone="blue" />
        <StatCard icon={<Star size={18} />} label="Avg rating" value="4.8" tone="amber" />
        <StatCard icon={<Package size={18} />} label="Fulfilment rate" value="97%" tone="orange" />
      </div>
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="font-bold text-neutral-900 dark:text-white mb-6">Revenue this week</h3>
          <div className="flex items-end gap-3 h-48">
            {days.map((d, i) => (
              <div key={d} className="flex-1 flex flex-col items-center gap-2">
                <span className="text-[10px] text-neutral-400 font-semibold">RM{data[i]}</span>
                <div
                  className={`w-full rounded-t-lg transition-all duration-500 ${i === 5 ? 'bg-accent-500' : 'bg-primary-500'}`}
                  style={{ height: `${(data[i] / max) * 100}%` }}
                />
                <span className="text-xs text-neutral-400">{d}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-6">
          <h3 className="font-bold text-neutral-900 dark:text-white mb-6">Sales by category</h3>
          <div className="space-y-4">
            {catData.map((c) => (
              <div key={c.name}>
                <div className="flex justify-between text-sm mb-1.5">
                  <span className="text-neutral-700 dark:text-neutral-200 font-medium">{c.name}</span>
                  <span className="text-neutral-400">{c.pct}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-primary-500 to-primary-700 transition-all duration-700" style={{ width: `${c.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function SupplierReviews() {
  const store = useStore();
  const [replyFor, setReplyFor] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const reviews = [
    { id: '1', author: 'Ahmad F.', business: 'Kopitiam 1957', rating: 5, product: 'Tomato', comment: 'Vegetables always arrive crisp and cold. Never missed a 3-hour window.', date: '2 Dec 2026' },
    { id: '2', author: 'Lina T.', business: 'The Sandakan Lobster House', rating: 4, product: 'Cabbage', comment: 'Good pricing. Occasionally a substitute item when stock runs out.', date: '28 Nov 2026' },
    { id: '3', author: 'Ben L.', business: 'Steamboat Kaki KK', rating: 5, product: 'Onion', comment: 'Fast response on urgent requests. Reliable supplier.', date: '5 Dec 2026' },
    { id: '4', author: 'Siti R.', business: 'Nasi Katik Corner', rating: 5, product: 'Farm Eggs Grade A', comment: 'Eggs delivered before breakfast rush every single time.', date: '1 Dec 2026' },
  ];

  return (
    <div>
      <PageHeader title="Reviews" subtitle={`What customers say about ${store.user?.name ?? "your business"}`} />
      <div className="grid lg:grid-cols-[300px_1fr] gap-6 items-start">
        <div className="card p-6 text-center lg:sticky lg:top-24">
          <p className="text-5xl font-extrabold font-display text-neutral-900 dark:text-white">4.8</p>
          <div className="flex justify-center my-3">
            <StarRatingInput value={5} onChange={() => {}} />
          </div>
          <p className="text-xs text-neutral-400">Based on 214 reviews</p>
          <div className="mt-5 space-y-2 text-left">
            {[5, 4, 3, 2, 1].map((n) => (
              <div key={n} className="flex items-center gap-2 text-xs">
                <span className="w-3 text-neutral-400">{n}★</span>
                <div className="flex-1 h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                  <div className="h-full bg-amber-400 rounded-full" style={{ width: n === 5 ? '82%' : n === 4 ? '13%' : n === 3 ? '3%' : '1%' }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-4">
          {reviews.map((r) => (
            <div key={r.id} className="card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-primary-50 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300 flex items-center justify-center font-bold text-sm">
                    {r.author[0]}
                  </span>
                  <div>
                    <p className="font-semibold text-sm text-neutral-900 dark:text-white">{r.author} <span className="text-neutral-400 font-normal">· {r.business}</span></p>
                    <p className="text-xs text-neutral-400">{r.date} · re: {r.product}</p>
                  </div>
                </div>
                <div className="flex gap-0.5">
                  {Array.from({ length: r.rating }).map((_, i) => <Star key={i} size={13} className="text-amber-400" fill="currentColor" strokeWidth={0} />)}
                </div>
              </div>
              <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-300">{r.comment}</p>
              {replyFor === r.id ? (
                <div className="mt-3 flex gap-2">
                  <input className="input !py-2 text-sm" placeholder="Write a public reply..." value={reply} onChange={(e) => setReply(e.target.value)} />
                  <button
                    className="btn-primary !py-2 !text-xs shrink-0"
                    onClick={() => { setReplyFor(null); setReply(''); store.showToast('Reply posted publicly'); }}
                  >
                    Post
                  </button>
                </div>
              ) : (
                <button className="mt-3 text-xs font-semibold text-primary-600 cursor-pointer" onClick={() => setReplyFor(r.id)}>Reply to review</button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SupplierSettings() {
  const store = useStore();
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    name: store.user?.name ?? '',
    email: store.user?.email ?? '',
    phone: store.user?.phone ?? '',
    address: store.user?.address ?? '',
    areas: 'Kota Kinabalu, Penampang, Tuaran',
    hours: '4:00 AM - 6:00 PM daily',
    deliveryArea: 'Kota Kinabalu + 25km radius',
  });

  return (
    <div className="max-w-2xl">
      <PageHeader title="Settings" subtitle="Storefront and delivery configuration" />
      <div className="card p-6 space-y-4">
        {([
          ['Business name', 'name'], ['Email', 'email'], ['Phone', 'phone'], ['Business address', 'address'],
          ['Locations served', 'areas'], ['Operating hours', 'hours'], ['Delivery area', 'deliveryArea'],
        ] as const).map(([label, key]) => (
          <div key={key}>
            <label className="label">{label}</label>
            <input className="input" value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
          </div>
        ))}
        <button
          className="btn-primary w-full"
          onClick={() => { setSaved(true); store.showToast('Settings saved'); window.setTimeout(() => setSaved(false), 2000); }}
        >
          <Save size={16} /> {saved ? 'Saved!' : 'Save changes'}
        </button>
      </div>
    </div>
  );
}
