import { supabase } from './supabase';
import { SABAH_LOCATIONS } from './data';
import type { Offer, Order, OrderItem, Product, Supplier, UrgentRequest } from './types';

/* eslint-disable @typescript-eslint/no-explicit-any */
const db = () => {
  if (!supabase) throw new Error('Supabase is not configured');
  return supabase;
};
const must = (r: { data: any; error: { message: string } | null }): any => {
  if (r.error) throw new Error(r.error.message);
  return r.data;
};

// ───────────────────────── Mappers (DB snake_case ⇄ app camelCase) ─────────────────────────
const toSupplier = (r: any): Supplier => ({
  id: r.id, name: r.name, logo: r.logo, rating: Number(r.rating), reviews: r.reviews, location: r.location,
  deliveryTime: r.delivery_time, products: r.products, verified: r.verified, categories: r.categories ?? [],
  description: r.description, joined: r.joined, minOrder: Number(r.min_order),
});

const toProduct = (r: any): Product => ({
  id: r.id, supplierId: r.supplier_id, name: r.name, category: r.category, price: Number(r.price), unit: r.unit,
  stock: r.stock, moq: r.moq, image: r.image, deliveryEstimate: r.delivery_estimate, description: r.description, active: r.active,
});
const fromProduct = (p: Product) => ({
  id: p.id, supplier_id: p.supplierId, name: p.name, category: p.category, price: p.price, unit: p.unit, stock: p.stock,
  moq: p.moq, image: p.image, delivery_estimate: p.deliveryEstimate, description: p.description, active: p.active ?? true,
});

const toOrder = (r: any): Order => ({
  id: r.id, customerId: r.customer_id, date: r.created_at, subtotal: Number(r.subtotal), deliveryFee: Number(r.delivery_fee),
  serviceFee: Number(r.service_fee), total: Number(r.total), paymentMethod: r.payment_method, status: r.status,
  paymentStatus: r.payment_status ?? undefined, address: r.address, deliveryOption: r.delivery_option, invoiceNo: r.invoice_no,
  estimatedArrival: r.estimated_arrival, driverName: r.driver_name ?? undefined, driverVehicle: r.driver_vehicle ?? undefined,
  rating: r.rating ?? undefined,
  items: (r.order_items ?? []).map((i: any): OrderItem => ({
    productId: i.product_id, name: i.name, supplierId: i.supplier_id, supplierName: i.supplier_name,
    quantity: Number(i.quantity), price: Number(i.price), unit: i.unit,
  })),
});

const toOffer = (r: any): Offer => ({
  id: r.id, requestId: r.request_id, supplierId: r.supplier_id, quantity: Number(r.quantity), moq: Number(r.moq),
  price: Number(r.price), deliveryFee: Number(r.delivery_fee), deliveryEstimate: r.delivery_estimate, remarks: r.remarks, status: r.status,
});

const toUrgent = (r: any): UrgentRequest => ({
  id: r.id, customerId: r.customer_id, customerName: r.customer_name, ingredient: r.ingredient, quantity: String(Number(r.quantity)),
  unit: r.unit, location: r.location, deliveryTime: r.delivery_time, budget: r.budget, notes: r.notes, status: r.status,
  createdAt: r.created_at, acceptedSupplierId: r.accepted_supplier_id ?? undefined, offers: (r.offers ?? []).map(toOffer),
});

// ───────────────────────── Reads (RLS decides what each user can see) ─────────────────────────
export async function fetchAll() {
  const [s, p, o, u] = await Promise.all([
    db().from('suppliers').select('*').order('id'),
    db().from('products').select('*').order('id'),
    db().from('orders').select('*, order_items(*)').order('created_at', { ascending: false }),
    db().from('urgent_requests').select('*, offers(*)').order('created_at', { ascending: false }),
  ]);
  return {
    suppliers: must(s as any).map(toSupplier) as Supplier[],
    products: must(p as any).map(toProduct) as Product[],
    orders: must(o as any).map(toOrder) as Order[],
    urgent: must(u as any).map(toUrgent) as UrgentRequest[],
  };
}

// ───────────────────────── Writes ─────────────────────────
export async function upsertProduct(p: Product) {
  must(await db().from('products').upsert(fromProduct(p)) as any);
}
export async function removeProduct(id: string) {
  must(await db().from('products').delete().eq('id', id) as any);
}

export async function insertOrder(o: Order, customerId: string) {
  must(await db().from('orders').insert({
    id: o.id, customer_id: customerId, subtotal: o.subtotal, delivery_fee: o.deliveryFee, service_fee: o.serviceFee, total: o.total,
    payment_method: o.paymentMethod, payment_status: o.paymentStatus ?? 'Paid', status: o.status, address: o.address,
    delivery_option: o.deliveryOption, invoice_no: o.invoiceNo, estimated_arrival: o.estimatedArrival,
    driver_name: o.driverName ?? null, driver_vehicle: o.driverVehicle ?? null,
  }) as any);
  must(await db().from('order_items').insert(o.items.map((i) => ({
    order_id: o.id, product_id: i.productId, name: i.name, supplier_id: i.supplierId, supplier_name: i.supplierName,
    quantity: i.quantity, price: i.price, unit: i.unit,
  }))) as any);
}
export async function patchOrder(id: string, patch: Partial<Pick<Order, 'status' | 'paymentStatus' | 'rating'>>) {
  const row: Record<string, unknown> = {};
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.paymentStatus !== undefined) row.payment_status = patch.paymentStatus;
  if (patch.rating !== undefined) row.rating = patch.rating;
  must(await db().from('orders').update(row).eq('id', id) as any);
}

export const districtOf = (location: string) => SABAH_LOCATIONS.find((d) => location.toLowerCase().includes(d.toLowerCase())) ?? null;

export async function insertUrgent(r: UrgentRequest, customerId: string) {
  must(await db().from('urgent_requests').insert({
    id: r.id, customer_id: customerId, customer_name: r.customerName, ingredient: r.ingredient, quantity: Number(r.quantity) || 0,
    unit: r.unit, location: r.location, district: districtOf(r.location), delivery_time: r.deliveryTime, budget: r.budget,
    notes: r.notes, status: r.status,
  }) as any);
}
export async function patchUrgent(id: string, patch: { status?: string; acceptedSupplierId?: string }) {
  const row: Record<string, unknown> = {};
  if (patch.status !== undefined) row.status = patch.status;
  if (patch.acceptedSupplierId !== undefined) row.accepted_supplier_id = patch.acceptedSupplierId;
  must(await db().from('urgent_requests').update(row).eq('id', id) as any);
}
export async function insertOffer(o: Offer) {
  must(await db().from('offers').insert({
    id: o.id, request_id: o.requestId, supplier_id: o.supplierId, quantity: o.quantity, moq: o.moq, price: o.price,
    delivery_fee: o.deliveryFee, delivery_estimate: o.deliveryEstimate, remarks: o.remarks, status: o.status,
  }) as any);
}
export async function patchOffer(id: string, status: Offer['status']) {
  must(await db().from('offers').update({ status }).eq('id', id) as any);
}

/** Subscribe to any change in the shared tables; returns an unsubscribe fn. */
export function subscribeChanges(onChange: () => void): () => void {
  const ch = db().channel('supplybah-sync');
  for (const table of ['products', 'orders', 'order_items', 'urgent_requests', 'offers']) {
    ch.on('postgres_changes', { event: '*', schema: 'public', table }, onChange);
  }
  ch.subscribe();
  return () => { void db().removeChannel(ch); };
}
