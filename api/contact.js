module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();

  const { botcheck, name, email, phone, service, subject, message } = req.body || {};
  if (botcheck) return res.json({ ok: true });
  if (!name || !email || !message) return res.status(400).json({ error: 'Name, email, and message are required.' });

  function row(label, value) {
    if (!value) return '';
    const v = String(value).replace(/[<>"]/g, '').trim();
    return `<tr><td style="padding:6px 12px 6px 0;color:#888;font-size:13px;vertical-align:top">${label}</td><td style="padding:6px 0;font-size:13px;color:#f0f0f0">${v}</td></tr>`;
  }

  const html = `<div style="background:#0a0e1a;padding:32px;font-family:sans-serif">
<div style="max-width:580px;margin:0 auto;background:#0d1628;border:1px solid rgba(201,168,76,0.25);border-radius:8px;overflow:hidden">
<div style="background:#080f1e;padding:20px 28px;border-bottom:2px solid #c9a84c">
<strong style="color:#f0f0f0;font-size:15px">Certified Protection Agency — New Contact</strong></div>
<div style="padding:24px 28px"><table style="width:100%;border-collapse:collapse">
${row('Name', name)}${row('Email', email)}${row('Phone', phone)}${row('Service', service)}${row('Subject', subject)}${row('Message', message)}
</table></div></div></div>`;

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: 'CPA Website <noreply@cprotectionagency.com>',
      to: 'Info@cprotectionagency.com',
      reply_to: email,
      subject: `Contact: ${String(name).slice(0,80)} — ${String(subject || 'New Inquiry').slice(0,80)}`,
      html,
    }),
  });

  if (!r.ok) {
    const err = await r.text();
    console.error('Resend error:', err);
    return res.status(500).json({ error: 'Failed to send. Please email Info@cprotectionagency.com directly.' });
  }
  return res.json({ ok: true });
};
