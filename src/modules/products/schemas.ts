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

export const productFormSchema = z
  .object({
    name: z.string().trim().min(1, "Give your item a name").max(120),
    description: z.string().trim().max(4000).optional().default(""),
    price: priceSchema,
    /** Optional original price ("MRP"); shown struck through with a % OFF badge. */
    compareAt: z
      .string()
      .optional()
      .transform((v, ctx) => {
        if (v === undefined || v.trim() === "") return null;
        const paise = rupeesToPaise(v);
        if (paise === null) {
          ctx.addIssue({ code: "custom", message: "Enter a price like 550" });
          return z.NEVER;
        }
        return paise;
      }),
    /** "0" saves the item hidden (a draft); anything else publishes it. */
    visible: z
      .string()
      .optional()
      .transform((v) => v !== "0"),
    section: z
      .string()
      .trim()
      .max(40)
      .optional()
      .transform((v) => v || null),
    stock: z
      .string()
      .optional()
      .transform((v) => (v === undefined || v === "" ? null : Number(v)))
      .pipe(z.number().int().min(0).max(1_000_000).nullable()),
  })
  .refine((p) => p.compareAt === null || p.compareAt > p.price, {
    path: ["compareAt"],
    message: "Original price should be more than the selling price",
  });

export type ProductFormInput = z.infer<typeof productFormSchema>;
