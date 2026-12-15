create function private.guest_id(proof text) returns uuid
language plpgsql stable set search_path = '' as $$
declare target uuid;
begin
  select id into target from private.orders where token_hash=decode(proof,'hex') and channel='web';
  if not found then raise insufficient_privilege; end if;
  return target;
end
$$;

create function api.get_guest_order(p jsonb,proof text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.fields(p,'');
  return private.receipt(private.guest_id(proof));
end
$$;

create function api.get_admin_order(p jsonb,actor uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare result jsonb;
begin
  perform private.admin(actor);
  perform private.fields(p,'order_id order_no');
  perform private.require(num_nonnulls(p->>'order_id',p->>'order_no')=1);
  select private.receipt(id,true) into result from private.orders
    where id=(p->>'order_id')::uuid or order_no=p->>'order_no';
  perform private.require(result is not null,'Pesanan tidak ditemukan.');
  return result;
end
$$;

create function api.list_orders(p jsonb,actor uuid) returns jsonb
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
    'qty',(select sum(qty) from private.order_items i where i.order_id=o.id)
  ) order by case when tab='active' then o.created_at end, o.updated_at desc, o.id),'[]')
    from private.orders o join private.payments pay on pay.order_id=o.id
    where (case when tab='active' then o.status not in ('completed','cancelled') else o.status=tab end)
      and (not coalesce((p->>'review')::boolean,false) or pay.status='pending_review')
      and (strpos(o.order_no,term)>0 or strpos(lower(o.customer_name),term)>0));
end
$$;

create function private.change_payment(target uuid, actor uuid, expected text, desired text,
  cash bigint, confirmed boolean) returns jsonb
language plpgsql set search_path = '' as $$
declare
  o private.orders;
  pay private.payments;
  stamp timestamptz;
begin
  select * into o from private.orders where id=target for update;
  select * into pay from private.payments where order_id=target for update;
  perform private.require(pay.status=expected and o.channel='web' and o.status<>'completed',
    'Status berubah. Muat ulang pesanan.');
  if o.status='cancelled' then
    perform private.require(actor is not null and expected='refund_due' and desired='refunded'
      and confirmed,'Konfirmasikan pengembalian manual.');
  elsif actor is null then
    perform private.require(pay.method<>'cash' and expected='unpaid' and desired='pending_review',
      'Pembayaran tidak dapat dilaporkan.');
  elsif pay.method='cash' then
    perform private.require(expected='unpaid' and desired='paid' and cash>=pay.amount,
      'Periksa status dan jumlah tunai.');
  else
    perform private.require(expected='pending_review' and desired in ('paid','unpaid') and cash is null,
      'Periksa status pembayaran digital.');
  end if;
  stamp := clock_timestamp();
  update private.payments set status=desired,
    cash_received=case when desired='paid' then cash else cash_received end,
    verified_at=case when desired='paid' then stamp else verified_at end,
    refunded_at=case when desired='refunded' then stamp else refunded_at end
    where order_id=target;
  update private.orders set updated_at=stamp where id=target;
  insert into private.order_events(order_id,actor,admin_id,event_type,old_value,new_value,created_at)
    values(target,case when actor is null then 'guest' else 'admin' end,actor,
      'payment_status',expected,desired,stamp);
  return private.receipt(target,actor is not null);
end
$$;

create function api.report_payment(p jsonb,proof text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.fields(p,'');
  return private.change_payment(private.guest_id(proof),null,'unpaid','pending_review',null,false);
end
$$;

create function api.set_payment_status(p jsonb,actor uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.admin(actor);
  perform private.fields(p,'order_id expected status cash_received confirmed');
  return private.change_payment((p->>'order_id')::uuid,actor,p->>'expected',p->>'status',
    (p->>'cash_received')::bigint,p->'confirmed'='true');
end
$$;

create function api.set_order_status(p jsonb,actor uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  o private.orders;
  pay private.payments;
  desired text := p->>'status';
  reason text := nullif(btrim(p->>'reason'),'');
  stamp timestamptz;
begin
  perform private.admin(actor);
  perform private.fields(p,'order_id expected status reason');
  select * into o from private.orders where id=(p->>'order_id')::uuid for update;
  select * into pay from private.payments where order_id=o.id for update;
  perform private.require(o.status=p->>'expected' and o.status not in ('completed','cancelled'),
    'Status berubah. Muat ulang pesanan.');
  stamp := clock_timestamp();
  if desired='cancelled' then
    perform private.require(reason is not null and jsonb_typeof(p->'reason')='string',
      'Alasan pembatalan wajib diisi.');
    if pay.status in ('paid','pending_review') then
      update private.payments set status=case when pay.status='paid' then 'refund_due' else 'unpaid' end
        where order_id=o.id;
      insert into private.order_events(order_id,actor,admin_id,event_type,old_value,new_value,created_at)
        values(o.id,'admin',actor,'payment_status',pay.status,
          case when pay.status='paid' then 'refund_due' else 'unpaid' end,stamp);
    end if;
  else
    perform private.require(desired=case o.status
      when 'new' then 'preparing' when 'preparing' then 'ready'
      when 'ready' then case when o.service='delivery' then 'delivering' else 'completed' end
      when 'delivering' then 'completed' end,'Urutan status tidak sesuai.');
    perform private.require(pay.status='paid' or (pay.method='cash' and desired<>'completed'),
      'Pembayaran harus lunas.');
  end if;
  update private.orders set status=desired,updated_at=stamp,
    completed_at=case when desired='completed' then stamp end where id=o.id;
  insert into private.order_events(order_id,actor,admin_id,event_type,old_value,new_value,reason,created_at)
    values(o.id,'admin',actor,'order_status',o.status,desired,
      case when desired='cancelled' then reason end,stamp);
  return private.receipt(o.id,true);
end
$$;


revoke execute on all functions in schema private, api from public, anon, authenticated, service_role;
grant execute on function private.is_active_admin() to authenticated;
grant execute on all functions in schema api to service_role;
