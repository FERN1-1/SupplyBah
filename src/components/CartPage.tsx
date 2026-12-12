import { useState } from 'react';
import { Minus, Plus, Trash2, ShoppingCart, ArrowRight, Store, Clock, ShieldCheck, AlertTriangle } from 'lucide-react';
import { useStore } from '../lib/store';
import { formatRM, SUPPLIERS } from '../lib/data';
import { PageHeader } from './PortalShell';
import { FeeRows, EmptyState, Badge } from './ui';

export default function CartPage({ onCheckout, onContinue }: { onCheckout: () => void; onContinue: () => void }) {
  const store = useStore();
  const [moqWarning, setMoqWarning] = useState<string | null>(null);

  if (store.cartLines.length === 0) {
    return (
      <div>
        <PageHeader title="Your Cart" />
        <EmptyState
          icon={<ShoppingCart size={30} />}
          title="Your cart is empty"
          body="Browse the marketplace and add fresh ingredients from your favourite suppliers."
          action={<button className="btn-primary" onClick={onContinue}>Browse Products</button>}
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

  const changeQty = (line: (typeof store.cartLines)[number], newQty: number) => {
    const belowMoq = store.updateQty(line.id, newQty);
    if (belowMoq) {
      setMoqWarning(`Minimum order quantity for this product is ${line.moq} ${line.unit}.`);
      window.setTimeout(() => setMoqWarning(null), 3000);
    } else {
      setMoqWarning(null);
    }
  };

  return (
    <div>
      <PageHeader title="Your Cart" subtitle={`${store.cartCount} items from ${bySupplier.size} supplier${bySupplier.size > 1 ? 's' : ''}`} />

      {moqWarning && (
        <div className="mb-4 flex items-center gap-2 rounded-2xl border-l-4 border-accent-500 bg-accent-50 dark:bg-accent-900/25 p-4 text-sm font-medium text-accent-700 dark:text-accent-300 animate-fade-in">
          <AlertTriangle size={17} className="shrink-0" /> {moqWarning}
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
        <div className="space-y-5">
          {[...bySupplier.entries()].map(([supId, lines]) => {
            const sup = SUPPLIERS.find((s) => s.id === supId);
            return (
              <div key={supId} className="card overflow-hidden">
                <div className="flex items-center gap-3 px-5 py-3 bg-neutral-50 dark:bg-neutral-800/60 border-b border-neutral-100 dark:border-neutral-800">
                  <Store size={16} className="text-primary-600" />
                  <p className="font-bold text-sm text-neutral-900 dark:text-white">{sup?.name}</p>
                  <Badge tone="orange"><Clock size={11} /> {sup?.deliveryTime} delivery</Badge>
                  <span className="ml-auto text-[11px] text-neutral-400 hidden sm:block">{sup?.location}</span>
                </div>
                <div className="divide-y divide-neutral-50 dark:divide-neutral-800">
                  {lines.map((line) => {
                    const atMoq = line.quantity <= line.moq;
                    return (
                      <div key={line.id} className="p-4 sm:p-5 flex gap-4 items-center">
                        <img src={line.image} alt={line.name} className="w-20 h-20 rounded-xl object-cover shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-neutral-900 dark:text-white">{line.name}</p>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">{formatRM(line.price)} / {line.unit}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-400">
                            <span>MOQ: <strong className="text-neutral-600 dark:text-neutral-300">{line.moq} {line.unit}</strong></span>
                            <span>Est. arrival: <strong className="text-neutral-600 dark:text-neutral-300">{line.deliveryEstimate}</strong></span>
                            <span>Supplier: <strong className="text-neutral-600 dark:text-neutral-300">{line.supplier.name}</strong></span>
                          </div>
                          <div className="mt-2 flex items-center gap-2">
                            <button
                              className="w-8 h-8 rounded-lg border border-neutral-200 dark:border-neutral-700 flex items-center justify-center transition enabled:hover:border-primary-600 enabled:hover:text-primary-600 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                              onClick={() => changeQty(line, line.quantity - 1)}
                              disabled={atMoq}
                              aria-label={atMoq ? `Minimum order quantity is ${line.moq} ${line.unit}` : 'Decrease quantity'}
                            >
                              <Minus size={14} />
                            </button>
                            <input
                              type="number"
                              className="input !w-16 !py-1.5 text-center font-bold text-sm"
                              value={line.quantity}
                              min={line.moq}
                              onChange={(e) => changeQty(line, Number(e.target.value))}
                              aria-label="Quantity"
                            />
                            <button
                              className="w-8 h-8 rounded-lg border border-neutral-200 dark:border-neutral-700 flex items-center justify-center hover:border-primary-600 hover:text-primary-600 transition cursor-pointer"
                              onClick={() => changeQty(line, line.quantity + 1)}
                              aria-label="Increase quantity"
                            >
                              <Plus size={14} />
                            </button>
                            <span className="text-[11px] text-neutral-400 ml-1">{line.unit}</span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-extrabold font-display text-neutral-900 dark:text-white">{formatRM(line.price * line.quantity)}</p>
                          <button
                            className="mt-2 inline-flex items-center gap-1 text-xs text-red-500 hover:text-red-600 font-semibold cursor-pointer"
                            onClick={() => store.removeFromCart(line.id)}
                          >
                            <Trash2 size={13} /> Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <button className="btn-outline" onClick={onContinue}>
            Continue Shopping
          </button>
        </div>

        <div className="lg:sticky lg:top-24">
          <div className="card p-6">
            <h3 className="font-bold text-neutral-900 dark:text-white mb-4">Order Summary</h3>
            <FeeRows subtotal={store.subtotal} deliveryFee={store.deliveryFee} serviceFee={store.serviceFee} total={store.total} />
            <div className="mt-3 flex items-center gap-2 text-[11px] text-neutral-400">
              <ShieldCheck size={13} className="text-primary-600 shrink-0" />
              Platform service fee: 5% of subtotal. Quantities cannot go below each supplier's MOQ.
            </div>
            <button className="btn-primary w-full mt-5 !py-3" onClick={onCheckout}>
              Proceed to Checkout <ArrowRight size={16} />
            </button>
            <p className="text-[11px] text-neutral-400 mt-3 text-center">
              Multi-supplier orders are split automatically — each supplier delivers their portion.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
