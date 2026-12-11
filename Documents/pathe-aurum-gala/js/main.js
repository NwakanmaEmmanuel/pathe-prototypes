// PATHE Aurum Gala · page behaviour
// 1. mobile menu  2. header shadow + active link  3. scroll reveal
// 4. timeline animation  5. FAQ accordion  6. nomination form  7. footer year

(function () {
  const header = document.getElementById('siteHeader');
  const toggle = document.getElementById('menuToggle');
  const menu = document.getElementById('mobileMenu');

  /* ---------- 1. Mobile menu ---------- */
  function setMenu(open) {
    header.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  toggle.addEventListener('click', () => setMenu(!header.classList.contains('menu-open')));
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', (e) => { if (!header.contains(e.target)) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && header.classList.contains('menu-open')) { setMenu(false); toggle.focus(); }
  });
  window.matchMedia('(min-width: 881px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* ---------- 2. Header shadow + active nav link ---------- */
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const hasIO = 'IntersectionObserver' in window;
  const navLinks = document.querySelectorAll('.nav-link');

  if (hasIO) {
    // highlight the link for whichever section is in the middle of the screen
    const linkFor = {};
    navLinks.forEach((a) => { linkFor[a.getAttribute('href').slice(1)] = a; });

    const sectionWatcher = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((a) => a.classList.remove('is-active'));
        const link = linkFor[entry.target.id];
        if (link) link.classList.add('is-active');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    Object.keys(linkFor).forEach((id) => {
      const section = document.getElementById(id);
      if (section) sectionWatcher.observe(section);
    });
  }

  /* ---------- 3. Scroll reveal ---------- */
  const revealEls = document.querySelectorAll('[data-reveal]');

  if (hasIO) {
    const revealWatcher = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        // small stagger for items that appear together (cards in a row)
        const siblings = Array.from(entry.target.parentElement.children).filter((el) => el.hasAttribute('data-reveal'));
        const index = Math.max(0, siblings.indexOf(entry.target));
        entry.target.style.transitionDelay = Math.min(index * 80, 400) + 'ms';
        entry.target.classList.add('is-visible');
        // once it has arrived, hand the element back to its own hover transitions
        setTimeout(() => {
          entry.target.style.transitionDelay = '';
          entry.target.removeAttribute('data-reveal');
          entry.target.classList.remove('is-visible');
        }, 1200);
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    revealEls.forEach((el) => revealWatcher.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- 4. Timeline: steps rise in and the gold line draws ---------- */
  const timeline = document.getElementById('timeline');
  if (hasIO) {
    const timelineWatcher = new IntersectionObserver((entries, obs) => {
      if (entries.some((en) => en.isIntersecting)) { timeline.classList.add('in-view'); obs.disconnect(); }
    }, { threshold: 0.25 });
    timelineWatcher.observe(timeline.querySelector('.steps-card'));
  } else {
    timeline.classList.add('in-view');
  }

  /* ---------- 4b. Categories: area picker (accessible tabs) ---------- */
  const tabs = Array.from(document.querySelectorAll('.area-tab'));

  function selectTab(tab, moveFocus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).classList.toggle('is-active', on);
    });
    if (moveFocus) tab.focus();
    // on phones, slide the chosen pill into view
    tab.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(tab, false));
    // arrow keys move between areas, Home/End jump to first/last
    tab.addEventListener('keydown', (e) => {
      const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
      let next = null;
      if (e.key in keys) next = tabs[(i + keys[e.key] + tabs.length) % tabs.length];
      if (e.key === 'Home') next = tabs[0];
      if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); selectTab(next, true); }
    });
  });

  // "Nominate in Education" etc. pre-selects that area in the form
  document.querySelectorAll('[data-nominate]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const select = document.getElementById('area');
      select.value = btn.dataset.nominate;
      select.dispatchEvent(new Event('input'));
    });
  });

  /* ---------- 5. FAQ accordion (one open at a time) ---------- */
  const faqs = document.querySelectorAll('.faq');
  faqs.forEach((faq) => {
    const btn = faq.querySelector('.faq-q');
    btn.addEventListener('click', () => {
      const willOpen = !faq.classList.contains('is-open');
      faqs.forEach((other) => {
        other.classList.remove('is-open');
        other.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        faq.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ---------- 6. Nomination form ---------- */
  const form = document.getElementById('nominateForm');
  const success = document.getElementById('formSuccess');
  const again = document.getElementById('nominateAgain');

  const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRe = /^\+?[\d\s()-]{7,}$/;

  const rules = {
    nomineeName: (v) => (v.trim().length >= 2 ? '' : 'Please enter the nominee’s full name.'),
    nomineeContact: (v) => (emailRe.test(v.trim()) || phoneRe.test(v.trim()) ? '' : 'Enter a valid email or phone number.'),
    area: (v) => (v ? '' : 'Choose an area of impact.'),
    achievements: (v) => (v.trim().length >= 30 ? '' : 'Tell us a bit more (at least 30 characters).')
  };

  function checkField(field) {
    const message = rules[field.name](field.value);
    const wrapper = field.closest('.field');
    wrapper.classList.toggle('has-error', Boolean(message));
    wrapper.querySelector('.field-error').textContent = message;
    field.setAttribute('aria-invalid', String(Boolean(message)));
    return !message;
  }

  // re-check a field as the user fixes it
  Object.keys(rules).forEach((name) => {
    const field = form.elements[name];
    field.addEventListener('input', () => { if (field.closest('.field').classList.contains('has-error')) checkField(field); });
    field.addEventListener('blur', () => { if (field.value) checkField(field); });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fields = Object.keys(rules).map((name) => form.elements[name]);
    const results = fields.map(checkField); // check every field so all errors show at once
    const firstBad = fields[results.indexOf(false)];
    if (firstBad) { firstBad.focus(); return; }

    // TODO: send the nomination somewhere (Formspree, Google Sheets, Supabase or an API).
    // const data = Object.fromEntries(new FormData(form));

    form.hidden = true;
    success.hidden = false;
    success.focus();
  });

  again.addEventListener('click', () => {
    form.reset();
    success.hidden = true;
    form.hidden = false;
    form.elements.nomineeName.focus();
  });

  /* ---------- 7. Footer year ---------- */
  document.getElementById('year').textContent = new Date().getFullYear();
})();
