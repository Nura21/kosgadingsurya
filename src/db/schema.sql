-- =============================================================================
-- Kosan Gading Surya & Christ Laundry — Offline-First SQLite Schema
-- Target: Ionic React + Capacitor (@capacitor-community/sqlite) + PWA (jeep-sqlite)
-- =============================================================================
PRAGMA foreign_keys = ON;

-- 1. Pengaturan Global & Preferensi Tema (Terisolasi per Modul)
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 2. Konfigurasi Rekening & QRIS (Terisolasi: 'kosan' & 'laundry')
CREATE TABLE IF NOT EXISTS payment_configs (
  module TEXT PRIMARY KEY CHECK (module IN ('kosan', 'laundry')),
  bank_name TEXT DEFAULT '',
  account_number TEXT DEFAULT '',
  account_holder TEXT NOT NULL,
  qris_image_b64 TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
);

-- 3. Periode Tagihan Kosan (Otomatis men-generate tagihan kamar terisi)
CREATE TABLE IF NOT EXISTS periods (
  month_key TEXT PRIMARY KEY, -- '2026-12'
  label TEXT NOT NULL,        -- 'Desember 2026'
  start_date TEXT NOT NULL,   -- '2026-12-01'
  end_date TEXT NOT NULL,     -- '2026-12-31'
  is_active INTEGER NOT NULL DEFAULT 0
);

-- 4. Jenis Kamar & Harga Dasar
CREATE TABLE IF NOT EXISTS room_types (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price INTEGER NOT NULL,
  description TEXT DEFAULT '',
  default_items_json TEXT DEFAULT '[]'
);

-- 5. Daftar Kamar (GS 05: 501-506, GS 06: 601-606)
CREATE TABLE IF NOT EXISTS rooms (
  id TEXT PRIMARY KEY,          -- '501'
  building TEXT NOT NULL,       -- 'GS 05' | 'GS 06'
  floor INTEGER NOT NULL DEFAULT 1,
  type_id TEXT NOT NULL REFERENCES room_types(id),
  occupied INTEGER NOT NULL DEFAULT 0,
  sk_signed INTEGER NOT NULL DEFAULT 0,
  sk_signature_b64 TEXT,
  sk_signed_at TEXT
);

-- 6. Data Penghuni Aktif per Kamar
CREATE TABLE IF NOT EXISTS residents (
  room_id TEXT PRIMARY KEY REFERENCES rooms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,          -- dinormalisasi ke 628xxx
  job TEXT DEFAULT '',
  due_day INTEGER NOT NULL DEFAULT 5,
  check_in_date TEXT NOT NULL
);

-- 7. Kontak Kerabat / Darurat Penghuni
CREATE TABLE IF NOT EXISTS resident_contacts (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  relation TEXT NOT NULL,
  phone TEXT NOT NULL
);

-- 8. Inventaris Barang Kamar (Kondisi: Baik | Perlu Dicek)
CREATE TABLE IF NOT EXISTS room_inventory (
  id TEXT PRIMARY KEY,
  room_id TEXT NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
  item_name TEXT NOT NULL,
  qty INTEGER NOT NULL DEFAULT 1,
  condition TEXT NOT NULL DEFAULT 'Baik' CHECK (condition IN ('Baik', 'Perlu Dicek'))
);

-- 9. Riwayat Transaksi Sewa Kosan (Terpusat di Detail Kamar -> Tab Transaksi)
CREATE TABLE IF NOT EXISTS rent_transactions (
  id TEXT PRIMARY KEY,
  month_key TEXT NOT NULL REFERENCES periods(month_key),
  room_id TEXT NOT NULL REFERENCES rooms(id),
  resident_name TEXT NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'Belum Bayar' CHECK (status IN ('Belum Bayar', 'Lunas')),
  method TEXT CHECK (method IN ('QRIS', 'Transfer', 'Tunai')),
  paid_date TEXT,
  proof_image_b64 TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_rent_tx_room_month ON rent_transactions(room_id, month_key);

-- 10. Klausul Surat Perjanjian Sewa Kosan
CREATE TABLE IF NOT EXISTS agreement_clauses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sort_order INTEGER NOT NULL,
  clause_text TEXT NOT NULL
);

-- 11. Master Layanan Laundry (Atomik: Kiloan & Satuan — Cuci, Setrika, Lipat)
CREATE TABLE IF NOT EXISTS laundry_service_vars (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('kiloan', 'satuan')),
  name TEXT NOT NULL,
  price INTEGER NOT NULL,
  unit TEXT NOT NULL DEFAULT 'kg'
);

-- 12. Master Jenis Barang Satuan Laundry (Baju, Celana, Jaket, Selimut)
CREATE TABLE IF NOT EXISTS laundry_satuan_items (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  price INTEGER NOT NULL,
  unit TEXT NOT NULL DEFAULT 'pcs'
);

-- 13. Pesanan Laundry (Mendukung Filter Bulan & Tahun + Campur Kiloan & Satuan)
CREATE TABLE IF NOT EXISTS laundry_orders (
  id TEXT PRIMARY KEY,          -- 'CL-101'
  room_id TEXT NOT NULL REFERENCES rooms(id),
  resident_name TEXT NOT NULL,
  total INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'Belum Bayar' CHECK (status IN ('Belum Bayar', 'Lunas')),
  pay_method TEXT CHECK (pay_method IN ('QRIS', 'Transfer', 'Tunai')),
  paid_date TEXT,
  proof_image_b64 TEXT,         -- opsional untuk QRIS/Transfer; NULL untuk Tunai
  order_month TEXT NOT NULL,    -- '01'..'12'
  order_year TEXT NOT NULL,     -- '2026'
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_laundry_orders_period ON laundry_orders(order_year, order_month);

-- 14. Rincian Item Pesanan Laundry (Multi-item Kiloan + Satuan dalam 1 Pesanan)
CREATE TABLE IF NOT EXISTS laundry_order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES laundry_orders(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL CHECK (item_type IN ('kiloan', 'satuan')),
  description TEXT NOT NULL,
  qty REAL NOT NULL,
  unit TEXT NOT NULL,
  subtotal INTEGER NOT NULL
);

-- =============================================================================
-- SEED DATA AWAL
-- =============================================================================
INSERT OR IGNORE INTO app_settings (key, value) VALUES
  ('kosan_dark_mode', 'false'),
  ('laundry_dark_mode', 'false');

INSERT OR IGNORE INTO payment_configs (module, bank_name, account_number, account_holder) VALUES
  ('kosan', 'BCA', '5271 8840 19', 'Kosan Gading Surya'),
  ('laundry', '', '', 'Christ Laundry');

INSERT OR IGNORE INTO laundry_service_vars (id, category, name, price, unit) VALUES
  ('lvk_cuci', 'kiloan', 'Cuci', 8000, 'kg'),
  ('lvk_setrika', 'kiloan', 'Setrika', 5000, 'kg'),
  ('lvk_lipat', 'kiloan', 'Lipat', 3000, 'kg'),
  ('lvs_cuci', 'satuan', 'Cuci', 4000, 'pcs'),
  ('lvs_setrika', 'satuan', 'Setrika', 3000, 'pcs'),
  ('lvs_lipat', 'satuan', 'Lipat', 2000, 'pcs');

INSERT OR IGNORE INTO laundry_satuan_items (id, name, price, unit) VALUES
  ('ls_baju', 'Baju', 6000, 'pcs'),
  ('ls_celana', 'Celana', 8000, 'pcs'),
  ('ls_jaket', 'Jaket', 12000, 'pcs'),
  ('ls_selimut', 'Selimut', 25000, 'pcs');
