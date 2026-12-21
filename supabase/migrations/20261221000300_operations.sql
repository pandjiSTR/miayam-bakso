-- Pengaturan lama tetap berlaku sampai pemilik mengisi jadwal atau jeda.
alter table private.store_settings
  add column hours jsonb not null default '{}',
  add column pause_until timestamptz,
  add column pause_reason text check(length(pause_reason)<=90),
  add column thanks text check(length(thanks)<=120),
  add column busy boolean not null default false;
alter table private.products
  add column recommended boolean not null default false,
  add column position int not null default 0 check(position between 0 and 9999);
alter table private.order_feedback
  add column prep int check(prep in (10,15,20,30,45)),
  add column prep_at timestamptz;

create table private.management_log (
  id bigint generated always as identity primary key,
  recorded_at timestamptz not null default clock_timestamp(),
  admin_id uuid not null references private.admins,
  summary text not null
);
alter table private.management_log enable row level security;
revoke all on private.management_log from public,anon,authenticated,service_role;
create index management_recent on private.management_log(recorded_at desc);
create index management_actor on private.management_log(admin_id);
create trigger lock_management_log before update or delete on private.management_log
  for each row execute function private.reject_change();

create function private.daily_hours(s private.store_settings,d date) returns text
language sql stable set search_path='' as $$
  select coalesce(s.hours->>to_char(d,'YYYY-MM-DD'),s.hours->>extract(isodow from d)::text,
    to_char(s.opens_at,'HH24:MI')||'-'||to_char(s.closes_at,'HH24:MI'))
$$;
revoke execute on function private.daily_hours(private.store_settings,date) from public,anon,authenticated,service_role;

create or replace function private.open_at(s private.store_settings, at_time timestamptz)
returns boolean language plpgsql stable set search_path='' as $$
declare t timestamp := at_time at time zone s.timezone;
  slot text := private.daily_hours(s,t::date);
begin
  if s.pause_until>at_time or s.mode='closed' then return false; end if;
  if s.mode='open' then return true; end if;
  if slot='off' then return false; end if;
  return t::time>=split_part(slot,'-',1)::time and t::time<split_part(slot,'-',2)::time;
end
$$;

create function private.daily_cash() returns jsonb
language sql stable set search_path='' as $$
  with bounds as (select date_trunc('day',now() at time zone 'Asia/Jakarta') at time zone 'Asia/Jakarta' as start_at),
  sales as (
    select o.channel,o.total,o.delivery_fee,p.method from private.orders o
    join private.payments p on p.order_id=o.id cross join bounds b
    where o.status='completed' and p.status='paid' and o.completed_at>=b.start_at
      and o.completed_at<b.start_at+interval '24 hours'
  )
  select jsonb_build_object(
    'day',to_char(now() at time zone 'Asia/Jakarta','YYYY-MM-DD'),
    'web',count(*) filter(where channel='web'),'pos',count(*) filter(where channel='pos'),
    'web_total',coalesce(sum(total) filter(where channel='web'),0)::text,
    'pos_total',coalesce(sum(total) filter(where channel='pos'),0)::text,
    'shipping',coalesce(sum(delivery_fee),0)::text,'sales',coalesce(sum(total-delivery_fee),0)::text,
    'total',coalesce(sum(total),0)::text,
    'cash',coalesce(sum(total) filter(where method='cash'),0)::text,
    'qris',coalesce(sum(total) filter(where method='qris'),0)::text,
    'transfer',coalesce(sum(total) filter(where method='transfer'),0)::text,
    'active',(select count(*) from private.orders where status not in ('completed','cancelled')),
    'cancelled',(select count(*) from private.order_events e cross join bounds b
      where e.event_type='order_status' and e.new_value='cancelled'
        and e.created_at>=b.start_at and e.created_at<b.start_at+interval '24 hours')
  ) from sales
$$;
revoke execute on function private.daily_cash() from public,anon,authenticated,service_role;

create function private.recent_activity() returns jsonb
language sql stable set search_path='' as $$
  select coalesce(jsonb_agg(r order by r.at desc),'[]') from (
    select recorded_at as at,summary from private.management_log
    union all
    select e.created_at,'#'||o.order_no||' · '||case e.new_value
      when 'paid' then 'Pembayaran dikonfirmasi' when 'unpaid' then 'Belum dibayar'
      when 'refund_due' then 'Perlu pengembalian' when 'refunded' then 'Pengembalian dikonfirmasi'
      when 'cancelled' then 'Pesanan dibatalkan' when 'completed' then 'Pesanan selesai'
      when 'preparing' then 'Mulai disiapkan' when 'ready' then 'Siap' when 'delivering' then 'Diantar'
      else 'Status diperbarui' end
    from private.order_events e join private.orders o on o.id=e.order_id
    where e.actor='admin' and e.event_type in ('payment_status','order_status')
    order by 1 desc limit 100
  ) r
$$;
revoke execute on function private.recent_activity() from public,anon,authenticated,service_role;

create or replace function api.get_catalog(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  s private.store_settings;
  hot uuid[] := private.badges((now() at time zone 'Asia/Jakarta')::date);
begin
  perform private.fields(p,'');
  select * into strict s from private.store_settings;
  return jsonb_build_object(
    'store', (to_jsonb(s)-'mode'-'pause_reason'-'pause_until') || jsonb_build_object('open',private.open_at(s,now()),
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

create or replace function api.save_catalog(p jsonb, actor uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  action text := p->>'action';
  target uuid := (p->>'id')::uuid;
  category uuid;
  product private.products;
  option_row jsonb;
  changed int;
  previous private.products;
begin
  perform private.admin(actor);
  perform 1 from private.store_settings where id=1 for update;
  if target is not null then select * into previous from private.products where id=target; end if;
  case action
    when 'read' then
      perform private.fields(p,'action');
      return api.get_catalog('{}') || jsonb_build_object(
        'options',(select coalesce(jsonb_agg(o order by name),'[]') from private.options o));
    when 'bulk' then
      perform private.fields(p,'action ids available');
      perform private.require(jsonb_typeof(p->'available')='boolean' and jsonb_array_length(p->'ids') between 1 and 500);
      update private.products set available=(p->>'available')::boolean,updated_at=clock_timestamp()
        where id in (select value::uuid from jsonb_array_elements_text(p->'ids')) and archived_at is null;
      get diagnostics changed = row_count;
      perform private.require(changed=jsonb_array_length(p->'ids'),'Daftar produk berubah. Muat ulang katalog.');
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
      perform private.fields(p,'action id category_id code name description price photo_path available noodle_choice_required options recommended position');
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
      if p ? 'recommended' or p ? 'position' then
        perform private.require(not (p ? 'recommended') or jsonb_typeof(p->'recommended')='boolean');
        update private.products set recommended=coalesce((p->>'recommended')::boolean,recommended),
          position=coalesce((p->>'position')::int,position) where id=target;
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
  insert into private.management_log(admin_id,summary) values(actor,case action
    when 'bulk' then changed||' produk ditandai '||case when (p->>'available')::boolean then 'tersedia' else 'habis' end
    when 'category' then 'Kategori diperbarui' when 'option' then 'Isian diperbarui'
    when 'archive' then previous.name||' diarsipkan'
    else coalesce(previous.name,product.name)||' · '||
      case when previous.price is distinct from (p->>'price')::bigint and p ? 'price'
        then coalesce('Rp'||previous.price||' → ','')||'Rp'||(p->>'price')||' · ' else '' end||
      case when (p->>'available')::boolean then 'Tersedia' else 'Habis' end end);
  return jsonb_build_object('id',target);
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
    when 'receipt' then
      perform private.fields(p,'action thanks');
      perform private.require(jsonb_typeof(p->'thanks')='string');
      update private.store_settings set thanks=nullif(btrim(p->>'thanks'),''),updated_at=clock_timestamp() where id=1;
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
      when 'receipt' then 'Pesan struk diperbarui'
      when 'pause' then case when finish is null then 'Jeda diakhiri' else 'Jeda hingga '||to_char(finish at time zone 'Asia/Jakarta','DD/MM HH24:MI')||' WIB' end
      when 'payment' then 'Pembayaran '||upper(p->>'method')||case when (p->>'enabled')::boolean then ' aktif' else ' nonaktif' end
      else 'Pengiriman dan kemasan diperbarui' end);
  end if;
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

create or replace function private.thread(target uuid) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'guest_seen',coalesce(f.guest_seen,0),'admin_seen',coalesce(f.admin_seen,0),
    'reply',f.reply,'eta',coalesce(f.prep,(select eta_minutes from private.store_settings limit 1)),
    'prep_at',f.prep_at,
    'shop',(select jsonb_build_object('name',name,'address',address,'whatsapp',whatsapp,'logo_path',logo_path,'thanks',thanks,'busy',busy)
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

create or replace function api.admin_message(p jsonb,actor uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare target uuid := (p->>'order_id')::uuid;
  answer text := btrim(p->>'reply');
begin
  perform private.admin(actor);
  if p->>'kind'='estimate' then
    perform private.fields(p,'order_id kind minutes');
    perform private.require((p->>'minutes')::int in (10,15,20,30,45));
    perform 1 from private.orders where id=target and status in ('new','preparing') for update;
    perform private.require(found,'Pesanan sudah tidak dalam tahap persiapan.');
    insert into private.order_feedback(order_id,prep,prep_at) values(target,(p->>'minutes')::int,clock_timestamp())
      on conflict(order_id) do update set prep=excluded.prep,prep_at=excluded.prep_at;
    insert into private.order_events(order_id,actor,admin_id,event_type,new_value)
      values(target,'admin',actor,'estimate',p->>'minutes');
    return jsonb_build_object('saved',true);
  end if;
  if p->>'kind'='read' then return private.read_chat(target,actor,p-'order_id'); end if;
  if p->>'kind'='reviews' then
    perform private.fields(p,'kind');
    return (select coalesce(jsonb_agg(jsonb_build_object('order_id',r.order_id,'number',o.order_no,
      'at',r.created_at,'rating',r.rating,'body',r.body,'reply',f.reply,'follow',coalesce(f.follow_up,false))
      order by r.created_at desc),'[]')
      from private.order_messages r join private.orders o on o.id=r.order_id
      left join private.order_feedback f using(order_id) where r.kind='review');
  end if;
  if p->>'kind' in ('reply','follow') then
    perform private.require(exists(select from private.order_messages where order_id=target and kind='review'));
    if p->>'kind'='reply' then
      perform private.fields(p,'order_id kind reply');
      perform private.require(jsonb_typeof(p->'reply')='string' and length(answer)<=500 and answer ~ '[^[:space:]]');
      insert into private.order_feedback(order_id,reply) values(target,answer)
        on conflict(order_id) do update set reply=excluded.reply;
    else
      perform private.fields(p,'order_id kind follow');
      perform private.require(jsonb_typeof(p->'follow')='boolean');
      insert into private.order_feedback(order_id,follow_up) values(target,(p->>'follow')::boolean)
        on conflict(order_id) do update set follow_up=excluded.follow_up;
    end if;
    return jsonb_build_object('saved',true);
  end if;
  perform private.require(p->>'kind' in ('chat','image'));
  return private.order_message(target,actor,p-'order_id');
end
$$;

create or replace function api.list_orders(p jsonb,actor uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  tab text := coalesce(p->>'tab','active');
  term text := lower(btrim(coalesce(p->>'search','')));
begin
  perform private.admin(actor);
  perform private.fields(p,'tab search review');
  perform private.require(tab in ('active','completed','cancelled'));
  return (select coalesce(jsonb_agg(jsonb_build_object(
    'id',o.id,'order_no',o.order_no,'customer_name',o.customer_name,'channel',o.channel,
    'created_at',o.created_at,'status',o.status,'service',o.service,'total',o.total::text,
    'review_at',case when pay.status='pending_review' then
      (select max(created_at) from private.order_events where order_id=o.id and event_type='payment_status' and new_value='pending_review') end,
    'method',pay.method,'payment_status',pay.status,
    'awaiting_reply',coalesce((select sender='guest' from private.order_messages
      where order_id=o.id and kind='chat' order by created_at desc,id desc limit 1),false),
    'rating',(select rating from private.order_messages where order_id=o.id and kind='review'),
    'qty',(select sum(qty) from private.order_items i where i.order_id=o.id)
  ) order by case when tab='active' then o.created_at end, o.updated_at desc, o.id),'[]')
    from private.orders o join private.payments pay on pay.order_id=o.id
    where (case when tab='active' then o.status not in ('completed','cancelled') else o.status=tab end)
      and (not coalesce((p->>'review')::boolean,false) or pay.status='pending_review')
      and (strpos(o.order_no,term)>0 or strpos(lower(o.customer_name),term)>0));
end
$$;
