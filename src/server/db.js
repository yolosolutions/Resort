// Persistent Storage Repository for Luna Park & Resort (Pondicherry)
// Supports Cloudflare D1 (env.DB), Workers KV (env.RESORT_KV), and seeded in-memory fallback.

const DEFAULT_ROOMS = Array.from({ length: 11 }, (_, i) => ({
  room_number: 101 + i,
  name: `Luna Park Vintage Room ${101 + i}`,
  status: 'available',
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
    email: 'deeshitha@example.com',
    guest_phone: '9790718207',
    check_in: '2026-12-18',
    check_out: '2026-12-20',
    guests: 3,
    assigned_rooms: '101',
    rental_bike: 1,
    promo_code: 'FAMILYSTAY',
    base_amount: 7600,
    addons_amount: 1000,
    extra_charges: 0,
    discount_amount: 0,
    total_amount: 9164,
    amount_paid: 9164,
    balance_due: 0,
    payment_status: 'PAID',
    payment_method: 'Cashfree',
    booking_status: 'Checked-In',
    status: 'CHECKED_IN',
    bike_returned: 0,
    closed_at: '',
    closed_by_note: '',
    notes: 'Family holiday near Auroville; complimentary water & breakfast ready.',
    created_at: '2026-12-15T10:15:00.000Z',
  },
  {
    booking_id: 'LP-PDY-7315',
    order_id: 'LUNA_SEED_7315',
    guest_name: 'Hema Priya',
    guest_email: 'hemapriya@example.com',
    email: 'hemapriya@example.com',
    guest_phone: '7358281898',
    check_in: '2026-12-19',
    check_out: '2026-12-20',
    guests: 2,
    assigned_rooms: '102',
    rental_bike: 0,
    promo_code: '',
    base_amount: 3800,
    addons_amount: 0,
    extra_charges: 0,
    discount_amount: 0,
    total_amount: 4484,
    amount_paid: 4484,
    balance_due: 0,
    payment_status: 'PAID',
    payment_method: 'Cashfree',
    booking_status: 'Confirmed',
    status: 'CONFIRMED',
    bike_returned: 0,
    closed_at: '',
    closed_by_note: '',
    notes: 'Day/night family stay; poolside room preference.',
    created_at: '2026-12-15T14:30:00.000Z',
  },
  {
    booking_id: 'LP-PDY-6104',
    order_id: 'WALKIN_6104',
    guest_name: 'Arjun & Meera (Phone Block)',
    guest_email: '',
    email: '',
    guest_phone: '7338967338',
    check_in: '2026-12-21',
    check_out: '2026-12-23',
    guests: 2,
    assigned_rooms: '103',
    rental_bike: 1,
    promo_code: '',
    base_amount: 7600,
    addons_amount: 1000,
    extra_charges: 0,
    discount_amount: 0,
    total_amount: 10148,
    amount_paid: 2000,
    balance_due: 8148,
    payment_status: 'PARTIAL',
    payment_method: 'UPI',
    booking_status: 'Walk-In Block',
    status: 'CONFIRMED',
    bike_returned: 0,
    closed_at: '',
    closed_by_note: '',
    notes: 'Confirmed over phone (7338967338); ₹2,000 UPI advance.',
    created_at: '2026-12-16T04:00:00.000Z',
  },
];

const DEFAULT_GUESTS = [
  { id: 'G_9790718207', full_name: 'Deeshitha SJ', phone: '9790718207', email: 'deeshitha@example.com', id_proof_type: 'Aadhaar', id_proof_number: 'XXXX-4812', guest_tag: 'Family', notes: '5/5 Google Reviewer', total_stays: 1, total_spent: 9164, created_at: '2026-12-15T10:15:00.000Z' },
  { id: 'G_7358281898', full_name: 'Hema Priya', phone: '7358281898', email: 'hemapriya@example.com', id_proof_type: 'Aadhaar', id_proof_number: 'XXXX-9021', guest_tag: 'Family', notes: 'Poolside preference', total_stays: 1, total_spent: 4484, created_at: '2026-12-15T14:30:00.000Z' },
  { id: 'G_7338967338', full_name: 'Arjun & Meera', phone: '7338967338', email: '', id_proof_type: '', id_proof_number: '', guest_tag: 'Regular', notes: 'Phone booking', total_stays: 1, total_spent: 2000, created_at: '2026-12-16T04:00:00.000Z' },
];

const DEFAULT_PAYMENTS = [
  { id: 'PAY_SEED_1', booking_id: 'LP-PDY-8492', amount: 9164, method: 'Cashfree', reference_id: 'CF_SEED_8492', type: 'ADVANCE', recorded_at: '2026-12-15T10:15:00.000Z' },
  { id: 'PAY_SEED_2', booking_id: 'LP-PDY-7315', amount: 4484, method: 'Cashfree', reference_id: 'CF_SEED_7315', type: 'ADVANCE', recorded_at: '2026-12-15T14:30:00.000Z' },
  { id: 'PAY_SEED_3', booking_id: 'LP-PDY-6104', amount: 2000, method: 'UPI', reference_id: 'UPI_ADV_6104', type: 'ADVANCE', recorded_at: '2026-12-16T04:00:00.000Z' },
];

const DEFAULT_SETTINGS = {
  state_version: 1,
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

const MEM = {
  rooms: structuredClone(DEFAULT_ROOMS),
  bookings: structuredClone(DEFAULT_BOOKINGS),
  guests: structuredClone(DEFAULT_GUESTS),
  payments: structuredClone(DEFAULT_PAYMENTS),
  notification_logs: [],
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
    db.prepare(`CREATE TABLE IF NOT EXISTS guests (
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
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS bookings (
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
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL,
      amount INTEGER NOT NULL,
      method TEXT NOT NULL DEFAULT 'Cashfree',
      reference_id TEXT DEFAULT '',
      type TEXT NOT NULL DEFAULT 'ADVANCE',
      recorded_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS notification_logs (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL,
      channel TEXT NOT NULL,
      recipient TEXT NOT NULL,
      template_name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'QUEUED_DEMO',
      detail TEXT DEFAULT '',
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )`),
  ]);

  // Safe migrations for existing bookings tables
  const alterCols = [
    "ALTER TABLE bookings ADD COLUMN email TEXT DEFAULT ''",
    "ALTER TABLE bookings ADD COLUMN base_amount INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE bookings ADD COLUMN addons_amount INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE bookings ADD COLUMN extra_charges INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE bookings ADD COLUMN discount_amount INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE bookings ADD COLUMN amount_paid INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE bookings ADD COLUMN balance_due INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE bookings ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'Cashfree'",
    "ALTER TABLE bookings ADD COLUMN status TEXT NOT NULL DEFAULT 'CONFIRMED'",
    "ALTER TABLE bookings ADD COLUMN bike_returned INTEGER NOT NULL DEFAULT 0",
    "ALTER TABLE bookings ADD COLUMN closed_at TEXT DEFAULT ''",
    "ALTER TABLE bookings ADD COLUMN closed_by_note TEXT DEFAULT ''",
  ];
  for (const sql of alterCols) {
    try { await db.prepare(sql).run(); } catch {}
  }

  const roomCount = await db.prepare('SELECT COUNT(*) AS cnt FROM rooms').first();
  if (!roomCount || Number(roomCount.cnt) === 0) {
    const insertRoom = db.prepare('INSERT OR IGNORE INTO rooms (room_number, name, status, rate, updated_at) VALUES (?, ?, ?, ?, ?)');
    await db.batch(DEFAULT_ROOMS.map((r) => insertRoom.bind(r.room_number, r.name, r.status, r.rate, r.updated_at)));
  }

  const bookingCount = await db.prepare('SELECT COUNT(*) AS cnt FROM bookings').first();
  if (!bookingCount || Number(bookingCount.cnt) === 0) {
    const insertBooking = db.prepare(
      `INSERT OR IGNORE INTO bookings (
        booking_id, order_id, guest_name, guest_email, email, guest_phone,
        check_in, check_out, guests, assigned_rooms, rental_bike, promo_code,
        base_amount, addons_amount, extra_charges, discount_amount, total_amount,
        amount_paid, balance_due, payment_status, payment_method, booking_status,
        status, bike_returned, closed_at, closed_by_note, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    await db.batch(
      DEFAULT_BOOKINGS.map((b) =>
        insertBooking.bind(
          b.booking_id, b.order_id, b.guest_name, b.guest_email, b.email, b.guest_phone,
          b.check_in, b.check_out, b.guests, b.assigned_rooms, b.rental_bike, b.promo_code,
          b.base_amount, b.addons_amount, b.extra_charges, b.discount_amount, b.total_amount,
          b.amount_paid, b.balance_due, b.payment_status, b.payment_method, b.booking_status,
          b.status, b.bike_returned, b.closed_at, b.closed_by_note, b.notes, b.created_at
        )
      )
    );
  }

  const guestCount = await db.prepare('SELECT COUNT(*) AS cnt FROM guests').first();
  if (!guestCount || Number(guestCount.cnt) === 0) {
    const insG = db.prepare('INSERT OR IGNORE INTO guests (id, full_name, phone, email, id_proof_type, id_proof_number, guest_tag, notes, total_stays, total_spent, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    await db.batch(DEFAULT_GUESTS.map((g) => insG.bind(g.id, g.full_name, g.phone, g.email, g.id_proof_type, g.id_proof_number, g.guest_tag, g.notes, g.total_stays, g.total_spent, g.created_at)));
  }

  const payCount = await db.prepare('SELECT COUNT(*) AS cnt FROM payments').first();
  if (!payCount || Number(payCount.cnt) === 0) {
    const insP = db.prepare('INSERT OR IGNORE INTO payments (id, booking_id, amount, method, reference_id, type, recorded_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
    await db.batch(DEFAULT_PAYMENTS.map((p) => insP.bind(p.id, p.booking_id, p.amount, p.method, p.reference_id, p.type, p.recorded_at)));
  }

  const settingsRow = await db.prepare('SELECT value FROM settings WHERE key = ?').bind('resort_settings').first();
  if (!settingsRow) {
    await db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').bind('resort_settings', JSON.stringify(DEFAULT_SETTINGS)).run();
  }
  d1Seeded = true;
}

async function readState(env) {
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    const [roomsRes, bookingsRes, guestsRes, paymentsRes, notifRes, settingsRow] = await Promise.all([
      env.DB.prepare('SELECT room_number, name, status, rate, updated_at FROM rooms ORDER BY room_number ASC').all(),
      env.DB.prepare('SELECT * FROM bookings ORDER BY created_at DESC').all(),
      env.DB.prepare('SELECT * FROM guests ORDER BY created_at DESC').all(),
      env.DB.prepare('SELECT * FROM payments ORDER BY recorded_at DESC').all(),
      env.DB.prepare('SELECT * FROM notification_logs ORDER BY created_at DESC LIMIT 100').all(),
      env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind('resort_settings').first(),
    ]);
    let settings = structuredClone(DEFAULT_SETTINGS);
    if (settingsRow?.value) {
      try { settings = { ...DEFAULT_SETTINGS, ...JSON.parse(settingsRow.value) }; } catch {}
    }
    return {
      rooms: (roomsRes.results || []).map((r) => ({ ...r, perks: ['Complimentary Bottled Water', 'Morning Breakfast', 'Clean Swimming Pool'] })),
      bookings: (bookingsRes.results || []).map((b) => ({
        ...b,
        amount_paid: b.amount_paid ?? (b.payment_status === 'PAID' ? b.total_amount : 0),
        balance_due: b.balance_due ?? Math.max(0, (b.total_amount || 0) - (b.amount_paid ?? (b.payment_status === 'PAID' ? b.total_amount : 0))),
      })),
      guests: guestsRes.results || [],
      payments: paymentsRes.results || [],
      notification_logs: notifRes.results || [],
      settings,
    };
  }
  return MEM;
}

async function bumpStateVersion(env) {
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    const row = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind('resort_settings').first();
    const cur = row?.value ? { ...DEFAULT_SETTINGS, ...JSON.parse(row.value) } : structuredClone(DEFAULT_SETTINGS);
    cur.state_version = (Number(cur.state_version) || 1) + 1;
    await env.DB.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').bind('resort_settings', JSON.stringify(cur)).run();
    return cur.state_version;
  }
  MEM.settings.state_version = (Number(MEM.settings.state_version) || 1) + 1;
  return MEM.settings.state_version;
}

export async function getSyncState(env) {
  const state = await readState(env);
  return {
    state_version: Number(state.settings.state_version) || 1,
    latest_booking: state.bookings[0] ? { booking_id: state.bookings[0].booking_id, guest_name: state.bookings[0].guest_name, booking_status: state.bookings[0].booking_status } : null,
    latest_notification: state.notification_logs[0] || null,
    timestamp: new Date().toISOString(),
  };
}

export async function getPublicInventory(env) {
  const state = await readState(env);
  const availableRooms = state.rooms.filter((r) => String(r.status || '').toLowerCase() === 'available');
  const activeRate = availableRooms[0]?.rate || state.rooms[0]?.rate || 3800;
  return {
    state_version: Number(state.settings.state_version) || 1,
    totalRooms: state.rooms.length,
    availableCount: availableRooms.length,
    baseRate: activeRate,
    bikeRate: state.settings.bikeRate,
    noticeBanner: state.settings.noticeEnabled ? state.settings.noticeBanner : '',
    promos: (state.settings.promos || []).filter((p) => p.active !== false),
    siteSettings: { ...DEFAULT_SETTINGS, ...state.settings },
    rooms: state.rooms.map((r) => ({ room_number: r.room_number, status: String(r.status || 'available').toLowerCase(), rate: r.rate })),
    blockedRanges: state.bookings
      .filter((b) => {
        const st = String(b.booking_status || b.status || '').toLowerCase();
        return st !== 'cancelled' && st !== 'checked-out' && st !== 'closed';
      })
      .map((b) => ({
        check_in: b.check_in,
        check_out: b.check_out,
        rooms: String(b.assigned_rooms || '').split(',').map((s) => s.trim()).filter(Boolean),
      })),
  };
}

export async function findAvailableRoomsForDates(env, checkIn, checkOut, neededCount = 1) {
  const state = await readState(env);
  const occupied = new Set();
  for (const b of state.bookings) {
    const st = String(b.booking_status || b.status || '').toLowerCase();
    if (st === 'cancelled' || st === 'checked-out' || st === 'closed') continue;
    if (b.check_in < checkOut && b.check_out > checkIn) {
      String(b.assigned_rooms || '').split(',').map((s) => s.trim()).filter(Boolean).forEach((rn) => occupied.add(rn));
    }
  }
  const free = state.rooms.filter((r) => String(r.status || '').toLowerCase() === 'available' && !occupied.has(String(r.room_number)));
  return {
    ok: free.length >= neededCount,
    assigned: free.slice(0, neededCount).map((r) => String(r.room_number)),
    remainingCount: free.length,
    rate: free[0]?.rate || state.rooms[0]?.rate || 3800,
    settings: state.settings,
  };
}

export async function getAdminOverview(env) {
  const state = await readState(env);
  const availableToday = state.rooms.filter((r) => String(r.status || '').toLowerCase() === 'available').length;
  const activeCheckIns = state.bookings.filter((b) => b.booking_status === 'Checked-In' || b.status === 'CHECKED_IN').length;
  const confirmedBookings = state.bookings.filter((b) => !['Cancelled', 'CANCELLED'].includes(b.booking_status || b.status)).length;

  const billedTotal = state.bookings.filter((b) => b.booking_status !== 'Cancelled').reduce((s, b) => s + (Number(b.total_amount) || 0), 0);
  const collectedOnline = state.payments.filter((p) => p.method === 'Cashfree').reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const collectedDesk = state.payments.filter((p) => p.method !== 'Cashfree').reduce((s, p) => s + (Number(p.amount) || 0), 0);
  const pendingDue = state.bookings.filter((b) => b.booking_status !== 'Cancelled').reduce((s, b) => s + (Number(b.balance_due) || 0), 0);

  return {
    state_version: Number(state.settings.state_version) || 1,
    kpis: {
      availableToday,
      totalRooms: state.rooms.length,
      activeCheckIns,
      confirmedBookings,
      revenue: collectedOnline + collectedDesk || state.bookings.reduce((s, b) => s + (Number(b.amount_paid) || 0), 0),
      billedTotal,
      collectedOnline,
      collectedDesk,
      pendingDue,
    },
    rooms: state.rooms,
    bookings: state.bookings,
    guests: state.guests,
    payments: state.payments,
    notification_logs: state.notification_logs,
    settings: state.settings,
  };
}

export async function upsertGuestFromBooking(env, b) {
  const phone = String(b.guest_phone || '').replace(/\D/g, '').slice(-10) || b.guest_phone;
  if (!phone) return null;
  const id = `G_${phone}`;
  const now = new Date().toISOString();
  const paid = Number(b.amount_paid) || 0;

  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    const ex = await env.DB.prepare('SELECT * FROM guests WHERE phone = ?').bind(phone).first();
    if (ex) {
      await env.DB.prepare('UPDATE guests SET full_name = ?, email = COALESCE(NULLIF(?, ""), email), total_stays = total_stays + 1, total_spent = total_spent + ? WHERE phone = ?')
        .bind(b.guest_name || ex.full_name, b.email || b.guest_email || '', paid, phone).run();
    } else {
      await env.DB.prepare('INSERT OR IGNORE INTO guests (id, full_name, phone, email, guest_tag, total_stays, total_spent, created_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)')
        .bind(id, b.guest_name || 'Guest', phone, b.email || b.guest_email || '', 'Regular', paid, now).run();
    }
    return id;
  }
  const ex = MEM.guests.find((g) => g.phone === phone);
  if (ex) {
    ex.total_stays += 1;
    ex.total_spent += paid;
  } else {
    MEM.guests.unshift({ id, full_name: b.guest_name || 'Guest', phone, email: b.email || b.guest_email || '', id_proof_type: '', id_proof_number: '', guest_tag: 'Regular', notes: '', total_stays: 1, total_spent: paid, created_at: now });
  }
  return id;
}

export async function updateRoom(env, roomNumber, patch) {
  const num = Number(roomNumber);
  const now = new Date().toISOString();
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    const existing = await env.DB.prepare('SELECT * FROM rooms WHERE room_number = ?').bind(num).first();
    if (!existing) return null;
    const nextStatus = patch.status || existing.status;
    const nextRate = patch.rate !== undefined ? Math.max(500, Number(patch.rate) || 3800) : existing.rate;
    await env.DB.prepare('UPDATE rooms SET status = ?, rate = ?, updated_at = ? WHERE room_number = ?').bind(nextStatus, nextRate, now, num).run();
    await bumpStateVersion(env);
    return { ...existing, status: nextStatus, rate: nextRate, updated_at: now };
  }
  const r = MEM.rooms.find((x) => Number(x.room_number) === num);
  if (!r) return null;
  if (patch.status) r.status = patch.status;
  if (patch.rate !== undefined) r.rate = Math.max(500, Number(patch.rate) || 3800);
  r.updated_at = now;
  await bumpStateVersion(env);
  return r;
}

export async function bulkUpdateRoomRates(env, rate) {
  const safeRate = Math.max(500, Number(rate) || 3800);
  const now = new Date().toISOString();
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    await env.DB.prepare('UPDATE rooms SET rate = ?, updated_at = ?').bind(safeRate, now).run();
    await bumpStateVersion(env);
    const res = await env.DB.prepare('SELECT * FROM rooms ORDER BY room_number ASC').all();
    return res.results || [];
  }
  MEM.rooms.forEach((r) => { r.rate = safeRate; r.updated_at = now; });
  await bumpStateVersion(env);
  return MEM.rooms;
}

export async function upsertBooking(env, booking) {
  const now = booking.created_at || new Date().toISOString();
  const total = Number(booking.total_amount) || 0;
  const paid = booking.amount_paid !== undefined ? Number(booking.amount_paid) : (booking.payment_status === 'PAID' ? total : 0);
  const due = Math.max(0, total - paid);
  const status = booking.status || (booking.booking_status === 'Checked-In' ? 'CHECKED_IN' : booking.booking_status === 'CLOSED' ? 'CLOSED' : 'CONFIRMED');

  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    const existing = await env.DB.prepare('SELECT * FROM bookings WHERE booking_id = ? OR order_id = ?').bind(booking.booking_id || '', booking.order_id || '').first();
    if (existing) {
      const m = { ...existing, ...booking, amount_paid: paid, balance_due: due, status };
      await env.DB.prepare(`UPDATE bookings SET guest_name = ?, guest_email = ?, email = ?, guest_phone = ?, check_in = ?, check_out = ?, guests = ?, assigned_rooms = ?, rental_bike = ?, total_amount = ?, amount_paid = ?, balance_due = ?, payment_status = ?, payment_method = ?, booking_status = ?, status = ?, notes = ? WHERE booking_id = ?`)
        .bind(m.guest_name, m.guest_email || '', m.email || m.guest_email || '', m.guest_phone, m.check_in, m.check_out, Number(m.guests) || 2, String(m.assigned_rooms || '101'), m.rental_bike ? 1 : 0, total, paid, due, m.payment_status, m.payment_method || 'Cashfree', m.booking_status, status, m.notes || '', existing.booking_id).run();
      await bumpStateVersion(env);
      return m;
    }
    await env.DB.prepare(`INSERT INTO bookings (booking_id, order_id, guest_name, guest_email, email, guest_phone, check_in, check_out, guests, assigned_rooms, rental_bike, promo_code, base_amount, addons_amount, extra_charges, discount_amount, total_amount, amount_paid, balance_due, payment_status, payment_method, booking_status, status, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(booking.booking_id, booking.order_id || '', booking.guest_name, booking.guest_email || '', booking.email || booking.guest_email || '', booking.guest_phone || '', booking.check_in, booking.check_out, Number(booking.guests) || 2, String(booking.assigned_rooms || '101'), booking.rental_bike ? 1 : 0, booking.promo_code || '', Number(booking.base_amount) || total, Number(booking.addons_amount) || 0, 0, 0, total, paid, due, booking.payment_status || 'PENDING', booking.payment_method || 'Cashfree', booking.booking_status || 'Confirmed', status, booking.notes || '', now).run();
    if (paid > 0) {
      await env.DB.prepare('INSERT OR IGNORE INTO payments (id, booking_id, amount, method, reference_id, type, recorded_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(`PAY_${Date.now()}`, booking.booking_id, paid, booking.payment_method || 'Cashfree', booking.order_id || booking.booking_id, 'ADVANCE', now).run();
    }
    await upsertGuestFromBooking(env, { ...booking, amount_paid: paid });
    await bumpStateVersion(env);
    return { ...booking, amount_paid: paid, balance_due: due, status, created_at: now };
  }

  const record = { ...booking, amount_paid: paid, balance_due: due, status, extra_charges: 0, discount_amount: 0, created_at: now };
  MEM.bookings.unshift(record);
  if (paid > 0) MEM.payments.unshift({ id: `PAY_${Date.now()}`, booking_id: booking.booking_id, amount: paid, method: booking.payment_method || 'Cashfree', reference_id: booking.order_id || '', type: 'ADVANCE', recorded_at: now });
  await upsertGuestFromBooking(env, record);
  await bumpStateVersion(env);
  return record;
}

export async function updateBookingById(env, bookingId, patch) {
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    const ex = await env.DB.prepare('SELECT * FROM bookings WHERE booking_id = ?').bind(bookingId).first();
    if (!ex) return null;
    const m = { ...ex, ...patch };
    await env.DB.prepare('UPDATE bookings SET booking_status = ?, status = ?, assigned_rooms = ?, notes = ?, payment_status = ? WHERE booking_id = ?')
      .bind(m.booking_status, m.status || m.booking_status.toUpperCase(), String(m.assigned_rooms), m.notes || '', m.payment_status, bookingId).run();
    await bumpStateVersion(env);
    return m;
  }
  const ex = MEM.bookings.find((b) => b.booking_id === bookingId);
  if (!ex) return null;
  Object.assign(ex, patch);
  await bumpStateVersion(env);
  return ex;
}

export async function checkInBooking(env, bookingId, { id_proof_type = '', id_proof_number = '' } = {}) {
  const b = await updateBookingById(env, bookingId, { booking_status: 'Checked-In', status: 'CHECKED_IN' });
  if (!b) return null;
  const phone = String(b.guest_phone || '').replace(/\D/g, '').slice(-10);
  if (env?.DB && phone) {
    await env.DB.prepare('UPDATE guests SET id_proof_type = COALESCE(NULLIF(?, ""), id_proof_type), id_proof_number = COALESCE(NULLIF(?, ""), id_proof_number) WHERE phone = ?')
      .bind(id_proof_type, id_proof_number, phone).run();
  }
  return b;
}

export async function addExtraCharges(env, bookingId, extraAmount, note = '') {
  const add = Math.max(0, Number(extraAmount) || 0);
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    const ex = await env.DB.prepare('SELECT * FROM bookings WHERE booking_id = ?').bind(bookingId).first();
    if (!ex) return null;
    const nextExtra = (Number(ex.extra_charges) || 0) + add;
    const nextTotal = (Number(ex.total_amount) || 0) + add;
    const nextDue = Math.max(0, nextTotal - (Number(ex.amount_paid) || 0));
    const nextPayStatus = nextDue === 0 ? 'PAID' : (Number(ex.amount_paid) > 0 ? 'PARTIAL' : 'PENDING');
    const nextNotes = note ? `${ex.notes ? ex.notes + ' | ' : ''}+₹${add}: ${note}` : ex.notes;
    await env.DB.prepare('UPDATE bookings SET extra_charges = ?, total_amount = ?, balance_due = ?, payment_status = ?, notes = ? WHERE booking_id = ?')
      .bind(nextExtra, nextTotal, nextDue, nextPayStatus, nextNotes, bookingId).run();
    await bumpStateVersion(env);
    return { ...ex, extra_charges: nextExtra, total_amount: nextTotal, balance_due: nextDue, payment_status: nextPayStatus, notes: nextNotes };
  }
  const ex = MEM.bookings.find((b) => b.booking_id === bookingId);
  if (!ex) return null;
  ex.extra_charges = (Number(ex.extra_charges) || 0) + add;
  ex.total_amount = (Number(ex.total_amount) || 0) + add;
  ex.balance_due = Math.max(0, ex.total_amount - (Number(ex.amount_paid) || 0));
  ex.payment_status = ex.balance_due === 0 ? 'PAID' : 'PARTIAL';
  await bumpStateVersion(env);
  return ex;
}

export async function recordPayment(env, { booking_id, amount, method = 'UPI', reference_id = '', type = 'SETTLEMENT' }) {
  const amt = Math.max(0, Number(amount) || 0);
  const now = new Date().toISOString();
  const payId = `PAY_${Date.now()}_${Math.floor(10 + Math.random() * 89)}`;
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    const ex = await env.DB.prepare('SELECT * FROM bookings WHERE booking_id = ?').bind(booking_id).first();
    if (!ex) return null;
    await env.DB.prepare('INSERT INTO payments (id, booking_id, amount, method, reference_id, type, recorded_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(payId, booking_id, amt, method, reference_id || payId, type, now).run();
    const nextPaid = (Number(ex.amount_paid) || 0) + amt;
    const nextDue = Math.max(0, (Number(ex.total_amount) || 0) - nextPaid);
    const nextPayStatus = nextDue === 0 ? 'PAID' : 'PARTIAL';
    await env.DB.prepare('UPDATE bookings SET amount_paid = ?, balance_due = ?, payment_status = ?, payment_method = ? WHERE booking_id = ?')
      .bind(nextPaid, nextDue, nextPayStatus, method, booking_id).run();
    const gPhone = String(ex.guest_phone || '').replace(/\D/g, '').slice(-10);
    if (gPhone && amt > 0) {
      await env.DB.prepare('UPDATE guests SET total_spent = total_spent + ? WHERE phone = ?').bind(amt, gPhone).run();
    }
    await bumpStateVersion(env);
    return { ...ex, amount_paid: nextPaid, balance_due: nextDue, payment_status: nextPayStatus };
  }
  const ex = MEM.bookings.find((b) => b.booking_id === booking_id);
  if (!ex) return null;
  MEM.payments.unshift({ id: payId, booking_id, amount: amt, method, reference_id, type, recorded_at: now });
  ex.amount_paid = (Number(ex.amount_paid) || 0) + amt;
  ex.balance_due = Math.max(0, ex.total_amount - ex.amount_paid);
  ex.payment_status = ex.balance_due === 0 ? 'PAID' : 'PARTIAL';
  await bumpStateVersion(env);
  return ex;
}

export async function settleAndCloseBooking(env, { booking_id, settlement_amount = 0, settlement_method = 'UPI', bike_returned = true, closed_by_note = '' }) {
  if (Number(settlement_amount) > 0) {
    await recordPayment(env, { booking_id, amount: Number(settlement_amount), method: settlement_method, type: 'SETTLEMENT' });
  }
  const now = new Date().toISOString();
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    const ex = await env.DB.prepare('SELECT * FROM bookings WHERE booking_id = ?').bind(booking_id).first();
    if (!ex) return null;
    await env.DB.prepare("UPDATE bookings SET booking_status = 'CLOSED', status = 'CLOSED', payment_status = 'PAID', balance_due = 0, bike_returned = ?, closed_at = ?, closed_by_note = ? WHERE booking_id = ?")
      .bind(bike_returned ? 1 : 0, now, closed_by_note, booking_id).run();
    const rooms = String(ex.assigned_rooms || '').split(',').map((s) => Number(s.trim())).filter(Boolean);
    for (const rn of rooms) {
      await env.DB.prepare("UPDATE rooms SET status = 'available', updated_at = ? WHERE room_number = ?").bind(now, rn).run();
    }
    await bumpStateVersion(env);
    return { ...ex, booking_status: 'CLOSED', status: 'CLOSED', payment_status: 'PAID', balance_due: 0, bike_returned: bike_returned ? 1 : 0, closed_at: now };
  }
  const ex = MEM.bookings.find((b) => b.booking_id === booking_id);
  if (!ex) return null;
  Object.assign(ex, { booking_status: 'CLOSED', status: 'CLOSED', payment_status: 'PAID', balance_due: 0, bike_returned: bike_returned ? 1 : 0, closed_at: now, closed_by_note });
  await bumpStateVersion(env);
  return ex;
}

export async function updateGuest(env, id, patch) {
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    const ex = await env.DB.prepare('SELECT * FROM guests WHERE id = ?').bind(id).first();
    if (!ex) return null;
    const m = { ...ex, ...patch };
    await env.DB.prepare('UPDATE guests SET guest_tag = ?, id_proof_type = ?, id_proof_number = ?, notes = ? WHERE id = ?')
      .bind(m.guest_tag || 'Regular', m.id_proof_type || '', m.id_proof_number || '', m.notes || '', id).run();
    await bumpStateVersion(env);
    return m;
  }
  const ex = MEM.guests.find((g) => g.id === id);
  if (!ex) return null;
  Object.assign(ex, patch);
  await bumpStateVersion(env);
  return ex;
}

export async function logNotification(env, entry) {
  const id = `NTF_${Date.now()}_${Math.floor(100 + Math.random() * 899)}`;
  const now = new Date().toISOString();
  const row = { id, ...entry, created_at: now };
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    await env.DB.prepare('INSERT INTO notification_logs (id, booking_id, channel, recipient, template_name, status, detail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, entry.booking_id, entry.channel, entry.recipient, entry.template_name, entry.status, entry.detail || '', now).run();
    await bumpStateVersion(env);
    return row;
  }
  MEM.notification_logs.unshift(row);
  await bumpStateVersion(env);
  return row;
}

export async function updateSettings(env, patch) {
  if (env?.DB) {
    await ensureD1Seeded(env.DB);
    const row = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind('resort_settings').first();
    const cur = row?.value ? { ...DEFAULT_SETTINGS, ...JSON.parse(row.value) } : structuredClone(DEFAULT_SETTINGS);
    const next = { ...cur, ...patch, state_version: (Number(cur.state_version) || 1) + 1 };
    await env.DB.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').bind('resort_settings', JSON.stringify(next)).run();
    return next;
  }
  MEM.settings = { ...MEM.settings, ...patch, state_version: (Number(MEM.settings.state_version) || 1) + 1 };
  return MEM.settings;
}
