-- Khusus Studio lokal setelah membuat dan mengonfirmasi akun demo melalui Auth.
-- Tidak dijalankan oleh migrasi atau seed. Jangan aktifkan ulang akun yang dicabut.
do $$
declare
  owner_id uuid;
begin
  select id into strict owner_id from auth.users
    where email = 'pemilik@example.invalid' and email_confirmed_at is not null;

  insert into private.admins (user_id, active) values (owner_id, true)
    on conflict (user_id) do nothing;
  if not exists (select from private.admins where user_id = owner_id and active) then
    raise exception 'Pemilik demo sudah dinonaktifkan.';
  end if;
exception
  when no_data_found or too_many_rows then
    raise exception 'Periksa akun pemilik demo yang dikonfirmasi melalui Auth lokal.';
  when unique_violation then
    raise exception 'Sudah ada pemilik aktif lain.';
end
$$;
