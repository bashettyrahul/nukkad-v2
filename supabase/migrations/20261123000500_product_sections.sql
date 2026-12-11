-- Optional shelf/section a product sits under on the storefront ("Cakes", "Earrings").
-- Free text per store so sellers can name sections in their own words.
-- Covered by the existing products RLS policies and table-level grants.
alter table public.products
  add column section text check (section is null or char_length(section) between 1 and 40);
