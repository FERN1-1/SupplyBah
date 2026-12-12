# Project memory

## Product intent & audience

- **SupplyBah** — B2B food-supply marketplace prototype for Sabah, Malaysia, built with Vite + React (JSX, Tailwind, lucide-react only, `@/` alias).
- Two user roles plus admin: customers (restaurant/food businesses buying ingredients), suppliers (selling products, receiving bulk orders), and a hidden admin demo.
- Core differentiator: **Urgent Request** flow — customers broadcast emergency ingredient needs; nearby suppliers respond with quotations; customer accepts/rejects; full status timeline (Waiting → Offers Received → Supplier Selected → Preparing → Driver Assigned → Delivered).
- Login/registration (email + password, roles customer/supplier; admin only via DB) and Supabase persistence now exist: see docs/SETUP.md. Do NOT remove them. App falls back to local demo mode when VITE_SUPABASE_* are empty. Payments remain simulated. Flow: Landing → role select → browse/cart → checkout → payment procedure → confirmation popup → success → tracking. Every button functional, every page connected.
- Malaysian payment simulation: FPX, DuitNow QR, TnG eWallet, GrabPay, Boost, Visa/Mastercard, COD — each with its own multi-step simulated procedure before a "Confirm Payment?" popup.

## Brand personality & voice

- Professional, efficient B2B marketplace tone inspired by GrabMerchant, Shopee Seller Centre, Foodpanda Merchant, Shopify.
- Premium startup feel; action-oriented microcopy ("Continue as Customer", "Create Urgent Request", "Proceed to Payment").

## Visual design & UX direction

- Theme: **green / white / orange**, dark mode toggle, glassmorphism header, modern rounded cards, soft shadows, smooth animations.
- Professional typography; fully responsive mobile + desktop.
- Landing page includes hero with stats (500+ suppliers, 15,000+ products, 3–6 hr delivery, 95% success), 10 categories with live search, featured suppliers, "How It Works", footer with socials.
- Customer portal nav: Home, Products, Urgent Request, Cart, Orders, Suppliers, Profile. Cart supports multi-supplier grouping, qty +/-, removal, live totals with delivery + service fees.
- Marketplace filters: search, category, supplier, price, delivery time; product cards show supplier rating, location, MOQ, stock, delivery estimate.
- Supplier portal nav: Dashboard, Products, Inventory, Orders, Urgent Requests, Payments, Analytics, Reviews, Settings — with stats cards, product CRUD, order status pipeline, quotations, withdrawal history, analytics charts.
- Tracking = 5-step timeline (Payment Completed → Delivered) with ETA, supplier + driver info; updates live as supplier advances status.
- Invoices generated per paid order with download button.

## Decisions, constraints & rationale

- All state simulated in a global store (cart, orders, urgent requests, notifications); supplier offers appear after a delay to demo the urgent-request flow.
- Realistic Sabah sample data only: Kota Kinabalu, Penampang, Tuaran, Sandakan, Tawau, Lahad Datu, Keningau.
- Payment intentionally never auto-completes — dedicated procedure page per method plus confirmation popup.
- Admin is reachable only via the Demo Admin login (role set in the profiles table).

## Open questions & assumptions

- Real payment integrations remain out of scope. Auth + persistence are implemented (src/lib/auth.ts, src/lib/db.ts, supabase/schema.sql).
- Product images use fetched real photos via URLs; placeholder approach for user-added supplier products (image URL input).
- Whether quotations should come from more than two simulated suppliers is unresolved (currently two respond).