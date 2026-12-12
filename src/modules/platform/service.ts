import "server-only";
import { sha256 } from "@/lib/hash";
import type { Json } from "@/lib/supabase/database.types";
import { createServiceClient } from "@/lib/supabase/admin";

/**
 * Cross-cutting server helpers backed by Postgres: rate limits and idempotency keys.
 * Both tables are service-role only (see migration 20261212000200).
 */

/** Named limits, in one place so they are easy to tune. */
export const RATE_LIMITS = {
  /** Public checkout, per client IP. */
  checkoutPerIp: { max: 10, windowSeconds: 10 * 60 },
  /** Public checkout, per store (protects one seller from an order flood). */
  checkoutPerStore: { max: 120, windowSeconds: 10 * 60 },
  /** Seller API writes, per user. */
  sellerWritesPerUser: { max: 120, windowSeconds: 60 },
} as const;

/**
 * Counts one hit for `key` and returns true while under the limit. The key is hashed, so raw IPs
 * or phone numbers are never stored. Fails open (returns true) if the database call fails, so a
 * limiter outage never blocks real orders; the failure is logged by the caller's error handling.
 */
export async function rateLimit(key: string, limit: { max: number; windowSeconds: number }): Promise<boolean> {
  const { data, error } = await createServiceClient().rpc("rate_limit_hit", {
    p_key: sha256(key),
    p_max: limit.max,
    p_window_seconds: limit.windowSeconds,
  });
  if (error) {
    console.error(JSON.stringify({ level: "error", event: "rate_limit.failed", code: error.code }));
    return true;
  }
  return data === true;
}

export type IdempotentResult<T> =
  | { kind: "fresh"; finish: (response: T) => Promise<void>; abandon: () => Promise<void> }
  | { kind: "replay"; response: T }
  | { kind: "in_progress" }
  | { kind: "mismatch" };

/**
 * Claims an `Idempotency-Key` for a request. The first request gets `fresh` and must call
 * `finish` with its response (or `abandon` on failure, so the client can retry). A repeat with
 * the same body gets the stored response; a repeat with a different body gets `mismatch`.
 * Keys older than 24 hours are treated as new.
 */
export async function claimIdempotencyKey<T extends Json>(
  scope: string,
  key: string,
  requestBody: string,
): Promise<IdempotentResult<T>> {
  const db = createServiceClient();
  const requestHash = sha256(requestBody);
  await db
    .from("idempotency_keys")
    .delete()
    .eq("scope", scope)
    .eq("key", key)
    .lt("created_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString());

  const { error } = await db.from("idempotency_keys").insert({ scope, key, request_hash: requestHash });
  if (!error) {
    return {
      kind: "fresh",
      finish: async (response) => {
        await db.from("idempotency_keys").update({ response }).eq("scope", scope).eq("key", key);
      },
      abandon: async () => {
        await db.from("idempotency_keys").delete().eq("scope", scope).eq("key", key);
      },
    };
  }
  if (error.code !== "23505") throw error;

  const { data, error: readError } = await db
    .from("idempotency_keys")
    .select("request_hash, response")
    .eq("scope", scope)
    .eq("key", key)
    .maybeSingle();
  if (readError) throw readError;
  if (!data) return { kind: "in_progress" };
  if (data.request_hash !== requestHash) return { kind: "mismatch" };
  if (data.response === null) return { kind: "in_progress" };
  return { kind: "replay", response: data.response as T };
}
