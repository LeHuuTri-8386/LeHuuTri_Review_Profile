(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s) => document.querySelector(s);

  /* ---------- Percentage loader (once per tab, click/key to skip) ---------- */
  (function boot() {
    let seen = false;
    try { seen = sessionStorage.getItem('hud-boot'); } catch (e) {}
    if (seen || RM) return;
    const el = document.createElement('div');
    el.id = 'boot';
    el.innerHTML = '<div class="n"><span>0</span><i>%</i></div><div class="bar"><b></b></div><small>Loading assets…</small>';
    document.body.appendChild(el);
    const num = el.querySelector('span'), fill = el.querySelector('b');
    let done = false;
    const end = () => {
      if (done) return;
      done = true;
      try { sessionStorage.setItem('hud-boot', '1'); } catch (e) {}
      el.classList.add('out');
      setTimeout(() => el.remove(), 550);
    };
    el.addEventListener('click', end);
    addEventListener('keydown', end, { once: true });
    const t0 = performance.now();
    (function tick(t) {
      if (done) return;
      const p = Math.min((t - t0) / 1600, 1), e = 1 - Math.pow(1 - p, 2);
      num.textContent = Math.floor(e * 100);
      fill.style.width = e * 100 + '%';
      if (p < 1) requestAnimationFrame(tick); else setTimeout(end, 250);
    })(t0);
    setTimeout(end, 3500); // hard stop
  })();

  /* ---------- Starfield + shooting stars ---------- */
  (function stars() {
    const c = document.createElement('canvas');
    c.id = 'stars';
    document.body.prepend(c);
    const x = c.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 1.5);
    let w, h, S = [], sh = null;
    function size() {
      w = innerWidth; h = innerHeight;
      c.width = w * dpr; c.height = h * dpr;
      c.style.width = w + 'px'; c.style.height = h + 'px';
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      S = Array.from({ length: Math.round(w * h / 9000) }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: Math.random() * 1.2 + .3, a: Math.random() * .7 + .2, v: Math.random() * .08 + .02
      }));
    }
    size();
    addEventListener('resize', size);
    function draw() {
      x.clearRect(0, 0, w, h);
      x.fillStyle = '#cfe0ff';
      for (const s of S) {
        if (!RM) { s.y += s.v; if (s.y > h) s.y = 0; }
        x.globalAlpha = s.a;
        x.fillRect(s.x, s.y, s.r, s.r);
      }
      if (!RM) {
        if (!sh && Math.random() < .004) sh = { x: w * (.3 + Math.random() * .8), y: -10 };
        if (sh) {
          sh.x -= 7; sh.y += 5;
          const g = x.createLinearGradient(sh.x, sh.y, sh.x + 70, sh.y - 50);
          g.addColorStop(0, 'rgba(170,200,255,1)');
          g.addColorStop(1, 'rgba(170,200,255,0)');
          x.globalAlpha = 1; x.strokeStyle = g; x.lineWidth = 1.5;
          x.beginPath(); x.moveTo(sh.x, sh.y); x.lineTo(sh.x + 70, sh.y - 50); x.stroke();
          if (sh.x < -80 || sh.y > h + 20) sh = null;
        }
        requestAnimationFrame(draw);
      }
    }
    draw();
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
    if (RM || e.pointerType !== 'mouse' || !c.classList.contains('proj-card')) return;
    c.classList.add('tilt');
    c.style.setProperty('--ry', (((e.clientX - r.left) / r.width - .5) * 14).toFixed(2) + 'deg');
    c.style.setProperty('--rx', ((.5 - (e.clientY - r.top) / r.height) * 14).toFixed(2) + 'deg');
  }, { passive: true });
  /* 3D tilt: reset when the pointer leaves a project card */
  document.addEventListener('pointerout', (e) => {
    const c = e.target.closest && e.target.closest('.proj-card');
    if (c && !c.contains(e.relatedTarget)) {
      c.classList.remove('tilt');
      c.style.removeProperty('--rx');
      c.style.removeProperty('--ry');
    }
  });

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

  /* ---------- Portfolio tabs: Projects / Certificates / Tech Stack ---------- */
  (function tabs() {
    const grid = $('#projGrid');
    if (!grid) return;
    let tab = 'p';
    const bar = document.createElement('div'); bar.className = 'pf-tabs'; bar.id = 'pfTabs';
    const certs = document.createElement('div'); certs.className = 'pf-panel'; certs.id = 'pfCerts';
    const tech = document.createElement('div'); tech.className = 'pf-panel pf-tech'; tech.id = 'pfTech';
    grid.before(bar); grid.after(certs, tech);
    const vi = () => typeof currentLang !== 'undefined' && currentLang === 'vi';
    const L = () => vi() ? { p: 'Dự án', c: 'Chứng chỉ', t: 'Công nghệ' } : { p: 'Projects', c: 'Certificates', t: 'Tech Stack' };
    function show() {
      grid.style.display = tab === 'p' ? '' : 'none';
      certs.hidden = tab !== 'c';
      tech.hidden = tab !== 't';
      bar.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.k === tab));
    }
    function build() {
      const l = L();
      bar.innerHTML = ['p', 'c', 't'].map((k) => `<button data-k="${k}">${l[k]}</button>`).join('');
      bar.querySelectorAll('button').forEach((b) => b.onclick = () => { tab = b.dataset.k; show(); });
      // Certificates: images from the slider + the cert cards
      const imgs = [...document.querySelectorAll('#certSlider img')].map((i) => `<img src="${i.src}" alt="Certificate" loading="lazy">`).join('');
      const cards = [...document.querySelectorAll('#certList .cert-item')].map((c) => `<div class="cert-item">${c.innerHTML}</div>`).join('');
      certs.innerHTML = (imgs ? `<div class="pf-imgs">${imgs}</div>` : '') + `<div class="pf-cards">${cards}</div>`;
      // Tech stack: unique stack tags + skills
      const names = [...new Set([...grid.querySelectorAll('.stack-tag'), ...document.querySelectorAll('#skillsGrid .skill-name')]
        .map((e) => e.textContent.trim()).filter(Boolean))];
      tech.innerHTML = names.map((n) => {
        const w = n.split(/\s+/), ab = w.length > 1 ? (w[0][0] + w[1][0]).toUpperCase() : n.slice(0, 2);
        let hsh = 0; for (const ch of n) hsh = (hsh * 31 + ch.charCodeAt(0)) % 360;
        return `<div class="pf-tile"><span style="--h:${hsh}">${ab}</span><b>${n}</b></div>`;
      }).join('');
      show();
    }
    let t2;
    new MutationObserver(() => { clearTimeout(t2); t2 = setTimeout(build, 60); }).observe(grid, { childList: true });
    if (grid.children.length) build();
  })();
})();
