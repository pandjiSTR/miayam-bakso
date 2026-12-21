#requires -Version 7.2
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$bin = Join-Path $env:ProgramFiles 'PostgreSQL\17\bin'
if (-not (Test-Path "$bin\initdb.exe")) {
    $bin = Split-Path (Get-Command initdb.exe -ErrorAction Stop).Source
}
if ((& "$bin\postgres.exe" --version) -notmatch 'PostgreSQL\) 17\.') {
    throw 'Uji ini memerlukan PostgreSQL 17.'
}

# Jangan pakai layanan, port, kata sandi atau direktori data PostgreSQL pengguna.
$base = (New-Item -ItemType Directory -Force -Path "$root\.tools").FullName
$dir = Join-Path $base ('pg-test-' + [guid]::NewGuid().ToString('N'))
$data = Join-Path $dir 'data'
$oldEncoding = $env:PGCLIENTENCODING
$oldPassword = $env:PGPASSWORD
$oldHostAddr = $env:PGHOSTADDR
$running = $false
function Invoke-TestSql([string] $File) {
    Write-Host "Menguji $(Split-Path $File -Leaf)"
    & "$bin\psql.exe" -X -q -w -v ON_ERROR_STOP=1 -h 127.0.0.1 -p $port -U tester -d postgres -1 -f $File
    if ($LASTEXITCODE) { throw "Gagal menjalankan $File." }
}

New-Item -ItemType Directory -Path $dir | Out-Null
try {
    $env:PGCLIENTENCODING = 'UTF8'
    $env:PGPASSWORD = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
    $env:PGHOSTADDR = '127.0.0.1'
    $pwfile = Join-Path $dir 'init.pw'
    Set-Content -LiteralPath $pwfile -Value $env:PGPASSWORD -Encoding ascii
    & "$bin\initdb.exe" -D $data -U tester --locale=C --encoding=UTF8 --auth=scram-sha-256 --pwfile=$pwfile --no-sync | Out-Null
    Remove-Item -LiteralPath $pwfile
    if ($LASTEXITCODE) { throw 'Inisialisasi klaster uji gagal.' }

    $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
    $listener.Start()
    $port = $listener.LocalEndpoint.Port
    $listener.Stop()
    & "$bin\pg_ctl.exe" -D $data -l "$dir\server.log" -o "-p $port -h 127.0.0.1 -c wal_level=logical" -w start
    if ($LASTEXITCODE) { throw 'Klaster uji gagal dimulai.' }
    $running = $true
    Invoke-TestSql "$root\tests\database\bootstrap.sql"
    Get-ChildItem "$root\supabase\migrations\*.sql" | Sort-Object Name | ForEach-Object {
        Invoke-TestSql $_.FullName
    }
    Invoke-TestSql "$root\supabase\seed.sql"
    Invoke-TestSql "$root\tests\database\verify.sql"
    Write-Host 'Uji PostgreSQL selesai.'
} finally {
    $env:PGCLIENTENCODING = $oldEncoding
    $env:PGPASSWORD = $oldPassword
    $env:PGHOSTADDR = $oldHostAddr
    if ($running) {
        & "$bin\pg_ctl.exe" -D $data -m fast -w stop
        if ($LASTEXITCODE) { throw 'Klaster uji belum berhenti.' }
    }
    $target = Get-Item -LiteralPath $dir
    if ($target.Parent.FullName -ne $base -or $target.Name -notmatch '^pg-test-[0-9a-f]{32}$' -or $target.LinkType) {
        throw 'Lokasi pembersihan klaster tidak sesuai.'
    }
    Remove-Item -LiteralPath $target.FullName -Recurse -Force
}
