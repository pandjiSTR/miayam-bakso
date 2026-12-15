create function api.save_catalog(p jsonb, actor uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  action text := p->>'action';
  target uuid := (p->>'id')::uuid;
  category uuid;
  product private.products;
  option_row jsonb;
begin
  perform private.admin(actor);
  perform 1 from private.store_settings where id=1 for update;
  case action
    when 'read' then
      perform private.fields(p,'action');
      return api.get_catalog('{}') || jsonb_build_object(
        'options',(select coalesce(jsonb_agg(o order by name),'[]') from private.options o));
    when 'category' then
      perform private.fields(p,'action id name kind sort_order');
      if target is null then
        insert into private.categories(name,kind,sort_order)
          values(btrim(p->>'name'),p->>'kind',(p->>'sort_order')::int) returning id into target;
      else
        update private.categories set name=btrim(p->>'name'),kind=p->>'kind',
          sort_order=(p->>'sort_order')::int where id=target;
        perform private.require(found);
      end if;
    when 'option' then
      perform private.fields(p,'action id name group_name');
      if target is null then
        insert into private.options(name,group_name)
          values(btrim(p->>'name'),p->>'group_name') returning id into target;
      else
        update private.options set name=btrim(p->>'name') where id=target and group_name=p->>'group_name';
        perform private.require(found);
      end if;
    when 'availability' then
      perform private.fields(p,'action id available');
      perform private.require(jsonb_typeof(p->'available')='boolean');
      update private.products set available=(p->>'available')::boolean, updated_at=clock_timestamp()
        where id=target and archived_at is null;
      perform private.require(found);
    when 'archive' then
      perform private.fields(p,'action id');
      update private.products set available=false, archived_at=now(), updated_at=clock_timestamp()
        where id=target and archived_at is null;
      perform private.require(found);
    when 'product' then
      perform private.fields(p,'action id category_id code name description price photo_path available noodle_choice_required options');
      perform private.require(jsonb_typeof(p->'available')='boolean'
        and jsonb_typeof(p->'noodle_choice_required')='boolean' and jsonb_typeof(p->'options')='array');
      category := (p->>'category_id')::uuid;
      select kind into product.kind from private.categories where id=category;
      perform private.require(found);
      if target is null then
        insert into private.products(category_id,kind,code,name,description,price,photo_path,available,noodle_choice_required)
          values(category,product.kind,btrim(p->>'code'),btrim(p->>'name'),p->>'description',
            (p->>'price')::bigint,p->>'photo_path',(p->>'available')::boolean,
            (p->>'noodle_choice_required')::boolean) returning * into product;
        target := product.id;
      else
        delete from private.product_options where product_id=target;
        update private.products set category_id=category,kind=product.kind,name=btrim(p->>'name'),
          description=p->>'description',price=(p->>'price')::bigint,photo_path=p->>'photo_path',
          available=(p->>'available')::boolean,noodle_choice_required=(p->>'noodle_choice_required')::boolean,
          updated_at=clock_timestamp()
          where id=target and archived_at is null and (not p ? 'code' or code=p->>'code') returning * into product;
        perform private.require(found);
      end if;
      for option_row in select value from jsonb_array_elements(p->'options') loop
        perform private.fields(option_row,'id default_selected');
        perform private.require(jsonb_typeof(option_row->'default_selected')='boolean');
        insert into private.product_options(product_id,option_id,default_selected)
          values(target,(option_row->>'id')::uuid,(option_row->>'default_selected')::boolean);
      end loop;
      perform private.require(not product.noodle_choice_required or exists(
        select from private.product_options po join private.options o on o.id=po.option_id
          where po.product_id=target and o.group_name='noodle'
      ),'Produk ini membutuhkan pilihan mi.');
    else raise exception 'Tindakan katalog tidak tersedia.';
  end case;
  return jsonb_build_object('id',target);
end
$$;

create function api.save_settings(p jsonb,actor uuid) returns jsonb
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
      delete from private.delivery_rates;
      for r in select value from jsonb_array_elements(p->'rates') order by (value->>'min_m')::int loop
        n := n+1;
        perform private.fields(r,'min_m max_m fee');
        perform private.require((r->>'min_m')::int=edge and (r->>'max_m')::int>edge
          and (r->>'fee')::bigint>=0,format('Periksa rentang tarif ke-%s.',n));
        insert into private.delivery_rates values(edge,(r->>'max_m')::int,(r->>'fee')::bigint);
        edge := (r->>'max_m')::int;
      end loop;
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


revoke execute on all functions in schema private, api from public, anon, authenticated, service_role;
grant execute on function private.is_active_admin() to authenticated;
grant execute on all functions in schema api to service_role;
