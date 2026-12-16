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
const ORDER_A = "00000000-0000-4000-8000-0000000000d1";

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

  it("cannot write order status or amounts directly (V5)", async () => {
    await expect(
      as("authenticated", SELLER_A, () => db.exec(`update public.orders set status = 'confirmed'`)),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as("authenticated", SELLER_A, () => db.exec(`update public.orders set subtotal_paise = 1`)),
    ).rejects.toThrow(/permission denied/);
  });

  it("move orders forward through set_order_status()", async () => {
    await as("authenticated", SELLER_A, () => db.exec(`select public.set_order_status('${ORDER_A}', 'confirmed')`));
    const r = await db.query<{ status: string }>(`select status from public.orders where id = '${ORDER_A}'`);
    expect(r.rows[0].status).toBe("confirmed");
    const h = await db.query<{ to_status: string; actor_id: string }>(
      `select to_status, actor_id from public.order_status_history where order_id = '${ORDER_A}'`,
    );
    expect(h.rows).toEqual([{ to_status: "confirmed", actor_id: SELLER_A }]);
  });

  it("cannot change another seller's order", async () => {
    await expect(
      as("authenticated", SELLER_B, () => db.exec(`select public.set_order_status('${ORDER_A}', 'cancelled')`)),
    ).rejects.toThrow(/order_not_found/);
    const r = await db.query<{ status: string }>(`select status from public.orders where id = '${ORDER_A}'`);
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

describe("store memberships (Stage 3)", () => {
  const STAFF = "00000000-0000-4000-8000-000000000003";

  beforeAll(async () => {
    await db.exec(`
      insert into auth.users (id, email) values ('${STAFF}', 'staff@test.local');
      insert into public.store_members (store_id, user_id, role) values ('${STORE_A}', '${STAFF}', 'staff');
    `);
  });

  it("gives every existing and new store an owner member", async () => {
    const r = await db.query<{ n: number }>(
      `select count(*)::int as n from public.stores s
       where not exists (select 1 from public.store_members m where m.store_id = s.id and m.role = 'owner')`,
    );
    expect(r.rows[0].n).toBe(0);
  });

  it("lets staff see the store's orders but not edit the store", async () => {
    const orders = await as("authenticated", STAFF, () => db.query(`select id from public.orders`));
    expect(orders.rows.length).toBeGreaterThan(0);
    await as("authenticated", STAFF, () =>
      db.exec(`update public.stores set name = 'Staff Rename' where id = '${STORE_A}'`),
    );
    const s = await db.query<{ name: string }>(`select name from public.stores where id = '${STORE_A}'`);
    expect(s.rows[0].name).not.toBe("Staff Rename");
  });

  it("does not let members add themselves or change roles directly", async () => {
    await expect(
      as("authenticated", SELLER_B, () =>
        db.exec(
          `insert into public.store_members (store_id, user_id, role) values ('${STORE_A}', '${SELLER_B}', 'owner')`,
        ),
      ),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as("authenticated", STAFF, () =>
        db.exec(`update public.store_members set role = 'owner' where user_id = '${STAFF}'`),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it("lets only owners change roles, and keeps the last owner", async () => {
    await expect(
      as("authenticated", STAFF, () =>
        db.exec(`select public.set_store_member_role('${STORE_A}', '${STAFF}', 'owner')`),
      ),
    ).rejects.toThrow(/forbidden/);
    await as("authenticated", SELLER_A, () =>
      db.exec(`select public.set_store_member_role('${STORE_A}', '${STAFF}', 'manager')`),
    );
    await expect(
      as("authenticated", SELLER_A, () =>
        db.exec(`select public.set_store_member_role('${STORE_A}', '${SELLER_A}', 'staff')`),
      ),
    ).rejects.toThrow(/last_owner/);
    await expect(
      as("authenticated", SELLER_A, () => db.exec(`select public.remove_store_member('${STORE_A}', '${SELLER_A}')`)),
    ).rejects.toThrow(/last_owner/);
    const audit = await as("authenticated", SELLER_A, () =>
      db.query<{ action: string }>(`select action from public.audit_logs where action like 'member.%'`),
    );
    expect(audit.rows.map((r) => r.action)).toEqual(["member.role_change"]);
  });

  it("lets a manager edit the store and a member leave", async () => {
    await as("authenticated", STAFF, () =>
      db.exec(`update public.stores set tagline = 'Edited by manager' where id = '${STORE_A}'`),
    );
    const s = await db.query<{ tagline: string }>(`select tagline from public.stores where id = '${STORE_A}'`);
    expect(s.rows[0].tagline).toBe("Edited by manager");
    await as("authenticated", STAFF, () => db.exec(`select public.remove_store_member('${STORE_A}', '${STAFF}')`));
    const orders = await as("authenticated", STAFF, () => db.query(`select id from public.orders`));
    expect(orders.rows).toHaveLength(0);
  });

  it("keeps the audit log readable by owners only and closed to writes", async () => {
    const other = await as("authenticated", SELLER_B, () => db.query(`select id from public.audit_logs`));
    expect(other.rows).toHaveLength(0);
    await expect(
      as("authenticated", SELLER_A, () =>
        db.exec(`insert into public.audit_logs (action, target_type) values ('fake', 'x')`),
      ),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as("authenticated", SELLER_A, () => db.exec(`select public.audit('fake', 'x', null)`)),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("public reads (V7) and soft delete (V6)", () => {
  it("does not show owner_id to anonymous visitors", async () => {
    await expect(as("anon", null, () => db.query(`select owner_id from public.stores`))).rejects.toThrow(
      /permission denied/,
    );
    const r = await as("anon", null, () => db.query<{ handle: string }>(`select id, handle, name from public.stores`));
    expect(r.rows.map((x) => x.handle)).toEqual(["ridaskitchen"]);
  });

  it("hides soft-deleted products from buyers and checkout", async () => {
    const id = (await db.query<{ id: string }>(`select id from public.products where slug = 'paneer-butter-masala'`))
      .rows[0].id;
    await as("authenticated", SELLER_A, () =>
      db.exec(`update public.products set deleted_at = now() where id = '${id}'`),
    );
    const visible = await as("anon", null, () => db.query(`select id from public.products where id = '${id}'`));
    expect(visible.rows).toHaveLength(0);
    await expect(
      as("service_role", null, () =>
        db.query(`select public.place_order('ridaskitchen',
          jsonb_build_array(jsonb_build_object('product_id', '${id}', 'quantity', 1)),
          jsonb_build_object('name', 'Ravi', 'phone_e164', '+919822222222'))`),
      ),
    ).rejects.toThrow(/product_unavailable/);
    await expect(
      as("authenticated", SELLER_A, () => db.exec(`delete from public.products where id = '${id}'`)),
    ).rejects.toThrow(/permission denied/);
  });

  it("never hard-deletes stores; owners soft-delete and free the handle", async () => {
    const STORE_TMP = "00000000-0000-4000-8000-0000000000a9";
    await db.exec(`insert into public.stores (id, owner_id, handle, name, category, city, whatsapp_e164)
                   values ('${STORE_TMP}', '${SELLER_B}', 'closing-shop', 'Closing Shop', 'other', 'Pune', '+919000000002')`);
    await expect(
      as("authenticated", SELLER_B, () => db.exec(`delete from public.stores where id = '${STORE_TMP}'`)),
    ).rejects.toThrow(/permission denied/);
    await expect(
      as("authenticated", SELLER_A, () => db.exec(`select public.soft_delete_store('${STORE_TMP}')`)),
    ).rejects.toThrow(/store_not_found/);
    await as("authenticated", SELLER_B, () => db.exec(`select public.soft_delete_store('${STORE_TMP}')`));
    const row = await db.query<{ handle: string; deleted: boolean }>(
      `select handle, deleted_at is not null as deleted from public.stores where id = '${STORE_TMP}'`,
    );
    expect(row.rows[0].deleted).toBe(true);
    expect(row.rows[0].handle).toMatch(/^deleted-/);
    const anon = await as("anon", null, () => db.query(`select id from public.stores where id = '${STORE_TMP}'`));
    expect(anon.rows).toHaveLength(0);
    const owner = await as("authenticated", SELLER_B, () =>
      db.query(`select id from public.stores where id = '${STORE_TMP}'`),
    );
    expect(owner.rows).toHaveLength(0);
    const redirects = await db.query(`select * from public.handle_redirects where store_id = '${STORE_TMP}'`);
    expect(redirects.rows).toHaveLength(0);
  });

  it("keeps old handles working after a rename", async () => {
    await as("authenticated", SELLER_A, () =>
      db.exec(`update public.stores set handle = 'ridas-kitchen' where id = '${STORE_A}'`),
    );
    const r = await as("anon", null, () =>
      db.query<{ store_id: string }>(`select store_id from public.handle_redirects where old_handle = 'ridaskitchen'`),
    );
    expect(r.rows[0].store_id).toBe(STORE_A);
    await as("authenticated", SELLER_A, () =>
      db.exec(`update public.stores set handle = 'ridaskitchen' where id = '${STORE_A}'`),
    );
    const back = await db.query(`select * from public.handle_redirects where old_handle = 'ridaskitchen'`);
    expect(back.rows).toHaveLength(0);
  });
});

describe("payments direct to seller (V1) and order rules (V5, V10)", () => {
  const dal = `(select id from public.products where slug = 'dal-makhani')`;
  const order = (phone: string, name = "Ravi", method = "null") => `
    select public.place_order('ridaskitchen',
      jsonb_build_array(jsonb_build_object('product_id', ${dal}, 'quantity', 1)),
      jsonb_build_object('name', '${name}', 'phone_e164', '${phone}', 'area', 'Baner'),
      null, 'whatsapp', ${method}) as r`;

  it("defaults to cash on delivery when the store has no UPI ID", async () => {
    const r = await as("service_role", null, () =>
      db.query<{ r: { payment_method: string; upi_vpa: string | null } }>(order("+919833333333")),
    );
    expect(r.rows[0].r.payment_method).toBe("cod");
    expect(r.rows[0].r.upi_vpa).toBeNull();
    await expect(
      as("service_role", null, () => db.query(order("+919833333333", "Ravi", "'upi_direct'"))),
    ).rejects.toThrow(/payment_method_unavailable/);
    await expect(as("service_role", null, () => db.query(order("+919833333333", "Ravi", "'gateway'")))).rejects.toThrow(
      /payment_method_unavailable/,
    );
  });

  it("lets managers set a UPI ID, and checkout then uses it", async () => {
    await expect(
      as("authenticated", SELLER_B, () =>
        db.exec(
          `insert into public.store_settings (store_id, upi_vpa, accepts_upi) values ('${STORE_A}', 'x@okaxis', true)`,
        ),
      ),
    ).rejects.toThrow(/row-level security/);
    await expect(
      as("authenticated", SELLER_A, () =>
        db.exec(`insert into public.store_settings (store_id, accepts_upi) values ('${STORE_A}', true)`),
      ),
    ).rejects.toThrow(/check constraint/);
    await as("authenticated", SELLER_A, () =>
      db.exec(
        `insert into public.store_settings (store_id, upi_vpa, accepts_upi) values ('${STORE_A}', 'rida@okaxis', true)`,
      ),
    );
    const r = await as("service_role", null, () =>
      db.query<{ r: { payment_method: string; upi_vpa: string } }>(order("+919833333333")),
    );
    expect(r.rows[0].r).toMatchObject({ payment_method: "upi_direct", upi_vpa: "rida@okaxis" });
  });

  it("does not let a repeat phone number rename an existing customer (V10)", async () => {
    await as("service_role", null, () => db.query(order("+919833333333", "Someone Else")));
    const c = await db.query<{ name: string; area: string }>(
      `select name, area from public.customers where phone_e164 = '+919833333333'`,
    );
    expect(c.rows[0]).toEqual({ name: "Ravi", area: "Baner" });
  });

  it("refuses invalid transitions and returns stock on cancel", async () => {
    await db.exec(`update public.products set stock = 5 where slug = 'dal-makhani'`);
    const r = await as("service_role", null, () => db.query<{ r: { order_id: string } }>(order("+919844444444")));
    const id = r.rows[0].r.order_id;
    expect(
      (await db.query<{ stock: number }>(`select stock from public.products where slug = 'dal-makhani'`)).rows[0].stock,
    ).toBe(4);
    await expect(
      as("authenticated", SELLER_A, () => db.exec(`select public.set_order_status('${id}', 'fulfilled')`)),
    ).rejects.toThrow(/invalid_transition/);
    await expect(
      as("authenticated", SELLER_A, () => db.exec(`select public.set_order_status('${id}', 'paid')`)),
    ).rejects.toThrow(/invalid_transition/);
    await as("authenticated", SELLER_A, () => db.exec(`select public.set_order_status('${id}', 'cancelled')`));
    expect(
      (await db.query<{ stock: number }>(`select stock from public.products where slug = 'dal-makhani'`)).rows[0].stock,
    ).toBe(5);
    await expect(
      as("authenticated", SELLER_A, () => db.exec(`select public.mark_order_paid('${id}')`)),
    ).rejects.toThrow(/invalid_transition/);
    await db.exec(`update public.products set stock = null where slug = 'dal-makhani'`);
  });

  it("lets members mark UPI/COD orders paid, with an audit row", async () => {
    const r = await as("service_role", null, () => db.query<{ r: { order_id: string } }>(order("+919855555555")));
    const id = r.rows[0].r.order_id;
    await expect(
      as("authenticated", SELLER_B, () => db.exec(`select public.mark_order_paid('${id}')`)),
    ).rejects.toThrow(/order_not_found/);
    await as("authenticated", SELLER_A, () => db.exec(`select public.mark_order_paid('${id}', 'got it on GPay')`));
    const o = await db.query<{ payment_status: string }>(`select payment_status from public.orders where id = '${id}'`);
    expect(o.rows[0].payment_status).toBe("paid");
    const a = await as("authenticated", SELLER_A, () =>
      db.query<{ actor_id: string }>(
        `select actor_id from public.audit_logs where action = 'order.mark_paid' and target_id = '${id}'`,
      ),
    );
    expect(a.rows).toEqual([{ actor_id: SELLER_A }]);
  });
});

describe("gateway webhooks (V2, V3)", () => {
  const ref = "plink_test_1";

  beforeAll(async () => {
    await db.exec(`insert into public.payments (order_id, provider, provider_ref, amount_paise)
                   values ('${ORDER_A}', 'razorpay', '${ref}', 40000)`);
  });

  it("is service-role only", async () => {
    await expect(
      as("authenticated", SELLER_A, () =>
        db.query(`select public.apply_gateway_payment('razorpay', '${ref}', 'paid', 40000)`),
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it("refuses a paid event whose amount does not match", async () => {
    await expect(
      as("service_role", null, () =>
        db.query(`select public.apply_gateway_payment('razorpay', '${ref}', 'paid', 100)`),
      ),
    ).rejects.toThrow(/amount_mismatch/);
    const o = await db.query<{ payment_status: string }>(
      `select payment_status from public.orders where id = '${ORDER_A}'`,
    );
    expect(o.rows[0].payment_status).toBe("unpaid");
  });

  it("marks the order paid once, and ignores unknown links", async () => {
    for (let i = 0; i < 2; i++) {
      const r = await as("service_role", null, () =>
        db.query<{ id: string }>(`select public.apply_gateway_payment('razorpay', '${ref}', 'paid', 40000) as id`),
      );
      expect(r.rows[0].id).toBe(ORDER_A);
    }
    const o = await db.query<{ payment_status: string; payment_method: string }>(
      `select payment_status, payment_method from public.orders where id = '${ORDER_A}'`,
    );
    expect(o.rows[0]).toEqual({ payment_status: "paid", payment_method: "gateway" });
    const a = await db.query(`select id from public.audit_logs where action = 'order.gateway_paid'`);
    expect(a.rows).toHaveLength(1);
    const unknown = await as("service_role", null, () =>
      db.query<{ id: string | null }>(`select public.apply_gateway_payment('razorpay', 'nope', 'paid', 1) as id`),
    );
    expect(unknown.rows[0].id).toBeNull();
  });
});

describe("rate limits and idempotency keys (V4)", () => {
  it("allows up to the limit per window, then refuses", async () => {
    const hit = () =>
      as("service_role", null, () =>
        db.query<{ ok: boolean }>(`select public.rate_limit_hit('checkout:test', 2, 60) as ok`),
      );
    expect((await hit()).rows[0].ok).toBe(true);
    expect((await hit()).rows[0].ok).toBe(true);
    expect((await hit()).rows[0].ok).toBe(false);
  });

  it("keeps rate limits, idempotency keys and the outbox away from browsers", async () => {
    for (const t of ["rate_limits", "idempotency_keys", "domain_events", "platform_settings"]) {
      for (const role of ["anon", "authenticated"] as const) {
        const r = await as(role, SELLER_A, () => db.query(`select * from public.${t}`)).catch((e: Error) => e);
        if (r instanceof Error) expect(r.message, `${role} ${t}`).toMatch(/permission denied/);
        else expect(r.rows, `${role} ${t}`).toHaveLength(0);
      }
    }
    await expect(as("anon", null, () => db.query(`select public.rate_limit_hit('x', 1, 60)`))).rejects.toThrow(
      /permission denied/,
    );
  });

  it("purges expired rate-limit windows and idempotency keys, and nothing newer", async () => {
    await db.exec(`
      insert into public.rate_limits (key, window_start, hits) values
        ('purge:old', now() - interval '2 days', 1), ('purge:new', now(), 1);
      insert into public.idempotency_keys (scope, key, request_hash, created_at) values
        ('purge', 'old-key-1', 'h', now() - interval '25 hours'), ('purge', 'new-key-1', 'h', now());
    `);
    const r = await as("service_role", null, () =>
      db.query<{ n: { rate_limits: number; idempotency_keys: number } }>(
        `select public.purge_expired_platform_rows() as n`,
      ),
    );
    expect(r.rows[0].n).toEqual({ rate_limits: 1, idempotency_keys: 1 });
    const left = await db.query<{ key: string }>(
      `select key from public.rate_limits where key like 'purge:%'
       union all select key from public.idempotency_keys where scope = 'purge' order by 1`,
    );
    expect(left.rows.map((x) => x.key)).toEqual(["new-key-1", "purge:new"]);
    await expect(as("anon", null, () => db.query(`select public.purge_expired_platform_rows()`))).rejects.toThrow(
      /permission denied/,
    );
  });
});
