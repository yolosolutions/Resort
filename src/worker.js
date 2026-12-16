import {
  getPublicInventory,
  getSyncState,
  getAdminOverview,
  updateRoom,
  bulkUpdateRoomRates,
  upsertBooking,
  updateBookingById,
  checkInBooking,
  addExtraCharges,
  recordPayment,
  settleAndCloseBooking,
  updateGuest,
  updateSettings,
} from './server/db.js';
import { dispatchLifecycleNotifications, sendChannelNotification } from './server/notifications.js';

const SUITES = {
  'vintage-room': { name: 'Luna Park Vintage Room', rate: 3800 },
};

const ADDONS = {
  'rental-bike': { name: 'Rental Bike (Full Day)', price: 500 },
  'outdoor-dinner': { name: 'Outdoor Courtyard Dinner', price: 1200 },
  'early-checkin': { name: 'Early Check-In & Pool Access', price: 800 },
};

const GST_RATE = 0.18;
const MEMORY_ORDERS = new Map();

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function calcNights(checkIn, checkOut) {
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 1;
  const diff = Math.round((end - start) / 86400000);
  return Math.max(1, Math.min(30, diff));
}

function computeTotals(payload) {
  const suite = SUITES[payload.suiteSlug];
  if (!suite) return null;

  const nights = calcNights(payload.checkIn, payload.checkOut);
  const roomSubtotal = suite.rate * nights;
  const addonIds = Array.isArray(payload.addons) ? payload.addons : [];
  const selectedAddons = addonIds
    .map((id) => (ADDONS[id] ? { id, ...ADDONS[id] } : null))
    .filter(Boolean);
  const addonsTotal = selectedAddons.reduce((sum, a) => sum + a.price, 0);
  const taxable = roomSubtotal + addonsTotal;
  const gst = Math.round(taxable * GST_RATE);
  const total = taxable + gst;

  return {
    suiteName: suite.name,
    nightlyRate: suite.rate,
    nights,
    roomSubtotal,
    selectedAddons,
    addonsTotal,
    gst,
    total,
  };
}

function generateBookingId() {
  return `LP-PDY-${Math.floor(1000 + Math.random() * 9000)}`;
}

async function getOrder(env, orderId) {
  if (env.ORDERS_KV) {
    const raw = await env.ORDERS_KV.get(`order:${orderId}`);
    if (raw) return JSON.parse(raw);
  }
  return MEMORY_ORDERS.get(orderId) || null;
}

async function putOrder(env, order) {
  MEMORY_ORDERS.set(order.order_id, order);
  if (env.ORDERS_KV) {
    await env.ORDERS_KV.put(`order:${order.order_id}`, JSON.stringify(order), { expirationTtl: 86400 * 7 });
  }
}

async function verifyWebhookSignature(secret, timestamp, rawBody, signature) {
  if (!secret || !timestamp || !signature) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(`${timestamp}${rawBody}`));
  const computed = btoa(String.fromCharCode(...new Uint8Array(mac)));
  if (computed.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < computed.length; i++) {
    diff |= computed.charCodeAt(i) ^ signature.charCodeAt(i);
  }
  return diff === 0;
}

async function handleCreateOrder(request, env) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: 'Invalid JSON payload' }, 400);
  }

  const breakdown = computeTotals(payload);
  if (!breakdown) {
    return json({ error: 'Unknown suite selection' }, 400);
  }

  const customer = payload.customer || {};
  if (!customer.name || !customer.email || !customer.phone) {
    return json({ error: 'Customer name, email, and phone are required' }, 400);
  }

  const orderId = `LUNA_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;
  const bookingId = generateBookingId();
  const appId = env.CASHFREE_APP_ID;
  const secretKey = env.CASHFREE_SECRET_KEY;

  const baseRecord = {
    order_id: orderId,
    booking_id: bookingId,
    order_status: 'ACTIVE',
    order_amount: breakdown.total,
    payment_method: 'Pending',
    payment_reference: null,
    breakdown,
    customer,
    checkIn: payload.checkIn,
    checkOut: payload.checkOut,
    guests: payload.guests,
    processed_events: [],
    webhook_received: false,
    created_at: new Date().toISOString(),
  };

  if (appId && secretKey) {
    const cfBase =
      env.CASHFREE_ENV === 'production'
        ? 'https://api.cashfree.com/pg/orders'
        : 'https://sandbox.cashfree.com/pg/orders';

    const origin = new URL(request.url).origin;
    const cfRes = await fetch(cfBase, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-version': '2023-08-01',
        'x-client-id': appId,
        'x-client-secret': secretKey,
      },
      body: JSON.stringify({
        order_id: orderId,
        order_amount: breakdown.total,
        order_currency: 'INR',
        customer_details: {
          customer_id: `guest_${Date.now()}`,
          customer_name: customer.name,
          customer_email: customer.email,
          customer_phone: customer.phone.replace(/\D/g, '').slice(-10) || '9840000000',
        },
        order_meta: {
          return_url: `${origin}/booking/status?order_id={order_id}&verify=1`,
        },
        order_note: `${breakdown.suiteName} (${breakdown.nights} nights) · ${bookingId}`,
      }),
    });

    const cfData = await cfRes.json().catch(() => ({}));
    if (!cfRes.ok || !cfData.payment_session_id) {
      return json(
        { error: cfData.message || 'Cashfree order creation failed', details: cfData },
        502
      );
    }

    const finalOrderId = cfData.order_id || orderId;
    await putOrder(env, { ...baseRecord, order_id: finalOrderId, mode: 'cashfree' });

    return json({
      mode: 'cashfree',
      env: env.CASHFREE_ENV === 'production' ? 'production' : 'sandbox',
      order_id: finalOrderId,
      booking_id: bookingId,
      payment_session_id: cfData.payment_session_id,
      order_amount: breakdown.total,
      breakdown,
    });
  }

  await putOrder(env, { ...baseRecord, mode: 'demo' });

  return json({
    mode: 'demo',
    env: 'sandbox',
    order_id: orderId,
    booking_id: bookingId,
    payment_session_id: `session_demo_${orderId}`,
    order_amount: breakdown.total,
    breakdown,
  });
}

async function handleVerifyOrder(request, env) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return json({ error: 'Invalid JSON payload' }, 400);
  }

  const { order_id: orderId, demo_outcome: demoOutcome, demo_method: demoMethod } = payload;
  if (!orderId) {
    return json({ error: 'order_id is required' }, 400);
  }

  const appId = env.CASHFREE_APP_ID;
  const secretKey = env.CASHFREE_SECRET_KEY;

  if (appId && secretKey && !demoOutcome) {
    const cfBase =
      env.CASHFREE_ENV === 'production'
        ? `https://api.cashfree.com/pg/orders/${encodeURIComponent(orderId)}`
        : `https://sandbox.cashfree.com/pg/orders/${encodeURIComponent(orderId)}`;

    const cfRes = await fetch(cfBase, {
      method: 'GET',
      headers: {
        'x-api-version': '2023-08-01',
        'x-client-id': appId,
        'x-client-secret': secretKey,
      },
    });

    const cfData = await cfRes.json().catch(() => ({}));
    if (!cfRes.ok) {
      return json({ error: cfData.message || 'Cashfree verification failed' }, 502);
    }

    const existing = (await getOrder(env, orderId)) || { order_id: orderId };
    const updated = {
      ...existing,
      order_status: cfData.order_status || 'ACTIVE',
      order_amount: cfData.order_amount ?? existing.order_amount,
      payment_method: 'Cashfree Sandbox PG',
      payment_reference: cfData.cf_order_id ? `CF-${cfData.cf_order_id}` : orderId,
    };
    await putOrder(env, updated);
    if (updated.order_status === 'PAID' && updated.booking_id) {
      const saved = await upsertBooking(env, {
        booking_id: updated.booking_id,
        order_id: updated.order_id,
        guest_name: updated.customer?.name || 'Online Guest',
        guest_email: updated.customer?.email || '',
        email: updated.customer?.email || '',
        guest_phone: updated.customer?.phone || '',
        check_in: updated.checkIn,
        check_out: updated.checkOut,
        guests: parseInt(updated.guests, 10) || 2,
        assigned_rooms: updated.assigned_rooms || '101',
        rental_bike: updated.rental_bike ? 1 : 0,
        total_amount: updated.order_amount,
        amount_paid: updated.order_amount,
        payment_status: 'PAID',
        payment_method: 'Cashfree',
        booking_status: 'Confirmed',
        notes: 'Confirmed via Cashfree PG',
      });
      await dispatchLifecycleNotifications(env, 'BOOKING_CONFIRMED', saved);
    }

    return json({
      mode: 'cashfree',
      order_id: updated.order_id,
      booking_id: updated.booking_id,
      order_status: updated.order_status,
      order_amount: updated.order_amount,
      payment_method: updated.payment_method,
      payment_reference: updated.payment_reference,
      verified: updated.order_status === 'PAID',
    });
  }

  const status = demoOutcome === 'FAILED' ? 'FAILED' : 'PAID';
  const existing = (await getOrder(env, orderId)) || { order_id: orderId };
  const updated = {
    ...existing,
    order_status: status,
    payment_method: demoMethod || 'Cashfree Sandbox Demo',
    payment_reference: existing.payment_reference || `CF_DEMO_${String(orderId).slice(-6)}`,
  };
  await putOrder(env, updated);
  if (status === 'PAID' && updated.booking_id) {
    const saved = await upsertBooking(env, {
      booking_id: updated.booking_id,
      order_id: updated.order_id,
      guest_name: updated.customer?.name || 'Online Guest',
      guest_email: updated.customer?.email || '',
      email: updated.customer?.email || '',
      guest_phone: updated.customer?.phone || '',
      check_in: updated.checkIn,
      check_out: updated.checkOut,
      guests: parseInt(updated.guests, 10) || 2,
      assigned_rooms: updated.assigned_rooms || '101',
      rental_bike: updated.rental_bike ? 1 : 0,
      total_amount: updated.order_amount,
      amount_paid: updated.order_amount,
      payment_status: 'PAID',
      payment_method: 'Cashfree',
      booking_status: 'Confirmed',
      notes: 'Confirmed via Cashfree Sandbox Demo',
    });
    await dispatchLifecycleNotifications(env, 'BOOKING_CONFIRMED', saved);
  }

  return json({
    mode: 'demo',
    order_id: orderId,
    booking_id: updated.booking_id,
    order_status: status,
    payment_method: updated.payment_method,
    payment_reference: updated.payment_reference,
    verified: status === 'PAID',
  });
}

async function handleCashfreeWebhook(request, env) {
  const rawBody = await request.text();
  const signature = request.headers.get('x-webhook-signature') || '';
  const timestamp = request.headers.get('x-webhook-timestamp') || '';

  if (env.CASHFREE_SECRET_KEY) {
    const valid = await verifyWebhookSignature(env.CASHFREE_SECRET_KEY, timestamp, rawBody, signature);
    if (!valid) {
      return json({ error: 'Invalid webhook signature' }, 401);
    }
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return json({ error: 'Invalid webhook JSON' }, 400);
  }

  const eventType = event.type || '';
  const orderId = event?.data?.order?.order_id;
  const cfPaymentId = String(event?.data?.payment?.cf_payment_id || eventType || Date.now());

  if (!orderId) {
    return json({ error: 'Missing order_id in webhook payload' }, 400);
  }

  const existing = (await getOrder(env, orderId)) || {
    order_id: orderId,
    booking_id: generateBookingId(),
    processed_events: [],
  };

  const eventKey = `${orderId}:${cfPaymentId}:${eventType}`;
  if (Array.isArray(existing.processed_events) && existing.processed_events.includes(eventKey)) {
    return json({ received: true, idempotent: true, order_id: orderId, order_status: existing.order_status });
  }

  let nextStatus = existing.order_status || 'ACTIVE';
  if (eventType === 'PAYMENT_SUCCESS_WEBHOOK') {
    nextStatus = 'PAID';
  } else if (eventType === 'PAYMENT_FAILED_WEBHOOK' || eventType === 'PAYMENT_USER_DROPPED_WEBHOOK') {
    nextStatus = 'FAILED';
  }

  const paymentMethod =
    event?.data?.payment?.payment_group ||
    event?.data?.payment?.payment_method?.upi?.upi_id ||
    existing.payment_method ||
    'Cashfree Webhook';

  const updated = {
    ...existing,
    order_status: nextStatus,
    order_amount: event?.data?.order?.order_amount ?? existing.order_amount,
    payment_method: paymentMethod,
    payment_reference: `CF-${cfPaymentId}`,
    webhook_received: true,
    webhook_event: eventType,
    processed_events: [...(existing.processed_events || []), eventKey],
    updated_at: new Date().toISOString(),
  };

  await putOrder(env, updated);

  return json({
    received: true,
    order_id: orderId,
    order_status: nextStatus,
    payment_reference: updated.payment_reference,
  });
}

async function handleGetOrderStatus(env, orderId) {
  let order = await getOrder(env, orderId);

  if (env.CASHFREE_APP_ID && env.CASHFREE_SECRET_KEY && (!order || order.order_status === 'ACTIVE')) {
    const cfBase =
      env.CASHFREE_ENV === 'production'
        ? `https://api.cashfree.com/pg/orders/${encodeURIComponent(orderId)}`
        : `https://sandbox.cashfree.com/pg/orders/${encodeURIComponent(orderId)}`;

    try {
      const cfRes = await fetch(cfBase, {
        method: 'GET',
        headers: {
          'x-api-version': '2023-08-01',
          'x-client-id': env.CASHFREE_APP_ID,
          'x-client-secret': env.CASHFREE_SECRET_KEY,
        },
      });
      if (cfRes.ok) {
        const cfData = await cfRes.json();
        order = {
          ...(order || { order_id: orderId, booking_id: generateBookingId() }),
          order_status: cfData.order_status || order?.order_status || 'ACTIVE',
          order_amount: cfData.order_amount ?? order?.order_amount,
          payment_method: order?.payment_method || 'Cashfree Sandbox PG',
          payment_reference: order?.payment_reference || (cfData.cf_order_id ? `CF-${cfData.cf_order_id}` : orderId),
        };
        await putOrder(env, order);
      }
    } catch {}
  }

  if (!order) {
    return json({ error: 'Order not found', order_id: orderId }, 404);
  }

  return json({
    order_id: order.order_id,
    booking_id: order.booking_id,
    order_status: order.order_status,
    order_amount: order.order_amount,
    payment_method: order.payment_method,
    payment_reference: order.payment_reference,
    webhook_received: Boolean(order.webhook_received),
    breakdown: order.breakdown,
    customer: order.customer,
  });
}

async function signSessionToken(payloadStr, secret) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadStr));
  const b64 = btoa(String.fromCharCode(...new Uint8Array(sig)));
  return `${btoa(payloadStr)}.${b64}`;
}

async function verifySessionToken(token, secret) {
  if (!token || !token.includes('.')) return null;
  const [dataB64, sigB64] = token.split('.');
  try {
    const payloadStr = atob(dataB64);
    const expected = await signSessionToken(payloadStr, secret);
    if (expected !== token) return null;
    const data = JSON.parse(payloadStr);
    if (!data.exp || Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

function getCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return '';
}

function getAdminSecret(env) {
  return env?.ADMIN_SESSION_SECRET || env?.ADMIN_PASSWORD || 'lunapark2026';
}

async function requireAdmin(request, env) {
  const secret = getAdminSecret(env);
  const token = getCookie(request, 'luna_admin_session');
  return verifySessionToken(token, secret);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/inventory' && request.method === 'GET') {
      return json(await getPublicInventory(env));
    }

    if (url.pathname === '/api/sync' && request.method === 'GET') {
      return json(await getSyncState(env));
    }

    if (url.pathname === '/api/admin/login' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const expected = env?.ADMIN_PASSWORD || 'lunapark2026';
      if (!body.password || body.password !== expected) {
        return json({ error: 'Invalid staff password.' }, 401);
      }
      const secret = getAdminSecret(env);
      const token = await signSessionToken(
        JSON.stringify({ role: 'admin', exp: Date.now() + 1000 * 60 * 60 * 12 }),
        secret
      );
      const isHttps = url.protocol === 'https:';
      const cookie = `luna_admin_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax${isHttps ? '; Secure' : ''}; Max-Age=43200`;
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Set-Cookie': cookie,
          'Cache-Control': 'no-store',
        },
      });
    }

    if (url.pathname === '/api/admin/logout' && request.method === 'POST') {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Set-Cookie': 'luna_admin_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0',
          'Cache-Control': 'no-store',
        },
      });
    }

    if (url.pathname === '/api/admin/session' && request.method === 'GET') {
      const session = await requireAdmin(request, env);
      if (!session) return json({ authenticated: false }, 401);
      return json({ authenticated: true, role: session.role });
    }

    if (url.pathname.startsWith('/api/admin/')) {
      const session = await requireAdmin(request, env);
      if (!session) return json({ error: 'Unauthorized' }, 401);

      if (url.pathname === '/api/admin/overview' && request.method === 'GET') {
        return json(await getAdminOverview(env));
      }

      if (url.pathname === '/api/admin/rooms/bulk-rate' && request.method === 'POST') {
        const body = await request.json().catch(() => ({}));
        const rooms = await bulkUpdateRoomRates(env, body.rate);
        return json({ rooms });
      }

      if (url.pathname === '/api/admin/rooms' && request.method === 'PATCH') {
        const body = await request.json().catch(() => ({}));
        const updated = await updateRoom(env, body.room_number, body);
        if (!updated) return json({ error: 'Room not found' }, 404);
        return json({ room: updated });
      }

      if (url.pathname === '/api/admin/bookings' && request.method === 'POST') {
        const body = await request.json().catch(() => ({}));
        const booking = {
          booking_id: generateBookingId(),
          order_id: `WALKIN_${Date.now()}`,
          guest_name: body.guest_name || 'Walk-In Guest',
          guest_email: body.guest_email || '',
          guest_phone: body.guest_phone || '9790718207',
          check_in: body.check_in,
          check_out: body.check_out,
          guests: Number(body.guests) || 2,
          assigned_rooms: String(body.assigned_rooms || '101'),
          rental_bike: body.rental_bike ? 1 : 0,
          promo_code: '',
          total_amount: Number(body.total_amount) || 3800,
          amount_paid: Number(body.amount_paid) || 0,
          payment_status: Number(body.amount_paid) >= (Number(body.total_amount) || 3800) ? 'PAID' : (Number(body.amount_paid) > 0 ? 'PARTIAL' : 'PENDING'),
          payment_method: body.payment_method || 'UPI',
          booking_status: 'Walk-In Block',
          notes: body.notes || 'Blocked via Front Desk',
        };
        const saved = await upsertBooking(env, booking);
        await dispatchLifecycleNotifications(env, 'BOOKING_CONFIRMED', saved);
        return json({ booking: saved }, 201);
      }

      const bActionMatch = url.pathname.match(/^\/api\/admin\/bookings\/([^/]+)\/(checkin|charge|payment|close)$/);
      if (bActionMatch && request.method === 'POST') {
        const bookingId = decodeURIComponent(bActionMatch[1]);
        const action = bActionMatch[2];
        const body = await request.json().catch(() => ({}));
        if (action === 'checkin') {
          const updated = await checkInBooking(env, bookingId, body);
          if (!updated) return json({ error: 'Booking not found' }, 404);
          await dispatchLifecycleNotifications(env, 'CHECKED_IN', updated);
          return json({ booking: updated });
        }
        if (action === 'charge') {
          const updated = await addExtraCharges(env, bookingId, body.amount, body.note);
          if (!updated) return json({ error: 'Booking not found' }, 404);
          return json({ booking: updated });
        }
        if (action === 'payment') {
          const updated = await recordPayment(env, { booking_id: bookingId, amount: body.amount, method: body.method, reference_id: body.reference_id, type: body.type || 'SETTLEMENT' });
          if (!updated) return json({ error: 'Booking not found' }, 404);
          return json({ booking: updated });
        }
        if (action === 'close') {
          const updated = await settleAndCloseBooking(env, { booking_id: bookingId, settlement_amount: body.settlement_amount, settlement_method: body.settlement_method, bike_returned: body.bike_returned !== false, closed_by_note: body.closed_by_note || '' });
          if (!updated) return json({ error: 'Booking not found' }, 404);
          await dispatchLifecycleNotifications(env, 'BOOKING_CLOSED', updated);
          return json({ booking: updated });
        }
      }

      const guestMatch = url.pathname.match(/^\/api\/admin\/guests\/([^/]+)$/);
      if (guestMatch && request.method === 'PATCH') {
        const body = await request.json().catch(() => ({}));
        const updated = await updateGuest(env, decodeURIComponent(guestMatch[1]), body);
        if (!updated) return json({ error: 'Guest not found' }, 404);
        return json({ guest: updated });
      }

      if (url.pathname === '/api/admin/notifications/send' && request.method === 'POST') {
        const body = await request.json().catch(() => ({}));
        const ov = await getAdminOverview(env);
        const booking = ov.bookings.find((b) => b.booking_id === body.booking_id);
        if (!booking) return json({ error: 'Booking not found' }, 404);
        const log = await sendChannelNotification(env, body.channel || 'EMAIL', booking, body.event_type || 'BOOKING_CONFIRMED');
        return json({ log });
      }

      if (url.pathname === '/api/admin/bookings' && request.method === 'PATCH') {
        const body = await request.json().catch(() => ({}));
        const updated = await updateBookingById(env, body.booking_id, body);
        if (!updated) return json({ error: 'Booking not found' }, 404);
        return json({ booking: updated });
      }

      if (url.pathname === '/api/admin/settings' && request.method === 'PATCH') {
        const body = await request.json().catch(() => ({}));
        const settings = await updateSettings(env, body);
        return json({ settings });
      }

      return json({ error: 'Not Found' }, 404);
    }

    if (url.pathname === '/api/payments/create-order' && request.method === 'POST') {
      return handleCreateOrder(request, env);
    }

    if (url.pathname === '/api/payments/verify-order' && request.method === 'POST') {
      return handleVerifyOrder(request, env);
    }

    if (url.pathname === '/api/webhooks/cashfree' && request.method === 'POST') {
      return handleCashfreeWebhook(request, env);
    }

    const statusMatch = url.pathname.match(/^\/api\/orders\/([^/]+)\/status$/);
    if (statusMatch && request.method === 'GET') {
      return handleGetOrderStatus(env, decodeURIComponent(statusMatch[1]));
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Not Found', { status: 404 });
  },
};
