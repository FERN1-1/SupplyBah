export type Role = 'guest' | 'customer' | 'supplier' | 'admin';

export type CustomerPage =
  | 'home'
  | 'products'
  | 'urgent'
  | 'cart'
  | 'checkout'
  | 'payment'
  | 'orders'
  | 'suppliers'
  | 'profile';

export type SupplierPage =
  | 'dashboard'
  | 'products'
  | 'inventory'
  | 'orders'
  | 'urgent'
  | 'payments'
  | 'analytics'
  | 'reviews'
  | 'settings';

export type AdminPage =
  | 'dashboard'
  | 'customers'
  | 'suppliers'
  | 'products'
  | 'orders'
  | 'urgent'
  | 'revenue';

export type OrderStatus =
  | 'Pending'
  | 'Accepted'
  | 'Rejected'
  | 'Preparing'
  | 'Ready For Delivery'
  | 'Driver Assigned'
  | 'Out For Delivery'
  | 'Delivered'
  | 'Completed'
  | 'Cancelled';

export interface Supplier {
  id: string;
  name: string;
  logo: string;
  rating: number;
  reviews: number;
  location: string;
  deliveryTime: string;
  products: number;
  verified: boolean;
  categories: string[];
  description: string;
  joined: string;
  minOrder: number;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  unit: string;
  stock: number;
  moq: number;
  supplierId: string;
  image: string;
  deliveryEstimate: string;
  description: string;
  active?: boolean;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface CartLine extends Product {
  quantity: number;
  supplier: Supplier;
}

export interface Offer {
  id: string;
  supplierId: string;
  requestId: string;
  quantity: number;
  moq: number;
  price: number;
  deliveryFee: number;
  deliveryEstimate: string;
  remarks: string;
  status: 'Pending' | 'Accepted' | 'Rejected';
}

export type UrgentStatus =
  | 'Waiting for Suppliers'
  | 'Offers Received'
  | 'Supplier Selected'
  | 'Preparing Order'
  | 'Driver Assigned'
  | 'Delivered'
  | 'Expired';

export interface UrgentRequest {
  id: string;
  ingredient: string;
  quantity: string;
  unit: string;
  location: string;
  deliveryTime: string;
  budget: string;
  notes: string;
  status: UrgentStatus;
  createdAt: string;
  customerName: string;
  offers: Offer[];
  acceptedSupplierId?: string;
  customerId?: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  supplierId: string;
  supplierName: string;
  quantity: number;
  price: number;
  unit: string;
}

export interface Order {
  id: string;
  date: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  serviceFee: number;
  total: number;
  paymentMethod: string;
  status: OrderStatus;
  address: string;
  deliveryOption: string;
  invoiceNo: string;
  estimatedArrival: string;
  paymentStatus?: 'Paid' | 'Refund Pending (Prototype Simulation)';
  cancelled?: boolean;
  driverName?: string;
  driverVehicle?: string;
  rating?: number;
  customerId?: string;
}

export interface SupplierPayment {
  id: string;
  date: string;
  description: string;
  amount: number;
  status: 'Pending' | 'Completed';
  type: 'Sale' | 'Withdrawal';
}

export interface Review {
  id: string;
  supplierId: string;
  author: string;
  business: string;
  rating: number;
  comment: string;
  date: string;
}

export interface SupplierProductReview {
  id: string;
  author: string;
  business: string;
  rating: number;
  product: string;
  comment: string;
  date: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string;
  time: string;
  type: 'order' | 'urgent' | 'info' | 'payment';
  read: boolean;
}

export interface AppUser {
  id: string;
  email: string;
  role: Exclude<Role, 'guest'>;
  name: string;
  phone: string;
  address: string;
  /** Set for supplier accounts: the `suppliers.id` this user owns. */
  supplierId?: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  role: 'customer' | 'supplier';
  businessName: string;
  phone: string;
  district: string;
}
