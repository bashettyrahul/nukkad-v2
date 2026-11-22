import { z } from "zod";
import { rupeesToPaise } from "@/lib/money";

export const priceSchema = z.union([z.string(), z.number()]).transform((v, ctx) => {
  const paise = rupeesToPaise(v);
  if (paise === null) {
    ctx.addIssue({ code: "custom", message: "Enter a price like 299 or 299.50" });
    return z.NEVER;
  }
  return paise;
});

export const productFormSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(4000).optional().default(""),
  price: priceSchema,
  stock: z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === "" ? null : Number(v)))
    .pipe(z.number().int().min(0).max(1_000_000).nullable()),
});

export type ProductFormInput = z.infer<typeof productFormSchema>;
