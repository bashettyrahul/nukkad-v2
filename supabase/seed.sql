-- Local development seed (runs on `supabase db reset`). Never run in production.
-- Demo login: demo@nukkad.local (use the magic link from Inbucket at http://localhost:54324)

insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at)
values (
  '00000000-0000-4000-8000-000000000001',
  '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'demo@nukkad.local',
  '{"full_name": "Rida Shaikh"}', now(), now(), now()
) on conflict (id) do nothing;

insert into public.stores (id, owner_id, handle, name, tagline, category, city, whatsapp_e164, theme)
values (
  '00000000-0000-4000-8000-0000000000a1',
  '00000000-0000-4000-8000-000000000001',
  'ridaskitchen', 'Rida''s Kitchen',
  'Homemade tiffins and weekend specials, no preservatives',
  'home-food', 'Pune', '+919123456780', 1
) on conflict (id) do nothing;

insert into public.products (store_id, slug, name, description, price_paise, position) values
  ('00000000-0000-4000-8000-0000000000a1', 'dal-makhani', 'Dal Makhani',
   'Slow-cooked overnight dal with home-ground masalas.', 18000, 1),
  ('00000000-0000-4000-8000-0000000000a1', 'paneer-butter-masala', 'Paneer Butter Masala',
   'Tomato-cream gravy with fresh paneer.', 20000, 2),
  ('00000000-0000-4000-8000-0000000000a1', 'veg-thali', 'Veg Thali',
   'Two sabzis, dal, rice, four rotis and salad.', 15000, 3)
on conflict (store_id, slug) do nothing;
