# Cost estimation

Read 11 Dec 2026 from official pricing pages; recheck before relying on it. USD, excluding GST.

## Assumptions (per active store per month)

500 storefront views × 0.3 MB of images = 0.15 GB image egress; 10 MB stored images; 1 MB database;
10 emails; 50 seller analytics events. Images pre-generated (no transform fees). 2 Vercel seats.
Vercel usage beyond the Pro credit is a **placeholder budget**, not a quoted price. ₹88/USD assumed.

## Monthly infrastructure

| Line item                                     | Type     | 100    | 1,000   | 5,000   | 10,000  | 50,000     |
| --------------------------------------------- | -------- | ------ | ------- | ------- | ------- | ---------- |
| Supabase Pro base (incl. $10 compute credit)  | Fixed    | 25     | 25      | 25      | 25      | 25         |
| Supabase compute above credit                 | Step     | 0      | 5       | 50      | 100     | 100+       |
| Supabase cached egress over 250 GB ($0.03/GB) | Variable | 0      | 0       | 15      | 38      | 218        |
| Supabase storage over 100 GB, disk over 8 GB  | Variable | 0      | 0       | 0       | 0       | 14         |
| Vercel Pro seats ($20)                        | Fixed    | 20     | 40      | 40      | 40      | 40         |
| Vercel usage beyond credit (placeholder)      | Variable | 0      | 0       | 50      | 150     | 600        |
| Sentry                                        | Step     | 0      | 29      | 29      | 29      | 80         |
| PostHog                                       | Variable | 0      | 0       | 0       | 0       | 75         |
| Resend                                        | Step     | 0      | 20      | 20      | 35      | 100        |
| **Total**                                     |          | **45** | **119** | **229** | **417** | **1,252+** |
| Per active store                              |          | $0.45  | $0.12   | $0.05   | $0.04   | $0.03      |

Excluded (choice-driven): SMS OTP, WhatsApp Cloud API template messages (per message by category; utility
templates inside a customer-service window are free), AI calls (bounded by plan credits), Supabase PITR.

## Gross margin (5% paying, average ₹300 GST-inclusive, net ≈ ₹245 after GST and Razorpay fees)

| Active stores | Paying | Net revenue ₹/month | Infra ₹/month | Margin |
| ------------- | ------ | ------------------- | ------------- | ------ |
| 100           | 5      | 1,227               | 3,960         | −223%  |
| 1,000         | 50     | 12,270              | 10,472        | 15%    |
| 5,000         | 250    | 61,348              | 20,152        | 67%    |
| 10,000        | 500    | 1,22,695            | 36,696        | 70%    |
| 50,000        | 2,500  | 6,13,475            | 1,10,176+     | ~82%   |

Infrastructure only; support, marketing and any WhatsApp messages Nukkad pays for come on top.

## R2 trigger

R2: $0.0185/GB-month, no egress fee. At 50,000 stores, 500 GB ≈ $9/month vs ≈ $218 Supabase egress.
Build the R2 adapter when cached image egress passes ~1 TB/month.

## Sources

- Supabase: https://supabase.com/pricing
- Vercel: https://vercel.com/docs/pricing
- Razorpay: https://razorpay.com/pricing, https://razorpay.com/subscriptions/
- Cloudflare R2: https://developers.cloudflare.com/r2/pricing/
- Resend: https://resend.com/pricing · Sentry: https://sentry.io/pricing/ · PostHog: https://posthog.com/pricing
- WhatsApp: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
