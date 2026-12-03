// Certified Protection Agency — site behaviour
document.documentElement.classList.remove('no-js');

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Header: solid on scroll + mobile menu ---------- */
const header = document.querySelector('.site-header');
const toggle = document.querySelector('.menu-toggle');

if (header) {
  // Pages without a full-bleed hero keep the header solid from the start.
  const alwaysSolid = header.hasAttribute('data-solid');
  const onScroll = () => {
    header.classList.toggle('is-solid', alwaysSolid || window.scrollY > 40);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

if (header && toggle) {
  const setOpen = (open) => {
    header.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setOpen(!header.classList.contains('is-open')));
  header.querySelectorAll('.mobile-menu a').forEach((link) =>
    link.addEventListener('click', () => setOpen(false))
  );
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
}

/* ---------- Hero video: only load on capable connections ---------- */
const heroVideo = document.querySelector('.hero-media video');
if (heroVideo) {
  const saveData = navigator.connection && navigator.connection.saveData;
  const wideEnough = window.matchMedia('(min-width: 700px)').matches;
  if (!prefersReducedMotion && !saveData && wideEnough) {
    heroVideo.querySelectorAll('source[data-src]').forEach((s) => { s.src = s.dataset.src; });
    heroVideo.load();
    heroVideo.play().catch(() => {});
  } else {
    heroVideo.remove(); // the poster image underneath stays visible
  }
}

/* ---------- Reveal on scroll ---------- */
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !prefersReducedMotion) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  revealEls.forEach((el) => io.observe(el));
} else {
  revealEls.forEach((el) => el.classList.add('is-visible'));
}

/* ---------- Testimonials ---------- */
const quotes = document.querySelectorAll('.quote');
const quoteNav = document.querySelector('.quote-nav');
if (quotes.length > 1 && quoteNav) {
  let current = 0;
  let timer;
  const buttons = [...quotes].map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', `Show testimonial ${i + 1}`);
    b.addEventListener('click', () => { show(i); restart(); });
    quoteNav.appendChild(b);
    return b;
  });
  const show = (i) => {
    current = (i + quotes.length) % quotes.length;
    quotes.forEach((q, n) => q.classList.toggle('is-active', n === current));
    buttons.forEach((b, n) => b.setAttribute('aria-current', String(n === current)));
  };
  const restart = () => {
    clearInterval(timer);
    if (!prefersReducedMotion) timer = setInterval(() => show(current + 1), 7000);
  };
  show(0);
  restart();
}

/* ---------- Form helpers (Web3Forms) ---------- */
const WEB3FORMS_KEY = '698c0dcb-f590-41e3-b76c-7046c2ed6ef6';

function showStatus(el, type, title, body) {
  el.className = 'form-status' + (type === 'error' ? ' is-error' : '');
  el.innerHTML = `<strong>${title}</strong><p>${body}</p>`;
  el.setAttribute('role', type === 'error' ? 'alert' : 'status');
  el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'center' });
}

async function submitToWeb3Forms(form, extra) {
  const data = new FormData(form);
  if (!data.get('access_key')) data.append('access_key', WEB3FORMS_KEY);
  Object.entries(extra).forEach(([k, v]) => data.set(k, v));
  const res = await fetch('https://api.web3forms.com/submit', {
    method: 'POST',
    body: data,
    headers: { Accept: 'application/json' },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) throw new Error(json.message || `HTTP ${res.status}`);
}

const FALLBACK_HTML =
  'Please call <a href="tel:2143779391">214-377-9391</a> or email ' +
  '<a href="mailto:Info@cprotectionagency.com">Info@cprotectionagency.com</a> and we will respond directly.';

/* ---------- Consultation form ---------- */
const contactForm = document.getElementById('contact-form');
const contactStatus = document.getElementById('form-status');

if (contactForm && contactStatus) {
  // Pre-select a service when arriving from a service link, e.g. contact.html?service=transport
  const preset = new URLSearchParams(location.search).get('service');
  const select = contactForm.querySelector('select[name="service"]');
  if (preset && select && select.querySelector(`option[value="${CSS.escape(preset)}"]`)) {
    select.value = preset;
  }

  contactForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = contactForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Sending…';
    try {
      await submitToWeb3Forms(contactForm, { subject: 'New Consultation Request — CPA website' });
      contactForm.reset();
      contactForm.classList.add('hidden');
      showStatus(contactStatus, 'ok', 'Thank you. Your request has been received.',
        'A member of our team will contact you shortly. For anything urgent, call <a href="tel:2143779391">214-377-9391</a>.');
    } catch (err) {
      showStatus(contactStatus, 'error', 'Your message could not be sent.', FALLBACK_HTML);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Request a Consultation';
    }
  });
}

/* ---------- Careers application ---------- */
const appForm = document.getElementById('app-form');
const appStatus = document.getElementById('app-status');

if (appForm && appStatus) {
  appForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = appForm.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Submitting…';
    try {
      await submitToWeb3Forms(appForm, {});
      appForm.reset();
      appForm.classList.add('hidden');
      showStatus(appStatus, 'ok', 'Application submitted.',
        'Thank you for your interest in Certified Protection Agency. Our hiring team will review your application and be in touch.');
    } catch (err) {
      showStatus(appStatus, 'error', 'Your application could not be submitted.',
        'Nothing was lost — your answers are still on this page. Please try again in a moment, or ' + FALLBACK_HTML.charAt(0).toLowerCase() + FALLBACK_HTML.slice(1));
    } finally {
      btn.disabled = false;
      btn.textContent = 'Submit Application';
    }
  });
}

/* ---------- Footer year ---------- */
document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
