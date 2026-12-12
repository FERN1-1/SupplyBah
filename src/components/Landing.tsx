import { useState } from 'react';
import {
  ArrowRight, Search, Users, Package, Clock, CheckCircle2, ShieldCheck,
  Leaf, Fish, Drumstick, Beef, Egg, Wheat, Droplets, Snowflake, Package2, Coffee,
  Facebook, Instagram, Twitter, Youtube, Mail, Phone, MapPin, Menu, X,
  TrendingUp, Zap, Star,
} from 'lucide-react';
import { CATEGORIES, SUPPLIERS } from '../lib/data';
import { useStore } from '../lib/store';
import { Rating } from './ui';
import type { Product } from '../lib/types';

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  'Fresh Vegetables': <Leaf size={20} />,
  Seafood: <Fish size={20} />,
  Chicken: <Drumstick size={20} />,
  Beef: <Beef size={20} />,
  Eggs: <Egg size={20} />,
  Rice: <Wheat size={20} />,
  'Cooking Oil': <Droplets size={20} />,
  'Frozen Food': <Snowflake size={20} />,
  Packaging: <Package2 size={20} />,
  Beverages: <Coffee size={20} />,
};

export default function Landing({ onGetStarted, onSupplier }: { onGetStarted: () => void; onSupplier: () => void }) {
  const { products, showToast } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [browseCategory, setBrowseCategory] = useState<string | null>(null);

  const go = (r: 'customer' | 'supplier') => {
    if (r === 'supplier') onSupplier();
    else onGetStarted();
  };

  const featured = SUPPLIERS.slice(0, 4);
  const searchInput = query.trim().toLowerCase();
  const trending: Product[] = products
    .filter((p) => p.active !== false)
    .filter((p) => (browseCategory ? p.category === browseCategory : true))
    .filter((p) => (searchInput ? p.name.toLowerCase().includes(searchInput) : true))
    .slice(0, 8);

  return (
    <div className="min-h-screen bg-white dark:bg-neutral-950">
      {/* Header */}
      <header className="sticky top-0 z-40 glass border-b border-neutral-100 dark:border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center gap-2 cursor-pointer">
            <span className="w-9 h-9 rounded-xl bg-primary-600 text-white flex items-center justify-center">
              <Zap size={18} fill="currentColor" />
            </span>
            <span className="font-display font-extrabold text-xl text-neutral-900 dark:text-white tracking-tight">
              Supply<span className="text-accent-500">Bah</span>
            </span>
          </button>
          <nav className="hidden md:flex items-center gap-1 text-sm font-medium text-neutral-600 dark:text-neutral-300">
            {['how-it-works', 'categories', 'suppliers'].map((id) => (
              <a
                key={id}
                href={`#${id}`}
                className="px-3 py-2 rounded-lg hover:text-primary-700 hover:bg-primary-50 dark:hover:bg-neutral-800 transition capitalize"
              >
                {id === 'suppliers' ? 'Suppliers' : id.replace('-', ' ')}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button className="btn-primary hidden sm:inline-flex" onClick={() => go('customer')}>
              Get Started
            </button>
            <button className="btn-ghost md:hidden" onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu">
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="md:hidden border-t border-neutral-100 dark:border-neutral-800 px-4 py-3 space-y-1 bg-white dark:bg-neutral-900">
            {['how-it-works', 'categories', 'suppliers'].map((id) => (
              <a key={id} href={`#${id}`} onClick={() => setMenuOpen(false)} className="block px-3 py-2 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 capitalize font-medium text-neutral-700 dark:text-neutral-200">
                {id.replace('-', ' ')}
              </a>
            ))}
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute -top-32 -right-24 w-[480px] h-[480px] bg-primary-100 dark:bg-primary-900/30 rounded-full blur-3xl opacity-70" />
        <div className="absolute top-40 -left-32 w-[420px] h-[420px] bg-accent-100 dark:bg-accent-900/20 rounded-full blur-3xl opacity-60" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-20 lg:pt-24 lg:pb-28 grid lg:grid-cols-2 gap-12 items-center">
          <div className="animate-fade-up">
            <span className="badge bg-accent-50 dark:bg-accent-900/40 text-accent-700 dark:text-accent-300 mb-5">
              <Zap size={12} fill="currentColor" /> Ingredients in 3-6 hours across Sabah
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-[3.4rem] font-extrabold font-display leading-[1.12] text-neutral-900 dark:text-white text-balance">
              Need Ingredients Today? <span className="text-primary-600">SupplyBah</span> Has You Covered.
            </h1>
            <p className="mt-5 text-lg text-neutral-600 dark:text-neutral-300 max-w-lg leading-relaxed">
              Connect with trusted suppliers across Sabah and receive ingredients within hours.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="btn-primary !px-6 !py-3 text-base" onClick={() => go('customer')}>
                Get Started <ArrowRight size={18} />
              </button>
              <a href="#categories" className="btn-outline !px-6 !py-3 text-base">
                Browse Products
              </a>
              <button className="btn-accent !px-6 !py-3 text-base" onClick={() => go('supplier')}>
                Become a Supplier
              </button>
            </div>
            <div className="mt-8 flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400">
              <ShieldCheck size={16} className="text-primary-600" /> No sign-up needed for this prototype demo
            </div>
          </div>

          {/* Stats panel */}
          <div className="animate-fade-up [animation-delay:120ms]">
            <div className="card p-6 sm:p-8 bg-gradient-to-br from-primary-700 to-primary-900 border-0 text-white">
              <p className="text-sm font-semibold uppercase tracking-wider text-primary-200 mb-6">SupplyBah at a glance</p>
              <div className="grid grid-cols-2 gap-5">
                {[
                  { icon: <Users size={18} />, v: '500+', l: 'Suppliers' },
                  { icon: <Package size={18} />, v: '15,000+', l: 'Products' },
                  { icon: <Clock size={18} />, v: '3-6 hrs', l: 'Delivery' },
                  { icon: <CheckCircle2 size={18} />, v: '95%', l: 'Successful Orders' },
                ].map((s) => (
                  <div key={s.l} className="bg-white/10 backdrop-blur rounded-2xl p-4 border border-white/10">
                    <div className="text-primary-200 mb-2">{s.icon}</div>
                    <p className="text-2xl font-extrabold font-display">{s.v}</p>
                    <p className="text-xs text-primary-100/90">{s.l}</p>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex items-center gap-3 bg-white/10 rounded-2xl p-4 border border-white/10">
                <div className="flex -space-x-2">
                  {['A', 'S', 'M', 'L'].map((c, i) => (
                    <span key={c} className={`w-8 h-8 rounded-full border-2 border-primary-700 flex items-center justify-center text-xs font-bold ${['bg-accent-400', 'bg-primary-300', 'bg-sky-300', 'bg-amber-300'][i]} text-neutral-800`}>
                      {c}
                    </span>
                  ))}
                </div>
                <div>
                  <p className="text-sm font-semibold flex items-center gap-1"><Star size={12} fill="currentColor" className="text-amber-300" /> 4.8 average rating</p>
                  <p className="text-xs text-primary-100/80">from 2,100+ food businesses in Sabah</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search + Categories */}
      <section id="categories" className="py-16 bg-neutral-50 dark:bg-neutral-900/50 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-3xl font-extrabold font-display text-neutral-900 dark:text-white">Browse every category</h2>
            <p className="mt-3 text-neutral-600 dark:text-neutral-300">
              From fresh produce to packaging — everything your kitchen needs, delivered fast.
            </p>
            <div className="mt-6 relative max-w-xl mx-auto">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                className="input !pl-11 !py-3.5 !rounded-2xl shadow-soft"
                placeholder="Search ingredients — e.g. chicken, rice, mackerel..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {CATEGORIES.map((c) => {
              const selected = browseCategory === c;
              return (
                <button
                  key={c}
                  onClick={() => setBrowseCategory(selected ? null : c)}
                  className={`card p-4 flex items-center gap-3 transition-all duration-200 cursor-pointer hover:shadow-lift hover:-translate-y-0.5 ${
                    selected ? 'ring-2 ring-primary-600 bg-primary-50 dark:bg-primary-900/30' : ''
                  }`}
                >
                  <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${selected ? 'bg-primary-600 text-white' : 'bg-primary-50 text-primary-600 dark:bg-primary-900/40 dark:text-primary-300'}`}>
                    {CATEGORY_ICONS[c]}
                  </span>
                  <span className="text-sm font-semibold text-neutral-800 dark:text-neutral-100 text-left">{c}</span>
                </button>
              );
            })}
          </div>

          {(query || browseCategory) && (
            <div className="mt-10 animate-fade-in">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-neutral-900 dark:text-white">
                  {query ? `Results for "${query}"` : browseCategory} <span className="text-neutral-400 font-normal text-sm">({trending.length} products)</span>
                </h3>
                {(query || browseCategory) && (
                  <button className="btn-ghost text-sm" onClick={() => { setQuery(''); setBrowseCategory(null); }}>
                    Clear
                  </button>
                )}
              </div>
              {trending.length === 0 ? (
                <div className="card p-8 text-center text-sm text-neutral-500">No products matched. Try another ingredient or clear the filters.</div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {trending.map((p) => {
                    const sup = SUPPLIERS.find((s) => s.id === p.supplierId);
                    return (
                      <div key={p.id} className="card overflow-hidden hover:shadow-lift transition group">
                        <div className="h-36 overflow-hidden">
                          <img src={p.image} alt={p.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                        </div>
                        <div className="p-4">
                          <p className="font-semibold text-sm text-neutral-900 dark:text-white">{p.name}</p>
                          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">{sup?.name}</p>
                          <div className="flex items-center justify-between mt-2">
                            <span className="font-bold text-primary-700 dark:text-primary-400">
                              RM {p.price.toFixed(2)} <span className="text-xs font-normal text-neutral-400">/ {p.unit}</span>
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Featured suppliers */}
      <section id="suppliers" className="py-16 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <h2 className="text-3xl font-extrabold font-display text-neutral-900 dark:text-white">Featured suppliers</h2>
            <p className="mt-3 text-neutral-600 dark:text-neutral-300">Trusted wholesalers and farms across Sabah, rated by real food businesses.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {featured.map((s) => (
              <div key={s.id} className="card p-5 hover:shadow-lift hover:-translate-y-0.5 transition duration-200">
                <div className="flex items-start justify-between">
                  <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 text-white flex items-center justify-center font-display font-extrabold">
                    {s.logo}
                  </span>
                  {s.verified && (
                    <span className="badge bg-primary-50 dark:bg-primary-900/40 text-primary-700 dark:text-primary-300">
                      <ShieldCheck size={11} /> Verified
                    </span>
                  )}
                </div>
                <h3 className="mt-3 font-bold text-neutral-900 dark:text-white">{s.name}</h3>
                <div className="mt-1 flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                  <Rating value={s.rating} /> ({s.reviews} reviews)
                </div>
                <div className="mt-3 space-y-1.5 text-xs text-neutral-600 dark:text-neutral-300">
                  <p className="flex items-center gap-1.5"><MapPin size={12} className="text-accent-500" /> {s.location}</p>
                  <p className="flex items-center gap-1.5"><Clock size={12} className="text-accent-500" /> Delivery in {s.deliveryTime}</p>
                  <p className="flex items-center gap-1.5"><Package size={12} className="text-accent-500" /> {s.products} products available</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="py-16 bg-neutral-50 dark:bg-neutral-900/50 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold font-display text-neutral-900 dark:text-white">How it works</h2>
            <p className="mt-3 text-neutral-600 dark:text-neutral-300">From empty shelves to full kitchen in four simple steps.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { n: 1, icon: <Search size={22} />, t: 'Search ingredients', d: 'Type what you need and instantly see every nearby supplier with stock.' },
              { n: 2, icon: <TrendingUp size={22} />, t: 'Compare suppliers', d: 'Check prices, MOQ, ratings and delivery windows side by side.' },
              { n: 3, icon: <Package size={22} />, t: 'Place order', d: 'Add to cart or send an urgent request with your budget and deadline.' },
              { n: 4, icon: <Clock size={22} />, t: 'Receive delivery', d: 'Track your driver live and get ingredients within 3-6 hours.' },
            ].map((step, i) => (
              <div key={step.n} className="relative card p-6 animate-fade-up" style={{ animationDelay: `${i * 80}ms` }}>
                <span className="absolute -top-3 right-5 w-8 h-8 rounded-full bg-accent-500 text-white text-sm font-bold flex items-center justify-center">
                  {step.n}
                </span>
                <div className="w-12 h-12 rounded-2xl bg-primary-50 dark:bg-primary-900/40 text-primary-600 dark:text-primary-300 flex items-center justify-center mb-4">
                  {step.icon}
                </div>
                <h3 className="font-bold text-neutral-900 dark:text-white">{step.t}</h3>
                <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1.5 leading-relaxed">{step.d}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-12">
            <button className="btn-primary !px-8 !py-3.5 text-base" onClick={() => go('customer')}>
              Get Started <ArrowRight size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-neutral-900 dark:bg-black text-neutral-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <span className="w-8 h-8 rounded-lg bg-primary-600 text-white flex items-center justify-center"><Zap size={15} fill="currentColor" /></span>
              <span className="font-display font-extrabold text-lg text-white">Supply<span className="text-accent-400">Bah</span></span>
            </div>
            <p className="text-sm text-neutral-400 leading-relaxed">
              About SupplyBah — Sabah's fastest B2B ingredient sourcing marketplace, connecting food businesses with trusted local suppliers.
            </p>
            <div className="flex gap-2 mt-5">
              {[Facebook, Instagram, Twitter, Youtube].map((Icon, i) => (
                <button
                  key={i}
                  onClick={() => showToast('Social links coming soon in this prototype')}
                  className="w-9 h-9 rounded-lg bg-neutral-800 hover:bg-primary-600 transition flex items-center justify-center text-neutral-300 hover:text-white cursor-pointer"
                  aria-label="Social media"
                >
                  <Icon size={16} />
                </button>
              ))}
            </div>
          </div>
          <div>
            <h4 className="text-white font-bold mb-4">Company</h4>
            <ul className="space-y-2.5 text-sm text-neutral-400">
              {['About SupplyBah', 'Contact', 'FAQ', 'Privacy Policy', 'Terms of Service'].map((l) => (
                <li key={l}>
                  <button className="hover:text-white transition cursor-pointer" onClick={() => showToast(`${l} page coming soon in this prototype`)}>
                    {l}
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-4">Contact</h4>
            <ul className="space-y-3 text-sm text-neutral-400">
              <li className="flex items-center gap-2"><Mail size={14} className="text-primary-400" /> hello@supplybah.my</li>
              <li className="flex items-center gap-2"><Phone size={14} className="text-primary-400" /> +60 88 123 456</li>
              <li className="flex items-start gap-2"><MapPin size={14} className="text-primary-400 mt-0.5" /> Lot 15, Jalan Pantai, 88000 Kota Kinabalu, Sabah</li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-bold mb-4">Become a supplier</h4>
            <p className="text-sm text-neutral-400 mb-4">Grow your wholesale business with orders from restaurants across Sabah.</p>
            <button className="btn-accent w-full" onClick={() => go('supplier')}>
              Start selling <ArrowRight size={16} />
            </button>
          </div>
        </div>
        <div className="border-t border-neutral-800 py-5 text-center text-xs text-neutral-500">
          © 2026 SupplyBah Sdn Bhd. Prototype demo — no real transactions. Made in Sabah.
        </div>
      </footer>
    </div>
  );
}
