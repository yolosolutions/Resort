// Live Email (Resend) & Modular WhatsApp / SMS Notification Dispatcher
import { logNotification } from './db.js';

function buildTemplates(eventType, b) {
  const room = b.assigned_rooms || '101';
  const total = Number(b.total_amount || 0).toLocaleString('en-IN');
  const paid = Number(b.amount_paid || 0).toLocaleString('en-IN');
  const due = Number(b.balance_due || 0).toLocaleString('en-IN');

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
  const emailTo = booking.email || booking.guest_email || '';
  const phoneTo = String(booking.guest_phone || '9790718207').replace(/\D/g, '');
  const recipient = channel === 'EMAIL' ? (emailTo || env?.RESORT_NOTIFY_EMAIL || 'guest@thelunapark.com') : phoneTo;

  let status = 'QUEUED_DEMO';
  let detail = tpl.text;

  if (channel === 'EMAIL' && env?.RESEND_API_KEY) {
    try {
      const from = env.RESORT_FROM_EMAIL || 'reservations@thelunapark.com';
      const toList = [emailTo, env.RESORT_NOTIFY_EMAIL].filter(Boolean);
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: toList.length ? toList : [from],
          subject: tpl.subject,
          html: `<div style="font-family:sans-serif;max-width:560px;padding:20px;border:1px solid #e5e0d5;border-radius:12px;">
            <h2 style="color:#0b1120;margin:0 0 8px;">Luna Park &amp; Resort · Pondicherry</h2>
            <p style="color:#333;line-height:1.6;">${tpl.text}</p>
            <hr style="border:none;border-top:1px solid #eee;margin:16px 0;" />
            <small style="color:#666;">Near Auroville &amp; Auro Beach · 9790718207 / 7358281898 / 7338967338</small>
          </div>`,
        }),
      });
      status = res.ok ? 'SENT' : 'FAILED';
      detail = res.ok ? `Resend Email sent to ${toList.join(', ')}` : `Resend HTTP ${res.status}`;
    } catch (err) {
      status = 'FAILED';
      detail = String(err?.message || err);
    }
  } else if (channel === 'WHATSAPP' && env?.WHATSAPP_TOKEN && env?.WHATSAPP_PHONE_ID) {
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
      status = res.ok ? 'SENT' : 'FAILED';
      detail = res.ok ? `WhatsApp sent to ${phoneTo}` : `WhatsApp HTTP ${res.status}`;
    } catch (err) {
      status = 'FAILED';
      detail = String(err?.message || err);
    }
  } else if (channel === 'SMS' && env?.SMS_API_KEY && env?.SMS_SENDER_ID) {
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
      status = res.ok ? 'SENT' : 'FAILED';
      detail = res.ok ? `SMS sent to ${phoneTo}` : `SMS HTTP ${res.status}`;
    } catch (err) {
      status = 'FAILED';
      detail = String(err?.message || err);
    }
  }

  return logNotification(env, {
    booking_id: booking.booking_id,
    channel,
    recipient,
    template_name: tpl.template,
    status,
    detail,
  });
}

export async function dispatchLifecycleNotifications(env, eventType, booking) {
  const results = [];
  for (const ch of ['EMAIL', 'WHATSAPP', 'SMS']) {
    results.push(await sendChannelNotification(env, ch, booking, eventType));
  }
  return results;
}
