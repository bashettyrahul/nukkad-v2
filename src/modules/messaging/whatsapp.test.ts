import { describe, expect, it } from "vitest";
import { buildOrderMessage, whatsappLink } from "./whatsapp";

describe("WhatsApp order message", () => {
  const msg = buildOrderMessage({
    storeName: "Rida's Kitchen",
    shortCode: "AB12CD34",
    items: [
      { name: "Dal Makhani", quantity: 2, unitPricePaise: 18000 },
      { name: "Veg Thali", quantity: 1, unitPricePaise: 15000 },
    ],
    totalPaise: 51000,
    buyer: { name: "Ravi", area: "Baner", city: "Pune" },
  });

  it("lists items, total and buyer", () => {
    expect(msg).toContain("#AB12CD34");
    expect(msg).toContain("Dal Makhani × 2 — ₹360");
    expect(msg).toContain("*Total: ₹510*");
    expect(msg).toContain("Area: Baner, Pune");
  });

  it("tells the seller how the buyer will pay", () => {
    const base = { storeName: "S", shortCode: "X", items: [], totalPaise: 100, buyer: { name: "R" } };
    expect(buildOrderMessage({ ...base, paymentMethod: "upi_direct", upiVpa: "s@okaxis" })).toContain(
      "UPI to s@okaxis",
    );
    expect(buildOrderMessage({ ...base, paymentMethod: "cod" })).toContain("cash on delivery");
  });

  it("builds an encoded wa.me link without the plus sign", () => {
    const url = whatsappLink("+919123456780", "Hi & bye");
    expect(url).toBe("https://wa.me/919123456780?text=Hi%20%26%20bye");
  });
});
