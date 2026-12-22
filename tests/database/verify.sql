-- Dijalankan psql dalam satu transaksi pada klaster sementara.
set local plpgsql.check_asserts = on;
\pset tuples_only on
\pset format unaligned
create function pg_temp.reject(statement text, expected text default '23514')
returns void language plpgsql as $$
begin
  begin
    execute statement;
    set constraints all immediate;
  exception when others then
    if sqlstate <> expected then raise; end if;
    return;
  end;
  raise exception 'Operasi yang seharusnya ditolak malah berhasil (%)', expected;
end
$$;
grant execute on function pg_temp.reject(text,text) to anon, authenticated;

\echo Memeriksa pengisian ulang data demo
\ir ../../supabase/seed.sql
set constraints all immediate;
set constraints all deferred;
\ir catalog.sql
savepoint backend;
\ir checkout.sql
\ir packaging.sql
\ir workflows.sql
\ir messages.sql
\ir operations.sql
\ir permissions.sql
rollback to backend;
savepoint service_checks;
update private.store_settings set mode='open';
select id as product from private.products where code='MA01' \gset
set local role service_role;
select api.create_order(jsonb_build_object('service','dine_in','customer_name','Simulasi',
  'method','cash','total','13000','delivery_fee','0','idempotency_key',gen_random_uuid(),
  'items',jsonb_build_array(jsonb_build_object('product_id',:'product','qty',1,
    'unit_price','13000','packaging_unit_fee','0','packaging','none'))),repeat('e1',32))->>'status';
set constraints all immediate;
reset role;
rollback to service_checks;
\ir orders.sql
\ir access.sql
