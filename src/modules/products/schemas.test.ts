import { describe, expect, it } from "vitest";
import { productFormSchema } from "./schemas";

const base = { name: "Belgian cake", price: "450" };

describe("productFormSchema", () => {
  it("parses price to paise and publishes by default", () => {
    const r = productFormSchema.parse(base);
    expect(r).toMatchObject({ price: 45000, compareAt: null, visible: true, section: null, stock: null });
  });
  it("accepts an original price above the selling price", () => {
    expect(productFormSchema.parse({ ...base, compareAt: "550" }).compareAt).toBe(55000);
  });
  it("rejects an original price at or below the selling price", () => {
    const r = productFormSchema.safeParse({ ...base, compareAt: "400" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0]?.path).toEqual(["compareAt"]);
  });
  it("saves as a hidden draft when visible is 0", () => {
    expect(productFormSchema.parse({ ...base, visible: "0" }).visible).toBe(false);
  });
});
