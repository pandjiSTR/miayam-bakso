-- Saat COMMIT, konteks pemanggil sudah kembali ke service_role yang tidak
-- boleh membaca tabel bisnis. Hanya pemicu internal ini yang perlu hak pemilik.
alter function private.check_order() security definer;
alter function private.check_rates() security definer;
revoke all on function private.check_order(), private.check_rates()
  from public, anon, authenticated, service_role;
