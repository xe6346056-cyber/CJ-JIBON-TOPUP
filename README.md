# CJ JIBON Gaming

A responsive Free Fire diamond top-up storefront with Supabase Auth, a PostgreSQL order catalog, customer order history, and a separate allow-listed admin workspace. Payments are submitted for **manual verification**; no payment PIN/OTP is requested and no payment or diamond delivery is automatically confirmed.

## Stack

- React, TypeScript, Vite
- Supabase Auth and PostgreSQL with Row Level Security
- bKash / Rocket / Nagad Send Money instructions and customer-submitted transaction IDs

## Run locally

1. Install Node.js 20 or later.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env.local` and set your Supabase project URL and **anon/public** key.
4. Apply the migration in `supabase/migrations/202612230001_initial_schema.sql` using the Supabase SQL Editor or Supabase CLI.
5. Start the storefront with `npm run dev`.

The public anon key is designed to be used in a browser; Row Level Security is the access boundary. Never add a Supabase `service_role` key, admin password, payment credentials, or supplier secret to a `VITE_*` variable.

## Supabase setup and admin access

1. Create a Supabase project and configure email/password sign-in under **Authentication → Providers**. Set the production site URL and redirect URLs in **Authentication → URL Configuration**.
2. Apply the SQL migration. It creates profiles on signup, an editable diamond catalog, order tables and indexes, an allow-list for administrators, `place_order`, and Row Level Security policies. It also seeds an **inactive starter catalog**; verify every package amount and availability with your authorized supplier before editing the prices and activating packages.
3. Register the intended administrator account through the normal signup flow. In the Supabase SQL Editor, find that account's UUID under **Authentication → Users**, then authorize that single account:

   ```sql
   insert into public.admin_users (user_id)
   values ('REPLACE-WITH-THE-AUTH-USER-UUID');
   ```

   Do this only in the trusted Supabase SQL Editor as the project owner. The database enforces a single administrator row, and no administrator can grant themselves access from the browser. The admin panel at `/admin` checks this database allow-list on every protected page; ordinary customers remain unable to see all orders or manage the catalog.
4. Review the seeded starter rates and set verified prices, availability, diamond quantities, and bonus values in **Admin → Packages** before launch. The catalog stays hidden from customers until an administrator activates a package.
5. Set up email confirmation/password recovery and operational support contact information to match your business.

The payment receiver numbers configured in the checkout are:

| Method | Send Money number |
| --- | --- |
| bKash | 01867899582 |
| Rocket | 01867899582 |
| Nagad | 01609815883 |

Customers must complete the transfer themselves and submit its transaction ID. Every accepted order is inserted as `pending` by the database after checking the active package and current price. An admin must manually check the payment outside the app before changing an order's status. The app does not contact payment-provider APIs or represent an entered transaction ID as proof of payment.

## Supplier delivery integration

The codebase includes a typed supplier adapter contract at `supabase/functions/_shared/supplier.ts`; supplier-specific endpoint/authentication behavior is intentionally not implemented because no authorized supplier API details or credentials were provided. Before adding delivery, implement the adapter in a Supabase Edge Function, store supplier secrets only as Edge Function secrets, verify the order is payment-confirmed, and add idempotency, audit logging, error handling, and supplier reconciliation. No storefront code currently calls a supplier or claims automatic delivery.

## Deploy

Build the static storefront with:

```sh
npm run build
```

Deploy the generated `dist/` folder to Vercel, Netlify, Cloudflare Pages, or another static host. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as build-time environment variables. The included `public/_redirects` configures Netlify SPA routing so routes (including `/admin`, `/orders`, and `/checkout/*`) serve `index.html`; set the equivalent fallback rewrite when deploying elsewhere. Restrict Supabase Auth redirect URLs to your actual local and production sites.

## Order status

- **Pending** — submitted by the customer; payment has not yet been verified.
- **Processing** — payment was manually reviewed and the order is awaiting fulfillment.
- **Completed** — fulfillment has been confirmed by an administrator.
- **Rejected** — the payment or order was rejected after review.

Customer queries are protected by RLS and can only read their own orders. Admin reads and updates are gated by the database allow-list, not a frontend secret. No sample customer accounts, test orders, or fake payments are created by the migration.
