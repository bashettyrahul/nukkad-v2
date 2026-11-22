# Nukkad

India's WhatsApp-native shop builder for home sellers and local businesses.
A seller creates a shop in minutes, shares one link, and receives orders and UPI payments on WhatsApp.

- Architecture and rules: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- Decisions: [docs/adr](docs/adr)
- Build plan: [docs/ROADMAP.md](docs/ROADMAP.md)

## Quick start

Requirements: Node 22+, Docker (for local Supabase).

```bash
npm install
cp .env.example .env.local
npx supabase@2 init          # first time only: creates supabase/config.toml
npm run db:start             # starts local Postgres/Auth/Storage, prints the keys
# put the printed anon + service_role keys into .env.local
npm run db:reset             # applies migrations + seed (demo shop: /ridaskitchen)
npm run dev                  # http://localhost:3000
```

Magic-link emails in local development arrive in Inbucket at http://localhost:54324.

## Scripts

| Command                 | What it does                                                               |
| ----------------------- | -------------------------------------------------------------------------- |
| `npm run dev`           | Dev server                                                                 |
| `npm run check`         | Typecheck + lint + all tests (run before every PR)                         |
| `npm test`              | Unit tests + database security tests (embedded Postgres, no Docker needed) |
| `npm run db:new <name>` | New migration file                                                         |
| `npm run db:types`      | Regenerate `database.types.ts` from the local database                     |
| `npm run build`         | Production build                                                           |

## Deploying

1. Create a Supabase project (region: Mumbai) and run `npx supabase@2 link` then `npm run db:push`.
2. Import the repo into Vercel, set the variables from `.env.example`.
3. In Supabase Auth settings, set the Site URL and add `https://<domain>/auth/callback` to redirect URLs.
4. In Razorpay, add a webhook to `https://<domain>/api/webhooks/razorpay` for `payment_link.*` events.
