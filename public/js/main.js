// Portfolio interactions: theme, mobile menu, active nav, local time, tile spotlight, contact form.
(() => {
  const root = document.documentElement;
  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

  /* ---------- Theme toggle ---------- */
  const themeBtn = $('#themeToggle');
  const metaTheme = $('meta[name="theme-color"]');
  const applyTheme = (t) => {
    root.dataset.theme = t;
    themeBtn?.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    metaTheme?.setAttribute('content', t === 'dark' ? '#111110' : '#f4f2ee');
  };
  applyTheme(root.dataset.theme || 'light');
  let themeVT = null;
  let theme = root.dataset.theme; // the latest choice, even if its switch hasn't been drawn yet
  const toggleTheme = (e) => {
    const next = theme === 'dark' ? 'light' : 'dark';
    theme = next;
    const swap = () => {
      applyTheme(next);
      try { localStorage.setItem('theme', next); } catch (err) {}
    };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || reduce) return swap();

    // Reveal the new theme (View Transitions API). Everything else holds still meanwhile, so each frame only draws the reveal.
    root.classList.add('theme-swap');
    const r = themeBtn.getBoundingClientRect();
    const x = e.clientX || r.left + r.width / 2;
    const y = e.clientY || r.top + r.height / 2;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(swap);
    themeVT = vt;
    vt.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 550, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(() => {});
    vt.finished.finally(() => {
      if (themeVT !== vt) return; // a quick second click took over
      themeVT = null;
      root.classList.remove('theme-swap');
    });
  };
  themeBtn?.addEventListener('click', toggleTheme);
  // Mid-transition the browser sends every click to <html>, so check whether it landed on the button.
  document.addEventListener('click', (e) => {
    if (!themeVT || !themeBtn || e.target !== root) return;
    const r = themeBtn.getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) toggleTheme(e);
  });

  /* ---------- Nav name rotator: name, then roles ---------- */
  const rotator = $('.rotator');
  if (rotator && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const items = [...rotator.children];
    let i = 0;
    let timer;
    const schedule = () => { timer = setTimeout(step, i === 0 ? 4000 : 2400); }; // linger on the name
    function step() {
      const leaving = items[i];
      leaving.classList.replace('is-active', 'is-leaving');
      setTimeout(() => leaving.classList.remove('is-leaving'), 550);
      i = (i + 1) % items.length;
      items[i].classList.add('is-active');
      schedule();
    }
    schedule();
    document.addEventListener('visibilitychange', () => { clearTimeout(timer); if (!document.hidden) schedule(); });
  }

  /* ---------- Mobile menu ---------- */
  const menuBtn = $('#menuBtn');
  const menu = $('#mobileMenu');
  const setMenu = (open) => {
    if (!menu || !menuBtn) return;
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  menuBtn?.addEventListener('click', () => setMenu(menu.hidden));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Active nav link on scroll ---------- */
  const links = $$('.nav-link[href^="#"]');
  const sections = $$('main section[id]');
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const id = entry.target.id;
      links.forEach((l) => l.classList.toggle('is-active', l.getAttribute('href') === `#${id}`));
    });
    syncPill();
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => sectionObserver.observe(s));

  /* ---------- Local time in the Philippines ---------- */
  const timeEl = $('#localTime');
  const fmt = new Intl.DateTimeFormat('en-PH', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Manila' });
  const tick = () => { if (timeEl) timeEl.textContent = fmt.format(new Date()); };
  tick();
  setInterval(tick, 30_000);

  /* ---------- Pointer spotlight on bento tiles ---------- */
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine) {
    $$('.tile').forEach((tile) => {
      tile.addEventListener('pointermove', (e) => {
        const r = tile.getBoundingClientRect();
        tile.style.setProperty('--mx', `${e.clientX - r.left}px`);
        tile.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  /* ---------- Placeholder links (draft only) ---------- */
  $$('[data-todo]').forEach((a) => {
    a.title = `Add link: ${a.dataset.todo}`;
    a.addEventListener('click', (e) => { if (a.getAttribute('href') === '#') e.preventDefault(); });
  });

  /* ---------- Contact form (Netlify Forms via fetch) ---------- */
  const form = $('#contactForm');
  const status = $('#formStatus');
  const isLocal = ['localhost', '127.0.0.1', ''].includes(location.hostname);
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isLocal) {
      status.textContent = 'Preview only: the form starts working once the site is live on Netlify.';
      return;
    }
    const btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    status.textContent = 'Sending…';
    try {
      const res = await fetch('/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString(),
      });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      status.textContent = 'Thanks! Your message was received.';
    } catch (err) {
      status.textContent = 'Something went wrong. Please email me directly instead.';
    } finally {
      btn.disabled = false;
    }
  });

  /* ---------- Toolkit rail: linear loader ---------- */
  const rail = $('.layers');
  if (rail) {
    const layers = [...rail.children];
    const T = 2.4; // seconds, matches --T in CSS
    const rem = () => parseFloat(getComputedStyle(root).fontSize) || 16;

    // Measure node centres so the rail runs node-to-node and each node lights up exactly when the fill reaches it.
    const measure = () => {
      const box = rail.getBoundingClientRect();
      const rects = layers.map((l) => l.getBoundingClientRect());
      const horizontal = rects.length > 1 && Math.abs(rects[1].left - rects[0].left) > 4;
      const pos = rects.map((r) => horizontal
        ? r.left - box.left + 5                          // node sits at the column's left edge
        : r.top - box.top + (0.85 * rem() + 4) + 5);     // node top offset + radius
      const start = pos[0];
      const span = pos[pos.length - 1] - start || 1;
      rail.dataset.axis = horizontal ? 'x' : 'y';
      rail.style.setProperty('--rs', start + 'px');
      rail.style.setProperty('--re', pos[pos.length - 1] + 'px');
      layers.forEach((l, k) => l.style.setProperty('--d', (T * (pos[k] - start) / span).toFixed(3) + 's'));
    };
    measure();
    const railResize = new ResizeObserver(measure);
    railResize.observe(rail);

    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      rail.classList.add('is-live', 'is-done');
    } else {
      rail.dataset.anim = '';
      // Play only once the visitor has actually scrolled AND the rail is on screen.
      let railVisible = false;
      let hasScrolled = scrollY > 24;
      let railStarted = false;
      const startRail = () => {
        if (railStarted || !railVisible || !hasScrolled) return;
        railStarted = true;
        railIO.disconnect();
        removeEventListener('scroll', onRailScroll);
        rail.classList.add('is-live');
        // Once the sequence ends, hand back to the static end state so hover effects work again.
        setTimeout(() => { rail.classList.add('is-done'); delete rail.dataset.anim; }, (T + 0.8) * 1000);
      };
      const onRailScroll = () => { if (scrollY > 24) { hasScrolled = true; startRail(); } };
      addEventListener('scroll', onRailScroll, { passive: true });
      const railIO = new IntersectionObserver((entries) => {
        railVisible = entries.some((en) => en.isIntersecting);
        startRail();
      }, { threshold: 0.35 });
      railIO.observe(rail);
    }
  }

  /* ---------- Scroll life ---------- */
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = matchMedia('(hover: hover)').matches;

  // Sliding pill behind the desktop nav links: follows the active section, previews on hover.
  const navList = $('.nav-list');
  const pill = $('.nav-pill');
  function placePill(link) {
    if (!pill || !navList) return;
    if (!link) { pill.classList.remove('on'); return; }
    const a = link.getBoundingClientRect();
    const b = navList.getBoundingClientRect();
    pill.style.setProperty('--px', `${a.left - b.left}px`);
    pill.style.setProperty('--pw', `${a.width}px`);
    pill.classList.add('on');
  }
  function syncPill() { placePill(navList?.querySelector('.nav-link.is-active')); }
  navList?.querySelectorAll('.nav-link').forEach((l) => l.addEventListener('pointerenter', () => placePill(l)));
  navList?.addEventListener('pointerleave', syncPill);

  // Long screenshots inside browser frames: pan on hover (desktop); stay still at the top on touch screens.
  const pans = $$('.pan').map((frame) => ({
    frame,
    img: frame.querySelector('.pan-img'),
    mode: frame.dataset.pan === 'scroll' ? 'scroll' : (canHover ? 'hover' : 'static'),
  }));
  const measurePans = () => pans.forEach((p) => {
    p.frame.style.setProperty('--pan-max', `${Math.max(0, p.img.offsetHeight - p.frame.clientHeight)}px`);
  });
  pans.forEach((p) => p.img.addEventListener('load', measurePans));

  // Experience timeline: the line draws down to a "reading line" at 70% of the viewport.
  const xp = $('.xp-list');
  const xpItems = xp ? [...xp.children] : [];
  let xpNodes = [];
  const measureXp = () => {
    if (!xp || !xpItems.length) return;
    xpNodes = xpItems.map((li) => li.offsetTop + parseFloat(getComputedStyle(li).fontSize) * 0.62 + 4.5);
    xp.style.setProperty('--xs', `${xpNodes[0]}px`);
    xp.style.setProperty('--xe', `${xpNodes[xpNodes.length - 1]}px`);
  };
  if (xp && !reduceMotion) xp.dataset.anim = '';

  // Per-frame values go straight onto the element that needs them. A custom property on <html> would restyle the whole page.
  const navProgress = $('.nav-progress');
  let ticking = false;
  let maxScroll = 0;
  let firstTop = 0;
  let wasAbove = null;
  const measurePage = () => {
    maxScroll = document.documentElement.scrollHeight - innerHeight;
    firstTop = sections[0]?.offsetTop ?? 0;
    wasAbove = null;
  };
  function update() {
    ticking = false;
    const vh = innerHeight;
    if (navProgress) navProgress.style.scale = `${maxScroll > 0 ? Math.min(1, scrollY / maxScroll).toFixed(4) : 0} 1`;

    // Above the first section, no nav link is active.
    const above = !!sections[0] && scrollY < firstTop - vh * 0.5;
    if (above && !wasAbove) {
      links.forEach((l) => l.classList.remove('is-active'));
      if (!navList?.matches(':hover')) syncPill();
    }
    wasAbove = above;
    if (reduceMotion) return;

    pans.forEach((p) => {
      if (p.mode !== 'scroll') return;
      const r = p.frame.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      const t = (vh - r.top) / (vh + r.height);               // 0 entering bottom, 1 leaving top
      const eased = Math.min(1, Math.max(0, (t - 0.15) / 0.7));
      p.frame.style.setProperty('--pan-p', eased.toFixed(4));
    });

    if (xp && 'anim' in xp.dataset && xpNodes.length) {
      const head = vh * 0.7 - xp.getBoundingClientRect().top;  // reading line, in list coordinates
      const first = xpNodes[0];
      const last = xpNodes[xpNodes.length - 1];
      xp.style.setProperty('--xp', Math.min(1, Math.max(0, (head - first) / (last - first || 1))).toFixed(4));
      xpItems.forEach((li, k) => li.classList.toggle('on', xpNodes[k] <= head + 2));
    }
  }
  const requestUpdate = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', requestUpdate, { passive: true });

  const relayout = () => { measurePage(); measurePans(); measureXp(); syncPill(); requestUpdate(); };
  const layoutRO = new ResizeObserver(relayout);
  layoutRO.observe(document.body);
  addEventListener('resize', relayout, { passive: true });
  relayout();

  // Sections rise in as they arrive; siblings cascade.
  window.__revealReady = true;
  if (root.classList.contains('js-reveal')) {
    const revealIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('in');
        revealIO.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    $$('[data-reveal]').forEach((el) => {
      const sibs = [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal'));
      el.style.setProperty('--rd', `${sibs.indexOf(el) * 90}ms`);
      revealIO.observe(el);
    });
  }

  /* ---------- "Recent work" showcase (hero tile) ---------- */
  const showcase = $('.showcase');
  if (showcase) {
    const scSlides = [...showcase.querySelectorAll('.sc-slide')];
    const scDots = [...showcase.querySelectorAll('.sc-dot')];
    const scKind = $('.sc-kind', showcase);
    const scTitle = $('.sc-title', showcase);
    const scDesc = $('.sc-desc', showcase);
    const scGo = $('.sc-go', showcase);
    let scCur = 0;

    // First paint: the browser's loading bar waits for the tile to rise in.
    showcase.classList.add('is-booting');
    setTimeout(() => showcase.classList.remove('is-booting'), 1600);

    const showSlide = (k) => {
      scCur = (k + scSlides.length) % scSlides.length;
      scSlides.forEach((s, i) => {
        const on = i === scCur;
        s.classList.toggle('is-on', on);
        s.setAttribute('aria-hidden', String(!on));
        s.tabIndex = on ? 0 : -1;
      });
      scDots.forEach((d, i) => d.setAttribute('aria-current', String(i === scCur)));
      const s = scSlides[scCur];
      if (scKind) scKind.textContent = s.dataset.kind;
      if (scTitle) scTitle.textContent = s.dataset.title;
      if (scDesc) scDesc.textContent = s.dataset.desc;
      if (scGo) { scGo.href = s.getAttribute('href'); scGo.setAttribute('aria-label', `Go to ${s.dataset.title}`); }
    };
    showSlide(0);
    scDots.forEach((d, i) => d.addEventListener('click', () => showSlide(i)));

    // Autoplay: the active dot's fill is the timer.
    const scHolds = new Set();
    const scHold = (reason, on) => {
      if (on) scHolds.add(reason); else scHolds.delete(reason);
      showcase.classList.toggle('is-held', scHolds.size > 0);
    };
    if (!reduceMotion) showcase.classList.add('is-auto');
    $('.sc-dots', showcase)?.addEventListener('animationend', (e) => {
      if (e.animationName !== 'pa-progress' || scHolds.size || !showcase.classList.contains('is-auto')) return;
      showSlide(scCur + 1);
    });
    showcase.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') scHold('hover', true); });
    showcase.addEventListener('pointerleave', () => scHold('hover', false));
    showcase.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) scHold('focus', true); });
    showcase.addEventListener('focusout', (e) => { if (!showcase.contains(e.relatedTarget)) scHold('focus', false); });
    document.addEventListener('visibilitychange', () => scHold('tab', document.hidden));
    const scIO = new IntersectionObserver(([en]) => scHold('offscreen', !en.isIntersecting), { threshold: 0.3 });
    scIO.observe(showcase);
  }

  /* ---------- SmartPropertyPH case-study tabs ---------- */
  const spTabs = $$('.sp-case .sp-tab'); // scoped: other tab groups reuse the .sp-tab style
  const spFrame = $('#spFrame');
  const spUrl = $('.sp-url');
  const selectSpTab = (tab, focus = false) => {
    spTabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    if (spFrame) {
      spFrame.dataset.tab = tab.dataset.tab;
      spFrame.setAttribute('aria-labelledby', tab.id);
    }
    if (spUrl) spUrl.textContent = tab.dataset.url;
    if (focus) tab.focus();
  };
  spTabs.forEach((t, k) => {
    t.addEventListener('click', () => selectSpTab(t));
    t.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      selectSpTab(spTabs[(k + d + spTabs.length) % spTabs.length], true);
    });
  });

  /* ---------- Private client app: guided demo ---------- */
  const ap = $('#mobile-app');
  if (ap) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const SCENE_MS = 7500;
    const BEATS = [900, 4200]; // when lens 1 and lens 2 open within a scene
    const steps = $$('.ap-step', ap);
    const stage = $('#apStage');
    const tilt = $('.ap-tilt', ap);
    const glare = $('.ap-glare', ap);
    const diagram = $('.ap-diagram', ap);
    const chips = $$('.ap-chip', ap);
    const pauseBtn = $('.ap-pause', ap);
    let index = 0;
    let elapsed = 0;
    let auto = !reduce;   // moves on by itself until the visitor takes over
    let paused = false;
    let visible = false;

    const highlight = (name) => {
      diagram.classList.toggle('has-hit', !!name);
      $$('.ap-node', diagram).forEach((n) => n.classList.toggle('is-hit', n.dataset.node === name));
      chips.forEach((c) => c.classList.toggle('is-hit', c.dataset.node === name));
    };
    const show = (k, focus = false) => {
      index = (k + steps.length) % steps.length;
      elapsed = 0;
      steps.forEach((s, n) => {
        const on = n === index;
        s.setAttribute('aria-selected', String(on));
        s.tabIndex = on ? 0 : -1;
        $('.ap-bar', s).style.transform = 'scaleX(0)';
      });
      ap.dataset.beat = reduce && steps[index].dataset.scene !== 'hood' ? 1 : 0;
      ap.dataset.scene = steps[index].dataset.scene;
      stage.setAttribute('aria-labelledby', steps[index].id);
      if (focus) steps[index].focus();
    };
    const sync = () => {
      ap.classList.toggle('is-auto', auto);
      ap.classList.toggle('is-live', visible && !paused);
      pauseBtn.classList.toggle('is-off', !auto);
      pauseBtn.textContent = paused ? 'Play demo' : 'Pause demo';
    };
    const pick = (k, focus) => { auto = false; paused = false; highlight(null); show(k, focus); sync(); };

    steps.forEach((s, k) => {
      s.addEventListener('click', () => pick(k));
      s.addEventListener('keydown', (e) => {
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        pick(k + d, true);
      });
    });
    pauseBtn.addEventListener('click', () => { paused = !paused; sync(); });

    // Chips turn the phone over and light up their part of the diagram.
    const hood = steps.findIndex((s) => s.dataset.scene === 'hood');
    let hoverTimer;
    const reveal = (c) => { if (index !== hood || auto) pick(hood); highlight(c.dataset.node); };
    chips.forEach((c) => {
      c.addEventListener('click', () => { clearTimeout(hoverTimer); reveal(c); });
      c.addEventListener('pointerenter', (e) => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => reveal(c), 140); // ignore a cursor just passing over
      });
      c.addEventListener('pointerleave', (e) => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(hoverTimer);
        highlight(null);
      });
    });

    // Swipe on touch screens.
    let startX = null;
    let startY = 0;
    stage.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; startY = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener('touchend', (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      startX = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) pick(index + (dx < 0 ? 1 : -1));
    }, { passive: true });

    if (!reduce) {
      // Tilt towards the cursor, with a reflection that follows it.
      ap.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = stage.getBoundingClientRect();
        const clamp = (v) => Math.max(-1, Math.min(1, v));
        const x = clamp((e.clientX - r.left - r.width / 2) / r.width);
        const y = clamp((e.clientY - r.top - r.height / 2) / r.height);
        tilt.style.transform = `rotateX(${(y * -8).toFixed(2)}deg) rotateY(${(x * 11).toFixed(2)}deg)`;
        glare.style.transform = `translate(${(x * 25).toFixed(1)}%, ${(y * 25).toFixed(1)}%)`;
        glare.style.opacity = 1;
      });
      ap.addEventListener('pointerleave', () => { tilt.style.transform = ''; glare.style.opacity = 0; });

      let timer;
      const TICK = 100;
      const tick = () => {
        if (paused || document.hidden) return;
        elapsed += TICK;
        if (auto && elapsed >= SCENE_MS) return show(index + 1);
        if (index !== hood) {
          const beat = String(BEATS.filter((b) => elapsed >= b).length);
          if (ap.dataset.beat !== beat) ap.dataset.beat = beat;
        }
        if (auto) $('.ap-bar', steps[index]).style.transform = `scaleX(${Math.min(1, elapsed / SCENE_MS)})`;
      };
      new IntersectionObserver(([en]) => {
        visible = en.isIntersecting;
        clearInterval(timer);
        if (visible) timer = setInterval(tick, TICK);
        sync();
      }, { threshold: 0.35 }).observe(stage);
    }
    show(0);
    sync();
  }

  /* ---------- Social & content: reels, graphics, lightbox ---------- */
  const lightbox = $('#lightbox');
  const lightboxBody = lightbox?.querySelector('.lightbox-body');

  // Infinite loops: surround the real items with one copy on each side. Once scrolling settles inside a copy,
  // jump (invisibly, to the identical real item). Copies are hidden from screen readers and the tab order.
  const loopify = (track) => {
    if (!track) return 0;
    const items = [...track.children];
    const copy = () => items.map((el) => {
      const c = el.cloneNode(true);
      c.classList.add('is-clone');
      c.setAttribute('aria-hidden', 'true');
      c.querySelectorAll('button, a').forEach((b) => { b.tabIndex = -1; });
      return c;
    });
    track.prepend(...copy());
    track.append(...copy());
    return items.length;
  };
  const onSettle = (el, fn) => {
    if ('onscrollend' in window) { el.addEventListener('scrollend', fn); return; }
    let t;
    el.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(fn, 160); }, { passive: true });
  };
  const reelCount = loopify($('.reels'));
  const reelCards = $$('.reel-card'); // includes the copies, so they get previews and the lightbox too

  // Silent preview on hover (desktop only; touch screens show the cover until tapped).
  const stopPreview = (card) => {
    const v = card.querySelector('video');
    card.classList.remove('playing');
    v?.pause();
  };
  if (canHover && !reduceMotion) {
    reelCards.forEach((card) => {
      const v = card.querySelector('video');
      card.addEventListener('pointerenter', () => {
        if (!v.src) v.src = v.dataset.src;
        v.currentTime = 0;
        v.play().then(() => card.classList.add('playing')).catch(() => {});
      });
      card.addEventListener('pointerleave', () => stopPreview(card));
    });
  }

  // Lightbox: full video with sound, or a graphic at full size.
  // Images in the viewer get cursor interaction: 3D tilt + glare that follow the pointer,
  // click to zoom at that spot, then move to pan; click again to zoom out. Touch: tap to zoom, drag to pan.
  const ZOOM = 2.2;
  const makeInteractive = (img) => {
    const stage = document.createElement('div');
    stage.className = 'lb-stage';
    const card = document.createElement('div');
    card.className = 'lb-card';
    const glare = document.createElement('span');
    glare.className = 'lb-glare';
    glare.setAttribute('aria-hidden', 'true');
    const hint = document.createElement('p');
    hint.className = 'lb-hint';
    hint.textContent = canHover ? 'Click to zoom · Esc to close' : 'Tap to zoom · drag to look around';
    card.append(img, glare);
    stage.append(card, hint);

    let zoomed = false;
    const pos = (e) => {
      const r = card.getBoundingClientRect();
      return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
    };
    const setOrigin = ({ x, y }) => card.style.setProperty('--o', `${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%`);
    const setTilt = ({ x, y }) => {
      if (reduceMotion || zoomed) return;
      card.style.setProperty('--rx', `${((0.5 - y) * 10).toFixed(2)}deg`);
      card.style.setProperty('--ry', `${((x - 0.5) * 12).toFixed(2)}deg`);
      card.style.setProperty('--g', `${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%`);
    };
    const resetTilt = () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); };
    const setZoom = (on, p) => {
      zoomed = on;
      if (p) setOrigin(p);
      card.classList.toggle('is-zoomed', on);
      if (on) resetTilt();
      hint.classList.add('is-gone');
    };

    card.addEventListener('pointermove', (e) => {
      const p = pos(e);
      if (zoomed) setOrigin(p); else if (e.pointerType === 'mouse') setTilt(p);
    });
    card.addEventListener('pointerleave', () => { if (!zoomed) resetTilt(); });
    card.addEventListener('click', (e) => { e.stopPropagation(); setZoom(!zoomed, pos(e)); });
    return stage;
  };

  const openLightbox = (node) => {
    if (!lightbox || !lightboxBody) return;
    reelCards.forEach(stopPreview);
    lightboxBody.replaceChildren(node.tagName === 'IMG' ? makeInteractive(node) : node);
    lightbox.showModal();
  };
  reelCards.forEach((card) => card.addEventListener('click', () => {
    const v = document.createElement('video');
    v.src = card.dataset.video;
    v.poster = card.querySelector('img')?.src || '';
    v.controls = true;
    v.autoplay = true;
    v.playsInline = true;
    v.setAttribute('aria-label', card.getAttribute('aria-label')?.replace('Play video: ', '') || 'Video');
    openLightbox(v);
  }));
  $$('.shot').forEach((btn) => {
    const thumb = btn.querySelector('img');
    btn.setAttribute('aria-label', `View full size: ${thumb?.alt || 'graphic'}`);
    btn.addEventListener('click', () => {
      const img = document.createElement('img');
      img.src = btn.dataset.img;
      img.alt = thumb?.alt || '';
      openLightbox(img);
    });
  });
  lightbox?.querySelector('.lightbox-close')?.addEventListener('click', () => lightbox.close());
  lightbox?.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); }); // backdrop
  lightbox?.addEventListener('close', () => lightboxBody.replaceChildren());                 // stops video

  // Reels strip: one card per step, looping forever in both directions (arrows never disable).
  const reelTrack = $('.reels');
  const reelPrev = $('.reel-prev');
  const reelNext = $('.reel-next');
  const reelStep = () => reelTrack.querySelector('.reel').offsetWidth + parseFloat(getComputedStyle(reelTrack).columnGap || 0);
  reelPrev?.addEventListener('click', () => reelTrack.scrollBy({ left: -reelStep() }));
  reelNext?.addEventListener('click', () => reelTrack.scrollBy({ left: reelStep() }));
  if (reelTrack && reelCount) {
    const reelItems = [...reelTrack.children];
    const reelSetW = () => reelItems[reelCount].offsetLeft - reelItems[0].offsetLeft;
    // Keep the scroll position inside the real set: [setW, 2*setW).
    onSettle(reelTrack, () => {
      const w = reelSetW();
      const x = reelTrack.scrollLeft;
      if (x < w - 2) reelTrack.scrollTo({ left: x + w, behavior: 'instant' });
      else if (x >= 2 * w - 2) reelTrack.scrollTo({ left: x - w, behavior: 'instant' });
    });
    const reelRO = new ResizeObserver(() => reelTrack.scrollTo({ left: reelSetW(), behavior: 'instant' }));
    reelRO.observe(reelTrack);
  }

  /* ---------- Punk Archives carousel ---------- */
  // Open a graphic in the lightbox; with View Transitions the thumbnail morphs into place.
  const morphOpen = (thumb, fullSrc) => {
    const img = document.createElement('img');
    img.className = 'pa-full';
    img.src = thumb.currentSrc || thumb.src; // cached thumb first, so the morph has pixels instantly
    img.alt = thumb.alt;
    img.width = +thumb.getAttribute('width');
    img.height = +thumb.getAttribute('height');
    const full = new Image();
    full.src = fullSrc;
    full.decode().then(() => { img.src = fullSrc; }).catch(() => {});
    if (!document.startViewTransition || reduceMotion) return openLightbox(img);
    thumb.style.viewTransitionName = 'pa-hero';
    const vt = document.startViewTransition(() => {
      thumb.style.viewTransitionName = '';
      img.style.viewTransitionName = 'pa-hero';
      openLightbox(img);
    });
    vt.finished.finally(() => { img.style.viewTransitionName = ''; });
  };

  const paTrack = $('#paTrack');
  if (paTrack) {
    const n = loopify(paTrack);          // real slides; copies sit at [0, n) and [2n, 3n)
    const slides = [...paTrack.children];
    const prevBtn = $('.pa-prev');
    const nextBtn = $('.pa-next');
    const counter = $('.pa-current');
    const dotsWrap = $('.pa-dots');
    let active = -1;

    const centerOf = (el) => el.offsetLeft + el.offsetWidth / 2;
    function goTo(k, smooth = true) {
      const i = Math.max(0, Math.min(slides.length - 1, k));
      paTrack.scrollTo({ left: centerOf(slides[i]) - paTrack.clientWidth / 2, behavior: smooth && !reduceMotion ? 'smooth' : 'instant' });
    }
    const dots = Array.from({ length: n }, (_, k) => {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = 'pa-dot';
      d.setAttribute('aria-label', `Show graphic ${k + 1}`);
      // Go to whichever copy of slide k is nearest, so the carousel takes the short way round.
      d.addEventListener('click', () => goTo([k, k + n, k + 2 * n].reduce((a, b) => (Math.abs(b - active) < Math.abs(a - active) ? b : a))));
      dotsWrap?.append(d);
      return d;
    });

    // Whichever slide is nearest the centre is "active": drives dots, counter, buttons and the fallback styling.
    const syncPa = () => {
      const mid = paTrack.scrollLeft + paTrack.clientWidth / 2;
      let best = 0;
      let bestDist = Infinity;
      slides.forEach((s, k) => { const d = Math.abs(centerOf(s) - mid); if (d < bestDist) { bestDist = d; best = k; } });
      if (best === active) return;
      active = best;
      slides.forEach((s, k) => s.classList.toggle('is-active', k === best));
      dots.forEach((d, k) => d.setAttribute('aria-current', String(k === best % n)));
      if (counter) counter.textContent = (best % n) + 1;
    };
    // Loop: when scrolling settles on a copy, jump to the identical real slide.
    const paSetW = () => slides[n].offsetLeft - slides[0].offsetLeft;
    onSettle(paTrack, () => {
      if (paTrack.classList.contains('is-dragging')) return;
      syncPa();
      if (active < n) paTrack.scrollTo({ left: paTrack.scrollLeft + paSetW(), behavior: 'instant' });
      else if (active >= 2 * n) paTrack.scrollTo({ left: paTrack.scrollLeft - paSetW(), behavior: 'instant' });
    });
    let paTick = false;
    paTrack.addEventListener('scroll', () => {
      if (paTick) return;
      paTick = true;
      requestAnimationFrame(() => { paTick = false; syncPa(); });
    }, { passive: true });

    prevBtn?.addEventListener('click', () => goTo(active - 1));
    nextBtn?.addEventListener('click', () => goTo(active + 1));
    paTrack.addEventListener('keydown', (e) => {
      const keys = { ArrowRight: active + 1, ArrowLeft: active - 1, Home: n, End: 2 * n - 1 };
      if (!(e.key in keys)) return;
      e.preventDefault();
      goTo(keys[e.key]);
    });

    // Mouse drag to scroll (touch already swipes natively).
    let drag = null;
    let dragged = false;
    paTrack.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, left: paTrack.scrollLeft, id: e.pointerId };
      dragged = false;
    });
    paTrack.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!dragged && Math.abs(dx) > 6) {
        dragged = true;
        paTrack.classList.add('is-dragging');
        paTrack.setPointerCapture(drag.id);
      }
      if (dragged) paTrack.scrollLeft = drag.left - dx;
    });
    const endDrag = () => {
      if (!drag) return;
      drag = null;
      if (!dragged) return;
      paTrack.classList.remove('is-dragging');
      syncPa();
      goTo(active);
      setTimeout(() => { dragged = false; }, 0); // swallow the click that ends a drag
    };
    paTrack.addEventListener('pointerup', endDrag);
    paTrack.addEventListener('pointercancel', endDrag);

    // Side slide: bring it to the centre. Centre slide: open it.
    slides.forEach((s, k) => {
      const card = s.querySelector('.pa-card');
      card.addEventListener('click', () => {
        if (dragged) return;
        if (k !== active) return goTo(k);
        morphOpen(card.querySelector('img'), card.dataset.img);
      });
    });

    // Autoplay. The active dot's progress animation is the timer: when it ends, advance.
    // Pausing just freezes that animation, so the bar and the timing always agree.
    const paWrap = paTrack.closest('.pa-wrap');
    const toggle = $('.pa-toggle');
    const holds = new Set();
    const setAuto = (on) => {
      paWrap?.classList.toggle('is-auto', on);
      toggle?.setAttribute('aria-label', on ? 'Pause autoplay' : 'Play autoplay');
    };
    const hold = (reason, on) => {
      if (on) holds.add(reason); else holds.delete(reason);
      paWrap?.classList.toggle('is-held', holds.size > 0);
    };
    setAuto(!reduceMotion);
    toggle?.addEventListener('click', () => setAuto(!paWrap.classList.contains('is-auto')));
    dotsWrap?.addEventListener('animationend', (e) => {
      if (e.animationName !== 'pa-progress' || !paWrap?.classList.contains('is-auto') || holds.size) return;
      goTo(active + 1); // the loop wraps it seamlessly
    });

    // Pause while the visitor is looking at or using it, or can't see it.
    paWrap?.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hold('hover', true); });
    paWrap?.addEventListener('pointerleave', () => hold('hover', false));
    paWrap?.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) hold('focus', true); });
    paWrap?.addEventListener('focusout', (e) => { if (!paWrap.contains(e.relatedTarget)) hold('focus', false); });
    paTrack.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') hold('touch', true); });
    addEventListener('pointerup', () => hold('touch', false));
    addEventListener('pointercancel', () => hold('touch', false));
    paTrack.addEventListener('click', () => { if (lightbox?.open) hold('lightbox', true); });
    lightbox?.addEventListener('close', () => hold('lightbox', false));
    document.addEventListener('visibilitychange', () => hold('tab', document.hidden));
    const paIO = new IntersectionObserver(([en]) => hold('offscreen', !en.isIntersecting), { threshold: 0.3 });
    paIO.observe(paTrack);

    const paRO = new ResizeObserver(() => { goTo(active < 0 ? n : active, false); syncPa(); });
    paRO.observe(paTrack);
  }

  /* ---------- About portrait: role chips shift with the cursor (parallax) ---------- */
  const aboutPortrait = $('.about-portrait');
  if (aboutPortrait && canHover && !reduceMotion) {
    aboutPortrait.addEventListener('pointermove', (e) => {
      const r = aboutPortrait.getBoundingClientRect();
      aboutPortrait.style.setProperty('--px', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
      aboutPortrait.style.setProperty('--py', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
    });
    aboutPortrait.addEventListener('pointerleave', () => {
      aboutPortrait.style.setProperty('--px', '0');
      aboutPortrait.style.setProperty('--py', '0');
    });
  }

  /* ---------- Capabilities tabs (Build | Grow) ---------- */
  const capTabs = $$('.cap-tabs [role="tab"]');
  const capCards = $$('.cap');
  const capPanel = $('#capPanel');
  const showCapGroup = (tab, focus = false) => {
    const group = tab.dataset.tab;
    capCards.forEach((c) => { c.hidden = c.dataset.track !== group; });
    capTabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    capPanel?.setAttribute('aria-labelledby', tab.id);
    if (capPanel) capPanel.scrollLeft = 0; // phone swipe strip starts at the first card
    if (focus) tab.focus();
  };
  const switchCapGroup = (tab, focus) => {
    if (tab.getAttribute('aria-selected') === 'true') return;
    if (document.startViewTransition && !reduceMotion) document.startViewTransition(() => showCapGroup(tab, focus));
    else showCapGroup(tab, focus);
  };
  capTabs.forEach((t, k) => {
    t.addEventListener('click', () => switchCapGroup(t));
    t.addEventListener('keydown', (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      switchCapGroup(capTabs[(k + d + capTabs.length) % capTabs.length], true);
    });
  });

  /* ---------- Footer year ---------- */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
