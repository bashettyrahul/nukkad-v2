/**
 * DRAFT /api/v1 contracts (Stage 2). Moves to packages/contracts in Stage 3.
 * Not imported by the app. Type-checked by `npm run typecheck` so the draft stays valid.
 */
import { z } from "zod";

export const ErrorCode = z.enum([
  "unauthenticated",
  "forbidden",
  "not_found",
  "validation_failed",
  "limit_reached",
  "invalid_transition",
  "rate_limited",
  "conflict",
  "internal",
]);

export const ApiError = z.object({
  error: z.object({
    code: ErrorCode,
    message: z.string(),
    fields: z.record(z.string(), z.array(z.string())).optional(),
  }),
});

export const Paise = z.number().int().min(0);
export const PhoneE164 = z.string().regex(/^\+[1-9][0-9]{7,14}$/);
export const Handle = z.string().regex(/^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/);
export const Uuid = z.uuid();

export const Page = <T extends z.ZodType>(item: T) =>
  z.object({ data: z.array(item), nextCursor: z.string().nullable() });

// ---------- stores ----------
export const StoreRole = z.enum(["staff", "manager", "owner"]);
export const Store = z.object({
  id: Uuid,
  handle: Handle,
  name: z.string().min(2).max(80),
  tagline: z.string().max(160).nullable(),
  category: z.string(),
  city: z.string().max(80),
  whatsappE164: PhoneE164,
  logoUrl: z.url().nullable(),
  isPublished: z.boolean(),
  isAcceptingOrders: z.boolean(),
  role: StoreRole,
});
export const CreateStoreRequest = Store.pick({
  handle: true,
  name: true,
  tagline: true,
  category: true,
  city: true,
}).extend({
  whatsapp: z.string(),
});
export const StoreSettings = z.object({
  upiVpa: z.string().nullable(),
  acceptsUpi: z.boolean(),
  acceptsCod: z.boolean(),
});

// ---------- products ----------
export const Product = z.object({
  id: Uuid,
  slug: z.string(),
  name: z.string().min(1).max(120),
  description: z.string().max(4000).nullable(),
  pricePaise: Paise,
  compareAtPaise: Paise.nullable(),
  stock: z.number().int().min(0).nullable(),
  isVisible: z.boolean(),
  images: z.array(z.object({ assetId: Uuid, thumbUrl: z.url(), url: z.url() })).max(8),
});
export const UpsertProductRequest = Product.pick({
  name: true,
  description: true,
  pricePaise: true,
  compareAtPaise: true,
  stock: true,
  isVisible: true,
}).extend({ imageAssetIds: z.array(Uuid).max(8) });

// ---------- orders ----------
export const OrderStatus = z.enum(["pending", "confirmed", "fulfilled", "cancelled"]);
export const PaymentMethod = z.enum(["upi_direct", "cod", "manual", "gateway"]);
export const PaymentStatus = z.enum(["unpaid", "pending", "paid", "refunded"]);
export const PlaceOrderRequest = z.object({
  storeHandle: Handle,
  items: z
    .array(z.object({ productId: Uuid, quantity: z.number().int().min(1).max(999) }))
    .min(1)
    .max(50),
  buyer: z.object({
    name: z.string().min(1).max(120),
    phone: z.string(),
    area: z.string().max(160).optional(),
    city: z.string().max(80).optional(),
  }),
  note: z.string().max(1000).optional(),
  paymentMethod: PaymentMethod.exclude(["gateway", "manual"]),
  whatsappOptIn: z.boolean().default(false),
});
export const PlaceOrderResponse = z.object({
  data: z.object({
    shortCode: z.string(),
    totalPaise: Paise,
    whatsappUrl: z.url(),
    upiIntentUrl: z.string().nullable(),
  }),
});
export const ChangeOrderStatusRequest = z.object({ to: OrderStatus, note: z.string().max(500).optional() });

// ---------- media ----------
export const CreateUploadRequest = z.object({
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  bytes: z
    .number()
    .int()
    .positive()
    .max(15 * 1024 * 1024),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
});
export const CreateUploadResponse = z.object({
  data: z.object({ assetId: Uuid, uploadUrl: z.url(), duplicateOf: Uuid.nullable() }),
});

// ---------- billing ----------
export const PlanFeature = z.object({ key: z.string(), limit: z.number().int().nullable() });
export const Plan = z.object({
  code: z.string(),
  name: z.string(),
  prices: z.array(z.object({ interval: z.enum(["month", "year"]), amountPaise: Paise })),
  features: z.array(PlanFeature),
});
export const Subscription = z.object({
  plan: Plan,
  status: z.enum(["active", "trialing", "pending", "past_due", "halted", "cancelled"]),
  currentPeriodEnd: z.iso.datetime().nullable(),
  graceUntil: z.iso.datetime().nullable(),
  cancelAtPeriodEnd: z.boolean(),
  usage: z.array(z.object({ key: z.string(), used: z.number().int(), limit: z.number().int().nullable() })),
});
