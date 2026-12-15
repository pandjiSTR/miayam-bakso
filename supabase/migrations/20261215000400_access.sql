revoke all on all tables in schema private, api from public, anon, authenticated, service_role;
revoke all on all sequences in schema private, api from public, anon, authenticated, service_role;
revoke all on all functions in schema private, api from public, anon, authenticated, service_role;

-- Hanya server yang mendapat akses skema untuk fungsi API pada fase berikutnya.
grant usage on schema api to service_role;
create function private.is_active_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select from private.admins where user_id = (select auth.uid()) and active
  )
$$;
revoke all on function private.is_active_admin() from public, anon, authenticated, service_role;
grant usage on schema private to authenticated;
grant execute on function private.is_active_admin() to authenticated;
grant select on private.order_events to authenticated;
create policy events_owner on private.order_events for select to authenticated
  using ((select private.is_active_admin()));

-- Hentikan migrasi bila publikasi tersebut sudah dipakai oleh tabel lain.
do $$
begin
  if not exists (select from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime with (publish = 'insert');
  elsif exists (select from pg_publication_tables where pubname = 'supabase_realtime')
    or exists (select from pg_publication where pubname = 'supabase_realtime' and puballtables)
    or exists (select from pg_publication_namespace n join pg_publication p on p.oid = n.pnpubid
      where p.pubname = 'supabase_realtime') then
    raise exception 'Publikasi Realtime sudah digunakan. Periksa proyek lokal.';
  else
    alter publication supabase_realtime set (publish = 'insert');
  end if;
end
$$;
alter publication supabase_realtime add table private.order_events;

-- Unduh foto lewat URL publik. Daftar berkas dan QR hanya untuk pemilik.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('product-photos','product-photos',true,5242880,array['image/jpeg','image/png','image/webp']),
  ('qris-demo','qris-demo',false,2097152,array['image/jpeg','image/png','image/webp']);

create policy manage_shop_images on storage.objects for all to authenticated
  using (bucket_id in ('product-photos','qris-demo') and (select private.is_active_admin()))
  with check (
    bucket_id in ('product-photos','qris-demo') and (select private.is_active_admin())
    and name ~* '\.(png|jpe?g|webp)$'
  );
