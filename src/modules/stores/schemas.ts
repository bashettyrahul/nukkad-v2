import { z } from "zod";
import { toIndianE164 } from "@/lib/phone";

export const STORE_CATEGORIES = [
  { id: "home-food", label: "Home-cooked food", emoji: "🍱" },
  { id: "bakery", label: "Cakes & baked goods", emoji: "🧁" },
  { id: "beauty", label: "Hair & skincare", emoji: "🌿" },
  { id: "fashion", label: "Clothing & accessories", emoji: "💍" },
  { id: "handmade", label: "Handmade & crafts", emoji: "🕯️" },
  { id: "grocery", label: "Groceries & essentials", emoji: "🥛" },
  { id: "services", label: "Services", emoji: "🛠️" },
  { id: "other", label: "Other", emoji: "🛍️" },
] as const;

export function storeCategory(id: string) {
  return STORE_CATEGORIES.find((c) => c.id === id) ?? STORE_CATEGORIES[STORE_CATEGORIES.length - 1];
}

/** Top-level routes a store handle must never shadow. Keep in sync with src/app. */
export const RESERVED_HANDLES = new Set([
  "admin",
  "api",
  "app",
  "auth",
  "dashboard",
  "login",
  "logout",
  "signup",
  "settings",
  "help",
  "support",
  "about",
  "pricing",
  "terms",
  "privacy",
  "blog",
  "store",
  "stores",
  "nukkad",
  "static",
  "assets",
  "_next",
]);

const HANDLE_PATTERN = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;

/**
 * True when `value` could be a store's handle as stored (lowercase, valid characters, not reserved).
 * Public routes check this before touching the database, so junk URLs from bots and scanners
 * cost no query and no cache entry.
 */
export function isStoreHandle(value: unknown): value is string {
  return typeof value === "string" && HANDLE_PATTERN.test(value) && !RESERVED_HANDLES.has(value);
}

/** Never a real handle (fails `isStoreHandle`); lets the build prerender the store routes' shell offline. */
export const SHELL_HANDLE = "__shell";

export const handleSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(HANDLE_PATTERN, "3–30 characters: letters, numbers and hyphens")
  .refine((h) => !RESERVED_HANDLES.has(h), "This handle is reserved");

export const whatsappSchema = z.string().transform((v, ctx) => {
  const e164 = toIndianE164(v);
  if (!e164) {
    ctx.addIssue({ code: "custom", message: "Enter a 10-digit Indian mobile number" });
    return z.NEVER;
  }
  return e164;
});

export const createStoreSchema = z.object({
  name: z.string().trim().min(2).max(80),
  handle: handleSchema,
  category: z.enum(STORE_CATEGORIES.map((c) => c.id) as [string, ...string[]]),
  city: z.string().trim().min(2).max(80),
  whatsapp: whatsappSchema,
  tagline: z
    .string()
    .trim()
    .max(160)
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

export type CreateStoreInput = z.infer<typeof createStoreSchema>;

/** Number of banner colours sellers can pick from (see STORE_THEMES in components/store-header). */
export const THEME_COUNT = 8;

/** Shop settings. The link (handle) is not editable here, so links already shared keep working. */
export const updateStoreSchema = createStoreSchema.omit({ handle: true }).extend({
  name: z.string().trim().min(2, "Shop name needs at least 2 letters").max(80),
  city: z.string().trim().min(2, "Enter your city or area").max(80),
  story: z
    .string()
    .trim()
    .max(4000)
    .optional()
    .transform((v) => v || null),
  theme: z.coerce
    .number()
    .int()
    .min(0)
    .max(THEME_COUNT - 1),
  /** Storage path of an uploaded logo, or "" to keep the emoji. Checked against the store id in the action. */
  logoPath: z
    .string()
    .max(200)
    .optional()
    .transform((v) => v || null),
});

export type UpdateStoreInput = z.infer<typeof updateStoreSchema>;

/** Payment settings (ADR 0004): buyers pay the seller's own UPI ID, or cash on delivery. */
export const storeSettingsSchema = z
  .object({
    upiVpa: z
      .string()
      .trim()
      .max(100)
      .regex(/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z][a-zA-Z0-9.-]{1,64}$/, "Enter a UPI ID like name@okaxis")
      .nullable(),
    acceptsUpi: z.boolean(),
    acceptsCod: z.boolean(),
  })
  .refine((s) => !s.acceptsUpi || s.upiVpa, { message: "Add your UPI ID to accept UPI", path: ["upiVpa"] })
  .refine((s) => s.acceptsUpi || s.acceptsCod, { message: "Accept at least one way to pay", path: ["acceptsCod"] });
