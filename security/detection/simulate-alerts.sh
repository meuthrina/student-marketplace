#!/usr/bin/env bash
# File security/detection/simulate-alerts.sh menjalankan simulasi serangan terkendali
# dan kasus benign terhadap layanan lokal Studance (`https://studance.test`) untuk
# memverifikasi aturan deteksi DET-01, DET-02, DET-03, serta pemisahan DET-04a/DET-04b.
# Acuan: docs/arsitektur.md, security/risk-register.md (R-01..R-08), dan security/detection/det-01..04*.yml

set -euo pipefail

# Konfigurasi target lokal dan CA internal Caddy (tanpa opsi -k)
TARGET_HOST="${TARGET_HOST:-studance.test}"
TARGET_IP="${TARGET_IP:-127.0.0.1}"
CA_CERT="${CA_CERT:-/tmp/caddy-root.crt}"

# Pastikan sertifikat Root CA Caddy tersedia sebelum menjalankan curl HTTPS
if [[ ! -f "$CA_CERT" ]]; then
  echo "[ERROR] Root CA Caddy tidak ditemukan di $CA_CERT" >&2
  exit 1
fi

# Helper curl terstandar menuju domain lokal studance.test melalui TLS terverifikasi
call_studance() {
  curl -s -o /dev/null -w "%{http_code}" \
    --resolve "${TARGET_HOST}:443:${TARGET_IP}" \
    --cacert "$CA_CERT" \
    "$@"
}

echo "=== Simulasi Deteksi Keamanan Studance (DET-01..DET-04) ==="
echo "Target: https://${TARGET_HOST} (${TARGET_IP}:443)"
echo ""

# 1. DET-01 Benign (3x salah ketik password -> harus tetap di bawah threshold > 10)
echo "[DET-01 BENIGN] Start UTC: $(date -u '+%Y-%m-%dT%H:%M:%SZ')"
for i in 1 2 3; do
  CODE=$(call_studance -X POST \
    -H "Content-Type: application/json" \
    -H "Origin: https://${TARGET_HOST}" \
    -H "X-Forwarded-For: 198.51.100.10" \
    -d '{"email":"benign-user@studance.test","password":"WrongPassword123!"}' \
    "https://${TARGET_HOST}/api/auth/sign-in/email")
  echo "  benign-attempt-${i}: HTTP ${CODE}"
done
echo "[DET-01 BENIGN] End UTC:   $(date -u '+%Y-%m-%dT%H:%M:%SZ')"
echo ""

# 2. DET-01 Serangan (12x percobaan login gagal beruntun ke /api/auth/sign-in/email)
echo "[DET-01 ATTACK] Start UTC: $(date -u '+%Y-%m-%dT%H:%M:%SZ')"
for i in $(seq 1 12); do
  CODE=$(call_studance -X POST \
    -H "Content-Type: application/json" \
    -H "Origin: https://${TARGET_HOST}" \
    -H "X-Forwarded-For: 203.0.113.55" \
    -d '{"email":"victim@studance.test","password":"BruteForceGuess!"}' \
    "https://${TARGET_HOST}/api/auth/sign-in/email")
  echo "  attack-attempt-${i}: HTTP ${CODE}"
done
echo "[DET-01 ATTACK] End UTC:   $(date -u '+%Y-%m-%dT%H:%M:%SZ')"
echo ""

# 3. DET-02 Serangan (5x POST /api/v1/jasa dengan Origin lintas situs -> csrf.rejected / 403)
echo "[DET-02 ATTACK] Start UTC: $(date -u '+%Y-%m-%dT%H:%M:%SZ')"
for i in $(seq 1 5); do
  CODE=$(call_studance -X POST \
    -H "Content-Type: application/json" \
    -H "Origin: https://evil.example" \
    -H "X-Forwarded-For: 203.0.113.77" \
    -d '{}' \
    "https://${TARGET_HOST}/api/v1/jasa")
  echo "  csrf-attempt-${i}: HTTP ${CODE}"
done
echo "[DET-02 ATTACK] End UTC:   $(date -u '+%Y-%m-%dT%H:%M:%SZ')"
echo ""

# 4. DET-03 Serangan (25x probing path sensitif & burst 404 melalui Caddy proxy)
echo "[DET-03 ATTACK] Start UTC: $(date -u '+%Y-%m-%dT%H:%M:%SZ')"
SENSITIVE_PATHS=("/.env" "/wp-admin" "/phpmyadmin" "/etc/passwd" "/config.php")
for i in $(seq 1 25); do
  if (( i <= 5 )); then
    TARGET_PATH="${SENSITIVE_PATHS[$((i - 1))]}"
  else
    TARGET_PATH="/nonexistent-probe-${i}"
  fi
  CODE=$(call_studance "https://${TARGET_HOST}${TARGET_PATH}")
  echo "  probe-${i} (${TARGET_PATH}): HTTP ${CODE}"
done
echo "[DET-03 ATTACK] End UTC:   $(date -u '+%Y-%m-%dT%H:%M:%SZ')"
echo ""

# 5. DET-04 Uji Pemisahan Sub-Rule (kirim request verifikasi OTP tanpa sesi -> authz.denied,
#    serta verifikasi LogQL terpisah antara otp.verification_failed vs wallet.withdraw_requested)
echo "[DET-04 CHECK]  Start UTC: $(date -u '+%Y-%m-%dT%H:%M:%SZ')"
for i in 1 2 3; do
  CODE=$(call_studance -X POST \
    -H "Content-Type: application/json" \
    -H "Origin: https://${TARGET_HOST}" \
    -d '{"campusEmail":"mhs@student.universitaspertamina.ac.id","otpCode":"000000"}' \
    "https://${TARGET_HOST}/api/v1/verifikasi/otp")
  echo "  otp-unauth-probe-${i}: HTTP ${CODE}"
done
echo "[DET-04 CHECK]  End UTC:   $(date -u '+%Y-%m-%dT%H:%M:%SZ')"
