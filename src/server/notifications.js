// Live Email (Resend) & Modular WhatsApp / SMS Notification Dispatcher

function buildTemplates(eventType, b) {
  const room = b.assigned_rooms || '101';
  const total = Number(b.total_amount || 0).toLocaleString('en-IN');
  const paid = Number(b.amount_paid || 0).toLocaleString('en-IN');
  const due = Number(b.balance_due || 0).toLocaleString('en-IN');

  if (eventType === 'ADMIN_TEST') {
    return {
      template: 'ADMIN_TEST_EMAIL',
      subject: 'Luna Park & Resort — Resend Email Integration Test',
      text: 'This is a live test email from your Luna Park & Resort Operations Console (/admin). Resend API & Cloudflare Workers are connected properly.',
    };
  }
  if (eventType === 'CHECKED_IN') {
    return {
      template: 'GUEST_CHECKED_IN',
      subject: `Welcome to Luna Park & Resort — Room ${room} Checked In (${b.booking_id})`,
      text: `Vanakkam ${b.guest_name}! You are checked into Room ${room} at Luna Park & Resort (Near Auroville & Auro Beach). Check-out: ${b.check_out}. Need bikes or dining? Call 9790718207.`,
    };
  }
  if (eventType === 'BOOKING_CLOSED') {
    return {
      template: 'FINAL_SETTLEMENT_RECEIPT',
      subject: `Final Settlement Receipt — ${b.booking_id} (Luna Park & Resort)`,
      text: `Thank you for staying with Luna Park & Resort, ${b.guest_name}! Booking ${b.booking_id} (Room ${room}) is settled & closed. Total Bill: ₹${total} | Paid: ₹${paid} | Balance Due: ₹${due}.`,
    };
  }
  return {
    template: 'BOOKING_CONFIRMED',
    subject: `Reservation Confirmed — ${b.booking_id} | Luna Park & Resort, Pondicherry`,
    text: `Hello ${b.guest_name}, your booking ${b.booking_id} at Luna Park & Resort (Near Auroville & Auro Beach) is confirmed! Room: ${room} | ${b.check_in} to ${b.check_out} | Total: ₹${total} | Paid: ₹${paid}.`,
  };
}

export async function sendChannelNotification(env, channel, booking, eventType = 'BOOKING_CONFIRMED') {
  const tpl = buildTemplates(eventType, booking);
  const emailTo = (booking.email || booking.guest_email || '').trim();
  const notifyEmail = (env?.RESORT_NOTIFY_EMAIL || 'yolosolutions01@gmail.com').trim();
  const fromEmail = (env?.RESORT_FROM_EMAIL || 'onboarding@resend.dev').trim();
  const phoneTo = String(booking.guest_phone || '9790718207').replace(/\D/g, '');

  if (channel === 'EMAIL') {
    const toList = Array.from(new Set([emailTo, notifyEmail].filter(Boolean)));
    if (!env?.RESEND_API_KEY) {
      return {
        ok: true,
        channel: 'EMAIL',
        status: 'demo_fallback',
        providerId: null,
        error: null,
        from: fromEmail,
        to: toList,
        template_name: tpl.template,
        preview: tpl.text,
      };
    }

    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: toList,
          subject: tpl.subject,
          html: `<div style="font-family:sans-serif;max-width:560px;padding:24px;border:1px solid #e5e0d5;border-radius:14px;background:#faf8f4;">
            <div style="font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#b55b41;margin-bottom:6px;">Luna Park &amp; Resort · Pondicherry</div>
            <h2 style="color:#0b1120;margin:0 0 12px;font-family:Georgia,serif;">${tpl.subject}</h2>
            <p style="color:#222;line-height:1.65;margin:0 0 16px;">${tpl.text}</p>
            <hr style="border:none;border-top:1px solid #e5e0d5;margin:16px 0;" />
            <small style="color:#666;">Near Auroville &amp; Auro Beach · 9790718207 / 7358281898 / 7338967338 · www.thelunapark.com</small>
          </div>`,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          channel: 'EMAIL',
          status: 'failed',
          providerId: null,
          error: data.message || `Resend HTTP ${res.status}`,
          from: fromEmail,
          to: toList,
          template_name: tpl.template,
        };
      }
      return {
        ok: true,
        channel: 'EMAIL',
        status: 'sent',
        providerId: data.id || null,
        error: null,
        from: fromEmail,
        to: toList,
        template_name: tpl.template,
      };
    } catch (err) {
      return {
        ok: false,
        channel: 'EMAIL',
        status: 'failed',
        providerId: null,
        error: String(err?.message || err),
        from: fromEmail,
        to: toList,
        template_name: tpl.template,
      };
    }
  }

  if (channel === 'WHATSAPP' && env?.WHATSAPP_TOKEN && env?.WHATSAPP_PHONE_ID) {
    try {
      const res = await fetch(`https://graph.facebook.com/v20.0/${env.WHATSAPP_PHONE_ID}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.WHATSAPP_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: phoneTo.length === 10 ? `91${phoneTo}` : phoneTo,
          type: 'text',
          text: { body: tpl.text },
        }),
      });
      const data = await res.json().catch(() => ({}));
      return {
        ok: res.ok,
        channel: 'WHATSAPP',
        status: res.ok ? 'sent' : 'failed',
        providerId: data?.messages?.[0]?.id || null,
        error: res.ok ? null : (data?.error?.message || `WhatsApp HTTP ${res.status}`),
        to: phoneTo,
        template_name: tpl.template,
      };
    } catch (err) {
      return { ok: false, channel: 'WHATSAPP', status: 'failed', providerId: null, error: String(err?.message || err), to: phoneTo, template_name: tpl.template };
    }
  }

  if (channel === 'SMS' && env?.SMS_API_KEY && env?.SMS_SENDER_ID) {
    try {
      const res = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: env.SMS_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'q',
          sender_id: env.SMS_SENDER_ID,
          message: tpl.text,
          numbers: phoneTo.slice(-10),
        }),
      });
      const data = await res.json().catch(() => ({}));
      return {
        ok: res.ok,
        channel: 'SMS',
        status: res.ok ? 'sent' : 'failed',
        providerId: data?.request_id || null,
        error: res.ok ? null : (data?.message || `SMS HTTP ${res.status}`),
        to: phoneTo,
        template_name: tpl.template,
      };
    } catch (err) {
      return { ok: false, channel: 'SMS', status: 'failed', providerId: null, error: String(err?.message || err), to: phoneTo, template_name: tpl.template };
    }
  }

  return {
    ok: true,
    channel,
    status: 'demo_fallback',
    providerId: null,
    error: null,
    to: phoneTo,
    template_name: tpl.template,
    preview: tpl.text,
  };
}

export async function dispatchLifecycleNotifications(env, eventType, booking) {
  const results = [];
  for (const ch of ['EMAIL', 'WHATSAPP', 'SMS']) {
    results.push(await sendChannelNotification(env, ch, booking, eventType));
  }
  return results;
}
