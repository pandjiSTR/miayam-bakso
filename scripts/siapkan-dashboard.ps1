#requires -Version 7.2
# Susun satu transaksi untuk SQL Editor. Skrip ini tidak menghubungi Supabase.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$folder = Join-Path $root '.tools/dashboard'
[IO.Directory]::CreateDirectory($folder) | Out-Null
$migrations = @(Get-ChildItem "$root/supabase/migrations/*.sql" -File | Sort-Object Name)
if (!$migrations.Count) { throw 'Migrasi tidak ditemukan.' }
$parts = @(
  @'
-- Khusus proyek Supabase baru yang kosong, jalankan sekali melalui SQL Editor.
begin;
do $$
begin
  if to_regnamespace('private') is not null or to_regnamespace('api') is not null
     or exists (select from pg_tables where schemaname = 'public')
     or exists (select from storage.buckets)
     or exists (select from auth.users) then
    raise exception 'Proyek sudah berisi data atau skema aplikasi. Periksa target.';
  end if;
end
$$;
'@
  foreach ($file in $migrations) {
    "-- $($file.Name)"
    Get-Content -LiteralPath $file.FullName -Raw -Encoding utf8
  }
  '-- Data awal demo'
  Get-Content -LiteralPath "$root/supabase/seed.sql" -Raw -Encoding utf8
  @'
set constraints all immediate;
notify pgrst, 'reload schema';
commit;
select (select count(*) from private.products) as produk,
       (select count(*) from private.orders) as pesanan,
       (select count(*) from private.admins where active) as pemilik;
'@
)
$path = Join-Path $folder 'inisialisasi.sql'
Set-Content -LiteralPath $path -Value ($parts -join "`n`n") -Encoding utf8NoBOM
Write-Output "$($migrations.Count) migrasi dan data awal siap di $path"
