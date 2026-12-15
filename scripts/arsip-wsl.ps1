#requires -Version 7.2
# Cadangan pribadi satu distribusi. Aliran tar tetap di memori dan tidak ditulis sebagai teks terbuka.
param([Parameter(Mandatory)][ValidateSet('Simpan','Periksa','UjiImpor','Pulihkan')][string]$Aksi)
$ErrorActionPreference = 'Stop'
if (-not $IsWindows) { throw 'Jalankan dari PowerShell 7 di Windows.' }
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$dir = Join-Path $root '.tools\cadangan'
$archive = Join-Path $dir 'PakDodo-F4.tar.gz.dpapi'
$wsl = Join-Path $env:SystemRoot 'System32\wsl.exe'
$scope = [Security.Cryptography.DataProtectionScope]::CurrentUser
$hash = [Security.Cryptography.IncrementalHash]::CreateHash([Security.Cryptography.HashAlgorithmName]::SHA256)
$block = 4MB

function Start-ProjectWslPipe([string[]]$Arguments, [bool]$Export) {
  $start = [Diagnostics.ProcessStartInfo]::new($wsl)
  $start.UseShellExecute = $false
  $start.CreateNoWindow = $true
  $start.RedirectStandardOutput = $Export
  $start.RedirectStandardInput = -not $Export
  foreach ($value in $Arguments) { $start.ArgumentList.Add($value) }
  return [Diagnostics.Process]::Start($start)
}

function Save-ProjectArchive {
  if (Test-Path -LiteralPath $archive) { throw 'Cadangan sudah ada. Berkas lama tidak ditimpa.' }
  [IO.Directory]::CreateDirectory($dir) | Out-Null
  $writer = [IO.BinaryWriter]::new([IO.File]::Open($archive+'.partial',[IO.FileMode]::CreateNew))
  try {
    $process = Start-ProjectWslPipe @('--export','PakDodo-F4','-') $true
    $inputStream = $process.StandardOutput.BaseStream
    $buffer = [byte[]]::new($block)
    $total = 0L
    while ($true) {
      $length = 0
      while ($length -lt $block) {
        $read = $inputStream.Read($buffer, $length, $block - $length)
        if ($read -eq 0) { break }
        $length += $read
      }
      if ($length -eq 0) { break }
      $hash.AppendData($buffer,0,$length)
      $total += $length
      $compressed = [IO.MemoryStream]::new()
      $gzip = [IO.Compression.GZipStream]::new($compressed,[IO.Compression.CompressionLevel]::Fastest,$true)
      $gzip.Write($buffer,0,$length)
      $gzip.Dispose()
      $cipher = [Security.Cryptography.ProtectedData]::Protect($compressed.ToArray(),$null,$scope)
      $compressed.Dispose()
      $writer.Write([int]$cipher.Length)
      $writer.Write($cipher)
    }
    $process.WaitForExit()
    if ($process.ExitCode -ne 0 -or $total -lt $block) { throw 'Ekspor gagal atau tidak lengkap.' }
    $writer.Write([int]0)
    $writer.Write([Security.Cryptography.ProtectedData]::Protect($hash.GetHashAndReset(),$null,$scope))
  } finally {
    $writer.Dispose()
    if ($process) { $process.Dispose() }
  }
  [IO.File]::Move($archive+'.partial',$archive)
  Write-Output "Ekspor terenkripsi selesai. Ukuran tar asli $total byte."
}

function Read-ProjectArchive([IO.Stream]$Destination) {
  $reader = [IO.BinaryReader]::new([IO.File]::OpenRead($archive))
  $total = 0L
  try {
    while (($size = $reader.ReadInt32()) -ne 0) {
      if ($size -lt 1 -or $size -gt 2*$block) { throw 'Ukuran blok cadangan tidak sah.' }
      $plain = [Security.Cryptography.ProtectedData]::Unprotect($reader.ReadBytes($size),$null,$scope)
      $stream = [IO.MemoryStream]::new($plain)
      $gzip = [IO.Compression.GZipStream]::new($stream,[IO.Compression.CompressionMode]::Decompress)
      $decoded = [IO.MemoryStream]::new()
      $gzip.CopyTo($decoded)
      $gzip.Dispose()
      $bytes = $decoded.ToArray()
      $decoded.Dispose()
      if ($bytes.Length -lt 1 -or $bytes.Length -gt $block) { throw 'Isi blok tidak sah.' }
      $hash.AppendData($bytes)
      $total += $bytes.Length
      if ($Destination) { $Destination.Write($bytes,0,$bytes.Length) }
    }
    $expected = [Security.Cryptography.ProtectedData]::Unprotect($reader.ReadBytes(8192),$null,$scope)
    if ($total -lt $block -or [Convert]::ToHexString($expected) -ne [Convert]::ToHexString($hash.GetHashAndReset())) {
      throw 'Pemeriksaan integritas gagal.'
    }
    Write-Output "Dekripsi dan SHA-256 tar cocok untuk $total byte."
  } finally { $reader.Dispose() }
}

try {
  if ($Aksi -eq 'Simpan') { Save-ProjectArchive }
  Read-ProjectArchive $null
  if ($Aksi -in 'UjiImpor','Pulihkan') {
    $test = $Aksi -eq 'UjiImpor'
    $name = if ($test) { 'PakDodo-F9-Cek' } else { 'PakDodo-F4' }
    $target = Join-Path $root $(if ($test) { '.tools\cek-pemulihan' } else { '.tools\wsl-f4\distro' })
    if (Test-Path -LiteralPath $target) { throw 'Lokasi pemulihan sudah terisi.' }
    [IO.Directory]::CreateDirectory($target) | Out-Null
    $process = Start-ProjectWslPipe @('--import',$name,$target,'-','--version','2') $false
    try {
      Read-ProjectArchive $process.StandardInput.BaseStream
      $process.StandardInput.Close()
      $process.WaitForExit()
      if ($process.ExitCode -ne 0) { throw 'Impor WSL gagal.' }
      Write-Output "Impor $name selesai."
    } finally { $process.Dispose() }
  }
} finally { $hash.Dispose() }
