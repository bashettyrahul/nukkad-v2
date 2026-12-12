/**
 * Database types.
 * Hand-written to match supabase/migrations for the first commit.
 * Once a Supabase project is linked, REPLACE this file with generated types:
 *   npm run db:types
 */
export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

type Timestamps = { created_at: string; updated_at: string };

export type OrderStatus = "pending" | "confirmed" | "paid" | "fulfilled" | "cancelled";
export type OrderChannel = "whatsapp" | "web";
export type PaymentStatus = "created" | "paid" | "failed" | "refunded";
export type StoreRole = "staff" | "manager" | "owner";
export type PaymentMethod = "upi_direct" | "cod" | "manual" | "gateway";
export type OrderPaymentStatus = "unpaid" | "pending" | "paid" | "refunded";

type StoreRow = Timestamps & {
  id: string;
  owner_id: string;
  handle: string;
  name: string;
  tagline: string | null;
  story: string | null;
  category: string;
  city: string;
  whatsapp_e164: string;
  logo_path: string | null;
  theme: number;
  is_published: boolean;
  is_accepting_orders: boolean;
  deleted_at: string | null;
  published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  is_indexable: boolean;
};

type ProductRow = Timestamps & {
  id: string;
  store_id: string;
  slug: string;
  name: string;
  description: string | null;
  price_paise: number;
  compare_at_paise: number | null;
  currency: string;
  image_paths: string[];
  is_visible: boolean;
  stock: number | null;
  position: number;
  section: string | null;
  deleted_at: string | null;
};

type CustomerRow = Timestamps & {
  id: string;
  store_id: string;
  name: string;
  phone_e164: string;
  area: string | null;
  city: string | null;
  whatsapp_opt_in_at: string | null;
  marketing_opt_in_at: string | null;
  deleted_at: string | null;
};

type OrderRow = Timestamps & {
  id: string;
  short_code: string;
  store_id: string;
  customer_id: string;
  status: OrderStatus;
  channel: OrderChannel;
  subtotal_paise: number;
  delivery_paise: number;
  total_paise: number;
  currency: string;
  buyer_note: string | null;
  payment_method: PaymentMethod;
  payment_status: OrderPaymentStatus;
};

type OrderItemRow = {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  unit_price_paise: number;
  quantity: number;
  line_total_paise: number;
};

type PaymentRow = Timestamps & {
  id: string;
  order_id: string;
  provider: "razorpay" | "cashfree" | "manual";
  provider_ref: string;
  amount_paise: number;
  status: PaymentStatus;
  payment_url: string | null;
};

type Table<Row, Insert, Rels = []> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Insert>;
  Relationships: Rels;
};

export type Database = {
  public: {
    Tables: {
      profiles: Table<
        Timestamps & { id: string; full_name: string | null; phone_e164: string | null; avatar_path: string | null },
        { id: string; full_name?: string | null; phone_e164?: string | null; avatar_path?: string | null }
      >;
      user_roles: Table<
        { user_id: string; role: "admin" | "support"; granted_at: string },
        { user_id: string; role: "admin" | "support" }
      >;
      stores: Table<
        StoreRow,
        Omit<
          StoreRow,
          | "id"
          | "created_at"
          | "updated_at"
          | "tagline"
          | "story"
          | "logo_path"
          | "theme"
          | "is_published"
          | "is_accepting_orders"
          | "deleted_at"
          | "published_at"
          | "seo_title"
          | "seo_description"
          | "is_indexable"
        > &
          Partial<
            Pick<
              StoreRow,
              | "id"
              | "tagline"
              | "story"
              | "logo_path"
              | "theme"
              | "is_published"
              | "is_accepting_orders"
              | "seo_title"
              | "seo_description"
            >
          >
      >;
      products: Table<
        ProductRow,
        Pick<ProductRow, "store_id" | "slug" | "name" | "price_paise"> &
          Partial<Omit<ProductRow, "store_id" | "slug" | "name" | "price_paise" | "created_at" | "updated_at">>,
        [
          {
            foreignKeyName: "products_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ]
      >;
      customers: Table<CustomerRow, Pick<CustomerRow, "store_id" | "name" | "phone_e164"> & Partial<CustomerRow>>;
      orders: Table<
        OrderRow,
        Pick<OrderRow, "store_id" | "customer_id" | "subtotal_paise"> & Partial<Omit<OrderRow, "total_paise">>,
        [
          {
            foreignKeyName: "orders_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "orders_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ]
      >;
      order_items: Table<
        OrderItemRow,
        Omit<OrderItemRow, "id" | "line_total_paise">,
        [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ]
      >;
      payments: Table<
        PaymentRow,
        Pick<PaymentRow, "order_id" | "provider" | "provider_ref" | "amount_paise"> & Partial<PaymentRow>,
        [
          {
            foreignKeyName: "payments_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ]
      >;
      payment_events: Table<
        {
          id: number;
          provider: string;
          event_id: string;
          event_type: string;
          payload: Json;
          received_at: string;
          processed_at: string | null;
          error: string | null;
        },
        {
          provider: string;
          event_id: string;
          event_type: string;
          payload: Json;
          processed_at?: string | null;
          error?: string | null;
        }
      >;
      store_members: Table<
        { store_id: string; user_id: string; role: StoreRole; invited_by: string | null; created_at: string },
        { store_id: string; user_id: string; role: StoreRole; invited_by?: string | null },
        [
          {
            foreignKeyName: "store_members_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ]
      >;
      store_settings: Table<
        { store_id: string; upi_vpa: string | null; accepts_cod: boolean; accepts_upi: boolean; updated_at: string },
        { store_id: string; upi_vpa?: string | null; accepts_cod?: boolean; accepts_upi?: boolean }
      >;
      order_status_history: Table<
        {
          id: number;
          order_id: string;
          from_status: OrderStatus | null;
          to_status: OrderStatus;
          actor_id: string | null;
          note: string | null;
          created_at: string;
        },
        never,
        [
          {
            foreignKeyName: "order_status_history_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ]
      >;
      audit_logs: Table<
        {
          id: number;
          actor_id: string | null;
          store_id: string | null;
          action: string;
          target_type: string;
          target_id: string | null;
          detail: Json;
          created_at: string;
        },
        never
      >;
      handle_redirects: Table<{ old_handle: string; store_id: string; created_at: string }, never>;
      idempotency_keys: Table<
        { scope: string; key: string; request_hash: string; response: Json | null; created_at: string },
        { scope: string; key: string; request_hash: string; response?: Json | null }
      >;
    };
    Views: Record<never, never>;
    Functions: {
      place_order: {
        Args: {
          p_store_handle: string;
          p_items: Json;
          p_buyer: Json;
          p_note?: string | null;
          p_channel?: OrderChannel;
          p_payment_method?: PaymentMethod | null;
        };
        Returns: Json;
      };
      is_store_member: { Args: { p_store_id: string; p_min_role?: StoreRole }; Returns: boolean };
      set_order_status: {
        Args: { p_order_id: string; p_to: OrderStatus; p_note?: string | null };
        Returns: undefined;
      };
      mark_order_paid: { Args: { p_order_id: string; p_note?: string | null }; Returns: undefined };
      soft_delete_store: { Args: { p_store_id: string }; Returns: undefined };
      set_store_member_role: {
        Args: { p_store_id: string; p_user_id: string; p_role: StoreRole };
        Returns: undefined;
      };
      remove_store_member: { Args: { p_store_id: string; p_user_id: string }; Returns: undefined };
      apply_gateway_payment: {
        Args: { p_provider: string; p_provider_ref: string; p_kind: "paid" | "failed"; p_amount_paise: number | null };
        Returns: string | null;
      };
      rate_limit_hit: { Args: { p_key: string; p_max: number; p_window_seconds: number }; Returns: boolean };
      store_stats: { Args: { p_store_id: string; p_since?: string }; Returns: Json };
      is_admin: { Args: Record<never, never>; Returns: boolean };
      owns_store: { Args: { p_store_id: string }; Returns: boolean };
    };
    Enums: {
      app_role: "admin" | "support";
      order_status: OrderStatus;
      order_channel: OrderChannel;
      payment_status: PaymentStatus;
      store_role: StoreRole;
      payment_method: PaymentMethod;
      order_payment_status: OrderPaymentStatus;
    };
    CompositeTypes: Record<never, never>;
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
