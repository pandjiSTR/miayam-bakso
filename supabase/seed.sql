-- Data simulasi. Satu blok atomik, tanpa akun maupun transaksi.
do $$
declare
  ayam constant uuid := '10000000-0000-4000-8000-000000000001';
  bakso constant uuid := '10000000-0000-4000-8000-000000000002';
  minuman constant uuid := '10000000-0000-4000-8000-000000000003';
  sawi constant uuid := '20000000-0000-4000-8000-000000000001';
begin
  insert into private.store_settings
    (id, name, opens_at, closes_at, mode, min_food_qty, paper_bowl_fee, delivery_enabled)
  values (1, 'Mie Ayam Bakso Pak Dodo', '12:00', '20:00', 'scheduled', 2, 1500, false)
  on conflict (id) do nothing;

  perform 1 from private.store_settings where id = 1 for update;
  if not exists (select from private.delivery_rates) then
    insert into private.delivery_rates (min_m, max_m, fee) values
      (0,1000,5000), (1000,2000,8000), (2000,3000,10000), (3000,4000,15000);
  end if;
  insert into private.payment_methods (method, enabled) values
    ('cash',true), ('qris',false), ('transfer',false)
  on conflict (method) do nothing;

  insert into private.categories (id, name, kind, sort_order) values
    (ayam,'Mi Ayam','food',1), (bakso,'Bakso','food',2), (minuman,'Minuman','drink',3)
  on conflict (id) do nothing;
  insert into private.options (id, name, group_name) values
    (sawi,'Sawi','garnish'),
    ('20000000-0000-4000-8000-000000000002','Mi kuning','noodle'),
    ('20000000-0000-4000-8000-000000000003','Bihun','noodle'),
    ('20000000-0000-4000-8000-000000000004','Sohun','noodle'),
    ('20000000-0000-4000-8000-000000000005','Toge','garnish'),
    ('20000000-0000-4000-8000-000000000006','Bawang goreng','garnish'),
    ('20000000-0000-4000-8000-000000000007','Seledri','garnish')
  on conflict (id) do nothing;

  -- Hanya pasangkan isian untuk produk baru agar penghapusan oleh pemilik bertahan.
  with added as (
    insert into private.products (code, category_id, kind, name, price, noodle_choice_required) values
      ('MA01',ayam,'food','Mi Ayam',13000,false),
      ('MA02',ayam,'food','Mi Ayam Bakso Biasa',16000,false),
      ('MA03',ayam,'food','Mi Ayam Bakso Urat',17000,false),
      ('MA04',ayam,'food','Mi Ayam Bakso Jumbo',32000,false),
      ('BK01',bakso,'food','Bakso Biasa',16000,true),
      ('BK02',bakso,'food','Bakso Urat',16000,true),
      ('BK03',bakso,'food','Bakso Jumbo',25000,true),
      ('MN01',minuman,'drink','Air Mineral',3000,false),
      ('MN02',minuman,'drink','Teh Pucuk',5000,false)
    on conflict (code) do nothing
    returning id, category_id, kind
  )
  insert into private.product_options (product_id, option_id, default_selected)
  select p.id, o.id, p.category_id = ayam and o.id = sawi
  from added p cross join private.options o
  where p.kind = 'food' and o.id between sawi and '20000000-0000-4000-8000-000000000007'
    and (p.category_id <> ayam or o.id in (sawi,'20000000-0000-4000-8000-000000000006'));
end
$$;
