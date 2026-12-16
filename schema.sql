-- Cloudflare D1 Schema for Luna Park & Resort (Pondicherry)
-- Run: npx wrangler d1 execute luna_park_db --file=./schema.sql

CREATE TABLE IF NOT EXISTS rooms (
  room_number INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'available', -- 'available' | 'blocked' | 'sold_out'
  rate INTEGER NOT NULL DEFAULT 3800,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  booking_id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  guest_name TEXT NOT NULL,
  guest_email TEXT,
  guest_phone TEXT NOT NULL,
  check_in TEXT NOT NULL,
  check_out TEXT NOT NULL,
  guests INTEGER NOT NULL DEFAULT 2,
  assigned_rooms TEXT NOT NULL DEFAULT '101', -- comma-separated room numbers
  rental_bike INTEGER NOT NULL DEFAULT 0,
  promo_code TEXT,
  total_amount INTEGER NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'PENDING', -- 'PAID' | 'PENDING' | 'FAILED' | 'WALK_IN'
  booking_status TEXT NOT NULL DEFAULT 'Confirmed', -- 'Confirmed' | 'Checked-In' | 'Checked-Out' | 'Cancelled' | 'Walk-In Block'
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
