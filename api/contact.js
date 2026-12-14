const { Resend } = require('resend');

const resend = new Resend(process.env.RESEND_API_KEY);
const TO_EMAIL = 'Info@cprotectionagency.com';

function clean(v) {
  if (v == null) return '';
  return String(v).replace(/[<>"]/g, '').trim().slice(0, 2000);
}

function row(label, value) {
  const v = clean(value);
  if (!v) return '';
  return `<tr><td style="padding:6px 12px 6px 0;color:#888;font-size:13px;white-space:nowrap;vertical-align:top">${label}</td><td style="padding:6px 0;font-size:13px;color:#f0f0f0">${v}</td></tr>`;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { botcheck, name, email, phone, service, subject, message } = req.body || {};

  if (botcheck) return res.json({ ok: true });

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email, and message are required.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const html = `<!DOCTYPE html><html><body style="background:#0a0e1a;font-family:sans-serif;padding:32px">
<div style="max-width:600px;margin:0 auto;background:#0d1628;border:1px solid rgba(201,168,76,0.2);border-radius:8px;overflow:hidden">
  <div style="background:#080f1e;padding:24px 32px;border-bottom:2px solid #c9a84c">
    <span style="color:#f0f0f0;font-size:16px;font-weight:700">Certified Protection Agency</span>
  </div>
  <div style="padding:28px 32px">
    <h2 style="color:#c9a84c;margin:0 0 20px;font-size:20px">New Contact Form Submission</h2>
    <table style="width:100%;border-collapse:collapse">
      ${row('Name', name)}
      ${row('Email', email)}
      ${row('Phone', phone)}
      ${row('Service', service)}
      ${row('Subject', subject)}
      ${row('Message', message)}
    </table>
  </div>
  <div style="padding:16px 32px;border-top:1px solid rgba(201,168,76,0.1);font-size:11px;color:#555">
    Sent from cprotectionagency.com
  </div>
</div></body></html>`;

  try {
    await resend.emails.send({
      from: 'CPA Website <noreply@cprotectionagency.com>',
      to: TO_EMAIL,
      replyTo: clean(email),
      subject: `Contact: ${clean(name)} — ${clean(subject) || 'New Inquiry'}`,
      html,
    });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Contact send error:', err.message);
    return res.status(500).json({ error: 'Failed to send. Please email Info@cprotectionagency.com directly.' });
  }
};
