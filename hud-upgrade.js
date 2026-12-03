(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => document.querySelector(s);

  /* ---------- Boot sequence (once per tab, click/key to skip) ---------- */
  (function boot() {
    let seen = false;
    try { seen = sessionStorage.getItem('hud-boot'); } catch (e) {}
    if (seen || RM) return;
    const el = document.createElement('div');
    el.id = 'boot';
    el.innerHTML = '<pre></pre><small>click or press any key to skip</small>';
    document.body.appendChild(el);
    const pre = el.firstChild;
    const lines = [
      '> LHT-OS 4.2  //  loading profile',
      '> mounting /home/tri ................ ok',
      '> linking services [DNS][DHCP][FTP] . ok',
      '> cloud uplink: aws ................. ok',
      '> access granted'
    ];
    let i = 0, done = false;
    const end = () => {
      if (done) return;
      done = true;
      try { sessionStorage.setItem('hud-boot', '1'); } catch (e) {}
      el.classList.add('out');
      setTimeout(() => el.remove(), 500);
    };
    el.addEventListener('click', end);
    addEventListener('keydown', end, { once: true });
    (function next() {
      if (done) return;
      if (i >= lines.length) return void setTimeout(end, 350);
      pre.textContent += lines[i++] + '\n';
      setTimeout(next, 260);
    })();
    setTimeout(end, 3500); // hard stop
  })();

  /* ---------- Text decode effect + stat counters (on first view) ---------- */
  const CH = '01<>/\\[]{}#$%&*+=';
  function scramble(el) {
    if (RM) return;
    const txt = el.textContent;
    let f = 0, last = txt;
    const t = setInterval(() => {
      if (el.textContent !== last) return clearInterval(t); // content changed (language switch)
      f++;
      const k = Math.floor(txt.length * f / 22);
      last = f >= 22 ? txt : txt.split('').map((c, i) => (i < k || c === ' ') ? c : CH[Math.random() * CH.length | 0]).join('');
      el.textContent = last;
      if (f >= 22) clearInterval(t);
    }, 35);
  }
  function count(el) {
    const tn = el.firstChild;
    if (RM || !tn || tn.nodeType !== 3) return;
    const end = +tn.nodeValue;
    if (!end) return;
    const t0 = performance.now();
    (function step(t) {
      const p = Math.min((t - t0) / 900, 1);
      tn.nodeValue = Math.round(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    e.target.classList.contains('stat-num') ? count(e.target) : scramble(e.target);
  }), { threshold: 0.6 });

  /* ---------- Hero name + observe freshly rendered nodes ---------- */
  function scan() {
    document.querySelectorAll('.stat-num:not([data-o]), .sec-title:not([data-o]), #heroRole:not([data-o])')
      .forEach((e) => { e.dataset.o = 1; io.observe(e); });
    const nm = $('#infoTable .info-val');
    if (!nm || !nm.textContent) return;
    let h = $('.hero-name');
    if (!h) {
      h = document.createElement('h1');
      h.className = 'hero-name';
      $('#heroRole').before(h);
    }
    if (h.textContent !== nm.textContent) {
      h.textContent = nm.textContent;
      h.dataset.text = nm.textContent;
    }
  }
  let tm;
  const mo = new MutationObserver(() => { clearTimeout(tm); tm = setTimeout(scan, 50); });
  ['#infoTable', '#aboutStats'].forEach((s) => { const n = $(s); if (n) mo.observe(n, { childList: true, subtree: true }); });
  scan();

  if (!RM) setInterval(() => {
    const h = $('.hero-name');
    if (!h) return;
    h.classList.add('glitch');
    setTimeout(() => h.classList.remove('glitch'), 280);
  }, 7000);

  /* ---------- Card spotlight follows the cursor ---------- */
  addEventListener('pointermove', (e) => {
    const c = e.target.closest && e.target.closest('.skill-card, .stat-box, .proj-card, .cert-item, .c-item');
    if (!c) return;
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    c.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  /* ---------- Scroll progress + status chip ---------- */
  const bar = document.createElement('div');
  bar.id = 'hud-progress';
  const chip = document.createElement('div');
  chip.id = 'hud-status';
  document.body.append(bar, chip);
  const clock = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour12: false });
  const sec = () => {
    const a = $('#navLinks a.active');
    return a ? a.getAttribute('href').slice(1) : 'home';
  };
  const paint = () => { chip.innerHTML = `<b>●</b> online · sec/${sec()} · ${clock()} ict`; };
  addEventListener('scroll', () => {
    const h = document.documentElement;
    bar.style.transform = `scaleX(${scrollY / ((h.scrollHeight - innerHeight) || 1)})`;
  }, { passive: true });
  paint();
  setInterval(paint, 1000);
})();
