-- ==========================================
-- 004_grants.sql
-- Grant akses tabel public ke role Supabase
--
-- RLS policy TIDAK cukup tanpa GRANT.
-- Tanpa file ini, role `authenticated` mendapat
-- "42501: permission denied for table ..." walaupun
-- policy RLS sudah benar.
--
-- RLS tetap menjadi penentu baris mana yang boleh
-- dibaca/ditulis. GRANT hanya membuka akses di level tabel.
-- ==========================================

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Role login aplikasi
GRANT SELECT, INSERT, UPDATE, DELETE
  ON ALL TABLES IN SCHEMA public
  TO authenticated;

-- Service role (server-side / migrasi data) melewati RLS
GRANT ALL PRIVILEGES
  ON ALL TABLES IN SCHEMA public
  TO service_role;

-- Pastikan tabel yang dibuat setelah migrasi ini juga mendapat grant
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL PRIVILEGES ON TABLES TO service_role;
