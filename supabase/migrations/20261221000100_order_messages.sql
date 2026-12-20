-- Batasi isian Mi Ayam tanpa mengubah snapshot pesanan yang sudah dibuat.
delete from private.product_options po using private.products pr
where po.product_id=pr.id and pr.category_id='10000000-0000-4000-8000-000000000001'
  and po.option_id not in ('20000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000006');

insert into private.product_options(product_id,option_id,default_selected)
select pr.id,opt.id,opt.name='Sawi' from private.products pr cross join private.options opt
where pr.category_id='10000000-0000-4000-8000-000000000001'
  and opt.id in ('20000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000006')
on conflict do nothing;

-- Terapkan batas yang sama saat pemilik menyimpan perubahan katalog.
create function private.check_chicken_option() returns trigger
language plpgsql set search_path='' as $$
begin
  if new.option_id not in ('20000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000006')
    and exists(select from private.products where id=new.product_id
      and category_id='10000000-0000-4000-8000-000000000001') then
    raise exception 'Isian Mi Ayam hanya sawi dan bawang goreng.';
  end if;
  return new;
end
$$;
revoke execute on function private.check_chicken_option() from public,anon,authenticated,service_role;
create trigger check_chicken_option before insert or update on private.product_options
  for each row execute function private.check_chicken_option();

-- Simpan JPEG kecil di transaksi yang sama dengan pesan atau laporan pembayaran.
-- Hanya metadata yang ikut dibaca saat halaman status diperbarui.
create table private.order_messages (
  order_id uuid not null references private.orders,
  id uuid not null,
  created_at timestamptz not null default clock_timestamp(),
  sender text not null check (sender in ('admin','guest')),
  kind text not null check (kind in ('chat','proof','review')),
  body text not null check (length(body)<=500),
  photo bytea check (octet_length(photo) between 100 and 393216 and
    substring(photo from 1 for 3)=decode('ffd8ff','hex') and
    substring(photo from octet_length(photo)-1)=decode('ffd9','hex')),
  rating smallint check (rating between 1 and 5),
  primary key(order_id,id),
  check ((kind='review')=(rating is not null)),
  check (kind='chat' or sender='guest'),
  check (case kind when 'review' then photo is null
    when 'proof' then photo is not null and body=''
    else photo is not null or btrim(body)<>'' end)
);
alter table private.order_messages enable row level security;
revoke all on private.order_messages from public, anon, authenticated, service_role;
create index messages_order_time on private.order_messages(order_id,created_at,id);
create unique index review_per_order on private.order_messages(order_id) where kind='review';
create index latest_reviews on private.order_messages(created_at desc) where kind='review';

create function private.thread(target uuid) returns jsonb
language sql stable set search_path='' as $$
  select jsonb_build_object('messages',coalesce(jsonb_agg(jsonb_build_object(
    'id',id,'created_at',created_at,'sender',sender,'kind',kind,'body',body,
    'has_photo',photo is not null,'rating',rating
  ) order by created_at,id),'[]')) from private.order_messages where order_id=target
$$;

create or replace function api.get_guest_order(p jsonb,proof text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare target uuid := private.guest_id(proof);
begin
  perform private.fields(p,'');
  return private.receipt(target) || private.thread(target);
end
$$;

create or replace function api.get_admin_order(p jsonb,actor uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  perform private.admin(actor);
  perform private.fields(p,'order_id order_no');
  perform private.require(num_nonnulls(p->>'order_id',p->>'order_no')=1);
  select private.receipt(id,true) || private.thread(id) into result from private.orders
    where id=(p->>'order_id')::uuid or order_no=p->>'order_no';
  perform private.require(result is not null,'Pesanan tidak ditemukan.');
  return result;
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

create function private.order_message(target uuid,actor uuid,p jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare
  msg_id uuid := (p->>'id')::uuid;
  action text := p->>'kind';
  author text := case when actor is null then 'guest' else 'admin' end;
  content text := btrim(coalesce(p->>'body',''));
  stars smallint := (p->>'rating')::smallint;
  picture bytea := decode(p->>'photo','base64');
  current_status text;
  previous private.order_messages;
begin
  perform private.fields(p,'id kind body photo rating');
  perform private.require(msg_id is not null and jsonb_typeof(p->'id')='string');
  if action='image' then
    select photo into picture from private.order_messages where order_id=target and id=msg_id;
    perform private.require(picture is not null,'Gambar tidak tersedia.');
    return jsonb_build_object('photo',replace(encode(picture,'base64'),chr(10),''));
  end if;

  perform private.require((not p?'body' or jsonb_typeof(p->'body')='string')
    and length(content)<=500 and (action='chat' or actor is null));
  select status into current_status from private.orders where id=target and channel='web' for update;
  perform private.require(found);
  select * into previous from private.order_messages where order_id=target and id=msg_id;
  if found then
    perform private.require(previous.sender=author and previous.kind=action and previous.body=content
      and previous.photo is not distinct from picture and previous.rating is not distinct from stars);
    return jsonb_build_object('id',msg_id);
  end if;

  if action='review' then
    perform private.require(current_status='completed' and stars between 1 and 5
      and picture is null,'Ulasan memerlukan pesanan selesai dan nilai 1–5.');
    perform private.require(not exists(select from private.order_messages where order_id=target and kind='review'),
      'Pesanan ini sudah diulas.');
  elsif action='proof' then
    perform private.require(picture is not null and content='' and stars is null,'Lampirkan bukti pembayaran.');
    perform private.change_payment(target,null,'unpaid','pending_review',null,false);
  else
    perform private.require(action='chat' and stars is null and (content ~ '[^[:space:]]' or picture is not null));
    perform private.require(current_status not in ('completed','cancelled'),'Percakapan pesanan ini sudah ditutup.');
    perform private.require((select count(*)<100 and (picture is null or count(photo)<10)
      from private.order_messages where order_id=target and sender=author and kind='chat'),
      'Batas percakapan tercapai. Maksimal 100 pesan dan 10 gambar per pengirim.');
  end if;

  insert into private.order_messages(order_id,id,sender,kind,body,photo,rating)
    values(target,msg_id,author,action,content,picture,stars);
  if action<>'proof' then
    insert into private.order_events(order_id,actor,admin_id,event_type,new_value)
      values(target,author,actor,'message',action);
  end if;
  return jsonb_build_object('id',msg_id);
end
$$;

create or replace function api.report_payment(p jsonb,proof text) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  perform private.fields(p,'id photo');
  return private.order_message(private.guest_id(proof),null,p||'{"kind":"proof"}');
end
$$;

create function api.guest_message(p jsonb,proof text) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  perform private.require(p->>'kind' in ('chat','image','review'));
  return private.order_message(private.guest_id(proof),null,p);
end
$$;

create function api.admin_message(p jsonb,actor uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  perform private.admin(actor);
  perform private.require(p->>'kind' in ('chat','image'));
  return private.order_message((p->>'order_id')::uuid,actor,p-'order_id');
end
$$;

-- Ulasan publik tidak memuat identitas pelanggan, waktu atau nomor pesanan.
create function api.get_reviews(p jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform private.fields(p,'');
  return (select jsonb_build_object('count',count(*),'average',round(avg(rating),1),
    'recent',(select coalesce(jsonb_agg(jsonb_build_object('body',r.body,'rating',r.rating)),'[]')
      from (select body,rating from private.order_messages where kind='review' and body<>''
        order by created_at desc limit 10) r))
    from private.order_messages where kind='review');
end
$$;

revoke execute on function private.thread(uuid), private.order_message(uuid,uuid,jsonb),
  api.admin_message(jsonb,uuid),api.guest_message(jsonb,text),api.get_reviews(jsonb)
  from public,anon,authenticated,service_role;
grant execute on function api.admin_message(jsonb,uuid),api.guest_message(jsonb,text),api.get_reviews(jsonb)
  to service_role;
