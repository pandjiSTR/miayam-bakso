-- Di SQL Editor, ganti penanda dengan UID pemilik dari Authentication > Users.
-- Simpan perubahan hanya di dashboard. Jangan salin kata sandi ke SQL.
do $$
declare
  pemilik constant uuid := 'GANTI_DENGAN_UID_PEMILIK';
begin
  if not exists (select from auth.users where id = pemilik and email_confirmed_at is not null) then
    raise exception 'Akun pemilik belum ada atau belum dikonfirmasi.';
  end if;
  insert into private.admins (user_id, active) values (pemilik, true)
    on conflict (user_id) do nothing;
  if not exists (select from private.admins where user_id = pemilik and active) then
    raise exception 'Pemilik nonaktif. Periksa izin terlebih dahulu.';
  end if;
exception when unique_violation then
  raise exception 'Sudah ada pemilik aktif lain.';
end
$$;
select count(*) as pemilik_aktif from private.admins where active;
