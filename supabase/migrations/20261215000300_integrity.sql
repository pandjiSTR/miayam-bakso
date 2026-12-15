-- Validasi terhadap katalog hanya saat penjualan. Perubahan katalog di masa
-- depan tidak ikut mengubah atau membatalkan snapshot transaksi lama.
create function private.check_item() returns trigger
language plpgsql set search_path = '' as $$
declare
  product private.products%rowtype;
  selected int;
  noodles int;
begin
  select * into strict product from private.products where id = new.product_id for share;
  if not product.available or product.kind <> new.kind
    or product.noodle_choice_required <> (new.noodle_choice is not null) then
    raise exception 'Produk tidak tersedia atau pilihan mi tidak sesuai.' using errcode = '23514';
  end if;

  select count(*), count(*) filter (where o.group_name = 'noodle')
    into selected, noodles
    from jsonb_array_elements(new.selected_options) item
    join private.product_options po on po.option_id = (item->>'id')::uuid
    join private.options o on o.id = po.option_id and o.name = item->>'name'
    where po.product_id = product.id;
  if selected <> jsonb_array_length(new.selected_options)
     or (new.noodle_choice = 'with' and noodles = 0)
     or (new.noodle_choice = 'without' and noodles <> 0) then
    raise exception 'Isian tidak sesuai dengan pilihan produk.' using errcode = '23514';
  end if;
  return new;
end
$$;
create trigger check_item after insert on private.order_items
  for each row execute function private.check_item();

-- Baris terkait boleh ditulis berurutan dalam satu transaksi.
create function private.check_order() returns trigger
language plpgsql set search_path = '' as $$
declare
  target uuid;
  sale private.orders%rowtype;
  payment private.payments%rowtype;
begin
  if tg_table_name = 'orders' then
    target := new.id;
  else
    target := new.order_id;
  end if;
  select * into strict sale from private.orders where id = target;
  select * into payment from private.payments where order_id = target;
  if not found or payment.amount <> sale.total
    or (sale.status = 'completed' and payment.status <> 'paid')
    or (sale.status in ('preparing','ready','delivering') and payment.method <> 'cash' and payment.status <> 'paid')
    or (payment.status in ('refund_due','refunded') and sale.status <> 'cancelled')
    or (sale.status = 'cancelled' and payment.status = 'paid') then
    raise exception 'Pembayaran tidak sesuai dengan pesanan.' using errcode = '23514';
  end if;

  if not exists (
    select from private.order_events e where e.order_id = target
      and (sale.channel <> 'pos' or e.actor = 'admin')
      and (sale.status <> 'cancelled' or e.new_value = 'cancelled')
  ) then
    raise exception 'Riwayat pesanan belum lengkap.' using errcode = '23514';
  end if;

  if not exists (
    select from private.order_items i where i.order_id = target
    having sum(i.unit_price * i.qty) = sale.subtotal_produk
      and sum(i.packaging_unit_fee * i.qty) = sale.packaging_fee
      and bool_and((i.packaging = 'none') = (sale.service = 'dine_in' or i.kind = 'drink'))
  ) then
    raise exception 'Rincian produk atau kemasan tidak sesuai.' using errcode = '23514';
  end if;
  return null;
end
$$;

create constraint trigger check_order after insert or update on private.orders
  deferrable initially deferred for each row execute function private.check_order();
create constraint trigger check_payment after insert or update on private.payments
  deferrable initially deferred for each row execute function private.check_order();
create constraint trigger check_items after insert on private.order_items
  deferrable initially deferred for each row execute function private.check_order();
revoke all on function private.check_item(), private.check_order() from public, anon, authenticated, service_role;
