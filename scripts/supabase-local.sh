#!/bin/bash
# Khusus distribusi WSL milik proyek. Jangan jalankan pada server bersama.
set -euo pipefail
umask 077
if [[ ${WSL_DISTRO_NAME:-} != PakDodo-F4 || $EUID != 0 ]]; then
  echo 'Jalankan melalui WSL PakDodo-F4 sebagai root.' >&2
  exit 1
fi
root=$(cd "$(dirname "$0")/.." && pwd)
case "${1:-}" in
  demo) target=app; state=/root/stack.json ;;
  test) target=uji; state=/root/uji.json ;;
  *) echo 'Pilih demo atau test.' >&2; exit 1 ;;
esac
cd "/home/pakdodo/$target"
export SUPABASE_TELEMETRY_DISABLED=1 DO_NOT_TRACK=1
export SUPABASE_EXPERIMENTAL_STACK_ENABLED=1 SUPABASE_EXPERIMENTAL_STACK=1
cli=(runuser -u pakdodo -- /usr/local/bin/supabase)

case "${2:-}" in
  start)
    "${cli[@]}" start --runtime native --exclude studio,mail,analytics,pooler \
      --output-format json > "$state.next" 2> "$state.log" || {
        echo 'Supabase gagal dimulai. Periksa log privat di WSL.' >&2
        exit 1
      }
    mv "$state.next" "$state"
    echo "Supabase $1 berjalan di WSL."
    ;;
  access)
    # Hanya melalui terminal pemilik. Jangan kirim sandi ke stdout, berkas, atau riwayat.
    if [[ $1 != demo || ! -t 0 || ! -t 1 || ! -s /root/stack.pemilik ]]; then
      echo 'Akses demo hanya tersedia di terminal interaktif setelah akun lokal disiapkan.' >&2
      exit 1
    fi
    (
      trap 'tput rmcup' EXIT
      tput smcup
      tput clear
      printf '%s\n' 'Demo lokal · Mie Ayam Bakso Pak Dodo' 'Email pemilik@example.invalid' > /dev/tty
      printf 'Kata sandi ' > /dev/tty
      cat /root/stack.pemilik > /dev/tty
      printf '\n\nJangan bagikan atau rekam layar. Tekan Enter untuk menutup (otomatis dalam 30 detik).\n' > /dev/tty
      read -r -s -t 30 _ || true
    )
    ;;
  verify)
    diff -qr "$root/supabase/migrations" supabase/migrations
    cmp "$root/supabase/seed.sql" supabase/seed.sql
    python3 -B -u "$root/tests/database/live.py" "--$1"
    ;;
  stop)
    "${cli[@]}" stop > "$state.log" 2>&1
    echo "Supabase $1 berhenti. Data lokal dipertahankan."
    ;;
  *) echo 'Pilih start, verify, access (khusus demo) atau stop.' >&2; exit 1 ;;
esac
