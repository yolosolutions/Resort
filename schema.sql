-- Cloudflare D1 Schema for Luna Park & Resort (Pondicherry)
-- Run: npx wrangler d1 execute lunapark-db --file=./schema.sql

CREATE TABLE IF NOT EXISTS rooms (
  room_number INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'available',
  rate INTEGER NOT NULL DEFAULT 3800,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS guests (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  email TEXT DEFAULT '',
  id_proof_type TEXT DEFAULT '',
  id_proof_number TEXT DEFAULT '',
  guest_tag TEXT NOT NULL DEFAULT 'Regular',
  notes TEXT DEFAULT '',
  total_stays INTEGER NOT NULL DEFAULT 1,
  total_spent INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  booking_id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  guest_name TEXT NOT NULL,
  guest_email TEXT DEFAULT '',
  email TEXT DEFAULT '',
  guest_phone TEXT NOT NULL,
  check_in TEXT NOT NULL,
  check_out TEXT NOT NULL,
  guests INTEGER NOT NULL DEFAULT 2,
  assigned_rooms TEXT NOT NULL DEFAULT '101',
  rental_bike INTEGER NOT NULL DEFAULT 0,
  promo_code TEXT DEFAULT '',
  base_amount INTEGER NOT NULL DEFAULT 0,
  addons_amount INTEGER NOT NULL DEFAULT 0,
  extra_charges INTEGER NOT NULL DEFAULT 0,
  discount_amount INTEGER NOT NULL DEFAULT 0,
  total_amount INTEGER NOT NULL,
  amount_paid INTEGER NOT NULL DEFAULT 0,
  balance_due INTEGER NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'PENDING',
  payment_method TEXT NOT NULL DEFAULT 'Cashfree',
  booking_status TEXT NOT NULL DEFAULT 'Confirmed',
  status TEXT NOT NULL DEFAULT 'CONFIRMED',
  bike_returned INTEGER NOT NULL DEFAULT 0,
  closed_at TEXT DEFAULT '',
  closed_by_note TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  method TEXT NOT NULL DEFAULT 'Cashfree',
  reference_id TEXT DEFAULT '',
  type TEXT NOT NULL DEFAULT 'ADVANCE',
  recorded_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS notification_logs (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  channel TEXT NOT NULL,
  recipient TEXT NOT NULL,
  template_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'QUEUED_DEMO',
  detail TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
