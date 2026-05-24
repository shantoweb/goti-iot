/* =============================================================
   Goti IoT — Contact page interactions
   ============================================================= */
(function () {
  'use strict';

  /* -------- Sticky nav shadow -------- */
  const nav = document.getElementById('nav');
  const onScroll = () => {
    if (window.scrollY > 8) nav.classList.add('scrolled');
    else nav.classList.remove('scrolled');
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* -------- Scroll reveal -------- */
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        revealObserver.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

  /* -------- Tab toggle (Contact Form / Book a Meeting) -------- */
  const tabToggle = document.getElementById('tabToggle');
  const formBody = document.getElementById('contactForm');
  function setTab(tab) {
    if (tab !== 'contact' && tab !== 'book') return;
    tabToggle.dataset.tab = tab;
    formBody.dataset.tab = tab;
    tabToggle.querySelectorAll('button').forEach((b) => {
      b.setAttribute('aria-selected', b.dataset.tab === tab ? 'true' : 'false');
    });
  }
  tabToggle.querySelectorAll('button[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => setTab(btn.dataset.tab));
  });

  /* Open in the right tab from URL hash (#book / #contact) and scroll the
     form card into view when the user lands here from another page's CTA. */
  function handleHash() {
    const h = window.location.hash.replace('#', '');
    if (h === 'book' || h === 'contact') {
      setTab(h);
      const card = document.getElementById('form-card');
      if (card) {
        // Defer a tick so layout settles before scrolling
        requestAnimationFrame(() => {
          card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      }
    }
  }
  handleHash();
  window.addEventListener('hashchange', handleHash);

  /* -------- Service chips (multi-select) -------- */
  document.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      const on = chip.getAttribute('aria-pressed') === 'true';
      chip.setAttribute('aria-pressed', on ? 'false' : 'true');
      const wrap = chip.closest('.field');
      if (wrap.classList.contains('is-error')) wrap.classList.remove('is-error');
    });
  });

  /* =============================================================
     Popover plumbing — open/close, click-outside, esc
     ============================================================= */
  const popovers = [
    { btn: 'pickDateBtn', pop: 'calPop' },
    { btn: 'tzBtn',       pop: 'tzPop'  },
    { btn: 'timeBtn',     pop: 'timePop' },
    { btn: 'ccBtn',       pop: 'ccPop'  },
  ];

  const closeAll = (except) => {
    popovers.forEach((p) => {
      if (p.pop !== except) document.getElementById(p.pop).classList.remove('open');
    });
  };

  popovers.forEach((p) => {
    const btn = document.getElementById(p.btn);
    const pop = document.getElementById(p.pop);
    if (!btn || !pop) return;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const wasOpen = pop.classList.contains('open');
      closeAll();
      if (!wasOpen) pop.classList.add('open');
    });
    pop.addEventListener('click', (e) => e.stopPropagation());
  });

  document.addEventListener('click', () => closeAll());
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAll();
  });

  /* =============================================================
     Calendar (Pick a date)
     ============================================================= */
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const DOW = ['SUN','MON','TUE','WED','THU','FRI','SAT'];

  const today = new Date(); today.setHours(0,0,0,0);
  let viewYear = today.getFullYear();
  let viewMonth = today.getMonth();
  let selectedDate = null;

  const calTitle = document.getElementById('calTitle');
  const calGrid = document.getElementById('calGrid');

  function renderCal() {
    calTitle.textContent = `${MONTHS[viewMonth]} ${viewYear}`;
    calGrid.innerHTML = '';

    DOW.forEach((d) => {
      const el = document.createElement('div');
      el.className = 'dow';
      el.textContent = d;
      calGrid.appendChild(el);
    });

    const first = new Date(viewYear, viewMonth, 1);
    const startDay = first.getDay(); // 0=Sun
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrev = new Date(viewYear, viewMonth, 0).getDate();

    // leading muted days
    for (let i = startDay - 1; i >= 0; i--) {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'day muted';
      d.textContent = String(daysInPrev - i).padStart(2, '0');
      d.disabled = true;
      calGrid.appendChild(d);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'day';
      d.textContent = String(day);

      const cellDate = new Date(viewYear, viewMonth, day);
      if (cellDate.getTime() === today.getTime()) d.classList.add('is-today');
      if (cellDate < today) {
        d.classList.add('is-disabled');
        d.disabled = true;
      }
      if (selectedDate && cellDate.getTime() === selectedDate.getTime()) {
        d.classList.add('is-selected');
      }
      d.addEventListener('click', () => {
        selectedDate = cellDate;
        const dateStr = formatDate(cellDate);
        const val = document.getElementById('pickDateValue');
        val.textContent = dateStr;
        val.classList.remove('placeholder');
        document.getElementById('calPop').classList.remove('open');
        const wrap = val.closest('.field');
        if (wrap.classList.contains('is-error')) wrap.classList.remove('is-error');
        renderCal();
      });
      calGrid.appendChild(d);
    }

    // trailing muted to fill last row
    const cells = startDay + daysInMonth;
    const trailing = (7 - (cells % 7)) % 7;
    for (let i = 1; i <= trailing; i++) {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'day muted';
      d.textContent = String(i).padStart(2, '0');
      d.disabled = true;
      calGrid.appendChild(d);
    }
  }

  function formatDate(d) {
    const dow = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][d.getDay()];
    return `${dow}, ${MONTHS[d.getMonth()].slice(0,3)} ${d.getDate()}, ${d.getFullYear()}`;
  }

  document.getElementById('calPrev').addEventListener('click', (e) => {
    e.stopPropagation();
    viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; }
    renderCal();
  });
  document.getElementById('calNext').addEventListener('click', (e) => {
    e.stopPropagation();
    viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; }
    renderCal();
  });
  renderCal();

  /* =============================================================
     Time picker
     ============================================================= */
  const timeList = document.getElementById('timeList');
  const timePop = document.getElementById('timePop');
  let timeAmPm = 'AM';
  let selectedTime = null;

  function buildTimes() {
    timeList.innerHTML = '';
    // 30-min steps from 8:00 to 11:30 of the chosen half
    for (let h = 1; h <= 12; h++) {
      const hh = h === 12 ? 12 : h;
      ['00', '30'].forEach((mm) => {
        const label = `${String(hh).padStart(2,'0')}:${mm} ${timeAmPm}`;
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'time-row';
        row.textContent = label;
        if (selectedTime === label) row.classList.add('is-selected');
        row.addEventListener('click', () => {
          selectedTime = label;
          const val = document.getElementById('timeValue');
          val.textContent = label;
          val.classList.remove('placeholder');
          timePop.classList.remove('open');
          const wrap = val.closest('.field');
          if (wrap.classList.contains('is-error')) wrap.classList.remove('is-error');
          buildTimes();
        });
        timeList.appendChild(row);
      });
    }
  }
  timePop.querySelectorAll('.ampm button').forEach((b) => {
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      timeAmPm = b.dataset.ampm;
      timePop.querySelectorAll('.ampm button').forEach((x) => x.classList.toggle('is-active', x === b));
      buildTimes();
    });
  });
  buildTimes();

  /* =============================================================
     Timezone list
     ============================================================= */
  const TIMEZONES = [
    { name: 'Asia/Dhaka',           offset: '+06:00' },
    { name: 'Asia/Kuala Lumpur',    offset: '+08:00' },
    { name: 'Asia/Singapore',       offset: '+08:00' },
    { name: 'Asia/Kolkata',         offset: '+05:30' },
    { name: 'Asia/Dubai',           offset: '+04:00' },
    { name: 'Asia/Tokyo',           offset: '+09:00' },
    { name: 'Europe/London',        offset: '+00:00' },
    { name: 'Europe/Berlin',        offset: '+01:00' },
    { name: 'Europe/Paris',         offset: '+01:00' },
    { name: 'America/New_York',     offset: '-05:00' },
    { name: 'America/Chicago',      offset: '-06:00' },
    { name: 'America/Los_Angeles',  offset: '-08:00' },
    { name: 'Australia/Sydney',     offset: '+11:00' },
  ];
  let selectedTz = 'Asia/Kuala Lumpur';
  const tzList = document.getElementById('tzList');

  function buildTz() {
    tzList.innerHTML = '';
    TIMEZONES.forEach((tz) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'tz-row';
      if (selectedTz === tz.name) row.classList.add('is-selected');
      row.innerHTML = `<span>${tz.name}</span><span class="offset">UTC ${tz.offset}</span>`;
      row.addEventListener('click', () => {
        selectedTz = tz.name;
        document.getElementById('tzValue').textContent = tz.name;
        document.getElementById('tzPop').classList.remove('open');
        buildTz();
      });
      tzList.appendChild(row);
    });
  }
  buildTz();

  /* =============================================================
     Country code (flag) picker for the WhatsApp/Telegram input
     ============================================================= */
  const COUNTRIES = [
    { code: 'BD', name: 'Bangladesh',     dial: '+880', flag: 'flag-bd' },
    { code: 'MY', name: 'Malaysia',       dial: '+60',  flag: 'flag-my' },
    { code: 'SG', name: 'Singapore',      dial: '+65',  flag: 'flag-sg' },
    { code: 'IN', name: 'India',          dial: '+91',  flag: 'flag-in' },
    { code: 'AE', name: 'UAE',            dial: '+971', flag: 'flag-ae' },
    { code: 'US', name: 'United States',  dial: '+1',   flag: 'flag-us' },
    { code: 'GB', name: 'United Kingdom', dial: '+44',  flag: 'flag-gb' },
  ];
  let selectedCC = COUNTRIES[0];
  const ccFlagEl = document.getElementById('ccFlag');
  const ccList = document.getElementById('ccList');
  const phoneInput = document.getElementById('phone');

  function setFlag(country) {
    ccFlagEl.innerHTML = `<svg viewBox="0 0 22 14" width="22" height="14"><use href="#${country.flag}"/></svg>`;
    if (!phoneInput.value || /^\+\d{1,4}\s?/.test(phoneInput.value)) {
      phoneInput.value = country.dial + ' ';
    }
  }
  function buildCC() {
    ccList.innerHTML = '';
    COUNTRIES.forEach((c) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'cc-row';
      row.innerHTML = `<span class="flag"><svg viewBox="0 0 22 14"><use href="#${c.flag}"/></svg></span><span class="name">${c.name}</span><span class="dial">${c.dial}</span>`;
      row.addEventListener('click', () => {
        selectedCC = c;
        setFlag(c);
        document.getElementById('ccPop').classList.remove('open');
      });
      ccList.appendChild(row);
    });
  }
  buildCC();
  setFlag(selectedCC);

  /* =============================================================
     Form validation + success
     ============================================================= */
  const card = document.querySelector('.contact-card');
  const form = document.getElementById('contactForm');
  const privacyWrap = document.getElementById('privacyWrap');
  const privacy = document.getElementById('privacy');

  function showErr(name, on) {
    if (name === 'service') {
      document.querySelector('.field-chips').classList.toggle('is-error', on);
      return;
    }
    if (name === 'privacy') {
      privacyWrap.classList.toggle('is-error', on);
      return;
    }
    const errEl = form.querySelector(`[data-err="${name}"]`);
    if (errEl) errEl.closest('.field').classList.toggle('is-error', on);
  }

  function selectedChips() {
    return Array.from(document.querySelectorAll('.chip[aria-pressed="true"]')).map((c) => c.dataset.chip);
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const tab = form.dataset.tab;
    let ok = true;

    if (tab === 'book') {
      if (!selectedDate) { showErr('date', true); ok = false; } else showErr('date', false);
      if (!selectedTime) { showErr('time', true); ok = false; } else showErr('time', false);
    }

    const name = document.getElementById('fullName').value.trim();
    if (name.length < 2) { showErr('fullName', true); ok = false; } else showErr('fullName', false);

    const email = document.getElementById('email').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showErr('email', true); ok = false; } else showErr('email', false);

    const phone = phoneInput.value.replace(/[^\d]/g, '');
    if (phone.length < 7) { showErr('phone', true); ok = false; } else showErr('phone', false);

    const msg = document.getElementById('message').value.trim();
    if (msg.length < 10) { showErr('message', true); ok = false; } else showErr('message', false);

    if (!privacy.checked) { showErr('privacy', true); ok = false; } else showErr('privacy', false);

    if (ok) {
      card.classList.add('is-success');
      card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      const firstErr = form.querySelector('.field.is-error input, .field.is-error textarea, .field.is-error .fake-input, .field-chips.is-error');
      if (firstErr && firstErr.focus) firstErr.focus();
    }
  });

  // Clear errors as user types / fixes things
  form.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'fullName' && t.value.trim().length >= 2) showErr('fullName', false);
    if (t.id === 'email' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t.value.trim())) showErr('email', false);
    if (t.id === 'phone' && t.value.replace(/[^\d]/g,'').length >= 7) showErr('phone', false);
    if (t.id === 'message' && t.value.trim().length >= 10) showErr('message', false);
  });
  privacy.addEventListener('change', () => { if (privacy.checked) showErr('privacy', false); });

  /* -------- Reset (Send another message) -------- */
  document.getElementById('resetForm').addEventListener('click', () => {
    card.classList.remove('is-success');
    form.reset();
    document.querySelectorAll('.field.is-error').forEach((f) => f.classList.remove('is-error'));
    privacyWrap.classList.remove('is-error');
    selectedDate = null;
    selectedTime = null;
    const dv = document.getElementById('pickDateValue');
    dv.textContent = 'Select a date'; dv.classList.add('placeholder');
    const tv = document.getElementById('timeValue');
    tv.textContent = 'Select a time'; tv.classList.add('placeholder');
    setFlag(COUNTRIES[0]);
    renderCal(); buildTimes();
    window.scrollTo({ top: card.getBoundingClientRect().top + window.scrollY - 80, behavior: 'smooth' });
  });
})();
