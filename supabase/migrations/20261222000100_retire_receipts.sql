-- Pertahankan kolom lama dan riwayat aktivitas. Jangan layani perubahan pesan struk lagi.
create or replace function api.get_catalog(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  s private.store_settings;
  hot uuid[] := private.badges((now() at time zone 'Asia/Jakarta')::date);
begin
  perform private.fields(p,'');
  select * into strict s from private.store_settings;
  return jsonb_build_object(
    'store', (to_jsonb(s)-'thanks'-'mode'-'pause_reason'-'pause_until') || jsonb_build_object('open',private.open_at(s,now()),
      'today',private.daily_hours(s,(now() at time zone s.timezone)::date),
      'pause_until',case when s.pause_until>now() then s.pause_until end,
      'pause_reason',case when s.pause_until>now() then s.pause_reason end,
      'paper_bowl_fee',s.paper_bowl_fee::text),
    'categories',(select coalesce(jsonb_agg(c order by sort_order,name),'[]') from private.categories c),
    'products',(select coalesce(jsonb_agg(to_jsonb(pr) || jsonb_build_object(
      'price',pr.price::text,'bestseller',pr.id=any(hot),
      'options',(select coalesce(jsonb_agg(to_jsonb(opt) || jsonb_build_object(
        'default_selected',po.default_selected) order by opt.name),'[]')
        from private.product_options po join private.options opt on po.option_id=opt.id
        where po.product_id=pr.id)) order by pr.position,pr.code),'[]')
      from private.products pr where archived_at is null),
    'rates',(select jsonb_agg(to_jsonb(r)||jsonb_build_object('fee',fee::text) order by min_m)
      from private.delivery_rates r),
    'methods',(select coalesce(jsonb_agg(method order by method),'[]') from private.payment_methods where enabled)
  );
end
$$;

create or replace function api.save_settings(p jsonb,actor uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s private.store_settings;
  action text := p->>'action';
  r jsonb;
  k text;
  v text;
  finish timestamptz;
  edge int := 0;
  n int := 0;
begin
  perform private.admin(actor);
  if action in ('activity','cash') then
    perform private.fields(p,'action');
    if action='activity' then return private.recent_activity(); end if;
    return private.daily_cash();
  end if;
  select * into strict s from private.store_settings where id=1 for update;
  case action
    when 'read' then perform private.fields(p,'action');
    when 'calendar' then
      perform private.fields(p,'action hours');
      perform private.require(jsonb_typeof(p->'hours')='object' and length((p->'hours')::text)<6000);
      for k,v in select * from jsonb_each_text(p->'hours') loop
        if k !~ '^[1-7]$' then
          perform private.require(k ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' and to_char(k::date,'YYYY-MM-DD')=k);
        end if;
        perform private.require(v='off' or (v ~ '^([01][0-9]|2[0-3]):[0-5][0-9]-([01][0-9]|2[0-3]):[0-5][0-9]$'
          and left(v,5)<right(v,5)),'Periksa jadwal buka dan tutup.');
      end loop;
      update private.store_settings set hours=p->'hours',updated_at=clock_timestamp() where id=1;
    when 'pause' then
      perform private.fields(p,'action duration until reason');
      perform private.require(p->>'duration' in ('30','60','time','end','resume'));
      finish := case p->>'duration'
        when 'resume' then null
        when 'time' then ((now() at time zone 'Asia/Jakarta')::date + (p->>'until')::time) at time zone 'Asia/Jakarta'
        when 'end' then ((now() at time zone 'Asia/Jakarta')::date+1)::timestamp at time zone 'Asia/Jakarta'
        else now()+make_interval(mins=>(p->>'duration')::int) end;
      perform private.require(p->>'duration'='resume' or finish>now(),'Jam berakhir harus lebih dari waktu sekarang.');
      update private.store_settings set pause_until=finish,
        pause_reason=case when finish is not null then nullif(btrim(p->>'reason'),'') end,updated_at=clock_timestamp()
        where id=1;
    when 'operations' then
      perform private.fields(p,'action mode eta_minutes delivery_enabled busy');
      perform private.require(jsonb_typeof(p->'delivery_enabled')='boolean');
      update private.store_settings set busy=coalesce((p->>'busy')::boolean,busy),mode=p->>'mode',eta_minutes=(p->>'eta_minutes')::int,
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
  if action<>'read' then
    insert into private.management_log(admin_id,summary) values(actor,case action
      when 'operations' then 'Status layanan dan estimasi diperbarui'
      when 'profile' then 'Profil dan jam standar · '||(p->>'opens_at')||'–'||(p->>'closes_at')||' WIB'
      when 'calendar' then 'Jadwal harian dan tanggal khusus diperbarui'
      when 'pause' then case when finish is null then 'Jeda diakhiri' else 'Jeda hingga '||to_char(finish at time zone 'Asia/Jakarta','DD/MM HH24:MI')||' WIB' end
      when 'payment' then 'Pembayaran '||upper(p->>'method')||case when (p->>'enabled')::boolean then ' aktif' else ' nonaktif' end
      else 'Pengiriman dan kemasan diperbarui' end);
  end if;
  select * into strict s from private.store_settings where id=1;
  return jsonb_build_object('store',(to_jsonb(s)-'thanks')||jsonb_build_object('paper_bowl_fee',s.paper_bowl_fee::text,
      'open',private.open_at(s,clock_timestamp())),
    'rates',(select jsonb_agg(to_jsonb(d)||jsonb_build_object('fee',fee::text) order by min_m)
      from private.delivery_rates d),
    'methods',(select jsonb_agg(m order by method) from private.payment_methods m),
    'active',(select count(*) from private.orders where status not in ('completed','cancelled')));
end
$$;

revoke execute on function api.save_settings(jsonb,uuid) from public, anon, authenticated;
grant execute on function api.save_settings(jsonb,uuid) to service_role;

-- Versi lama halaman pesanan mewajibkan kunci thanks dan menerima null.
create or replace function private.thread(target uuid) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'guest_seen',coalesce(f.guest_seen,0),'admin_seen',coalesce(f.admin_seen,0),
    'reply',f.reply,'eta',coalesce(f.prep,(select eta_minutes from private.store_settings limit 1)),
    'prep_at',f.prep_at,
    'shop',(select jsonb_build_object('name',name,'address',address,'whatsapp',whatsapp,'logo_path',logo_path,'thanks',null,'busy',busy)
      from private.store_settings where id=1),
    'timeline',(select coalesce(jsonb_agg(jsonb_build_object('at',created_at,'value',new_value)
      order by created_at,event_type),'[]') from private.order_events
      where order_id=target and (event_type='order_status' or (event_type='payment_status' and new_value='paid'))),
    'messages',(select coalesce(jsonb_agg(jsonb_build_object(
      'id',id,'created_at',created_at,'sender',sender,'kind',kind,'body',body,
      'has_photo',photo is not null,'rating',rating
    ) order by created_at,id),'[]') from private.order_messages where order_id=target))
  from (select target as order_id) x left join private.order_feedback f using(order_id)
$$;
