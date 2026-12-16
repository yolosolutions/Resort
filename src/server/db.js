// Persistent Storage Repository for Luna Park & Resort (Pondicherry)
// Supports Cloudflare D1 (env.DB), Workers KV (env.RESORT_KV), and seeded in-memory fallback.

const DEFAULT_ROOMS = Array.from({ length: 11 }, (_, i) => ({
  room_number: 101 + i,
  name: `Luna Park Vintage Room ${101 + i}`,
  status: 'available', // 'available' | 'blocked' | 'sold_out'
  rate: 3800,
  perks: ['Complimentary Bottled Water', 'Morning Breakfast', 'Clean Swimming Pool'],
  updated_at: new Date().toISOString(),
}));

const DEFAULT_BOOKINGS = [
  {
    booking_id: 'LP-PDY-8492',
    order_id: 'LUNA_SEED_8492',
    guest_name: 'Deeshitha SJ',
    guest_email: 'deeshitha@example.com',
    guest_phone: '9790718207',
    check_in: '2026-12-18',
    check_out: '2026-12-20',
    guests: 3,
    assigned_rooms: '101',
    rental_bike: 1,
    promo_code: 'FAMILYSTAY',
    total_amount: 9164,
    payment_status: 'PAID',
    booking_status: 'Checked-In',
    notes: 'Family holiday near Auroville; complimentary water & breakfast ready.',
    created_at: '2026-12-15T10:15:00.000Z',
  },
  {
    booking_id: 'LP-PDY-7315',
    order_id: 'LUNA_SEED_7315',
    guest_name: 'Hema Priya',
    guest_email: 'hemapriya@example.com',
    guest_phone: '7358281898',
    check_in: '2026-12-19',
    check_out: '2026-12-20',
    guests: 2,
    assigned_rooms: '102',
    rental_bike: 0,
    promo_code: '',
    total_amount: 4484,
    payment_status: 'PAID',
    booking_status: 'Confirmed',
    notes: 'Day/night family stay; poolside room preference.',
    created_at: '2026-12-15T14:30:00.000Z',
  },
  {
    booking_id: 'LP-PDY-6104',
    order_id: 'WALKIN_6104',
    guest_name: 'Arjun & Meera (Phone Block)',
    guest_email: '',
    guest_phone: '7338967338',
    check_in: '2026-12-21',
    check_out: '2026-12-23',
    guests: 2,
    assigned_rooms: '103',
    rental_bike: 1,
    promo_code: '',
    total_amount: 10148,
    payment_status: 'WALK_IN',
    booking_status: 'Walk-In Block',
    notes: 'Confirmed over phone (7338967338).',
    created_at: '2026-12-16T04:00:00.000Z',
  },
];

const DEFAULT_SETTINGS = {
  bikeRate: 500,
  gstEnabled: true,
  gstRate: 18,
  noticeBanner: 'Boutique Sanctuary: Only 11 Rooms Available Near Auroville & Auro Beach',
  noticeEnabled: true,
  phones: ['9790718207', '7358281898', '7338967338'],
  whatsappPhone: '9790718207',
  heroTitle: 'Where Peace Meets <em>Comfort</em>',
  heroSub: 'Stay. Relax. Reconnect. Near Auroville & Auro Beach, Pondicherry — 11 vintage-charm rooms, clean swimming pool, 1 outdoor dining space & rental bikes.',
  checkInTime: '2:00 PM',
  checkOutTime: '11:00 AM',
  diningNote: '1 Open-Air Outdoor Dining Space (remaining property areas given up).',
  bikeNote: 'Rental bikes available on-site/nearby for exploring Auroville, Auro Beach & White Town.',
  roomDescription: 'Neat, spacious vintage-charm room near Auroville and Auro Beach, with complimentary bottled water, breakfast, and clean swimming pool access.',
  photos: {
    hero: '/assets/real-hero.jpg',
    pool: '/assets/real-pool.jpg',
    dining: '/assets/real-dining-1.jpg',
    room: '/assets/real-room-1.jpg',
    colonnade: '/assets/real-colonnade.jpg',
  },
  promos: [
    { code: 'WEEKEND10', discountPct: 10, active: true },
    { code: 'FAMILYSTAY', discountPct: 15, active: true },
  ],
};

// Module-level fallback store for local/unconfigured Worker isolates
const MEM = {
  rooms: structuredClone(DEFAULT_ROOMS),
  bookings: structuredClone(DEFAULT_BOOKINGS),
  settings: structuredClone(DEFAULT_SETTINGS),
};

let d1Seeded = false;

async function ensureD1Seeded(db) {
  if (d1Seeded) return;
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS rooms (
      room_number INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'available',
      rate INTEGER NOT NULL DEFAULT 3800,
      updated_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS bookings (
      booking_id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      guest_name TEXT NOT NULL,
      guest_email TEXT,
      guest_phone TEXT NOT NULL,
      check_in TEXT NOT NULL,
      check_out TEXT NOT NULL,
      guests INTEGER NOT NULL DEFAULT 2,
      assigned_rooms TEXT NOT NULL DEFAULT '101',
      rental_bike INTEGER NOT NULL DEFAULT 0,
      promo_code TEXT,
      total_amount INTEGER NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'PENDING',
      booking_status TEXT NOT NULL DEFAULT 'Confirmed',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )`),
  ]);
  const roomCount = await db.prepare('SELECT COUNT(*) AS cnt FROM rooms').first();
  if (!roomCount || Number(roomCount.cnt) === 0) {
    const insertRoom = db.prepare(
      'INSERT OR IGNORE INTO rooms (room_number, name, status, rate, updated_at) VALUES (?, ?, ?, ?, ?)'
    );
    await db.batch(
      DEFAULT_ROOMS.map((r) =>
        insertRoom.bind(r.room_number, r.name, r.status, r.rate, r.updated_at)
      )
    );
  }

  const bookingCount = await db.prepare('SELECT COUNT(*) AS cnt FROM bookings').first();
  if (!bookingCount || Number(bookingCount.cnt) === 0) {
    const insertBooking = db.prepare(
      `INSERT OR IGNORE INTO bookings (
        booking_id, order_id, guest_name, guest_email, guest_phone,
        check_in, check_out, guests, assigned_rooms, rental_bike,
        promo_code, total_amount, payment_status, booking_status, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    await db.batch(
      DEFAULT_BOOKINGS.map((b) =>
        insertBooking.bind(
          b.booking_id,
          b.order_id,
          b.guest_name,
          b.guest_email || '',
          b.guest_phone,
          b.check_in,
          b.check_out,
          b.guests,
          b.assigned_rooms,
          b.rental_bike ? 1 : 0,
          b.promo_code || '',
          b.total_amount,
          b.payment_status,
          b.booking_status,
          b.notes || '',
          b.created_at
        )
      )
    );
  }

  const settingsRow = await db
    .prepare("SELECT value FROM settings WHERE key = 'app_settings'")
    .first();
  if (!settingsRow) {
    await db
      .prepare("INSERT OR IGNORE INTO settings (key, value) VALUES ('app_settings', ?)")
      .bind(JSON.stringify(DEFAULT_SETTINGS))
      .run();
  }
  d1Seeded = true;
}

async function readState(env) {
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    const [roomsRes, bookingsRes, settingsRow] = await Promise.all([
      env.DB.prepare('SELECT room_number, name, status, rate, updated_at FROM rooms ORDER BY room_number ASC').all(),
      env.DB.prepare('SELECT * FROM bookings ORDER BY created_at DESC').all(),
      env.DB.prepare("SELECT value FROM settings WHERE key = 'app_settings'").first(),
    ]);
    const rooms = (roomsRes.results || []).map((r) => ({
      ...r,
      perks: ['Complimentary Bottled Water', 'Morning Breakfast', 'Clean Swimming Pool'],
    }));
    const bookings = bookingsRes.results || [];
    let settings = structuredClone(DEFAULT_SETTINGS);
    if (settingsRow?.value) {
      try {
        settings = { ...DEFAULT_SETTINGS, ...JSON.parse(settingsRow.value) };
      } catch {}
    }
    return { rooms, bookings, settings };
  }
  if (env?.RESORT_KV) {
    const raw = await env.RESORT_KV.get('luna_state_v1', 'json');
    if (raw) return raw;
    const init = {
      rooms: structuredClone(DEFAULT_ROOMS),
      bookings: structuredClone(DEFAULT_BOOKINGS),
      settings: structuredClone(DEFAULT_SETTINGS),
    };
    await env.RESORT_KV.put('luna_state_v1', JSON.stringify(init));
    return init;
  }
  return MEM;
}

async function writeState(env, state) {
  if (env?.RESORT_KV) {
    await env.RESORT_KV.put('luna_state_v1', JSON.stringify(state));
  } else {
    MEM.rooms = state.rooms;
    MEM.bookings = state.bookings;
    MEM.settings = state.settings;
  }
}

export async function getPublicInventory(env) {
  const state = await readState(env);
  const availableRooms = state.rooms.filter((r) => String(r.status || '').toLowerCase() === 'available');
  const activeRate = availableRooms[0]?.rate || state.rooms[0]?.rate || 3800;
  return {
    totalRooms: state.rooms.length,
    availableCount: availableRooms.length,
    baseRate: activeRate,
    bikeRate: state.settings.bikeRate,
    noticeBanner: state.settings.noticeEnabled ? state.settings.noticeBanner : '',
    promos: (state.settings.promos || []).filter((p) => p.active !== false),
    siteSettings: { ...DEFAULT_SETTINGS, ...state.settings },
    rooms: state.rooms.map((r) => ({
      room_number: r.room_number,
      status: String(r.status || 'available').toLowerCase(),
      rate: r.rate,
    })),
    blockedRanges: state.bookings
      .filter((b) => {
        const st = String(b.booking_status || '').toLowerCase();
        return st !== 'cancelled' && st !== 'checked-out';
      })
      .map((b) => ({
        check_in: b.check_in,
        check_out: b.check_out,
        rooms: String(b.assigned_rooms || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      })),
  };
}

export async function bulkUpdateRoomRates(env, rate) {
  const safeRate = Math.max(500, Number(rate) || 3800);
  const now = new Date().toISOString();
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    await env.DB.prepare('UPDATE rooms SET rate = ?, updated_at = ?').bind(safeRate, now).run();
    const res = await env.DB.prepare('SELECT * FROM rooms ORDER BY room_number ASC').all();
    return res.results || [];
  }
  const state = await readState(env);
  state.rooms = state.rooms.map((r) => ({ ...r, rate: safeRate, updated_at: now }));
  await writeState(env, state);
  return state.rooms;
}

export async function getAdminOverview(env) {
  const state = await readState(env);
  const availableToday = state.rooms.filter((r) => r.status === 'available').length;
  const activeCheckIns = state.bookings.filter((b) => b.booking_status === 'Checked-In').length;
  const confirmedBookings = state.bookings.filter((b) => b.booking_status !== 'Cancelled').length;
  const revenue = state.bookings
    .filter((b) => b.payment_status === 'PAID' || b.payment_status === 'WALK_IN')
    .reduce((sum, b) => sum + (Number(b.total_amount) || 0), 0);

  return {
    kpis: {
      availableToday,
      totalRooms: state.rooms.length,
      activeCheckIns,
      confirmedBookings,
      revenue,
    },
    rooms: state.rooms,
    bookings: state.bookings,
    settings: state.settings,
  };
}

export async function updateRoom(env, roomNumber, patch) {
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    const existing = await env.DB.prepare(
      'SELECT room_number, name, status, rate, updated_at FROM rooms WHERE room_number = ?'
    )
      .bind(Number(roomNumber))
      .first();
    if (!existing) return null;
    const nextStatus = patch.status || existing.status;
    const nextRate =
      patch.rate !== undefined ? Math.max(500, Number(patch.rate) || 3800) : existing.rate;
    const updatedAt = new Date().toISOString();
    await env.DB.prepare(
      'UPDATE rooms SET status = ?, rate = ?, updated_at = ? WHERE room_number = ?'
    )
      .bind(nextStatus, nextRate, updatedAt, Number(roomNumber))
      .run();
    return {
      ...existing,
      status: nextStatus,
      rate: nextRate,
      updated_at: updatedAt,
      perks: ['Complimentary Bottled Water', 'Morning Breakfast', 'Clean Swimming Pool'],
    };
  }
  const state = await readState(env);
  const idx = state.rooms.findIndex((r) => Number(r.room_number) === Number(roomNumber));
  if (idx === -1) return null;
  state.rooms[idx] = {
    ...state.rooms[idx],
    ...(patch.status ? { status: patch.status } : {}),
    ...(patch.rate !== undefined ? { rate: Math.max(500, Number(patch.rate) || 3800) } : {}),
    updated_at: new Date().toISOString(),
  };
  await writeState(env, state);
  return state.rooms[idx];
}

export async function upsertBooking(env, booking) {
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    const existing = await env.DB.prepare(
      'SELECT * FROM bookings WHERE booking_id = ? OR (order_id != ? AND order_id = ?) LIMIT 1'
    )
      .bind(booking.booking_id || '', '', booking.order_id || '')
      .first();
    const merged = existing
      ? { ...existing, ...booking }
      : {
          created_at: new Date().toISOString(),
          notes: '',
          guest_email: '',
          promo_code: '',
          rental_bike: 0,
          guests: 2,
          assigned_rooms: '101',
          payment_status: 'PENDING',
          booking_status: 'Confirmed',
          ...booking,
        };
    await env.DB.prepare(
      `INSERT INTO bookings (
        booking_id, order_id, guest_name, guest_email, guest_phone,
        check_in, check_out, guests, assigned_rooms, rental_bike,
        promo_code, total_amount, payment_status, booking_status, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(booking_id) DO UPDATE SET
        order_id = excluded.order_id,
        guest_name = excluded.guest_name,
        guest_email = excluded.guest_email,
        guest_phone = excluded.guest_phone,
        check_in = excluded.check_in,
        check_out = excluded.check_out,
        guests = excluded.guests,
        assigned_rooms = excluded.assigned_rooms,
        rental_bike = excluded.rental_bike,
        promo_code = excluded.promo_code,
        total_amount = excluded.total_amount,
        payment_status = excluded.payment_status,
        booking_status = excluded.booking_status,
        notes = excluded.notes`
    )
      .bind(
        merged.booking_id,
        merged.order_id || '',
        merged.guest_name || '',
        merged.guest_email || '',
        merged.guest_phone || '',
        merged.check_in || '',
        merged.check_out || '',
        Number(merged.guests) || 2,
        String(merged.assigned_rooms || '101'),
        merged.rental_bike ? 1 : 0,
        merged.promo_code || '',
        Number(merged.total_amount) || 0,
        merged.payment_status || 'PENDING',
        merged.booking_status || 'Confirmed',
        merged.notes || '',
        merged.created_at || new Date().toISOString()
      )
      .run();
    return merged;
  }
  const state = await readState(env);
  const idx = state.bookings.findIndex(
    (b) => b.booking_id === booking.booking_id || (booking.order_id && b.order_id === booking.order_id)
  );
  if (idx !== -1) {
    state.bookings[idx] = { ...state.bookings[idx], ...booking };
  } else {
    state.bookings.unshift({
      created_at: new Date().toISOString(),
      notes: '',
      ...booking,
    });
  }
  await writeState(env, state);
  return booking;
}

export async function updateBookingById(env, bookingId, patch) {
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    const existing = await env.DB.prepare('SELECT * FROM bookings WHERE booking_id = ?')
      .bind(bookingId)
      .first();
    if (!existing) return null;
    const merged = { ...existing, ...patch };
    await env.DB.prepare(
      `UPDATE bookings SET
        guest_name = ?, guest_email = ?, guest_phone = ?,
        check_in = ?, check_out = ?, guests = ?, assigned_rooms = ?,
        rental_bike = ?, promo_code = ?, total_amount = ?,
        payment_status = ?, booking_status = ?, notes = ?
      WHERE booking_id = ?`
    )
      .bind(
        merged.guest_name || '',
        merged.guest_email || '',
        merged.guest_phone || '',
        merged.check_in || '',
        merged.check_out || '',
        Number(merged.guests) || 2,
        String(merged.assigned_rooms || '101'),
        merged.rental_bike ? 1 : 0,
        merged.promo_code || '',
        Number(merged.total_amount) || 0,
        merged.payment_status || 'PENDING',
        merged.booking_status || 'Confirmed',
        merged.notes || '',
        bookingId
      )
      .run();
    return merged;
  }
  const state = await readState(env);
  const idx = state.bookings.findIndex((b) => b.booking_id === bookingId);
  if (idx === -1) return null;
  state.bookings[idx] = { ...state.bookings[idx], ...patch };
  await writeState(env, state);
  return state.bookings[idx];
}

export async function updateSettings(env, patch) {
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'app_settings'").first();
    let current = structuredClone(DEFAULT_SETTINGS);
    if (row?.value) {
      try {
        current = { ...DEFAULT_SETTINGS, ...JSON.parse(row.value) };
      } catch {}
    }
    const next = { ...current, ...patch };
    await env.DB.prepare(
      "INSERT INTO settings (key, value) VALUES ('app_settings', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
    )
      .bind(JSON.stringify(next))
      .run();
    return next;
  }
  const state = await readState(env);
  state.settings = { ...state.settings, ...patch };
  await writeState(env, state);
  return state.settings;
}
