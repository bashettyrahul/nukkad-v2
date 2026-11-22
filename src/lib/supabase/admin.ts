import "server-only";
import { createClient } from "@supabase/supabase-js";
import { publicEnv, serverEnv } from "@/lib/env";
import type { Database } from "./database.types";

/**
 * SERVICE-ROLE client: bypasses RLS.
 * Allowed ONLY inside `src/modules/**` (enforced by ESLint), preferably in `internal/`.
 * Use it for writes that must be validated server-side first (orders, payments, webhooks).
 */
export function createServiceClient() {
  return createClient<Database>(publicEnv.NEXT_PUBLIC_SUPABASE_URL, serverEnv().SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
