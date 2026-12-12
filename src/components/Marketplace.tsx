import { useMemo, useState } from 'react';
import { Search, ShoppingCart, Zap, MapPin, Package, ChevronDown, Filter, Star, Clock } from 'lucide-react';
import { CATEGORIES, SUPPLIERS, formatRM } from '../lib/data';
import { useStore } from '../lib/store';
import { PageHeader } from './PortalShell';
import type { Product } from '../lib/types';

function estimatedArrival(estimate: string) {
  const hrs = parseInt(estimate.split('-')[1] ?? estimate, 10) || 4;
  const t = new Date();
  t.setHours(t.getHours() + hrs);
  return t.toLocaleTimeString('en-MY', { hour: 'numeric', minute: '2-digit' });
}

export function ProductCard({ product, onAdd }: { product: Product; onAdd: (p: Product, buyNow?: boolean) => void }) {
  const sup = SUPPLIERS.find((s) => s.id === product.supplierId);
  const outOfStock = product.stock <= 0;

  return (
    <div className="card overflow-hidden hover:shadow-lift hover:-translate-y-0.5 transition duration-200 flex flex-col group">
      <div className="relative h-40 overflow-hidden">
        <img src={product.image} alt={product.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
        <span className="absolute top-3 left-3 badge bg-white/90 dark:bg-neutral-900/90 text-neutral-800 dark:text-neutral-100 shadow">
          {product.category}
        </span>
        {outOfStock && (
          <span className="absolute inset-0 bg-neutral-900/50 flex items-center justify-center text-white font-bold text-sm">Out of stock</span>
        )}
      </div>
      <div className="p-4 flex flex-col flex-1">
        <h3 className="font-bold text-sm text-neutral-900 dark:text-white leading-snug">{product.name}</h3>
        <div className="mt-1 flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
          <span className="font-medium text-neutral-700 dark:text-neutral-200">{sup?.name}</span>
          <Star size={10} fill="currentColor" className="text-amber-400" />
          <span>{sup?.rating.toFixed(1)}</span>
        </div>
        <div className="mt-1 flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
          <MapPin size={11} /> {sup?.location}
        </div>
        <div className="mt-1 flex items-center gap-2 text-xs text-primary-700 dark:text-primary-400">
          <Clock size={11} /> Delivery {product.deliveryEstimate} · arrives {estimatedArrival(product.deliveryEstimate)}
        </div>
        <div className="mt-3 flex items-baseline gap-1">
          <span className="text-lg font-extrabold font-display text-primary-700 dark:text-primary-400">{formatRM(product.price)}</span>
          <span className="text-xs text-neutral-400">/ {product.unit}</span>
        </div>
        <div className="mt-1 flex flex-wrap gap-x-2 text-[11px] text-neutral-500 dark:text-neutral-400">
          <span>Stock: {product.stock.toLocaleString()} {product.unit}</span>
          <span>·</span>
          <span className="font-semibold text-neutral-700 dark:text-neutral-200">MOQ {product.moq} {product.unit}</span>
        </div>
        <div className="mt-4 flex gap-2 mt-auto pt-3">
          <button className="btn-primary flex-1 !px-3 !text-xs" disabled={outOfStock} onClick={() => onAdd(product)}>
            <ShoppingCart size={14} /> Add to Cart
          </button>
          <button className="btn-accent !px-3 !text-xs" disabled={outOfStock} onClick={() => onAdd(product, true)}>
            <Zap size={14} /> Buy Now
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Marketplace({ initialCategory }: { initialCategory?: string | null }) {
  const store = useStore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState(initialCategory ?? '');
  const [supplierFilter, setSupplierFilter] = useState('');
  const [maxPrice, setMaxPrice] = useState(70);
  const [maxDeliveryHrs, setMaxDeliveryHrs] = useState(6);
  const [showFilters, setShowFilters] = useState(true);

  const filtered = useMemo(
    () =>
      store.products.filter((p) => {
        if (p.active === false) return false;
        if (query && !p.name.toLowerCase().includes(query.toLowerCase())) return false;
        if (category && p.category !== category) return false;
        if (supplierFilter && p.supplierId !== supplierFilter) return false;
        if (p.price > maxPrice) return false;
        const hrs = parseInt(p.deliveryEstimate.split('-')[1] ?? '6');
        if (hrs > maxDeliveryHrs) return false;
        return true;
      }),
    [store.products, query, category, supplierFilter, maxPrice, maxDeliveryHrs],
  );

  const handleAdd = (p: Product, buyNow = false) => {
    store.addToCart(p.id, p.moq);
    if (buyNow) {
      window.dispatchEvent(new CustomEvent('supplybah:navigate', { detail: { portal: 'customer', page: 'cart' } }));
    }
  };

  return (
    <div>
      <PageHeader title="Product Marketplace" subtitle="Fresh stock from verified suppliers across Sabah" />
      <div className="card p-4 mb-6">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input className="input !pl-10" placeholder="Search products..." value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          <select className="input lg:w-48" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select className="input lg:w-52" value={supplierFilter} onChange={(e) => setSupplierFilter(e.target.value)}>
            <option value="">All suppliers</option>
            {SUPPLIERS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <button className="btn-outline lg:w-40" onClick={() => setShowFilters(!showFilters)}>
            <Filter size={15} /> Filters <ChevronDown size={15} className={`transition ${showFilters ? 'rotate-180' : ''}`} />
          </button>
        </div>
        {showFilters && (
          <div className="grid sm:grid-cols-2 gap-6 mt-5 pt-5 border-t border-neutral-100 dark:border-neutral-800 animate-fade-in">
            <div>
              <label className="label">Max price: {formatRM(maxPrice)}</label>
              <input type="range" min={1} max={70} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="w-full accent-primary-600" />
            </div>
            <div>
              <label className="label">Delivery within: {maxDeliveryHrs} hours</label>
              <input type="range" min={3} max={6} value={maxDeliveryHrs} onChange={(e) => setMaxDeliveryHrs(Number(e.target.value))} className="w-full accent-accent-500" />
            </div>
          </div>
        )}
      </div>

      <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">{filtered.length} products found</p>
      {filtered.length === 0 ? (
        <div className="card p-10 text-center text-sm text-neutral-500">
          No products match your filters. Try widening the price or delivery range.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {filtered.map((p) => <ProductCard key={p.id} product={p} onAdd={handleAdd} />)}
        </div>
      )}
      <div className="mt-6 flex items-center justify-center gap-2 text-xs text-neutral-400">
        <Package size={14} /> Prices update daily based on the local market
      </div>
    </div>
  );
}
