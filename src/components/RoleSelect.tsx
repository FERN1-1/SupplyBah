import { ShoppingCart, Truck, ArrowLeft, Check } from 'lucide-react';

const CARDS = [
  {
    role: 'customer' as const,
    icon: <ShoppingCart size={34} />,
    title: 'Customer',
    desc: 'I need ingredients for my restaurant or food business.',
    points: ['Browse 15,000+ products', 'Send urgent requests', 'Track deliveries live'],
    button: 'Continue as Customer',
    accent: 'from-primary-600 to-primary-800',
  },
  {
    role: 'supplier' as const,
    icon: <Truck size={34} />,
    title: 'Supplier',
    desc: 'I want to sell products and receive business orders.',
    points: ['Manage your catalogue', 'Receive urgent requests', 'Get paid fast'],
    button: 'Continue as Supplier',
    accent: 'from-accent-500 to-accent-700',
  },
];

export default function RoleSelect({ onBack, onChoose }: { onBack: () => void; onChoose: (r: 'customer' | 'supplier' | 'admin') => void }) {

  const choose = (r: 'customer' | 'supplier') => onChoose(r);

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col">
      <div className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-12 flex-1 flex flex-col justify-center">
        <button
          onClick={onBack}
          className="btn-ghost self-start mb-8 !pl-0 text-neutral-500"
        >
          <ArrowLeft size={18} /> Back to home
        </button>
        <div className="text-center mb-10 animate-fade-up">
          <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-neutral-900 dark:text-white">
            What type of user are you?
          </h1>
          <p className="mt-3 text-neutral-600 dark:text-neutral-300">
            Pick how you want to use SupplyBah. You will sign in or register in the next step.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 gap-5">
          {CARDS.map((c, i) => (
            <div
              key={c.role}
              className={`card p-7 flex flex-col animate-fade-up ${i === 1 ? '[animation-delay:100ms]' : ''} hover:shadow-lift hover:-translate-y-1 transition duration-200`}
            >
              <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${c.accent} text-white flex items-center justify-center shadow-lift`}>
                {c.icon}
              </div>
              <h2 className="mt-5 text-2xl font-extrabold font-display text-neutral-900 dark:text-white">{c.title}</h2>
              <p className="mt-2 text-neutral-600 dark:text-neutral-300">{c.desc}</p>
              <ul className="mt-4 space-y-2 flex-1">
                {c.points.map((p) => (
                  <li key={p} className="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400">
                    <Check size={15} className="text-primary-600 shrink-0" /> {p}
                  </li>
                ))}
              </ul>
              <button
                className={`btn ${c.role === 'customer' ? 'btn-primary' : 'btn-accent'} mt-6 w-full !py-3 text-base`}
                onClick={() => choose(c.role)}
              >
                {c.button}
              </button>
            </div>
          ))}
        </div>
        <p className="text-center text-xs text-neutral-400 mt-10">
          Sign in or create an account next. Demo accounts are available on the sign-in page.
        </p>
      </div>
    </div>
  );
}
