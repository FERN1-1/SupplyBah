# SupplyBah: setup, changes and handover notes

The app has two modes. It picks one automatically:

| Mode | When | Data |
|---|---|---|
| **Local demo** | `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` are empty | Accounts and new suppliers live in the browser (localStorage). Orders, products and requests live in memory and reset on refresh. Works with no setup. |
| **Cloud (Supabase)** | Both variables set | Real login, shared data across devices, live updates between a customer and a supplier. |

Use cloud mode for user testing and grading. Local mode is a safe fallback and never breaks the app.

---

## 1. Turn on the cloud database (about 10 minutes, free)

1. Create a free project at https://supabase.com (region: Singapore).
2. **SQL Editor → New query** → paste all of `supabase/schema.sql` → **Run**.
3. New query → paste all of `supabase/seed.sql` → **Run**. This loads the 8 suppliers and 35 products.
4. **Authentication → Providers → Email**: turn **"Confirm email" OFF**. If you skip this, new users can't log in until they click an email link.
5. Create the demo admin once:
   1. Open the app, go to sign-in and click **Demo Admin**. The account is created, and the app tells you to promote it.
   2. In the SQL Editor run:
      ```sql
      update public.profiles set role = 'admin' where email = 'admin@supplybah.demo';
      ```
   3. Click **Demo Admin** again.
   (Demo Customer and Demo Supplier create themselves on first click. The demo supplier automatically adopts the seeded "KK Fresh Market" and its products.)
6. Add the keys (**Project Settings → API**):
   - **Bolt**: Project Settings → Environment Variables, or use Bolt's built-in Supabase connection.
     - `VITE_SUPABASE_URL` = Project URL
     - `VITE_SUPABASE_ANON_KEY` = `anon` `public` key
   - **Local dev**: copy `.env.example` to `.env` and fill in the two values.
7. Redeploy or restart. The sign-in page footer should say *"Connected to the cloud database"*.

**Free-tier gotcha:** Supabase pauses free projects after about 7 days of inactivity. Open the dashboard and click **Restore** before testing or grading.

### Demo credentials (put these in your submission)

| Role | Email | Password |
|---|---|---|
| Customer | customer@supplybah.demo | Demo1234! |
| Supplier | supplier@supplybah.demo | Demo1234! |
| Admin | admin@supplybah.demo | Demo1234! |

Testers can also register their own account (Customer or Supplier). Admin can never be chosen at registration.

---

## 2. How data is separated (who sees what)

Every row carries an owner key, and Postgres row-level security (RLS) in `supabase/schema.sql` enforces it, not just the UI.

| Data | Customer | Supplier | Admin |
|---|---|---|---|
| Products, suppliers | read all | read all; write only own (`supplier_id`) | all |
| Orders | only own (`customer_id = auth.uid()`) | only orders containing their items | all |
| Urgent requests | only own | read all open requests (MVP) | all |
| Offers | only offers on own requests | only own (`supplier_id`) | all |

- The logged-in supplier's id comes from `profiles.supplier_id` → `store.mySupplierId`. This replaced the old hard-coded `'sup-1'`.
- Location is stored as `district` (one of the 7 Sabah districts in `SABAH_LOCATIONS`). Suppliers currently see all requests. Filtering by district is the next step (below).

---

## 3. What was changed

**Added:** `src/lib/supabase.ts` (client), `auth.ts` (login/register/demo/session), `db.ts` (Supabase queries and mappers), `components/AuthPage.tsx`, `supabase/schema.sql`, `supabase/seed.sql`, `scripts/gen-seed.ts`, `.env.example`.

**Structure kept:** same screens, same `useStore()` API, same components, no router added. `App.tsx` gained one `auth` screen. The role-select page now leads to sign-in.

**Bugs fixed:**
- Products a supplier added, or MOQs they edited, were ignored by the cart. The store used the seed list instead of live products.
- The supplier order flow used a status, `'Ready For Delivery'`, that wasn't in the `OrderStatus` type, while the store used `'Ready For Pickup'`. Everything now uses `'Ready For Delivery'`.
- Every supplier was hard-wired to KK Fresh Market (id, name, revenue, "Verified" badge, settings). Suppliers now see their own identity, and revenue and units sold are computed from their own orders.
- The customer name was hard-coded. It now comes from the logged-in profile, including the checkout defaults and urgent requests.
- Customers could see every order and request. They now see only their own.
- Order and request IDs came from `array.length`, which can collide. They are now unique.
- The 5% fee was hard-coded in `App.tsx` and `CheckoutPage.tsx`. It now uses `SERVICE_FEE_RATE`.
- The open admin link on the role-select page is removed. Admin now requires the admin login.
- Removed unused code (`pendingOrder`, an unused import) and the lint errors.

**Cloud mode behaviour:** the 4-second fake supplier offers are switched off. Real suppliers reply from their own account, and the customer sees the offer live (Supabase Realtime). Local mode keeps the simulated offers so a solo demo still works.

---

## 4. Known limits / not done (suggested next steps)

1. **Cloud mode was not tested against a live Supabase project.** I had no project or keys. The SQL and queries were written carefully, but run the checklist in section 5 first. Local mode was tested in a real browser: login, register, bad password, per-supplier identity, add product, checkout, supplier sees order, customer isolation.
2. **Still local-only (not saved to the database):** notifications, saved suppliers, supplier payments and withdrawals, admin supplier approvals, reviews, analytics charts (sample data), and the in-cart delivery estimate (flat RM 12; checkout uses the real option fee).
3. **One status per order**, even when it has items from several suppliers. If supplier A rejects, the whole order shows rejected. The fix is a `status` column on `order_items` and a per-supplier pipeline. This is a UI change, so I didn't force it here.
4. **Nearby suppliers** = all suppliers. `urgent_requests.district` and `suppliers.location` are stored so you can filter later (`where district = suppliers.location`). For true distance, add lat/lng and PostGIS.
5. **No URL routing.** Refresh returns to the landing page (the session is restored, so click Get started). The browser Back button leaves the app. Add `react-router` or hash routing if testers hit this.
6. **Product images** are hotlinked from Pexels. Host them in Supabase Storage for reliability.
7. Real payments are still simulated, as the brief allows.

---

## 5. Cloud smoke-test checklist (do this once)

1. Click **Demo Supplier** and confirm the dashboard says "KK Fresh Market Sdn Bhd". Add a product and refresh: it should still be there.
2. In a second browser or a private window, click **Demo Customer** and confirm the new product appears in Products. Add it to the cart and check out with Cash on Delivery.
3. In the supplier window, open Orders. The new order appears after about 1 second. Accept it and move it along; the customer's tracking page updates.
4. As the customer, create an Urgent Request. The supplier window should show it. Send a quotation and the customer sees the offer. Accept it.
5. Register a brand-new customer. It should see no orders from the other customer.

If something shows "Could not save/load: ...", the message comes straight from Supabase. A "permission denied" or "row-level security" error means `schema.sql` wasn't run completely.

To regenerate the seed after editing `src/lib/data.ts`: `npx tsx scripts/gen-seed.ts`.
