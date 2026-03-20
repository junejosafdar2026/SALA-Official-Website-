/* ============================================================
   SALA Academy — app.js
   Responsibilities:
     1. Supabase client initialisation
     2. Auth state management (login / logout / session)
     3. Dynamic navbar updates
     4. Auth-wall: intercept topic-link clicks for guests
     5. Hamburger / mobile menu
     6. Scroll effects (header shadow, reveal animations)
     7. Footer year
   ============================================================ */

/* ── 1. SUPABASE CONFIGURATION ──────────────────────────────────
   Replace the two constants below with your real project values
   from: https://app.supabase.com → Project Settings → API
   ──────────────────────────────────────────────────────────── */
const SUPABASE_URL  = 'https://YOUR_PROJECT_REF.supabase.co';
const SUPABASE_ANON = 'YOUR_ANON_PUBLIC_KEY';

/* Initialise the Supabase client (loaded via CDN in index.html) */
let supabase;
try {
  supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON);
} catch (err) {
  console.warn('Supabase client could not be initialised.', err);
}

/* ── 2. AUTH STATE ──────────────────────────────────────────── */
let currentUser = null;   // null  → guest,  object → logged-in user

/**
 * Reads the active session from Supabase and updates all UI.
 * Called once on page load and whenever the auth state changes.
 */
async function initAuth() {
  if (!supabase) return;

  /* getSession() is safe even when no session exists */
  const { data: { session } } = await supabase.auth.getSession();
  currentUser = session?.user ?? null;
  updateNavbar(currentUser);

  /* Listen for future login / logout events */
  supabase.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user ?? null;
    updateNavbar(currentUser);
  });
}

/* ── 3. NAVBAR DYNAMIC STATE ────────────────────────────────── */
function updateNavbar(user) {
  const guestArea = document.getElementById('navAuthGuest');
  const userArea  = document.getElementById('navAuthUser');
  const emailEl   = document.getElementById('navUserEmail');

  if (!guestArea || !userArea) return;

  if (user) {
    guestArea.classList.add('hidden');
    userArea.classList.remove('hidden');
    if (emailEl) emailEl.textContent = user.email;
  } else {
    guestArea.classList.remove('hidden');
    userArea.classList.add('hidden');
  }
}

/* Log-out handler wired to the "Log Out" button */
function setupLogoutButton() {
  const btn = document.getElementById('navLogoutBtn');
  if (!btn) return;

  btn.addEventListener('click', async () => {
    if (!supabase) return;
    btn.disabled = true;
    btn.textContent = 'Signing out…';
    await supabase.auth.signOut();
    /* Redirect to home after sign-out */
    window.location.href = '/index.html';
  });
}

/* ── 4. AUTH WALL ────────────────────────────────────────────── */
/**
 * Every link with class "topic-link" (topics, quizzes, MCQs)
 * is intercepted. Guests see the modal; authenticated users
 * navigate normally.
 */
function setupAuthWall() {
  /* We delegate from document so it works regardless of when
     links are rendered (static or dynamic). */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('.topic-link');
    if (!link) return;   /* not a protected link — ignore */

    if (!currentUser) {
      e.preventDefault();
      showAuthModal();
    }
    /* If user is logged in: do nothing extra — browser follows href */
  });
}

/* ── AUTH MODAL ─────────────────────────────────────────────── */
function showAuthModal() {
  const overlay = document.getElementById('authModal');
  if (overlay) {
    overlay.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  } else {
    /* Fallback for pages that do not include the modal markup */
    const dest = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `login.html?redirect=${dest}&reason=auth-required`;
  }
}

function hideAuthModal() {
  const overlay = document.getElementById('authModal');
  if (overlay) {
    overlay.classList.add('hidden');
    document.body.style.overflow = '';
  }
}

function setupModal() {
  /* Close button */
  const closeBtn = document.getElementById('modalClose');
  if (closeBtn) closeBtn.addEventListener('click', hideAuthModal);

  /* Click on backdrop */
  const overlay = document.getElementById('authModal');
  if (overlay) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) hideAuthModal();
    });
  }

  /* Escape key */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') hideAuthModal();
  });
}

/* ── 5. HAMBURGER MENU ──────────────────────────────────────── */
function setupHamburger() {
  const hamburger = document.getElementById('hamburger');
  const navLinks  = document.getElementById('navLinks');
  if (!hamburger || !navLinks) return;

  hamburger.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    hamburger.classList.toggle('open', isOpen);
    hamburger.setAttribute('aria-expanded', isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });

  /* Mobile dropdown toggles */
  navLinks.querySelectorAll('.dropdown-toggle').forEach(toggle => {
    toggle.addEventListener('click', (e) => {
      /* Only on mobile breakpoint */
      if (window.innerWidth > 900) return;
      e.preventDefault();
      const dropdown = toggle.closest('.dropdown');
      dropdown.classList.toggle('open');
    });
  });

  /* Close menu when a final link is clicked */
  navLinks.querySelectorAll('a:not(.dropdown-toggle)').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      hamburger.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    });
  });

  /* Close menu on resize to desktop */
  window.addEventListener('resize', () => {
    if (window.innerWidth > 900) {
      navLinks.classList.remove('open');
      hamburger.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    }
  });
}

/* ── 6. SCROLL EFFECTS ──────────────────────────────────────── */
function setupScrollEffects() {
  const header = document.getElementById('siteHeader');

  /* Header shadow on scroll */
  const onScroll = () => {
    if (!header) return;
    header.classList.toggle('scrolled', window.scrollY > 10);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();  /* run once immediately */

  /* Reveal-on-scroll for elements with class "reveal" */
  const revealEls = document.querySelectorAll('.reveal');
  if (!revealEls.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  revealEls.forEach(el => observer.observe(el));
}

/* ── 7. FOOTER YEAR ─────────────────────────────────────────── */
function setFooterYear() {
  const el = document.getElementById('footerYear');
  if (el) el.textContent = new Date().getFullYear();
}

/* ── PUBLIC HELPERS (used by login.html & quiz pages) ──────── */

/**
 * signUp(email, password)
 * Returns { user, error }
 */
async function salaSignUp(email, password) {
  if (!supabase) return { user: null, error: new Error('Supabase not initialised') };
  const { data, error } = await supabase.auth.signUp({ email, password });
  return { user: data?.user ?? null, error };
}

/**
 * signIn(email, password)
 * Returns { user, error }
 */
async function salaSignIn(email, password) {
  if (!supabase) return { user: null, error: new Error('Supabase not initialised') };
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return { user: data?.user ?? null, error };
}

/**
 * requireAuth()
 * Call at the top of any protected page.
 * Redirects to login.html if the user is not signed in.
 */
async function requireAuth() {
  if (!supabase) return;
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    const dest = encodeURIComponent(window.location.pathname);
    window.location.href = `login.html?redirect=${dest}&reason=auth-required`;
  }
}

/* Expose for use in other scripts */
window.salaAuth = { signUp: salaSignUp, signIn: salaSignIn, requireAuth };
window.supabaseClient = supabase;  /* convenience alias */

/* ── BOOT ────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initAuth();
  setupLogoutButton();
  setupAuthWall();
  setupModal();
  setupHamburger();
  setupScrollEffects();
  setFooterYear();
});
