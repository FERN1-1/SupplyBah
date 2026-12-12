import { useMemo, useState } from 'react';
import { Zap, Clock, CalendarClock, Truck, Store, CreditCard, ArrowLeft, MapPin, User } from 'lucide-react';
import { SUPPLIERS, formatRM } from '../lib/data';
import { SERVICE_FEE_RATE, useStore } from '../lib/store';
import { PageHeader } from './PortalShell';
import { EmptyState, FeeRows, Badge } from './ui';

export interface CheckoutDetails {
  name: string;
  phone: string;
  address: string;
  deliveryOption: string;
}

export const DELIVERY_OPTIONS = [
  { id: 'urgent', name: 'Urgent Delivery (3-6 Hours)', fee: 25, icon: <Zap size={16} />, note: 'Priority dispatch — fastest available' },
  { id: 'sameday', name: 'Same Day Delivery', fee: 15, icon: <Clock size={16} />, note: 'Arrives today, before closing time' },
  { id: 'scheduled', name: 'Scheduled Delivery', fee: 8, icon: <CalendarClock size={16} />, note: 'Pick a date and time window' },
];

export default function CheckoutPage({ onBack, onPay }: { onBack: () => void; onPay: (details: CheckoutDetails, fee: number) => void }) {
  const store = useStore();
  const [details, setDetails] = useState<CheckoutDetails>({
    name: store.user?.name ?? '',
    phone: store.user?.phone ?? '',
    address: store.user?.address ?? '',
    deliveryOption: 'urgent',
  });

  const selected = DELIVERY_OPTIONS.find((o) => o.id === details.deliveryOption)!;
  const deliveryFee = useMemo(() => (store.cartLines.length ? selected.fee : 0), [selected.fee, store.cartLines.length]);
  const serviceFee = store.subtotal * SERVICE_FEE_RATE;
  const total = store.subtotal + deliveryFee + serviceFee;

  if (store.cartLines.length === 0) {
    return (
      <div>
        <PageHeader title="Checkout" />
        <EmptyState
          icon={<Truck size={28} />}
          title="Nothing to check out"
          body="Your cart is empty. Add some products first."
          action={<button className="btn-primary" onClick={onBack}>Browse Products</button>}
        />
      </div>
    );
  }

  const bySupplier = new Map<string, typeof store.cartLines>();
  for (const line of store.cartLines) {
    const list = bySupplier.get(line.supplier.id) ?? [];
    list.push(line);
    bySupplier.set(line.supplier.id, list);
  }

  return (
    <div>
      <PageHeader title="Checkout" subtitle="Confirm your details and delivery speed" />
      <button className="btn-ghost mb-4 !pl-0" onClick={onBack}><ArrowLeft size={17} /> Back to cart</button>

      <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
        <div className="space-y-5">
          <div className="card p-6">
            <h3 className="font-bold text-lg text-neutral-900 dark:text-white mb-4 flex items-center gap-2"><User size={18} className="text-primary-600" /> Customer details</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Business / Contact name</label>
                <input className="input" value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} />
              </div>
              <div>
                <label className="label">Phone number</label>
                <input className="input" value={details.phone} onChange={(e) => setDetails({ ...details, phone: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Delivery address</label>
                <textarea className="input min-h-[70px] resize-none" value={details.address} onChange={(e) => setDetails({ ...details, address: e.target.value })} />
              </div>
            </div>
          </div>

          <div className="card p-6">
            <h3 className="font-bold text-lg text-neutral-900 dark:text-white mb-4 flex items-center gap-2"><Truck size={18} className="text-primary-600" /> Delivery options</h3>
            <div className="space-y-3">
              {DELIVERY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setDetails({ ...details, deliveryOption: opt.id })}
                  className={`w-full flex items-center gap-4 rounded-2xl border-2 p-4 text-left transition-all cursor-pointer ${
                    details.deliveryOption === opt.id
                      ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/25'
                      : 'border-neutral-100 dark:border-neutral-800 hover:border-primary-300'
                  }`}
                >
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${details.deliveryOption === opt.id ? 'bg-primary-600 text-white' : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500'}`}>
                    {opt.icon}
                  </span>
                  <span className="flex-1">
                    <span className="block font-semibold text-sm text-neutral-900 dark:text-white">{opt.name}</span>
                    <span className="block text-xs text-neutral-500 dark:text-neutral-400">{opt.note}</span>
                  </span>
                  <span className="font-bold text-sm text-neutral-900 dark:text-white">{formatRM(opt.fee)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="card p-6">
            <h3 className="font-bold text-lg text-neutral-900 dark:text-white mb-4 flex items-center gap-2"><Store size={18} className="text-primary-600" /> Order summary by supplier</h3>
            <div className="space-y-4">
              {[...bySupplier.entries()].map(([supId, lines]) => {
                const sup = SUPPLIERS.find((s) => s.id === supId);
                return (
                  <div key={supId} className="rounded-2xl border border-neutral-100 dark:border-neutral-800 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-2.5 bg-neutral-50 dark:bg-neutral-800/60">
                      <p className="font-semibold text-sm text-neutral-900 dark:text-white flex items-center gap-2"><Store size={14} className="text-primary-600" /> {sup?.name}</p>
                      <Badge tone="orange">{sup?.deliveryTime}</Badge>
                    </div>
                    {lines.map((l) => (
                      <div key={l.id} className="flex items-center justify-between px-4 py-2.5 border-t border-neutral-50 dark:border-neutral-800 text-sm">
                        <span className="text-neutral-700 dark:text-neutral-200">{l.name} <span className="text-neutral-400">× {l.quantity} {l.unit}</span></span>
                        <span className="font-semibold text-neutral-900 dark:text-white">{formatRM(l.price * l.quantity)}</span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="lg:sticky lg:top-24 card p-6">
          <h3 className="font-bold text-neutral-900 dark:text-white mb-4">Payment summary</h3>
          <FeeRows subtotal={store.subtotal} deliveryFee={deliveryFee} serviceFee={serviceFee} total={total} />
          <div className="mt-4 flex items-start gap-2 text-xs text-neutral-400 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl p-3">
            <MapPin size={13} className="shrink-0 mt-0.5" /> Delivering to: {details.address}
          </div>
          <button className="btn-primary w-full mt-5 !py-3" onClick={() => onPay(details, deliveryFee)}>
            <CreditCard size={17} /> Proceed to Payment
          </button>
        </div>
      </div>
    </div>
  );
}
