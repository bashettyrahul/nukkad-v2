# Roadmap

Ten stages from Roy's brief. Each stage ends with a report (what was built, files, database changes, env
vars, test results, open issues, docs, cost impact) and waits for Roy's approval before the next.

| Stage                            | Scope                                                                                                                                                                                           | Status             |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| 1. Repository audit              | MVP and v2 audit, master architecture proposal                                                                                                                                                  | Done (11 Dec 2026) |
| 2. Architecture design           | ADRs 0003–0010, docs in this folder, Stage 3 migration drafts, `/api/v1` contract draft                                                                                                         | Done (12 Dec 2026) |
| 3. Foundation                    | Monorepo (`apps/web`, `packages/*`), memberships, soft delete, audit log, `/api/v1` skeleton with auth, error handling, logging, Sentry, rate limits, v2 security fixes V2–V10, staging project | Part 1 in review   |
| 4. Core web app                  | Onboarding (email OTP), store editing, products with categories/variants/inventory, image pipeline, orders with state machine, UPI direct + COD, customers, dashboard, QR and story cards       | Not started        |
| 5. Public stores and SEO         | Store/product pages per ADR 0006, JSON-LD, sitemaps, robots, redirects, Core Web Vitals; MVP migration and cutover                                                                              | Not started        |
| 6. Monetisation                  | Plans admin, entitlements, usage, Razorpay Subscriptions, billing history, upgrade/downgrade, grace                                                                                             | Not started        |
| 7. Advanced features (selective) | AI listings, analytics, WhatsApp Cloud API, promotions, reviews, custom domains, `/explore`                                                                                                     | Not started        |
| 8. Mobile backend readiness      | Freeze `/api/v1`, bearer auth, push devices, contract tests, docs                                                                                                                               | Not started        |
| 9. Android                       | Expo seller app                                                                                                                                                                                 | Not started        |
| 10. iOS                          | Same codebase; App Store release; subscriptions managed on web                                                                                                                                  | Not started        |
| Future                           | Buyer app, once buyers return across stores (ADR 0010)                                                                                                                                          | Not planned yet    |

## Waiting on people

- MVP read-only security check results and the `ai-generate-product` function code (Roy).
- Razorpay KYC for Nukkad's account (needed by Stage 6).
- Meta Business verification (needed by Stage 7 for WhatsApp Cloud API).
- Legal review of privacy policy and seller terms (before public v2 launch).

Stage 3 part 1 (`feature/backend-stage3-schema`): memberships, soft delete, audit log, order state machine,
payments direct to seller, rate limits, idempotency keys, `/api/v1` skeleton, structured logs, fixes V1–V10.
Still to do in Stage 3: monorepo move (separate PR, so the diff stays reviewable), Sentry (needs a DSN),
staging Supabase project (needs Roy's account), applying the migrations to a real project.

The original 1 December build plan is superseded by this roadmap.
