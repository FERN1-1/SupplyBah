import { CheckCircle2, Download, MapPin, Package, ClipboardList, ArrowRight, Receipt, X } from 'lucide-react';
import { formatRM } from '../lib/data';
import { useStore } from '../lib/store';
import { Modal } from './ui';
import type { Order } from '../lib/types';

export function ConfirmPaymentModal({
  open,
  onClose,
  onConfirm,
  order,
  methodName,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  order: Order;
  methodName: string;
}) {
  return (
    <Modal open={open} onClose={onClose}>
      <h3 className="font-bold text-xl text-neutral-900 dark:text-white">Confirm Payment?</h3>
      <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">Please review before completing the payment.</p>
      <div className="mt-5 space-y-3 text-sm bg-neutral-50 dark:bg-neutral-800/60 rounded-2xl p-4">
        <div className="flex justify-between"><span className="text-neutral-500">Order total</span><span className="font-bold text-primary-700 dark:text-primary-400">{formatRM(order.total)}</span></div>
        <div className="flex justify-between"><span className="text-neutral-500">Payment method</span><span className="font-semibold text-neutral-900 dark:text-white">{methodName}</span></div>
        <div className="flex justify-between gap-6"><span className="text-neutral-500 shrink-0">Delivery address</span><span className="text-right text-neutral-800 dark:text-neutral-100">{order.address}</span></div>
        <div className="flex justify-between"><span className="text-neutral-500">Estimated arrival</span><span className="font-semibold text-neutral-900 dark:text-white">{order.estimatedArrival}</span></div>
      </div>
      <div className="flex gap-3 mt-6">
        <button className="btn-outline flex-1" onClick={onClose}><X size={16} /> Cancel</button>
        <button className="btn-primary flex-1" onClick={onConfirm}><CheckCircle2 size={16} /> Confirm Payment</button>
      </div>
    </Modal>
  );
}

export function PaymentSuccessPage({
  order,
  onTrack,
  onInvoice,
  onDashboard,
}: {
  order: Order;
  onTrack: () => void;
  onInvoice: () => void;
  onDashboard: () => void;
}) {
  return (
    <div className="max-w-lg mx-auto text-center py-10 animate-pop">
      <div className="w-20 h-20 mx-auto rounded-3xl bg-primary-50 dark:bg-primary-900/40 flex items-center justify-center text-primary-600 animate-pulse-soft">
        <CheckCircle2 size={42} />
      </div>
      <h1 className="mt-6 text-3xl font-extrabold font-display text-neutral-900 dark:text-white">Payment Successful</h1>
      <p className="mt-2 text-neutral-500 dark:text-neutral-400">Your ingredients are being arranged. Suppliers have been notified.</p>

      <div className="card p-6 mt-8 text-left space-y-4">
        <div className="flex justify-between text-sm">
          <span className="text-neutral-500">Order ID</span>
          <span className="font-bold text-neutral-900 dark:text-white font-mono">{order.id}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-neutral-500">Payment status</span>
          <span className="badge bg-primary-50 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300">Paid</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-neutral-500">Payment method</span>
          <span className="font-semibold text-neutral-900 dark:text-white">{order.paymentMethod}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-neutral-500">Amount paid</span>
          <span className="font-bold text-neutral-900 dark:text-white">{formatRM(order.total)}</span>
        </div>
        <div className="flex justify-between text-sm gap-6">
          <span className="text-neutral-500 shrink-0">Estimated delivery</span>
          <span className="text-right font-semibold text-accent-600 dark:text-accent-400">{order.estimatedArrival}</span>
        </div>
      </div>

      <div className="mt-8 grid sm:grid-cols-3 gap-3">
        <button className="btn-primary" onClick={onTrack}>Track Order <ArrowRight size={15} /></button>
        <button className="btn-outline" onClick={onInvoice}><Receipt size={16} /> View Invoice</button>
        <button className="btn-ghost" onClick={onDashboard}>Back to Dashboard</button>
      </div>
    </div>
  );
}

export function InvoiceView({ order, onBack, onDownload }: { order: Order; onBack: () => void; onDownload: () => void }) {
  const { showToast } = useStore();
  return (
    <div className="max-w-2xl mx-auto">
      <button className="btn-ghost mb-4 !pl-0" onClick={onBack}>‹ Back</button>
      <div className="card overflow-hidden">
        <div className="bg-gradient-to-r from-primary-700 to-primary-900 text-white p-6 flex items-start justify-between">
          <div>
            <p className="font-display font-extrabold text-xl">SupplyBah Sdn Bhd</p>
            <p className="text-xs text-primary-200 mt-1">Lot 15, Jalan Pantai, 88000 Kota Kinabalu, Sabah</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-primary-200 uppercase tracking-wider">Invoice</p>
            <p className="font-bold font-mono">{order.invoiceNo}</p>
            <p className="text-xs text-primary-200 mt-1">Order date: {new Date(order.date).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
          </div>
        </div>
        <div className="p-6">
          <div className="grid sm:grid-cols-2 gap-6 mb-6 text-sm">
            <div>
              <p className="label">Billed to</p>
              <p className="font-semibold text-neutral-900 dark:text-white">Warisan Square Kopitiam</p>
              <p className="text-neutral-500 dark:text-neutral-400">{order.address}</p>
            </div>
            <div className="sm:text-right">
              <p className="label">Payment</p>
              <p className="font-semibold text-neutral-900 dark:text-white">{order.paymentMethod}</p>
              <p className="text-primary-600 font-semibold">Paid</p>
            </div>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-neutral-100 dark:border-neutral-800 text-left text-xs text-neutral-400 uppercase tracking-wider">
                <th className="pb-2">Product / Supplier</th>
                <th className="pb-2 text-center">Qty</th>
                <th className="pb-2 text-right">Price</th>
                <th className="pb-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((it) => (
                <tr key={it.productId} className="border-b border-neutral-50 dark:border-neutral-800/60">
                  <td className="py-2.5">
                    <p className="font-semibold text-neutral-900 dark:text-white">{it.name}</p>
                    <p className="text-xs text-neutral-400">{it.supplierName}</p>
                  </td>
                  <td className="py-2.5 text-center text-neutral-600 dark:text-neutral-300">{it.quantity} {it.unit}</td>
                  <td className="py-2.5 text-right text-neutral-600 dark:text-neutral-300">{formatRM(it.price)}</td>
                  <td className="py-2.5 text-right font-semibold text-neutral-900 dark:text-white">{formatRM(it.price * it.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-5 ml-auto max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between text-neutral-500"><span>Subtotal</span><span>{formatRM(order.subtotal)}</span></div>
            <div className="flex justify-between text-neutral-500"><span>Delivery fee</span><span>{formatRM(order.deliveryFee)}</span></div>
            <div className="flex justify-between text-neutral-500"><span>Service fee</span><span>{formatRM(order.serviceFee)}</span></div>
            <div className="flex justify-between pt-2 border-t border-neutral-100 dark:border-neutral-800 font-bold text-base"><span>Total paid</span><span className="text-primary-700 dark:text-primary-400">{formatRM(order.total)}</span></div>
          </div>
          <button className="btn-primary w-full mt-6" onClick={() => { onDownload(); showToast('Invoice PDF downloaded (simulated)'); }}>
            <Download size={16} /> Download Invoice
          </button>
          <p className="text-[11px] text-neutral-400 text-center mt-3 flex items-center justify-center gap-1">
            <Package size={11} /> Invoice generated automatically after payment
          </p>
        </div>
      </div>
    </div>
  );
}

export function TrackingPage({
  order,
  onBack,
  onInvoice,
}: {
  order: Order;
  onBack: () => void;
  onInvoice: () => void;
}) {
  const store = useStore();
  const timeline = ['Payment Completed', 'Supplier Preparing Order', 'Driver Assigned', 'Out For Delivery', 'Delivered'];
  const statusMap: Record<string, number> = {
    Pending: 1, Accepted: 1, Preparing: 2, 'Ready For Delivery': 3, 'Driver Assigned': 3, 'Out For Delivery': 4, Delivered: 5, Completed: 5, Cancelled: 0,
  };
  const current = statusMap[order.status] ?? 1;
  const sup = order.items[0] ? order.items[0].supplierName : 'Multiple suppliers';

  return (
    <div className="max-w-2xl mx-auto">
      <button className="btn-ghost mb-4 !pl-0" onClick={onBack}>‹ Back to orders</button>
      <div className="card p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-extrabold font-display text-neutral-900 dark:text-white">Track Order {order.id}</h1>
            <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
              Estimated arrival: <span className="font-semibold text-accent-600 dark:text-accent-400">{order.estimatedArrival}</span>
            </p>
          </div>
          <span className="badge bg-primary-50 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300">{order.deliveryOption}</span>
        </div>

        <div className="mt-8 space-y-0">
          {timeline.map((t, i) => {
            const done = i < current;
            const isCurrent = i === current - 1;
            return (
              <div key={t} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center border-2 transition-all duration-300 ${
                      done ? 'bg-primary-600 border-primary-600 text-white' : 'border-neutral-200 dark:border-neutral-700 text-neutral-300'
                    } ${isCurrent && !done ? 'animate-pulse-soft border-primary-600 text-primary-600' : ''}`}
                  >
                    <CheckCircle2 size={17} />
                  </div>
                  {i < timeline.length - 1 && (
                    <div className={`w-0.5 flex-1 min-h-[36px] ${i < current - 1 ? 'bg-primary-600' : 'bg-neutral-200 dark:bg-neutral-700'}`} />
                  )}
                </div>
                <div className="pb-6">
                  <p className={`font-semibold text-sm ${done || isCurrent ? 'text-neutral-900 dark:text-white' : 'text-neutral-400'}`}>{t}</p>
                  {isCurrent && !done && <p className="text-xs text-accent-600 dark:text-accent-400 mt-0.5">In progress...</p>}
                  {done && i === current - 1 && <p className="text-xs text-primary-600 mt-0.5">Completed just now</p>}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-2 rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 p-4">
          <p className="label">Supplier</p>
          <p className="font-bold text-sm text-neutral-900 dark:text-white">{sup}</p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1 flex items-center gap-1">
            <MapPin size={12} /> {order.items[0]?.supplierName.includes('Sandakan') || order.items[0]?.supplierName.includes('Tawau') ? 'East Coast Sabah' : 'West Coast Sabah'} · Cold-chain vehicle
          </p>
          {order.driverName && (
            <div className="mt-3 pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center gap-3">
              <span className="w-9 h-9 rounded-full bg-accent-100 dark:bg-accent-900/40 text-accent-600 flex items-center justify-center font-bold text-sm">
                {order.driverName.split(' ').map((w) => w[0]).join('')}
              </span>
              <div>
                <p className="text-sm font-semibold text-neutral-900 dark:text-white">{order.driverName}</p>
                <p className="text-xs text-neutral-400">{order.driverVehicle}</p>
              </div>
              <button className="btn-outline ml-auto !py-1.5 !px-3 !text-xs" onClick={() => store.showToast('Calling driver... (simulated)')}>Call driver</button>
            </div>
          )}
        </div>

        <div className="mt-6 flex gap-3">
          <button className="btn-outline flex-1" onClick={onInvoice}><ClipboardList size={16} /> View Invoice</button>
          {order.status !== 'Delivered' && order.status !== 'Completed' && (
            <button className="btn-primary flex-1" onClick={() => { store.advanceOrderStatus(order.id); }}>
              Simulate next status
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
