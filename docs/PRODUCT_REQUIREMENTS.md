# Product requirements

**Vision:** every local business deserves its own digital storefront.

**Users**

| User                          | Needs                                                                                               | Client                                  |
| ----------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Seller (owner)                | Set up a store in minutes, list products with photos, get orders on WhatsApp, get paid, see revenue | Web dashboard (PWA), later the Expo app |
| Seller staff (manager, staff) | Manage products and orders without owning billing                                                   | Same                                    |
| Buyer                         | Find a store from a link or Google, browse, order, pay by UPI or cash, follow up on WhatsApp        | Web storefront (no app; ADR 0010)       |
| Nukkad staff                  | Manage stores, users, plans, support; see platform health                                           | Web admin                               |

**Core flows**

1. Register (email OTP) → create store (handle, category, city, WhatsApp) → add products with photos → share link.
2. Buyer opens `thenukkad.store/{handle}` → adds items → enters name and phone → chooses UPI or COD →
   order saved with server prices → WhatsApp opens with the order message (and UPI intent where chosen).
3. Seller sees the order → confirms → marks paid when money arrives → fulfils or cancels (stock returns).
4. Seller hits a plan limit → sees the upgrade page → pays by Razorpay Subscriptions → limit lifts on the
   verified webhook.

**Functional requirements by stage** — see `ROADMAP.md` for the stage plan. Must-haves before MVP sellers
migrate (end of Stage 5): store editing (logo, cover, story, pause orders), product CRUD with photos and crop,
AI listing, QR code and story cards, order dashboard, admin delete/restore, public pages with SEO, redirects
for old links.

**Non-functional requirements**

- Security: tenant isolation by RLS and server checks; no client-trusted prices, store ids or ownership.
- Reliability: no lost orders; webhooks idempotent; daily backups and tested restore.
- Performance: storefront LCP under 2.5 s on a mid-range Android over 4G (target, to be measured).
- Cost: infrastructure under ₹10 per active store per month above 1,000 stores (see `COST_ESTIMATION.md`).
- Privacy: DPDP Act consent, export and deletion workflows (see `SECURITY.md`).
- Accessibility: WCAG 2.1 AA for dashboard and storefront.

**Decisions log** — ADRs in `docs/adr/`. Product decisions taken 11 Dec 2026: build on v2 and migrate the MVP
(0003); store payments go to sellers (0004); React Native + Expo (0005); URLs and domain (0006); email OTP
(0007); pre-generated images (0008); plans as data, GST-inclusive prices (0009); seller-only mobile app (0010).
