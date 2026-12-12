# ER diagram

Live and draft tables (see `DATABASE_SCHEMA.md` for status). Planned Stage 4+ tables are listed at the end.

```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : has
  AUTH_USERS ||--o{ USER_ROLES : "platform role"
  AUTH_USERS ||--o{ STORE_MEMBERS : "member of"
  STORES ||--o{ STORE_MEMBERS : has
  STORES ||--|| STORE_SETTINGS : has
  STORES ||--o{ HANDLE_REDIRECTS : "old handles"
  STORES ||--o{ PRODUCTS : sells
  STORES ||--o{ MEDIA_ASSETS : owns
  MEDIA_ASSETS ||--o{ MEDIA_VARIANTS : "sizes"
  STORES ||--o{ CUSTOMERS : has
  CUSTOMERS ||--o{ ORDERS : places
  STORES ||--o{ ORDERS : receives
  ORDERS ||--o{ ORDER_ITEMS : contains
  PRODUCTS |o--o{ ORDER_ITEMS : "snapshot of"
  ORDERS ||--o{ ORDER_STATUS_HISTORY : logs
  ORDERS ||--o{ PAYMENTS : "paid by (flow A)"
  PAYMENTS }o..o{ PAYMENT_EVENTS : "updated by"
  STORES ||--|| STORE_SUBSCRIPTIONS : "subscribes (flow B)"
  PLANS ||--o{ STORE_SUBSCRIPTIONS : chosen
  PLANS ||--o{ PLAN_PRICES : priced
  PLANS ||--o{ PLAN_FEATURES : grants
  FEATURES ||--o{ PLAN_FEATURES : "limit of"
  STORES ||--o{ USAGE_COUNTERS : meters
  STORE_SUBSCRIPTIONS }o..o{ SUBSCRIPTION_EVENTS : "updated by"
  STORES ||--o{ AUDIT_LOGS : "actions on"

  STORES {
    uuid id PK
    uuid owner_id FK
    text handle UK
    bool is_published
    timestamptz deleted_at
  }
  STORE_MEMBERS {
    uuid store_id PK
    uuid user_id PK
    store_role role
  }
  PRODUCTS {
    uuid id PK
    uuid store_id FK
    text slug
    int price_paise
    int stock
  }
  ORDERS {
    uuid id PK
    uuid store_id FK
    uuid customer_id FK
    order_status status
    payment_method payment_method
    payment_status payment_status
    int total_paise
  }
  PLAN_FEATURES {
    uuid plan_id PK
    text feature_key PK
    bigint limit_value
  }
  STORE_SUBSCRIPTIONS {
    uuid store_id PK
    uuid plan_id FK
    subscription_status status
    timestamptz current_period_end
    timestamptz grace_until
  }
```

Planned later: `store_locations`, `business_categories`, `product_categories`, `product_category_links`,
`product_variants`, `inventory_movements`, `product_images`, `customer_addresses`, `refunds`, `invoices`,
`notifications`, `push_devices`, `support_tickets`, `promotions`, `store_coupons`, `reviews`.

Once Stage 3 migrations are applied this file is regenerated from the database so it cannot drift.
