import { useState } from 'react';
import { Zap, Check, X, MapPin, Clock, Package, Send, Wallet, MessageSquare, ArrowRight, Handshake, Truck } from 'lucide-react';
import { SABAH_LOCATIONS, SUPPLIERS, formatRM } from '../lib/data';
import { useStore } from '../lib/store';
import { PageHeader } from './PortalShell';
import { Badge, EmptyState, Modal, OfferTimeline, Rating, StatusBadge } from './ui';

export default function UrgentRequestPage({ onTrack, onCheckout }: { onTrack?: () => void; onCheckout?: () => void }) {
  const store = useStore();
  const [form, setForm] = useState({ ingredient: '', quantity: '', unit: 'kg', address: 'Warisan Square, Jalan Sultan Abdul Aziz, 88000 Kota Kinabalu', location: 'Kota Kinabalu', deliveryTime: '', budget: '', notes: '' });
  const [accepting, setAccepting] = useState<{ requestId: string; offerId: string } | null>(null);
  const myRequests = store.urgentRequests;

  const submit = () => {
    if (!form.ingredient || !form.quantity || !form.deliveryTime) {
      store.showToast('Please fill in ingredient, quantity and required delivery time');
      return;
    }
    store.createUrgentRequest({
      ingredient: form.ingredient,
      quantity: form.quantity,
      unit: form.unit,
      location: form.address || form.location,
      deliveryTime: form.deliveryTime,
      budget: form.budget ? `RM ${form.budget}` : 'Not specified',
      notes: form.notes || 'No additional notes',
    });
    setForm({ ...form, ingredient: '', quantity: '', deliveryTime: '', budget: '', notes: '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div>
      <PageHeader
        title="Urgent Request"
        subtitle="Out of stock mid-service? Broadcast your need — even for items not listed on the marketplace."
      />

      <div className="card overflow-hidden mb-8">
        <div className="relative bg-gradient-to-r from-accent-500 to-accent-600 p-8 sm:p-10 text-center text-white">
          <div className="absolute inset-0 bg-black/10" />
          <div className="relative">
            <span className="inline-flex w-14 h-14 rounded-2xl bg-white/20 backdrop-blur items-center justify-center mb-4 animate-pulse-soft">
              <Zap size={26} fill="currentColor" />
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold font-display">Need it right now?</h2>
            <p className="mt-2 text-white/90 max-w-md mx-auto text-sm sm:text-base">
              Request ANY ingredient — listed or not. Every nearby supplier receives it instantly and quotes you directly.
            </p>
            <button
              className="btn bg-white text-accent-600 hover:bg-accent-50 mt-5 !px-8 !py-3 text-base font-bold"
              onClick={() => document.getElementById('urgent-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
            >
              <Zap size={18} fill="currentColor" /> Create Urgent Request
            </button>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-[420px_1fr] gap-6 items-start">
        {/* Form */}
        <div className="card p-6 lg:sticky lg:top-24" id="urgent-form">
          <h3 className="font-bold text-lg text-neutral-900 dark:text-white mb-5 flex items-center gap-2">
            <Send size={18} className="text-accent-500" /> New urgent request
          </h3>
          <div className="space-y-4">
            <div>
              <label className="label">Ingredient needed *</label>
              <input className="input" placeholder="e.g. Fresh chicken, mackerel, coriander — anything" value={form.ingredient} onChange={(e) => setForm({ ...form, ingredient: e.target.value })} />
              <p className="text-[11px] text-neutral-400 mt-1">Doesn't have to exist in the marketplace — suppliers will source it.</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Quantity *</label>
                <input className="input" type="number" min={1} placeholder="e.g. 10" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
              </div>
              <div>
                <label className="label">Unit</label>
                <select className="input" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                  {['kg', 'g', 'tray', 'pack', 'pc', 'carton', 'litre'].map((u) => <option key={u}>{u}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="label">Delivery address *</label>
              <textarea className="input min-h-[64px] resize-none" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
            </div>
            <div>
              <label className="label">Area</label>
              <select className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })}>
                {SABAH_LOCATIONS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Required delivery time *</label>
              <input className="input" placeholder="e.g. Today before 6:00 PM" value={form.deliveryTime} onChange={(e) => setForm({ ...form, deliveryTime: e.target.value })} />
            </div>
            <div>
              <label className="label">Maximum budget (optional)</label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-neutral-400">RM</span>
                <input className="input !pl-10" type="number" min={0} placeholder="e.g. 150" value={form.budget} onChange={(e) => setForm({ ...form, budget: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="label">Additional notes</label>
              <textarea
                className="input min-h-[80px] resize-none"
                placeholder="Preparation instructions, packaging preferences..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
            <button className="btn-accent w-full !py-3 text-base" onClick={submit}>
              <Zap size={17} fill="currentColor" /> Submit Request
            </button>
            <p className="text-[11px] text-neutral-400 text-center">Suppliers within your area are notified instantly. Offers usually arrive in 2-10 minutes.</p>
          </div>
        </div>

        {/* Requests list */}
        <div className="space-y-5">
          {myRequests.length === 0 && (
            <EmptyState icon={<Zap size={28} />} title="No urgent requests yet" body="Create one on the left and watch offers roll in live." />
          )}
          {myRequests.map((req) => {
            const numOffers = req.offers.length;
            return (
              <div key={req.id} className="card p-6 animate-fade-up">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold text-lg text-neutral-900 dark:text-white">{req.ingredient}</h3>
                      <StatusBadge status={req.status} />
                    </div>
                    <p className="text-xs text-neutral-400 mt-1">{req.id} · {req.customerName}</p>
                  </div>
                  <div className="text-right text-xs text-neutral-500 dark:text-neutral-400 space-y-0.5">
                    <p className="flex items-center gap-1 justify-end"><Package size={11} /> {req.quantity} {req.unit}</p>
                    <p className="flex items-center gap-1 justify-end"><MapPin size={11} /> {req.location.split(',')[0]}</p>
                    <p className="flex items-center gap-1 justify-end"><Clock size={11} /> {req.deliveryTime}</p>
                    <p className="flex items-center gap-1 justify-end"><Wallet size={11} /> Budget: {req.budget}</p>
                  </div>
                </div>

                {req.notes !== 'No additional notes' && (
                  <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400 flex items-start gap-1.5 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl p-3">
                    <MessageSquare size={14} className="shrink-0 mt-0.5" /> {req.notes}
                  </p>
                )}

                <div className="mt-4">
                  <OfferTimeline status={req.status} />
                </div>

                <div className="mt-5">
                  <p className="label">
                    {req.status === 'Waiting for Suppliers' ? 'Notifying nearby suppliers...' : `Quotations received (${numOffers})`}
                  </p>
                  {req.status === 'Waiting for Suppliers' && (
                    <div className="flex items-center gap-2 text-sm text-accent-600 dark:text-accent-400 font-medium animate-pulse-soft">
                      <span className="w-2 h-2 rounded-full bg-accent-500" /> Waiting for suppliers to respond
                    </div>
                  )}
                  <div className="space-y-3">
                    {req.offers.map((offer) => {
                      const sup = SUPPLIERS.find((s) => s.id === offer.supplierId);
                      const totalWithFee = offer.price + offer.deliveryFee;
                      return (
                        <div key={offer.id} className="rounded-2xl border border-neutral-100 dark:border-neutral-800 p-4 hover:shadow-soft transition">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="flex items-center gap-3">
                              <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 text-white flex items-center justify-center font-display font-extrabold text-sm">
                                {sup?.logo}
                              </span>
                              <div>
                                <p className="font-bold text-sm text-neutral-900 dark:text-white">{sup?.name}</p>
                                <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                                  <Rating value={sup?.rating ?? 0} size={11} /> · {sup?.location}
                                </div>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="font-extrabold font-display text-primary-700 dark:text-primary-400">{formatRM(offer.price)}</p>
                              <p className="text-[11px] text-neutral-400">+ {formatRM(offer.deliveryFee)} delivery</p>
                              <p className="text-xs font-bold text-neutral-900 dark:text-white mt-0.5">Total {formatRM(totalWithFee)}</p>
                            </div>
                          </div>
                          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] bg-neutral-50 dark:bg-neutral-800/60 rounded-xl p-3">
                            <div><p className="text-neutral-400">Available qty</p><p className="font-semibold text-neutral-800 dark:text-neutral-100">{offer.quantity} {req.unit}</p></div>
                            <div><p className="text-neutral-400">Supplier MOQ</p><p className="font-semibold text-neutral-800 dark:text-neutral-100">{offer.moq} {req.unit}</p></div>
                            <div><p className="text-neutral-400">Est. arrival</p><p className="font-semibold text-accent-600 dark:text-accent-400 flex items-center gap-1"><Truck size={10} /> {offer.deliveryEstimate}</p></div>
                            <div><p className="text-neutral-400">Rating</p><p className="font-semibold text-neutral-800 dark:text-neutral-100">{sup?.rating.toFixed(1)} / 5.0</p></div>
                          </div>
                          {offer.remarks && (
                            <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400 italic">"{offer.remarks}"</p>
                          )}
                          {offer.status === 'Pending' && req.status === 'Offers Received' && (
                            <div className="mt-3 flex gap-2">
                              <button className="btn-primary flex-1 !py-2" onClick={() => setAccepting({ requestId: req.id, offerId: offer.id })}>
                                <Check size={15} /> Accept Offer
                              </button>
                              <button className="btn-outline flex-1 !py-2" onClick={() => store.rejectOffer(req.id, offer.id)}>
                                <X size={15} /> Reject Offer
                              </button>
                            </div>
                          )}
                          {offer.status === 'Accepted' && (
                            <div className="mt-3 flex flex-wrap gap-2 items-center">
                              <Badge tone="green"><Handshake size={11} /> Accepted — supplier confirmed</Badge>
                              {onCheckout && (
                                <button className="btn-primary !py-2 !text-xs ml-auto" onClick={onCheckout}>
                                  Proceed to Checkout <ArrowRight size={13} />
                                </button>
                              )}
                            </div>
                          )}
                          {offer.status === 'Rejected' && <Badge tone="red">Rejected</Badge>}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {req.status === 'Delivered' && (
                  <button className="btn-outline mt-4 w-full" onClick={onTrack}>
                    Track delivery <ArrowRight size={15} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <Modal open={accepting !== null} onClose={() => setAccepting(null)}>
        <h3 className="font-bold text-lg text-neutral-900 dark:text-white">Accept this quotation?</h3>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-2">
          The selected supplier will start preparing your ingredients immediately. Other offers will be declined automatically.
        </p>
        <div className="flex gap-3 mt-6">
          <button className="btn-outline flex-1" onClick={() => setAccepting(null)}>Cancel</button>
          <button
            className="btn-primary flex-1"
            onClick={() => {
              if (accepting) store.acceptOffer(accepting.requestId, accepting.offerId);
              setAccepting(null);
            }}
          >
            Accept
          </button>
        </div>
      </Modal>
    </div>
  );
}
