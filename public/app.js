import {
  SUITES,
  ADDONS,
  EXPERIENCES,
  TESTIMONIALS,
  GST_RATE,
  formatINR,
  calcNights,
  defaultDates,
} from '/data.js';
import { TRANSLATIONS } from '/i18n.js';

let currentLang = localStorage.getItem('luna_lang') || 'en';
if (!TRANSLATIONS[currentLang]) currentLang = 'en';
const t = () => TRANSLATIONS[currentLang];

function applyLangUI() {
  document.documentElement.lang = currentLang;
  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.lang === currentLang));
  });
  const navMap = {
    '/stays': t().nav.stays,
    '/experiences': t().nav.experiences,
    '/gallery': t().nav.gallery,
    '/location': t().nav.location,
  };
  document.querySelectorAll('.nav-links a[data-link], .mobile-drawer-links a[data-link]').forEach((a) => {
    const label = navMap[a.getAttribute('href')];
    if (label) a.textContent = label;
  });
  const resLabel = document.getElementById('navReserveLabel');
  if (resLabel) resLabel.textContent = t().nav.reserve;
  const rText = document.getElementById('ribbonText');
  if (rText) rText.textContent = t().ribbon[0];
  const inq = document.getElementById('inquiry');
  if (inq && t().footer) {
    const eb = inq.querySelector('.eyebrow');
    if (eb) eb.textContent = t().footer.eyebrow;
    const h2 = inq.querySelector('h2');
    if (h2) h2.innerHTML = t().footer.heading;
    const ld = inq.querySelector('.inquiry-lead');
    if (ld) ld.textContent = t().footer.lead;
    const sb = document.getElementById('inquirySubmitBtn');
    if (sb) {
      const sp = sb.querySelector('span');
      if (sp) sp.textContent = t().footer.sendBtn;
    }
    const wa = inq.querySelector('.wa-btn');
    if (wa) {
      const sp = wa.querySelector('span');
      if (sp) sp.textContent = t().footer.waBtn;
    }
  }
}

document.querySelectorAll('.lang-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    currentLang = btn.dataset.lang || 'en';
    localStorage.setItem('luna_lang', currentLang);
    applyLangUI();
    renderRoute();
  });
});

/* Theme Switcher (Sunlit Light <-> Moonlit Dark) */
let currentTheme = localStorage.getItem('luna_theme') || 'light';
const themeBtn = document.getElementById('themeToggleBtn');
const themeIcon = document.getElementById('themeIcon');
const sunSvg = '<circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="1.6"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>';
const moonSvg = '<path d="M15.5 4.5A8 8 0 1 0 20.5 17a6.5 6.5 0 0 1-5-12.5Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>';

function applyTheme(theme) {
  currentTheme = theme;
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('luna_theme', theme);
  if (themeIcon) themeIcon.innerHTML = theme === 'dark' ? sunSvg : moonSvg;
}
applyTheme(currentTheme);
if (themeBtn) {
  themeBtn.addEventListener('click', () => applyTheme(currentTheme === 'dark' ? 'light' : 'dark'));
}

/* Sanctuary Announcement & Scarcity Ribbon */
const scarcityRibbon = document.getElementById('scarcityRibbon');
const ribbonTextEl = document.getElementById('ribbonText');
const ribbonCloseBtn = document.getElementById('ribbonCloseBtn');
if (scarcityRibbon) {
  if (sessionStorage.getItem('luna_ribbon_dismissed') === '1') {
    scarcityRibbon.classList.add('is-dismissed');
    document.body.classList.remove('has-ribbon');
  } else {
    let rIdx = 0;
    setInterval(() => {
      const list = t().ribbon;
      rIdx = (rIdx + 1) % list.length;
      if (ribbonTextEl) ribbonTextEl.textContent = list[rIdx];
    }, 4500);
  }
  ribbonCloseBtn?.addEventListener('click', () => {
    scarcityRibbon.classList.add('is-dismissed');
    document.body.classList.remove('has-ribbon');
    sessionStorage.setItem('luna_ribbon_dismissed', '1');
  });
}
applyLangUI();

const STORE_KEY = 'luna_park_booking_v1';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('js', 'js-ready');

const arrowSvg = `<svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 9.5L9.5 2.5M9.5 2.5H4M9.5 2.5V8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const starSvg = `<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.3 6.9.8-5.1 4.7 1.4 6.8L12 17.3 5.9 20.6l1.4-6.8L2.2 9.1l6.9-.8L12 2z"/></svg>`;

function loadStore() {
  const defs = defaultDates();
  const base = {
    checkIn: defs.checkIn,
    checkOut: defs.checkOut,
    guests: '2 Guests',
    suiteSlug: SUITES[0].slug,
    addons: [],
    customer: { name: '', email: '', phone: '', arrivalTime: '2:00 PM (Standard)', requests: '' },
    lastOrder: null,
    lastVerification: null,
  };
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    return raw ? { ...base, ...JSON.parse(raw) } : base;
  } catch {
    return base;
  }
}

let store = loadStore();
function saveStore(patch) {
  store = { ...store, ...patch };
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {}
}

function getBreakdown(suiteSlug = store.suiteSlug, addons = store.addons, checkIn = store.checkIn, checkOut = store.checkOut) {
  const suite = SUITES.find((s) => s.slug === suiteSlug) || SUITES[0];
  const nights = calcNights(checkIn, checkOut);
  const roomSubtotal = suite.rate * nights;
  const selectedAddons = (addons || []).map((id) => ADDONS.find((a) => a.id === id)).filter(Boolean);
  const addonsTotal = selectedAddons.reduce((sum, a) => sum + a.price, 0);
  const taxable = roomSubtotal + addonsTotal;
  const gstPct = liveInventory?.siteSettings
    ? (liveInventory.siteSettings.gstEnabled === false ? 0 : (Number(liveInventory.siteSettings.gstRate ?? 18) / 100))
    : GST_RATE;
  const gst = Math.round(taxable * gstPct);
  const total = taxable + gst;
  return { suite, nights, roomSubtotal, selectedAddons, addonsTotal, gst, total };
}

/* Native Browser Scroll (no wheel hijacking) */
const lenis = null;

const appRoot = document.getElementById('appRoot');
const header = document.getElementById('siteHeader');
const navProgressBar = document.getElementById('navProgressBar');
const routeCurtain = document.getElementById('routeCurtain');
const routeCurtainEyebrow = document.getElementById('routeCurtainEyebrow');
const routeCurtainTitle = document.getElementById('routeCurtainTitle');
const initialLoader = document.getElementById('initialLoader');

function getRouteLoaderMeta(pathname) {
  const p = pathname.replace(/\/+$/, '') || '/';
  if (p === '/') return { eyebrow: 'Near Auroville · Pondicherry', title: 'Luna Park &amp; <em>Resort</em>' };
  if (p === '/stays') return { eyebrow: '11 Vintage-Charm Rooms', title: 'Stays &amp; <em>Rooms</em>' };
  if (p.startsWith('/stays/')) {
    const slug = p.replace('/stays/', '');
    const suite = SUITES.find((s) => s.slug === slug);
    if (suite) return { eyebrow: suite.badge, title: suite.name };
  }
  if (p === '/experiences' || p === '/dining') return { eyebrow: '1 Outdoor Dining · Pool · Rental Bikes', title: 'Dining &amp; <em>Experiences</em>' };
  if (p === '/gallery') return { eyebrow: 'Visual Journal', title: 'Nine <em>Frames</em>' };
  if (p === '/location') return { eyebrow: 'Near Auroville & Auro Beach', title: 'Pondicherry <em>Location</em>' };
  if (p === '/booking') return { eyebrow: 'Reservation & Payment', title: 'Resort <em>Checkout</em>' };
  if (p === '/booking/status') return { eyebrow: 'Reservation Dossier', title: 'Booking <em>Status</em>' };
  return { eyebrow: 'Luna Park & Resort', title: 'Relax. Refresh. <em>Reconnect.</em>' };
}
const toast = document.getElementById('inquiryToast');
const toastMsg = document.getElementById('toastMessage');
let toastTimer;

/* Branded Initial Preloader (unhurried reveal on page load, respects reduced-motion) */
(function initPreloader() {
  if (!initialLoader) return;
  if (reducedMotion) {
    initialLoader.classList.add('is-done');
    return;
  }
  setTimeout(() => initialLoader.classList.add('is-done'), 1350);
})();

function showToast(title, msg) {
  const strong = toast.querySelector('strong');
  if (strong) strong.textContent = title;
  toastMsg.textContent = msg;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 5200);
}

function showConfirmDialog({ title = 'Confirm Action', message = '', confirmLabel = 'Confirm', cancelLabel = 'Cancel' } = {}) {
  return new Promise((resolve) => {
    const backdrop = document.createElement('div');
    backdrop.className = 'admin-drawer-backdrop';
    backdrop.style.zIndex = '9999';
    backdrop.style.alignItems = 'center';
    backdrop.style.justifyContent = 'center';
    backdrop.innerHTML = `
      <div class="admin-drawer-panel" role="dialog" aria-modal="true" style="max-width:420px;width:92%;height:auto;border-radius:20px;padding:24px;box-shadow:0 24px 64px rgba(10,16,32,0.38);">
        <span class="eyebrow" style="color:var(--terracotta);opacity:1;">Luna Park Operations</span>
        <h3 style="font-family:var(--font-display);font-size:1.5rem;margin:6px 0 8px;">${title}</h3>
        <p style="font-size:14px;line-height:1.55;color:var(--ink-muted);margin:0 0 20px;">${message}</p>
        <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;">
          <button type="button" data-cfm-cancel class="btn-pill btn-outline-light" style="padding:10px 18px;font-size:13px;">${cancelLabel}</button>
          <button type="button" data-cfm-ok class="btn-pill btn-brass" style="padding:10px 20px;font-size:13px;">${confirmLabel}</button>
        </div>
      </div>`;
    const cleanup = (val) => {
      backdrop.remove();
      resolve(val);
    };
    backdrop.querySelector('[data-cfm-cancel]').addEventListener('click', () => cleanup(false));
    backdrop.querySelector('[data-cfm-ok]').addEventListener('click', () => cleanup(true));
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) cleanup(false); });
    document.body.appendChild(backdrop);
  });
}

/* Scroll Effects (Header, Scroll Rail, Manifesto Words) */
const scrollRailFill = document.getElementById('scrollRailFill');
let manifesto = null;
let manifestoWords = [];
let lastLitCount = -1;
let ticking = false;

function updateOnScroll() {
  ticking = false;
  const y = window.scrollY;
  header.classList.toggle('is-scrolled', y > 48);

  if (scrollRailFill) {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    scrollRailFill.style.transform = `scaleY(${Math.min(1, Math.max(0, y / maxScroll)).toFixed(3)})`;
  }

  if (manifesto && manifestoWords.length) {
    if (reducedMotion) {
      if (lastLitCount !== manifestoWords.length) {
        lastLitCount = manifestoWords.length;
        manifestoWords.forEach((w) => w.classList.add('is-lit'));
      }
    } else {
      const rect = manifesto.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.top < vh && rect.bottom > 0) {
        const start = vh * 0.94;
        const end = vh * 0.64;
        const progress = Math.max(0, Math.min(1, (start - rect.top) / (start - end)));
        const litCount = Math.ceil(progress * manifestoWords.length);
        if (litCount !== lastLitCount) {
          lastLitCount = litCount;
          manifestoWords.forEach((w, idx) => w.classList.toggle('is-lit', idx < litCount));
        }
      }
    }
  }
}

window.addEventListener(
  'scroll',
  () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateOnScroll);
    }
  },
  { passive: true }
);

function initMotionForView() {
  document.documentElement.classList.add('fonts-ready');
  const appearEls = appRoot.querySelectorAll('.appear');
  appearEls.forEach((el) => {
    el.addEventListener('animationend', (e) => {
      if (e.target === el) el.classList.add('is-in');
    });
  });
  const heroTitle = appRoot.querySelector('.hero-title');
  if (heroTitle) {
    const emEl = heroTitle.querySelector('em');
    if (emEl) emEl.addEventListener('animationend', () => heroTitle.classList.add('is-em-done'));
  }
  setTimeout(() => {
    appearEls.forEach((el) => el.classList.add('is-in'));
    if (heroTitle) heroTitle.classList.add('is-em-done');
  }, 2200);

  manifesto = document.getElementById('sanctuaryManifesto');
  manifestoWords = [];
  lastLitCount = -1;
  if (manifesto) {
    const parts = manifesto.textContent.trim().split(/\s+/);
    manifesto.textContent = '';
    parts.forEach((word, i) => {
      const span = document.createElement('span');
      span.className = 'sw-word';
      span.textContent = word;
      manifesto.appendChild(span);
      manifestoWords.push(span);
      if (i < parts.length - 1) manifesto.appendChild(document.createTextNode(' '));
    });
  }

  appRoot.querySelectorAll('[data-stagger]').forEach((group) => {
    const step = Number(group.dataset.stagger || 100);
    const base = Number(group.dataset.staggerBase || 0);
    group.querySelectorAll('[data-reveal]').forEach((el, i) => {
      el.style.setProperty('--rd', `${base + i * step}ms`);
    });
  });

  const revealTargets = appRoot.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const revealIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            revealIO.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '40px 0px -2% 0px' }
    );
    revealTargets.forEach((el) => revealIO.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('is-in'));
  }

  const countEls = appRoot.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window && countEls.length) {
    const countIO = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = Number(el.dataset.count || 0);
          countIO.unobserve(el);
          if (reducedMotion || !target) {
            el.textContent = String(target);
            return;
          }
          const startTime = performance.now();
          const dur = 1200;
          const stepCount = (now) => {
            const p = Math.min(1, (now - startTime) / dur);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = String(Math.round(eased * target));
            if (p < 1) requestAnimationFrame(stepCount);
          };
          requestAnimationFrame(stepCount);
        });
      },
      { threshold: 0.5 }
    );
    countEls.forEach((el) => countIO.observe(el));
  }

  updateOnScroll();
}

/* Navigation & Routing with Smooth Transition & Progress Bar */
function navigate(to) {
  const targetUrl = new URL(to, window.location.origin);
  const currentUrl = new URL(window.location.href);

  if (targetUrl.pathname === currentUrl.pathname && targetUrl.hash) {
    const el = document.getElementById(targetUrl.hash.slice(1));
    if (el) {
      el.querySelectorAll('[data-reveal]').forEach((n) => n.classList.add('is-in'));
      if (lenis) lenis.scrollTo(el, { offset: -24 });
      else el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    }
    return;
  }

  if (navProgressBar && !reducedMotion) {
    navProgressBar.classList.remove('is-complete');
    navProgressBar.classList.add('is-active');
  }
  const skipCurtain = targetUrl.pathname.startsWith('/stays/') || targetUrl.pathname === '/booking';
  if (!reducedMotion && !skipCurtain) {
    const meta = getRouteLoaderMeta(targetUrl.pathname);
    if (routeCurtainEyebrow) routeCurtainEyebrow.textContent = meta.eyebrow;
    if (routeCurtainTitle) routeCurtainTitle.innerHTML = meta.title;
    appRoot.classList.add('is-transitioning');
    if (routeCurtain) routeCurtain.classList.add('is-active');
  }

  const commitNav = () => {
    window.history.pushState({}, '', targetUrl.pathname + targetUrl.search + targetUrl.hash);
    renderRoute();

    if (targetUrl.hash) {
      setTimeout(() => {
        const el = document.getElementById(targetUrl.hash.slice(1));
        if (el) {
          el.querySelectorAll('[data-reveal]').forEach((n) => n.classList.add('is-in'));
          if (lenis) lenis.scrollTo(el, { offset: -24 });
          else el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
        }
      }, 100);
    } else {
      if (lenis) lenis.scrollTo(0, { immediate: true });
      else window.scrollTo(0, 0);
    }

    setTimeout(() => {
      appRoot.classList.remove('is-transitioning');
      if (routeCurtain) routeCurtain.classList.remove('is-active');
      if (navProgressBar) {
        navProgressBar.classList.remove('is-active');
        navProgressBar.classList.add('is-complete');
        setTimeout(() => navProgressBar.classList.remove('is-complete'), 350);
      }
    }, reducedMotion ? 0 : 380);
  };

  if (reducedMotion) {
    commitNav();
  } else {
    setTimeout(commitNav, 680);
  }
}

document.addEventListener('click', (e) => {
  const qvBtn = e.target.closest('[data-quick-view]');
  if (qvBtn) {
    openQuickView(qvBtn.dataset.quickView);
    return;
  }
  const link = e.target.closest('a[data-link]');
  if (!link) return;
  const href = link.getAttribute('href');
  if (!href || href.startsWith('http')) return;
  e.preventDefault();
  setDrawer(false);
  navigate(href);
});

window.addEventListener('popstate', () => renderRoute());

function updateActiveNav(pathname) {
  document.querySelectorAll('.nav-links a[data-link]').forEach((a) => {
    const href = a.getAttribute('href') || '';
    const active =
      (href === '/stays' && pathname.startsWith('/stays')) ||
      (href === '/experiences' && (pathname === '/experiences' || pathname === '/dining')) ||
      (href === '/gallery' && pathname === '/gallery') ||
      (href === '/location' && pathname === '/location');
    a.classList.toggle('is-active', active);
  });
}

/* Mobile Drawer */
const openMenuBtn = document.getElementById('openMenuBtn');
const closeMenuBtn = document.getElementById('closeMenuBtn');
const mobileDrawer = document.getElementById('mobileDrawer');

function setDrawer(open) {
  mobileDrawer.classList.toggle('is-open', open);
  mobileDrawer.setAttribute('aria-hidden', String(!open));
  openMenuBtn.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
  if (lenis) open ? lenis.stop() : lenis.start();
}

openMenuBtn.addEventListener('click', () => setDrawer(true));
closeMenuBtn.addEventListener('click', () => setDrawer(false));
window.addEventListener('resize', () => {
  if (window.innerWidth > 900) setDrawer(false);
});

const calEl = document.getElementById('lunaDatePicker');
const calMonthLabel = document.getElementById('calMonthLabel');
const calDaysGrid = document.getElementById('calDaysGrid');
let calActiveField = 'checkIn';
let calViewDate = new Date();
let calOnPick = null;

function fmtDisplayDate(iso) {
  if (!iso) return 'Select date';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function closeCalendar() {
  if (!calEl) return;
  calEl.classList.remove('is-open');
  calEl.setAttribute('aria-hidden', 'true');
}

function renderCalendarGrid() {
  if (!calDaysGrid || !calMonthLabel) return;
  const year = calViewDate.getFullYear();
  const month = calViewDate.getMonth();
  calMonthLabel.textContent = new Date(year, month, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayIso = new Date().toISOString().split('T')[0];

  let html = '';
  for (let i = 0; i < firstDay; i++) html += '<span></span>';
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const isPast = iso < todayIso;
    const isStart = iso === store.checkIn;
    const isEnd = iso === store.checkOut;
    const inRange = store.checkIn && store.checkOut && iso > store.checkIn && iso < store.checkOut;
    const cls = ['luna-cal-day', isStart || isEnd ? 'is-selected' : '', inRange ? 'is-in-range' : ''].filter(Boolean).join(' ');
    html += `<button type="button" class="${cls}" data-cal-iso="${iso}" ${isPast ? 'disabled' : ''}>${d}</button>`;
  }
  calDaysGrid.innerHTML = html;
}

function openCalendar(anchorBtn, field, onPick) {
  if (!calEl || !anchorBtn) return;
  calActiveField = field;
  calOnPick = onPick;
  const seed = store[field] || store.checkIn;
  if (seed) {
    const [y, m] = seed.split('-').map(Number);
    calViewDate = new Date(y, m - 1, 1);
  }
  renderCalendarGrid();
  const rect = anchorBtn.getBoundingClientRect();
  const top = Math.min(window.innerHeight - 330, rect.bottom + 10);
  const left = Math.max(12, Math.min(window.innerWidth - 344, rect.left));
  calEl.style.top = `${Math.max(12, top)}px`;
  calEl.style.left = `${left}px`;
  calEl.classList.add('is-open');
  calEl.setAttribute('aria-hidden', 'false');
}

if (calEl) {
  document.getElementById('calPrevBtn').addEventListener('click', () => {
    calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() - 1, 1);
    renderCalendarGrid();
  });
  document.getElementById('calNextBtn').addEventListener('click', () => {
    calViewDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth() + 1, 1);
    renderCalendarGrid();
  });
  calDaysGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cal-iso]');
    if (!btn) return;
    const iso = btn.dataset.calIso;
    if (calActiveField === 'checkIn') {
      let nextOut = store.checkOut;
      if (!nextOut || nextOut <= iso) {
        const d = new Date(iso);
        d.setDate(d.getDate() + 1);
        nextOut = d.toISOString().split('T')[0];
      }
      saveStore({ checkIn: iso, checkOut: nextOut });
      calActiveField = 'checkOut';
      renderCalendarGrid();
    } else {
      if (iso <= store.checkIn) {
        saveStore({ checkIn: iso });
      } else {
        saveStore({ checkOut: iso });
        closeCalendar();
      }
    }
    if (calOnPick) calOnPick();
  });
  document.addEventListener('click', (e) => {
    if (!calEl.classList.contains('is-open')) return;
    if (!calEl.contains(e.target) && !e.target.closest('[data-open-cal]')) closeCalendar();
  });
}

/* Lightbox */
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxCap = document.getElementById('lightboxCap');
function closeLightbox() {
  lightbox.classList.remove('is-open');
  document.body.style.overflow = '';
  if (lenis) lenis.start();
}
function openLightbox(src, cap) {
  lightboxImg.src = src;
  lightboxImg.alt = cap;
  lightboxCap.textContent = cap;
  lightbox.classList.add('is-open');
  document.body.style.overflow = 'hidden';
  if (lenis) lenis.stop();
}
document.getElementById('lightboxClose').addEventListener('click', closeLightbox);
lightbox.addEventListener('click', (e) => {
  if (e.target === lightbox) closeLightbox();
});
const filmModal = document.getElementById('filmModal');
const filmModalVideo = document.getElementById('filmModalVideo');
function closeFilmModal() {
  if (!filmModal) return;
  filmModal.classList.remove('is-open');
  if (filmModalVideo) {
    filmModalVideo.pause();
    filmModalVideo.removeAttribute('src');
    filmModalVideo.load();
  }
  document.body.style.overflow = '';
  if (lenis) lenis.start();
}
function openFilmModal(src = '/assets/WhatsApp Video 2026-12-15 at 12.14.07 PM.mp4') {
  if (!filmModal || !filmModalVideo) return;
  filmModalVideo.src = src;
  filmModal.classList.add('is-open');
  document.body.style.overflow = 'hidden';
  if (lenis) lenis.stop();
  filmModalVideo.play().catch(() => {});
}
document.getElementById('filmModalClose')?.addEventListener('click', closeFilmModal);
filmModal?.addEventListener('click', (e) => {
  if (e.target === filmModal) closeFilmModal();
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    setDrawer(false);
    closeLightbox();
    closeFilmModal();
    closeCfModal();
  }
});

/* Cashfree Demo Modal */
const cfModal = document.getElementById('cfDemoModal');
let cfModalResolve = null;

function closeCfModal(outcome = null) {
  cfModal.classList.remove('is-open');
  document.body.style.overflow = '';
  if (lenis) lenis.start();
  if (cfModalResolve) {
    const res = cfModalResolve;
    cfModalResolve = null;
    res(outcome);
  }
}

function openCfDemoSheet({ orderId, amount, suiteName, customer }) {
  document.getElementById('cfAmount').textContent = formatINR(amount);
  document.getElementById('cfOrderMeta').textContent = `${suiteName} · ${orderId}`;
  document.getElementById('cfCustomerMeta').textContent = `${customer.name} · ${customer.phone}`;
  cfModal.classList.add('is-open');
  document.body.style.overflow = 'hidden';
  if (lenis) lenis.stop();
  return new Promise((resolve) => {
    cfModalResolve = resolve;
  });
}

document.querySelectorAll('.cf-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.cf-tab').forEach((t) => t.setAttribute('aria-selected', 'false'));
    tab.setAttribute('aria-selected', 'true');
    const mode = tab.dataset.cfTab;
    document.getElementById('cfUpiPanel').hidden = mode !== 'upi';
    document.getElementById('cfCardPanel').hidden = mode !== 'card';
  });
});

document.getElementById('cfCloseBtn').addEventListener('click', () => closeCfModal(null));
document.getElementById('cfSimSuccess').addEventListener('click', () => {
  const activeTab = document.querySelector('.cf-tab[aria-selected="true"]')?.dataset.cfTab || 'upi';
  const method = activeTab === 'upi' ? 'UPI (testsuccess@gocash)' : 'Test Card (OTP 111000)';
  closeCfModal({ status: 'PAID', method });
});
document.getElementById('cfSimFail').addEventListener('click', () => {
  closeCfModal({ status: 'FAILED', method: 'Sandbox Simulated Failure' });
});
document.getElementById('cfSimWebhook').addEventListener('click', () => {
  closeCfModal({ status: 'WEBHOOK_DEMO', method: 'Cashfree Sandbox Webhook' });
});

/* Room Quick-Preview Modal */
const qvModal = document.getElementById('roomQuickModal');
function closeQuickView() {
  if (!qvModal) return;
  qvModal.classList.remove('is-open');
  document.body.style.overflow = '';
  if (lenis) lenis.start();
}
function openQuickView(slug) {
  const suite = SUITES.find((s) => s.slug === slug);
  if (!suite || !qvModal) return;
  document.getElementById('qvBadge').textContent = `${suite.badge} · Up to ${suite.maxGuests} Guests`;
  document.getElementById('qvTitle').textContent = suite.name;
  document.getElementById('qvImg').src = suite.gallery[0].src;
  document.getElementById('qvImg').alt = suite.name;
  document.getElementById('qvDesc').textContent = suite.longDesc;
  document.getElementById('qvAmenities').innerHTML = suite.amenities.slice(0, 6).map((a) => `<li>${a}</li>`).join('');
  document.getElementById('qvRate').textContent = `${formatINR(suite.rate)} / night`;
  document.getElementById('qvBookLink').setAttribute('href', `/stays/${suite.slug}`);
  qvModal.classList.add('is-open');
  document.body.style.overflow = 'hidden';
  if (lenis) lenis.stop();
}
if (qvModal) {
  document.getElementById('qvCloseBtn').addEventListener('click', closeQuickView);
  qvModal.addEventListener('click', (e) => { if (e.target === qvModal) closeQuickView(); });
  document.getElementById('qvBookLink').addEventListener('click', () => closeQuickView());
}

/* Floating Concierge Speed-Dial */
const conciergeDial = document.getElementById('conciergeDial');
const dialToggleBtn = document.getElementById('dialToggleBtn');
const dialMenu = document.getElementById('dialMenu');
if (conciergeDial && dialToggleBtn) {
  dialToggleBtn.addEventListener('click', () => {
    const open = !conciergeDial.classList.contains('is-open');
    conciergeDial.classList.toggle('is-open', open);
    dialToggleBtn.setAttribute('aria-expanded', String(open));
    if (dialMenu) dialMenu.setAttribute('aria-hidden', String(!open));
  });
  conciergeDial.querySelectorAll('[data-copy-phone]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const num = btn.dataset.copyPhone;
      try { await navigator.clipboard.writeText(num); } catch {}
      showToast('Phone Copied', `${num} copied. Tap to call +91 ${num} anytime.`);
    });
  });
}

/* VIEWS */
function renderSuiteCard(suite, nights = 1, showTotal = false) {
  const total = suite.rate * nights;
  const availInfo = checkAvailability(store.checkIn, store.checkOut, store.guests);
  const badgeText = liveInventory
    ? `${availInfo.remainingRooms} of 11 Rooms Available · Uniform Category`
    : suite.badge;
  return `
    <article class="suite-card" data-reveal="scale" data-tier="${suite.category}">
      <div class="suite-media">
        <img src="${suite.gallery[0].src}" alt="${suite.name}" loading="lazy" />
        <span class="suite-badge">${badgeText}</span>
      </div>
      <div class="suite-body">
        <h3 class="suite-title">${suite.name}</h3>
        <p class="suite-desc">${suite.shortDesc}</p>
        <ul class="suite-features">
          ${suite.highlights.map((h) => `<li>${h}</li>`).join('')}
        </ul>
        <div class="suite-footer">
          <div class="suite-rate">
            ${showTotal ? `${nights} Night${nights > 1 ? 's' : ''} Total` : 'From'}
            <strong>${formatINR(showTotal ? total : suite.rate)} <span style="font-family:var(--font-sans);font-size:12px;font-weight:400;color:var(--ink-muted);">${showTotal ? '+ GST' : '/ night'}</span></strong>
          </div>
          <div style="display:flex;gap:8px;align-items:center;">
            <button type="button" class="btn-pill btn-outline-light no-motion" style="padding:9px 13px;font-size:12px;" data-quick-view="${suite.slug}">Quick View</button>
            <a href="/stays/${suite.slug}" data-link class="btn-pill btn-suite no-motion">
              <span>View Room</span>
            </a>
          </div>
        </div>
      </div>
    </article>
  `;
}

const TOTAL_ROOMS = 11;
const MAX_GUESTS_PER_ROOM = 3;
const PRESET_FULL_DATES = ['2026-12-25', '2026-12-31', '2027-01-01'];
let liveInventory = null;

async function syncLiveInventory() {
  try {
    const hadInventory = Boolean(liveInventory);
    const prevVersion = liveInventory?.state_version;
    const res = await fetch('/api/inventory', { cache: 'no-store' });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) return;
    liveInventory = await res.json();
    const prevRate = SUITES[0]?.rate;
    if (liveInventory.baseRate && SUITES[0]) {
      SUITES[0].rate = liveInventory.baseRate;
    }
    if (liveInventory.siteSettings?.roomDescription && SUITES[0]) {
      SUITES[0].shortDesc = liveInventory.siteSettings.roomDescription;
    }
    if (liveInventory.bikeRate) {
      const bike = ADDONS.find((a) => a.id === 'rental-bike');
      if (bike) bike.price = liveInventory.bikeRate;
    }
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    const ss = liveInventory.siteSettings;
    if (ss?.photos && SUITES[0]) {
      SUITES[0].image = ss.photos.room || SUITES[0].image;
      SUITES[0].images = [ss.photos.room || '/assets/real-room-1.jpg', ss.photos.pool || '/assets/real-pool.jpg', ss.photos.dining || '/assets/real-dining-1.jpg'];
    }
    if (ss?.photos && EXPERIENCES.length) {
      if (EXPERIENCES[0] && ss.photos.pool) EXPERIENCES[0].image = ss.photos.pool;
      if (EXPERIENCES[1] && ss.photos.dining) EXPERIENCES[1].image = ss.photos.dining;
    }
    if (ss?.whatsappPhone) {
      document.querySelectorAll('a[href^="https://wa.me/91"]').forEach((a) => {
        a.href = a.href.replace(/https:\/\/wa\.me\/91\d+/, `https://wa.me/91${ss.whatsappPhone.replace(/\D/g, '')}`);
      });
    }
    if (path !== '/admin' && (!hadInventory || prevVersion !== liveInventory.state_version || prevRate !== SUITES[0]?.rate)) {
      renderRoute();
      return;
    }
    const heroImg = document.getElementById('heroParallaxImg');
    if (heroImg && liveInventory.siteSettings?.photos?.hero) {
      heroImg.src = liveInventory.siteSettings.photos.hero;
    }
    const heroTitleEl = document.querySelector('.hero-title');
    if (heroTitleEl && currentLang === 'en' && liveInventory.siteSettings?.heroTitle) {
      heroTitleEl.innerHTML = liveInventory.siteSettings.heroTitle;
    }
    const heroSubEl = document.querySelector('.hero-sub');
    if (heroSubEl && currentLang === 'en' && liveInventory.siteSettings?.heroSub) {
      heroSubEl.textContent = liveInventory.siteSettings.heroSub;
    }
  } catch {}
}
syncLiveInventory();

function getBookedMap() {
  try {
    return JSON.parse(localStorage.getItem('luna_booked_dates') || '{}');
  } catch {
    return {};
  }
}

function recordBookedDates(checkIn, checkOut, rooms = 1) {
  if (!checkIn || !checkOut) return;
  const map = getBookedMap();
  const cur = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);
  while (cur < end) {
    const key = cur.toISOString().slice(0, 10);
    map[key] = Math.min(TOTAL_ROOMS, (map[key] || 0) + rooms);
    cur.setDate(cur.getDate() + 1);
  }
  localStorage.setItem('luna_booked_dates', JSON.stringify(map));
}

function checkAvailability(checkIn, checkOut, guests = 2, roomsRequested = 1) {
  const nights = calcNights(checkIn, checkOut);
  if (!checkIn || !checkOut || nights < 1) {
    return { available: false, remainingRooms: 0, reason: 'Check-out date must be after check-in date.' };
  }
  const g = Math.max(1, Number(guests) || 1);
  const roomsNeeded = Math.max(roomsRequested, Math.ceil(g / MAX_GUESTS_PER_ROOM));

  let remainingRooms = TOTAL_ROOMS;
  if (liveInventory?.rooms?.length) {
    const occupied = new Set();
    for (const rng of liveInventory.blockedRanges || []) {
      if (rng.check_in < checkOut && rng.check_out > checkIn) {
        (rng.rooms || []).forEach((rn) => occupied.add(String(rn).trim()));
      }
    }
    const freeRooms = liveInventory.rooms.filter(
      (r) =>
        String(r.status || '').toLowerCase() === 'available' &&
        !occupied.has(String(r.room_number))
    );
    remainingRooms = freeRooms.length;
  } else {
    const map = getBookedMap();
    const cur = new Date(`${checkIn}T00:00:00`);
    const end = new Date(`${checkOut}T00:00:00`);
    while (cur < end) {
      const key = cur.toISOString().slice(0, 10);
      const booked = map[key] || 0;
      remainingRooms = Math.min(remainingRooms, Math.max(0, TOTAL_ROOMS - booked));
      cur.setDate(cur.getDate() + 1);
    }
  }

  if (remainingRooms <= 0) {
    return { available: false, remainingRooms: 0, reason: 'All 11 rooms are booked or blocked for the selected dates.' };
  }
  if (roomsNeeded > remainingRooms) {
    return {
      available: false,
      remainingRooms,
      reason: `Only ${remainingRooms} room${remainingRooms > 1 ? 's' : ''} left (max ${remainingRooms * MAX_GUESTS_PER_ROOM} guests) for these dates.`,
    };
  }
  return { available: true, remainingRooms, roomsNeeded };
}

function renderSanctuaryMapCardHtml() {
  const m = t().map3d;
  const availCount = liveInventory?.availableCount ?? 11;
  const bikePrice = ADDONS.find((a) => a.id === 'rental-bike')?.price || 500;
  return `
    <div class="sanctuary-3d-card" data-reveal>
      <div class="sanctuary-3d-stage" id="sanctuary3dStage" style="cursor:default;" aria-label="${m.eyebrow}">
        <svg class="sanctuary-blueprint-svg" viewBox="0 0 560 320" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Luna Park & Resort Architectural Courtyard Blueprint">
          <rect width="560" height="320" fill="#0b1120"/>
          <!-- Architectural blueprint grid & perimeter -->
          <g stroke="#c9a66b" stroke-opacity="0.16" stroke-width="1">
            <rect x="24" y="24" width="512" height="272" rx="14"/>
            <line x1="24" y1="122" x2="536" y2="122" stroke-dasharray="4 4"/>
            <line x1="365" y1="24" x2="365" y2="296" stroke-dasharray="4 4"/>
          </g>
          <!-- Animated architectural sightline from courtyard hub to active zone -->
          <path id="bpSightline" class="bp-sightline" d="M365 122 L192 73" stroke="#c9a66b" stroke-opacity="0.6" stroke-width="1.2" stroke-dasharray="4 4" stroke-linecap="round"/>
          <circle cx="365" cy="122" r="3.5" fill="#c9a66b" fill-opacity="0.75"/>

          <!-- Interactive Zone: Rooms Wing -->
          <g class="bp-zone is-active" data-zone="rooms" role="button" tabindex="0" aria-label="${m.pins.rooms.title}">
            <rect class="bp-zone-box" x="44" y="42" width="296" height="62" rx="8" fill="#141c2e" stroke="#c9a66b" stroke-opacity="0.45"/>
            <text x="60" y="64" fill="#e7d4b3" font-family="Plus Jakarta Sans, sans-serif" font-size="10" letter-spacing="2">ROOMS 101 – 111 WING</text>
          </g>

          <!-- Interactive Zone: Swimming Pool with minimal water ripples -->
          <g class="bp-zone" data-zone="pool" role="button" tabindex="0" aria-label="${m.pins.pool.title}">
            <rect class="bp-zone-box" x="74" y="148" width="246" height="96" rx="12" fill="#0f3b4c" fill-opacity="0.72" stroke="#6fd3d6" stroke-opacity="0.45"/>
            <ellipse class="bp-pool-ripple bp-pool-ripple-1" cx="197" cy="192" rx="46" ry="18" stroke="#9fe3e5" stroke-opacity="0.32" stroke-width="1"/>
            <ellipse class="bp-pool-ripple bp-pool-ripple-2" cx="197" cy="192" rx="76" ry="28" stroke="#9fe3e5" stroke-opacity="0.18" stroke-width="1"/>
            <text x="148" y="228" fill="#9fe3e5" font-family="Plus Jakarta Sans, sans-serif" font-size="10" letter-spacing="2">SWIMMING POOL</text>
          </g>

          <!-- Interactive Zone: Outdoor Dining -->
          <g class="bp-zone" data-zone="dining" role="button" tabindex="0" aria-label="${m.pins.dining.title}">
            <circle class="bp-zone-box" cx="445" cy="208" r="46" fill="#141c2e" stroke="#c9a66b" stroke-opacity="0.45"/>
            <circle cx="445" cy="208" r="30" stroke="#c9a66b" stroke-opacity="0.18" stroke-width="1" stroke-dasharray="2 3"/>
            <text x="445" y="270" text-anchor="middle" fill="#e7d4b3" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5" letter-spacing="1.6">OUTDOOR DINING</text>
          </g>

          <!-- Interactive Zone: Bike Bay -->
          <g class="bp-zone" data-zone="bikes" role="button" tabindex="0" aria-label="${m.pins.bikes.title}">
            <rect class="bp-zone-box" x="392" y="46" width="118" height="54" rx="8" fill="#141c2e" stroke="#c9a66b" stroke-opacity="0.45"/>
            <text x="410" y="68" fill="#e7d4b3" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5" letter-spacing="1.6">BIKE BAY</text>
          </g>

          <!-- Minimal Compass Rose (needle rotates toward active zone) -->
          <g class="bp-compass" transform="translate(50 272)" aria-hidden="true">
            <circle cx="0" cy="0" r="14" stroke="#c9a66b" stroke-opacity="0.32" stroke-width="1"/>
            <path d="M0 -17V-13M0 13V17M-17 0H-13M13 0H17" stroke="#c9a66b" stroke-opacity="0.4" stroke-width="1"/>
            <g id="bpCompassNeedle" style="transform: rotate(-35deg); transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);">
              <path d="M0 -10L2.5 0L0 10L-2.5 0Z" fill="#c9a66b" fill-opacity="0.85"/>
              <circle cx="0" cy="0" r="1.8" fill="#0b1120"/>
            </g>
            <text x="20" y="3" fill="#c9a66b" fill-opacity="0.55" font-family="Plus Jakarta Sans, sans-serif" font-size="8" letter-spacing="1.8">N · AURO BEACH →</text>
          </g>
        </svg>
        <button type="button" class="sanctuary-3d-pin" style="left:28%;top:26%;transform:translate(-50%,-50%);" data-pin-id="rooms" aria-pressed="true" aria-label="${m.pins.rooms.title}">${availCount}/11 ${m.pins.rooms.chip || 'Rooms'}</button>
        <button type="button" class="sanctuary-3d-pin" style="left:35%;top:60%;transform:translate(-50%,-50%);" data-pin-id="pool" aria-pressed="false" aria-label="${m.pins.pool.title}">${m.pins.pool.chip || 'Swimming Pool'}</button>
        <button type="button" class="sanctuary-3d-pin" style="left:79%;top:64%;transform:translate(-50%,-50%);" data-pin-id="dining" aria-pressed="false" aria-label="${m.pins.dining.title}">${m.pins.dining.chip || 'Outdoor Dining'}</button>
        <button type="button" class="sanctuary-3d-pin" style="left:80%;top:27%;transform:translate(-50%,-50%);" data-pin-id="bikes" aria-pressed="false" aria-label="${m.pins.bikes.title}">${m.pins.bikes.chip || 'Bikes'} (${formatINR(bikePrice)})</button>
      </div>
      <div class="sanctuary-3d-info">
        <div>
          <span class="eyebrow" style="color:var(--terracotta);opacity:1;">${m.eyebrow}</span>
          <h3 style="font-family:var(--font-display);font-size:1.75rem;font-weight:500;margin:6px 0 4px;">${m.heading}</h3>
          <p style="font-size:12px;color:var(--ink-muted);margin:0 0 16px;">${m.hint}</p>
          <div style="padding:14px;border-radius:14px;border:1px solid var(--hairline-light);">
            <strong id="map3dPinTitle" style="font-size:15.5px;display:block;margin-bottom:6px;">${m.pins.rooms.title} (${availCount}/11 Free)</strong>
            <p id="map3dPinDesc" style="font-size:13.5px;color:var(--ink-muted);margin:0;">${m.pins.rooms.desc}</p>
          </div>
        </div>
        <button type="button" id="map3dActionBtn" class="btn-pill btn-brass" style="width:100%;">
          <span id="map3dActionLabel">${m.pins.rooms.cta}</span>
        </button>
      </div>
    </div>
  `;
}

function mount3DScenes() {
  const stageEl = document.getElementById('sanctuary3dStage');
  if (!stageEl) return;

  const ZONE_META = {
    rooms: { path: 'M365 122 L192 73', angle: -35 },
    pool: { path: 'M365 122 Q290 165 197 196', angle: -125 },
    dining: { path: 'M365 122 Q415 155 445 208', angle: 130 },
    bikes: { path: 'M365 122 L451 73', angle: 55 },
  };

  let selectedPin = 'rooms';
  const selectPin = (pinId) => {
    selectedPin = pinId;
    const m = t().map3d;
    const p = m.pins[pinId] || m.pins.rooms;
    const availCount = liveInventory?.availableCount ?? 11;
    const bikePrice = ADDONS.find((a) => a.id === 'rental-bike')?.price || 500;
    stageEl.querySelectorAll('.sanctuary-3d-pin').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.pinId === pinId))
    );
    stageEl.querySelectorAll('.bp-zone').forEach((z) =>
      z.classList.toggle('is-active', z.dataset.zone === pinId)
    );
    const sightline = document.getElementById('bpSightline');
    const needle = document.getElementById('bpCompassNeedle');
    const meta = ZONE_META[pinId] || ZONE_META.rooms;
    if (sightline) sightline.setAttribute('d', meta.path);
    if (needle) needle.style.transform = `rotate(${meta.angle}deg)`;
    const titleEl = document.getElementById('map3dPinTitle');
    const descEl = document.getElementById('map3dPinDesc');
    const lblEl = document.getElementById('map3dActionLabel');
    if (titleEl) {
      titleEl.textContent =
        pinId === 'rooms' ? `${p.title} (${availCount}/11 Free)` : pinId === 'bikes' ? `${p.title} (${formatINR(bikePrice)}/day)` : p.title;
    }
    if (descEl) descEl.textContent = p.desc;
    if (lblEl) lblEl.textContent = p.cta;
  };

  stageEl.querySelectorAll('.sanctuary-3d-pin').forEach((btn) => {
    btn.addEventListener('click', () => selectPin(btn.dataset.pinId));
  });
  stageEl.querySelectorAll('.bp-zone').forEach((zone) => {
    zone.addEventListener('click', () => selectPin(zone.dataset.zone));
    zone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectPin(zone.dataset.zone);
      }
    });
  });

  document.getElementById('map3dActionBtn')?.addEventListener('click', () => {
    if (selectedPin === 'rooms') navigate('/stays');
    else if (selectedPin === 'bikes') {
      const next = new Set(store.addons || []);
      next.add('rental-bike');
      saveStore({ addons: Array.from(next) });
      showToast('Rental Bike Added', 'Added to your stay booking.');
      navigate('/booking');
    } else {
      navigate('/experiences');
    }
  });

  const pCanvas = document.getElementById('heroParticlesCanvas');
  if (pCanvas && !reducedMotion) {
    const ctx = pCanvas.getContext('2d');
    const resizeP = () => {
      pCanvas.width = pCanvas.clientWidth || window.innerWidth;
      pCanvas.height = pCanvas.clientHeight || window.innerHeight;
    };
    resizeP();
    const pts = Array.from({ length: 22 }, () => ({
      x: Math.random() * pCanvas.width,
      y: Math.random() * pCanvas.height,
      r: 1 + Math.random() * 1.8,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.12 - Math.random() * 0.25,
      a: 0.25 + Math.random() * 0.45,
    }));
    let pVis = true;
    const io = new IntersectionObserver((e) => {
      pVis = Boolean(e[0]?.isIntersecting);
      if (pVis) drawP();
    });
    io.observe(pCanvas);
    let pRaf = 0;
    function drawP() {
      if (!pVis || !pCanvas.isConnected) { pRaf = 0; return; }
      ctx.clearRect(0, 0, pCanvas.width, pCanvas.height);
      const dark = document.documentElement.dataset.theme === 'dark';
      ctx.fillStyle = dark ? 'rgba(231, 212, 179, 0.7)' : 'rgba(201, 166, 107, 0.75)';
      for (const p of pts) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) { p.y = pCanvas.height + 10; p.x = Math.random() * pCanvas.width; }
        if (p.x < -10) p.x = pCanvas.width + 10;
        if (p.x > pCanvas.width + 10) p.x = -10;
        ctx.globalAlpha = p.a;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      pRaf = requestAnimationFrame(drawP);
    }
    drawP();
  }
}

function renderHome() {
  document.title = 'Luna Park & Resort — Pondicherry | Relax. Refresh. Reconnect.';
  const heroPrimarySrc = liveInventory?.siteSettings?.photos?.hero || '/assets/real-hero.jpg';
  const heroScenes = [
    { id: '01', label: 'Twilight', src: heroPrimarySrc, alt: 'Twilight courtyard and clean swimming pool at Luna Park and Resort near Auroville, Pondicherry' },
    { id: '02', label: 'Poolside', src: liveInventory?.siteSettings?.photos?.pool || '/assets/real-pool.jpg', alt: 'Crystal-clear courtyard swimming pool illuminated at night at Luna Park and Resort' },
    { id: '03', label: 'Colonnade', src: '/assets/real-colonnade.jpg', alt: 'Heritage white colonnade walkway and teak doorways at Luna Park and Resort' },
  ];
  const istNow = new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });

  appRoot.innerHTML = `
    <section class="hero" id="heroSection" aria-label="Luna Park & Resort Hero">
      <div class="hero-media" id="heroMediaStage">
        <img src="${heroScenes[0].src}" alt="${heroScenes[0].alt}" id="heroParallaxImg" class="is-active" />
        <img src="${heroScenes[1].src}" alt="" id="heroParallaxImgAlt" aria-hidden="true" />
      </div>
      <div class="hero-moonlight-shimmer" aria-hidden="true"></div>
      <div class="hero-caustic-shimmer" aria-hidden="true"></div>
      <div class="hero-ambient-fireflies" aria-hidden="true"></div>
      <canvas class="hero-particles-canvas" id="heroParticlesCanvas" aria-hidden="true"></canvas>
      <div class="hero-scrim" aria-hidden="true"></div>
      <div class="container hero-content">
        <div class="hero-top-hud appear appear--soft" style="--d:0.12s">
          <div class="hero-coords">
            <span class="hero-coords-dot" aria-hidden="true"></span>
            <span>11.9810° N · 79.8118° E</span>
            <span class="hero-coords-sep">·</span>
            <span id="heroIstTime">${istNow} IST</span>
          </div>
          <div class="hero-cinema-controls">
            <div class="hero-scene-pills" role="group" aria-label="Switch hero atmosphere">
              ${heroScenes.map((sc, i) => `
                <button type="button" class="hero-scene-btn${i === 0 ? ' is-active' : ''}" data-hero-scene="${i}" aria-pressed="${i === 0 ? 'true' : 'false'}">
                  <span class="scene-num">${sc.id}</span>
                  <span class="scene-name">${sc.label}</span>
                </button>
              `).join('')}
            </div>
            <button type="button" class="hero-film-btn" id="heroFilmBtn" aria-label="Watch Courtyard Film">
              <span class="hero-film-disc" aria-hidden="true">
                <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor"><path d="M3 2.2v7.6L9.8 6 3 2.2Z"/></svg>
              </span>
              <span>Courtyard Film</span>
            </button>
          </div>
        </div>
        <div class="hero-grid">
          <div class="hero-copy">
            <div class="hero-meta appear appear--blur" style="--d:0.18s">
              <span class="hero-meta-dot" aria-hidden="true"></span>
              <span>${t().hero.meta}</span>
            </div>
            <h1 class="hero-title">
              ${
                currentLang === 'en' && liveInventory?.siteSettings?.heroTitle
                  ? liveInventory.siteSettings.heroTitle
                  : `<span class="headline-line"><span class="appear appear--mask" style="--d:0.32s">${t().hero.titleLine1}</span></span>
                     <span class="headline-line"><span class="appear appear--mask" style="--d:0.46s">${t().hero.titleLine2}</span></span>`
              }
            </h1>
            <p class="hero-sub appear appear--soft" style="--d:0.68s">
              ${currentLang === 'en' && liveInventory?.siteSettings?.heroSub ? liveInventory.siteSettings.heroSub : t().hero.sub}
            </p>
          </div>
          <form class="booking-bar appear appear--bar" style="--d:0.84s" id="heroBookingBar" aria-label="Check stay availability">
            <div class="booking-field">
              <label>${t().hero.checkIn}</label>
              <button type="button" class="date-trigger" data-open-cal="checkIn" id="heroCheckInBtn">
                <span id="heroCheckInText">${fmtDisplayDate(store.checkIn)}</span>
                <svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="18" rx="3" stroke="currentColor" stroke-width="1.6"/><path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
              </button>
              <input type="hidden" id="heroCheckIn" value="${store.checkIn}" />
            </div>
            <div class="booking-field">
              <label>${t().hero.checkOut}</label>
              <button type="button" class="date-trigger" data-open-cal="checkOut" id="heroCheckOutBtn">
                <span id="heroCheckOutText">${fmtDisplayDate(store.checkOut)}</span>
                <svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="18" rx="3" stroke="currentColor" stroke-width="1.6"/><path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
              </button>
              <input type="hidden" id="heroCheckOut" value="${store.checkOut}" />
            </div>
            <div class="booking-field">
              <label>${t().hero.guests}</label>
              <div class="guest-stepper">
                <button type="button" class="stepper-btn" id="heroGuestDec" aria-label="Decrease guests">−</button>
                <span id="heroGuestLabel" style="font-size:14px;color:var(--ivory);white-space:nowrap;">${store.guests}</span>
                <button type="button" class="stepper-btn" id="heroGuestInc" aria-label="Increase guests">+</button>
              </div>
              <input type="hidden" id="heroGuests" value="${store.guests}" />
            </div>
            <button type="submit" class="btn-pill btn-brass booking-submit">
              <span>${t().hero.cta}</span>
              <span class="btn-arrow" aria-hidden="true">${arrowSvg}</span>
            </button>
          </form>
        </div>
        <button type="button" class="hero-scroll-compass appear appear--soft" style="--d:1.05s" id="heroScrollCompass" aria-label="Scroll to sanctuary overview">
          <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <circle class="compass-outer" cx="32" cy="32" r="29" stroke="currentColor" stroke-opacity="0.32" stroke-width="1" stroke-dasharray="2 4"/>
            <circle class="compass-inner" cx="32" cy="32" r="21" stroke="currentColor" stroke-opacity="0.18" stroke-width="1"/>
            <path class="compass-arrow" d="M32 23v18M27 36l5 5 5-5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
    </section>

    <section class="section-light section-pad" id="sanctuary">
      <div class="container">
        <aside class="sanctuary-trust-banner" data-reveal aria-label="Verified Google Guest Reviews">
          <div class="trust-banner-score">
            <div class="trust-score-num">4.8</div>
            <div class="trust-score-meta">
              <div class="trust-score-top">
                <svg class="trust-google-mark" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M21.6 12.23c0-.72-.06-1.41-.18-2.08H12v3.94h5.38a4.6 4.6 0 0 1-2 3.02v2.5h3.23c1.89-1.74 2.99-4.3 2.99-7.38Z" fill="#4285F4"/>
                  <path d="M12 22c2.7 0 4.96-.9 6.61-2.42l-3.23-2.5c-.9.6-2.04.96-3.38.96-2.6 0-4.8-1.75-5.58-4.11H3.08v2.58A10 10 0 0 0 12 22Z" fill="#34A853"/>
                  <path d="M6.42 13.93A6.01 6.01 0 0 1 6.1 12c0-.67.12-1.32.32-1.93V7.49H3.08A10 10 0 0 0 2 12c0 1.61.39 3.14 1.08 4.51l3.34-2.58Z" fill="#FBBC05"/>
                  <path d="M12 5.96c1.47 0 2.79.51 3.83 1.5l2.87-2.87C16.95 2.98 14.7 2 12 2A10 10 0 0 0 3.08 7.49l3.34 2.58C7.2 7.71 9.4 5.96 12 5.96Z" fill="#EA4335"/>
                </svg>
                <span class="trust-stars" aria-hidden="true">${starSvg.repeat(5)}</span>
              </div>
              <div class="trust-rating-text">4.8 ★ · 150 Google Reviews</div>
              <div class="trust-avatars-row" aria-hidden="true">
                <span class="trust-avatar">M</span>
                <span class="trust-avatar">R</span>
                <span class="trust-avatar">A</span>
                <span class="trust-avatar-more">+147</span>
              </div>
            </div>
          </div>

          <div class="trust-banner-copy">
            <div class="trust-tags">
              <span>Clean Rooms</span>
              <span>AC Comfort</span>
              <span>Private Pool</span>
            </div>
            <blockquote class="trust-quote">
              “Guests mention this resort offers clean, comfortable, and well-maintained rooms, often with air conditioning and a private pool.”
            </blockquote>
          </div>

          <div class="trust-banner-action">
            <a
              href="https://www.google.com/travel/search?q=the%20luna%20park%20pondicherry&g2lbs=ALtlIY3r1XoplTNdmbAb6mqeBFkaHxqDbO4SRuw6oJiRv7kOu4XWvm8pTdgQbaEOQIZycAMsp4JFw9af7APwGvedfX39oNfRpSQ4ZeskcvgM2rR1sdj3P8vjsDj6KCUY46uDrWrP0v1MzVPTIn7iHUU1DjYES8au4WwCvrbnlBDCc9f2PobBIk7AXC3gzB2fVi_gLOoWiYaVr5cyQq6VwhkbM6q7dvGnXzyPjbcHp3ICJmbPVZerO5wP-SFBOW69BM5nWUtGKDGi&hl=en-IN&gl=in&cs=1&ssta=1&ts=CAEaRgooEiYyJDB4M2E1MzY1Zjc1MWUxZDk5NzoweGVmZWRlNzczNGRiNDllNhIaEhQKBwjqDxAMGB8SBwjrDxABGAEYATICEAA&qs=CAEyE0Nnb0k1cFB0cHZQT3RfOE9FQUU4AkIJCeZJ2zR33v4O&ap=ugEHcmV2aWV3cw&ictx=111&ved=0CAAQ5JsGahcKEwjwkLfA9tmYAxUAAAAAHQAAAAAQAw"
              target="_blank"
              rel="noopener noreferrer"
              class="btn-pill btn-brass trust-cta-btn"
            >
              <span>Read All 150 Reviews on Google ↗</span>
            </a>
          </div>
        </aside>

        <div class="sanctuary-grid">
          <div class="sanctuary-story" data-reveal>
            <span class="eyebrow">${t().sanctuary.eyebrow}</span>
            <h2 class="display-h2" style="margin-top: 14px;">${t().sanctuary.heading}</h2>
            <div class="sanctuary-rule" data-reveal aria-hidden="true"></div>
            <p class="sanctuary-lead scroll-words" id="sanctuaryManifesto">
              ${t().sanctuary.lead}
            </p>
            <p class="sanctuary-body">
              ${t().sanctuary.body}
            </p>
            <div class="highlights-grid" data-stagger="120" data-stagger-base="80">
              <div class="highlight-item" data-reveal style="font-variant-numeric: tabular-nums;">
                <strong data-count="11">11</strong>
                <span>${t().sanctuary.stat1}</span>
              </div>
              <div class="highlight-item" data-reveal style="font-variant-numeric: tabular-nums;">
                <strong data-count="1">1</strong>
                <span>${t().sanctuary.stat2}</span>
              </div>
              <div class="highlight-item" data-reveal style="font-variant-numeric: tabular-nums;">
                <strong>5m</strong>
                <span>${t().sanctuary.stat3}</span>
              </div>
            </div>
          </div>
          <div class="sanctuary-media" data-reveal="scale" style="--rd:140ms">
            <div class="sanctuary-arch-stage">
              <div class="arch-frame">
                <img id="sanctuaryArchImg" src="/assets/real-colonnade.jpg" alt="Colonnade walkway and clean swimming pool at Luna Park and Resort" loading="lazy" />
                <div class="arch-caption">
                  <span>Near Auroville · Pondicherry</span>
                  <div class="arch-view-toggle" role="group" aria-label="Switch sanctuary frame">
                    <button type="button" class="arch-toggle-btn is-active" data-arch-src="/assets/real-colonnade.jpg" data-arch-alt="Colonnade walkway at Luna Park and Resort" aria-pressed="true">Colonnade</button>
                    <button type="button" class="arch-toggle-btn" data-arch-src="/assets/real-pool.jpg" data-arch-alt="Clean swimming pool at Luna Park and Resort" aria-pressed="false">Poolside</button>
                  </div>
                </div>
              </div>
              <figure class="sanctuary-inset-card" aria-label="Luna Park Vintage Room Interior">
                <img src="/assets/real-room-1.jpg" alt="Neat and spacious vintage-charm room at Luna Park and Resort" loading="lazy" />
                <figcaption>
                  <span>11 Vintage Rooms</span>
                  <strong>AC · Poolside</strong>
                </figcaption>
              </figure>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section-sand section-pad" id="stays">
      <div class="container">
        <div class="section-header-row" data-reveal>
          <div>
            <span class="eyebrow" style="color: var(--terracotta); opacity: 1;">${t().stays.eyebrow}</span>
            <h2 class="display-h2">${t().stays.heading}</h2>
          </div>
          <a href="/stays" data-link class="btn-pill btn-outline-light">
            <span>${t().stays.cta}</span>
            <span class="btn-arrow" aria-hidden="true">${arrowSvg}</span>
          </a>
        </div>
        ${
          SUITES.length === 1
            ? (() => {
                const fs = SUITES[0];
                const availNow = liveInventory?.availableCount ?? 11;
                return `
                <article class="suite-flagship-card" data-reveal>
                  <div class="suite-flagship-media">
                    <div class="suite-flagship-stage">
                      <img id="homeSuiteStageImg" src="${fs.gallery[0].src}" alt="${fs.name}" loading="lazy" />
                      <span class="suite-badge">${availNow}/11 Rooms Available</span>
                    </div>
                    <div class="suite-flagship-thumbs" role="group" aria-label="Preview room frames">
                      ${fs.gallery
                        .map(
                          (g, i) => `
                        <button type="button" class="suite-flagship-thumb${i === 0 ? ' is-active' : ''}" data-suite-thumb="${g.src}" data-suite-cap="${g.caption}" aria-pressed="${i === 0 ? 'true' : 'false'}">
                          <img src="${g.src}" alt="${g.caption}" loading="lazy" />
                          <span>0${i + 1}</span>
                        </button>`
                        )
                        .join('')}
                    </div>
                  </div>
                  <div class="suite-flagship-dossier">
                    <div>
                      <span class="eyebrow" style="color: var(--terracotta); opacity: 1;">Uniform Signature Category</span>
                      <h3 class="suite-title" style="font-size: clamp(1.9rem, 2.8vw, 2.4rem); margin-top: 10px;">${fs.name}</h3>
                      <p class="suite-desc" style="margin-top: 12px;">${fs.longDesc}</p>
                      <div class="suite-dossier-specs">
                        <div><strong>${fs.sizeSqM} m²</strong><span>Floor Area</span></div>
                        <div><strong>Up to ${fs.maxGuests}</strong><span>Guests</span></div>
                        <div><strong>11 Rooms</strong><span>Courtyard Wing</span></div>
                      </div>
                      <ul class="suite-features" style="margin-top: 20px;">
                        ${fs.highlights.map((h) => `<li>${h}</li>`).join('')}
                      </ul>
                    </div>
                    <div class="suite-footer" style="margin-top: 24px;">
                      <div class="suite-rate">
                        <span>Direct Nightly Tariff</span>
                        <strong>${formatINR(fs.rate)} <small style="font-size:12px;font-family:var(--font-sans);font-weight:400;opacity:0.7;">/ night</small></strong>
                      </div>
                      <div style="display:flex;gap:10px;flex-wrap:wrap;">
                        <button type="button" class="btn-pill btn-outline-light" data-quick-view="${fs.slug}">${t().stays.quickView}</button>
                        <a href="/stays/${fs.slug}" data-link class="btn-pill btn-brass">
                          <span>${t().stays.viewRoom}</span>
                          <span class="btn-arrow" aria-hidden="true">${arrowSvg}</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </article>`;
              })()
            : `<div class="suites-grid" data-stagger="110" data-stagger-base="60">${SUITES.map((s) => renderSuiteCard(s, 1, false)).join('')}</div>`
        }

        <!-- Minimal Moving Coastal Divider -->
        <div class="stays-coastal-divider" aria-hidden="true">
          <svg viewBox="0 0 1200 36" preserveAspectRatio="none" fill="none">
            <path class="stays-wave-line" d="M0 18 Q 75 4 150 18 T 300 18 T 450 18 T 600 18 T 750 18 T 900 18 T 1050 18 T 1200 18" stroke="currentColor" stroke-width="1.2" stroke-opacity="0.45"/>
            <path class="stays-wave-line stays-wave-line-2" d="M0 24 Q 75 10 150 24 T 300 24 T 450 24 T 600 24 T 750 24 T 900 24 T 1050 24 T 1200 24" stroke="currentColor" stroke-width="1" stroke-opacity="0.25"/>
          </svg>
        </div>

        <!-- Interactive Stay & Bike Cost Calculator -->
        <div class="calc-card" data-reveal>
          <div>
            <span class="eyebrow" style="color: var(--terracotta); opacity: 1;">${t().calc.eyebrow}</span>
            <h3 style="font-family:var(--font-display);font-size:1.85rem;font-weight:500;margin:8px 0 6px;">${t().calc.title}</h3>
            <p style="font-size:13.5px;color:var(--ink-muted);margin:0;">${t().calc.sub}</p>
            <div class="calc-controls">
              <div class="light-field">
                <label for="calcSuite">${t().calc.suite}</label>
                <select id="calcSuite">
                  ${SUITES.map((s) => `<option value="${s.slug}">${s.name} (${formatINR(s.rate)})</option>`).join('')}
                </select>
              </div>
              <div class="light-field">
                <label for="calcNights">${t().calc.nights}</label>
                <input type="number" id="calcNights" min="1" max="14" value="2" />
              </div>
              <div class="light-field">
                <label for="calcRooms">${t().calc.rooms}</label>
                <input type="number" id="calcRooms" min="1" max="11" value="1" />
              </div>
            </div>
            <label style="display:inline-flex;align-items:center;gap:10px;margin-top:14px;font-size:13.5px;cursor:pointer;">
              <input type="checkbox" id="calcBike" style="width:16px;height:16px;accent-color:var(--terracotta);" />
              <span>${t().calc.bike}</span>
            </label>
          </div>
          <div class="calc-result">
            <div class="calc-result-top">
              <div style="font-size:11px;letter-spacing:0.18em;text-transform:uppercase;color:var(--brass);">${t().calc.totalLabel}</div>
              <svg id="calcBikeSvg" class="calc-bike-svg" viewBox="0 0 64 32" fill="none" aria-hidden="true">
                <circle class="bike-wheel" cx="15" cy="22" r="7" stroke="currentColor" stroke-width="1.3"/>
                <circle class="bike-wheel" cx="49" cy="22" r="7" stroke="currentColor" stroke-width="1.3"/>
                <path d="M15 22l12-10h14l8 10M27 12l4 10h18M23 9h7M39 7h6" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </div>
            <div id="calcTotal" style="font-family:var(--font-display);font-size:2.4rem;font-weight:500;line-height:1;">₹8,968</div>
            <div id="calcMeta" style="font-size:12.5px;opacity:0.78;">1 Room · 2 Nights · Complimentary Breakfast &amp; Water</div>
            <button type="button" id="calcBookBtn" class="btn-pill btn-brass" style="margin-top:4px;"><span>${t().calc.bookBtn}</span><span class="btn-arrow" aria-hidden="true">${arrowSvg}</span></button>
          </div>
        </div>

        <!-- Interactive Pondicherry & Auroville Explorer Strip -->
        <div class="explorer-strip" data-reveal>
          <span class="eyebrow" style="color: var(--terracotta); opacity: 1;">${t().explorer.eyebrow}</span>
          <h3 style="font-family:var(--font-display);font-size:1.85rem;font-weight:500;margin:8px 0 0;">${t().explorer.title}</h3>
          <div class="explorer-pills" role="tablist" aria-label="Nearby Pondicherry spots">
            <button type="button" class="explorer-pill" role="tab" aria-selected="true" data-spot="auro-beach">Auro Beach · 5 mins</button>
            <button type="button" class="explorer-pill" role="tab" aria-selected="false" data-spot="auroville">Auroville Matrimandir · 10 mins</button>
            <button type="button" class="explorer-pill" role="tab" aria-selected="false" data-spot="whitetown">White Town &amp; Promenade · 18 mins</button>
            <button type="button" class="explorer-pill" role="tab" aria-selected="false" data-spot="serenity">Serenity Beach · 12 mins</button>
          </div>
          <div class="explorer-panel">
            <div class="explorer-panel-lead">
              <span class="explorer-spot-icon" id="explorerSpotIcon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none"><path d="M2 16c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5 0M4 12c3-5 13-5 16 0" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
              </span>
              <div>
                <strong id="spotTitle" style="font-size:16px;display:block;margin-bottom:4px;">Auro Beach (5 mins by Rental Bike)</strong>
                <span id="spotDesc" style="font-size:14px;color:var(--ink-muted);">Quiet golden-sand shoreline just minutes from the resort—ideal for sunrise walks and coastal calm.</span>
              </div>
            </div>
            <a href="/location" data-link class="btn-pill btn-outline-light"><span>${t().explorer.guideBtn}</span></a>
          </div>
        </div>
        ${renderSanctuaryMapCardHtml()}
      </div>
    </section>

    <section class="experiences-section section-pad" id="experiences">
      <div class="container">
        <div class="section-header-row" data-reveal id="dining">
          <div>
            <span class="eyebrow">${t().exp.eyebrow}</span>
            <h2 class="display-h2" style="margin-top:14px;">${t().exp.heading}</h2>
          </div>
          <a href="/experiences" data-link class="btn-pill btn-outline-dark">
            <span>${t().exp.btn}</span>
            <span class="btn-arrow" aria-hidden="true">${arrowSvg}</span>
          </a>
        </div>
        <div class="exp-grid" data-stagger="110" data-stagger-base="60">
          ${EXPERIENCES.map(
            (ex) => `
            <article class="exp-card" data-reveal="scale">
              <div class="exp-media">
                <img src="${ex.image}" alt="${ex.alt}" loading="lazy" />
                <span class="exp-index">${ex.index}</span>
              </div>
              <div class="exp-body">
                <span class="exp-kicker">${ex.kicker}</span>
                <h3 class="exp-title">${ex.title}</h3>
                <p class="exp-desc">${ex.desc}</p>
              </div>
            </article>
          `
          ).join('')}
        </div>
        <div class="gallery-strip-wrap" data-reveal id="gallery">
          <div class="gallery-head">
            <div>
              <span class="eyebrow">${t().gallery.eyebrow}</span>
              <h3 class="display-h2" style="font-size: clamp(1.75rem, 3vw, 2.5rem); margin-top:10px;">${t().gallery.heading}</h3>
            </div>
            <span style="font-size:13px; color: rgba(247,243,235,0.62);">${t().gallery.hint}</span>
          </div>
          <div class="gallery-strip">
            <button type="button" class="gallery-tile" data-lightbox-src="${liveInventory?.siteSettings?.photos?.hero || '/assets/real-hero.jpg'}" data-lightbox-cap="Luna Park & Resort — Twilight Courtyard & Pool">
              <img src="${liveInventory?.siteSettings?.photos?.hero || '/assets/real-hero.jpg'}" alt="Twilight courtyard" loading="lazy" />
              <span class="gallery-tile-idx">01 / 04</span>
              <span class="gallery-tile-label">Twilight Courtyard</span>
            </button>
            <button type="button" class="gallery-tile" data-lightbox-src="${liveInventory?.siteSettings?.photos?.pool || '/assets/real-pool.jpg'}" data-lightbox-cap="Clean, Well-Maintained Swimming Pool">
              <img src="${liveInventory?.siteSettings?.photos?.pool || '/assets/real-pool.jpg'}" alt="Clean swimming pool" loading="lazy" />
              <span class="gallery-tile-idx">02 / 04</span>
              <span class="gallery-tile-label">Swimming Pool</span>
            </button>
            <button type="button" class="gallery-tile" data-lightbox-src="${liveInventory?.siteSettings?.photos?.room || '/assets/real-room-1.jpg'}" data-lightbox-cap="Luna Park Vintage Room — Neat & Spacious">
              <img src="${liveInventory?.siteSettings?.photos?.room || '/assets/real-room-1.jpg'}" alt="Luna Park Vintage Room" loading="lazy" />
              <span class="gallery-tile-idx">03 / 04</span>
              <span class="gallery-tile-label">Vintage Room</span>
            </button>
            <button type="button" class="gallery-tile" data-lightbox-src="${liveInventory?.siteSettings?.photos?.dining || '/assets/real-dining-1.jpg'}" data-lightbox-cap="1 Open-Air Outdoor Dining Space">
              <img src="${liveInventory?.siteSettings?.photos?.dining || '/assets/real-dining-1.jpg'}" alt="Outdoor dining space" loading="lazy" />
              <span class="gallery-tile-idx">04 / 04</span>
              <span class="gallery-tile-label">Outdoor Dining</span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <section class="section-sand section-pad" aria-label="Guest Impressions">
      <div class="container">
        <div class="section-header-row" data-reveal>
          <div>
            <span class="eyebrow" style="color: var(--terracotta); opacity: 1;">${t().reviews.eyebrow}</span>
            <h2 class="display-h2" style="margin-top: 14px;">${t().reviews.heading}</h2>
          </div>
          <div style="display:flex; align-items:center; gap:10px; font-size:13px; color:var(--ink-muted);">
            <span class="stars" aria-label="5 out of 5 stars">${starSvg.repeat(5)}</span>
            <span>${t().reviews.badge}</span>
          </div>
        </div>
        <div class="impressions-grid" style="grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));" data-stagger="100" data-stagger-base="60">
          ${TESTIMONIALS.map(
            (t) => `
            <article class="quote-card" data-reveal>
              <p class="quote-text">${t.quote}</p>
              <div class="quote-author">
                <strong>${t.author}</strong>
                <span>${t.meta}</span>
              </div>
            </article>
          `
          ).join('')}
        </div>

        <!-- Interactive FAQ Accordion & House Rules -->
        <div style="margin-top:56px;padding-top:44px;border-top:1px solid var(--hairline-light);" data-reveal>
          <span class="eyebrow" style="color: var(--terracotta); opacity: 1;">${t().faq.eyebrow}</span>
          <h3 class="display-h2" style="font-size:clamp(1.9rem,3.2vw,2.7rem);margin-top:10px;">${t().faq.heading}</h3>
          <div class="faq-list" id="faqList">
            ${t().faq.items.map(([q, a], idx) => `
            <div class="faq-item${idx === 0 ? ' is-open' : ''}">
              <button type="button" class="faq-trigger" aria-expanded="${idx === 0 ? 'true' : 'false'}">
                <span>${q}</span>
                <span class="faq-icon" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M7 2v10M2 7h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
                  </svg>
                </span>
              </button>
              <div class="faq-body"><div class="faq-body-inner"><p>${a}</p></div></div>
            </div>`).join('')}
          </div>
        </div>
      </div>
    </section>
  `;

  let guestCount = parseInt(store.guests, 10) || 2;
  const guestLabel = document.getElementById('heroGuestLabel');
  const guestInput = document.getElementById('heroGuests');
  const syncGuests = (n) => {
    guestCount = Math.max(1, Math.min(4, n));
    const txt = `${guestCount} Guest${guestCount > 1 ? 's' : ''}`;
    if (guestLabel) guestLabel.textContent = txt;
    if (guestInput) guestInput.value = txt;
  };
  document.getElementById('heroGuestDec')?.addEventListener('click', () => syncGuests(guestCount - 1));
  document.getElementById('heroGuestInc')?.addEventListener('click', () => syncGuests(guestCount + 1));

  const syncHeroDates = () => {
    document.getElementById('heroCheckIn').value = store.checkIn;
    document.getElementById('heroCheckOut').value = store.checkOut;
    document.getElementById('heroCheckInText').textContent = fmtDisplayDate(store.checkIn);
    document.getElementById('heroCheckOutText').textContent = fmtDisplayDate(store.checkOut);
  };
  document.getElementById('heroCheckInBtn')?.addEventListener('click', (e) => openCalendar(e.currentTarget, 'checkIn', syncHeroDates));
  document.getElementById('heroCheckOutBtn')?.addEventListener('click', (e) => openCalendar(e.currentTarget, 'checkOut', syncHeroDates));

  document.getElementById('heroBookingBar').addEventListener('submit', (e) => {
    e.preventDefault();
    const checkIn = document.getElementById('heroCheckIn').value;
    const checkOut = document.getElementById('heroCheckOut').value;
    const guests = document.getElementById('heroGuests').value;
    const avail = checkAvailability(checkIn, checkOut, guests);
    if (!avail.available) {
      showToast('Booking Full', avail.reason);
      return;
    }
    showToast('Rooms Available', `${avail.remainingRooms} of 11 rooms available for ${fmtDisplayDate(checkIn)} – ${fmtDisplayDate(checkOut)}`);
    saveStore({ checkIn, checkOut, guests });
    navigate(`/stays?checkIn=${encodeURIComponent(checkIn)}&checkOut=${encodeURIComponent(checkOut)}&guests=${encodeURIComponent(guests)}`);
  });

  // Stay & Bike Calculator
  const updateCalc = () => {
    const slug = document.getElementById('calcSuite').value;
    const nights = Math.max(1, Math.min(14, Number(document.getElementById('calcNights').value) || 1));
    const rooms = Math.max(1, Math.min(11, Number(document.getElementById('calcRooms').value) || 1));
    const bike = document.getElementById('calcBike').checked;
    const suite = SUITES.find((s) => s.slug === slug) || SUITES[0];
    const sub = suite.rate * nights * rooms + (bike ? 500 * nights : 0);
    const total = Math.round(sub * (1 + GST_RATE));
    const calcEl = document.getElementById('calcTotal');
    const prevVal = Number(calcEl.dataset.val || total);
    calcEl.dataset.val = String(total);
    if (reducedMotion || prevVal === total) {
      calcEl.textContent = formatINR(total);
    } else {
      const t0 = performance.now();
      const step = (now) => {
        const p = Math.min(1, (now - t0) / 340);
        const eased = 1 - Math.pow(1 - p, 3);
        calcEl.textContent = formatINR(Math.round(prevVal + (total - prevVal) * eased));
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    document.getElementById('calcMeta').textContent = `${rooms} Room${rooms > 1 ? 's' : ''} · ${nights} Night${nights > 1 ? 's' : ''}${bike ? ' · + Rental Bike' : ''} · Breakfast & Water Included`;
    const bikeSvg = document.getElementById('calcBikeSvg');
    if (bikeSvg) bikeSvg.classList.toggle('is-riding', bike);
  };
  ['calcSuite', 'calcNights', 'calcRooms', 'calcBike'].forEach((id) => {
    document.getElementById(id)?.addEventListener('input', updateCalc);
    document.getElementById(id)?.addEventListener('change', updateCalc);
  });
  updateCalc();
  document.getElementById('calcBookBtn')?.addEventListener('click', () => {
    const slug = document.getElementById('calcSuite').value;
    const bike = document.getElementById('calcBike').checked;
    saveStore({ suiteSlug: slug, addons: bike ? ['rental-bike'] : [] });
    navigate(`/stays/${slug}`);
  });

  // Explorer Strip
  const SPOTS = {
    'auro-beach': [
      'Auro Beach (5 mins by Rental Bike)',
      'Quiet golden-sand shoreline just minutes from the resort—ideal for sunrise walks and coastal calm.',
      '<svg viewBox="0 0 24 24" fill="none"><path d="M2 16c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5 0M4 12c3-5 13-5 16 0" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
    ],
    auroville: [
      'Auroville Matrimandir (10 mins drive)',
      'Peaceful forested lanes, boutique cafés, and the iconic Matrimandir viewing point.',
      '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="7" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="12" r="2.2" stroke="currentColor" stroke-width="1.4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>',
    ],
    whitetown: [
      'White Town & Promenade (18 mins ride)',
      'French-colonial boulevards, seaside promenade, and heritage cafés in Pondicherry.',
      '<svg viewBox="0 0 24 24" fill="none"><path d="M4 20h16M6 20V10a6 6 0 0 1 12 0v10M10 20v-5a2 2 0 0 1 4 0v5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ],
    serenity: [
      'Serenity Beach (12 mins ride)',
      'Popular sunrise surf spot and fishing pier along the Coromandel coast.',
      '<svg viewBox="0 0 24 24" fill="none"><path d="M3 17c3-3 6-3 9 0s6 3 9 0M12 4v7M8 8l4-4 4 4" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ],
  };
  appRoot.querySelectorAll('.explorer-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      appRoot.querySelectorAll('.explorer-pill').forEach((p) => p.setAttribute('aria-selected', 'false'));
      pill.setAttribute('aria-selected', 'true');
      const [title, desc, iconSvg] = SPOTS[pill.dataset.spot] || SPOTS['auro-beach'];
      document.getElementById('spotTitle').textContent = title;
      document.getElementById('spotDesc').textContent = desc;
      const iconEl = document.getElementById('explorerSpotIcon');
      if (iconEl && iconSvg) {
        iconEl.innerHTML = iconSvg;
        iconEl.classList.remove('is-pop');
        void iconEl.offsetWidth;
        iconEl.classList.add('is-pop');
      }
    });
  });

  document.getElementById('heroScrollCompass')?.addEventListener('click', () => {
    const target = document.getElementById('sanctuary');
    if (target) target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  });

  // Section 2: Sanctuary Archway Frame Switcher
  const archImg = document.getElementById('sanctuaryArchImg');
  appRoot.querySelectorAll('[data-arch-src]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!archImg) return;
      appRoot.querySelectorAll('[data-arch-src]').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      archImg.classList.add('is-fading');
      setTimeout(() => {
        archImg.src = btn.dataset.archSrc;
        archImg.alt = btn.dataset.archAlt || 'Luna Park & Resort';
        archImg.classList.remove('is-fading');
      }, 180);
    });
  });

  // Section 3: Flagship Suite Thumbnail Switcher
  const suiteStageImg = document.getElementById('homeSuiteStageImg');
  appRoot.querySelectorAll('[data-suite-thumb]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!suiteStageImg) return;
      appRoot.querySelectorAll('[data-suite-thumb]').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      suiteStageImg.classList.add('is-fading');
      setTimeout(() => {
        suiteStageImg.src = btn.dataset.suiteThumb;
        suiteStageImg.alt = btn.dataset.suiteCap || 'Luna Park Vintage Room';
        suiteStageImg.classList.remove('is-fading');
      }, 160);
    });
  });

  // Hero Cinema Scene Crossfade & Film Modal & Pointer Depth
  const heroMainImg = document.getElementById('heroParallaxImg');
  const heroAltImg = document.getElementById('heroParallaxImgAlt');
  let activeHeroLayer = 0;
  appRoot.querySelectorAll('[data-hero-scene]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.heroScene) || 0;
      const scene = heroScenes[idx];
      if (!scene || !heroMainImg || !heroAltImg) return;
      appRoot.querySelectorAll('[data-hero-scene]').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      if (activeHeroLayer === 0) {
        heroAltImg.src = scene.src;
        heroAltImg.alt = scene.alt;
        heroAltImg.classList.add('is-active');
        heroMainImg.classList.remove('is-active');
        activeHeroLayer = 1;
      } else {
        heroMainImg.src = scene.src;
        heroMainImg.alt = scene.alt;
        heroMainImg.classList.add('is-active');
        heroAltImg.classList.remove('is-active');
        activeHeroLayer = 0;
      }
    });
  });

  document.getElementById('heroFilmBtn')?.addEventListener('click', () => {
    openFilmModal('/assets/WhatsApp Video 2026-12-15 at 12.14.07 PM.mp4');
  });

  const heroSec = document.getElementById('heroSection');
  const heroMediaStage = document.getElementById('heroMediaStage');
  if (heroSec && heroMediaStage && !reducedMotion && window.matchMedia('(hover: hover) and (min-width: 1024px)').matches) {
    let targetX = 0, targetY = 0, curX = 0, curY = 0, depthRaf = 0;
    const stepDepth = () => {
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;
      heroMediaStage.style.transform = `translate3d(${curX.toFixed(2)}px, ${curY.toFixed(2)}px, 0) scale(1.03)`;
      if (Math.abs(targetX - curX) > 0.05 || Math.abs(targetY - curY) > 0.05) {
        depthRaf = requestAnimationFrame(stepDepth);
      } else {
        depthRaf = 0;
      }
    };
    heroSec.addEventListener('pointermove', (e) => {
      const r = heroSec.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      targetX = -nx * 14;
      targetY = -ny * 10;
      if (!depthRaf) depthRaf = requestAnimationFrame(stepDepth);
    });
    heroSec.addEventListener('pointerleave', () => {
      targetX = 0;
      targetY = 0;
      if (!depthRaf) depthRaf = requestAnimationFrame(stepDepth);
    });
  }

  // FAQ Accordion
  appRoot.querySelectorAll('.faq-trigger').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const open = !item.classList.contains('is-open');
      item.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });

  const setLookFrame = (nextIdx) => {
    if (!frames.length) return;
    activeFrameIdx = (nextIdx + frames.length) % frames.length;
    const f = frames[activeFrameIdx];
    const stage = document.getElementById('detailLookbookStage');
    const img = document.getElementById('detailLookbookImg');
    const idxEl = document.getElementById('detailLookbookIdx');
    const capEl = document.getElementById('detailLookbookCap');
    if (stage && img) {
      stage.classList.add('is-switching');
      setTimeout(() => {
        img.src = f.src;
        img.alt = f.caption;
        if (idxEl) idxEl.textContent = `${String(activeFrameIdx + 1).padStart(2, '0')} / ${String(frames.length).padStart(2, '0')}`;
        if (capEl) capEl.textContent = f.caption;
        stage.classList.remove('is-switching');
      }, 150);
    }
    appRoot.querySelectorAll('.detail-thumb-card').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.frameIdx) === activeFrameIdx);
    });
  };

  document.getElementById('detailPrevFrame')?.addEventListener('click', () => setLookFrame(activeFrameIdx - 1));
  document.getElementById('detailNextFrame')?.addEventListener('click', () => setLookFrame(activeFrameIdx + 1));
  document.getElementById('detailExpandFrame')?.addEventListener('click', () => {
    const f = frames[activeFrameIdx];
    if (f) openLightbox(f.src, f.caption);
  });
  document.getElementById('detailLookbookImg')?.addEventListener('click', () => {
    const f = frames[activeFrameIdx];
    if (f) openLightbox(f.src, f.caption);
  });
  appRoot.querySelectorAll('[data-frame-idx]').forEach((btn) => {
    btn.addEventListener('click', () => setLookFrame(Number(btn.dataset.frameIdx)));
  });

  appRoot.querySelectorAll('[data-lightbox-src]').forEach((tile) => {
    tile.addEventListener('click', () => openLightbox(tile.dataset.lightboxSrc, tile.dataset.lightboxCap));
  });

  mount3DScenes({ includeHero: true });
}

function renderStays() {
  const qs = new URLSearchParams(window.location.search);
  if (qs.get('checkIn')) saveStore({ checkIn: qs.get('checkIn') });
  if (qs.get('checkOut')) saveStore({ checkOut: qs.get('checkOut') });
  if (qs.get('guests')) saveStore({ guests: qs.get('guests') });

  const nights = calcNights(store.checkIn, store.checkOut);
  const avail = checkAvailability(store.checkIn, store.checkOut, store.guests);
  const bikeIncluded = (store.addons || []).includes('rental-bike');
  const bikeRate = ADDONS.find((a) => a.id === 'rental-bike')?.price || 500;
  const waPhone = (liveInventory?.siteSettings?.whatsappPhone || '9790718207').replace(/\D/g, '');
  const roomsList = liveInventory?.rooms?.length
    ? liveInventory.rooms
    : Array.from({ length: 11 }, (_, i) => ({ room_number: 101 + i, status: 'available', rate: SUITES[0].rate }));
  const occupiedSet = new Set();
  for (const rng of liveInventory?.blockedRanges || []) {
    if (rng.check_in < store.checkOut && rng.check_out > store.checkIn) {
      (rng.rooms || []).forEach((rn) => occupiedSet.add(String(rn).trim()));
    }
  }

  document.title = 'Stays & Rooms — Luna Park & Resort, Pondicherry';

  appRoot.innerHTML = `
    <section class="section-sand stays-compact-top">
      <div class="container">
        <div class="stays-header-strip">
          <div>
            <div class="breadcrumb"><a href="/" data-link>Home</a> <span>/</span> <span>Stays &amp; Rooms</span></div>
            <h1 class="display-h2" style="margin:0;">Our 11 <em>Vintage-Charm</em> Rooms</h1>
          </div>
          <div class="stays-avail-badge">
            <span>● ${avail.remainingRooms} of 11 Rooms Available for Selected Dates</span>
          </div>
        </div>

        <form class="booking-bar booking-bar--stays" id="staysFilterBar" aria-label="Update stay dates">
          <div class="booking-field">
            <label>${t().hero.checkIn}</label>
            <button type="button" class="date-trigger" data-open-cal="checkIn" id="staysCheckInBtn">
              <span id="staysCheckInText">${fmtDisplayDate(store.checkIn)}</span>
              <svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="18" rx="3" stroke="currentColor" stroke-width="1.6"/><path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
            </button>
            <input type="hidden" id="staysCheckIn" value="${store.checkIn}" />
          </div>
          <div class="booking-field">
            <label>${t().hero.checkOut}</label>
            <button type="button" class="date-trigger" data-open-cal="checkOut" id="staysCheckOutBtn">
              <span id="staysCheckOutText">${fmtDisplayDate(store.checkOut)}</span>
              <svg viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="18" rx="3" stroke="currentColor" stroke-width="1.6"/><path d="M16 2v4M8 2v4M3 10h18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
            </button>
            <input type="hidden" id="staysCheckOut" value="${store.checkOut}" />
          </div>
          <div class="booking-field">
            <label>${t().hero.guests}</label>
            <div class="guest-stepper">
              <button type="button" class="stepper-btn" id="staysGuestDec" aria-label="Decrease guests">−</button>
              <span id="staysGuestLabel" style="font-size:14px;color:var(--ivory);white-space:nowrap;">${store.guests}</span>
              <button type="button" class="stepper-btn" id="staysGuestInc" aria-label="Increase guests">+</button>
            </div>
            <input type="hidden" id="staysGuests" value="${store.guests}" />
          </div>
          <div class="booking-field">
            <label>Rental Bike (+${formatINR(bikeRate)})</label>
            <label style="display:inline-flex;align-items:center;gap:8px;color:var(--ivory);font-size:13.5px;font-weight:500;cursor:pointer;margin-top:2px;">
              <input type="checkbox" id="staysBikeToggle" ${bikeIncluded ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--brass);" />
              <span>${bikeIncluded ? 'Bike Added' : 'Add Bike'}</span>
            </label>
          </div>
          <button type="submit" class="btn-pill btn-brass booking-submit">
            <span>Update Rates (${nights}N)</span>
          </button>
        </form>

        <div class="stays-catalog-grid">
          <div class="suites-grid" id="staysGrid" style="grid-template-columns: minmax(0, 1fr);min-width:0;">
            ${SUITES.map((s) => renderSuiteCard(s, nights, true)).join('')}
          </div>

          <div class="stays-side-stack">
            <div class="stays-panel-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
                <div>
                  <span class="eyebrow" style="color:var(--terracotta);opacity:1;">Live Inventory (101–111)</span>
                  <h2 style="font-family:var(--font-display);font-size:1.55rem;font-weight:500;margin:4px 0 0;">Room Availability</h2>
                </div>
                <button type="button" id="staysReserveNowBtn" class="btn-pill btn-brass no-motion" style="padding:10px 18px;font-size:12.5px;">Reserve Now</button>
              </div>
              <div class="stays-room-matrix">
                ${roomsList
                  .map((r) => {
                    const num = String(r.room_number);
                    const roomStatus = String(r.status || 'available').toLowerCase();
                    const isSoldOut = roomStatus === 'sold_out';
                    const isBlocked = roomStatus !== 'available' && !isSoldOut;
                    const isBooked = occupiedSet.has(num);
                    const isFree = !isSoldOut && !isBlocked && !isBooked;
                    const label = isFree ? 'Free' : isSoldOut ? 'Sold Out' : isBlocked ? 'Blocked' : 'Booked';
                    return `
                    <div class="stays-room-chip ${isFree ? 'is-free' : 'is-busy'}">
                      <span>Room ${num}</span>
                      <span style="font-weight:400;font-size:11px;">${label}</span>
                    </div>`;
                  })
                  .join('')}
              </div>
            </div>

            <div class="stays-panel-card">
              <span class="eyebrow" style="color:var(--terracotta);opacity:1;">Direct-Booking Perks</span>
              <h3 style="font-family:var(--font-display);font-size:1.45rem;font-weight:500;margin:6px 0 10px;">Included with Every Direct Stay</h3>
              <ul class="suite-features" style="margin:0 0 16px;">
                <li>Complimentary Morning Breakfast</li>
                <li>Complimentary Bottled Water</li>
                <li>Clean Swimming Pool Access</li>
                <li>Rental Bikes Ready On-Site</li>
              </ul>
              <a href="https://wa.me/91${waPhone}?text=${encodeURIComponent(`Hello Luna Park & Resort, we are interested in a group stay / multiple rooms for ${store.checkIn} to ${store.checkOut}.`)}" target="_blank" rel="noopener noreferrer" class="btn-pill btn-outline-light" style="width:100%;padding-block:12px;white-space:normal;text-align:center;">
                <span>Need All 11 Rooms / Group Stay? WhatsApp Us</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  document.getElementById('staysBikeToggle')?.addEventListener('change', (e) => {
    const nextAddons = new Set(store.addons || []);
    if (e.target.checked) nextAddons.add('rental-bike');
    else nextAddons.delete('rental-bike');
    saveStore({ addons: Array.from(nextAddons) });
    renderStays();
    initMotionForView();
  });

  document.getElementById('staysReserveNowBtn')?.addEventListener('click', () => {
    const av = checkAvailability(store.checkIn, store.checkOut, store.guests);
    if (!av.available) {
      showToast('Booking Full', av.reason);
      return;
    }
    navigate('/booking');
  });

  let staysGuestCount = parseInt(store.guests, 10) || 2;
  const staysGuestLabel = document.getElementById('staysGuestLabel');
  const staysGuestInput = document.getElementById('staysGuests');
  const syncStaysGuests = (n) => {
    staysGuestCount = Math.max(1, Math.min(4, n));
    const txt = `${staysGuestCount} Guest${staysGuestCount > 1 ? 's' : ''}`;
    if (staysGuestLabel) staysGuestLabel.textContent = txt;
    if (staysGuestInput) staysGuestInput.value = txt;
  };
  document.getElementById('staysGuestDec')?.addEventListener('click', () => syncStaysGuests(staysGuestCount - 1));
  document.getElementById('staysGuestInc')?.addEventListener('click', () => syncStaysGuests(staysGuestCount + 1));

  document.getElementById('staysCheckInBtn')?.addEventListener('click', (e) => {
    openCalendar(e.currentTarget, 'checkIn', (val) => {
      document.getElementById('staysCheckIn').value = val;
      document.getElementById('staysCheckInText').textContent = fmtDisplayDate(val);
    });
  });
  document.getElementById('staysCheckOutBtn')?.addEventListener('click', (e) => {
    openCalendar(e.currentTarget, 'checkOut', (val) => {
      document.getElementById('staysCheckOut').value = val;
      document.getElementById('staysCheckOutText').textContent = fmtDisplayDate(val);
    });
  });

  document.getElementById('staysFilterBar').addEventListener('submit', (e) => {
    e.preventDefault();
    const checkIn = document.getElementById('staysCheckIn').value;
    const checkOut = document.getElementById('staysCheckOut').value;
    const guests = document.getElementById('staysGuests').value;
    const avail = checkAvailability(checkIn, checkOut, guests);
    if (!avail.available) {
      showToast('Booking Full', avail.reason);
      return;
    }
    showToast('Rooms Available', `${avail.remainingRooms} of 11 rooms available for ${fmtDisplayDate(checkIn)} – ${fmtDisplayDate(checkOut)}`);
    saveStore({ checkIn, checkOut, guests });
    renderStays();
    initMotionForView();
  });

  appRoot.querySelectorAll('.tier-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      appRoot.querySelectorAll('.tier-tab').forEach((t) => t.setAttribute('aria-selected', 'false'));
      tab.setAttribute('aria-selected', 'true');
      const filter = tab.dataset.filter;
      appRoot.querySelectorAll('.suite-card').forEach((card) => {
        const match = filter === 'all' || card.dataset.tier === filter;
        card.classList.toggle('is-hidden', !match);
        if (match) card.classList.add('is-in');
      });
    });
  });
}

function renderSuiteDetail(slug) {
  const suite = SUITES.find((s) => s.slug === slug) || SUITES[0];
  saveStore({ suiteSlug: suite.slug });
  document.title = `${suite.name} — Luna Park Pondicherry`;

  const renderTotals = () => {
    const b = getBreakdown(suite.slug, store.addons, store.checkIn, store.checkOut);
    document.getElementById('detailRoomLabel').textContent = `${formatINR(suite.rate)} × ${b.nights} night${b.nights > 1 ? 's' : ''}`;
    document.getElementById('detailRoomSub').textContent = formatINR(b.roomSubtotal);
    document.getElementById('detailAddonsSub').textContent = formatINR(b.addonsTotal);
    document.getElementById('detailGst').textContent = formatINR(b.gst);
    document.getElementById('detailTotal').textContent = formatINR(b.total);
    const stickyTotal = document.getElementById('stickyDetailTotal');
    if (stickyTotal) stickyTotal.textContent = formatINR(b.total);
  };

  const avail = checkAvailability(store.checkIn, store.checkOut, store.guests);
  const frames = suite.gallery || [];
  let activeFrameIdx = 0;

  appRoot.innerHTML = `
    <section class="section-sand stays-compact-top has-sticky-bar">
      <div class="container">
        <div class="stays-header-strip">
          <div>
            <div class="breadcrumb">
              <a href="/" data-link>Home</a> <span>/</span>
              <a href="/stays" data-link>Stays</a> <span>/</span>
              <span>${suite.name}</span>
            </div>
            <h1 class="display-h2" style="margin:0;">${suite.name}</h1>
            <p style="font-size:14.5px;color:var(--ink-muted);margin:8px 0 0;max-width:56ch;">${suite.shortDesc}</p>
          </div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <a href="/stays" data-link class="btn-pill btn-outline-light" style="padding:9px 16px;font-size:12px;">All 11 Rooms</a>
            <div class="stays-avail-badge">
              <span>● ${avail.remainingRooms} of 11 Rooms Available · Up to ${suite.maxGuests} Guests</span>
            </div>
          </div>
        </div>
        <div class="detail-grid">
          <div>
            <div class="detail-lookbook-stage" id="detailLookbookStage">
              <img src="${frames[0].src}" alt="${frames[0].caption}" id="detailLookbookImg" />
              <div class="detail-lookbook-bar">
                <div style="display:flex;align-items:center;gap:12px;min-width:0;">
                  <span class="detail-lookbook-idx" id="detailLookbookIdx">01 / ${String(frames.length).padStart(2, '0')}</span>
                  <span class="detail-lookbook-cap" id="detailLookbookCap">${frames[0].caption}</span>
                </div>
                <div class="detail-lookbook-ctrls">
                  <button type="button" class="detail-lookbook-btn" id="detailPrevFrame" aria-label="Previous photo">‹</button>
                  <button type="button" class="detail-lookbook-btn" id="detailNextFrame" aria-label="Next photo">›</button>
                  <button type="button" class="detail-lookbook-btn" id="detailExpandFrame" aria-label="View fullscreen">⤢</button>
                </div>
              </div>
            </div>

            <div class="detail-lookbook-thumbs">
              ${frames
                .map(
                  (g, idx) => `
                <button type="button" class="detail-thumb-card ${idx === 0 ? 'is-active' : ''}" data-frame-idx="${idx}" aria-label="View ${g.caption}">
                  <img src="${g.src}" alt="${g.caption}" loading="lazy" />
                  <span class="detail-thumb-num">${String(idx + 1).padStart(2, '0')}</span>
                </button>
              `
                )
                .join('')}
            </div>

            <div class="detail-stat-strip">
              <div class="detail-stat-box">
                <strong>${suite.sizeSqM} Sq M</strong>
                <span>Sanctuary Area</span>
              </div>
              <div class="detail-stat-box">
                <strong>11 Rooms</strong>
                <span>Uniform Vintage Charm</span>
              </div>
              <div class="detail-stat-box">
                <strong>Included</strong>
                <span>Breakfast, Water &amp; Pool</span>
              </div>
            </div>

            <div style="margin-top:30px;">
              <span class="eyebrow" style="color: var(--terracotta); opacity: 1;">Architecture &amp; Comfort</span>
              <h2 class="display-h2" style="font-size: clamp(1.9rem, 3vw, 2.6rem); margin-top:10px;">
                ${suite.sizeSqM} Sq M · <em>${suite.bedding}</em>
              </h2>
              <p class="sanctuary-body" style="margin-top:16px;">${suite.longDesc}</p>
              <ul class="amenity-list">
                ${suite.amenities.map((a) => `<li><span class="amenity-dot"></span><span>${a}</span></li>`).join('')}
              </ul>
            </div>
          </div>

          <aside class="summary-card" aria-label="Tariff summary and add-ons">
            <span class="eyebrow" style="color: var(--terracotta); opacity: 1;">Tariff Breakdown</span>
            <h3 style="font-family:var(--font-display);font-size:1.7rem;font-weight:500;margin:8px 0 4px;">${formatINR(suite.rate)} <span style="font-family:var(--font-sans);font-size:13px;font-weight:400;color:var(--ink-muted);">/ night</span></h3>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:12px;background:rgba(201,166,107,0.1);border:1px solid rgba(201,166,107,0.24);margin:10px 0 18px;font-size:12.5px;">
              <span>${fmtDisplayDate(store.checkIn)} → ${fmtDisplayDate(store.checkOut)} · ${store.guests}</span>
              <a href="/stays" data-link style="color:var(--terracotta);font-weight:600;text-decoration:underline;white-space:nowrap;">Change</a>
            </div>

            <strong style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:var(--ink-muted);">Optional Curated Add-Ons</strong>
            <div class="addon-list">
              ${ADDONS.map(
                (a) => `
                <label class="addon-item">
                  <input type="checkbox" value="${a.id}" data-addon-name="${a.name}" ${store.addons.includes(a.id) ? 'checked' : ''} />
                  <div class="addon-info">
                    <strong>${a.name}</strong>
                    <span>${a.desc}</span>
                  </div>
                  <div class="addon-price">+${formatINR(a.price)}</div>
                </label>
              `
              ).join('')}
            </div>

            <div class="tariff-lines">
              <div class="tariff-row"><span id="detailRoomLabel"></span><strong id="detailRoomSub"></strong></div>
              <div class="tariff-row"><span>Curated Add-Ons</span><strong id="detailAddonsSub"></strong></div>
              <div class="tariff-row"><span>Taxes &amp; GST (18%)</span><strong id="detailGst"></strong></div>
            </div>

            <div class="tariff-total">
              <span>Total Stay</span>
              <strong id="detailTotal"></strong>
            </div>

            <button type="button" id="reserveSuiteBtn" class="btn-pill btn-brass no-motion" style="width:100%;padding-block:15px;">
              <span>Reserve This Suite</span>
              <span class="btn-arrow" aria-hidden="true">${arrowSvg}</span>
            </button>
          </aside>
        </div>
      </div>
    </section>

    <div class="mobile-sticky-bar" aria-label="Mobile stay summary">
      <div>
        <div style="font-size:11px;opacity:0.7;text-transform:uppercase;letter-spacing:0.1em;">Total incl. GST</div>
        <strong id="stickyDetailTotal" style="font-family:var(--font-display);font-size:1.45rem;color:var(--brass);"></strong>
      </div>
      <button type="button" id="stickyReserveBtn" class="btn-pill btn-brass" style="padding:11px 20px;">
        <span>Reserve Suite</span>
        <span class="btn-arrow" aria-hidden="true">${arrowSvg}</span>
      </button>
    </div>
  `;

  appRoot.querySelectorAll('.skeleton-wrap img').forEach((img) => {
    const markLoaded = () => img.parentElement?.classList.add('is-loaded');
    if (img.complete) markLoaded();
    else img.addEventListener('load', markLoaded, { once: true });
  });

  renderTotals();
  appRoot.querySelectorAll('.addon-item input').forEach((cb) => {
    cb.addEventListener('change', () => {
      const checked = Array.from(appRoot.querySelectorAll('.addon-item input:checked')).map((i) => i.value);
      saveStore({ addons: checked });
      renderTotals();
      showToast(
        cb.checked ? 'Add-On Applied' : 'Add-On Removed',
        cb.checked ? `${cb.dataset.addonName} added to your Pondicherry stay.` : `${cb.dataset.addonName} removed from your stay.`
      );
    });
  });

  document.getElementById('reserveSuiteBtn').addEventListener('click', () => navigate('/booking'));
  document.getElementById('stickyReserveBtn').addEventListener('click', () => navigate('/booking'));

  const setLookFrame = (nextIdx) => {
    if (!frames.length) return;
    activeFrameIdx = (nextIdx + frames.length) % frames.length;
    const f = frames[activeFrameIdx];
    const stage = document.getElementById('detailLookbookStage');
    const img = document.getElementById('detailLookbookImg');
    const idxEl = document.getElementById('detailLookbookIdx');
    const capEl = document.getElementById('detailLookbookCap');
    if (stage && img) {
      stage.classList.add('is-switching');
      setTimeout(() => {
        img.src = f.src;
        img.alt = f.caption;
        if (idxEl) idxEl.textContent = `${String(activeFrameIdx + 1).padStart(2, '0')} / ${String(frames.length).padStart(2, '0')}`;
        if (capEl) capEl.textContent = f.caption;
        stage.classList.remove('is-switching');
      }, 150);
    }
    appRoot.querySelectorAll('.detail-thumb-card').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.frameIdx) === activeFrameIdx);
    });
  };

  document.getElementById('detailPrevFrame')?.addEventListener('click', () => setLookFrame(activeFrameIdx - 1));
  document.getElementById('detailNextFrame')?.addEventListener('click', () => setLookFrame(activeFrameIdx + 1));
  document.getElementById('detailExpandFrame')?.addEventListener('click', () => {
    const f = frames[activeFrameIdx];
    if (f) openLightbox(f.src, f.caption);
  });
  document.getElementById('detailLookbookImg')?.addEventListener('click', () => {
    const f = frames[activeFrameIdx];
    if (f) openLightbox(f.src, f.caption);
  });
  appRoot.querySelectorAll('[data-frame-idx]').forEach((btn) => {
    btn.addEventListener('click', () => setLookFrame(Number(btn.dataset.frameIdx)));
  });

  appRoot.querySelectorAll('[data-lightbox-src]').forEach((tile) => {
    tile.addEventListener('click', () => openLightbox(tile.dataset.lightboxSrc, tile.dataset.lightboxCap));
  });

  mount3DScenes({ includeHero: true });
}

function renderExperiences() {
  document.title = 'Dining & Experiences — Luna Park & Resort, Pondicherry';
  appRoot.innerHTML = `
    <section class="page-hero">
      <div class="container">
        <div class="breadcrumb"><a href="/" data-link>Home</a> <span>/</span> <span>Dining &amp; Experiences</span></div>
        <span class="eyebrow">1 Outdoor Dining · Clean Pool · Rental Bikes</span>
        <h1>Dining &amp; <em>Experiences</em></h1>
        <p class="page-hero-sub">Enjoy our 1 open-air outdoor dining space, clean swimming pool, and rental bikes for Auroville and Auro Beach. Remaining property areas are given up.</p>
      </div>
    </section>

    <section class="section-sand section-pad" id="dining">
      <div class="container">
        <div class="exp-grid" data-stagger="110" data-stagger-base="40">
          ${EXPERIENCES.map(
            (ex) => `
            <article class="exp-card" data-reveal="scale">
              <div class="exp-media">
                <img src="${ex.image}" alt="${ex.alt}" loading="lazy" />
                <span class="exp-index">${ex.index}</span>
              </div>
              <div class="exp-body">
                <span class="exp-kicker">${ex.kicker}</span>
                <h2 class="exp-title">${ex.title}</h2>
                <p class="exp-desc">${ex.desc}</p>
                <p class="exp-desc" style="opacity:0.62;font-size:13.5px;">${ex.details}</p>
              </div>
            </article>
          `
          ).join('')}
        </div>
        <div style="margin-top:48px;text-align:center;">
          <a href="/stays" data-link class="btn-pill btn-brass" style="padding:14px 30px;">
            <span>Book a Room With Dining &amp; Bikes</span>
            <span class="btn-arrow" aria-hidden="true">${arrowSvg}</span>
          </a>
        </div>
        ${renderSanctuaryMapCardHtml()}
      </div>
    </section>
  `;
  mount3DScenes({ includeHero: false });
}

function renderBooking() {
  document.title = 'Checkout & Guest Details — Luna Park Pondicherry';
  const b = getBreakdown();

  appRoot.innerHTML = `
    <section class="page-hero">
      <div class="container">
        <div class="breadcrumb">
          <a href="/" data-link>Home</a> <span>/</span>
          <a href="/stays/${b.suite.slug}" data-link>${b.suite.name}</a> <span>/</span>
          <span>Checkout</span>
        </div>
        <span class="eyebrow">Reservation &amp; Payment</span>
        <h1>Complete Your <em>Sanctuary</em> Booking</h1>
        <p class="page-hero-sub">Review your Pondicherry stay summary and proceed to Cashfree Sandbox checkout.</p>
        <div class="booking-steps" aria-label="Booking progress">
          <span class="booking-step is-done">1. Stay &amp; Add-Ons</span>
          <span class="booking-step is-current">2. Guest Details</span>
          <span class="booking-step">3. Payment</span>
        </div>
      </div>
    </section>

    <section class="section-sand section-pad has-sticky-bar">
      <div class="container">
        <div class="checkout-grid">
          <div class="checkout-card">
            <h2>Guest Details</h2>
            <p style="font-size:14px;color:var(--ink-muted);margin:0;">Confirmation &amp; White Town arrival instructions will be sent to these details.</p>

            <form id="checkoutForm" novalidate>
              <div class="checkout-form-grid">
                <div class="light-field">
                  <label for="coName">Full Name</label>
                  <input type="text" id="coName" value="${store.customer.name}" placeholder="e.g. Meera Krishnan" required />
                  <span class="field-error" id="coErrName"></span>
                </div>
                <div class="light-field">
                  <label for="coEmail">Email Address</label>
                  <input type="email" id="coEmail" value="${store.customer.email}" placeholder="meera@example.com" required />
                  <span class="field-error" id="coErrEmail"></span>
                </div>
                <div class="light-field">
                  <label for="coPhone">Mobile / WhatsApp</label>
                  <input type="tel" id="coPhone" value="${store.customer.phone}" placeholder="+91 98400 12345" required />
                  <span class="field-error" id="coErrPhone"></span>
                </div>
                <div class="light-field">
                  <label for="coArrival">Estimated Arrival</label>
                  <select id="coArrival">
                    <option ${store.customer.arrivalTime === '2:00 PM (Standard)' ? 'selected' : ''}>2:00 PM (Standard)</option>
                    <option ${store.customer.arrivalTime === '11:00 AM (Early Check-In Request)' ? 'selected' : ''}>11:00 AM (Early Check-In Request)</option>
                    <option ${store.customer.arrivalTime === '6:00 PM (Evening Twilight)' ? 'selected' : ''}>6:00 PM (Evening Twilight)</option>
                    <option ${store.customer.arrivalTime === 'After 9:00 PM (Late Arrival)' ? 'selected' : ''}>After 9:00 PM (Late Arrival)</option>
                  </select>
                </div>
                <div class="light-field full">
                  <label for="coRequests">Special Requests</label>
                  <textarea id="coRequests" rows="3" placeholder="Dietary preferences, honeymoon setup, or Chennai airport pickup flight number...">${store.customer.requests}</textarea>
                </div>
              </div>

              <div style="margin-top:24px;display:flex;flex-wrap:wrap;align-items:center;gap:14px;">
                <button type="submit" id="proceedPayBtn" class="btn-pill btn-brass" style="padding:14px 30px;">
                  <span>Proceed to Payment · ${formatINR(b.total)}</span>
                  <span class="btn-arrow" aria-hidden="true">${arrowSvg}</span>
                </button>
                <span style="font-size:12.5px;color:var(--ink-muted);">Secured via Cashfree PG (Sandbox Mode)</span>
              </div>
            </form>
          </div>

          <aside class="summary-card" aria-label="Reservation summary">
            <span class="eyebrow" style="color: var(--terracotta); opacity: 1;">Reservation Summary</span>
            <h3 style="font-family:var(--font-display);font-size:1.75rem;font-weight:500;margin:8px 0 4px;">${b.suite.name}</h3>
            <p style="font-size:13.5px;color:var(--ink-muted);margin:0 0 18px;">
              ${store.checkIn} → ${store.checkOut} · ${b.nights} Night${b.nights > 1 ? 's' : ''} · ${store.guests}
            </p>

            <div class="tariff-lines">
              <div class="tariff-row"><span>${formatINR(b.suite.rate)} × ${b.nights} night${b.nights > 1 ? 's' : ''}</span><strong>${formatINR(b.roomSubtotal)}</strong></div>
              ${b.selectedAddons.map((a) => `<div class="tariff-row"><span>${a.name}</span><strong>${formatINR(a.price)}</strong></div>`).join('')}
              <div class="tariff-row"><span>Taxes &amp; GST (18%)</span><strong>${formatINR(b.gst)}</strong></div>
            </div>

            <div class="tariff-total">
              <span>Total Payable</span>
              <strong>${formatINR(b.total)}</strong>
            </div>

            <a href="/stays/${b.suite.slug}" data-link style="font-size:13px;color:var(--terracotta);font-weight:500;">← Edit Suite or Add-Ons</a>
          </aside>
        </div>
      </div>
    </section>

    <div class="mobile-sticky-bar" aria-label="Mobile checkout summary">
      <div>
        <div style="font-size:11px;opacity:0.7;text-transform:uppercase;letter-spacing:0.1em;">Total Payable</div>
        <strong style="font-family:var(--font-display);font-size:1.45rem;color:var(--brass);">${formatINR(b.total)}</strong>
      </div>
      <button type="button" id="stickyProceedBtn" class="btn-pill btn-brass" style="padding:11px 20px;">
        <span>Proceed to Pay</span>
        <span class="btn-arrow" aria-hidden="true">${arrowSvg}</span>
      </button>
    </div>
  `;

  document.getElementById('stickyProceedBtn').addEventListener('click', () => {
    document.getElementById('checkoutForm').requestSubmit();
  });

  document.getElementById('checkoutForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('coName').value.trim();
    const email = document.getElementById('coEmail').value.trim();
    const phone = document.getElementById('coPhone').value.trim();
    const arrivalTime = document.getElementById('coArrival').value;
    const requests = document.getElementById('coRequests').value.trim();

    document.getElementById('coErrName').textContent = '';
    document.getElementById('coErrEmail').textContent = '';
    document.getElementById('coErrPhone').textContent = '';

    let valid = true;
    if (name.length < 2) {
      document.getElementById('coErrName').textContent = 'Please enter your full name.';
      valid = false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      document.getElementById('coErrEmail').textContent = 'Please enter a valid email address.';
      valid = false;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      document.getElementById('coErrPhone').textContent = 'Please enter a valid 10-digit mobile number.';
      valid = false;
    }
    if (!valid) return;

    const customer = { name, email, phone, arrivalTime, requests };
    saveStore({ customer });

    const btn = document.getElementById('proceedPayBtn');
    const origText = btn.innerHTML;
    btn.disabled = true;
    btn.querySelector('span').textContent = 'Creating Order…';

    try {
      let orderData;
      try {
        const res = await fetch('/api/payments/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            suiteSlug: b.suite.slug,
            checkIn: store.checkIn,
            checkOut: store.checkOut,
            guests: store.guests,
            addons: store.addons,
            customer,
          }),
        });
        orderData = await res.json();
        if (!res.ok) throw new Error(orderData.error || 'Could not initialize payment');
      } catch {
        orderData = {
          mode: 'demo',
          order_id: `LUNA_DEMO_${Date.now()}`,
          booking_id: `LP-PDY-${Math.floor(1000 + Math.random() * 9000)}`,
          order_amount: b.total,
        };
      }

      saveStore({ lastOrder: orderData });

      if (orderData.mode === 'cashfree' && typeof window.Cashfree === 'function') {
        const cashfree = window.Cashfree({ mode: orderData.env || 'sandbox' });
        await cashfree.checkout({
          paymentSessionId: orderData.payment_session_id,
          redirectTarget: '_self',
        });
        return;
      }

      const demoOutcome = await openCfDemoSheet({
        orderId: orderData.order_id,
        amount: orderData.order_amount,
        suiteName: b.suite.name,
        customer,
      });

      if (!demoOutcome) {
        btn.disabled = false;
        btn.innerHTML = origText;
        return;
      }

      if (demoOutcome.status === 'WEBHOOK_DEMO') {
        showToast('Order Created', `Firing Cashfree webhook for ${orderData.order_id}…`);
        await fetch('/api/webhooks/cashfree', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'PAYMENT_SUCCESS_WEBHOOK',
            data: {
              order: { order_id: orderData.order_id, order_amount: orderData.order_amount },
              payment: { cf_payment_id: `WH_${Date.now()}`, payment_group: 'UPI (Sandbox Webhook)' },
            },
          }),
        });
        navigate(`/booking/status?order_id=${encodeURIComponent(orderData.order_id)}&verify=1`);
        return;
      }

      const verifyRes = await fetch('/api/payments/verify-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          order_id: orderData.order_id,
          demo_outcome: demoOutcome.status,
          demo_method: demoOutcome.method,
        }),
      });
      const verification = await verifyRes.json();
      saveStore({ lastVerification: verification });
      navigate(`/booking/status?order_id=${encodeURIComponent(orderData.order_id)}&verify=1&status=${encodeURIComponent(verification.order_status)}`);
    } catch (err) {
      showToast('Payment Notice', err.message || 'Unable to reach payment gateway.');
      btn.disabled = false;
      btn.innerHTML = origText;
    }
  });
}

function downloadIcs({ bookingId, suiteName, checkIn, checkOut }) {
  const clean = (d) => String(d || '').replace(/-/g, '');
  const dtStart = `${clean(checkIn)}T140000`;
  const dtEnd = `${clean(checkOut)}T110000`;
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Luna Park Resort//Pondicherry//EN',
    'BEGIN:VEVENT',
    `UID:${bookingId}@lunaparkpondicherry.com`,
    `DTSTAMP:${clean(new Date().toISOString().slice(0, 10))}T090000Z`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:Luna Park Resort Pondicherry — ${suiteName} (${bookingId})`,
    'LOCATION:Luna Park & Resort, Near Auroville, Pondicherry, India',
    `DESCRIPTION:Reservation ${bookingId} confirmed. Support: 9790718207 / 7358281898 / 7338967338 | www.thelunapark.com.`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Luna-Park-${bookingId}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function renderBookingStatus() {
  document.title = 'Booking Confirmation — Luna Park Pondicherry';
  const qs = new URLSearchParams(window.location.search);
  const orderId = qs.get('order_id') || store.lastOrder?.order_id || 'LP-DEMO-0000';
  const shouldVerify = qs.get('verify') === '1';

  let verification = store.lastVerification;

  if (shouldVerify && orderId !== 'LP-DEMO-0000' && verification?.order_status !== 'PAID' && qs.get('status') !== 'PAID') {
    appRoot.innerHTML = `
      <section class="page-hero">
        <div class="container">
          <span class="eyebrow">Real-Time Verification</span>
          <h1>Confirming Your <em>Suite Reservation</em>…</h1>
        </div>
      </section>
      <section class="section-sand section-pad">
        <div class="container">
          <div class="verify-box">
            <div class="skeleton-wrap" style="height:8px;border-radius:999px;margin-bottom:22px;"></div>
            <h2 style="font-family:var(--font-display);font-size:1.85rem;font-weight:500;margin:0 0 8px;">Verifying with Cashfree PG</h2>
            <p style="font-size:14px;color:var(--ink-muted);margin:0;">Order Reference: <strong>${orderId}</strong></p>
            <div class="verify-steps">
              <div class="verify-step is-active" id="vStep1">✓ Order Created</div>
              <div class="verify-step" id="vStep2">● Verifying Payment Status…</div>
              <div class="verify-step" id="vStep3">○ Locking Suite Inventory</div>
            </div>
          </div>
        </div>
      </section>
    `;

    showToast('Order Created', 'Verifying payment status with Cashfree…');

    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/status`);
        if (res.ok) {
          const data = await res.json();
          verification = data;
          if (data.order_status === 'PAID' || data.order_status === 'FAILED') {
            saveStore({ lastVerification: data });
            break;
          }
        }
      } catch {}
      await new Promise((r) => setTimeout(r, reducedMotion ? 120 : 320));
    }

    const v2 = document.getElementById('vStep2');
    const v3 = document.getElementById('vStep3');
    if (v2) {
      v2.classList.add('is-active');
      v2.textContent = '✓ Payment Verified';
    }
    if ((verification?.order_status || qs.get('status')) === 'PAID') {
      showToast('Payment Verified', 'Locking your Pondicherry suite…');
      await new Promise((r) => setTimeout(r, reducedMotion ? 100 : 280));
      if (v3) {
        v3.classList.add('is-active');
        v3.textContent = '✓ Suite Locked';
      }
      showToast('Suite Locked', `Reservation ${verification?.booking_id || store.lastOrder?.booking_id || 'LP-PDY-8492'} confirmed.`);
    }
  } else if (qs.get('order_id') && (!verification || verification.order_id !== orderId)) {
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/status`);
      if (res.ok) {
        verification = await res.json();
        saveStore({ lastVerification: verification });
      }
    } catch {}
  }

  const isPaid = (verification?.order_status || qs.get('status')) === 'PAID';
  const bookingId = verification?.booking_id || store.lastOrder?.booking_id || 'LP-PDY-8492';
  const b = getBreakdown();
  if (isPaid) {
    recordBookedDates(store.checkIn, store.checkOut, Math.ceil((Number(store.guests) || 1) / MAX_GUESTS_PER_ROOM));
  }
  const paymentRef = verification?.payment_reference || orderId;
  const waText = encodeURIComponent(
    `Hello Luna Park Concierge, my reservation ${bookingId} (${b.suite.name}, ${store.checkIn} to ${store.checkOut}) is confirmed. Order: ${orderId}.`
  );

  appRoot.innerHTML = `
    <section class="${isPaid ? 'booked-hero booked-celebration' : 'failed-hero'}">
      ${
        isPaid && !reducedMotion
          ? `<div class="booked-particles" aria-hidden="true">${Array.from({ length: 18 })
              .map((_, i) => `<span class="booked-particle" style="left:${5 + i * 5}%;top:${25 + (i % 4) * 15}%;--tx:${(i % 2 === 0 ? 1 : -1) * (15 + (i % 5) * 8)}px;animation-delay:${(i % 6) * 0.14}s;"></span>`)
              .join('')}</div>`
          : ''
      }
      <div class="container">
        <div class="breadcrumb no-print"><a href="/" data-link>Home</a> <span>/</span> <span>Booking Status</span></div>
        ${
          isPaid
            ? `<div class="booked-pass-bar no-print">
                 <span>${t().pageHeaders.bookedPass.passLabel}</span>
                 <strong style="color:var(--brass);">${bookingId}</strong>
                 <button type="button" id="copyBookingIdBtn" class="booked-copy-btn">${t().pageHeaders.bookedPass.copyBtn}</button>
               </div>
               <div class="booked-check" aria-hidden="true">
                 <svg width="28" height="28" viewBox="0 0 24 24" fill="none"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
               </div>
               <div class="booked-badge">● Reservation Confirmed · Booked</div>
               <h1>${t().booking.confirmedTitle}</h1>
               <p class="page-hero-sub" style="color:rgba(247,243,235,0.88);">${t().booking.confirmedSub}</p>
               <div class="booked-quick-pills no-print">
                 <a href="#receiptCard" class="btn-pill btn-outline-dark" style="padding:8px 16px;font-size:12px;"><span>${t().pageHeaders.bookedPass.viewReceipt}</span></a>
                 <button type="button" onclick="window.print()" class="btn-pill btn-brass" style="padding:8px 16px;font-size:12px;"><span>${t().booking.printVoucher}</span></button>
                 <a href="https://wa.me/919790718207?text=${waText}" target="_blank" rel="noopener noreferrer" class="btn-pill btn-outline-dark" style="padding:8px 16px;font-size:12px;"><span>${t().booking.whatsappDesk}</span></a>
               </div>`
            : `<span class="eyebrow">Payment Incomplete</span>
               <h1>Payment Was Not <em>Completed</em></h1>
               <p class="page-hero-sub">Your dates, suite, add-ons, and guest details remain saved below so you can retry immediately.</p>`
        }
      </div>
    </section>

    <section class="section-sand section-pad">
      <div class="container">
        <div class="status-card" id="receiptCard">
          <div class="status-pill ${isPaid ? 'is-paid' : 'is-failed'}">
            <span>${isPaid ? '● Confirmed · Official Reservation Card' : '● Payment Failed / Cancelled'}</span>
          </div>
          <h2 style="font-family:var(--font-display);font-size:2.1rem;font-weight:500;margin:0 0 8px;">
            Booking ID: ${bookingId}
          </h2>
          <p style="font-size:14px;color:var(--ink-muted);margin:0 0 24px;">
            Payment Ref: <strong>${paymentRef}</strong> · Method: ${verification?.payment_method || 'Cashfree Sandbox'}
          </p>

          <div class="tariff-lines">
            <div class="tariff-row"><span>Guest</span><strong>${store.customer.name || 'Valued Guest'} (${store.customer.phone || '—'})</strong></div>
            <div class="tariff-row"><span>Suite</span><strong>${b.suite.name}</strong></div>
            <div class="tariff-row"><span>Check-In / Check-Out</span><strong>${store.checkIn} → ${store.checkOut} (${b.nights} Nights)</strong></div>
            ${b.selectedAddons.map((a) => `<div class="tariff-row"><span>${a.name}</span><strong>${formatINR(a.price)}</strong></div>`).join('')}
            <div class="tariff-row"><span>Taxes &amp; GST (18%)</span><strong>${formatINR(b.gst)}</strong></div>
          </div>

          <div class="tariff-total">
            <span>${isPaid ? 'Total Paid (INR)' : 'Amount Due (INR)'}</span>
            <strong>${formatINR(verification?.order_amount || store.lastOrder?.order_amount || b.total)}</strong>
          </div>

          <div class="no-print" style="display:flex;flex-wrap:wrap;gap:12px;">
            ${
              isPaid
                ? `<button type="button" id="printVoucherBtn" class="btn-pill btn-brass"><span>${t().booking.printVoucher}</span></button>
                   <button type="button" id="addCalBtn" class="btn-pill btn-outline-light"><span>${t().booking.addCalendar}</span></button>
                   <a href="https://wa.me/919790718207?text=${waText}" target="_blank" rel="noopener noreferrer" class="btn-pill btn-outline-light"><span>${t().booking.whatsappDesk}</span></a>
                   <a href="/" data-link class="btn-pill btn-outline-light"><span>Back to Home</span></a>`
                : `<a href="/booking" data-link class="btn-pill btn-brass"><span>Retry Payment</span><span class="btn-arrow" aria-hidden="true">${arrowSvg}</span></a>
                   <a href="/stays/${b.suite.slug}" data-link class="btn-pill btn-outline-light"><span>Review Suite</span></a>
                   <a href="/" data-link class="btn-pill btn-outline-light"><span>Back to Home</span></a>`
            }
          </div>
        </div>
      </div>
    </section>
  `;

  const copyIdBtn = document.getElementById('copyBookingIdBtn');
  if (copyIdBtn) {
    copyIdBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(bookingId);
        copyIdBtn.textContent = t().pageHeaders.bookedPass.copied;
        showToast(t().pageHeaders.bookedPass.copied, bookingId);
        setTimeout(() => {
          copyIdBtn.textContent = t().pageHeaders.bookedPass.copyBtn;
        }, 1800);
      } catch {}
    });
  }

  const printBtn = document.getElementById('printVoucherBtn');
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      showToast('Voucher Ready', 'Opening print / PDF voucher dialog…');
      window.print();
    });
  }

  const calBtn = document.getElementById('addCalBtn');
  if (calBtn) {
    calBtn.addEventListener('click', () => {
      downloadIcs({ bookingId, suiteName: b.suite.name, checkIn: store.checkIn, checkOut: store.checkOut });
      showToast('Calendar Event Saved', `Luna-Park-${bookingId}.ics downloaded for your Pondicherry stay.`);
    });
  }
}

function renderDining() {
  document.title = 'Outdoor Dining — Luna Park & Resort, Pondicherry';
  const diningItems = EXPERIENCES.slice(0, 2);
  appRoot.innerHTML = `
    <section class="page-hero">
      <div class="container">
        <div class="breadcrumb"><a href="/" data-link>Home</a> <span>/</span> <span>Dining</span></div>
        <span class="eyebrow">1 Outdoor Dining Space</span>
        <h1>Open-Air <em>Outdoor Dining</em><br />&amp; Poolside Calm</h1>
        <p class="page-hero-sub">Luna Park &amp; Resort features 1 peaceful outdoor dining space where complimentary breakfast and evening meals are served. Remaining/other property areas are given up.</p>
      </div>
    </section>

    <section class="experiences-section section-pad">
      <div class="container">
        <div class="exp-grid" data-stagger="110" data-stagger-base="40">
          ${diningItems
            .map(
              (ex) => `
            <article class="exp-card" data-reveal="scale">
              <div class="exp-media">
                <img src="${ex.image}" alt="${ex.alt}" loading="lazy" />
                <span class="exp-index">${ex.index}</span>
              </div>
              <div class="exp-body">
                <span class="exp-kicker">${ex.kicker}</span>
                <h2 class="exp-title">${ex.title}</h2>
                <p class="exp-desc">${ex.desc}</p>
                <p class="exp-desc" style="opacity:0.65;font-size:13.5px;">${ex.details}</p>
              </div>
            </article>
          `
            )
            .join('')}
        </div>

        <div class="sanctuary-grid" style="margin-top:56px;padding-top:44px;border-top:1px solid var(--hairline-dark);align-items:start;">
          <div>
            <span class="eyebrow">Tasting Highlights</span>
            <h2 class="display-h2" style="font-size:clamp(1.9rem,3vw,2.6rem);margin-top:12px;">Seasonal <em>Coromandel</em> Plates</h2>
            <p class="experiences-intro" style="margin-top:14px;">
              Guests may include the four-course Moonlit Rooftop Dinner at Nocturne (₹6,500 for two) directly while reserving any suite.
            </p>
          </div>
          <div class="tariff-lines" style="border-color:var(--hairline-dark);color:rgba(247,243,235,0.8);">
            <div class="tariff-row"><span>Charred Red Snapper · Saffron &amp; Curry Leaf Butter</span><strong style="color:var(--brass);">Courtyard</strong></div>
            <div class="tariff-row"><span>Pondicherry Bouillabaisse · Toasted Brioche</span><strong style="color:var(--brass);">Dinner</strong></div>
            <div class="tariff-row"><span>Vetiver &amp; Kokum Negroni · Smoked Salt</span><strong style="color:var(--brass);">Nocturne</strong></div>
            <div class="tariff-row"><span>Filter Coffee Crème Brûlée · Cardamom</span><strong style="color:var(--brass);">Dessert</strong></div>
          </div>
        </div>

        <div style="margin-top:44px;display:flex;flex-wrap:wrap;gap:14px;">
          <a href="/stays" data-link class="btn-pill btn-brass"><span>Book a Stay With Dining</span><span class="btn-arrow" aria-hidden="true">${arrowSvg}</span></a>
          <a href="/experiences" data-link class="btn-pill btn-outline-dark"><span>View Spa &amp; Cycling</span></a>
        </div>
      </div>
    </section>
  `;
}

function renderGallery() {
  document.title = 'Gallery — Luna Park Pondicherry';
  const ph = liveInventory?.siteSettings?.photos || {};
  const frames = [
    { src: ph.hero || '/assets/real-hero.jpg', label: 'Twilight Courtyard', cat: 'architecture', cap: 'Luna Park & Resort — Twilight Courtyard & Pool' },
    { src: ph.colonnade || '/assets/real-colonnade.jpg', label: 'Colonnade Walkway', cat: 'architecture', cap: 'Colonnade Walkway Beside the Swimming Pool' },
    { src: ph.pool || '/assets/real-pool.jpg', label: 'Swimming Pool', cat: 'architecture', cap: 'Clean, Crystal-Clear Swimming Pool' },
    { src: ph.room || '/assets/real-room-1.jpg', label: 'Vintage Room', cat: 'suites', cap: 'Luna Park Vintage Room — Neat & Spacious' },
    { src: '/assets/real-room-2.jpg', label: 'Teak Louvered Door', cat: 'suites', cap: 'Carved Teak Door & Crisp Bedding' },
    { src: ph.dining || '/assets/real-dining-1.jpg', label: 'Outdoor Dining', cat: 'rituals', cap: '1 Open-Air Outdoor Dining Space' },
    { src: '/assets/real-dining-2.jpg', label: 'Poolside Dining', cat: 'rituals', cap: 'Live-Edge Wooden Table Beside the Pool' },
  ];

  appRoot.innerHTML = `
    <section class="page-hero">
      <div class="container">
        <div class="page-hero-grid">
          <div>
            <div class="breadcrumb"><a href="/" data-link>Home</a> <span>/</span> <span>Gallery</span></div>
            <span class="eyebrow">Visual Journal</span>
            <h1>Atmosphere in <em>Real Frames</em></h1>
            <p class="page-hero-sub">Explore sunlit limestone colonnades, clean swimming pool views, and outdoor dining moments. Click any frame to inspect.</p>
            <div class="page-hero-chips">
              ${t().pageHeaders.gallery.chips.map((c) => `<span class="page-hero-chip">${c}</span>`).join('')}
            </div>
          </div>
          <div class="page-hero-visual">
            <img src="/assets/real-pool.jpg" alt="Clean swimming pool at Luna Park and Resort" loading="eager" />
            <div class="page-hero-visual-cap">
              <span>${t().pageHeaders.gallery.capLeft}</span>
              <span style="color:var(--brass);">${t().pageHeaders.gallery.capRight}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section-sand section-pad">
      <div class="container">
        <div class="section-header-row" data-reveal>
          <div>
            <span class="eyebrow" style="color: var(--terracotta); opacity: 1;">Curated Photography</span>
            <h2 class="display-h2" style="font-size:clamp(1.9rem,3vw,2.6rem);margin-top:10px;">Auroville &amp; <em>Sanctuary</em></h2>
          </div>
          <div class="tier-tabs" role="tablist" aria-label="Filter gallery">
            <button type="button" class="tier-tab" role="tab" aria-selected="true" data-gfilter="all">All</button>
            <button type="button" class="tier-tab" role="tab" aria-selected="false" data-gfilter="architecture">Courtyard &amp; Pool</button>
            <button type="button" class="tier-tab" role="tab" aria-selected="false" data-gfilter="suites">Rooms</button>
          </div>
        </div>

        <div class="gallery-page-grid" data-stagger="70" data-stagger-base="30">
          ${frames
            .map(
              (f) => `
            <button type="button" class="gallery-tile" data-reveal="scale" data-gcat="${f.cat}" data-lightbox-src="${f.src}" data-lightbox-cap="${f.cap}">
              <img src="${f.src}" alt="${f.cap}" loading="lazy" />
              <span class="gallery-tile-label">${f.label}</span>
            </button>
          `
            )
            .join('')}
        </div>
      </div>
    </section>
  `;

  appRoot.querySelectorAll('[data-gfilter]').forEach((tab) => {
    tab.addEventListener('click', () => {
      appRoot.querySelectorAll('[data-gfilter]').forEach((t) => {
        t.setAttribute('aria-selected', 'false');
        t.style.background = 'transparent';
        t.style.color = 'rgba(247,243,235,0.72)';
      });
      tab.setAttribute('aria-selected', 'true');
      tab.style.background = 'var(--brass)';
      tab.style.color = 'var(--indigo)';
      const f = tab.dataset.gfilter;
      appRoot.querySelectorAll('[data-gcat]').forEach((tile) => {
        const show = f === 'all' || tile.dataset.gcat === f;
        tile.style.display = show ? '' : 'none';
        if (show) tile.classList.add('is-in');
      });
    });
  });

  const setLookFrame = (nextIdx) => {
    if (!frames.length) return;
    activeFrameIdx = (nextIdx + frames.length) % frames.length;
    const f = frames[activeFrameIdx];
    const stage = document.getElementById('detailLookbookStage');
    const img = document.getElementById('detailLookbookImg');
    const idxEl = document.getElementById('detailLookbookIdx');
    const capEl = document.getElementById('detailLookbookCap');
    if (stage && img) {
      stage.classList.add('is-switching');
      setTimeout(() => {
        img.src = f.src;
        img.alt = f.caption;
        if (idxEl) idxEl.textContent = `${String(activeFrameIdx + 1).padStart(2, '0')} / ${String(frames.length).padStart(2, '0')}`;
        if (capEl) capEl.textContent = f.caption;
        stage.classList.remove('is-switching');
      }, 150);
    }
    appRoot.querySelectorAll('.detail-thumb-card').forEach((btn) => {
      btn.classList.toggle('is-active', Number(btn.dataset.frameIdx) === activeFrameIdx);
    });
  };

  document.getElementById('detailPrevFrame')?.addEventListener('click', () => setLookFrame(activeFrameIdx - 1));
  document.getElementById('detailNextFrame')?.addEventListener('click', () => setLookFrame(activeFrameIdx + 1));
  document.getElementById('detailExpandFrame')?.addEventListener('click', () => {
    const f = frames[activeFrameIdx];
    if (f) openLightbox(f.src, f.caption);
  });
  document.getElementById('detailLookbookImg')?.addEventListener('click', () => {
    const f = frames[activeFrameIdx];
    if (f) openLightbox(f.src, f.caption);
  });
  appRoot.querySelectorAll('[data-frame-idx]').forEach((btn) => {
    btn.addEventListener('click', () => setLookFrame(Number(btn.dataset.frameIdx)));
  });

  appRoot.querySelectorAll('[data-lightbox-src]').forEach((tile) => {
    tile.addEventListener('click', () => openLightbox(tile.dataset.lightboxSrc, tile.dataset.lightboxCap));
  });

  mount3DScenes({ includeHero: true });
}

function renderLocation() {
  document.title = 'Location & Contact — Luna Park & Resort, Pondicherry';
  appRoot.innerHTML = `
    <section class="page-hero">
      <div class="container">
        <div class="page-hero-grid">
          <div>
            <div class="breadcrumb"><a href="/" data-link>Home</a> <span>/</span> <span>Location</span></div>
            <span class="eyebrow">Near Auroville · Pondicherry</span>
            <h1>Minutes from <em>Auro Beach</em></h1>
            <p class="page-hero-sub">Peaceful, family-friendly sanctuary near Auroville with rental bikes ready for coastal and White Town exploration.</p>
            <div class="page-hero-chips">
              ${t().pageHeaders.location.chips.map((c) => `<span class="page-hero-chip">${c}</span>`).join('')}
            </div>
          </div>
          <div class="page-hero-visual">
            <img src="/assets/real-colonnade.jpg" alt="Colonnade walkway at Luna Park and Resort" loading="eager" />
            <div class="page-hero-visual-cap">
              <span>${t().pageHeaders.location.capLeft}</span>
              <span style="color:var(--brass);">${t().pageHeaders.location.capRight}</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section-sand section-pad">
      <div class="container">
        <div class="detail-grid" style="align-items:start;">
          <div class="map-frame" style="border-color:var(--hairline-light);" aria-label="Stylized map of Luna Park Resort in Pondicherry White Town">
            <svg class="map-svg" viewBox="0 0 480 360" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Map showing White Town, Promenade Beach, and Bay of Bengal">
              <rect width="480" height="360" fill="#141c2e"/>
              <path d="M330 0C320 90 340 180 318 270C308 310 315 340 322 360H480V0H330Z" fill="#0b1120"/>
              <path d="M330 0C320 90 340 180 318 270C308 310 315 340 322 360" stroke="#c9a66b" stroke-opacity="0.35" stroke-width="1.5"/>
              <g stroke="#f7f3eb" stroke-opacity="0.09" stroke-width="1">
                <line x1="40" y1="70" x2="310" y2="70"/>
                <line x1="40" y1="130" x2="310" y2="130"/>
                <line x1="40" y1="190" x2="305" y2="190"/>
                <line x1="40" y1="250" x2="300" y2="250"/>
                <line x1="95" y1="20" x2="95" y2="330"/>
                <line x1="165" y1="20" x2="165" y2="330"/>
                <line x1="235" y1="20" x2="235" y2="330"/>
                <line x1="295" y1="20" x2="285" y2="330" stroke="#c9a66b" stroke-opacity="0.28"/>
              </g>
              <text x="362" y="165" fill="#f7f3eb" fill-opacity="0.4" font-family="Plus Jakarta Sans, sans-serif" font-size="11" letter-spacing="3">BAY OF</text>
              <text x="362" y="182" fill="#f7f3eb" fill-opacity="0.4" font-family="Plus Jakarta Sans, sans-serif" font-size="11" letter-spacing="3">BENGAL</text>
              <text x="64" y="54" fill="#f7f3eb" fill-opacity="0.38" font-family="Plus Jakarta Sans, sans-serif" font-size="10" letter-spacing="2">WHITE TOWN</text>
              <text x="206" y="308" fill="#c9a66b" fill-opacity="0.65" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5" letter-spacing="1.5">PROMENADE</text>
              <circle cx="235" cy="190" r="24" fill="#c9a66b" fill-opacity="0.16"/>
              <circle cx="235" cy="190" r="9" fill="#c9a66b"/>
              <circle cx="235" cy="190" r="3.5" fill="#0b1120"/>
            </svg>
            <div class="map-badge" style="color:var(--ivory);">
              <strong>14 Rue Romain Rolland</strong>
              <span>White Town Heritage Precinct</span>
            </div>
          </div>

          <aside class="summary-card" style="position:static;">
            <span class="eyebrow" style="color: var(--terracotta); opacity: 1;">Getting Here &amp; Contact</span>
            <h2 style="font-family:var(--font-display);font-size:1.85rem;font-weight:500;margin:8px 0 16px;">Auroville &amp; Auro Beach</h2>
            <div class="tariff-lines">
              <div class="tariff-row"><span>Auro Beach</span><strong>Minutes Away</strong></div>
              <div class="tariff-row"><span>Auroville</span><strong>Nearby</strong></div>
              <div class="tariff-row"><span>Rental Bikes</span><strong>On-Site / Nearby</strong></div>
              <div class="tariff-row"><span>Website</span><strong>www.thelunapark.com</strong></div>
            </div>
            <p style="font-size:13.5px;color:var(--ink-muted);line-height:1.6;margin:18px 0 22px;">
              Direct Reservations &amp; Support:<br />
              ${(liveInventory?.siteSettings?.phones || ['9790718207', '7358281898', '7338967338']).map((p) => `<strong><a href="tel:+91${p.replace(/\D/g, '')}">${p}</a></strong>`).join(' · ')}
            </p>
            <div style="display:flex;flex-direction:column;gap:10px;">
              <a href="/stays" data-link class="btn-pill btn-brass" style="width:100%;padding-block:14px;"><span>Book From 11 Rooms</span><span class="btn-arrow" aria-hidden="true">${arrowSvg}</span></a>
              <a href="https://wa.me/91${(liveInventory?.siteSettings?.whatsappPhone || '9790718207').replace(/\D/g, '')}?text=Hello%20Luna%20Park%20%26%20Resort%2C%20I%20would%20like%20directions%20or%20room%20availability." target="_blank" rel="noopener noreferrer" class="btn-pill btn-outline-light" style="width:100%;padding-block:13px;"><span>WhatsApp (${liveInventory?.siteSettings?.whatsappPhone || '9790718207'})</span></a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  `;
}

let deferredInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const btn = document.getElementById('admInstallAppBtn');
  if (btn) btn.hidden = false;
});
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

function renderRoute() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  document.body.classList.toggle('is-admin-route', path === '/admin');
  updateActiveNav(path);

  if (path === '/') {
    renderHome();
  } else if (path === '/stays') {
    renderStays();
  } else if (path.startsWith('/stays/')) {
    renderSuiteDetail(path.replace('/stays/', ''));
  } else if (path === '/experiences') {
    renderExperiences();
  } else if (path === '/dining') {
    renderDining();
  } else if (path === '/gallery') {
    renderGallery();
  } else if (path === '/location') {
    renderLocation();
  } else if (path === '/booking') {
    renderBooking();
  } else if (path === '/booking/status') {
    renderBookingStatus();
  } else if (path === '/admin') {
    renderAdmin();
  } else {
    renderHome();
  }

  initMotionForView();
}

async function renderAdmin() {
  document.title = 'Operations Console — Luna Park & Resort';
  appRoot.innerHTML = `
    <div class="admin-login-wrap" id="adminRoot">
      <div class="summary-card" style="position:static;max-width:420px;width:100%;text-align:center;">
        <p style="margin:0;color:var(--ink-muted);">Checking staff session…</p>
      </div>
    </div>
  `;

  const adminRoot = document.getElementById('adminRoot');
  let authed = false;
  let isStaticFallback = false;
  const isLocalHost =
    location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  try {
    const sRes = await fetch('/api/admin/session');
    const ct = sRes.headers.get('content-type') || '';
    if (ct.includes('application/json')) {
      authed = sRes.ok;
    } else if (isLocalHost) {
      isStaticFallback = true;
      authed = sessionStorage.getItem('luna_demo_admin') === '1';
    }
  } catch {
    if (isLocalHost) {
      isStaticFallback = true;
      authed = sessionStorage.getItem('luna_demo_admin') === '1';
    }
  }

  if (!authed) {
    adminRoot.innerHTML = `
      <form id="adminLoginForm" class="summary-card" style="position:static;max-width:420px;width:100%;">
        <span class="eyebrow" style="color:var(--terracotta);opacity:1;">Luna Park · Operations Console</span>
        <h1 style="font-family:var(--font-display);font-size:2rem;font-weight:500;margin:8px 0 8px;">Front Desk Sign-In</h1>
        <p style="font-size:13px;color:var(--ink-muted);margin:0 0 18px;">Internal staff access for the 11-room Auroville &amp; Auro Beach property.</p>
        <div class="light-field" style="margin-bottom:16px;">
          <label for="adminPassword">Staff Password</label>
          <input type="password" id="adminPassword" placeholder="Enter staff password" required />
        </div>
        <div id="adminLoginErr" style="color:var(--terracotta);font-size:13px;margin-bottom:12px;"></div>
        <button type="submit" class="btn-pill btn-brass" style="width:100%;"><span>Sign In to Console</span></button>
        <div style="margin-top:14px;text-align:center;">
          <a href="/" data-link style="font-size:12px;color:var(--ink-muted);text-decoration:underline;">← Return to Guest Website</a>
        </div>
      </form>
    `;
    document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const pw = document.getElementById('adminPassword').value;
      if (isStaticFallback) {
        if (pw !== 'lunapark2026') {
          document.getElementById('adminLoginErr').textContent = 'Invalid staff password.';
          return;
        }
        sessionStorage.setItem('luna_demo_admin', '1');
        renderAdmin();
        return;
      }
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: pw }),
      });
      if (!res.ok) {
        document.getElementById('adminLoginErr').textContent = 'Invalid staff password.';
        return;
      }
      renderAdmin();
    });
    return;
  }

  let data;
  if (isStaticFallback) {
    data = {
      kpis: { availableToday: 11, totalRooms: 11, activeCheckIns: 1, confirmedBookings: 3, revenue: 23796 },
      rooms: Array.from({ length: 11 }, (_, i) => ({ room_number: 101 + i, status: 'available', rate: 3800 })),
      bookings: [
        { booking_id: 'LP-PDY-8492', guest_name: 'Deeshitha SJ', guest_phone: '9790718207', check_in: '2026-12-16', check_out: '2026-12-18', assigned_rooms: '101', rental_bike: 1, total_amount: 9164, payment_status: 'PAID', booking_status: 'Checked-In', notes: 'Family stay' },
        { booking_id: 'LP-PDY-7315', guest_name: 'Hema Priya', guest_phone: '7358281898', check_in: '2026-12-17', check_out: '2026-12-19', assigned_rooms: '102', rental_bike: 0, total_amount: 8968, payment_status: 'PAID', booking_status: 'Confirmed', notes: 'Poolside preference' },
        { booking_id: 'LP-PDY-6104', guest_name: 'Arjun & Meera', guest_phone: '7338967338', check_in: '2026-12-18', check_out: '2026-12-20', assigned_rooms: '103', rental_bike: 1, total_amount: 10148, payment_status: 'WALK_IN', booking_status: 'Walk-In Block', notes: 'Phone block' },
      ],
      settings: { bikeRate: 500, noticeBanner: 'Boutique Sanctuary: Only 11 Rooms Available Near Auroville & Auro Beach', promos: [{ code: 'WEEKEND10', discountPct: 10, active: true }, { code: 'FAMILYSTAY', discountPct: 15, active: true }] },
    };
  } else {
    const ovRes = await fetch('/api/admin/overview');
    if (!ovRes.ok) {
      adminRoot.innerHTML = '<p>Could not load admin overview.</p>';
      return;
    }
    data = await ovRes.json();
  }

  let activeTab = 'calendar';
  let adminLang = localStorage.getItem('luna_admin_lang') || 'en';
  let calViewMode = 'grid'; // 'grid' | 'list'
  let searchQ = '';
  let statusFilter = 'All';
  let datePreset = 'all'; // 'today' | 'week' | 'month' | 'all'
  let sidebarOpen = false;
  let showHelpDrawer = false;
  let calStart = new Date();
  calStart.setHours(0, 0, 0, 0);
  let selectedBooking = null;
  let blockDraft = null;

  const L = () =>
    adminLang === 'ta'
      ? {
          console: 'லூனா பார்க் · மேலாண்மை',
          help: '? உதவி',
          viewSite: 'இணையதளம் ↗',
          signOut: 'வெளியேறு',
          tabCal: 'இன்றைய முகப்பு & நாட்காட்டி',
          tabClients: 'முன்பதிவு செய்தவர்கள்',
          tabRooms: '11 அறைகள் & கட்டணம்',
          tabWeb: 'இணையதள உள்ளடக்கம் & படங்கள்',
          kpiFree: 'இன்று காலியான அறைகள்',
          kpiStaying: 'தற்போது தங்கியவர்கள்',
          kpiArrivals: 'இன்று வருபவர்கள்',
          kpiRev: 'மொத்த வருமானம் (INR)',
          todayArr: 'இன்று வருபவர்கள்',
          todayOut: 'இன்று செல்பவர்கள்',
          quickAct: 'விரைவு செயல்கள்',
          btnCheckIn: 'உள்நுழைவு செய்',
          btnCheckOut: 'வெளியேற்று & அறை காலி',
          btnAddWalkIn: '+ தொலைபேசி / நேரடி முன்பதிவு',
          btnBlockRoom: 'அறை தேதியை தடுக்க',
          btnChangePrice: 'இன்றைய அறை கட்டணம் மாற்ற',
          free: 'காலி',
          staying: 'தங்கியுள்ளார்',
          blocked: 'தடுக்கப்பட்டது',
          paidOnline: 'ஆன்லைன் கட்டணம்',
          payAtResort: 'நேரடி / தொலைபேசி',
          savePublish: 'சேமி & இணையதளத்தில் வெளியிடு',
        }
      : {
          console: 'LUNA PARK · OPERATIONS CONSOLE',
          help: '? Help',
          viewSite: 'View Live Site ↗',
          signOut: 'Sign Out',
          tabCal: "Today's Desk & Calendar",
          tabClients: 'Booked Clients',
          tabRooms: '11 Rooms & Tariffs',
          tabWeb: 'Website Content & Photos',
          kpiFree: 'Free Rooms Today',
          kpiStaying: 'Guests Staying',
          kpiArrivals: 'Arriving Today',
          kpiRev: 'Direct Revenue (INR)',
          todayArr: 'Arriving Today',
          todayOut: 'Checking Out Today',
          quickAct: 'Quick Actions',
          btnCheckIn: 'Check In Guest',
          btnCheckOut: 'Check Out & Free Room',
          btnAddWalkIn: '+ Add Phone / Walk-In Booking',
          btnBlockRoom: 'Block Room Dates',
          btnChangePrice: "Change Today's Room Price",
          free: 'Free',
          staying: 'Guest Staying',
          blocked: 'Blocked',
          paidOnline: 'Paid Online',
          payAtResort: 'Pay at Resort / Walk-In',
          savePublish: 'Save & Publish to Website',
        };

  const compressImage = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxW = 1280;
          const scale = Math.min(1, maxW / img.width);
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  let settleBooking = null;
  let guestSearchQ = '';
  let payFilter = 'All';
  let knownVersion = Number(data.state_version || 1);

  const reloadAdminData = async (toastMsg = '') => {
    if (isStaticFallback) return;
    try {
      const r = await fetch('/api/admin/overview');
      if (r.ok) {
        data = await r.json();
        knownVersion = Number(data.state_version || knownVersion);
        if (selectedBooking) {
          selectedBooking = data.bookings.find((b) => b.booking_id === selectedBooking.booking_id) || null;
        }
        if (settleBooking) {
          settleBooking = data.bookings.find((b) => b.booking_id === settleBooking.booking_id) || null;
        }
        renderShell();
        if (toastMsg) showToast('Live Sync', toastMsg);
      }
    } catch {}
  };

  let syncTimer = null;
  if (!isStaticFallback) {
    syncTimer = setInterval(async () => {
      if (document.hidden || (window.location.pathname.replace(/\/+$/, '') || '/') !== '/admin') {
        if ((window.location.pathname.replace(/\/+$/, '') || '/') !== '/admin' && syncTimer) {
          clearInterval(syncTimer);
        }
        return;
      }
      try {
        const res = await fetch('/api/sync');
        if (!res.ok) return;
        const s = await res.json();
        if (Number(s.state_version) > knownVersion) {
          const msg = s.latest_booking ? `Updated: ${s.latest_booking.booking_id} (${s.latest_booking.guest_name})` : 'Console data updated.';
          await reloadAdminData(msg);
        }
      } catch {}
    }, 4000);
  }

  const isoDate = (d) => d.toISOString().slice(0, 10);
  const addDays = (d, n) => {
    const copy = new Date(d);
    copy.setDate(copy.getDate() + n);
    return copy;
  };
  const todayIso = isoDate(new Date());
  const weekEndIso = isoDate(addDays(new Date(), 7));
  const monthEndIso = isoDate(addDays(new Date(), 30));

  const renderShell = () => {
    const tAdm = L();
    const days = Array.from({ length: 14 }, (_, i) => addDays(calStart, i));
    const filteredBookings = data.bookings.filter((b) => {
      const matchStatus = statusFilter === 'All' || b.booking_status === statusFilter || b.payment_status === statusFilter;
      const matchPreset =
        datePreset === 'all' ||
        (datePreset === 'today' && b.check_in <= todayIso && b.check_out >= todayIso) ||
        (datePreset === 'week' && b.check_in <= weekEndIso && b.check_out >= todayIso) ||
        (datePreset === 'month' && b.check_in <= monthEndIso && b.check_out >= todayIso);
      const q = searchQ.toLowerCase();
      const matchQ =
        !q ||
        (b.booking_id || '').toLowerCase().includes(q) ||
        (b.guest_name || '').toLowerCase().includes(q) ||
        (b.guest_phone || '').toLowerCase().includes(q);
      return matchStatus && matchPreset && matchQ;
    });

    const arrivingToday = data.bookings.filter((b) => b.check_in === todayIso && b.booking_status === 'Confirmed');
    const checkingOutToday = data.bookings.filter((b) => b.check_out === todayIso && b.booking_status === 'Checked-In');
    const freeTodayCount = data.rooms.filter((r) => r.status === 'available').length;
    const activeStayingCount = data.bookings.filter((b) => b.booking_status === 'Checked-In').length;
    const set = data.settings || {};
    const photos = set.photos || {
      hero: '/assets/real-hero.jpg',
      pool: '/assets/real-pool.jpg',
      dining: '/assets/real-dining-1.jpg',
      room: '/assets/real-room-1.jpg',
      colonnade: '/assets/real-colonnade.jpg',
    };
    const phones = Array.isArray(set.phones) ? set.phones : ['9790718207', '7358281898', '7338967338'];

    appRoot.innerHTML = `
      <div class="admin-shell">
        <header class="admin-topbar">
          <div class="admin-topbar-left">
            <button type="button" id="admMobNavBtn" class="btn-pill btn-outline-dark admin-mobile-nav-btn" style="padding:8px 14px;font-size:12px;">☰</button>
            <span class="admin-badge">${tAdm.console}</span>
            <span class="admin-status-pill">11 Rooms · Auroville</span>
          </div>
          <div class="admin-topbar-right">
            <div class="lang-pill" role="group" aria-label="Admin language">
              <button type="button" class="lang-btn" data-admlang="en" aria-pressed="${adminLang === 'en'}">EN</button>
              <button type="button" class="lang-btn" data-admlang="ta" aria-pressed="${adminLang === 'ta'}">தமிழ்</button>
            </div>
            <button type="button" id="admInstallAppBtn" class="btn-pill btn-outline-dark" style="padding:7px 12px;font-size:12px;" ${deferredInstallPrompt ? '' : 'hidden'}>Install App</button>
            <button type="button" id="admHelpBtn" class="btn-pill btn-outline-dark" style="padding:7px 12px;font-size:12px;">${tAdm.help}</button>
            <button type="button" id="admThemeBtn" class="btn-pill btn-outline-dark" style="padding:7px 12px;font-size:12px;">${currentTheme === 'dark' ? '☀ Light' : '☾ Dark'}</button>
            <a href="/" target="_blank" rel="noopener noreferrer" class="btn-pill btn-outline-dark" style="padding:7px 14px;font-size:12px;">${tAdm.viewSite}</a>
            <button type="button" id="adminLogoutBtn" class="btn-pill btn-brass" style="padding:7px 14px;font-size:12px;">${tAdm.signOut}</button>
          </div>
        </header>

        <div class="admin-body">
          <aside class="admin-sidebar ${sidebarOpen ? 'is-open' : ''}">
            <button type="button" class="admin-nav-btn ${activeTab === 'calendar' ? 'is-active' : ''}" data-atab="calendar"><span>${tAdm.tabCal}</span><span>14D</span></button>
            <button type="button" class="admin-nav-btn ${activeTab === 'bookings' ? 'is-active' : ''}" data-atab="bookings"><span>${tAdm.tabClients}</span><span>${data.bookings.length}</span></button>
            <button type="button" class="admin-nav-btn ${activeTab === 'payments' ? 'is-active' : ''}" data-atab="payments"><span>${adminLang === 'ta' ? 'கட்டணம் & கணக்கு முடிப்பு' : 'Payments & Closing'}</span><span>₹</span></button>
            <button type="button" class="admin-nav-btn ${activeTab === 'rooms' ? 'is-active' : ''}" data-atab="rooms"><span>${tAdm.tabRooms}</span><span>101–111</span></button>
            <button type="button" class="admin-nav-btn ${activeTab === 'website' ? 'is-active' : ''}" data-atab="website"><span>${tAdm.tabWeb}</span><span>✎</span></button>
          </aside>

          <main class="admin-main">
            <div class="admin-kpi-grid">
              <div class="admin-kpi-card"><strong>${freeTodayCount} / ${data.rooms.length}</strong><span>${tAdm.kpiFree}</span></div>
              <div class="admin-kpi-card"><strong>${activeStayingCount}</strong><span>${tAdm.kpiStaying}</span></div>
              <div class="admin-kpi-card"><strong>${arrivingToday.length}</strong><span>${tAdm.kpiArrivals}</span></div>
              <div class="admin-kpi-card"><strong>${formatINR(data.kpis.revenue)}</strong><span>${tAdm.kpiRev}</span></div>
            </div>

            ${
              activeTab === 'calendar'
                ? `
              <div class="today-strip">
                <div class="today-card">
                  <h3>${tAdm.todayArr} (${arrivingToday.length})</h3>
                  ${
                    arrivingToday.length
                      ? arrivingToday
                          .map(
                            (b) => `
                        <div class="today-row">
                          <span><strong>${b.guest_name}</strong> · Rm ${b.assigned_rooms}</span>
                          <button type="button" class="btn-pill btn-brass" style="padding:6px 12px;font-size:11.5px;" data-quick-checkin="${b.booking_id}">${tAdm.btnCheckIn}</button>
                        </div>`
                          )
                          .join('')
                      : `<div style="font-size:13px;color:var(--ink-muted);">No pending arrivals for today (${todayIso}).</div>`
                  }
                </div>
                <div class="today-card">
                  <h3>${tAdm.todayOut} (${checkingOutToday.length})</h3>
                  ${
                    checkingOutToday.length
                      ? checkingOutToday
                          .map(
                            (b) => `
                        <div class="today-row">
                          <span><strong>${b.guest_name}</strong> · Rm ${b.assigned_rooms}</span>
                          <button type="button" class="btn-pill btn-outline-light" style="padding:6px 12px;font-size:11.5px;" data-quick-checkout="${b.booking_id}">${tAdm.btnCheckOut}</button>
                        </div>`
                          )
                          .join('')
                      : `<div style="font-size:13px;color:var(--ink-muted);">No check-outs scheduled for today.</div>`
                  }
                </div>
                <div class="today-card">
                  <h3>${tAdm.quickAct}</h3>
                  <button type="button" id="qaWalkInBtn" class="btn-pill btn-brass adm-btn-lg" style="width:100%;">${tAdm.btnAddWalkIn}</button>
                  <div style="display:flex;flex-wrap:wrap;gap:8px;">
                    <button type="button" id="qaBlockBtn" class="btn-pill btn-outline-light" style="flex:1 1 130px;min-height:44px;font-size:12px;white-space:normal;text-align:center;">${tAdm.btnBlockRoom}</button>
                    <button type="button" id="qaPriceBtn" class="btn-pill btn-outline-light" style="flex:1 1 140px;min-height:44px;font-size:12px;white-space:normal;text-align:center;">${tAdm.btnChangePrice}</button>
                  </div>
                </div>
              </div>

              <div class="summary-card" style="position:static;">
                <div class="pms-toolbar">
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <button type="button" id="calPrev" class="btn-pill btn-outline-light" style="padding:8px 14px;font-size:12px;">&lt; Prev</button>
                    <button type="button" id="calToday" class="btn-pill btn-brass" style="padding:8px 14px;font-size:12px;">Today</button>
                    <button type="button" id="calNext" class="btn-pill btn-outline-light" style="padding:8px 14px;font-size:12px;">Next &gt;</button>
                    <input type="date" id="calJump" value="${isoDate(calStart)}" style="padding:7px 10px;border-radius:999px;border:1px solid var(--hairline-light);font-size:12px;" />
                    <button type="button" id="calToggleMode" class="btn-pill btn-outline-light" style="padding:8px 14px;font-size:12px;">${calViewMode === 'grid' ? 'Mobile List View' : '14-Day Grid View'}</button>
                  </div>
                  <div class="pms-legend">
                    <span><i class="pms-dot" style="background:#14533b;"></i>${tAdm.paidOnline}</span>
                    <span><i class="pms-dot" style="background:#b08946;"></i>${tAdm.staying}</span>
                    <span><i class="pms-dot" style="background:#b55b41;"></i>${tAdm.blocked}</span>
                  </div>
                </div>
                ${
                  calViewMode === 'list'
                    ? `<div style="display:grid;gap:10px;">
                        ${data.rooms
                          .map((room) => {
                            const rNum = String(room.room_number);
                            const activeB = data.bookings.find(
                              (b) => b.booking_status !== 'Cancelled' && String(b.assigned_rooms).split(',').map((s) => s.trim()).includes(rNum) && b.check_in <= todayIso && b.check_out > todayIso
                            );
                            const pill = activeB
                              ? `<span class="adm-pill adm-pill--staying">${tAdm.staying}: ${activeB.guest_name}</span>`
                              : room.status === 'available'
                              ? `<span class="adm-pill adm-pill--free">${tAdm.free}</span>`
                              : `<span class="adm-pill adm-pill--blocked">${tAdm.blocked}</span>`;
                            return `
                              <div class="today-row" style="padding:12px 14px;">
                                <div><strong>Room ${rNum}</strong> · ${formatINR(room.rate)}/night<div style="margin-top:4px;">${pill}</div></div>
                                ${
                                  activeB
                                    ? `<button type="button" class="btn-pill btn-outline-light" style="padding:8px 14px;font-size:12px;" data-open-booking="${activeB.booking_id}">Open</button>`
                                    : `<button type="button" class="btn-pill btn-brass" style="padding:8px 14px;font-size:12px;" data-new-block="${rNum}" data-block-date="${todayIso}">Book / Block</button>`
                                }
                              </div>`;
                          })
                          .join('')}
                      </div>`
                    : `<div class="pms-calendar-wrap">
                        <table class="pms-table">
                          <thead>
                            <tr>
                              <th class="pms-room-col">Rooms 101–111</th>
                              ${days
                                .map((d) => {
                                  const ds = isoDate(d);
                                  const wk = d.getDay() === 0 || d.getDay() === 6;
                                  const lbl = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
                                  return `<th class="${ds === todayIso ? 'is-today' : wk ? 'is-weekend' : ''}">${lbl}</th>`;
                                })
                                .join('')}
                            </tr>
                          </thead>
                          <tbody>
                            ${data.rooms
                              .map((room) => {
                                const rNum = String(room.room_number);
                                const dotCol = room.status === 'available' ? '#14533b' : room.status === 'blocked' ? '#b55b41' : '#6b7280';
                                let cellsHtml = '';
                                for (let i = 0; i < days.length; ) {
                                  const ds = isoDate(days[i]);
                                  const match = data.bookings.find(
                                    (b) =>
                                      b.booking_status !== 'Cancelled' &&
                                      String(b.assigned_rooms).split(',').map((s) => s.trim()).includes(rNum) &&
                                      b.check_in <= ds &&
                                      b.check_out > ds
                                  );
                                  if (match) {
                                    let span = 1;
                                    while (i + span < days.length) {
                                      const nextDs = isoDate(days[i + span]);
                                      if (match.check_in <= nextDs && match.check_out > nextDs) span++;
                                      else break;
                                    }
                                    const cls =
                                      match.booking_status === 'Checked-In'
                                        ? 'pms-bar--checkedin'
                                        : match.payment_status === 'WALK_IN' || match.booking_status === 'Walk-In Block'
                                        ? 'pms-bar--walkin'
                                        : 'pms-bar--paid';
                                    cellsHtml += `<td colspan="${span}"><button type="button" class="pms-bar ${cls}" data-open-booking="${match.booking_id}" title="${match.guest_name} (${match.booking_id})">${match.guest_name} · ${match.booking_id}</button></td>`;
                                    i += span;
                                  } else {
                                    cellsHtml += `<td><button type="button" class="pms-cell-empty" data-new-block="${rNum}" data-block-date="${ds}" title="Block Room ${rNum} on ${ds}">+</button></td>`;
                                    i += 1;
                                  }
                                }
                                return `<tr><td class="pms-room-col"><span class="pms-dot" style="background:${dotCol};"></span>Room ${rNum} <span style="font-weight:400;color:var(--ink-muted);font-size:11px;">(${formatINR(room.rate)})</span></td>${cellsHtml}</tr>`;
                              })
                              .join('')}
                          </tbody>
                        </table>
                      </div>`
                }
              </div>`
                : activeTab === 'bookings'
                ? `
              <div class="summary-card" style="position:static;">
                <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
                  ${[
                    ['today', 'Today'],
                    ['week', 'This Week'],
                    ['month', 'This Month'],
                    ['all', 'All Bookings'],
                  ]
                    .map(
                      ([k, lbl]) =>
                        `<button type="button" class="btn-pill ${datePreset === k ? 'btn-brass' : 'btn-outline-light'}" style="padding:8px 16px;font-size:12.5px;" data-preset="${k}">${lbl}</button>`
                    )
                    .join('')}
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center;margin-bottom:18px;">
                  <div style="display:flex;flex-wrap:wrap;gap:10px;flex:1;">
                    <input type="search" id="admSearch" value="${searchQ}" placeholder="Search Booking ID, Guest Name, or Phone…" style="padding:12px 14px;border-radius:12px;border:1px solid var(--hairline-light);min-width:220px;flex:1;" />
                    <select id="admFilter" style="padding:12px 14px;border-radius:12px;border:1px solid var(--hairline-light);">
                      ${['All', 'Confirmed', 'Checked-In', 'Walk-In Block', 'Cancelled'].map((s) => `<option value="${s}" ${statusFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                  </div>
                  <button type="button" id="admExportCsv" class="btn-pill btn-brass adm-btn-lg">Download Excel / CSV List</button>
                </div>
                <div style="display:grid;gap:12px;">
                  ${filteredBookings
                    .map((b) => {
                      const payBadge =
                        b.payment_status === 'PAID'
                          ? `<span class="adm-pill adm-pill--free">${tAdm.paidOnline}</span>`
                          : `<span class="adm-pill adm-pill--blocked">${tAdm.payAtResort}</span>`;
                      const waConfirm = encodeURIComponent(
                        `Hello ${b.guest_name}, your Luna Park & Resort booking ${b.booking_id} is confirmed! Check-In: ${b.check_in}, Check-Out: ${b.check_out}, Room(s): ${b.assigned_rooms}. Near Auroville & Auro Beach.`
                      );
                      return `
                    <div style="padding:16px;border:1px solid var(--hairline-light);border-radius:14px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;align-items:center;">
                      <div>
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                          <strong style="font-size:15.5px;">${b.booking_id} · ${b.guest_name}</strong>
                          ${payBadge}
                          <span class="adm-pill adm-pill--staying">${b.booking_status}</span>
                        </div>
                        <div style="font-size:13px;color:var(--ink-muted);margin-top:6px;">${b.check_in} → ${b.check_out} · Room(s): ${b.assigned_rooms} · ${b.rental_bike ? 'Rental Bike' : 'No Bike'} · <strong>${formatINR(b.total_amount)}</strong></div>
                      </div>
                      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                        <a href="tel:${b.guest_phone}" class="btn-pill btn-outline-light" style="padding:9px 14px;font-size:12px;">Call</a>
                        <a href="https://wa.me/91${String(b.guest_phone).replace(/\D/g, '')}?text=${waConfirm}" target="_blank" rel="noopener noreferrer" class="btn-pill btn-outline-light" style="padding:9px 14px;font-size:12px;">WhatsApp Resend</a>
                        <button type="button" class="btn-pill btn-brass" style="padding:9px 14px;font-size:12px;" data-open-booking="${b.booking_id}">Manage</button>
                      </div>
                    </div>`;
                    })
                    .join('')}
                </div>
              </div>`
                : activeTab === 'rooms'
                ? `
              <div class="summary-card" style="position:static;">
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:18px;">
                  <h2 style="font-family:var(--font-display);font-size:1.7rem;margin:0;">11-Room Inventory (Rooms 101–111)</h2>
                  <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                    <input type="number" id="bulkRoomRateInput" value="${data.rooms[0]?.rate || 3800}" style="width:130px;padding:10px 12px;border-radius:10px;border:1px solid var(--hairline-light);" />
                    <button type="button" id="bulkRoomRateBtn" class="btn-pill btn-brass adm-btn-lg">Set Price for All 11 Rooms</button>
                  </div>
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px;">
                  ${data.rooms
                    .map((r) => {
                      const st = String(r.status || 'available').toLowerCase();
                      const pillCls = st === 'available' ? 'adm-pill--free' : st === 'sold_out' ? 'adm-pill--soldout' : 'adm-pill--blocked';
                      const pillTxt = st === 'available' ? tAdm.free : st === 'sold_out' ? (adminLang === 'ta' ? 'விற்பனையானது' : 'Sold Out') : tAdm.blocked;
                      const opts = [
                        ['available', 'Free (Available Online)'],
                        ['blocked', 'Blocked / Maintenance'],
                        ['sold_out', 'Sold Out'],
                      ];
                      const activeOpt = opts.find(([v]) => v === st) || opts[0];
                      return `
                    <div style="padding:14px;border:1px solid var(--hairline-light);border-radius:14px;">
                      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                        <strong>Room ${r.room_number}</strong>
                        <span class="adm-pill ${pillCls}">${pillTxt}</span>
                      </div>
                      <div class="adm-select-wrap" data-rselect-wrap="${r.room_number}">
                        <input type="hidden" data-rstatus="${r.room_number}" value="${st}" />
                        <button type="button" class="adm-select-trigger" data-rselect-btn="${r.room_number}" aria-haspopup="listbox" aria-expanded="false">
                          <span style="display:inline-flex;align-items:center;gap:8px;min-width:0;">
                            <span class="adm-select-dot is-${st}" data-rselect-dot="${r.room_number}"></span>
                            <span data-rselect-label="${r.room_number}" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${activeOpt[1]}</span>
                          </span>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" style="flex-shrink:0;opacity:0.7;"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                        </button>
                        <div class="adm-select-menu" role="listbox">
                          ${opts
                            .map(
                              ([val, lbl]) => `
                            <button type="button" class="adm-select-opt ${val === st ? 'is-selected' : ''}" data-rselect-opt="${r.room_number}" data-val="${val}" data-lbl="${lbl}">
                              <span style="display:inline-flex;align-items:center;gap:8px;">
                                <span class="adm-select-dot is-${val}"></span>
                                <span>${lbl}</span>
                              </span>
                              ${val === st ? '<span style="color:var(--brass);font-size:12px;">✓</span>' : ''}
                            </button>`
                            )
                            .join('')}
                        </div>
                      </div>
                      <div style="display:flex;gap:6px;">
                        <input type="number" data-rrate="${r.room_number}" value="${r.rate}" style="width:100%;padding:10px;border-radius:10px;border:1px solid var(--hairline-light);" />
                        <button type="button" data-rsave="${r.room_number}" class="btn-pill btn-brass" style="padding:10px 14px;font-size:12.5px;">Save</button>
                      </div>
                    </div>`;
                    })
                    .join('')}
                </div>
              </div>`
                : activeTab === 'payments'
                ? `
              <div class="summary-card" style="position:static;">
                <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:18px;">
                  <h2 style="font-family:var(--font-display);font-size:1.7rem;margin:0;">Payments &amp; Revenue Ledger</h2>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <select id="payMethodFilter" style="padding:10px 14px;border-radius:10px;border:1px solid var(--hairline-light);">
                      ${['All', 'Cashfree', 'UPI', 'Cash', 'Card'].map((m) => `<option value="${m}" ${payFilter === m ? 'selected' : ''}>${m}</option>`).join('')}
                    </select>
                    <button type="button" id="payExportCsv" class="btn-pill btn-brass">Export Ledger CSV</button>
                  </div>
                </div>
                <div class="admin-kpi-grid" style="margin-bottom:20px;">
                  <div class="admin-kpi-card"><strong>${formatINR(data.kpis.billedTotal || 0)}</strong><span>Total Billed</span></div>
                  <div class="admin-kpi-card"><strong>${formatINR(data.kpis.collectedOnline || 0)}</strong><span>Collected Online (Cashfree)</span></div>
                  <div class="admin-kpi-card"><strong>${formatINR(data.kpis.collectedDesk || 0)}</strong><span>Collected at Desk (UPI/Cash)</span></div>
                  <div class="admin-kpi-card"><strong>${formatINR(data.kpis.pendingDue || 0)}</strong><span>Pending Balance Due</span></div>
                </div>
                <div style="display:grid;gap:10px;">
                  ${(data.payments || [])
                    .filter((p) => payFilter === 'All' || p.method === payFilter)
                    .map(
                      (p) => `
                    <div class="today-row" style="padding:12px 14px;">
                      <div><strong>${p.booking_id}</strong> · ${p.type} · <span class="adm-pill adm-pill--free">${p.method}</span><div style="font-size:12px;color:var(--ink-muted);margin-top:3px;">Ref: ${p.reference_id || p.id} · ${String(p.recorded_at || '').slice(0, 16).replace('T', ' ')}</div></div>
                      <strong style="font-size:15px;">${formatINR(p.amount)}</strong>
                    </div>`
                    )
                    .join('')}
                </div>
              </div>`
                : `
              <div class="summary-card" style="position:static;">
                <h2 style="font-family:var(--font-display);font-size:1.8rem;margin:0 0 6px;">Website Content &amp; Photos (No-Code Control)</h2>
                <p style="font-size:13.5px;color:var(--ink-muted);margin:0 0 20px;">Changes saved here publish directly to the live Luna Park &amp; Resort website via Cloudflare D1.</p>

                <div class="web-editor-grid" style="margin-bottom:22px;">
                  <div class="light-field"><label>Hero Headline (HTML allowed)</label><input type="text" id="weHeroTitle" value="${String(set.heroTitle || 'Where Peace Meets <em>Comfort</em>').replace(/"/g, '&quot;')}" /></div>
                  <div class="light-field"><label>Hero Subheadline</label><input type="text" id="weHeroSub" value="${String(set.heroSub || '').replace(/"/g, '&quot;')}" /></div>
                  <div class="light-field"><label>Check-In Time</label><input type="text" id="weCheckIn" value="${set.checkInTime || '2:00 PM'}" /></div>
                  <div class="light-field"><label>Check-Out Time</label><input type="text" id="weCheckOut" value="${set.checkOutTime || '11:00 AM'}" /></div>
                  <div class="light-field"><label>Rental Bike Daily Rate (INR)</label><input type="number" id="admBikeRate" value="${set.bikeRate || 500}" /></div>
                  <div class="light-field"><label>GST % (Toggle Enabled)</label>
                    <div style="display:flex;gap:8px;align-items:center;">
                      <input type="checkbox" id="weGstEnabled" ${set.gstEnabled !== false ? 'checked' : ''} style="width:20px;height:20px;" />
                      <input type="number" id="weGstRate" value="${set.gstRate ?? 18}" style="width:90px;" />
                    </div>
                  </div>
                </div>

                <div class="web-editor-grid" style="margin-bottom:22px;">
                  <div class="light-field"><label>Phone 1</label><input type="tel" id="wePhone1" value="${phones[0] || '9790718207'}" /></div>
                  <div class="light-field"><label>Phone 2</label><input type="tel" id="wePhone2" value="${phones[1] || '7358281898'}" /></div>
                  <div class="light-field"><label>Phone 3</label><input type="tel" id="wePhone3" value="${phones[2] || '7338967338'}" /></div>
                  <div class="light-field"><label>Primary WhatsApp Receiver</label>
                    <select id="weWaPhone">
                      ${phones.map((p) => `<option value="${p}" ${set.whatsappPhone === p ? 'selected' : ''}>${p}</option>`).join('')}
                    </select>
                  </div>
                </div>

                <div class="web-editor-grid" style="margin-bottom:22px;">
                  <div class="light-field"><label>Outdoor Dining Note</label><textarea id="weDiningNote" rows="2">${set.diningNote || ''}</textarea></div>
                  <div class="light-field"><label>Rental Bike Note</label><textarea id="weBikeNote" rows="2">${set.bikeNote || ''}</textarea></div>
                  <div class="light-field"><label>Room Description</label><textarea id="weRoomDesc" rows="2">${set.roomDescription || ''}</textarea></div>
                </div>

                <h3 style="font-family:var(--font-display);font-size:1.45rem;margin:0 0 12px;">Photo &amp; Gallery Manager (Upload or Paste URL)</h3>
                <div class="web-editor-grid" style="margin-bottom:22px;">
                  ${[
                    ['hero', 'Hero Banner Photo'],
                    ['pool', 'Swimming Pool Photo'],
                    ['dining', 'Outdoor Dining Photo'],
                    ['room', 'Vintage Room Photo'],
                  ]
                    .map(
                      ([key, label]) => `
                    <div class="photo-editor-card">
                      <strong style="font-size:13px;">${label}</strong>
                      <img src="${photos[key] || '/assets/real-hero.jpg'}" id="prev_${key}" alt="${label}" />
                      <input type="text" id="url_${key}" value="${photos[key] || ''}" placeholder="Paste image URL" style="padding:8px 10px;border-radius:8px;border:1px solid var(--hairline-light);font-size:12px;" />
                      <input type="file" accept="image/*" data-upload-photo="${key}" style="font-size:12px;" />
                    </div>`
                    )
                    .join('')}
                </div>

                <div class="light-field" style="margin-bottom:18px;">
                  <label>Active Promo Codes</label>
                  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
                    ${(set.promos || [])
                      .map(
                        (p, idx) => `
                      <span class="page-hero-chip" style="color:var(--ink);border-color:var(--hairline-light);background:var(--sandstone);">
                        ${p.code} (${p.discountPct}%)
                        <button type="button" data-del-promo="${idx}" style="border:none;background:transparent;cursor:pointer;color:var(--terracotta);font-weight:700;">×</button>
                      </span>`
                      )
                      .join('')}
                  </div>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <input type="text" id="newPromoCode" placeholder="Code (e.g. AURO15)" style="padding:10px 12px;border-radius:10px;border:1px solid var(--hairline-light);" />
                    <input type="number" id="newPromoPct" placeholder="% Off" value="10" style="width:90px;padding:10px 12px;border-radius:10px;border:1px solid var(--hairline-light);" />
                    <button type="button" id="addPromoBtn" class="btn-pill btn-outline-light" style="padding:10px 16px;font-size:12.5px;">Add Promo</button>
                  </div>
                </div>

                <div style="padding:16px;border:1px solid var(--hairline-light);border-radius:14px;margin-bottom:18px;background:rgba(200,157,92,0.06);">
                  <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
                    <div>
                      <strong style="display:block;font-size:14px;">Email Notifications (Resend)</strong>
                      <span style="font-size:12.5px;color:var(--ink-muted);">Send a live test email to verify your Resend API key &amp; sender configuration.</span>
                    </div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
                      <input type="email" id="admTestEmailTo" placeholder="Recipient email (optional)" style="padding:10px 12px;border-radius:10px;border:1px solid var(--hairline-light);min-width:220px;" />
                      <button type="button" id="admTestEmailBtn" class="btn-pill btn-outline-light" style="padding:10px 16px;font-size:12.5px;">Send Test Email (Resend)</button>
                    </div>
                  </div>
                </div>

                <button type="button" id="admSaveSettings" class="btn-pill btn-brass adm-btn-lg" style="width:100%;">${tAdm.savePublish}</button>
              </div>`
            }
          </main>
        </div>

        <footer class="admin-footer">Luna Park &amp; Resort · Internal Front-Desk Console · v2.0</footer>
      </div>

      ${
        showHelpDrawer
          ? `
        <div class="admin-drawer-backdrop" id="admHelpBg">
          <div class="admin-drawer-panel">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
              <h3 style="font-family:var(--font-display);font-size:1.6rem;margin:0;">Reception Guide &amp; Support</h3>
              <button type="button" id="closeHelpBtn" class="btn-pill btn-outline-light" style="padding:6px 12px;">✕</button>
            </div>
            <div style="display:grid;gap:14px;font-size:14px;line-height:1.6;">
              <div style="padding:14px;border:1px solid var(--hairline-light);border-radius:12px;">
                <strong>1. Record a Phone / Walk-In Booking</strong><br/>
                Click <em>+ Add Phone / Walk-In Booking</em> (or tap any empty date cell in the Calendar), enter guest name, phone, and dates, then tap <strong>Confirm Room Block</strong>. Online availability updates automatically.
              </div>
              <div style="padding:14px;border:1px solid var(--hairline-light);border-radius:12px;">
                <strong>2. Block Rooms or Change Prices</strong><br/>
                Open <em>11 Rooms &amp; Tariffs</em> to change all 11 room prices at once, or mark a specific room (101–111) as <strong>Blocked</strong>.
              </div>
              <div style="padding:14px;border:1px solid var(--hairline-light);border-radius:12px;">
                <strong>3. Update Website Photos &amp; Text</strong><br/>
                Open <em>Website Content &amp; Photos</em>, edit headlines, phone numbers, or upload a new photo, and tap <strong>Save &amp; Publish to Website</strong>.
              </div>
              <a href="https://wa.me/919790718207?text=Hello%20Support%2C%20I%20need%20help%20with%20the%20Luna%20Park%20Admin%20Console." target="_blank" rel="noopener noreferrer" class="btn-pill btn-brass adm-btn-lg" style="width:100%;">Message Developer Support</a>
            </div>
          </div>
        </div>`
          : ''
      }

      ${
        selectedBooking
          ? `
        <div class="admin-drawer-backdrop" id="admDrawerBg">
          <div class="admin-drawer-panel">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
              <h3 style="font-family:var(--font-display);font-size:1.6rem;margin:0;">${selectedBooking.booking_id}</h3>
              <button type="button" id="closeDrawerBtn" class="btn-pill btn-outline-light" style="padding:6px 12px;">✕</button>
            </div>
            <p style="margin:0 0 6px;font-size:14px;"><strong>${selectedBooking.guest_name}</strong> · ${selectedBooking.guest_phone}</p>
            <p style="margin:0 0 14px;font-size:13px;color:var(--ink-muted);">${selectedBooking.check_in} → ${selectedBooking.check_out} · Room ${selectedBooking.assigned_rooms}</p>
            <div style="padding:12px;border-radius:12px;border:1px solid var(--hairline-light);margin-bottom:14px;font-size:13px;">
              <div>Total Bill: <strong>${formatINR(selectedBooking.total_amount)}</strong> · Paid: <strong>${formatINR(selectedBooking.amount_paid || 0)}</strong></div>
              <div style="margin-top:4px;">Balance Due: <strong style="color:var(--terracotta);">${formatINR(selectedBooking.balance_due ?? 0)}</strong> (${selectedBooking.payment_status})</div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">
              <button type="button" id="drwCheckInBtn" class="btn-pill btn-outline-light" style="padding:9px 10px;font-size:12px;">Check In Guest</button>
              <button type="button" id="drwSettleBtn" class="btn-pill btn-brass" style="padding:9px 10px;font-size:12px;">Settle &amp; Close</button>
            </div>

            <div style="padding:12px;border:1px solid var(--hairline-light);border-radius:12px;margin-bottom:14px;">
              <strong style="font-size:12px;display:block;margin-bottom:8px;">Check-In ID &amp; Extra Charges / Payment</strong>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:8px;">
                <input type="text" id="drwIdType" placeholder="ID (e.g. Aadhaar)" style="padding:7px 9px;border-radius:8px;border:1px solid var(--hairline-light);font-size:12px;" />
                <input type="text" id="drwIdNum" placeholder="ID Number" style="padding:7px 9px;border-radius:8px;border:1px solid var(--hairline-light);font-size:12px;" />
              </div>
              <div style="display:flex;gap:6px;margin-bottom:8px;">
                <input type="number" id="drwExtraAmt" placeholder="+ Charge (₹)" style="width:110px;padding:7px 9px;border-radius:8px;border:1px solid var(--hairline-light);font-size:12px;" />
                <input type="text" id="drwExtraNote" placeholder="Dining / Bike note" style="flex:1;padding:7px 9px;border-radius:8px;border:1px solid var(--hairline-light);font-size:12px;" />
                <button type="button" id="drwAddChargeBtn" class="btn-pill btn-outline-light" style="padding:6px 10px;font-size:11.5px;">+ Add</button>
              </div>
              <div style="display:flex;gap:6px;">
                <input type="number" id="drwPayAmt" placeholder="Pay Amt (₹)" style="width:110px;padding:7px 9px;border-radius:8px;border:1px solid var(--hairline-light);font-size:12px;" />
                <select id="drwPayMethod" style="flex:1;padding:7px 9px;border-radius:8px;border:1px solid var(--hairline-light);font-size:12px;">
                  <option value="UPI">UPI</option><option value="Cash">Cash</option><option value="Card">Card</option>
                </select>
                <button type="button" id="drwRecordPayBtn" class="btn-pill btn-outline-light" style="padding:6px 10px;font-size:11.5px;">Record</button>
              </div>
            </div>

            <div class="light-field" style="margin-bottom:10px;">
              <label>Booking Status</label>
              <select id="drwStatus">
                ${['Confirmed', 'Checked-In', 'CLOSED', 'Walk-In Block', 'Cancelled'].map((s) => `<option value="${s}" ${selectedBooking.booking_status === s ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </div>
            <div class="light-field" style="margin-bottom:10px;">
              <label>Assigned Room(s)</label>
              <input type="text" id="drwRooms" value="${selectedBooking.assigned_rooms}" />
            </div>
            <div class="light-field" style="margin-bottom:12px;">
              <label>Front-Desk Notes</label>
              <textarea id="drwNotes" rows="2">${selectedBooking.notes || ''}</textarea>
            </div>
            <button type="button" id="saveDrawerBtn" class="btn-pill btn-brass adm-btn-lg" style="width:100%;margin-bottom:10px;">Save Changes</button>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              <a href="https://wa.me/91${String(selectedBooking.guest_phone).replace(/\D/g, '')}?text=${encodeURIComponent(`Hello ${selectedBooking.guest_name}, your Luna Park & Resort booking ${selectedBooking.booking_id} (Room ${selectedBooking.assigned_rooms}) is confirmed!`)}" target="_blank" rel="noopener noreferrer" class="btn-pill btn-outline-light" style="flex:1;padding:7px 10px;font-size:11.5px;text-align:center;">WhatsApp Guest</a>
              <a href="sms:+91${String(selectedBooking.guest_phone).replace(/\D/g, '')}?body=${encodeURIComponent(`Luna Park & Resort: Booking ${selectedBooking.booking_id} Room ${selectedBooking.assigned_rooms} confirmed.`)}" class="btn-pill btn-outline-light" style="flex:1;padding:7px 10px;font-size:11.5px;text-align:center;">SMS Guest</a>
            </div>
          </div>
        </div>`
          : ''
      }

      ${
        settleBooking
          ? `
        <div class="admin-drawer-backdrop" id="admSettleBg">
          <div class="admin-drawer-panel">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
              <h3 style="font-family:var(--font-display);font-size:1.6rem;margin:0;">Settle &amp; Close ${settleBooking.booking_id}</h3>
              <button type="button" id="closeSettleBtn" class="btn-pill btn-outline-light" style="padding:6px 12px;">✕</button>
            </div>
            <div style="padding:14px;border:1px solid var(--hairline-light);border-radius:12px;margin-bottom:14px;font-size:13.5px;display:grid;gap:6px;">
              <div style="display:flex;justify-content:space-between;"><span>Guest</span><strong>${settleBooking.guest_name} (Room ${settleBooking.assigned_rooms})</strong></div>
              <div style="display:flex;justify-content:space-between;"><span>Base + Add-Ons</span><span>${formatINR((Number(settleBooking.total_amount) || 0) - (Number(settleBooking.extra_charges) || 0))}</span></div>
              <div style="display:flex;justify-content:space-between;"><span>Extra Charges</span><span>${formatINR(settleBooking.extra_charges || 0)}</span></div>
              <div style="display:flex;justify-content:space-between;border-top:1px solid var(--hairline-light);padding-top:6px;"><strong>Total Bill</strong><strong>${formatINR(settleBooking.total_amount)}</strong></div>
              <div style="display:flex;justify-content:space-between;"><span>Amount Paid</span><span>${formatINR(settleBooking.amount_paid || 0)}</span></div>
              <div style="display:flex;justify-content:space-between;color:var(--terracotta);"><strong>Balance Due</strong><strong>${formatINR(settleBooking.balance_due ?? 0)}</strong></div>
            </div>
            <form id="settleCloseForm" style="display:grid;gap:12px;">
              <div class="light-field"><label>Final Settlement Amount (₹)</label><input type="number" id="stlAmt" value="${settleBooking.balance_due ?? 0}" min="0" /></div>
              <div class="light-field"><label>Settlement Method</label>
                <select id="stlMethod"><option value="UPI">UPI</option><option value="Cash">Cash</option><option value="Card">Card</option></select>
              </div>
              <label style="display:flex;align-items:center;gap:8px;font-size:13.5px;cursor:pointer;">
                <input type="checkbox" id="stlBikeRet" checked style="width:18px;height:18px;" />
                <span>Room Key &amp; Rental Bike Returned</span>
              </label>
              <div class="light-field"><label>Closing Note</label><input type="text" id="stlNote" placeholder="Settled cleanly at front desk" /></div>
              <button type="submit" class="btn-pill btn-brass adm-btn-lg" style="width:100%;">Confirm Settle &amp; Close Booking</button>
            </form>
          </div>
        </div>`
          : ''
      }

      ${
        blockDraft
          ? `
        <div class="admin-drawer-backdrop" id="admBlockBg">
          <div class="admin-drawer-panel">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
              <h3 style="font-family:var(--font-display);font-size:1.6rem;margin:0;">Block / Reserve Room ${blockDraft.room}</h3>
              <button type="button" id="closeBlockBtn" class="btn-pill btn-outline-light" style="padding:6px 12px;">✕</button>
            </div>
            <form id="calBlockForm" style="display:grid;gap:12px;">
              <div class="light-field"><label>Guest / Walk-In Name</label><input type="text" id="blkName" required placeholder="Walk-In Guest" /></div>
              <div class="light-field"><label>Phone</label><input type="tel" id="blkPhone" required value="9790718207" /></div>
              <div class="light-field"><label>Check-In</label><input type="date" id="blkIn" value="${blockDraft.checkIn}" required /></div>
              <div class="light-field"><label>Check-Out</label><input type="date" id="blkOut" value="${blockDraft.checkOut}" required /></div>
              <div class="light-field"><label>Room #</label><input type="text" id="blkRoom" value="${blockDraft.room}" required /></div>
              <button type="submit" class="btn-pill btn-brass adm-btn-lg" style="width:100%;">Confirm Room Block</button>
            </form>
          </div>
        </div>`
          : ''
      }
    `;

    appRoot.querySelectorAll('[data-admlang]').forEach((btn) =>
      btn.addEventListener('click', () => {
        adminLang = btn.dataset.admlang;
        localStorage.setItem('luna_admin_lang', adminLang);
        renderShell();
      })
    );
    appRoot.querySelectorAll('[data-atab]').forEach((btn) =>
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.atab;
        sidebarOpen = false;
        renderShell();
      })
    );
    document.getElementById('admMobNavBtn')?.addEventListener('click', () => { sidebarOpen = !sidebarOpen; renderShell(); });
    document.getElementById('admInstallAppBtn')?.addEventListener('click', async () => {
      if (!deferredInstallPrompt) return;
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      renderShell();
    });
    document.getElementById('admHelpBtn')?.addEventListener('click', () => { showHelpDrawer = true; renderShell(); });
    document.getElementById('closeHelpBtn')?.addEventListener('click', () => { showHelpDrawer = false; renderShell(); });
    document.getElementById('admThemeBtn')?.addEventListener('click', () => { applyTheme(currentTheme === 'dark' ? 'light' : 'dark'); renderShell(); });
    document.getElementById('adminLogoutBtn')?.addEventListener('click', async () => {
      sessionStorage.removeItem('luna_demo_admin');
      try { await fetch('/api/admin/logout', { method: 'POST' }); } catch {}
      renderAdmin();
    });
    document.getElementById('qaWalkInBtn')?.addEventListener('click', () => {
      blockDraft = { room: '101', checkIn: todayIso, checkOut: isoDate(addDays(new Date(), 1)) };
      renderShell();
    });
    document.getElementById('qaBlockBtn')?.addEventListener('click', () => {
      blockDraft = { room: '104', checkIn: todayIso, checkOut: isoDate(addDays(new Date(), 1)) };
      renderShell();
    });
    document.getElementById('qaPriceBtn')?.addEventListener('click', () => { activeTab = 'rooms'; renderShell(); });
    appRoot.querySelectorAll('[data-quick-checkin]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const b = data.bookings.find((x) => x.booking_id === btn.dataset.quickCheckin);
        if (!b) return;
        b.booking_status = 'Checked-In';
        if (!isStaticFallback) {
          await fetch('/api/admin/bookings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ booking_id: b.booking_id, booking_status: 'Checked-In' }) });
        }
        showToast('Checked In', `${b.guest_name} is now Checked-In.`);
        renderShell();
      })
    );
    appRoot.querySelectorAll('[data-quick-checkout]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const b = data.bookings.find((x) => x.booking_id === btn.dataset.quickCheckout);
        if (!b) return;
        b.booking_status = 'Checked-Out';
        if (!isStaticFallback) {
          await fetch('/api/admin/bookings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ booking_id: b.booking_id, booking_status: 'Checked-Out' }) });
        }
        showToast('Checked Out', `Room ${b.assigned_rooms} is now free.`);
        renderShell();
      })
    );
    document.getElementById('calPrev')?.addEventListener('click', () => { calStart = addDays(calStart, -7); renderShell(); });
    document.getElementById('calNext')?.addEventListener('click', () => { calStart = addDays(calStart, 7); renderShell(); });
    document.getElementById('calToday')?.addEventListener('click', () => { calStart = new Date(); calStart.setHours(0, 0, 0, 0); renderShell(); });
    document.getElementById('calToggleMode')?.addEventListener('click', () => { calViewMode = calViewMode === 'grid' ? 'list' : 'grid'; renderShell(); });
    document.getElementById('calJump')?.addEventListener('change', (e) => {
      if (e.target.value) { calStart = new Date(`${e.target.value}T00:00:00`); renderShell(); }
    });
    appRoot.querySelectorAll('[data-open-booking]').forEach((btn) =>
      btn.addEventListener('click', () => {
        selectedBooking = data.bookings.find((b) => b.booking_id === btn.dataset.openBooking) || null;
        renderShell();
      })
    );
    appRoot.querySelectorAll('[data-new-block]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const dIn = btn.dataset.blockDate;
        const dOut = isoDate(addDays(new Date(`${dIn}T00:00:00`), 1));
        blockDraft = { room: btn.dataset.newBlock, checkIn: dIn, checkOut: dOut };
        renderShell();
      })
    );
    document.getElementById('closeDrawerBtn')?.addEventListener('click', () => { selectedBooking = null; renderShell(); });
    document.getElementById('saveDrawerBtn')?.addEventListener('click', async () => {
      const nextStatus = document.getElementById('drwStatus').value;
      if (nextStatus === 'Cancelled' && !(await showConfirmDialog({
        title: 'Cancel Booking?',
        message: `Cancel booking ${selectedBooking.booking_id} for ${selectedBooking.guest_name}? This will free the assigned room(s) online.`,
        confirmLabel: 'Yes, Cancel Booking',
      }))) {
        return;
      }
      const patch = {
        booking_id: selectedBooking.booking_id,
        booking_status: nextStatus,
        assigned_rooms: document.getElementById('drwRooms').value,
        notes: document.getElementById('drwNotes').value,
      };
      Object.assign(selectedBooking, patch);
      if (!isStaticFallback) {
        await fetch('/api/admin/bookings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
      }
      selectedBooking = null;
      showToast('Booking Updated', `${patch.booking_id} saved.`);
      renderShell();
    });
    document.getElementById('closeBlockBtn')?.addEventListener('click', () => { blockDraft = null; renderShell(); });
    document.getElementById('calBlockForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        guest_name: document.getElementById('blkName').value,
        guest_phone: document.getElementById('blkPhone').value,
        check_in: document.getElementById('blkIn').value,
        check_out: document.getElementById('blkOut').value,
        assigned_rooms: document.getElementById('blkRoom').value,
      };
      if (!isStaticFallback) {
        const res = await fetch('/api/admin/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
        if (res.ok) { const r = await res.json(); data.bookings.unshift(r.booking); }
      } else {
        data.bookings.unshift({ booking_id: `LP-PDY-${Math.floor(1000 + Math.random() * 9000)}`, ...payload, total_amount: 3800, payment_status: 'WALK_IN', booking_status: 'Walk-In Block', rental_bike: 0 });
      }
      blockDraft = null;
      showToast('Room Blocked', `Room ${payload.assigned_rooms} blocked.`);
      renderShell();
    });
    appRoot.querySelectorAll('[data-preset]').forEach((btn) =>
      btn.addEventListener('click', () => { datePreset = btn.dataset.preset; renderShell(); })
    );
    document.getElementById('admSearch')?.addEventListener('input', (e) => {
      searchQ = e.target.value;
      const pos = e.target.selectionStart;
      renderShell();
      const el = document.getElementById('admSearch');
      if (el) {
        el.focus();
        if (typeof pos === 'number') el.setSelectionRange(pos, pos);
      }
    });
    document.getElementById('admFilter')?.addEventListener('change', (e) => { statusFilter = e.target.value; renderShell(); });
    document.getElementById('admExportCsv')?.addEventListener('click', () => {
      const rows = [['Booking ID', 'Guest', 'Phone', 'Check-In', 'Check-Out', 'Rooms', 'Total INR', 'Payment', 'Status'], ...filteredBookings.map((b) => [b.booking_id, b.guest_name, b.guest_phone, b.check_in, b.check_out, b.assigned_rooms, b.total_amount, b.payment_status, b.booking_status])];
      const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      a.download = 'luna-park-bookings.csv';
      a.click();
    });
    document.getElementById('bulkRoomRateBtn')?.addEventListener('click', async () => {
      const rate = Math.max(500, Number(document.getElementById('bulkRoomRateInput').value) || 3800);
      if (!(await showConfirmDialog({
        title: 'Update All 11 Rooms?',
        message: `Set nightly price to ${formatINR(rate)} for all 11 rooms (101–111)?`,
        confirmLabel: 'Apply to All 11 Rooms',
      }))) return;
      data.rooms.forEach((r) => { r.rate = rate; });
      if (!isStaticFallback) {
        await fetch('/api/admin/rooms/bulk-rate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rate }) });
      }
      await syncLiveInventory();
      showToast('All 11 Rooms Updated', `Nightly tariff set to ${formatINR(rate)}.`);
      renderShell();
    });
    appRoot.querySelectorAll('[data-rselect-btn]').forEach((btn) =>
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const num = btn.dataset.rselectBtn;
        const wrap = appRoot.querySelector(`[data-rselect-wrap="${num}"]`);
        const wasOpen = wrap?.classList.contains('is-open');
        appRoot.querySelectorAll('.adm-select-wrap.is-open').forEach((w) => w.classList.remove('is-open'));
        if (wrap && !wasOpen) {
          wrap.classList.add('is-open');
          btn.setAttribute('aria-expanded', 'true');
        }
      })
    );
    appRoot.querySelectorAll('[data-rselect-opt]').forEach((opt) =>
      opt.addEventListener('click', (e) => {
        e.stopPropagation();
        const num = opt.dataset.rselectOpt;
        const val = opt.dataset.val;
        const lbl = opt.dataset.lbl;
        const hidden = appRoot.querySelector(`[data-rstatus="${num}"]`);
        const dot = appRoot.querySelector(`[data-rselect-dot="${num}"]`);
        const lblEl = appRoot.querySelector(`[data-rselect-label="${num}"]`);
        const wrap = appRoot.querySelector(`[data-rselect-wrap="${num}"]`);
        if (hidden) hidden.value = val;
        if (dot) dot.className = `adm-select-dot is-${val}`;
        if (lblEl) lblEl.textContent = lbl;
        wrap?.querySelectorAll('.adm-select-opt').forEach((o) => {
          const isSel = o.dataset.val === val;
          o.classList.toggle('is-selected', isSel);
        });
        wrap?.classList.remove('is-open');
      })
    );
    document.addEventListener('click', () => {
      appRoot.querySelectorAll('.adm-select-wrap.is-open').forEach((w) => w.classList.remove('is-open'));
    });
    appRoot.querySelectorAll('[data-rsave]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        const num = Number(btn.dataset.rsave);
        const status = appRoot.querySelector(`[data-rstatus="${num}"]`).value;
        const rate = Number(appRoot.querySelector(`[data-rrate="${num}"]`).value);
        if (status !== 'available' && !(await showConfirmDialog({
          title: `Block Room ${num}?`,
          message: `Mark Room ${num} as ${status}? Guests will not be able to book it online.`,
          confirmLabel: 'Confirm Room Status',
        }))) {
          return;
        }
        const rm = data.rooms.find((r) => r.room_number === num);
        if (rm) { rm.status = status; rm.rate = rate; }
        if (!isStaticFallback) {
          const res = await fetch('/api/admin/rooms', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ room_number: num, status, rate }) });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            showToast('Update Failed', err.error || `HTTP ${res.status} — please sign in again.`);
            return;
          }
        }
        await syncLiveInventory();
        showToast('Room Updated', `Room ${num} (${status}) · ${formatINR(rate)}`);
        renderShell();
      })
    );
    appRoot.querySelectorAll('[data-upload-photo]').forEach((inp) =>
      inp.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const key = inp.dataset.uploadPhoto;
        const compressed = await compressImage(file);
        document.getElementById(`url_${key}`).value = compressed;
        document.getElementById(`prev_${key}`).src = compressed;
        showToast('Photo Ready', 'Click "Save & Publish to Website" to apply.');
      })
    );
    appRoot.querySelectorAll('[data-del-promo]').forEach((btn) =>
      btn.addEventListener('click', () => { data.settings.promos.splice(Number(btn.dataset.delPromo), 1); renderShell(); })
    );
    document.getElementById('addPromoBtn')?.addEventListener('click', () => {
      const code = document.getElementById('newPromoCode').value.trim().toUpperCase();
      const pct = Number(document.getElementById('newPromoPct').value) || 10;
      if (code) { data.settings.promos = data.settings.promos || []; data.settings.promos.push({ code, discountPct: pct, active: true }); renderShell(); }
    });
    document.getElementById('admTestEmailBtn')?.addEventListener('click', async () => {
      const btn = document.getElementById('admTestEmailBtn');
      const to = document.getElementById('admTestEmailTo')?.value.trim() || '';
      if (isStaticFallback) {
        showToast('Demo Mode', 'Test emails require the Cloudflare Worker / Wrangler dev server.');
        return;
      }
      if (btn) btn.disabled = true;
      try {
        const res = await fetch('/api/admin/notifications/test-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ to }),
        });
        const payload = await res.json().catch(() => ({}));
        if (payload.ok && payload.status === 'sent') {
          showToast('Resend Email Sent', `Delivered to ${payload.to} (ID: ${payload.providerId || 'ok'})`);
        } else if (payload.status === 'demo_fallback') {
          showToast('Resend Key Missing', payload.error || 'RESEND_API_KEY is not configured in this environment.');
        } else {
          showToast('Resend Email Failed', payload.error || `HTTP ${res.status}`);
        }
      } catch (err) {
        showToast('Network Error', err?.message || 'Unable to reach /api/admin/notifications/test-email');
      } finally {
        if (btn) btn.disabled = false;
      }
    });
    document.getElementById('admSaveSettings')?.addEventListener('click', async () => {
      const nextSettings = {
        ...data.settings,
        bikeRate: Number(document.getElementById('admBikeRate').value) || 500,
        gstEnabled: document.getElementById('weGstEnabled').checked,
        gstRate: Number(document.getElementById('weGstRate').value) || 18,
        heroTitle: document.getElementById('weHeroTitle').value,
        heroSub: document.getElementById('weHeroSub').value,
        checkInTime: document.getElementById('weCheckIn').value,
        checkOutTime: document.getElementById('weCheckOut').value,
        diningNote: document.getElementById('weDiningNote').value,
        bikeNote: document.getElementById('weBikeNote').value,
        roomDescription: document.getElementById('weRoomDesc').value,
        phones: [
          document.getElementById('wePhone1').value.trim(),
          document.getElementById('wePhone2').value.trim(),
          document.getElementById('wePhone3').value.trim(),
        ].filter(Boolean),
        whatsappPhone: document.getElementById('weWaPhone').value,
        photos: {
          hero: document.getElementById('url_hero').value.trim() || '/assets/real-hero.jpg',
          pool: document.getElementById('url_pool').value.trim() || '/assets/real-pool.jpg',
          dining: document.getElementById('url_dining').value.trim() || '/assets/real-dining-1.jpg',
          room: document.getElementById('url_room').value.trim() || '/assets/real-room-1.jpg',
          colonnade: photos.colonnade || '/assets/real-colonnade.jpg',
        },
      };
      data.settings = nextSettings;
      if (!isStaticFallback) {
        await fetch('/api/admin/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(nextSettings) });
      }
      await syncLiveInventory();
      showToast('Published to Website', 'All website content & photos saved to D1.');
    });

    document.getElementById('drwCheckInBtn')?.addEventListener('click', async () => {
      const id_proof_type = document.getElementById('drwIdType').value.trim();
      const id_proof_number = document.getElementById('drwIdNum').value.trim();
      if (!isStaticFallback) {
        await fetch(`/api/admin/bookings/${encodeURIComponent(selectedBooking.booking_id)}/checkin`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id_proof_type, id_proof_number }),
        });
      }
      showToast('Checked In', `${selectedBooking.guest_name} checked into Room ${selectedBooking.assigned_rooms}.`);
      await reloadAdminData();
    });
    document.getElementById('drwAddChargeBtn')?.addEventListener('click', async () => {
      const amount = Number(document.getElementById('drwExtraAmt').value) || 0;
      const note = document.getElementById('drwExtraNote').value.trim();
      if (amount <= 0) return;
      if (!isStaticFallback) {
        await fetch(`/api/admin/bookings/${encodeURIComponent(selectedBooking.booking_id)}/charge`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount, note }),
        });
      }
      showToast('Charge Added', `+${formatINR(amount)} added to ${selectedBooking.booking_id}.`);
      await reloadAdminData();
    });
    document.getElementById('drwRecordPayBtn')?.addEventListener('click', async () => {
      const amount = Number(document.getElementById('drwPayAmt').value) || 0;
      const method = document.getElementById('drwPayMethod').value;
      if (amount <= 0) return;
      if (!isStaticFallback) {
        await fetch(`/api/admin/bookings/${encodeURIComponent(selectedBooking.booking_id)}/payment`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount, method }),
        });
      }
      showToast('Payment Recorded', `${formatINR(amount)} (${method}) recorded.`);
      await reloadAdminData();
    });
    document.getElementById('drwSettleBtn')?.addEventListener('click', () => {
      settleBooking = selectedBooking;
      selectedBooking = null;
      renderShell();
    });
    document.getElementById('closeSettleBtn')?.addEventListener('click', () => { settleBooking = null; renderShell(); });
    document.getElementById('settleCloseForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const payload = {
        settlement_amount: Number(document.getElementById('stlAmt').value) || 0,
        settlement_method: document.getElementById('stlMethod').value,
        bike_returned: document.getElementById('stlBikeRet').checked,
        closed_by_note: document.getElementById('stlNote').value.trim(),
      };
      if (!isStaticFallback) {
        await fetch(`/api/admin/bookings/${encodeURIComponent(settleBooking.booking_id)}/close`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }
      const closedId = settleBooking.booking_id;
      settleBooking = null;
      showToast('Booking Settled & Closed', `${closedId} closed and room freed.`);
      await reloadAdminData();
    });
    document.getElementById('payMethodFilter')?.addEventListener('change', (e) => { payFilter = e.target.value; renderShell(); });
    document.getElementById('payExportCsv')?.addEventListener('click', () => {
      const rows = [['Payment ID', 'Booking ID', 'Type', 'Method', 'Amount INR', 'Reference', 'Date'], ...(data.payments || []).map((p) => [p.id, p.booking_id, p.type, p.method, p.amount, p.reference_id, p.recorded_at])];
      const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      a.download = 'luna-park-payments.csv';
      a.click();
    });
  };

  renderShell();
}

/* Footer Concierge Form */
const footerForm = document.getElementById('conciergeForm');
if (footerForm) {
  footerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('guestName').value.trim();
    const phone = document.getElementById('guestPhone').value.trim();
    const dates = document.getElementById('stayDates').value.trim();
    document.getElementById('errName').textContent = '';
    document.getElementById('errPhone').textContent = '';
    document.getElementById('errDates').textContent = '';

    let ok = true;
    if (name.length < 2) {
      document.getElementById('errName').textContent = 'Please enter your full name.';
      ok = false;
    }
    if (phone.replace(/\D/g, '').length < 8) {
      document.getElementById('errPhone').textContent = 'Please enter a valid phone or WhatsApp number.';
      ok = false;
    }
    if (dates.length < 3) {
      document.getElementById('errDates').textContent = 'Please share your preferred stay dates.';
      ok = false;
    }
    if (!ok) return;

    const suite = document.getElementById('suitePref').value.split(' (')[0];
    showToast('Concierge Request Received', `Thank you, ${name}. Your ${suite} inquiry for ${dates} is with our Pondicherry concierge.`);
    footerForm.reset();
  });
}

/* Interactive Footer Coastline Map */
const pondyMapSvg = document.getElementById('pondicherryMapSvg');
if (pondyMapSvg) {
  const MAP_SPOTS = {
    resort: {
      coords: '11.9810° N · 79.8118° E',
      label: 'Luna Park & Resort · Near Auroville',
      path: 'M235 190 Q282 145 316 112',
    },
    'auro-beach': {
      coords: '5 mins by Bike · 1.8 km',
      label: 'Auro Beach · Golden Sand Shoreline',
      path: 'M235 190 Q282 145 316 112',
    },
    auroville: {
      coords: '10 mins Drive · 4.2 km',
      label: 'Auroville Matrimandir · Forested Lanes',
      path: 'M235 190 Q175 142 112 92',
    },
    whitetown: {
      coords: '18 mins Ride · 7.5 km',
      label: 'White Town & Promenade · French Quarter',
      path: 'M235 190 Q262 236 278 286',
    },
  };
  const routeLine = document.getElementById('mapRouteLine');
  const badgeCoords = document.getElementById('mapBadgeCoords');
  const badgeLabel = document.getElementById('mapBadgeLabel');
  const activateMapSpot = (spotId) => {
    const info = MAP_SPOTS[spotId] || MAP_SPOTS.resort;
    pondyMapSvg.querySelectorAll('.map-node').forEach((n) =>
      n.classList.toggle('is-active', n.dataset.mapSpot === spotId)
    );
    if (routeLine) {
      routeLine.setAttribute('d', info.path);
      routeLine.classList.remove('is-drawing');
      void routeLine.offsetWidth;
      routeLine.classList.add('is-drawing');
    }
    if (badgeCoords) badgeCoords.textContent = info.coords;
    if (badgeLabel) badgeLabel.textContent = info.label;
  };
  pondyMapSvg.querySelectorAll('.map-node').forEach((node) => {
    node.addEventListener('click', () => activateMapSpot(node.dataset.mapSpot));
    node.addEventListener('mouseenter', () => activateMapSpot(node.dataset.mapSpot));
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activateMapSpot(node.dataset.mapSpot);
      }
    });
  });
}

renderRoute();
