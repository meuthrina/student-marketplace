-- File security/config/postgres-least-privilege.sql memisahkan hak akses PostgreSQL
-- menjadi dua role: `studance_owner` (DDL / migrasi Prisma) dan `studance_runtime`
-- (DML saja saat aplikasi berjalan, tanpa hak CREATE/DROP/ALTER TABLE).
-- Bersifat idempoten dan aman dijalankan berulang kali oleh superuser PostgreSQL.
-- Acuan: docs/arsitektur.md, security/risk-register.md (R-01, R-05), dan security/data-classification.md

-- CATATAN: Ganti placeholder password sebelum dipakai di produksi, atau set melalui
-- variabel sesi psql: `-v owner_pass="..." -v runtime_pass="..."`.

-- 1. Buat role pemilik skema (studance_owner) bila belum ada
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'studance_owner') THEN
    CREATE ROLE studance_owner LOGIN PASSWORD 'CHANGE_ME_OWNER_STRONG_PASSWORD' NOSUPERUSER NOCREATEDB NOCREATEROLE;
  END IF;
END
$$;

-- 2. Buat role runtime aplikasi (studance_runtime) bila belum ada
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'studance_runtime') THEN
    CREATE ROLE studance_runtime LOGIN PASSWORD 'CHANGE_ME_RUNTIME_STRONG_PASSWORD' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
  END IF;
END
$$;

-- 3. Cabut hak CREATE bawaan dari role PUBLIC pada skema public (hardening PostgreSQL)
REVOKE CREATE ON SCHEMA public FROM PUBLIC;

-- 4. Berikan kepemilikan skema public kepada studance_owner untuk kebutuhan migrasi Prisma
ALTER SCHEMA public OWNER TO studance_owner;

-- 5. Berikan hak koneksi database kepada kedua role
DO $$
DECLARE
  target_db text := current_database();
BEGIN
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO studance_owner', target_db);
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO studance_runtime', target_db);
END
$$;

-- 6. Hak penuh DDL/DML pada skema public hanya untuk studance_owner
GRANT USAGE, CREATE ON SCHEMA public TO studance_owner;

-- 7. Hak minimum (least privilege) untuk studance_runtime: hanya USAGE skema + DML
GRANT USAGE ON SCHEMA public TO studance_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO studance_runtime;

-- 8. Hak pemakaian sequence untuk kolom auto-increment / serial
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO studance_runtime;

-- 9. Pastikan tabel dan sequence baru dari migrasi Prisma berikutnya tetap mengikuti aturan
ALTER DEFAULT PRIVILEGES FOR ROLE studance_owner IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO studance_runtime;

ALTER DEFAULT PRIVILEGES FOR ROLE studance_owner IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO studance_runtime;
