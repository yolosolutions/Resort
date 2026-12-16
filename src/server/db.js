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
  noticeBanner: 'Boutique Sanctuary: Only 11 Rooms Available Near Auroville & Auro Beach',
  noticeEnabled: true,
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

async function readState(env) {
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
  const availableRooms = state.rooms.filter((r) => r.status === 'available');
  const activeRate = availableRooms[0]?.rate || state.rooms[0]?.rate || 3800;
  return {
    totalRooms: state.rooms.length,
    availableCount: availableRooms.length,
    baseRate: activeRate,
    bikeRate: state.settings.bikeRate,
    noticeBanner: state.settings.noticeEnabled ? state.settings.noticeBanner : '',
    promos: state.settings.promos.filter((p) => p.active),
    rooms: state.rooms.map((r) => ({
      room_number: r.room_number,
      status: r.status,
      rate: r.rate,
    })),
    blockedRanges: state.bookings
      .filter((b) => b.booking_status !== 'Cancelled')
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
  const state = await readState(env);
  const idx = state.bookings.findIndex((b) => b.booking_id === bookingId);
  if (idx === -1) return null;
  state.bookings[idx] = { ...state.bookings[idx], ...patch };
  await writeState(env, state);
  return state.bookings[idx];
}

export async function updateSettings(env, patch) {
  const state = await readState(env);
  state.settings = { ...state.settings, ...patch };
  await writeState(env, state);
  return state.settings;
}
