create or replace function api.get_sales_summary(p jsonb,actor uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'Asia/Jakarta')::date;
  first_day date := coalesce((p->>'from')::date,today);
  last_day date := coalesce((p->>'to')::date,today);
begin
  perform private.admin(actor);
  perform private.fields(p,'from to');
  perform private.require(isfinite(first_day) and isfinite(last_day) and first_day<=last_day,
    'Periksa periode laporan.');
  return (
    with sales as materialized (
      select o.id,o.order_no,o.completed_at,o.channel,o.service,pay.method,o.total,o.delivery_fee,
        o.subtotal_produk + o.packaging_fee as revenue,
        (o.completed_at at time zone 'Asia/Jakarta')::date as day
      from private.orders o join private.payments pay on pay.order_id=o.id
      where o.status='completed' and pay.status='paid'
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
      'orders',coalesce(jsonb_agg(jsonb_build_object('id',id,'order_no',order_no,'completed_at',completed_at,
        'channel',channel,'method',method,'service',service,'total',total::text)
        order by completed_at desc,id),'[]')
    ) from sales
  );
end
$$;

revoke execute on function api.get_sales_summary(jsonb,uuid) from public, anon, authenticated;
grant execute on function api.get_sales_summary(jsonb,uuid) to service_role;
