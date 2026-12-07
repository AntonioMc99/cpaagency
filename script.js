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

// ---- STICKY NAV BACKGROUND ----
const siteNav = document.querySelector('.site-nav');
if (siteNav) {
  window.addEventListener('scroll', () => {
    siteNav.style.background = window.scrollY > 60
      ? 'rgba(13,13,13,0.95)'
      : 'rgba(13,13,13,0.6)';
  }, { passive: true });
}

// ---- CONTACT FORM ----
const form = document.getElementById('contact-form');
const confirmation = document.getElementById('form-confirmation');

if (form && confirmation) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = new FormData(form);
    data.append('_subject', 'New Contact Form Submission - CPA');
    data.append('_captcha', 'false');
    try {
      data.append('access_key', '698c0dcb-f590-41e3-b76c-7046c2ed6ef6');
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: data,
        headers: { 'Accept': 'application/json' }
      });
      if (res.ok) {
        confirmation.classList.remove('hidden');
        form.reset();
      }
    } catch (_) {
      // silently fail — user can email directly
    }
  });
}
