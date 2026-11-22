# Build plan to 1 December 2026

| Day | Date      | Work                                                                 | Status                 |
| --- | --------- | -------------------------------------------------------------------- | ---------------------- |
| 1   | 23 Nov    | Repo, architecture, schema, RLS, order function, CI                  | Done                   |
| 1   | 23 Nov    | Start Razorpay KYC and Meta Business verification                    | To do (Roy / Praveen)  |
| 2–3 | 24–26 Nov | Auth, store onboarding, product CRUD, public store and product pages | Done (first pass)      |
| 3   | 26 Nov    | Photo upload to `catalog` bucket (client-side resize to WebP)        | Next                   |
| 3–4 | 26–27 Nov | AI listing: photo/voice → name, price, description (`modules/ai`)    | Next                   |
| 4–5 | 27–28 Nov | UPI payment links live in test mode, webhook end-to-end              | Code ready, needs keys |
| 5–6 | 28–29 Nov | Dashboard polish, store settings, pause orders, admin panel          |                        |
| 6–7 | 29–30 Nov | Playwright e2e of the order flow, Sentry, PostHog, Open Graph images |                        |
| 8   | 1 Dec     | Demo freeze on production URL                                        |                        |

Out of scope until funded: Flutter seller app, WhatsApp Cloud API automation,
delivery booking, ONDC, vernacular UI.
