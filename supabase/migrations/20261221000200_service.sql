-- Metadata pesanan tanpa akses langsung dari browser.
create table private.order_feedback (
  order_id uuid primary key references private.orders,
  guest_seen int not null default 0 check(guest_seen between 0 and 200),
  admin_seen int not null default 0 check(admin_seen between 0 and 200),
  reply text check(length(reply) between 1 and 500),
  follow_up boolean not null default false
);
alter table private.order_feedback enable row level security;
revoke all on private.order_feedback from public,anon,authenticated,service_role;

create or replace function private.thread(target uuid) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object(
    'guest_seen',coalesce(f.guest_seen,0),'admin_seen',coalesce(f.admin_seen,0),
    'reply',f.reply,'eta',(select eta_minutes from private.store_settings limit 1),
    'timeline',(select coalesce(jsonb_agg(jsonb_build_object('at',created_at,'value',new_value)
      order by created_at,event_type),'[]') from private.order_events
      where order_id=target and (event_type='order_status' or (event_type='payment_status' and new_value='paid'))),
    'messages',(select coalesce(jsonb_agg(jsonb_build_object(
      'id',id,'created_at',created_at,'sender',sender,'kind',kind,'body',body,
      'has_photo',photo is not null,'rating',rating
    ) order by created_at,id),'[]') from private.order_messages where order_id=target))
  from (select target as order_id) x left join private.order_feedback f using(order_id)
$$;

-- Gunakan ID pesan terakhir yang benar-benar terlihat, bukan angka dari browser.
create function private.read_chat(target uuid,actor uuid,p jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare n int;
begin
  perform private.fields(p,'kind id');
  select count(*) into n from private.order_messages m
    join private.order_messages last_seen on last_seen.order_id=m.order_id and last_seen.id=(p->>'id')::uuid
    where m.order_id=target and m.kind='chat' and last_seen.kind='chat'
      and (m.created_at,m.id)<=(last_seen.created_at,last_seen.id);
  perform private.require(n>0);
  insert into private.order_feedback as f(order_id,guest_seen,admin_seen)
    values(target,case when actor is null then n else 0 end,case when actor is not null then n else 0 end)
    on conflict(order_id) do update set guest_seen=greatest(f.guest_seen,excluded.guest_seen),
      admin_seen=greatest(f.admin_seen,excluded.admin_seen)
    where f.guest_seen<excluded.guest_seen or f.admin_seen<excluded.admin_seen;
  if found then
    insert into private.order_events(order_id,actor,admin_id,event_type,new_value)
      values(target,case when actor is null then 'guest' else 'admin' end,actor,'message','read');
  end if;
  return jsonb_build_object('seen',n);
end
$$;
revoke execute on function private.read_chat(uuid,uuid,jsonb) from public,anon,authenticated,service_role;

create or replace function api.guest_message(p jsonb,proof text) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if p->>'kind'='read' then return private.read_chat(private.guest_id(proof),null,p); end if;
  perform private.require(p->>'kind' in ('chat','image','review'));
  return private.order_message(private.guest_id(proof),null,p);
end
$$;

create or replace function api.admin_message(p jsonb,actor uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare target uuid := (p->>'order_id')::uuid;
  answer text := btrim(p->>'reply');
begin
  perform private.admin(actor);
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

create or replace function api.get_reviews(p jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.fields(p,'');
  return (select jsonb_build_object('count',count(*),'average',round(avg(rating),1),
    'recent',(select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('body',r.body,'rating',r.rating,'reply',r.reply))),'[]')
      from (select body,rating,reply from private.order_messages left join private.order_feedback using(order_id) where kind='review' and (body<>'' or reply is not null)
        order by created_at desc limit 10) r))
    from private.order_messages where kind='review');
end
$$;


create or replace function api.get_sales_summary(p jsonb,actor uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Jakarta')::date;
  first_day date := coalesce((p->>'from')::date,today);
  last_day date := coalesce((p->>'to')::date,today);
begin
  perform private.admin(actor);
  perform private.fields(p,'from to method channel service');
  perform private.require((not (p ? 'method') or p->>'method' in ('cash','transfer','qris'))
    and (not (p ? 'channel') or p->>'channel' in ('web','pos'))
    and (not (p ? 'service') or p->>'service' in ('dine_in','delivery','pickup')));
  perform private.require(isfinite(first_day) and isfinite(last_day) and first_day<=last_day,
    'Periksa periode laporan.');
  return (
    with sales as materialized (
      select o.id,o.order_no,o.completed_at,o.channel,o.service,pay.method,o.total,o.delivery_fee,
        o.subtotal_produk + o.packaging_fee as revenue,
        (o.completed_at at time zone 'Asia/Jakarta')::date as day
      from private.orders o join private.payments pay on pay.order_id=o.id
      where o.status='completed' and pay.status='paid'
        and (p->>'method' is null or pay.method=p->>'method')
        and (p->>'channel' is null or o.channel=p->>'channel')
        and (p->>'service' is null or o.service=p->>'service')
        and o.completed_at>=first_day::timestamp at time zone 'Asia/Jakarta'
        and o.completed_at<(last_day+1)::timestamp at time zone 'Asia/Jakarta'
    ), products as (
      select i.product_id,i.kind,sum(i.qty) units,
        (array_agg(i.product_name order by s.completed_at desc,i.id))[1] as name
      from sales s join private.order_items i on i.order_id=s.id group by i.product_id,i.kind
    )
    select jsonb_build_object(
      'revenue',coalesce(sum(revenue),0)::text,'transactions',count(*),
      'average',coalesce(round(avg(revenue)),0)::text,'delivery_fee',coalesce(sum(delivery_fee),0)::text,
      'food_qty',(select coalesce(sum(units),0)::text from products where kind='food'),
      'active',(select count(*) from private.orders where status not in ('completed','cancelled')),
      -- Satu hari memakai jam selesai WIB. Ongkir dan kembalian tidak termasuk omzet.
      'hourly',case when first_day=last_day then (
        select coalesce(jsonb_agg(h order by hour),'[]') from (
          select extract(hour from completed_at at time zone 'Asia/Jakarta')::int as hour,
            sum(revenue)::text as revenue
          from sales group by 1
        ) h
      ) else '[]'::jsonb end,
      'trend',(select coalesce(jsonb_agg(d order by day),'[]') from
        (select day,sum(revenue)::text revenue from sales group by day) d),
      'products',(select coalesce(jsonb_agg(to_jsonb(pr)||jsonb_build_object('units',units::text)
          order by units desc,product_id),'[]') from products pr),
      'methods',(select coalesce(jsonb_object_agg(method,n),'{}') from
        (select method,count(*) n from sales group by method) m),
      'services',(select coalesce(jsonb_object_agg(service,n),'{}') from
        (select service,count(*) n from sales group by service) v),
      'cancelled',(select coalesce(jsonb_agg(jsonb_build_object('number',o.order_no,'reason',e.reason,
        'at',e.created_at) order by e.created_at desc),'[]')
        from private.order_events e join private.orders o on o.id=e.order_id
        join private.payments pay on pay.order_id=o.id
        where e.event_type='order_status' and e.new_value='cancelled'
          and e.created_at>=first_day::timestamp at time zone 'Asia/Jakarta'
          and e.created_at<(last_day+1)::timestamp at time zone 'Asia/Jakarta'
          and (p->>'method' is null or pay.method=p->>'method')
          and (p->>'channel' is null or o.channel=p->>'channel')
          and (p->>'service' is null or o.service=p->>'service')),
      'orders',coalesce(jsonb_agg(jsonb_build_object('id',id,'order_no',order_no,'completed_at',completed_at,
        'channel',channel,'method',method,'service',service,'total',total::text)
        order by completed_at desc,id),'[]')
    ) from sales
  );
end
$$;

revoke execute on function api.get_sales_summary(jsonb,uuid) from public, anon, authenticated;
grant execute on function api.get_sales_summary(jsonb,uuid) to service_role;
