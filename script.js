/* ==========================================================================
   Lic. Rodolfo Ruiz Álvarez · Defensa Penal · Cancún
   JS vanilla. Sin librerías: canvas 2D, SVG, rAF e IntersectionObserver.
   ========================================================================== */

// Número de WhatsApp en formato internacional sin "+" (52 + 10 dígitos).
// Si queda vacío, el botón flotante y el envío del formulario se ocultan.
const WHATSAPP_NUMBER = "529983240118";

(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const pinMQ = matchMedia('(min-width: 1100px) and (prefers-reduced-motion: no-preference)');
  const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('[' + name + ']', e); } };

  /* ---------------- WhatsApp ---------------- */
  const hasWA = /^\d{10,15}$/.test(WHATSAPP_NUMBER);
  const waURL = (msg) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  safe('wa', () => {
    if (!hasWA) {
      root.classList.add('no-wa');
      const n = $('#noWa'); if (n) n.hidden = false;
      return;
    }
    $$('[data-wa]').forEach((a) => {
      a.href = waURL(a.dataset.msg || 'Hola Lic. Ruiz, quisiera contarle mi caso.');
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    });
  });

  /* ---------------- Cargador ---------------- */
  const loader = $('#loader');
  let loaded = false;
  const finishLoad = () => {
    if (loaded) return; loaded = true;
    document.body.classList.add('loaded');
    setTimeout(() => { if (loader) loader.remove(); }, 650);
  };
  safe('loader', () => {
    if (!loader) { finishLoad(); return; }
    loader.style.animation = 'none'; // JS manda; el respaldo CSS solo actúa sin JS
    const num = $('#ldNum'), bar = $('#ldBar'), msg = $('#ldMsg');
    const msgs = ['Verificando cédula 7285368…', 'Preparando la audiencia…', 'Listo'];
    const t0 = performance.now();
    const dur = reduce ? 400 : 1700;
    let mi = -1;
    const step = (t) => {
      const p = clamp((t - t0) / dur);
      const v = Math.round(p * 100);
      if (num) num.textContent = String(v).padStart(3, '0');
      if (bar) bar.style.width = v + '%';
      const k = Math.min(2, Math.floor((t - t0) / (reduce ? 150 : 500)));
      if (k !== mi && msg) { mi = k; msg.textContent = msgs[k]; }
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(() => {
      loader.classList.add('out');
      if (reduce) {
        loader.style.transition = 'opacity .6s'; loader.style.opacity = '0';
        finishLoad();
        return;
      }
      setTimeout(() => { loader.classList.add('open'); finishLoad(); }, 120);
    }, reduce ? 500 : 1780);
    setTimeout(finishLoad, 2300); // respaldo
  });

  /* ---------------- Utilidades de scroll ---------------- */
  const progressBar = $('#progress');
  const hdr = $('#hdr');
  let lastY = scrollY;
  const secs = ['postura', 'frentes', 'urgencia', 'proceso', 'sala', 'metodo', 'compromisos', 'cedula', 'faq', 'contacto']
    .map((id) => document.getElementById(id));
  const sideLinks = $$('#side a');
  const side = $('#side');
  const darkIds = new Set(['postura', 'metodo', 'faq']);

  const updateChrome = () => {
    const y = scrollY;
    const max = root.scrollHeight - innerHeight;
    if (progressBar) progressBar.style.transform = `scaleX(${max > 0 ? clamp(y / max) : 0})`;
    if (hdr) {
      hdr.classList.toggle('solid', y > 40);
      const menuOpen = root.classList.contains('menu-open');
      hdr.classList.toggle('hide', !menuOpen && y > 160 && y > lastY + 4);
      if (y < lastY - 4 || y < 160) hdr.classList.remove('hide');
    }
    lastY = y;
    // foja activa por geometría
    let active = null;
    const mid = innerHeight * 0.5;
    secs.forEach((s) => { if (!s) return; const r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) active = s.id; });
    sideLinks.forEach((a) => a.classList.toggle('on', a.dataset.t === active));
    if (side) side.classList.toggle('dk', darkIds.has(active));
  };

  /* ---------------- Menú móvil ---------------- */
  safe('menu', () => {
    const b = $('#burger'), m = $('#menu');
    if (!b || !m) return;
    const set = (open) => {
      root.classList.toggle('menu-open', open);
      document.body.classList.toggle('lock', open);
      b.setAttribute('aria-expanded', String(open));
      b.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      m.setAttribute('aria-hidden', String(!open));
    };
    b.addEventListener('click', () => set(!root.classList.contains('menu-open')));
    $$('a', m).forEach((a) => a.addEventListener('click', () => set(false)));
    addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    matchMedia('(min-width:1100px)').addEventListener('change', () => set(false));
  });

  /* ---------------- Revelados (IO + geometría) ---------------- */
  const revealSel = '.rv, .steps, .fr';
  const reveal = (el) => { el.classList.add('in', 'drawn'); };
  safe('reveal', () => {
    $$('.steps .step').forEach((s, i) => s.style.setProperty('--k', i));
    // tarjetas de proceso: solo se revelan por scroll cuando no hay pin
    if (!pinMQ.matches) $$('.pc').forEach((c, i) => { c.classList.add('rv'); c.style.setProperty('--x', i % 2 ? '24px' : '-24px'); });
    const els = $$(revealSel);
    if (reduce || !('IntersectionObserver' in window)) { els.forEach(reveal); return; }
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    els.forEach((e) => io.observe(e));
  });
  const revealGeo = () => {
    const h = innerHeight;
    $$(revealSel).forEach((el) => {
      if (el.classList.contains('in') && el.classList.contains('drawn')) return;
      const r = el.getBoundingClientRect();
      if (r.top < h * 0.94 && r.bottom > 0) reveal(el);
    });
  };

  /* ---------------- Hero: palabras, rotador, onda ---------------- */
  safe('hero', () => {
    $$('.h1 .w').forEach((w, i) => w.style.setProperty('--i', i));
    // rotador
    const items = $$('#rot span');
    if (items.length > 1 && !reduce) {
      let i = 0;
      setInterval(() => {
        const cur = items[i];
        i = (i + 1) % items.length;
        const nxt = items[i];
        cur.classList.remove('on'); cur.classList.add('out');
        nxt.style.transition = 'none'; nxt.classList.remove('out');
        void nxt.offsetWidth; nxt.style.transition = '';
        nxt.classList.add('on');
        setTimeout(() => { cur.classList.remove('out'); }, 800);
      }, 2600);
    }
    // onda de voz
    const wave = $('#wave');
    if (wave) {
      const n = innerWidth >= 1100 ? 96 : 72;
      const frag = document.createDocumentFragment();
      for (let k = 0; k < n; k++) {
        const b = document.createElement('i');
        const env = 0.35 + 0.65 * Math.abs(Math.sin(k / n * Math.PI * 3.1 + 0.6));
        b.style.setProperty('--a', (2 + Math.random() * 14 * env) / 70);
        b.style.setProperty('--t', (0.9 + Math.random() * 1.6).toFixed(2) + 's');
        b.style.setProperty('--dl', (-Math.random() * 2).toFixed(2) + 's');
        b.style.height = (24 + env * 46) + 'px';
        frag.appendChild(b);
      }
      wave.appendChild(frag);
    }
    // balanza: inclinación 3D con el puntero (escritorio)
    const tilt = $('#balTilt'), hero = $('#inicio');
    if (tilt && hero && fine && !reduce) {
      hero.addEventListener('pointermove', (e) => {
        if (innerWidth < 1100) return;
        const r = hero.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        tilt.style.transform = `rotateY(${(x * 12).toFixed(2)}deg) rotateX(${(-y * 12).toFixed(2)}deg)`;
      });
      hero.addEventListener('pointerleave', () => { tilt.style.transform = ''; });
    }
  });

  /* ---------------- Hero: red de «datos de prueba» (canvas) ---------------- */
  safe('red', () => {
    const cv = $('#red'); if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    const hero = $('#inicio');
    let W = 0, H = 0, dpr = 1, nodes = [], pulses = [], running = true, visible = true, last = 0, nextPulse = 0;
    const mouse = { x: -999, y: -999 };
    const LINK = 130;
    const build = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      const r = hero.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = innerWidth >= 1100 ? 64 : 28;
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.5, vy: (Math.random() - 0.5) * 0.5,
        ph: Math.random() * Math.PI * 2, r: 1.2 + Math.random() * 1.6
      }));
    };
    const draw = (t, move = true) => {
      ctx.clearRect(0, 0, W, H);
      for (const n of nodes) {
        if (move) {
          n.x += n.vx * 0.5; n.y += n.vy * 0.5; // v ≤ .25 px/frame
          const dx = n.x - mouse.x, dy = n.y - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < 140 * 140 && d2 > 1) {
            const d = Math.sqrt(d2), f = (1 - d / 140) * 0.35;
            const sign = d < 60 ? 1 : -1; // repele cerca, atrae a media distancia
            n.x += (dx / d) * f * sign; n.y += (dy / d) * f * sign;
          }
          if (n.x < -10) n.x = W + 10; if (n.x > W + 10) n.x = -10;
          if (n.y < -10) n.y = H + 10; if (n.y > H + 10) n.y = -10;
        }
      }
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j];
          const dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
          if (d2 < LINK * LINK) {
            const al = (1 - Math.sqrt(d2) / LINK) * 0.38;
            ctx.strokeStyle = `rgba(201,162,75,${al.toFixed(3)})`;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      for (const n of nodes) {
        const beat = 0.55 + 0.45 * Math.sin(t / 700 + n.ph);
        ctx.fillStyle = `rgba(230,203,133,${(0.35 + 0.5 * beat).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r * (0.8 + 0.4 * beat), 0, 6.2832); ctx.fill();
      }
      // pulsos de verificación
      if (move && t > nextPulse) {
        nextPulse = t + 1400;
        for (let k = 0; k < 12; k++) {
          const a = nodes[(Math.random() * nodes.length) | 0], b = nodes[(Math.random() * nodes.length) | 0];
          if (!a || a === b) continue;
          const dx = a.x - b.x, dy = a.y - b.y;
          if (dx * dx + dy * dy < LINK * LINK) { pulses.push({ a, b, p: 0 }); break; }
        }
      }
      pulses = pulses.filter((q) => q.p < 1);
      for (const q of pulses) {
        if (move) q.p += 0.025;
        const x = lerp(q.a.x, q.b.x, q.p), y = lerp(q.a.y, q.b.y, q.p);
        const g = ctx.createRadialGradient(x, y, 0, x, y, 14);
        g.addColorStop(0, 'rgba(255,240,200,.95)'); g.addColorStop(1, 'rgba(201,162,75,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 14, 0, 6.2832); ctx.fill();
      }
    };
    const loop = (t) => {
      if (!running || !visible || document.hidden) { last = 0; return; }
      draw(t, true);
      requestAnimationFrame(loop);
    };
    const start = () => { if (reduce) return; if (!running) running = true; requestAnimationFrame(loop); };
    build();
    if (reduce) { draw(0, false); }
    addEventListener('resize', () => { build(); if (reduce) draw(0, false); });
    hero.addEventListener('pointermove', (e) => { const r = hero.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    hero.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((es) => { const v = es[0].isIntersecting; if (v && !visible) { visible = true; start(); } visible = v; }).observe(hero);
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
    start();
  });

  /* ---------------- Ticker: rellenar y duplicar ---------------- */
  safe('ticker', () => {
    $$('.mq-t').forEach((t) => {
      const g = $('.mq-g', t); if (!g) return;
      const base = g.innerHTML;
      let guard = 0;
      while (g.scrollWidth < innerWidth * 1.15 && guard++ < 6) g.insertAdjacentHTML('beforeend', base);
      const clone = g.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      t.appendChild(clone);
    });
  });

  /* ---------------- 01 Postura: palabras que se encienden ---------------- */
  let postWords = [], postEl = null;
  safe('postura', () => {
    postEl = $('.post-txt'); if (!postEl) return;
    const walk = (node, key) => {
      Array.from(node.childNodes).forEach((c) => {
        if (c.nodeType === 3) {
          const parts = c.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((p) => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span');
            s.className = 'pw' + (key ? ' k' : '');
            s.textContent = p;
            if (key) s.style.cssText = 'font-style:italic;color:#7A5C17';
            frag.appendChild(s); postWords.push(s);
          });
          c.replaceWith(frag);
        } else if (c.nodeType === 1) walk(c, key || c.classList.contains('k'));
      });
    };
    walk(postEl, false);
    if (reduce) postWords.forEach((w) => { w.style.opacity = 1; });
    else postWords.forEach((w) => { w.style.opacity = 0.15; });
  });
  const updatePostura = () => {
    if (!postEl || reduce || !postWords.length) return;
    const r = postEl.getBoundingClientRect();
    const p = clamp((innerHeight * 0.86 - r.top) / (r.height + innerHeight * 0.3));
    const n = postWords.length;
    for (let i = 0; i < n; i++) {
      const v = clamp(p * (n + 6) - i, 0, 1);
      postWords[i].style.opacity = (0.15 + 0.85 * v).toFixed(2);
    }
  };

  /* ---------------- 02 Frentes: acordeón + foco ---------------- */
  safe('frentes', () => {
    const cards = $$('.fr');
    const open = (card) => {
      cards.forEach((c) => {
        const on = c === card;
        c.classList.toggle('is-open', on);
        const b = $('.fr-head', c); if (b) b.setAttribute('aria-expanded', String(on));
      });
    };
    cards.forEach((c) => {
      const b = $('.fr-head', c);
      b.addEventListener('click', () => { if (!c.classList.contains('is-open')) open(c); else if (innerWidth < 768) { c.classList.remove('is-open'); b.setAttribute('aria-expanded', 'false'); } });
      c.addEventListener('mouseenter', () => { if (innerWidth >= 768 && fine) open(c); });
      c.addEventListener('focusin', () => { if (innerWidth >= 768) open(c); });
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  });

  /* ---------------- 04 Proceso (pin) ---------------- */
  const procWrap = $('#procWrap');
  const pcs = $$('#pcards .pc');
  const odo = $('#odo');
  const railLis = $$('#rail li');
  const rail = $('#rail');
  const routeFg = $('#routeFg'), routeDot = $('#routeDot');
  const procCta = $('#procCta');
  const pcardsEl = $('#pcards');
  let routeLen = 0, procStage = -1;
  safe('route', () => {
    if (routeFg && routeFg.getTotalLength) {
      routeLen = routeFg.getTotalLength();
      routeFg.style.strokeDasharray = routeLen;
      routeFg.style.strokeDashoffset = routeLen;
    }
  });
  const updateProceso = () => {
    if (!procWrap) return;
    if (pinMQ.matches) {
      const r = procWrap.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - innerHeight));
      const stage = Math.min(4, Math.floor(p * 5));
      if (stage !== procStage) {
        procStage = stage;
        pcs.forEach((c, i) => { c.classList.toggle('act', i === stage); c.classList.toggle('past', i < stage); });
        if (odo) odo.style.setProperty('--i', stage);
        railLis.forEach((l, i) => { l.classList.toggle('on', i === stage); l.classList.toggle('done', i < stage); });
        if (procCta) procCta.classList.toggle('show', stage === 4);
      }
      if (rail) rail.style.setProperty('--rp', p.toFixed(3));
      if (routeFg && routeLen) {
        routeFg.style.strokeDashoffset = routeLen * (1 - p);
        const pt = routeFg.getPointAtLength(routeLen * p);
        routeDot.setAttribute('cx', pt.x); routeDot.setAttribute('cy', pt.y);
      }
    } else if (pcardsEl) {
      const r = pcardsEl.getBoundingClientRect();
      pcardsEl.style.setProperty('--lp', clamp((innerHeight * 0.65 - r.top) / r.height).toFixed(3));
    }
  };

  /* ---------------- 05 Sala ---------------- */
  const salaWrap = $('#salaWrap');
  const marco = $('#marco');
  const salaTxt = $('#salaTxt');
  safe('sala-split', () => {
    $$('.sala-h, .sala-p').forEach((el) => {
      let i = 0;
      const walk = (node) => {
        Array.from(node.childNodes).forEach((c) => {
          if (c.nodeType === 3) {
            const frag = document.createDocumentFragment();
            c.textContent.split(/(\s+)/).forEach((p) => {
              if (!p) return;
              if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
              const s = document.createElement('span'); s.className = 'sw'; s.textContent = p;
              s.style.setProperty('--i', i++ + (el.classList.contains('sala-p') ? 8 : 0));
              frag.appendChild(s);
            });
            c.replaceWith(frag);
          } else if (c.nodeType === 1) walk(c);
        });
      };
      walk(el);
    });
  });
  const updateSala = () => {
    if (!salaWrap || !marco) return;
    if (reduce) { marco.style.setProperty('--e', 1); if (salaTxt) salaTxt.classList.add('show'); marco.classList.add('txt-on'); return; }
    const r = salaWrap.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - innerHeight));
    const e = clamp(p / 0.6);
    const eased = 1 - Math.pow(1 - e, 3);
    marco.style.setProperty('--e', eased.toFixed(4));
    marco.style.setProperty('--ix', innerWidth >= 768 ? '12vw' : '5vw');
    marco.style.setProperty('--iy', innerWidth >= 768 ? '14svh' : '15svh');
    const on = p > 0.5;
    if (salaTxt) salaTxt.classList.toggle('show', on);
    marco.classList.toggle('txt-on', on);
  };

  /* ---------------- 06 Método ---------------- */
  const metWrap = $('#metWrap');
  const metTrack = $('#metTrack');
  const metScroll = $('#metScroll');
  const metBig = $('#metBig');
  const mcs = $$('.mc');
  const dots = $$('#metDots i');
  const updateMetodo = () => {
    if (!metWrap || !metTrack) return;
    const desk = pinMQ.matches;
    if (desk) {
      const r = metWrap.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - innerHeight));
      const travel = Math.max(0, metTrack.scrollWidth - innerWidth);
      metTrack.style.transform = `translate3d(${(-p * travel).toFixed(1)}px,0,0)`;
      if (metBig) metBig.style.setProperty('--bx', (p * 160 - 80).toFixed(1) + 'px');
    } else {
      metTrack.style.transform = '';
    }
    const mid = innerWidth / 2;
    let best = 0, bd = 1e9;
    mcs.forEach((c, i) => {
      const b = c.getBoundingClientRect();
      const d = Math.abs(b.left + b.width / 2 - mid);
      const f = clamp(1 - d / (b.width + 32));
      c.style.setProperty('--f', f.toFixed(3));
      if (d < bd) { bd = d; best = i; }
    });
    dots.forEach((d, i) => d.classList.toggle('on', i === best));
  };
  if (metScroll) metScroll.addEventListener('scroll', () => requestAnimationFrame(updateMetodo), { passive: true });

  /* ---------------- 07 Bento: foco + tilt ---------------- */
  safe('bento', () => {
    $$('.bc').forEach((c) => {
      const inner = $('.bc-in', c);
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const x = e.clientX - r.left, y = e.clientY - r.top;
        c.style.setProperty('--mx', x + 'px'); c.style.setProperty('--my', y + 'px');
        if (fine && !reduce && inner) {
          inner.style.transform = `rotateY(${((x / r.width - 0.5) * 10).toFixed(2)}deg) rotateX(${(-(y / r.height - 0.5) * 10).toFixed(2)}deg)`;
        }
      });
      c.addEventListener('pointerleave', () => { if (inner) inner.style.transform = ''; });
    });
  });

  /* ---------------- 08 Cédula: dígitos que ruedan + tilt ---------------- */
  safe('cedula', () => {
    const el = $('#credN'), card = $('#cred'); if (!el || !card) return;
    const fin = el.dataset.final || el.textContent;
    let done = false;
    const roll = () => {
      if (done) return; done = true;
      if (reduce) { el.textContent = fin; return; }
      const t0 = performance.now();
      const tick = (t) => {
        const p = (t - t0) / 1500;
        let s = '';
        for (let i = 0; i < fin.length; i++) {
          s += p >= (i + 1) / (fin.length + 1) + 0.12 ? fin[i] : String((Math.random() * 10) | 0);
        }
        el.textContent = s;
        if (p < 1.2) requestAnimationFrame(tick); else el.textContent = fin;
      };
      requestAnimationFrame(tick);
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { roll(); io.disconnect(); } }, { threshold: 0.4 });
      io.observe(card);
    } else el.textContent = fin;
    setTimeout(() => { if (!done && card.getBoundingClientRect().top < innerHeight) roll(); }, 2500);
    if (fine && !reduce) {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${(x * 14).toFixed(2)}deg) rotateX(${(-y * 14).toFixed(2)}deg)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    }
  });

  /* ---------------- 09 FAQ: altura animada ---------------- */
  safe('faq', () => {
    const all = $$('.faq-r details');
    all.forEach((d) => {
      if (d.open) d.classList.add('op');
      const s = $('summary', d);
      s.addEventListener('click', (e) => {
        e.preventDefault();
        if (d.open) {
          d.classList.remove('op');
          setTimeout(() => { if (!d.classList.contains('op')) d.open = false; }, reduce ? 0 : 560);
        } else {
          d.open = true;
          requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('op')));
        }
      });
    });
  });

  /* ---------------- 10 Formulario → WhatsApp ---------------- */
  safe('form', () => {
    const f = $('#form'); if (!f) return;
    const nom = $('#f-nom'), tel = $('#f-tel'), eta = $('#f-eta'), msg = $('#f-msg');
    const eNom = $('#e-nom'), eSit = $('#e-sit');
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      let ok = true;
      const sit = (f.querySelector('input[name=situacion]:checked') || {}).value || '';
      if (!nom.value.trim()) { eNom.textContent = 'Escribe tu nombre para poder dirigirme a ti.'; nom.setAttribute('aria-invalid', 'true'); ok = false; }
      else { eNom.textContent = ''; nom.removeAttribute('aria-invalid'); }
      if (!sit) { eSit.textContent = 'Elige la opción que más se parezca a tu situación.'; ok = false; }
      else eSit.textContent = '';
      if (!ok) { (nom.value.trim() ? $('input[name=situacion]', f) : nom).focus(); return; }
      if (!hasWA) return;
      let t = `Hola Lic. Ruiz, soy ${nom.value.trim()}. Situación: ${sit}.`;
      if (eta.value) t += ` Etapa: ${eta.value}.`;
      const m = msg.value.trim();
      if (m) t += ` ${m.replace(/[.\s]+$/, '')}.`;
      if (tel.value.trim()) t += ` Mi teléfono: ${tel.value.trim()}.`;
      window.open(waURL(t), '_blank', 'noopener');
    });
    nom.addEventListener('input', () => { if (nom.value.trim()) { eNom.textContent = ''; nom.removeAttribute('aria-invalid'); } });
    f.addEventListener('change', (e) => { if (e.target.name === 'situacion') eSit.textContent = ''; });
  });

  /* ---------------- Flotante WhatsApp ---------------- */
  safe('float', () => {
    const w = $('#waFloat'); if (!w) return;
    setTimeout(() => w.classList.add('lbl'), 6000);
    const c = $('#contacto');
    if (c && 'IntersectionObserver' in window) {
      new IntersectionObserver((es) => w.classList.toggle('near', es[0].isIntersecting), { threshold: 0.15 }).observe(c);
    }
  });

  /* ---------------- Cursor halo y botones magnéticos ---------------- */
  safe('cursor', () => {
    if (!fine || reduce) return;
    const cur = $('#cur'); if (!cur) return;
    let tx = innerWidth / 2, ty = innerHeight / 2, x = tx, y = ty, shown = false;
    addEventListener('pointermove', (e) => {
      tx = e.clientX; ty = e.clientY;
      if (!shown) { shown = true; cur.classList.add('on'); }
      cur.classList.toggle('big', !!e.target.closest('a,button,summary,label,input,select,textarea'));
    }, { passive: true });
    document.addEventListener('mouseleave', () => cur.classList.remove('on'));
    const loop = () => { x = lerp(x, tx, 0.18); y = lerp(y, ty, 0.18); cur.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; requestAnimationFrame(loop); };
    loop();
    $$('.mag').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        b.style.transform = `translate(${clamp(dx * 16, -8, 8).toFixed(1)}px,${clamp(dy * 16, -8, 8).toFixed(1)}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
    });
  });

  /* ---------------- Volver arriba ---------------- */
  const top = $('#toTop');
  if (top) top.addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  /* ---------------- Bucle de scroll ---------------- */
  let ticking = false;
  const tick = () => {
    ticking = false;
    safe('chrome', updateChrome);
    safe('postura-u', updatePostura);
    safe('proceso-u', updateProceso);
    safe('sala-u', updateSala);
    safe('metodo-u', updateMetodo);
    safe('geo', revealGeo);
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(tick); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { procStage = -1; onScroll(); });
  tick();
  setTimeout(() => { revealGeo(); tick(); }, 2000);
  setTimeout(() => { revealGeo(); tick(); }, 4000);
  addEventListener('load', () => { tick(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(tick);

  window.__ok = true;
})();
