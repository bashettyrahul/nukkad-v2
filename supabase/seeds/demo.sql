-- Demo catalogue for local development and sales demos (runs after seed.sql on `supabase db reset`).
-- Never run in production. Kept separate from seed.sql so the RLS test fixtures stay small and stable.
-- Store names and items are modelled on the sample shops at thenukkad.store; every phone number
-- below is a placeholder (+91 90000 000xx), not the real seller's.

-- Rida's Kitchen (from seed.sql): put the original items into sections and add more.
update public.products set section = 'Curries' where store_id = '00000000-0000-4000-8000-0000000000a1' and slug = 'dal-makhani';
update public.products set section = 'Curries' where store_id = '00000000-0000-4000-8000-0000000000a1' and slug = 'paneer-butter-masala';
update public.products set section = 'Daily Tiffin' where store_id = '00000000-0000-4000-8000-0000000000a1' and slug = 'veg-thali';
insert into public.products (store_id, slug, name, description, price_paise, compare_at_paise, stock, section, position) values
  ('00000000-0000-4000-8000-0000000000a1', 'mini-thali', 'Mini thali', 'Dal, one sabzi, rice and two rotis.', 11000, null, null, 'Daily Tiffin', 4),
  ('00000000-0000-4000-8000-0000000000a1', 'monthly-tiffin-22-days', 'Monthly tiffin (22 days)', 'Veg thali every weekday lunch.', 299900, 330000, null, 'Daily Tiffin', 5),
  ('00000000-0000-4000-8000-0000000000a1', 'chole-masala', 'Chole masala', 'Punjabi chole, slow cooked.', 16000, null, null, 'Curries', 6),
  ('00000000-0000-4000-8000-0000000000a1', 'rajma', 'Rajma', 'Kashmiri rajma, homestyle.', 16000, null, null, 'Curries', 7),
  ('00000000-0000-4000-8000-0000000000a1', 'kadhi-pakoda', 'Kadhi pakoda', 'Tangy kadhi with soft pakodas.', 14000, null, null, 'Curries', 8),
  ('00000000-0000-4000-8000-0000000000a1', 'veg-biryani', 'Veg biryani', 'Dum biryani with raita.', 19000, null, null, 'Rice', 9),
  ('00000000-0000-4000-8000-0000000000a1', 'jeera-rice', 'Jeera rice', null, 9000, null, null, 'Rice', 10),
  ('00000000-0000-4000-8000-0000000000a1', 'butter-roti-4', 'Butter roti (4)', 'Soft phulkas with butter.', 6000, null, null, 'Breads', 11),
  ('00000000-0000-4000-8000-0000000000a1', 'aloo-paratha-2', 'Aloo paratha (2)', 'With curd and pickle.', 12000, null, null, 'Breads', 12),
  ('00000000-0000-4000-8000-0000000000a1', 'gulab-jamun-4', 'Gulab jamun (4)', 'Soft, homemade.', 8000, null, null, 'Sweets', 13),
  ('00000000-0000-4000-8000-0000000000a1', 'gajar-halwa-250-g', 'Gajar halwa (250 g)', 'Weekend special, winter only.', 15000, null, 0, 'Sweets', 14)
on conflict (store_id, slug) do nothing;

-- Home Bakery (25 items)
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at)
values ('00000000-0000-4000-8000-0000000000b2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  'homebakery@demo.nukkad.local', '{"full_name": "Home Bakery (demo)"}', now(), now(), now())
on conflict (id) do nothing;
insert into public.stores (id, owner_id, handle, name, tagline, category, city, whatsapp_e164, theme)
values ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-4000-8000-0000000000b2', 'homebakery', 'Home Bakery',
  'Homemade cakes, cheesecakes and desserts, baked fresh to order', 'bakery', 'Mira Bhayandar', '+919000000002', 0)
on conflict (id) do nothing;
insert into public.products (store_id, slug, name, description, price_paise, compare_at_paise, stock, section, position) values
  ('00000000-0000-4000-8000-0000000000a2', 'chocolate-cake', 'Chocolate cake', 'Moist homemade chocolate sponge with rich ganache. 1 slice.', 12000, null, null, 'Cakes', 1),
  ('00000000-0000-4000-8000-0000000000a2', 'milk-chocolate-cake', 'Milk chocolate cake', 'Soft milk chocolate cake, mini size.', 5000, null, null, 'Cakes', 2),
  ('00000000-0000-4000-8000-0000000000a2', 'strawberry-cake', 'Strawberry cake', 'Fresh cream with real strawberry compote.', 15000, null, null, 'Cakes', 3),
  ('00000000-0000-4000-8000-0000000000a2', 'milk-dark-chocolate-cake', 'Milk & dark chocolate cake', 'Two layers of chocolate for chocolate lovers.', 15000, 18000, null, 'Cakes', 4),
  ('00000000-0000-4000-8000-0000000000a2', 'blueberry-cake', 'Blueberry cake', 'Vanilla sponge with blueberry cream.', 14000, null, null, 'Cakes', 5),
  ('00000000-0000-4000-8000-0000000000a2', 'mousse-cake', 'Mousse cake', 'Light chocolate mousse on a cocoa base.', 9000, null, null, 'Cakes', 6),
  ('00000000-0000-4000-8000-0000000000a2', 'red-velvet-cake', 'Red velvet cake', 'Classic red velvet with cream cheese frosting.', 16000, null, null, 'Cakes', 7),
  ('00000000-0000-4000-8000-0000000000a2', 'pineapple-cake-kg', 'Pineapple cake (½ kg)', 'Eggless pineapple cake for birthdays. Order a day before.', 45000, 52000, null, 'Cakes', 8),
  ('00000000-0000-4000-8000-0000000000a2', 'strawberry-cheesecake', 'Strawberry cheesecake', 'Creamy baked cheesecake with strawberry topping.', 8000, null, null, 'Cheesecakes', 9),
  ('00000000-0000-4000-8000-0000000000a2', 'oreo-cheesecake', 'Oreo cheesecake', 'Oreo crumb base, Oreo cream filling.', 7000, null, null, 'Cheesecakes', 10),
  ('00000000-0000-4000-8000-0000000000a2', 'lotus-biscoff-cheesecake', 'Lotus Biscoff cheesecake', 'Biscoff base and Biscoff spread on top. Bestseller!', 8000, null, null, 'Cheesecakes', 11),
  ('00000000-0000-4000-8000-0000000000a2', 'blueberry-cheesecake', 'Blueberry cheesecake', 'New York style with blueberry compote.', 7000, null, null, 'Cheesecakes', 12),
  ('00000000-0000-4000-8000-0000000000a2', 'red-velvet-cheesecake', 'Red velvet cheesecake', 'Half red velvet, half cheesecake.', 12000, null, null, 'Cheesecakes', 13),
  ('00000000-0000-4000-8000-0000000000a2', 'mango-cheesecake', 'Mango cheesecake', 'Seasonal Alphonso mango cheesecake.', 11000, null, 0, 'Cheesecakes', 14),
  ('00000000-0000-4000-8000-0000000000a2', 'classic-tiramisu', 'Classic tiramisu', 'Coffee-soaked biscuits with mascarpone cream.', 15000, null, null, 'Tiramisu', 15),
  ('00000000-0000-4000-8000-0000000000a2', 'biscoff-tiramisu', 'Biscoff tiramisu', 'Our twist on tiramisu with Lotus Biscoff.', 13000, null, null, 'Tiramisu', 16),
  ('00000000-0000-4000-8000-0000000000a2', 'strawberry-tiramisu', 'Strawberry tiramisu', 'Strawberry and cream, no coffee.', 15000, null, null, 'Tiramisu', 17),
  ('00000000-0000-4000-8000-0000000000a2', 'sugar-free-brownie', 'Sugar-free brownie', 'Sweetened with dates. Fudgy and rich.', 9000, null, null, 'Brownies & Bites', 18),
  ('00000000-0000-4000-8000-0000000000a2', 'walnut-brownie', 'Walnut brownie', 'Classic fudgy brownie loaded with walnuts.', 8000, null, null, 'Brownies & Bites', 19),
  ('00000000-0000-4000-8000-0000000000a2', 'chocolate-bites', 'Chocolate bites', 'Bite-size chocolates. ₹30 per piece.', 3000, null, null, 'Brownies & Bites', 20),
  ('00000000-0000-4000-8000-0000000000a2', 'mix-dry-fruit-bites', 'Mix dry fruit bites', 'Box of 12 dry fruit bites. Great for gifting.', 24900, 29900, null, 'Brownies & Bites', 21),
  ('00000000-0000-4000-8000-0000000000a2', 'mix-dry-fruit-chocolate', 'Mix dry fruit chocolate', 'Dark chocolate bar with almonds, cashews and raisins.', 29900, null, null, 'Brownies & Bites', 22),
  ('00000000-0000-4000-8000-0000000000a2', 'choco-chip-cookies-6-pcs', 'Choco chip cookies (6 pcs)', 'Crunchy outside, chewy inside.', 12000, null, null, 'Brownies & Bites', 23),
  ('00000000-0000-4000-8000-0000000000a2', 'cold-coco', 'Cold coco', 'Thick chocolate milk. 7 g protein.', 7000, null, null, 'Drinks', 24),
  ('00000000-0000-4000-8000-0000000000a2', 'cold-coffee', 'Cold coffee', 'Creamy cold coffee with a scoop of ice cream.', 9000, null, null, 'Drinks', 25)
on conflict (store_id, slug) do nothing;

-- Lily Luxe Jewels (35 items)
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at)
values ('00000000-0000-4000-8000-0000000000b3', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  'lilyluxejewels@demo.nukkad.local', '{"full_name": "Lily Luxe (demo)"}', now(), now(), now())
on conflict (id) do nothing;
insert into public.stores (id, owner_id, handle, name, tagline, category, city, whatsapp_e164, theme)
values ('00000000-0000-4000-8000-0000000000a3', '00000000-0000-4000-8000-0000000000b3', 'lilyluxejewels', 'Lily Luxe Jewels',
  'Timeless, elegant, effortless. Anti-tarnish fashion jewellery', 'fashion', 'Mumbai', '+919000000003', 2)
on conflict (id) do nothing;
insert into public.products (store_id, slug, name, description, price_paise, compare_at_paise, stock, section, position) values
  ('00000000-0000-4000-8000-0000000000a3', 'mini-white-heart-chain', 'Mini white heart chain', 'Gold plated ✨ Anti-tarnish.', 25000, null, null, 'Chains', 1),
  ('00000000-0000-4000-8000-0000000000a3', 'crystal-bowknot-chain', 'Crystal bowknot chain', 'Gold plated ✨ Crystal bow pendant.', 35000, null, null, 'Chains', 2),
  ('00000000-0000-4000-8000-0000000000a3', 'green-halo-chain', 'Green halo chain', 'Gold plated ✨ Green stone with halo.', 30000, null, null, 'Chains', 3),
  ('00000000-0000-4000-8000-0000000000a3', 'pink-solitaire-chain', 'Pink solitaire chain', 'Gold plated ✨ Single pink stone.', 45000, null, null, 'Chains', 4),
  ('00000000-0000-4000-8000-0000000000a3', 'gold-clover-chain', 'Gold clover chain', 'Gold plated ✨ Four-leaf clover.', 40000, 45000, null, 'Chains', 5),
  ('00000000-0000-4000-8000-0000000000a3', 'double-layered-chain', 'Double layered chain', 'Gold plated ✨ Two delicate layers.', 40000, null, null, 'Chains', 6),
  ('00000000-0000-4000-8000-0000000000a3', 'rhinestone-tennis-necklace', 'Rhinestone tennis necklace', 'Gold plated ✨ Full rhinestone line.', 45000, null, null, 'Chains', 7),
  ('00000000-0000-4000-8000-0000000000a3', 'red-tulip-chain', 'Red tulip chain', 'Gold plated ✨ Enamel tulip.', 35000, null, null, 'Chains', 8),
  ('00000000-0000-4000-8000-0000000000a3', 'multicolour-heart-chain', 'Multicolour heart chain', 'Mini multicoloured hearts.', 35000, null, null, 'Chains', 9),
  ('00000000-0000-4000-8000-0000000000a3', 'gold-clover-bracelet', 'Gold clover bracelet', 'Gold plated ✨', 35000, null, null, 'Bracelets', 10),
  ('00000000-0000-4000-8000-0000000000a3', 'white-clover-bracelet', 'White clover bracelet', 'Gold plated ✨', 30000, null, null, 'Bracelets', 11),
  ('00000000-0000-4000-8000-0000000000a3', 'shiny-gold-tennis-bracelet', 'Shiny gold tennis bracelet', 'Gold plated ✨', 40000, null, null, 'Bracelets', 12),
  ('00000000-0000-4000-8000-0000000000a3', 'silver-snake-bracelet', 'Silver snake bracelet', 'Silver plated.', 25000, null, null, 'Bracelets', 13),
  ('00000000-0000-4000-8000-0000000000a3', 'baby-pink-tulip-bracelet', 'Baby pink tulip bracelet', 'Gold plated ✨', 40000, null, null, 'Bracelets', 14),
  ('00000000-0000-4000-8000-0000000000a3', 'round-crystal-bracelet', 'Round crystal bracelet', 'Gold plated ✨', 35000, null, null, 'Bracelets', 15),
  ('00000000-0000-4000-8000-0000000000a3', 'roman-numerals-bracelet', 'Roman numerals bracelet', 'White stones. Gold plated ✨', 45000, null, 0, 'Bracelets', 16),
  ('00000000-0000-4000-8000-0000000000a3', 'white-gold-kada', 'White & gold kada', 'Gold plated ✨', 40000, null, null, 'Kadas', 17),
  ('00000000-0000-4000-8000-0000000000a3', 'black-gold-kada', 'Black & gold kada', 'Gold plated ✨', 40000, null, null, 'Kadas', 18),
  ('00000000-0000-4000-8000-0000000000a3', 'multicoloured-rhinestone-kada', 'Multicoloured rhinestone kada', 'Gold plated ✨', 45000, 52000, null, 'Kadas', 19),
  ('00000000-0000-4000-8000-0000000000a3', 'golden-knot-cuff-kada', 'Golden knot cuff kada', 'Gold plated ✨ Adjustable.', 25000, null, null, 'Kadas', 20),
  ('00000000-0000-4000-8000-0000000000a3', 'minimal-golden-kada', 'Minimal golden kada', 'Gold plated ✨ Everyday wear.', 39000, null, null, 'Kadas', 21),
  ('00000000-0000-4000-8000-0000000000a3', 'cascade-baguette-bangle', 'Cascade baguette bangle', 'Green emerald stones 🍀', 50000, null, null, 'Kadas', 22),
  ('00000000-0000-4000-8000-0000000000a3', 'star-stone-gold-kada', 'Star stone gold kada', 'Small diamond and star.', 55000, null, null, 'Kadas', 23),
  ('00000000-0000-4000-8000-0000000000a3', 'pearl-drop-earrings', 'Pearl drop earrings', 'Freshwater-look pearls.', 20000, null, null, 'Earrings', 24),
  ('00000000-0000-4000-8000-0000000000a3', 'double-heart-earrings', 'Double heart earrings', 'Gold plated studs.', 15000, null, null, 'Earrings', 25),
  ('00000000-0000-4000-8000-0000000000a3', 'leaf-gold-earrings', 'Leaf gold earrings', 'Lightweight leaf design.', 15000, null, null, 'Earrings', 26),
  ('00000000-0000-4000-8000-0000000000a3', 'korean-heart-earrings', 'Korean heart earrings', 'Trendy and light.', 15000, null, null, 'Earrings', 27),
  ('00000000-0000-4000-8000-0000000000a3', 'flower-earrings-blue', 'Flower earrings (blue)', 'Blue enamel flower.', 22000, null, null, 'Earrings', 28),
  ('00000000-0000-4000-8000-0000000000a3', 'diamond-drop-earrings', 'Diamond drop earrings', 'Blue stone and diamond.', 22000, 26000, null, 'Earrings', 29),
  ('00000000-0000-4000-8000-0000000000a3', 'festive-oxidised-jhumkas', 'Festive oxidised jhumkas', 'Perfect for Diwali and weddings.', 15000, null, null, 'Earrings', 30),
  ('00000000-0000-4000-8000-0000000000a3', 'rose-gold-love-ring', 'Rose gold love ring', 'Sizes 6 and 7.', 20000, null, null, 'Rings', 31),
  ('00000000-0000-4000-8000-0000000000a3', 'emerald-ring', 'Emerald ring', 'Sizes 7 and 8.', 25000, null, null, 'Rings', 32),
  ('00000000-0000-4000-8000-0000000000a3', 'green-emerald-set', 'Green emerald set', 'Earrings and chain together.', 60000, 75000, null, 'Sets', 33),
  ('00000000-0000-4000-8000-0000000000a3', 'rhinestone-chain-watch-green-dial', 'Rhinestone chain watch (green dial)', 'Gold chain strap with green dial.', 99900, 129900, null, 'Watches', 34),
  ('00000000-0000-4000-8000-0000000000a3', 'rhinestone-chain-watch-blue-dial', 'Rhinestone chain watch (blue dial)', 'Gold chain strap with blue dial.', 99900, 129900, null, 'Watches', 35)
on conflict (store_id, slug) do nothing;

-- Eat Fit (13 items)
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at)
values ('00000000-0000-4000-8000-0000000000b4', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  'eatfit@demo.nukkad.local', '{"full_name": "Eat Fit (demo)"}', now(), now(), now())
on conflict (id) do nothing;
insert into public.stores (id, owner_id, handle, name, tagline, category, city, whatsapp_e164, theme)
values ('00000000-0000-4000-8000-0000000000a4', '00000000-0000-4000-8000-0000000000b4', 'eatfit', 'Eat Fit',
  'Nutrition on the move. High-protein home food, counted macros', 'home-food', 'Mumbai', '+919000000004', 1)
on conflict (id) do nothing;
insert into public.products (store_id, slug, name, description, price_paise, compare_at_paise, stock, section, position) values
  ('00000000-0000-4000-8000-0000000000a4', 'protein-poha', 'Protein poha', 'Poha with peanuts and sprouts. 18 g protein.', 12000, null, null, 'Breakfast', 1),
  ('00000000-0000-4000-8000-0000000000a4', 'moong-dal-chilla-2-pcs', 'Moong dal chilla (2 pcs)', 'With mint chutney. 20 g protein.', 11000, null, null, 'Breakfast', 2),
  ('00000000-0000-4000-8000-0000000000a4', 'overnight-oats', 'Overnight oats', 'Oats, chia, Greek yoghurt and berries.', 14000, null, null, 'Breakfast', 3),
  ('00000000-0000-4000-8000-0000000000a4', 'paneer-tikka-bowl', 'Paneer tikka bowl', 'Brown rice, grilled paneer, veggies. 32 g protein.', 22000, null, null, 'Meals', 4),
  ('00000000-0000-4000-8000-0000000000a4', 'chicken-salad-bowl', 'Chicken salad bowl', 'Grilled chicken, greens, hummus. 38 g protein.', 25000, null, null, 'Meals', 5),
  ('00000000-0000-4000-8000-0000000000a4', 'rajma-brown-rice-bowl', 'Rajma brown rice bowl', 'Home-style rajma with brown rice.', 18000, null, null, 'Meals', 6),
  ('00000000-0000-4000-8000-0000000000a4', 'soya-keema-wrap', 'Soya keema wrap', 'Whole wheat wrap with spicy soya keema.', 16000, null, null, 'Meals', 7),
  ('00000000-0000-4000-8000-0000000000a4', 'weekly-lunch-plan-5-days', 'Weekly lunch plan (5 days)', 'One bowl a day, Monday to Friday.', 99900, 115000, null, 'Meals', 8),
  ('00000000-0000-4000-8000-0000000000a4', 'macro-brownies', 'Macro brownies', '15 g protein, under 200 calories.', 8000, null, null, 'Snacks', 9),
  ('00000000-0000-4000-8000-0000000000a4', 'roasted-makhana', 'Roasted makhana', 'Peri-peri flavour, 100 g.', 12000, null, null, 'Snacks', 10),
  ('00000000-0000-4000-8000-0000000000a4', 'peanut-butter-energy-balls-6', 'Peanut butter energy balls (6)', 'Oats, dates, peanut butter.', 15000, null, null, 'Snacks', 11),
  ('00000000-0000-4000-8000-0000000000a4', 'banana-protein-shake', 'Banana protein shake', 'Whey, banana, oats. 25 g protein.', 13000, null, null, 'Drinks', 12),
  ('00000000-0000-4000-8000-0000000000a4', 'masala-chaas', 'Masala chaas', 'Low-fat spiced buttermilk.', 4000, null, null, 'Drinks', 13)
on conflict (store_id, slug) do nothing;

-- Cowshala (12 items)
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at)
values ('00000000-0000-4000-8000-0000000000b5', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  'cowshala@demo.nukkad.local', '{"full_name": "Cowshala (demo)"}', now(), now(), now())
on conflict (id) do nothing;
insert into public.stores (id, owner_id, handle, name, tagline, category, city, whatsapp_e164, theme)
values ('00000000-0000-4000-8000-0000000000a5', '00000000-0000-4000-8000-0000000000b5', 'cowshala', 'Cowshala',
  'Purity is priority. Fresh dairy from our own desi cows', 'grocery', 'Mumbai', '+919000000005', 6)
on conflict (id) do nothing;
insert into public.products (store_id, slug, name, description, price_paise, compare_at_paise, stock, section, position) values
  ('00000000-0000-4000-8000-0000000000a5', 'fresh-paneer-1-kg', 'Fresh paneer (1 kg)', 'Soft paneer made the same morning from pure milk.', 49900, null, null, 'Dairy', 1),
  ('00000000-0000-4000-8000-0000000000a5', 'fresh-paneer-500-g', 'Fresh paneer (500 g)', 'Soft paneer made the same morning.', 26000, null, null, 'Dairy', 2),
  ('00000000-0000-4000-8000-0000000000a5', 'a2-cow-milk-1-l', 'A2 cow milk (1 L)', 'Glass bottle. Delivered before 7 am.', 9000, null, null, 'Dairy', 3),
  ('00000000-0000-4000-8000-0000000000a5', 'thick-curd-500-g', 'Thick curd (500 g)', 'Set in clay pots.', 7000, null, null, 'Dairy', 4),
  ('00000000-0000-4000-8000-0000000000a5', 'fresh-malai-250-g', 'Fresh malai (250 g)', 'Thick cream, perfect for sweets.', 15000, null, null, 'Dairy', 5),
  ('00000000-0000-4000-8000-0000000000a5', 'white-butter-250-g', 'White butter (250 g)', 'Hand-churned makhan.', 22000, null, null, 'Dairy', 6),
  ('00000000-0000-4000-8000-0000000000a5', 'pure-cow-ghee-500-ml', 'Pure cow ghee (500 ml)', 'Bilona method, slow cooked.', 99900, 120000, null, 'Ghee', 7),
  ('00000000-0000-4000-8000-0000000000a5', 'pure-cow-ghee-1-l', 'Pure cow ghee (1 L)', 'Bilona method, slow cooked.', 189900, 230000, null, 'Ghee', 8),
  ('00000000-0000-4000-8000-0000000000a5', 'milk-cake-1-kg', 'Milk cake (1 kg)', 'Traditional milk cake made with pure milk.', 119900, null, null, 'Sweets', 9),
  ('00000000-0000-4000-8000-0000000000a5', 'kesar-shrikhand-500-g', 'Kesar shrikhand (500 g)', 'Saffron and cardamom.', 28000, null, null, 'Sweets', 10),
  ('00000000-0000-4000-8000-0000000000a5', 'khoa-500-g', 'Khoa (500 g)', 'Fresh khoa for homemade sweets.', 35000, null, 0, 'Sweets', 11),
  ('00000000-0000-4000-8000-0000000000a5', 'sweet-lassi-500-ml', 'Sweet lassi (500 ml)', 'Thick Punjabi-style lassi.', 8000, null, null, 'Drinks', 12)
on conflict (store_id, slug) do nothing;

-- DIY Candles (9 items)
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at)
values ('00000000-0000-4000-8000-0000000000b6', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  'diycandles@demo.nukkad.local', '{"full_name": "DIY Candles (demo)"}', now(), now(), now())
on conflict (id) do nothing;
insert into public.stores (id, owner_id, handle, name, tagline, category, city, whatsapp_e164, theme)
values ('00000000-0000-4000-8000-0000000000a6', '00000000-0000-4000-8000-0000000000b6', 'diycandles', 'DIY Candles',
  'Home essence. Hand-poured soy candles', 'handmade', 'Mumbai', '+919000000006', 5)
on conflict (id) do nothing;
insert into public.products (store_id, slug, name, description, price_paise, compare_at_paise, stock, section, position) values
  ('00000000-0000-4000-8000-0000000000a6', 'coconut-shell-candle', 'Coconut shell candle', 'Lasts 24 hours. Vanilla fragrance.', 29900, null, null, 'Candles', 1),
  ('00000000-0000-4000-8000-0000000000a6', 'cookie-candle', 'Cookie candle', 'Looks like a real cookie! Cute gift.', 12500, null, null, 'Candles', 2),
  ('00000000-0000-4000-8000-0000000000a6', 'lavender-jar-candle', 'Lavender jar candle', 'Soy wax in a glass jar. 30 hours.', 39900, null, null, 'Candles', 3),
  ('00000000-0000-4000-8000-0000000000a6', 'rose-petal-candle', 'Rose petal candle', 'With dried rose petals.', 34900, null, null, 'Candles', 4),
  ('00000000-0000-4000-8000-0000000000a6', 'bubble-cube-candle', 'Bubble cube candle', 'Trendy bubble shape, pastel colours.', 19900, null, null, 'Candles', 5),
  ('00000000-0000-4000-8000-0000000000a6', 'scented-tealights-12', 'Scented tealights (12)', 'Mixed fragrances.', 24900, 29900, null, 'Candles', 6),
  ('00000000-0000-4000-8000-0000000000a6', 'diwali-diya-set-6', 'Diwali diya set (6)', 'Hand-painted clay diyas with wax.', 29900, null, null, 'Festive', 7),
  ('00000000-0000-4000-8000-0000000000a6', 'festive-gift-hamper', 'Festive gift hamper', '3 candles, 6 tealights, gift box.', 89900, 110000, null, 'Festive', 8),
  ('00000000-0000-4000-8000-0000000000a6', 'wax-sachets-3', 'Wax sachets (3)', 'Hang in cupboards and cars.', 19900, null, null, 'Decor', 9)
on conflict (store_id, slug) do nothing;

-- Hot Headz (10 items)
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at)
values ('00000000-0000-4000-8000-0000000000b7', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  'hotheadz@demo.nukkad.local', '{"full_name": "Hot Headz (demo)"}', now(), now(), now())
on conflict (id) do nothing;
insert into public.stores (id, owner_id, handle, name, tagline, category, city, whatsapp_e164, theme)
values ('00000000-0000-4000-8000-0000000000a7', '00000000-0000-4000-8000-0000000000b7', 'hotheadz', 'Hot Headz',
  'Insanity in 1:32. Premium die-cast model cars', 'other', 'Mumbai', '+919000000007', 3)
on conflict (id) do nothing;
insert into public.products (store_id, slug, name, description, price_paise, compare_at_paise, stock, section, position) values
  ('00000000-0000-4000-8000-0000000000a7', 'porsche-gt3-rs', 'Porsche GT3 RS', 'Premium metal die-cast, 1:32.', 245700, null, null, 'Supercars', 1),
  ('00000000-0000-4000-8000-0000000000a7', 'ferrari-speciale-r', 'Ferrari Speciale R', '1:32 Ferrari die-cast model.', 549900, null, null, 'Supercars', 2),
  ('00000000-0000-4000-8000-0000000000a7', 'lamborghini-hurac-n', 'Lamborghini Huracán', 'Opening doors, lights and sound.', 219900, 249900, null, 'Supercars', 3),
  ('00000000-0000-4000-8000-0000000000a7', 'mclaren-720s', 'McLaren 720S', '1:32 metal body, pull-back action.', 199900, null, 0, 'Supercars', 4),
  ('00000000-0000-4000-8000-0000000000a7', 'hyundai-i20', 'Hyundai i20', 'Premium metal licensed die-cast.', 159900, null, null, 'Everyday cars', 5),
  ('00000000-0000-4000-8000-0000000000a7', 'mahindra-thar', 'Mahindra Thar', '1:32 with opening doors.', 149900, null, null, 'Everyday cars', 6),
  ('00000000-0000-4000-8000-0000000000a7', 'toyota-fortuner', 'Toyota Fortuner', '1:32 metal die-cast.', 169900, null, null, 'Everyday cars', 7),
  ('00000000-0000-4000-8000-0000000000a7', 'ford-mustang-1967', 'Ford Mustang 1967', 'Classic muscle car, 1:32.', 189900, null, null, 'Classics', 8),
  ('00000000-0000-4000-8000-0000000000a7', 'volkswagen-beetle', 'Volkswagen Beetle', 'Vintage Beetle, 1:32.', 129900, null, null, 'Classics', 9),
  ('00000000-0000-4000-8000-0000000000a7', 'display-case', 'Display case', 'Clear acrylic case for one car.', 49900, null, null, 'Accessories', 10)
on conflict (store_id, slug) do nothing;

-- Wooly (8 items)
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at, created_at, updated_at)
values ('00000000-0000-4000-8000-0000000000b8', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  'wooly@demo.nukkad.local', '{"full_name": "Wooly (demo)"}', now(), now(), now())
on conflict (id) do nothing;
insert into public.stores (id, owner_id, handle, name, tagline, category, city, whatsapp_e164, theme)
values ('00000000-0000-4000-8000-0000000000a8', '00000000-0000-4000-8000-0000000000b8', 'wooly', 'Wooly',
  'Reflect your aura. Handmade crochet and woollen goods', 'handmade', 'Thane', '+919000000008', 7)
on conflict (id) do nothing;
insert into public.products (store_id, slug, name, description, price_paise, compare_at_paise, stock, section, position) values
  ('00000000-0000-4000-8000-0000000000a8', 'woollen-tote-bag', 'Woollen tote bag', 'Hand-crocheted tote. Comfortable and stylish.', 125000, null, null, 'Bags', 1),
  ('00000000-0000-4000-8000-0000000000a8', 'mini-crochet-pouch', 'Mini crochet pouch', 'Fits phone, keys and lipstick.', 45000, null, null, 'Bags', 2),
  ('00000000-0000-4000-8000-0000000000a8', 'flower-bucket-bag', 'Flower bucket bag', 'Crochet flowers on a bucket bag.', 145000, 165000, null, 'Bags', 3),
  ('00000000-0000-4000-8000-0000000000a8', 'crochet-beanie', 'Crochet beanie', 'Soft acrylic wool. One size.', 55000, null, null, 'Wearables', 4),
  ('00000000-0000-4000-8000-0000000000a8', 'woollen-muffler', 'Woollen muffler', 'Warm and long. Choose your colour.', 65000, null, null, 'Wearables', 5),
  ('00000000-0000-4000-8000-0000000000a8', 'silicone-cooling-pad', 'Silicone cooling pad', 'Eco-friendly. For laptops and pots.', 50000, null, null, 'Home', 6),
  ('00000000-0000-4000-8000-0000000000a8', 'crochet-coasters-4', 'Crochet coasters (4)', 'Bright colours, washable.', 35000, null, null, 'Home', 7),
  ('00000000-0000-4000-8000-0000000000a8', 'sunflower-keychain', 'Sunflower keychain', 'Small and cute.', 15000, null, null, 'Home', 8)
on conflict (store_id, slug) do nothing;

-- Supabase Auth reads these token columns as strings and fails on NULL ("converting NULL to string"),
-- which breaks magic-link login for the demo sellers above. Set them to '' like Auth itself does.
update auth.users set
  confirmation_token = coalesce(confirmation_token, ''),
  recovery_token = coalesce(recovery_token, ''),
  email_change_token_new = coalesce(email_change_token_new, ''),
  email_change_token_current = coalesce(email_change_token_current, ''),
  email_change = coalesce(email_change, ''),
  phone_change = coalesce(phone_change, ''),
  phone_change_token = coalesce(phone_change_token, ''),
  reauthentication_token = coalesce(reauthentication_token, '')
where email like '%@demo.nukkad.local';

-- BEGIN demo photos (generated; images in seeds/catalog, credits in seeds/catalog-credits.md)
-- The files are uploaded to the `catalog` bucket from config.toml [storage.buckets.catalog].
-- Only fills items that have no photo yet, so a seller's own uploads are kept.
update public.products p set image_paths = array[p.store_id::text || '/' || p.slug || '.webp']
from (values
  ('00000000-0000-4000-8000-0000000000a1', 'dal-makhani'),
  ('00000000-0000-4000-8000-0000000000a1', 'paneer-butter-masala'),
  ('00000000-0000-4000-8000-0000000000a1', 'veg-thali'),
  ('00000000-0000-4000-8000-0000000000a1', 'mini-thali'),
  ('00000000-0000-4000-8000-0000000000a1', 'monthly-tiffin-22-days'),
  ('00000000-0000-4000-8000-0000000000a1', 'chole-masala'),
  ('00000000-0000-4000-8000-0000000000a1', 'rajma'),
  ('00000000-0000-4000-8000-0000000000a1', 'kadhi-pakoda'),
  ('00000000-0000-4000-8000-0000000000a1', 'veg-biryani'),
  ('00000000-0000-4000-8000-0000000000a1', 'jeera-rice'),
  ('00000000-0000-4000-8000-0000000000a1', 'butter-roti-4'),
  ('00000000-0000-4000-8000-0000000000a1', 'aloo-paratha-2'),
  ('00000000-0000-4000-8000-0000000000a1', 'gulab-jamun-4'),
  ('00000000-0000-4000-8000-0000000000a1', 'gajar-halwa-250-g'),
  ('00000000-0000-4000-8000-0000000000a2', 'chocolate-cake'),
  ('00000000-0000-4000-8000-0000000000a2', 'milk-chocolate-cake'),
  ('00000000-0000-4000-8000-0000000000a2', 'strawberry-cake'),
  ('00000000-0000-4000-8000-0000000000a2', 'milk-dark-chocolate-cake'),
  ('00000000-0000-4000-8000-0000000000a2', 'blueberry-cake'),
  ('00000000-0000-4000-8000-0000000000a2', 'mousse-cake'),
  ('00000000-0000-4000-8000-0000000000a2', 'red-velvet-cake'),
  ('00000000-0000-4000-8000-0000000000a2', 'pineapple-cake-kg'),
  ('00000000-0000-4000-8000-0000000000a2', 'strawberry-cheesecake'),
  ('00000000-0000-4000-8000-0000000000a2', 'oreo-cheesecake'),
  ('00000000-0000-4000-8000-0000000000a2', 'lotus-biscoff-cheesecake'),
  ('00000000-0000-4000-8000-0000000000a2', 'blueberry-cheesecake'),
  ('00000000-0000-4000-8000-0000000000a2', 'red-velvet-cheesecake'),
  ('00000000-0000-4000-8000-0000000000a2', 'mango-cheesecake'),
  ('00000000-0000-4000-8000-0000000000a2', 'classic-tiramisu'),
  ('00000000-0000-4000-8000-0000000000a2', 'biscoff-tiramisu'),
  ('00000000-0000-4000-8000-0000000000a2', 'strawberry-tiramisu'),
  ('00000000-0000-4000-8000-0000000000a2', 'sugar-free-brownie'),
  ('00000000-0000-4000-8000-0000000000a2', 'walnut-brownie'),
  ('00000000-0000-4000-8000-0000000000a2', 'chocolate-bites'),
  ('00000000-0000-4000-8000-0000000000a2', 'mix-dry-fruit-bites'),
  ('00000000-0000-4000-8000-0000000000a2', 'mix-dry-fruit-chocolate'),
  ('00000000-0000-4000-8000-0000000000a2', 'choco-chip-cookies-6-pcs'),
  ('00000000-0000-4000-8000-0000000000a2', 'cold-coco'),
  ('00000000-0000-4000-8000-0000000000a2', 'cold-coffee'),
  ('00000000-0000-4000-8000-0000000000a3', 'mini-white-heart-chain'),
  ('00000000-0000-4000-8000-0000000000a3', 'crystal-bowknot-chain'),
  ('00000000-0000-4000-8000-0000000000a3', 'green-halo-chain'),
  ('00000000-0000-4000-8000-0000000000a3', 'pink-solitaire-chain'),
  ('00000000-0000-4000-8000-0000000000a3', 'gold-clover-chain'),
  ('00000000-0000-4000-8000-0000000000a3', 'double-layered-chain'),
  ('00000000-0000-4000-8000-0000000000a3', 'rhinestone-tennis-necklace'),
  ('00000000-0000-4000-8000-0000000000a3', 'red-tulip-chain'),
  ('00000000-0000-4000-8000-0000000000a3', 'multicolour-heart-chain'),
  ('00000000-0000-4000-8000-0000000000a3', 'gold-clover-bracelet'),
  ('00000000-0000-4000-8000-0000000000a3', 'white-clover-bracelet'),
  ('00000000-0000-4000-8000-0000000000a3', 'shiny-gold-tennis-bracelet'),
  ('00000000-0000-4000-8000-0000000000a3', 'silver-snake-bracelet'),
  ('00000000-0000-4000-8000-0000000000a3', 'baby-pink-tulip-bracelet'),
  ('00000000-0000-4000-8000-0000000000a3', 'round-crystal-bracelet'),
  ('00000000-0000-4000-8000-0000000000a3', 'roman-numerals-bracelet'),
  ('00000000-0000-4000-8000-0000000000a3', 'white-gold-kada'),
  ('00000000-0000-4000-8000-0000000000a3', 'black-gold-kada'),
  ('00000000-0000-4000-8000-0000000000a3', 'multicoloured-rhinestone-kada'),
  ('00000000-0000-4000-8000-0000000000a3', 'golden-knot-cuff-kada'),
  ('00000000-0000-4000-8000-0000000000a3', 'minimal-golden-kada'),
  ('00000000-0000-4000-8000-0000000000a3', 'cascade-baguette-bangle'),
  ('00000000-0000-4000-8000-0000000000a3', 'star-stone-gold-kada'),
  ('00000000-0000-4000-8000-0000000000a3', 'pearl-drop-earrings'),
  ('00000000-0000-4000-8000-0000000000a3', 'double-heart-earrings'),
  ('00000000-0000-4000-8000-0000000000a3', 'leaf-gold-earrings'),
  ('00000000-0000-4000-8000-0000000000a3', 'korean-heart-earrings'),
  ('00000000-0000-4000-8000-0000000000a3', 'flower-earrings-blue'),
  ('00000000-0000-4000-8000-0000000000a3', 'diamond-drop-earrings'),
  ('00000000-0000-4000-8000-0000000000a3', 'festive-oxidised-jhumkas'),
  ('00000000-0000-4000-8000-0000000000a3', 'rose-gold-love-ring'),
  ('00000000-0000-4000-8000-0000000000a3', 'emerald-ring'),
  ('00000000-0000-4000-8000-0000000000a3', 'green-emerald-set'),
  ('00000000-0000-4000-8000-0000000000a3', 'rhinestone-chain-watch-green-dial'),
  ('00000000-0000-4000-8000-0000000000a3', 'rhinestone-chain-watch-blue-dial'),
  ('00000000-0000-4000-8000-0000000000a4', 'protein-poha'),
  ('00000000-0000-4000-8000-0000000000a4', 'moong-dal-chilla-2-pcs'),
  ('00000000-0000-4000-8000-0000000000a4', 'overnight-oats'),
  ('00000000-0000-4000-8000-0000000000a4', 'paneer-tikka-bowl'),
  ('00000000-0000-4000-8000-0000000000a4', 'chicken-salad-bowl'),
  ('00000000-0000-4000-8000-0000000000a4', 'rajma-brown-rice-bowl'),
  ('00000000-0000-4000-8000-0000000000a4', 'soya-keema-wrap'),
  ('00000000-0000-4000-8000-0000000000a4', 'weekly-lunch-plan-5-days'),
  ('00000000-0000-4000-8000-0000000000a4', 'macro-brownies'),
  ('00000000-0000-4000-8000-0000000000a4', 'peanut-butter-energy-balls-6'),
  ('00000000-0000-4000-8000-0000000000a4', 'banana-protein-shake'),
  ('00000000-0000-4000-8000-0000000000a4', 'masala-chaas'),
  ('00000000-0000-4000-8000-0000000000a5', 'fresh-paneer-1-kg'),
  ('00000000-0000-4000-8000-0000000000a5', 'fresh-paneer-500-g'),
  ('00000000-0000-4000-8000-0000000000a5', 'a2-cow-milk-1-l'),
  ('00000000-0000-4000-8000-0000000000a5', 'thick-curd-500-g'),
  ('00000000-0000-4000-8000-0000000000a5', 'white-butter-250-g'),
  ('00000000-0000-4000-8000-0000000000a5', 'pure-cow-ghee-500-ml'),
  ('00000000-0000-4000-8000-0000000000a5', 'pure-cow-ghee-1-l'),
  ('00000000-0000-4000-8000-0000000000a5', 'milk-cake-1-kg'),
  ('00000000-0000-4000-8000-0000000000a5', 'kesar-shrikhand-500-g'),
  ('00000000-0000-4000-8000-0000000000a5', 'khoa-500-g'),
  ('00000000-0000-4000-8000-0000000000a5', 'sweet-lassi-500-ml'),
  ('00000000-0000-4000-8000-0000000000a6', 'coconut-shell-candle'),
  ('00000000-0000-4000-8000-0000000000a6', 'lavender-jar-candle'),
  ('00000000-0000-4000-8000-0000000000a6', 'rose-petal-candle'),
  ('00000000-0000-4000-8000-0000000000a6', 'bubble-cube-candle'),
  ('00000000-0000-4000-8000-0000000000a6', 'scented-tealights-12'),
  ('00000000-0000-4000-8000-0000000000a6', 'diwali-diya-set-6'),
  ('00000000-0000-4000-8000-0000000000a6', 'festive-gift-hamper'),
  ('00000000-0000-4000-8000-0000000000a6', 'wax-sachets-3'),
  ('00000000-0000-4000-8000-0000000000a7', 'porsche-gt3-rs'),
  ('00000000-0000-4000-8000-0000000000a7', 'ferrari-speciale-r'),
  ('00000000-0000-4000-8000-0000000000a7', 'lamborghini-hurac-n'),
  ('00000000-0000-4000-8000-0000000000a7', 'mclaren-720s'),
  ('00000000-0000-4000-8000-0000000000a7', 'hyundai-i20'),
  ('00000000-0000-4000-8000-0000000000a7', 'mahindra-thar'),
  ('00000000-0000-4000-8000-0000000000a7', 'toyota-fortuner'),
  ('00000000-0000-4000-8000-0000000000a7', 'ford-mustang-1967'),
  ('00000000-0000-4000-8000-0000000000a7', 'volkswagen-beetle'),
  ('00000000-0000-4000-8000-0000000000a7', 'display-case'),
  ('00000000-0000-4000-8000-0000000000a8', 'woollen-tote-bag'),
  ('00000000-0000-4000-8000-0000000000a8', 'mini-crochet-pouch'),
  ('00000000-0000-4000-8000-0000000000a8', 'flower-bucket-bag'),
  ('00000000-0000-4000-8000-0000000000a8', 'crochet-beanie'),
  ('00000000-0000-4000-8000-0000000000a8', 'woollen-muffler'),
  ('00000000-0000-4000-8000-0000000000a8', 'silicone-cooling-pad'),
  ('00000000-0000-4000-8000-0000000000a8', 'crochet-coasters-4'),
  ('00000000-0000-4000-8000-0000000000a8', 'sunflower-keychain')
) as v(store_id, slug)
where p.store_id = v.store_id::uuid and p.slug = v.slug and p.image_paths = '{}';
-- END demo photos
