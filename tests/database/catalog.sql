\echo Katalog, konfigurasi dan perubahan pemilik
do $$
begin
  assert (select count(*) = 1 and bool_and(id = 1 and mode = 'scheduled'
    and opens_at = '12:00' and closes_at = '20:00' and timezone = 'Asia/Jakarta'
    and not delivery_enabled and lat is null and lng is null and min_food_qty = 2
    and paper_bowl_fee = 1500) from private.store_settings);
  assert (select count(*) = 3 from private.categories);
  assert (select count(*) = 7 from private.options);
  assert (select count(*) = 9 and bool_and(noodle_choice_required = (code like 'BK%'))
    and jsonb_object_agg(code, price) =
    '{"MA01":13000,"MA02":16000,"MA03":17000,"MA04":32000,"BK01":16000,
      "BK02":16000,"BK03":25000,"MN01":3000,"MN02":5000}'::jsonb from private.products);
  assert (select count(*) = 29 and bool_and(default_selected = (code like 'MA%' and o.name = 'Sawi'))
    and bool_and(code not like 'MA%' or o.name in ('Sawi','Bawang goreng'))
    from private.product_options po join private.products p on p.id = po.product_id
    join private.options o on o.id = po.option_id);
  assert (select count(*) = 3 and bool_and(enabled = (method = 'cash')) from private.payment_methods);
  assert (select jsonb_agg(jsonb_build_array(min_m,max_m,fee) order by min_m)
    = '[[0,1000,5000],[1000,2000,8000],[2000,3000,10000],[3000,4000,15000]]'::jsonb
    from private.delivery_rates);
  assert not exists (select from private.orders);
  assert not exists (select from private.admins);
end
$$;
select pg_temp.reject($q$update private.products set code = 'A' where code = 'MA01'$q$);
select pg_temp.reject($q$update private.products set price = 0$q$);
select pg_temp.reject($q$update private.products set archived_at = now()$q$);
select pg_temp.reject($q$update private.products set noodle_choice_required = true where kind = 'drink'$q$);
select pg_temp.reject($q$insert into private.product_options (product_id, option_id)
  select p.id,o.id from private.products p cross join private.options o where p.kind = 'drink' limit 1$q$,'23503');
select pg_temp.reject($q$insert into private.product_options(product_id,option_id)
  select id,'20000000-0000-4000-8000-000000000007' from private.products where code='MA01'$q$,'P0001');
select pg_temp.reject($q$update private.store_settings set id = 2$q$);
select pg_temp.reject($q$delete from private.store_settings$q$);
select pg_temp.reject($q$update private.store_settings set lat = 0$q$);
select pg_temp.reject($q$update private.store_settings set lat = 91, lng = 0$q$);
select pg_temp.reject($q$update private.store_settings set delivery_enabled = true$q$);
select pg_temp.reject($q$update private.store_settings set min_food_qty = 0$q$);
select pg_temp.reject($q$update private.payment_methods set enabled = true where method = 'qris'$q$);
select pg_temp.reject($q$update private.payment_methods set enabled = true where method = 'transfer'$q$);
select pg_temp.reject($q$delete from private.delivery_rates$q$);
select pg_temp.reject($q$update private.delivery_rates set max_m = 900 where min_m = 0$q$);
select pg_temp.reject($q$update private.delivery_rates set max_m = 1001 where min_m = 0$q$);

savepoint owner_edits;
update private.store_settings set paper_bowl_fee = 2500, mode = 'closed';
update private.payment_methods set account_number = '0001', account_name = 'Simulasi',
  bank_name = 'Contoh', enabled = true where method = 'transfer';
update private.categories set name = 'Mi contoh' where name = 'Mi Ayam';
update private.options set name = 'Sawi contoh' where name = 'Sawi';
update private.products set price = 14000, available = false where code = 'MA01';
delete from private.product_options where product_id = (select id from private.products where code = 'MA01');
delete from private.delivery_rates;
insert into private.delivery_rates values (0,2000,7000),(2000,5000,9000);
\ir ../../supabase/seed.sql
set constraints all immediate;
do $$
begin
  assert (select count(*) = 9 from private.products);
  assert (select count(*) = 3 from private.categories);
  assert (select count(*) = 7 from private.options);
  assert (select count(*) = 27 from private.product_options);
  assert (select count(*) = 2 and sum(fee) = 16000 from private.delivery_rates);
  assert (select price = 14000 and not available from private.products where code = 'MA01');
  assert (select paper_bowl_fee = 2500 and mode = 'closed' from private.store_settings);
  assert (select enabled and account_number = '0001' from private.payment_methods where method = 'transfer');
  assert exists (select from private.categories where name = 'Mi contoh');
  assert exists (select from private.options where name = 'Sawi contoh');
end
$$;
rollback to owner_edits;
