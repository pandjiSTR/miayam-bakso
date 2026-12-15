create or replace function api.save_settings(p jsonb,actor uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s private.store_settings;
  action text := p->>'action';
  r jsonb;
  edge int := 0;
  n int := 0;
begin
  perform private.admin(actor);
  select * into strict s from private.store_settings where id=1 for update;
  case action
    when 'read' then perform private.fields(p,'action');
    when 'operations' then
      perform private.fields(p,'action mode eta_minutes delivery_enabled');
      perform private.require(jsonb_typeof(p->'delivery_enabled')='boolean');
      update private.store_settings set mode=p->>'mode',eta_minutes=(p->>'eta_minutes')::int,
        delivery_enabled=(p->>'delivery_enabled')::boolean,updated_at=clock_timestamp() where id=1;
    when 'profile' then
      perform private.fields(p,'action name address logo_path whatsapp lat lng opens_at closes_at');
      perform private.require((p->>'lat' is null and p->>'lng' is null) or
        ((p->>'lat')::numeric between -90 and 90 and (p->>'lng')::numeric between -180 and 180));
      update private.store_settings set name=btrim(p->>'name'),address=p->>'address',logo_path=p->>'logo_path',
        whatsapp=p->>'whatsapp',lat=(p->>'lat')::numeric,lng=(p->>'lng')::numeric,
        opens_at=(p->>'opens_at')::time,closes_at=(p->>'closes_at')::time,updated_at=clock_timestamp() where id=1;
    when 'shipping' then
      perform private.fields(p,'action min_food_qty paper_bowl_fee rates');
      perform private.require(jsonb_array_length(p->'rates')>0,'Tarif tidak boleh kosong.');
      update private.store_settings set min_food_qty=(p->>'min_food_qty')::int,
        paper_bowl_fee=(p->>'paper_bowl_fee')::bigint,updated_at=clock_timestamp() where id=1;
      for r in select value from jsonb_array_elements(p->'rates') order by (value->>'min_m')::int loop
        n := n+1;
        perform private.fields(r,'min_m max_m fee');
        perform private.require((r->>'min_m')::int=edge and (r->>'max_m')::int>edge
          and (r->>'fee')::bigint>=0,format('Periksa rentang tarif ke-%s.',n));
        insert into private.delivery_rates values(edge,(r->>'max_m')::int,(r->>'fee')::bigint)
          on conflict (min_m) do update set max_m=excluded.max_m, fee=excluded.fee;
        edge := (r->>'max_m')::int;
      end loop;
      -- Hapus hanya batas yang sudah tidak digunakan. PostgREST menolak DELETE tanpa WHERE.
      delete from private.delivery_rates d where not exists (
        select from jsonb_array_elements(p->'rates') item where (item->>'min_m')::int=d.min_m
      );
    when 'payment' then
      perform private.fields(p,'action method enabled qr_path bank_name account_name account_number');
      perform private.require(jsonb_typeof(p->'enabled')='boolean'
        and (p->>'account_number' is null or jsonb_typeof(p->'account_number')='string'));
      if p->>'qr_path' is not null then
        perform private.require(p->>'qr_path' ~ '^[a-zA-Z0-9_-]+([/][a-zA-Z0-9_-]+)*[.](png|jpg|jpeg|webp)$'
          and exists(select from storage.objects where bucket_id='qris-demo' and name=p->>'qr_path'),
          'Periksa berkas QRIS simulasi.');
      end if;
      update private.payment_methods set enabled=(p->>'enabled')::boolean,qr_path=p->>'qr_path',
        bank_name=p->>'bank_name',account_name=p->>'account_name',account_number=p->>'account_number'
        where method=p->>'method';
      perform private.require(found);
    else raise exception 'Tindakan pengaturan tidak tersedia.';
  end case;
  select * into strict s from private.store_settings where id=1;
  return jsonb_build_object('store',to_jsonb(s)||jsonb_build_object('paper_bowl_fee',s.paper_bowl_fee::text,
      'open',private.open_at(s,clock_timestamp())),
    'rates',(select jsonb_agg(to_jsonb(d)||jsonb_build_object('fee',fee::text) order by min_m)
      from private.delivery_rates d),
    'methods',(select jsonb_agg(m order by method) from private.payment_methods m),
    'active',(select count(*) from private.orders where status not in ('completed','cancelled')));
end
$$;

revoke execute on function api.save_settings(jsonb,uuid) from public, anon, authenticated;
grant execute on function api.save_settings(jsonb,uuid) to service_role;
