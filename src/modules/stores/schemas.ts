import { z } from "zod";
import { toIndianE164 } from "@/lib/phone";

export const STORE_CATEGORIES = [
  { id: "home-food", label: "Home-cooked food" },
  { id: "bakery", label: "Cakes & baked goods" },
  { id: "beauty", label: "Hair & skincare" },
  { id: "fashion", label: "Clothing & accessories" },
  { id: "handmade", label: "Handmade & crafts" },
  { id: "grocery", label: "Groceries & essentials" },
  { id: "services", label: "Services" },
  { id: "other", label: "Other" },
] as const;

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

export const handleSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/, "3–30 characters: letters, numbers and hyphens")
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
