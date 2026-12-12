import "server-only";
import { ApiError } from "@/lib/api";
import type { StoreRole } from "@/lib/supabase/database.types";
import type { createUserClient } from "@/lib/supabase/server";

type UserClient = Pick<Awaited<ReturnType<typeof createUserClient>>, "rpc" | "from">;

/**
 * Server-side checks shared by Server Actions and /api/v1 route handlers.
 * `supabase` must act as the user (cookie or bearer client), so RLS still applies underneath.
 */
export async function hasStoreRole(supabase: UserClient, storeId: string, minRole: StoreRole = "staff") {
  const { data, error } = await supabase.rpc("is_store_member", { p_store_id: storeId, p_min_role: minRole });
  if (error) throw error;
  return data === true;
}

export type StoreSettings = { upiVpa: string | null; acceptsUpi: boolean; acceptsCod: boolean };
const DEFAULT_SETTINGS: StoreSettings = { upiVpa: null, acceptsUpi: false, acceptsCod: true };

export async function getStoreSettings(supabase: UserClient, storeId: string): Promise<StoreSettings> {
  const { data, error } = await supabase
    .from("store_settings")
    .select("upi_vpa, accepts_upi, accepts_cod")
    .eq("store_id", storeId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return DEFAULT_SETTINGS;
  return { upiVpa: data.upi_vpa, acceptsUpi: data.accepts_upi, acceptsCod: data.accepts_cod };
}

/** Upserts payment settings. RLS allows managers and owners only; the caller should check first for a clear error. */
export async function saveStoreSettings(supabase: UserClient, storeId: string, s: StoreSettings) {
  const { error } = await supabase
    .from("store_settings")
    .upsert(
      { store_id: storeId, upi_vpa: s.upiVpa, accepts_upi: s.acceptsUpi, accepts_cod: s.acceptsCod },
      { onConflict: "store_id" },
    );
  if (error) throw error;
}

export async function listStoreMembers(supabase: UserClient, storeId: string) {
  const { data, error } = await supabase
    .from("store_members")
    .select("user_id, role, created_at")
    .eq("store_id", storeId)
    .order("created_at");
  if (error) throw error;
  return data.map((m) => ({ userId: m.user_id, role: m.role, since: m.created_at }));
}

/** For /api/v1: throws 403 unless the caller has at least `minRole` in a live store. */
export async function requireStoreRole(supabase: UserClient, storeId: string, minRole: StoreRole = "staff") {
  if (!(await hasStoreRole(supabase, storeId, minRole))) {
    throw new ApiError(
      "forbidden",
      minRole === "staff" ? "You are not a member of this store" : `Needs the ${minRole} role`,
    );
  }
}

/** The caller's live stores with their role (GET /api/v1/me). */
export async function listMyStores(supabase: UserClient, userId: string) {
  const { data, error } = await supabase
    .from("store_members")
    .select("role, stores!inner(id, handle, name, deleted_at, created_at)")
    .eq("user_id", userId)
    .is("stores.deleted_at", null);
  if (error) throw error;
  return data
    .toSorted((a, b) => a.stores.created_at.localeCompare(b.stores.created_at))
    .map((m) => ({ id: m.stores.id, handle: m.stores.handle, name: m.stores.name, role: m.role }));
}

const MEMBER_ERRORS = {
  forbidden: ["forbidden", "Only an owner can do that"],
  member_not_found: ["not_found", "Member not found"],
  last_owner: ["conflict", "A store needs at least one owner"],
} as const;

function memberError(error: { message: string }) {
  const code = (Object.keys(MEMBER_ERRORS) as (keyof typeof MEMBER_ERRORS)[]).find((c) => error.message.includes(c));
  if (!code) return error;
  const [apiCode, message] = MEMBER_ERRORS[code];
  return new ApiError(apiCode, message);
}

export async function changeMemberRole(supabase: UserClient, storeId: string, userId: string, role: StoreRole) {
  const { error } = await supabase.rpc("set_store_member_role", {
    p_store_id: storeId,
    p_user_id: userId,
    p_role: role,
  });
  if (error) throw memberError(error);
}

export async function removeMember(supabase: UserClient, storeId: string, userId: string) {
  const { error } = await supabase.rpc("remove_store_member", { p_store_id: storeId, p_user_id: userId });
  if (error) throw memberError(error);
}
