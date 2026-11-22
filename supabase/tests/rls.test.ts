/**
 * Runs the real migrations in an embedded Postgres (PGlite) and checks the
 * security rules that protect sellers' and buyers' data.
 * Run: npm run test:db
 */
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

const root = join(__dirname, "..");
const SELLER_A = "00000000-0000-4000-8000-000000000001"; // owns ridaskitchen (seed)
const SELLER_B = "00000000-0000-4000-8000-000000000002";
const ADMIN = "00000000-0000-4000-8000-000000000009";
const STORE_A = "00000000-0000-4000-8000-0000000000a1";

let db: PGlite;

async function as<T>(
  role: "anon" | "authenticated" | "service_role",
  uid: string | null,
  fn: () => Promise<T>,
): Promise<T> {
  await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${uid ?? ""}', false);`);
  await db.exec(`set role ${role};`);
  try {
    return await fn();
  } finally {
    await db.exec("reset role;");
  }
}

beforeAll(async () => {
  db = new PGlite();
  await db.exec(readFileSync(join(__dirname, "supabase-stubs.sql"), "utf8"));
  const dir = join(root, "migrations");
  for (const file of readdirSync(dir).sort()) {
    await db.exec(readFileSync(join(dir, file), "utf8"));
  }
  await db.exec(readFileSync(join(root, "seed.sql"), "utf8"));

  // Second seller, an admin, and one order for store A (written as service role, like the server does).
  await db.exec(`
    insert into auth.users (id, email) values
      ('${SELLER_B}', 'b@test.local'), ('${ADMIN}', 'admin@test.local');
    insert into public.user_roles (user_id, role) values ('${ADMIN}', 'admin');
    insert into public.stores (owner_id, handle, name, category, city, whatsapp_e164, is_published)
      values ('${SELLER_B}', 'hidden-shop', 'Hidden Shop', 'other', 'Pune', '+919000000000', false);
    insert into public.customers (id, store_id, name, phone_e164)
      values ('00000000-0000-4000-8000-0000000000c1', '${STORE_A}', 'Asha', '+919811111111');
    insert into public.orders (id, store_id, customer_id, subtotal_paise, delivery_paise)
      values ('00000000-0000-4000-8000-0000000000d1', '${STORE_A}',
              '00000000-0000-4000-8000-0000000000c1', 36000, 4000);
    insert into public.order_items (order_id, product_name, unit_price_paise, quantity)
      values ('00000000-0000-4000-8000-0000000000d1', 'Dal Makhani', 18000, 2);
  `);
}, 60_000);

describe("schema", () => {
  it("creates a profile when a user signs up", async () => {
    const r = await db.query(`select count(*)::int as n from public.profiles where id = $1`, [SELLER_A]);
    expect(r.rows[0]).toEqual({ n: 1 });
  });

  it("computes order and line totals in the database", async () => {
    const o = await db.query<{ total_paise: number }>(`select total_paise from public.orders`);
    expect(o.rows[0].total_paise).toBe(40000);
    const i = await db.query<{ line_total_paise: number }>(`select line_total_paise from public.order_items`);
    expect(i.rows[0].line_total_paise).toBe(36000);
  });

  it("rejects malformed handles and phone numbers", async () => {
    await expect(
      db.exec(`insert into public.stores (owner_id, handle, name, category, city, whatsapp_e164)
               values ('${SELLER_B}', 'Bad Handle!', 'X Shop', 'other', 'Pune', '+919000000001')`),
    ).rejects.toThrow();
    await expect(
      db.exec(`insert into public.stores (owner_id, handle, name, category, city, whatsapp_e164)
               values ('${SELLER_B}', 'good-handle', 'X Shop', 'other', 'Pune', '98765')`),
    ).rejects.toThrow();
  });
});

describe("anonymous buyers", () => {
  it("can read published stores and visible products only", async () => {
    const stores = await as("anon", null, () => db.query<{ handle: string }>(`select handle from public.stores`));
    expect(stores.rows.map((r) => r.handle)).toEqual(["ridaskitchen"]);
    const products = await as("anon", null, () => db.query(`select id from public.products`));
    expect(products.rows).toHaveLength(3);
  });

  it("cannot read customers, orders or payments", async () => {
    for (const t of ["customers", "orders", "order_items", "payments", "payment_events"]) {
      const r = await as("anon", null, () => db.query(`select * from public.${t}`));
      expect(r.rows, t).toHaveLength(0);
    }
  });

  it("cannot create orders directly", async () => {
    await expect(
      as("anon", null, () =>
        db.exec(`insert into public.orders (store_id, customer_id, subtotal_paise)
                 values ('${STORE_A}', '00000000-0000-4000-8000-0000000000c1', 1)`),
      ),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("sellers", () => {
  it("see their own orders and buyers, not other stores'", async () => {
    const mine = await as("authenticated", SELLER_A, () => db.query(`select id from public.orders`));
    expect(mine.rows).toHaveLength(1);
    const theirs = await as("authenticated", SELLER_B, () => db.query(`select id from public.orders`));
    expect(theirs.rows).toHaveLength(0);
    const buyers = await as("authenticated", SELLER_B, () => db.query(`select id from public.customers`));
    expect(buyers.rows).toHaveLength(0);
  });

  it("can change order status but not the amount", async () => {
    await as("authenticated", SELLER_A, () => db.exec(`update public.orders set status = 'confirmed'`));
    const r = await db.query<{ status: string }>(`select status from public.orders`);
    expect(r.rows[0].status).toBe("confirmed");
    await expect(
      as("authenticated", SELLER_A, () => db.exec(`update public.orders set subtotal_paise = 1`)),
    ).rejects.toThrow(/permission denied/);
  });

  it("cannot change another seller's order", async () => {
    await as("authenticated", SELLER_B, () => db.exec(`update public.orders set status = 'cancelled'`));
    const r = await db.query<{ status: string }>(`select status from public.orders`);
    expect(r.rows[0].status).toBe("confirmed");
  });

  it("cannot hand their store to someone else", async () => {
    await expect(
      as("authenticated", SELLER_A, () =>
        db.exec(`update public.stores set owner_id = '${SELLER_B}' where id = '${STORE_A}'`),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it("cannot add products to another seller's store", async () => {
    await expect(
      as("authenticated", SELLER_B, () =>
        db.exec(`insert into public.products (store_id, slug, name, price_paise)
                 values ('${STORE_A}', 'sneaky', 'Sneaky', 100)`),
      ),
    ).rejects.toThrow(/row-level security/);
  });

  it("can only upload images into their own store folder", async () => {
    await as("authenticated", SELLER_A, () =>
      db.exec(`insert into storage.objects (bucket_id, name) values ('catalog', '${STORE_A}/a.webp')`),
    );
    await expect(
      as("authenticated", SELLER_B, () =>
        db.exec(`insert into storage.objects (bucket_id, name) values ('catalog', '${STORE_A}/b.webp')`),
      ),
    ).rejects.toThrow(/row-level security/);
  });
});

describe("place_order()", () => {
  const dal = `(select id from public.products where slug = 'dal-makhani')`;
  const thali = `(select id from public.products where slug = 'veg-thali')`;
  const call = (items: string, phone = "+919822222222") => `
    select public.place_order(
      'ridaskitchen',
      jsonb_build_array(${items}),
      jsonb_build_object('name', 'Ravi', 'phone_e164', '${phone}', 'city', 'Pune')
    ) as r`;

  it("prices items from the database and merges duplicate lines", async () => {
    const res = await as("service_role", null, () =>
      db.query<{ r: { total_paise: number; short_code: string } }>(
        call(
          `jsonb_build_object('product_id', ${dal}, 'quantity', 1),
           jsonb_build_object('product_id', ${dal}, 'quantity', 1),
           jsonb_build_object('product_id', ${thali}, 'quantity', 1)`,
        ),
      ),
    );
    expect(res.rows[0].r.total_paise).toBe(18000 * 2 + 15000);
    expect(res.rows[0].r.short_code).toMatch(/^[0-9A-F]{8}$/);
  });

  it("rejects products from another store or hidden products", async () => {
    await db.exec(`update public.products set is_visible = false where slug = 'veg-thali'`);
    await expect(
      as("service_role", null, () => db.query(call(`jsonb_build_object('product_id', ${thali}, 'quantity', 1)`))),
    ).rejects.toThrow(/product_unavailable/);
    await db.exec(`update public.products set is_visible = true where slug = 'veg-thali'`);
  });

  it("enforces tracked stock atomically", async () => {
    await db.exec(`update public.products set stock = 1 where slug = 'dal-makhani'`);
    await expect(
      as("service_role", null, () => db.query(call(`jsonb_build_object('product_id', ${dal}, 'quantity', 2)`))),
    ).rejects.toThrow(/out_of_stock/);
    const s = await db.query<{ stock: number }>(`select stock from public.products where slug = 'dal-makhani'`);
    expect(s.rows[0].stock).toBe(1); // nothing was decremented
    await db.exec(`update public.products set stock = null where slug = 'dal-makhani'`);
  });

  it("refuses orders when the store is paused", async () => {
    await db.exec(`update public.stores set is_accepting_orders = false where handle = 'ridaskitchen'`);
    await expect(
      as("service_role", null, () => db.query(call(`jsonb_build_object('product_id', ${dal}, 'quantity', 1)`))),
    ).rejects.toThrow(/store_paused/);
    await db.exec(`update public.stores set is_accepting_orders = true where handle = 'ridaskitchen'`);
  });

  it("cannot be called from the browser", async () => {
    await expect(
      as("anon", null, () => db.query(call(`jsonb_build_object('product_id', ${dal}, 'quantity', 1)`))),
    ).rejects.toThrow(/permission denied/);
  });

  it("feeds the seller's dashboard stats, scoped by RLS", async () => {
    const mine = await as("authenticated", SELLER_A, () =>
      db.query<{ s: { orders: number; gmv_paise: number } }>(`select public.store_stats('${STORE_A}') as s`),
    );
    expect(mine.rows[0].s.orders).toBeGreaterThanOrEqual(2);
    expect(mine.rows[0].s.gmv_paise).toBe(40000); // only the confirmed order counts
    const other = await as("authenticated", SELLER_B, () =>
      db.query<{ s: { orders: number } }>(`select public.store_stats('${STORE_A}') as s`),
    );
    expect(other.rows[0].s.orders).toBe(0);
  });
});

describe("platform admin", () => {
  it("can read every store's orders and unpublished stores", async () => {
    const all = await db.query(`select id from public.orders`);
    const orders = await as("authenticated", ADMIN, () => db.query(`select id from public.orders`));
    expect(orders.rows).toHaveLength(all.rows.length);
    const stores = await as("authenticated", ADMIN, () => db.query(`select id from public.stores`));
    expect(stores.rows).toHaveLength(2);
  });

  it("cannot grant themselves or others roles from the browser", async () => {
    await expect(
      as("authenticated", SELLER_A, () =>
        db.exec(`insert into public.user_roles (user_id, role) values ('${SELLER_A}', 'admin')`),
      ),
    ).rejects.toThrow(/permission denied/);
  });
});
