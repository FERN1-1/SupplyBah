import { useState } from 'react';
import {
  Landmark, QrCode, Wallet, Smartphone, Rocket, CreditCard, Banknote,
  CheckCircle2, ShieldCheck, Loader2, ArrowLeft, Building2,
} from 'lucide-react';
import { formatRM } from '../lib/data';
import type { CheckoutDetails } from './CheckoutPage';

export const PAYMENT_METHODS = [
  { id: 'fpx', name: 'FPX Online Banking', desc: 'All major Malaysian banks', icon: <Landmark size={20} /> },
  { id: 'duitnow', name: 'DuitNow QR', desc: 'Scan with any banking app', icon: <QrCode size={20} /> },
  { id: 'tng', name: "Touch 'n Go eWallet", desc: 'Approve in your eWallet', icon: <Wallet size={20} /> },
  { id: 'grabpay', name: 'GrabPay', desc: 'Pay with GrabPay credits', icon: <Smartphone size={20} /> },
  { id: 'boost', name: 'Boost', desc: 'Pay with Boost wallet', icon: <Rocket size={20} /> },
  { id: 'card', name: 'Visa / Mastercard', desc: 'Credit or debit card', icon: <CreditCard size={20} /> },
  { id: 'cod', name: 'Cash on Delivery', desc: 'Pay the driver in cash', icon: <Banknote size={20} /> },
];

const BANKS = ['Maybank', 'CIMB Bank', 'Public Bank', 'RHB Bank', 'Hong Leong Bank', 'Bank Islam', 'Ambank', 'BSN'];

const QR_URL =
  'https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=duitnow-supplybah-demo-payment';

export default function PaymentPage({
  total,
  details,
  onBack,
  onConfirmed,
}: {
  total: number;
  details: CheckoutDetails;
  onBack: () => void;
  onConfirmed: (method: string) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [bank, setBank] = useState('');
  const [step, setStep] = useState<'select' | 'procedure' | 'processing' | 'done'>('select');
  const [card, setCard] = useState({ number: '', name: '', expiry: '', cvv: '' });

  const method = PAYMENT_METHODS.find((m) => m.id === selected);

  const pick = (id: string) => {
    setSelected(id);
    setStep('procedure');
  };

  const canProceed = () => {
    if (!selected) return false;
    if (selected === 'fpx') return bank !== '';
    if (selected === 'card')
      return card.number.replace(/\s/g, '').length >= 12 && card.name && card.expiry && card.cvv.length >= 3;
    return true;
  };

  const startProcessing = () => {
    setStep('processing');
    window.setTimeout(() => setStep('done'), 2200);
  };

  return (
    <div className="max-w-2xl mx-auto">
      <button className="btn-ghost mb-4 !pl-0" onClick={onBack}><ArrowLeft size={17} /> Back to checkout</button>

      <div className="card overflow-hidden">
        <div className="bg-gradient-to-r from-primary-700 to-primary-900 p-6 text-white flex items-center justify-between">
          <div>
            <p className="text-primary-200 text-xs font-semibold uppercase tracking-wider">Secure payment</p>
            <p className="text-3xl font-extrabold font-display mt-1">{formatRM(total)}</p>
            <p className="text-xs text-primary-100/80 mt-1 flex items-center gap-1"><ShieldCheck size={12} /> 256-bit encrypted · Sandbox mode — no real money moves</p>
          </div>
          <ShieldCheck size={44} className="text-primary-300/60" />
        </div>

        <div className="p-6">
          {step === 'select' && (
            <div className="animate-fade-in">
              <h3 className="font-bold text-lg text-neutral-900 dark:text-white mb-1">Choose payment method</h3>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-5">Delivery to: {details.address}</p>
              <div className="space-y-2.5">
                {PAYMENT_METHODS.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => pick(m.id)}
                    className="w-full flex items-center gap-4 rounded-2xl border-2 border-neutral-100 dark:border-neutral-800 p-4 text-left hover:border-primary-500 hover:bg-primary-50/50 dark:hover:bg-primary-900/20 transition-all cursor-pointer group"
                  >
                    <span className="w-11 h-11 rounded-xl bg-neutral-100 dark:bg-neutral-800 group-hover:bg-primary-100 group-hover:text-primary-700 dark:group-hover:bg-primary-900/50 dark:group-hover:text-primary-300 flex items-center justify-center text-neutral-600 dark:text-neutral-300 transition">
                      {m.icon}
                    </span>
                    <span className="flex-1">
                      <span className="block font-semibold text-sm text-neutral-900 dark:text-white">{m.name}</span>
                      <span className="block text-xs text-neutral-500 dark:text-neutral-400">{m.desc}</span>
                    </span>
                    <span className="text-neutral-300 group-hover:text-primary-600">›</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 'procedure' && method && (
            <div className="animate-fade-in">
              <button className="btn-ghost mb-4 !px-2 !pl-0 text-sm" onClick={() => setStep('select')}>‹ Change method</button>
              <h3 className="font-bold text-lg text-neutral-900 dark:text-white flex items-center gap-2 mb-5">
                <span className="text-primary-600">{method.icon}</span> {method.name}
              </h3>

              {selected === 'fpx' && (
                <div className="space-y-4">
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">Step 1 of 2 — select your bank to continue.</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {BANKS.map((b) => (
                      <button
                        key={b}
                        onClick={() => setBank(b)}
                        className={`flex items-center gap-2 rounded-xl border-2 p-3 text-sm font-semibold transition cursor-pointer ${
                          bank === b ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300' : 'border-neutral-100 dark:border-neutral-800 text-neutral-700 dark:text-neutral-200 hover:border-primary-300'
                        }`}
                      >
                        <Building2 size={15} /> {b}
                      </button>
                    ))}
                  </div>
                  <div className="rounded-2xl bg-sky-50 dark:bg-sky-900/30 border border-sky-100 dark:border-sky-900 p-4 text-sm text-sky-800 dark:text-sky-200">
                    <p className="font-semibold">Simulated banking page</p>
                    <p className="text-xs mt-1">After continuing, you will see a mock {bank || 'bank'} confirmation screen. Do not enter real credentials.</p>
                  </div>
                  <button className="btn-primary w-full !py-3" disabled={!bank} onClick={startProcessing}>
                    Continue to {bank || 'bank'}
                  </button>
                </div>
              )}

              {selected === 'duitnow' && (
                <div className="text-center space-y-4">
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">Scan with your banking or eWallet app.</p>
                  <div className="mx-auto w-fit bg-white p-4 rounded-2xl shadow-soft border-4 border-primary-600">
                    <img src={QR_URL} alt="DuitNow QR placeholder" className="w-44 h-44" />
                  </div>
                  <p className="text-xs text-neutral-400">DuitNow QR · SupplyBah Sdn Bhd · Merchant ID 8842-XXXX</p>
                  <button className="btn-primary w-full !py-3" onClick={startProcessing}>I have scanned — Confirm Payment</button>
                </div>
              )}

              {(selected === 'tng' || selected === 'grabpay' || selected === 'boost') && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-100 dark:border-neutral-800 p-5 text-center">
                    <div className="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-br from-accent-400 to-accent-600 text-white flex items-center justify-center mb-3">
                      {method.icon}
                    </div>
                    <p className="font-bold text-neutral-900 dark:text-white">eWallet confirmation</p>
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
                      A payment request of <strong>{formatRM(total)}</strong> was sent to your {method.name} wallet.
                    </p>
                    <p className="text-xs text-neutral-400 mt-2">Demo wallet: +60 12-345 6789 · Balance RM 2,480.00</p>
                  </div>
                  <button className="btn-accent w-full !py-3" onClick={startProcessing}>Approve Payment</button>
                </div>
              )}

              {selected === 'card' && (
                <div className="space-y-4">
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">Step 1 of 2 — card details, then verification.</p>
                  <div>
                    <label className="label">Card number</label>
                    <input
                      className="input font-mono"
                      placeholder="4242 4242 4242 4242"
                      value={card.number}
                      onChange={(e) => setCard({ ...card, number: e.target.value.replace(/[^\d ]/g, '').slice(0, 19) })}
                    />
                  </div>
                  <div>
                    <label className="label">Name on card</label>
                    <input className="input" placeholder="AHMAD FAIZAL" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value.toUpperCase() })} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="label">Expiry</label>
                      <input className="input font-mono" placeholder="MM/YY" value={card.expiry} onChange={(e) => setCard({ ...card, expiry: e.target.value.slice(0, 5) })} />
                    </div>
                    <div>
                      <label className="label">CVV</label>
                      <input className="input font-mono" placeholder="123" value={card.cvv} onChange={(e) => setCard({ ...card, cvv: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
                    </div>
                  </div>
                  <button className="btn-primary w-full !py-3" disabled={!canProceed()} onClick={startProcessing}>
                    Verify &amp; Continue
                  </button>
                </div>
              )}

              {selected === 'cod' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-amber-50 dark:bg-amber-900/25 border border-amber-100 dark:border-amber-900 p-4 text-sm text-amber-800 dark:text-amber-200">
                    Please prepare <strong>{formatRM(total)}</strong> in cash. Drivers carry limited change (up to RM 200).
                  </div>
                  <button className="btn-primary w-full !py-3" onClick={startProcessing}>Place order (pay on delivery)</button>
                </div>
              )}
            </div>
          )}

          {step === 'processing' && (
            <div className="py-14 text-center animate-fade-in">
              <Loader2 size={44} className="mx-auto text-primary-600 animate-spin" />
              <p className="mt-5 font-bold text-lg text-neutral-900 dark:text-white">
                {selected === 'fpx' ? `Contacting ${bank}...` : selected === 'card' ? 'Verifying card with issuer...' : 'Confirming with your wallet...'}
              </p>
              <p className="text-sm text-neutral-400 mt-1">Processing securely, please wait</p>
            </div>
          )}

          {step === 'done' && method && (
            <div className="py-8 text-center animate-pop">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-sky-50 dark:bg-sky-900/40 flex items-center justify-center text-sky-600">
                <CheckCircle2 size={30} />
              </div>
              <h3 className="mt-4 font-bold text-lg text-neutral-900 dark:text-white">
                {selected === 'fpx' ? `${bank} approved the payment` : selected === 'card' ? 'Card verified' : selected === 'cod' ? 'COD order ready' : 'Wallet payment approved'}
              </h3>
              <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">One final confirmation before completing the order.</p>
              <div className="mt-6 flex gap-3">
                <button className="btn-outline flex-1" onClick={() => setStep('select')}>Cancel</button>
                <button className="btn-primary flex-1" onClick={() => onConfirmed(method.name)}>
                  Confirm Payment
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
