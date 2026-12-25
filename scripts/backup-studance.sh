#!/usr/bin/env bash
# File scripts/backup-studance.sh membuat cadangan terenkripsi atomik (backup 3-2-1-1-0)
# berisi dump PostgreSQL format kustom (`pg_dump -Fc`) dan arsip direktori berkas sensitif
# (`storage/`) menjadi satu berkas `.tar.gz`, lalu mengenkripsinya dengan kunci publik `age`
# (`-R <recipients>`). Hanya public key `age` yang berada di server/VM.
# Acuan: docs/arsitektur.md, security/risk-register.md (R-01, R-04), dan security/backup-restore.md

set -euo pipefail

# Konfigurasi sumber dan tujuan melalui environment variable (tanpa secrets hardcode)
CONTAINER_NAME="${CONTAINER_NAME:-student-marketplace-db-1}"
DB_USER="${DB_USER:-studance_user}"
DB_NAME="${DB_NAME:-studance_db}"
STORAGE_DIR="${STORAGE_DIR:-$HOME/.studance/storage}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/.studance-backup}"
AGE_RECIPIENTS_FILE="${AGE_RECIPIENTS_FILE:-$BACKUP_DIR/backup-recipients.txt}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"

# Penamaan arsip berbasis waktu UTC agar deterministik dan mudah diurutkan
TIMESTAMP="$(date -u '+%Y%m%dT%H%M%SZ')"
WORK_DIR="$(mktemp -d)"
ARCHIVE_NAME="studance-backup-${TIMESTAMP}.tar.gz.age"
OUT_FILE="${BACKUP_DIR}/${ARCHIVE_NAME}"

# Pastikan direktori kerja sementara selalu dihapus saat skrip selesai atau gagal
cleanup() {
  rm -rf "$WORK_DIR"
}
trap cleanup EXIT

# Validasi keberadaan berkas public key recipients sebelum memulai proses backup
if [[ ! -f "$AGE_RECIPIENTS_FILE" ]]; then
  echo "[ERROR] Berkas public key age tidak ditemukan: $AGE_RECIPIENTS_FILE" >&2
  exit 1
fi

# Pastikan direktori tujuan backup tersedia dengan izin terbatas khusus pemilik
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"

echo "[1/4] Mengambil dump atomik PostgreSQL (${DB_NAME}) via pg_dump -Fc..."
docker exec "$CONTAINER_NAME" pg_dump -U "$DB_USER" -d "$DB_NAME" -Fc > "${WORK_DIR}/database.dump"

echo "[2/4] Mengarsipkan direktori berkas sensitif storage/ (${STORAGE_DIR})..."
mkdir -p "${WORK_DIR}/storage"
if [[ -d "$STORAGE_DIR" ]] && [[ -n "$(ls -A "$STORAGE_DIR" 2>/dev/null || true)" ]]; then
  cp -a "${STORAGE_DIR}/." "${WORK_DIR}/storage/"
else
  # Penanda kosong agar struktur arsip konsisten saat storage belum berisi berkas
  touch "${WORK_DIR}/storage/.empty"
fi

# Bungkus dump database dan folder storage menjadi satu arsip terkompresi
tar -czf "${WORK_DIR}/bundle.tar.gz" -C "$WORK_DIR" database.dump storage

echo "[3/4] Mengenkripsi arsip dengan age public key (${AGE_RECIPIENTS_FILE})..."
age -R "$AGE_RECIPIENTS_FILE" -o "$OUT_FILE" "${WORK_DIR}/bundle.tar.gz"
chmod 600 "$OUT_FILE"

echo "[4/4] Membuat checksum integritas SHA256SUMS..."
(
  cd "$BACKUP_DIR"
  sha256sum "$ARCHIVE_NAME" >> SHA256SUMS
)

# Rotasi / retensi otomatis 14 hari (aktifkan bila berjalan via cron produksi)
# find "$BACKUP_DIR" -maxdepth 1 -name 'studance-backup-*.tar.gz.age' -type f -mtime "+${RETENTION_DAYS}" -delete

echo "[SELESAI] Backup terenkripsi tersimpan di: $OUT_FILE"
