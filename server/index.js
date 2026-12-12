const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { Resend } = require('resend');

const app = express();
const PORT = process.env.PORT || 3000;
const resend = new Resend(process.env.RESEND_API_KEY);
const TO_EMAIL = 'Info@cprotectionagency.com';

// ── CORS ─────────────────────────────────────────────────────────────────────
const ALLOWED_ORIGINS = [
  'https://cprotectionagency.com',
  'https://www.cprotectionagency.com',
  /\.vercel\.app$/,          // allow any Vercel preview URL
  'http://localhost:5500',   // VS Code Live Server
  'http://localhost:3000',
  'http://127.0.0.1:5500',
];

app.use(cors({
  origin(origin, cb) {
    if (!origin) return cb(null, true); // curl / Postman
    const ok = ALLOWED_ORIGINS.some(o =>
      typeof o === 'string' ? o === origin : o.test(origin)
    );
    cb(ok ? null : new Error('Not allowed by CORS'));
  }
}));

app.use(express.json({ limit: '64kb' }));

// ── RATE LIMITER ──────────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many submissions. Please wait 15 minutes and try again.' }
});

// ── HELPERS ───────────────────────────────────────────────────────────────────
function clean(v) {
  if (v == null) return '';
  return String(v).replace(/[<>"]/g, '').trim().slice(0, 2000);
}

function row(label, value) {
  const v = clean(value);
  if (!v) return '';
  return `<tr><td style="padding:6px 12px 6px 0;color:#888;font-size:13px;white-space:nowrap;vertical-align:top">${label}</td><td style="padding:6px 0;font-size:13px;color:#f0f0f0">${v}</td></tr>`;
}

function emailWrapper(title, tableRows) {
  return `<!DOCTYPE html><html><body style="background:#0a0e1a;font-family:sans-serif;padding:32px">
<div style="max-width:600px;margin:0 auto;background:#0d1628;border:1px solid rgba(201,168,76,0.2);border-radius:8px;overflow:hidden">
  <div style="background:#080f1e;padding:24px 32px;border-bottom:2px solid #c9a84c">
    <img src="https://cprotectionagency.com/images/cpalogo2.jpeg" width="40" style="border-radius:50%;vertical-align:middle;margin-right:12px" />
    <span style="color:#f0f0f0;font-size:16px;font-weight:700;vertical-align:middle">Certified Protection Agency</span>
  </div>
  <div style="padding:28px 32px">
    <h2 style="color:#c9a84c;margin:0 0 20px;font-size:20px">${title}</h2>
    <table style="width:100%;border-collapse:collapse">${tableRows}</table>
  </div>
  <div style="padding:16px 32px;border-top:1px solid rgba(201,168,76,0.1);font-size:11px;color:#555">
    Sent from cprotectionagency.com
  </div>
</div></body></html>`;
}

// ── CONTACT FORM ──────────────────────────────────────────────────────────────
app.post('/contact', limiter, async (req, res) => {
  const { botcheck, name, email, phone, service, subject, message } = req.body;

  // Honeypot
  if (botcheck) return res.json({ ok: true });

  // Validate
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email, and message are required.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const html = emailWrapper('New Contact Form Submission', [
    row('Name', name),
    row('Email', email),
    row('Phone', phone),
    row('Service', service),
    row('Subject', subject),
    row('Message', message),
  ].join(''));

  try {
    await resend.emails.send({
      from: 'CPA Website <noreply@cprotectionagency.com>',
      to: TO_EMAIL,
      replyTo: clean(email),
      subject: `Contact: ${clean(name)} — ${clean(subject) || 'New Inquiry'}`,
      html,
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('Contact send error:', err.message);
    res.status(500).json({ error: 'Failed to send message. Please email us directly.' });
  }
});

// ── APPLICATION FORM ──────────────────────────────────────────────────────────
app.post('/apply', limiter, async (req, res) => {
  const data = req.body;

  // Honeypot
  if (data.botcheck) return res.json({ ok: true });

  // Validate required
  const required = { first_name: 'First name', last_name: 'Last name', email: 'Email', phone: 'Phone', address: 'Address' };
  for (const [field, label] of Object.entries(required)) {
    if (!data[field]) return res.status(400).json({ error: `${label} is required.` });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  const html = emailWrapper('New Employment Application', [
    // Personal
    '<tr><td colspan="2" style="padding:14px 0 4px;color:#c9a84c;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">CONTACT INFORMATION</td></tr>',
    row('Name', `${data.first_name} ${data.middle_initial || ''} ${data.last_name}`),
    row('Email', data.email),
    row('Phone', data.phone),
    row('DOB', data.dob),
    row('Address', `${data.address}, ${data.city}, ${data.state_zip}`),
    // Position
    '<tr><td colspan="2" style="padding:14px 0 4px;color:#c9a84c;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">POSITION</td></tr>',
    row('Desired Position', data.desired_position),
    row('Pay Desired', data.desired_pay),
    row('Type', data.position_type),
    row('Overtime', data.overtime),
    row('Heard About CPA', data.heard_about),
    // Licensing
    '<tr><td colspan="2" style="padding:14px 0 4px;color:#c9a84c;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">LICENSING & EQUIPMENT</td></tr>',
    row('TX Security License', data.tx_license),
    row('License Details', data.tx_license_details),
    row('Has Firearm', data.has_firearm),
    row('Firearm', `${data.firearm_make || ''} ${data.firearm_model || ''} ${data.firearm_caliber || ''} S/N:${data.firearm_serial || ''}`),
    row('Duty Belt', data.duty_belt),
    row('Black Boots', data.black_boots),
    row('Ballistic Vest', data.ballistic_vest),
    row('US Work Eligible', data.us_eligible),
    row('Shirt Size', data.shirt_size),
    row('Pants Size', data.pants_size),
    // Employment
    '<tr><td colspan="2" style="padding:14px 0 4px;color:#c9a84c;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">EMPLOYMENT HISTORY</td></tr>',
    row('Employer #1', data.emp1_name),
    row('Employer #1 Dates', `${data.emp1_start || ''} – ${data.emp1_end || ''}`),
    row('Employer #1 Role', data.emp1_position),
    row('Employer #1 Reason', data.emp1_reason),
    row('Employer #2', data.emp2_name),
    row('Employer #2 Dates', `${data.emp2_start || ''} – ${data.emp2_end || ''}`),
    row('Employer #2 Role', data.emp2_position),
    row('Employer #2 Reason', data.emp2_reason),
    row('LE Experience', data.law_enforcement),
    row('LE Years', data.law_enforcement_years),
    row('Security Experience', data.security_exp),
    row('Security Years', data.security_exp_years),
    // Military
    '<tr><td colspan="2" style="padding:14px 0 4px;color:#c9a84c;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">MILITARY</td></tr>',
    row('Served', data.military),
    row('Branch', data.military_branch),
    row('Discharge', data.military_discharge),
    row('Duties', data.military_duties),
    row('Special Skills', data.special_skills),
    row('Licenses/Certs', data.licenses_certs),
    // Education
    '<tr><td colspan="2" style="padding:14px 0 4px;color:#c9a84c;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">EDUCATION</td></tr>',
    row('HS Diploma', data.hs_diploma),
    row('High School', data.hs_name),
    row('HS Location', data.hs_location),
    row('College', data.college),
    row('College Name', data.college_name),
    row('College Location', data.college_location),
    row('Major', data.college_major),
    // Background
    '<tr><td colspan="2" style="padding:14px 0 4px;color:#c9a84c;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">BACKGROUND</td></tr>',
    row('Misdemeanor', data.misdemeanor),
    row('Felony', data.felony),
    row('License Revoked', data.license_revoked),
    row('Active Warrants', data.warrants),
    row('Illegal Drugs', data.illegal_drugs),
    row('Drug Test OK', data.drug_test),
    row('Parking Tickets', data.parking_tickets),
    // References
    '<tr><td colspan="2" style="padding:14px 0 4px;color:#c9a84c;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">REFERENCES</td></tr>',
    row('Ref #1', `${data.ref1_name || ''} — ${data.ref1_phone || ''} — ${data.ref1_occupation || ''} (${data.ref1_relationship || ''})`),
    row('Ref #2', `${data.ref2_name || ''} — ${data.ref2_phone || ''} — ${data.ref2_occupation || ''} (${data.ref2_relationship || ''})`),
    row('Ref #3', `${data.ref3_name || ''} — ${data.ref3_phone || ''} — ${data.ref3_occupation || ''} (${data.ref3_relationship || ''})`),
    row('Emergency Contact', `${data.emergency_name || ''} — ${data.emergency_phone || ''} (${data.emergency_relationship || ''})`),
    // Signature
    '<tr><td colspan="2" style="padding:14px 0 4px;color:#c9a84c;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">SIGNATURE</td></tr>',
    row('Signed By', data.signature),
    row('Date', data.signature_date),
  ].join(''));

  try {
    await resend.emails.send({
      from: 'CPA Careers <noreply@cprotectionagency.com>',
      to: TO_EMAIL,
      replyTo: clean(data.email),
      subject: `Application: ${clean(data.first_name)} ${clean(data.last_name)} — ${clean(data.desired_position) || 'Position'}`,
      html,
    });
    res.json({ ok: true });
  } catch (err) {
    console.error('Apply send error:', err.message);
    res.status(500).json({ error: 'Failed to submit application. Please email us directly.' });
  }
});

// ── HEALTH CHECK ──────────────────────────────────────────────────────────────
app.get('/health', (_, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => console.log(`CPA server running on port ${PORT}`));
