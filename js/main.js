/* =====================================================================
   PULSAR STORE — interaction + animation runtime
   ===================================================================== */
(function () {
  'use strict';

  const S = window.PULSAR;
  const $  = function (s, c) { return (c || document).querySelector(s); };
  const $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  const lerp  = function (a, b, t) { return a + (b - a) * t; };

  let CATS = S.CATEGORIES.slice();
  let PRODUCTS = S.PRODUCTS.slice();

  /* =================================================================
     1. PRELOADER
     ================================================================= */
  (function preloader () {
    const el = $('#preloader'), bar = $('#preloaderBar'), pct = $('#preloaderPct');
    const ring = $('#ringFill'), status = $('#preloaderStatus');
    const steps = ['Connecting to node…', 'Loading catalogue…', 'Verifying Tebex…', 'Ready.'];
    let p = 0, i = 0;

    const timer = setInterval(function () {
      p = Math.min(100, p + Math.random() * 16 + 5);
      bar.style.width = p + '%';
      pct.textContent = Math.round(p) + '%';
      ring.style.strokeDashoffset = String(276.5 - (276.5 * p) / 100);
      const next = Math.min(steps.length - 1, Math.floor(p / 26));
      if (next !== i) { i = next; status.textContent = steps[i]; }
      if (p >= 100) {
        clearInterval(timer);
        setTimeout(function () {
          el.classList.add('is-done');
          document.body.classList.remove('is-locked');
          startHero();
        }, 320);
      }
    }, reduce ? 40 : 140);

    document.body.classList.add('is-locked');
  })();

  function startHero () {
    $$('.hero [data-reveal]').forEach(function (n, idx) {
      setTimeout(function () { n.classList.add('is-in'); }, idx * 90);
    });
    runCounters($('.hero'));
  }

  /* =================================================================
     2. STARFIELD / NEBULA CANVAS
     ================================================================= */
  (function space () {
    const cv = $('#spaceCanvas');
    if (!cv || reduce) return;
    const ctx = cv.getContext('2d');
    let w, h, dpr, stars = [], shooting = [], t = 0;
    const mouse = { x: -999, y: -999, ex: -999, ey: -999 };

    function size () {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }
    function build () {
      const n = Math.round(clamp((w * h) / 9000, 90, 320));
      stars = [];
      for (let i = 0; i < n; i++) {
        stars.push({
          x: Math.random() * w, y: Math.random() * h,
          z: Math.random() * 0.85 + 0.15,
          r: Math.random() * 1.5 + 0.35,
          tw: Math.random() * Math.PI * 2,
          hue: Math.random() < 0.18 ? 190 : (Math.random() < 0.3 ? 258 : 220),
          ox: 0, oy: 0
        });
      }
    }

    window.addEventListener('pointermove', function (e) { mouse.x = e.clientX; mouse.y = e.clientY; });
    window.addEventListener('pointerleave', function () { mouse.x = mouse.y = -999; });

    function spawnShooting () {
      if (shooting.length > 1) return;
      shooting.push({
        x: Math.random() * w * 0.7, y: Math.random() * h * 0.4,
        vx: 5 + Math.random() * 4, vy: 2 + Math.random() * 2, life: 1
      });
    }
    setInterval(function () { if (Math.random() < 0.5) spawnShooting(); }, 4200);

    let scrollY = 0;
    window.addEventListener('scroll', function () { scrollY = window.scrollY; }, { passive: true });

    function frame () {
      t += 0.01;
      mouse.ex = lerp(mouse.ex, mouse.x, 0.08);
      mouse.ey = lerp(mouse.ey, mouse.y, 0.08);
      ctx.clearRect(0, 0, w, h);

      // nebula blobs
      const blobs = [
        { x: w * 0.22 + Math.sin(t * 0.5) * 40, y: h * 0.28 + Math.cos(t * 0.4) * 30, r: Math.max(w, h) * 0.34, c: '107,91,255', a: 0.12 },
        { x: w * 0.78 + Math.cos(t * 0.35) * 50, y: h * 0.62 + Math.sin(t * 0.45) * 40, r: Math.max(w, h) * 0.3, c: '34,227,255', a: 0.09 },
        { x: w * 0.55 + Math.sin(t * 0.28) * 60, y: h * 0.88, r: Math.max(w, h) * 0.26, c: '255,77,157', a: 0.06 }
      ];
      blobs.forEach(function (b) {
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
        g.addColorStop(0, 'rgba(' + b.c + ',' + b.a + ')');
        g.addColorStop(1, 'rgba(' + b.c + ',0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      });

      // stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const py = (s.y - scrollY * s.z * 0.12) % h;
        const y = py < 0 ? py + h : py;
        // cursor repulsion
        const dx = s.x - mouse.ex, dy = y - mouse.ey;
        const d2 = dx * dx + dy * dy;
        if (d2 < 18000) {
          const f = (1 - d2 / 18000) * 22;
          const d = Math.sqrt(d2) || 1;
          s.ox = lerp(s.ox, (dx / d) * f, 0.12);
          s.oy = lerp(s.oy, (dy / d) * f, 0.12);
        } else {
          s.ox = lerp(s.ox, 0, 0.06);
          s.oy = lerp(s.oy, 0, 0.06);
        }
        s.tw += 0.02 + s.z * 0.03;
        const alpha = (0.28 + Math.sin(s.tw) * 0.26) * s.z + 0.12;
        ctx.beginPath();
        ctx.arc(s.x + s.ox, y + s.oy, s.r * s.z, 0, Math.PI * 2);
        ctx.fillStyle = 'hsla(' + s.hue + ',100%,' + (s.hue === 220 ? 92 : 72) + '%,' + alpha + ')';
        ctx.fill();
      }

      // shooting stars
      for (let i = shooting.length - 1; i >= 0; i--) {
        const sh = shooting[i];
        sh.x += sh.vx; sh.y += sh.vy; sh.life -= 0.012;
        if (sh.life <= 0 || sh.x > w + 60 || sh.y > h + 60) { shooting.splice(i, 1); continue; }
        const g = ctx.createLinearGradient(sh.x, sh.y, sh.x - sh.vx * 16, sh.y - sh.vy * 16);
        g.addColorStop(0, 'rgba(255,255,255,' + sh.life + ')');
        g.addColorStop(1, 'rgba(34,227,255,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(sh.x, sh.y);
        ctx.lineTo(sh.x - sh.vx * 16, sh.y - sh.vy * 16); ctx.stroke();
      }
      requestAnimationFrame(frame);
    }
    size();
    window.addEventListener('resize', size);
    frame();
  })();

  /* =================================================================
     3. CUSTOM CURSOR + MAGNETIC BUTTONS
     ================================================================= */
  (function cursor () {
    const ring = $('#cursor'), dot = $('#cursorDot');
    if (!ring || window.matchMedia('(hover:none)').matches) return;
    const label = $('.cursor__label', ring);
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;

    window.addEventListener('pointermove', function (e) {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = 'translate(' + mx + 'px,' + my + 'px)';
      if (!document.body.classList.contains('has-cursor')) document.body.classList.add('has-cursor');
    });
    (function loop () {
      rx = lerp(rx, mx, 0.16); ry = lerp(ry, my, 0.16);
      ring.style.transform = 'translate(' + rx + 'px,' + ry + 'px)';
      requestAnimationFrame(loop);
    })();

    document.addEventListener('pointerover', function (e) {
      const t = e.target.closest('[data-cursor],a,button,input,select,.card,.faq__q');
      if (!t) { ring.className = 'cursor'; return; }
      const c = t.getAttribute && t.getAttribute('data-cursor');
      if (c && c !== 'hover') { ring.className = 'cursor is-label'; label.textContent = c; }
      else { ring.className = 'cursor is-hover'; }
    });

    // magnetic
    $$('.magnetic').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        el.style.transform = 'translate(' + x * 0.25 + 'px,' + y * 0.32 + 'px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  })();

  /* =================================================================
     4. SCROLL: progress, header, reveals, parallax, nav spy
     ================================================================= */
  const revealIO = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in');
      revealIO.unobserve(en.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -60px' });
  function observeReveals (root) {
    $$('[data-reveal]', root || document).forEach(function (n, i) {
      n.style.transitionDelay = (i % 6) * 60 + 'ms';
      revealIO.observe(n);
    });
  }
  observeReveals();

  (function scrollFx () {
    const bar = $('#scrollProgress'), header = $('#header');
    const parallax = $$('[data-parallax]');
    let last = 0, ticking = false;

    function update () {
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';

      header.classList.toggle('is-stuck', y > 24);
      header.classList.toggle('is-hidden', y > 420 && y > last && !document.body.classList.contains('is-locked'));
      last = y;

      if (!reduce) {
        parallax.forEach(function (el) {
          const sp = parseFloat(el.dataset.parallax) || 0.1;
          el.style.transform = 'translate3d(0,' + (-y * sp) + 'px,0)';
        });
      }
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();
  })();

  // nav pill + scroll-spy
  (function navPill () {
    const nav = $('#nav'), pill = $('#navPill');
    if (!nav) return;
    const links = $$('.nav__link', nav);

    function move (el) {
      if (!el) return;
      nav.classList.add('is-live');
      pill.style.width = el.offsetWidth + 'px';
      pill.style.transform = 'translateX(' + el.offsetLeft + 'px)';
    }
    function active () { return links.filter(function (l) { return l.classList.contains('is-active'); })[0]; }

    links.forEach(function (l) {
      l.addEventListener('pointerenter', function () { move(l); });
    });
    nav.addEventListener('pointerleave', function () {
      const a = active();
      if (a) move(a); else nav.classList.remove('is-live');
    });

    const sections = ['hero', 'store', 'ranks', 'features', 'reviews', 'faq'];
    const spy = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (l) {
          l.classList.toggle('is-active', l.getAttribute('href') === '#' + en.target.id);
        });
        const a = active();
        if (a) move(a); else nav.classList.remove('is-live');
      });
    }, { threshold: 0.35 });
    sections.forEach(function (id) { const el = document.getElementById(id); if (el) spy.observe(el); });
  })();

  /* =================================================================
     5. COUNTERS + SCRAMBLE TEXT
     ================================================================= */
  function runCounters (root) {
    $$('.count', root).forEach(function (el) {
      if (el.dataset.done) return;
      el.dataset.done = '1';
      const target = parseFloat(el.dataset.count);
      const dec = parseInt(el.dataset.decimals || '0', 10);
      const suffix = el.dataset.suffix || '';
      const dur = reduce ? 0 : 1500;
      const t0 = performance.now();
      (function step (now) {
        const p = dur ? clamp((now - t0) / dur, 0, 1) : 1;
        const e = 1 - Math.pow(1 - p, 3);
        const v = target * e;
        el.textContent = (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US')) + suffix;
        if (p < 1) requestAnimationFrame(step);
      })(performance.now());
    });
  }
  const countIO = new IntersectionObserver(function (ents) {
    ents.forEach(function (en) { if (en.isIntersecting) { runCounters(en.target); countIO.unobserve(en.target); } });
  }, { threshold: 0.4 });
  $$('.section, .cta, .hero').forEach(function (s) { countIO.observe(s); });

  (function scramble () {
    const chars = '!<>-_\\/[]{}—=+*^?#________';
    $$('.scramble').forEach(function (el) {
      const final = el.dataset.text || el.textContent;
      let frame = 0, queue = [], raf;

      function run () {
        queue = [];
        for (let i = 0; i < final.length; i++) {
          queue.push({ to: final[i], start: Math.floor(Math.random() * 18), end: Math.floor(Math.random() * 18) + 18 });
        }
        cancelAnimationFrame(raf); frame = 0; tick();
      }
      function tick () {
        let out = '', done = 0;
        for (let i = 0; i < queue.length; i++) {
          const q = queue[i];
          if (frame >= q.end) { done++; out += q.to; }
          else if (frame >= q.start) { out += '<i style="opacity:.55">' + chars[Math.floor(Math.random() * chars.length)] + '</i>'; }
          else { out += q.to; }
        }
        el.innerHTML = out;
        if (done < queue.length) { frame++; raf = requestAnimationFrame(tick); }
        else { el.textContent = final; }
      }
      if (!reduce) {
        el.addEventListener('pointerenter', run);
        setTimeout(run, 1400);
      }
    });
  })();

  /* =================================================================
     6. TILT (bento + product cards)
     ================================================================= */
  function bindTilt (el, strength) {
    if (reduce) return;
    const s = strength || 8;
    el.addEventListener('pointermove', function (e) {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.transform = 'perspective(900px) rotateY(' + ((px - 0.5) * s) + 'deg) rotateX(' + ((0.5 - py) * s) + 'deg) translateY(-6px)';
      el.style.setProperty('--mx', px * 100 + '%');
      el.style.setProperty('--my', py * 100 + '%');
      el.style.setProperty('--gx', px * 100 + '%');
      el.style.setProperty('--gy', py * 100 + '%');
    });
    el.addEventListener('pointerleave', function () { el.style.transform = ''; });
  }
  $$('[data-tilt]').forEach(function (el) { bindTilt(el, 6); });
  $$('.spot').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* =================================================================
     7. TOASTS
     ================================================================= */
  function toast (icon, title, sub, ms) {
    const stack = $('#toastStack');
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<div class="toast__icon">' + icon + '</div><div><b></b><span></span></div>';
    $('b', el).textContent = title;
    $('span', el).textContent = sub || '';
    stack.appendChild(el);
    setTimeout(function () {
      el.classList.add('is-out');
      setTimeout(function () { el.remove(); }, 420);
    }, ms || 3200);
  }

  /* =================================================================
     8. MARQUEE / REGIONS / REVIEWS / FAQ / RANKS  (content build)
     ================================================================= */
  (function marquee () {
    const track = $('#marqueeTrack');
    const words = ['Instant delivery', 'Tebex secured', '40,000+ orders', '24/7 support',
                   'No login needed', 'Refund guarantee', 'Season 7 live', '4.9★ rated'];
    const html = words.map(function (w) { return '<span class="marquee__item"><i></i>' + w + '</span>'; }).join('');
    track.innerHTML = html + html;
  })();

  (function regions () {
    const list = $('#regionList');
    const rows = [['EU West', 12], ['EU Central', 18], ['US East', 26], ['US West', 41], ['Asia', 68], ['Oceania', 88]];
    list.innerHTML = rows.map(function (r) {
      return '<li class="' + (r[1] > 60 ? 'is-high' : '') + '">' + r[0] + '<span>' + r[1] + 'ms</span></li>';
    }).join('');
  })();

  (function uptime () {
    const wrap = $('#uptimeBars');
    if (!wrap) return;
    const n = 60, html = [];
    for (let i = 0; i < n; i++) html.push('<i></i>');
    wrap.innerHTML = html.join('');
    const bars = $$('i', wrap);
    const io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        bars.forEach(function (b, i) {
          const warn = Math.random() < 0.06;
          b.classList.toggle('is-warn', warn);
          setTimeout(function () {
            b.style.transform = 'scaleY(' + (warn ? 0.45 + Math.random() * 0.2 : 0.8 + Math.random() * 0.2) + ')';
          }, i * 14);
        });
        io.unobserve(en.target);
      });
    }, { threshold: 0.35 });
    io.observe(wrap);
  })();

  (function reviews () {
    const track = $('#reviewsTrack');
    function card (r) {
      return '<article class="review">' +
        '<div class="review__stars">' + '★'.repeat(r.s) + '<span style="opacity:.25">' + '★'.repeat(5 - r.s) + '</span></div>' +
        '<p class="review__text">“' + r.t + '”</p>' +
        '<div class="review__who"><div class="review__ava">' + r.n.charAt(0).toUpperCase() + '</div>' +
        '<div><b>' + r.n + '</b><small>' + r.h + ' · verified</small></div></div></article>';
    }
    const html = S.REVIEWS.map(card).join('');
    track.innerHTML = html + html;
  })();

  (function faq () {
    const wrap = $('#faqList');
    wrap.innerHTML = S.FAQS.map(function (f, i) {
      return '<div class="faq__item" data-reveal>' +
        '<button class="faq__q" aria-expanded="false" aria-controls="fa' + i + '">' +
        '<span>' + f.q + '</span><span class="faq__ico"></span></button>' +
        '<div class="faq__a" id="fa' + i + '"><p>' + f.a + '</p></div></div>';
    }).join('');

    wrap.addEventListener('click', function (e) {
      const btn = e.target.closest('.faq__q');
      if (!btn) return;
      const item = btn.parentElement;
      const panel = $('.faq__a', item);
      const open = item.classList.contains('is-open');
      $$('.faq__item.is-open', wrap).forEach(function (o) {
        o.classList.remove('is-open');
        $('.faq__a', o).style.maxHeight = '';
        $('.faq__q', o).setAttribute('aria-expanded', 'false');
      });
      if (!open) {
        item.classList.add('is-open');
        panel.style.maxHeight = panel.scrollHeight + 'px';
        btn.setAttribute('aria-expanded', 'true');
      }
    });
    observeReveals(wrap);
  })();

  (function ranks () {
    const wrap = $('#ranksWrap');
    wrap.innerHTML = S.RANKS.map(function (r) {
      return '<article class="rank ' + (r.featured ? 'is-featured' : '') + ' spot" data-reveal style="--rank-c:' + r.color + '">' +
        (r.featured ? '<span class="rank__flag">Most popular</span>' : '') +
        '<div class="rank__icon">' + r.icon + '</div>' +
        '<h3 class="rank__name">' + r.name + '</h3>' +
        '<div class="rank__price"><b>' + S.money(r.price) + '</b><span>one-time</span></div>' +
        '<ul class="rank__perks">' + r.perks.map(function (p) {
          return '<li><svg viewBox="0 0 24 24"><path d="m5 13 4 4L19 7"/></svg>' + p + '</li>';
        }).join('') + '</ul>' +
        '<div class="rank__meter" data-power="' + r.power + '"><i></i></div>' +
        '<span class="rank__meta">' + r.meta + '</span>' +
        '<button class="btn ' + (r.featured ? 'btn--primary' : 'btn--ghost') + ' btn--block magnetic" data-add="' + r.id + '"><span>Get ' + r.name + '</span></button>' +
        '</article>';
    }).join('');
    observeReveals(wrap);
    $$('.rank', wrap).forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        const rc = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - rc.left) + 'px');
        el.style.setProperty('--my', (e.clientY - rc.top) + 'px');
      });
    });
    const io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        $$('.rank__meter', en.target).forEach(function (m) {
          $('i', m).style.width = m.dataset.power + '%';
        });
        io.unobserve(en.target);
      });
    }, { threshold: 0.3 });
    io.observe(wrap);
  })();

  // donation goal ring
  (function goal () {
    const el = $('#goalFill');
    if (!el) return;
    const io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        el.style.strokeDashoffset = String(326.7 - 326.7 * 0.78);
        io.unobserve(en.target);
      });
    }, { threshold: 0.4 });
    io.observe(el.closest('.bento__cell'));
  })();

  /* =================================================================
     9. PRODUCT GRID
     ================================================================= */
  const state = { cat: 'all', q: '', sort: 'featured' };

  function buildCats () {
    const wrap = $('#cats');
    wrap.innerHTML = CATS.map(function (c) {
      const n = c.id === 'all' ? PRODUCTS.length : PRODUCTS.filter(function (p) { return p.cat === c.id; }).length;
      return '<button class="cat' + (c.id === state.cat ? ' is-active' : '') + '" data-cat="' + c.id + '" data-cursor="hover">' +
        '<span>' + c.icon + '</span>' + c.name + '<span class="cat__n">' + n + '</span></button>';
    }).join('');
  }

  function visible () {
    let list = PRODUCTS.filter(function (p) {
      const okCat = state.cat === 'all' || p.cat === state.cat;
      const q = state.q.toLowerCase();
      const okQ = !q || (p.name + ' ' + p.desc + ' ' + (p.perks || []).join(' ')).toLowerCase().indexOf(q) > -1;
      return okCat && okQ;
    });
    if (state.sort === 'low')  list.sort(function (a, b) { return a.price - b.price; });
    if (state.sort === 'high') list.sort(function (a, b) { return b.price - a.price; });
    if (state.sort === 'name') list.sort(function (a, b) { return a.name.localeCompare(b.name); });
    return list;
  }

  function cardHTML (p) {
    const off = p.was ? Math.round((1 - p.price / p.was) * 100) : 0;
    const tagCls = p.tag ? ' card__tag--' + p.tag : '';
    const tagTxt = { hot: 'Hot', best: 'Best value', new: 'New' }[p.tag] || '';
    return '<article class="card spot" data-id="' + p.id + '" style="--card-c:' + p.color + '">' +
      '<div class="card__art">' +
        '<div class="card__glare"></div>' +
        (tagTxt ? '<span class="card__tag' + tagCls + '">' + tagTxt + '</span>' : '') +
        (off ? '<span class="card__off">-' + off + '%</span>' : '') +
        '<span class="card__emoji">' + p.emoji + '</span>' +
        '<button class="card__quick" data-quick="' + p.id + '">Quick view</button>' +
      '</div>' +
      '<div class="card__body">' +
        '<span class="card__cat">' + (CATS.filter(function (c) { return c.id === p.cat; })[0] || { name: '' }).name + '</span>' +
        '<h3 class="card__title">' + p.name + '</h3>' +
        '<p class="card__desc">' + p.desc + '</p>' +
        '<div class="card__perks">' + (p.perks || []).slice(0, 3).map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' +
        '<div class="card__foot">' +
          '<div class="price"><b>' + S.money(p.price) + '</b>' + (p.was ? '<s>' + S.money(p.was) + '</s>' : '') + '</div>' +
          '<button class="card__buy" data-add="' + p.id + '" aria-label="Add ' + p.name + ' to cart">' +
            '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>' +
        '</div>' +
      '</div></article>';
  }

  function renderGrid (animate) {
    const grid = $('#productGrid'), empty = $('#gridEmpty');
    const list = visible();
    grid.innerHTML = list.map(cardHTML).join('');
    empty.hidden = list.length > 0;

    $$('.card', grid).forEach(function (c, i) {
      bindTilt(c, 7);
      c.addEventListener('pointermove', function (e) {
        const r = c.getBoundingClientRect();
        c.style.setProperty('--gx', ((e.clientX - r.left) / r.width) * 100 + '%');
        c.style.setProperty('--gy', ((e.clientY - r.top) / r.height) * 100 + '%');
      });
      setTimeout(function () { c.classList.add('is-in'); }, animate === false ? 0 : 40 + i * 55);
    });
  }

  buildCats();
  renderGrid(false);

  $('#cats').addEventListener('click', function (e) {
    const b = e.target.closest('.cat');
    if (!b) return;
    state.cat = b.dataset.cat;
    $$('.cat').forEach(function (c) { c.classList.toggle('is-active', c === b); });
    const grid = $('#productGrid');
    $$('.card', grid).forEach(function (c) { c.classList.add('is-out'); });
    setTimeout(function () { renderGrid(true); }, 180);
  });

  let searchT;
  $('#storeSearch').addEventListener('input', function (e) {
    state.q = e.target.value;
    clearTimeout(searchT);
    searchT = setTimeout(function () { renderGrid(true); }, 150);
  });
  $('#storeSort').addEventListener('change', function (e) {
    state.sort = e.target.value;
    renderGrid(true);
  });

  /* =================================================================
     10. CART
     ================================================================= */
  const Cart = S.Cart;
  const drawer = $('#cartDrawer'), backdrop = $('#drawerBackdrop');

  function findProduct (id) {
    return PRODUCTS.filter(function (p) { return p.id === id; })[0] ||
           S.PRODUCTS.filter(function (p) { return p.id === id; })[0];
  }

  function openDrawer () {
    drawer.classList.add('is-open');
    backdrop.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
  }
  function closeDrawer () {
    drawer.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
  }
  $('#cartOpen').addEventListener('click', openDrawer);
  $('#cartClose').addEventListener('click', closeDrawer);
  backdrop.addEventListener('click', closeDrawer);
  $('#cartEmptyCta').addEventListener('click', function () {
    closeDrawer();
    document.getElementById('store').scrollIntoView({ behavior: 'smooth' });
  });

  function flyToCart (fromEl, emoji) {
    if (reduce || !fromEl) return;
    const from = fromEl.getBoundingClientRect();
    const to = $('#cartOpen').getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'fly-item';
    el.textContent = emoji;
    el.style.left = from.left + from.width / 2 - 26 + 'px';
    el.style.top = from.top + from.height / 2 - 26 + 'px';
    $('#flyLayer').appendChild(el);
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    el.animate([
      { transform: 'translate(0,0) scale(1)', opacity: 1 },
      { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 90) + 'px) scale(1.15)', opacity: 1, offset: 0.55 },
      { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.2)', opacity: 0 }
    ], { duration: 850, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = function () { el.remove(); };
  }

  function addToCart (id, sourceEl) {
    const p = findProduct(id);
    if (!p) return;
    Cart.add(p, 1);
    $('#header').classList.remove('is-hidden');   // keep the cart target on screen
    flyToCart(sourceEl, p.emoji || '📦');
    const btn = $('#cartOpen');
    btn.classList.remove('is-bump');
    void btn.offsetWidth;
    btn.classList.add('is-bump');
    toast(p.emoji || '📦', p.name + ' added', S.money(p.price) + ' · tap the cart to check out');
    if (sourceEl && sourceEl.classList.contains('card__buy')) {
      sourceEl.classList.add('is-added');
      sourceEl.innerHTML = '<svg viewBox="0 0 24 24"><path d="m5 13 4 4L19 7"/></svg>';
      setTimeout(function () {
        sourceEl.classList.remove('is-added');
        sourceEl.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>';
      }, 1400);
    }
  }

  document.addEventListener('click', function (e) {
    const add = e.target.closest('[data-add]');
    if (add) { addToCart(add.dataset.add, add); return; }
    const quick = e.target.closest('[data-quick]');
    if (quick) { openQuickView(quick.dataset.quick); }
  });

  function renderCart () {
    const list = $('#cartList'), empty = $('#cartEmpty');
    const items = Cart.items();
    empty.style.display = items.length ? 'none' : 'grid';
    list.innerHTML = items.map(function (i, idx) {
      return '<li class="cart-item" data-id="' + i.id + '" style="animation-delay:' + idx * 45 + 'ms;--card-c:' + (i.color || '#6b5bff') + '">' +
        '<div class="cart-item__art">' + (i.emoji || '📦') + '</div>' +
        '<div class="cart-item__t"><b>' + i.name + '</b><small>' + S.money(i.price) + ' each</small>' +
          '<div class="qty"><button data-q="-" aria-label="Decrease">−</button><span>' + i.qty + '</span>' +
          '<button data-q="+" aria-label="Increase">+</button></div></div>' +
        '<div class="cart-item__right"><span class="cart-item__price">' + S.money(i.price * i.qty) + '</span>' +
        '<button class="cart-item__rm" data-rm>Remove</button></div></li>';
    }).join('');

    const c = Cart.count();
    $('#cartCount').textContent = c;
    $('#cartCount').classList.toggle('is-on', c > 0);
    $('#drawerCount').textContent = c;
    $('#sumSubtotal').textContent = S.money(Cart.subtotal());
    const d = Cart.discount();
    $('#rowDiscount').hidden = d <= 0;
    $('#sumDiscount').textContent = '-' + S.money(d);
    $('#sumTotal').textContent = S.money(Cart.total());
    $('#checkoutBtn').disabled = c === 0;
  }
  Cart.onChange(renderCart);
  renderCart();

  $('#cartList').addEventListener('click', function (e) {
    const li = e.target.closest('.cart-item');
    if (!li) return;
    const id = li.dataset.id;
    if (e.target.closest('[data-rm]')) {
      li.classList.add('is-removing');
      setTimeout(function () { Cart.remove(id); }, 300);
      return;
    }
    const q = e.target.closest('[data-q]');
    if (q) {
      const it = Cart.items().filter(function (i) { return i.id === id; })[0];
      if (!it) return;
      if (q.dataset.q === '-' && it.qty === 1) {
        li.classList.add('is-removing');
        setTimeout(function () { Cart.remove(id); }, 300);
      } else {
        Cart.setQty(id, it.qty + (q.dataset.q === '+' ? 1 : -1));
      }
    }
  });

  $('#promoApply').addEventListener('click', function () {
    const code = $('#promoInput').value;
    const ok = Cart.applyPromo(code);
    if (ok) {
      toast('🎟️', 'Promo applied', ok.code + ' — ' + Math.round(ok.rate * 100) + '% off your order');
      $('#promoInput').value = '';
      $('#promoInput').placeholder = ok.code + ' active';
    } else {
      toast('⚠️', 'Invalid code', 'That promo code is not recognised.');
    }
  });

  /* =================================================================
     11. CHECKOUT
     ================================================================= */
  $('#checkoutBtn').addEventListener('click', async function () {
    const btn = this;
    if (Cart.count() === 0) return;
    btn.disabled = true;
    $('span', btn).textContent = 'Creating basket…';

    if (S.Tebex.enabled()) {
      try {
        const username = prompt('Enter the username the packages should be delivered to:');
        const url = await S.Tebex.createCheckout(username);
        if (url) { window.location.href = url; return; }
        throw new Error('No checkout link returned');
      } catch (err) {
        toast('⚠️', 'Checkout failed', err.message);
        btn.disabled = false;
        $('span', btn).textContent = 'Checkout securely';
        return;
      }
    }

    // demo mode
    setTimeout(function () {
      confetti();
      toast('✅', 'Demo checkout complete', 'Connect your Tebex token to take real payments.');
      Cart.clear();
      $('span', btn).textContent = 'Checkout securely';
      closeDrawer();
    }, 900);
  });

  /* =================================================================
     12. QUICK VIEW MODAL
     ================================================================= */
  const modal = $('#quickView');
  let qvId = null;

  function openQuickView (id) {
    const p = findProduct(id);
    if (!p) return;
    qvId = id;
    $('#qvArt').style.setProperty('--card-c', p.color);
    $('#qvEmoji').textContent = p.emoji;
    $('#qvBadge').textContent = (CATS.filter(function (c) { return c.id === p.cat; })[0] || { name: 'Package' }).name;
    $('#qvTitle').textContent = p.name;
    $('#qvDesc').textContent = p.long || p.desc;
    $('#qvPerks').innerHTML = (p.perks || []).map(function (x) { return '<li>' + x + '</li>'; }).join('');
    $('#qvPrice').textContent = S.money(p.price);
    $('#qvWas').textContent = p.was ? S.money(p.was) : '';
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
  }
  function closeModal () {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    if (!drawer.classList.contains('is-open')) document.body.classList.remove('is-locked');
  }
  $$('[data-close-modal]').forEach(function (b) { b.addEventListener('click', closeModal); });
  $('#qvAdd').addEventListener('click', function () {
    if (qvId) addToCart(qvId, this);
    closeModal();
  });

  /* =================================================================
     13. SEARCH OVERLAY
     ================================================================= */
  const so = $('#searchOverlay');
  function openSearch () {
    so.classList.add('is-open');
    so.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    setTimeout(function () { $('#overlaySearch').focus(); }, 220);
    renderSearch('');
  }
  function closeSearch () {
    so.classList.remove('is-open');
    so.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('is-locked');
  }
  $('#searchOpen').addEventListener('click', openSearch);
  $('#searchClose').addEventListener('click', closeSearch);
  so.addEventListener('click', function (e) { if (e.target === so) closeSearch(); });

  function renderSearch (q) {
    const box = $('#searchResults');
    const term = q.trim().toLowerCase();
    const list = term
      ? PRODUCTS.filter(function (p) {
          return (p.name + ' ' + p.desc + ' ' + (p.perks || []).join(' ')).toLowerCase().indexOf(term) > -1;
        })
      : PRODUCTS.filter(function (p) { return p.tag; }).slice(0, 5);

    if (!list.length) { box.innerHTML = '<p class="search-hint">Nothing matches “' + q + '”.</p>'; return; }
    box.innerHTML = (term ? '' : '<p class="search-hint">Popular right now</p>') + list.map(function (p) {
      return '<button class="sresult" data-open="' + p.id + '" style="--card-c:' + p.color + '">' +
        '<span class="sresult__ico">' + p.emoji + '</span>' +
        '<span><b>' + p.name + '</b><small>' + p.desc + '</small></span>' +
        '<span class="sresult__p">' + S.money(p.price) + '</span></button>';
    }).join('');
  }
  $('#overlaySearch').addEventListener('input', function (e) { renderSearch(e.target.value); });
  $('#searchResults').addEventListener('click', function (e) {
    const b = e.target.closest('[data-open]');
    if (!b) return;
    closeSearch();
    setTimeout(function () { openQuickView(b.dataset.open); }, 260);
  });

  /* =================================================================
     14. MOBILE MENU / COPY IP / KEYS
     ================================================================= */
  (function mobile () {
    const burger = $('#burger'), menu = $('#mobileMenu');
    burger.addEventListener('click', function () {
      const open = menu.classList.toggle('is-open');
      burger.classList.toggle('is-open', open);
      burger.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('is-locked', open);
    });
    $$('[data-mm]', menu).forEach(function (a) {
      a.addEventListener('click', function () {
        menu.classList.remove('is-open');
        burger.classList.remove('is-open');
        document.body.classList.remove('is-locked');
      });
    });
  })();

  document.addEventListener('click', function (e) {
    const btn = e.target.closest('[data-copy-ip]');
    if (!btn) return;
    const ip = S.SERVER_IP;
    const done = function () {
      btn.classList.add('is-copied');
      toast('📋', 'Server IP copied', ip);
      setTimeout(function () { btn.classList.remove('is-copied'); }, 1800);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(ip).then(done, done);
    else done();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeModal(); closeSearch(); closeDrawer(); }
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); openSearch(); }
    if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openSearch(); }
  });

  /* =================================================================
     15. LIVE PURCHASE FEED + ONLINE COUNTER
     ================================================================= */
  (function liveFeed () {
    const names = ['Kaelen', 'mikroWav', 'Sofia_R', 'brnt', 'Nyx', 'Oskar', 'lunaqt', 'Deniz', 'Vex', 'ripple', 'Aki', 'Moss'];
    const places = ['Germany', 'Brazil', 'the UK', 'Poland', 'Canada', 'Sweden', 'Australia', 'the US'];
    function tick () {
      const p = S.PRODUCTS[Math.floor(Math.random() * S.PRODUCTS.length)];
      const n = names[Math.floor(Math.random() * names.length)];
      const pl = places[Math.floor(Math.random() * places.length)];
      toast(p.emoji, n + ' just bought ' + p.name, 'from ' + pl + ' · delivered in ' + (Math.random() * 8 + 4).toFixed(1) + 's', 4600);
      setTimeout(tick, 14000 + Math.random() * 16000);
    }
    setTimeout(tick, 9000);
  })();

  (function onlineCounter () {
    const el = $('#playersOnline');
    let v = 1284;
    setInterval(function () {
      v = clamp(v + Math.round((Math.random() - 0.45) * 9), 1180, 1460);
      el.textContent = v.toLocaleString('en-US');
    }, 3800);
  })();

  /* =================================================================
     16. CONFETTI
     ================================================================= */
  function confetti () {
    if (reduce) return;
    const cv = $('#confettiCanvas'), ctx = cv.getContext('2d');
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ['#6b5bff', '#22e3ff', '#ff4d9d', '#7dff9b', '#ffc857'];
    const bits = [];
    for (let i = 0; i < 160; i++) {
      bits.push({
        x: innerWidth / 2 + (Math.random() - 0.5) * 260,
        y: innerHeight * 0.42,
        vx: (Math.random() - 0.5) * 13,
        vy: Math.random() * -15 - 4,
        w: Math.random() * 8 + 4, h: Math.random() * 5 + 3,
        r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
        c: colors[Math.floor(Math.random() * colors.length)], life: 1
      });
    }
    (function draw () {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      let alive = 0;
      bits.forEach(function (b) {
        if (b.life <= 0) return;
        alive++;
        b.vy += 0.42; b.vx *= 0.995;
        b.x += b.vx; b.y += b.vy; b.r += b.vr;
        if (b.y > innerHeight + 40) b.life = 0;
        ctx.save();
        ctx.translate(b.x, b.y); ctx.rotate(b.r);
        ctx.fillStyle = b.c; ctx.globalAlpha = b.life;
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        ctx.restore();
      });
      if (alive) requestAnimationFrame(draw);
      else ctx.clearRect(0, 0, innerWidth, innerHeight);
    })();
  }

  /* =================================================================
     17. TEBEX LIVE CATALOGUE (optional)
     ================================================================= */
  (async function live () {
    const data = await S.Tebex.fetchCatalogue();
    if (!data || !data.products.length) return;
    CATS = data.categories;
    PRODUCTS = data.products;
    buildCats();
    renderGrid(true);
    toast('🛰️', 'Live catalogue loaded', PRODUCTS.length + ' packages from Tebex');
  })();

  /* =================================================================
     18. MISC
     ================================================================= */
  $('#year').textContent = new Date().getFullYear();

  if (/checkout=complete/.test(location.search)) {
    setTimeout(function () {
      confetti();
      toast('🎉', 'Payment complete', 'Your packages are being delivered now.', 6000);
      S.Cart.clear();
    }, 900);
  }

  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      const id = a.getAttribute('href');
      if (id.length < 2) return;
      const t = document.querySelector(id);
      if (!t) return;
      e.preventDefault();
      window.scrollTo({ top: t.getBoundingClientRect().top + window.scrollY - 80, behavior: reduce ? 'auto' : 'smooth' });
    });
  });
})();
