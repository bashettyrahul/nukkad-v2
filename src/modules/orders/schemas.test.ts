import { describe, expect, it } from "vitest";
import { orderStage, placeOrderSchema, updateStatusSchema } from "./schemas";

describe("orderStage", () => {
  it("shows a confirmed order whose money arrived as Paid", () => {
    expect(orderStage({ status: "pending", payment_status: "unpaid" })).toBe("pending");
    expect(orderStage({ status: "pending", payment_status: "paid" })).toBe("pending");
    expect(orderStage({ status: "confirmed", payment_status: "unpaid" })).toBe("confirmed");
    expect(orderStage({ status: "confirmed", payment_status: "paid" })).toBe("paid");
    expect(orderStage({ status: "fulfilled", payment_status: "unpaid" })).toBe("fulfilled");
    expect(orderStage({ status: "cancelled", payment_status: "paid" })).toBe("cancelled");
  });
});

describe("order schemas", () => {
  it("never lets a buyer choose gateway or manual payment", () => {
    const base = {
      storeHandle: "ridaskitchen",
      items: [{ productId: "00000000-0000-4000-8000-000000000001", quantity: 1 }],
      buyer: { name: "Ravi", phone: "9822222222" },
    };
    expect(placeOrderSchema.safeParse({ ...base, paymentMethod: "upi_direct" }).success).toBe(true);
    expect(placeOrderSchema.safeParse({ ...base, paymentMethod: "gateway" }).success).toBe(false);
    expect(placeOrderSchema.safeParse({ ...base, paymentMethod: "manual" }).success).toBe(false);
  });

  it("does not accept 'pending' as a seller action", () => {
    expect(
      updateStatusSchema.safeParse({ orderId: "00000000-0000-4000-8000-000000000001", status: "pending" }).success,
    ).toBe(false);
  });
});
