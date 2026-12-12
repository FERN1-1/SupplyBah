import React from 'react';
import { Star, Moon, Sun, CheckCircle2, Clock, Truck } from 'lucide-react';
import { formatRM } from '../lib/data';
import { useStore } from '../lib/store';

export function Rating({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1 text-amber-500">
      <Star size={size} fill="currentColor" strokeWidth={0} />
      <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">{value.toFixed(1)}</span>
    </span>
  );
}

export function StarRatingInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} onClick={() => onChange(n)} className="cursor-pointer" aria-label={`Rate ${n} stars`}>
          <Star
            size={26}
            className={n <= value ? 'text-amber-400' : 'text-neutral-300 dark:text-neutral-600'}
            fill={n <= value ? 'currentColor' : 'none'}
          />
        </button>
      ))}
    </div>
  );
}

export function Badge({ tone, children }: { tone: 'green' | 'orange' | 'gray' | 'red' | 'blue' | 'amber'; children: React.ReactNode }) {
  const tones = {
    green: 'bg-primary-50 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300',
    orange: 'bg-accent-50 text-accent-700 dark:bg-accent-900/40 dark:text-accent-300',
    gray: 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300',
    red: 'bg-red-50 text-red-600 dark:bg-red-900/40 dark:text-red-300',
    blue: 'bg-sky-50 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  };
  return <span className={`badge ${tones[tone]}`}>{children}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === 'Delivered' || status === 'Completed' || status === 'Payment Successful' || status === 'Paid' || status === 'Accepted' || status === 'Delivered' 
      ? 'green'
      : status === 'Cancelled' || status === 'Rejected'
      ? 'red'
      : status === 'Pending' || status === 'Waiting for Suppliers' || status === 'Expired'
      ? 'amber'
      : status === 'Offers Received' || status === 'Preparing' || status === 'Preparing Order'
      ? 'orange'
      : 'blue';
  return <Badge tone={tone as 'green' | 'orange' | 'gray' | 'red' | 'blue' | 'amber'}>{status}</Badge>;
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="text-lg font-bold text-neutral-900 dark:text-white">{children}</h2>
      {action}
    </div>
  );
}

export function StatCard({ icon, label, value, sub, tone = 'green' }: { icon: React.ReactNode; label: string; value: string; sub?: string; tone?: 'green' | 'orange' | 'blue' | 'amber' }) {
  const tones = {
    green: 'bg-primary-50 text-primary-600 dark:bg-primary-900/40 dark:text-primary-300',
    orange: 'bg-accent-50 text-accent-600 dark:bg-accent-900/40 dark:text-accent-300',
    blue: 'bg-sky-50 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300',
  };
  return (
    <div className="card p-5 hover:shadow-lift transition-shadow duration-200">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${tones[tone]} mb-3`}>{icon}</div>
      <p className="text-2xl font-extrabold font-display text-neutral-900 dark:text-white">{value}</p>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">{label}</p>
      {sub && <p className="text-xs text-neutral-400 dark:text-neutral-500 mt-1">{sub}</p>}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="card p-12 text-center animate-fade-in">
      <div className="w-16 h-16 rounded-2xl bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center mx-auto mb-4 text-neutral-400">
        {icon}
      </div>
      <h3 className="font-bold text-lg text-neutral-900 dark:text-white">{title}</h3>
      <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1 max-w-sm mx-auto">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Modal({ open, onClose, children, wide }: { open: boolean; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-neutral-950/60 backdrop-blur-sm animate-fade-in" onClick={onClose} />
      <div className={`relative card w-full ${wide ? 'max-w-2xl' : 'max-w-md'} p-6 max-h-[90vh] overflow-y-auto animate-pop`}>
        {children}
      </div>
    </div>
  );
}

export function DarkToggle() {
  const { dark, toggleDark } = useStore();
  return (
    <button
      onClick={toggleDark}
      className="btn-ghost !px-2.5"
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

export function Toast() {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] animate-slide-up">
      <div className="glass bg-neutral-900/90 dark:bg-neutral-800/90 text-white text-sm font-medium px-5 py-3 rounded-full shadow-lift flex items-center gap-2">
        <CheckCircle2 size={16} className="text-primary-400" />
        {toast}
      </div>
    </div>
  );
}

export function OfferTimeline({ status }: { status: string }) {
  const flow = ['Waiting for Suppliers', 'Offers Received', 'Supplier Selected', 'Preparing Order', 'Driver Assigned', 'Delivered'];
  const idx = flow.indexOf(status);
  return (
    <div className="flex items-center flex-wrap gap-y-2">
      {flow.map((s, i) => (
        <React.Fragment key={s}>
          <div className="flex flex-col items-center w-[92px] shrink-0 sm:w-[104px]">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center border-2 text-xs font-bold transition-colors duration-300 ${
                i < idx
                  ? 'bg-primary-600 border-primary-600 text-white'
                  : i === idx
                  ? 'border-primary-600 text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-900/30 animate-pulse-soft'
                  : 'border-neutral-200 dark:border-neutral-700 text-neutral-400'
              }`}
            >
              {i < idx ? <CheckCircle2 size={16} /> : i === idx && status === 'Delivered' ? <CheckCircle2 size={16} /> : i + 1}
            </div>
            <span className={`text-[10px] mt-1.5 text-center leading-tight ${i <= idx ? 'text-neutral-800 dark:text-neutral-100 font-semibold' : 'text-neutral-400'}`}>{s}</span>
          </div>
          {i < flow.length - 1 && <div className={`h-0.5 flex-1 min-w-[12px] -mt-4 ${i < idx ? 'bg-primary-600' : 'bg-neutral-200 dark:bg-neutral-700'}`} />}
        </React.Fragment>
      ))}
    </div>
  );
}

export function DeliveryTimeChip({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-primary-700 dark:text-primary-400">
      <Clock size={12} /> {text}
    </span>
  );
}

export function FeeRows({ subtotal, deliveryFee, serviceFee, total }: { subtotal: number; deliveryFee: number; serviceFee: number; total: number }) {
  const r = (n: number) => formatRM(n);
  return (
    <div className="space-y-2 text-sm">
      <div className="flex justify-between text-neutral-600 dark:text-neutral-300"><span>Subtotal</span><span>{r(subtotal)}</span></div>
      <div className="flex justify-between text-neutral-600 dark:text-neutral-300"><span>Delivery fee</span><span>{r(deliveryFee)}</span></div>
      <div className="flex justify-between text-neutral-600 dark:text-neutral-300"><span>Service fee (5%)</span><span>{r(serviceFee)}</span></div>
      <div className="flex justify-between pt-2 border-t border-neutral-100 dark:border-neutral-800 font-bold text-base text-neutral-900 dark:text-white"><span>Total</span><span className="text-primary-700 dark:text-primary-400">{r(total)}</span></div>
    </div>
  );
}

export function DriverInfo({ name, vehicle }: { name?: string; vehicle?: string }) {
  if (!name) return null;
  return (
    <div className="flex items-center gap-3 card p-4 !shadow-none bg-neutral-50 dark:bg-neutral-800/60">
      <div className="w-11 h-11 rounded-full bg-accent-100 dark:bg-accent-900/40 flex items-center justify-center text-accent-600 dark:text-accent-300">
        <Truck size={20} />
      </div>
      <div>
        <p className="text-sm font-semibold text-neutral-900 dark:text-white">{name}</p>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">{vehicle ?? 'Delivery partner'}</p>
      </div>
    </div>
  );
}
