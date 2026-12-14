// ---- OVERLAY MENU ----
const ham = document.getElementById('ham');
const overlay = document.getElementById('overlay');
let menuOpen = false;

function closeMenu() {
  menuOpen = false;
  if (ham) {
    ham.classList.remove('open');
    ham.setAttribute('aria-expanded', 'false');
  }
  if (overlay) {
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
  }
  document.body.style.overflow = '';
}

if (ham && overlay) {
  ham.addEventListener('click', () => {
    menuOpen = !menuOpen;
    ham.classList.toggle('open', menuOpen);
    overlay.classList.toggle('open', menuOpen);
    ham.setAttribute('aria-expanded', String(menuOpen));
    overlay.setAttribute('aria-hidden', String(!menuOpen));
    document.body.style.overflow = menuOpen ? 'hidden' : '';
  });

  document.querySelectorAll('.ov-link, .ov-cta').forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && menuOpen) closeMenu();
  });
}

// ── SERVER URL — swap to your Render URL after deploy ────────────────────────
const API = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
  ? 'http://localhost:3000'
  : 'https://cpaagency.onrender.com';

// ---- STICKY NAV BACKGROUND ----
const siteNav = document.querySelector('.site-nav');
if (siteNav) {
  window.addEventListener('scroll', () => {
    siteNav.style.background = window.scrollY > 60
      ? 'rgba(9,9,15,0.98)'
      : 'rgba(9,9,15,0.92)';
  }, { passive: true });
}

// ---- CONTACT FORM ----
const form = document.getElementById('contact-form');
const confirmation = document.getElementById('form-confirmation');

async function fetchWithRetry(url, options, retries = 2) {
  for (let i = 0; i <= retries; i++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 90000);
      const res = await fetch(url, { ...options, signal: controller.signal });
      clearTimeout(timer);
      return res;
    } catch (err) {
      if (i === retries) throw err;
    }
  }
}

if (form && confirmation) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('[type="submit"]');
    btn.textContent = 'Sending…';
    btn.disabled = true;

    const body = Object.fromEntries(new FormData(form));

    try {
      const res = await fetchWithRetry(`${API}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      let json = {};
      try { json = await res.json(); } catch {}
      if (res.ok && json.ok) {
        confirmation.classList.remove('hidden');
        form.reset();
      } else {
        alert(json.error || `Server error (${res.status}). Please email Info@cprotectionagency.com directly.`);
      }
    } catch (err) {
      alert(`Could not reach the server. Please email Info@cprotectionagency.com directly.\n\n(${err.message})`);
    } finally {
      btn.textContent = 'Send Message';
      btn.disabled = false;
    }
  });
}

// Wake up the Render server as soon as the page loads so it's ready when the form is submitted
fetch(`${API}/health`).catch(() => {});
