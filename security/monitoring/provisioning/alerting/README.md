# Alerting Provisioning (Siap untuk Langkah S-4)

Direktori ini disiapkan untuk aturan alert deteksi keamanan terstruktur Grafana/Loki (`DET-01` s.d. `DET-04`) yang akan ditambahkan pada Langkah S-4 Tugas 3 KKS:
- `DET-01`: Lonjakan `auth.login_failed` (indikasi *brute force* / *credential stuffing*)
- `DET-02`: Lonjakan `authz.denied` / `403` (indikasi *enumeration* / upaya IDOR / akses lintas peran)
- `DET-03`: Kegagalan `otp.verification_failed` berulang (indikasi tebakan kode OTP `.ac.id`)
- `DET-04`: Aktivitas `csrf.rejected` atau anomali `wallet.withdraw_requested`
