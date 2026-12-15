const SUITES = {
  'garden-courtyard-suite': { name: 'Garden Courtyard Suite', rate: 18500 },
  'luna-plunge-pool-villa': { name: 'Luna Plunge Pool Villa', rate: 29000 },
  'sea-breeze-heritage-residence': { name: 'Sea-Breeze Heritage Residence', rate: 42000 },
};

const ADDONS = {
  'airport-transfer': { name: 'Pondicherry Airport / Station Transfer', price: 3500 },
  'nocturne-dinner': { name: 'Moonlit Rooftop Dinner at Nocturne', price: 6500 },
  'ayurveda-spa': { name: 'Sea-Salt Ayurveda Spa Ritual', price: 4800 },
};

const GST_RATE = 0.18;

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
  const num = Math.floor(1000 + Math.random() * 9000);
  return `LP-PDY-${num}`;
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
          return_url: `${origin}/booking/status?order_id={order_id}`,
        },
        order_note: `${breakdown.suiteName} (${breakdown.nights} nights) · ${bookingId}`,
      }),
    });

    const cfData = await cfRes.json().catch(() => ({}));
    if (!cfRes.ok || !cfData.payment_session_id) {
      return json(
        {
          error: cfData.message || 'Cashfree order creation failed',
          details: cfData,
        },
        502
      );
    }

    return json({
      mode: 'cashfree',
      env: env.CASHFREE_ENV === 'production' ? 'production' : 'sandbox',
      order_id: cfData.order_id || orderId,
      booking_id: bookingId,
      payment_session_id: cfData.payment_session_id,
      order_amount: breakdown.total,
      breakdown,
    });
  }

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

  if (appId && secretKey && !String(orderId).startsWith('LUNA_DEMO_') && !demoOutcome) {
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

    return json({
      mode: 'cashfree',
      order_id: cfData.order_id,
      order_status: cfData.order_status || 'ACTIVE',
      order_amount: cfData.order_amount,
      payment_method: 'Cashfree Sandbox PG',
      verified: cfData.order_status === 'PAID',
    });
  }

  const status = demoOutcome === 'FAILED' ? 'FAILED' : 'PAID';
  return json({
    mode: 'demo',
    order_id: orderId,
    order_status: status,
    payment_method: demoMethod || 'Cashfree Sandbox Demo',
    verified: status === 'PAID',
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/payments/create-order' && request.method === 'POST') {
      return handleCreateOrder(request, env);
    }

    if (url.pathname === '/api/payments/verify-order' && request.method === 'POST') {
      return handleVerifyOrder(request, env);
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Not Found', { status: 404 });
  },
};
