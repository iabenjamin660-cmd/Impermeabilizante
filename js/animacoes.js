// Animações da página: chuva sobre a foto de abertura e entrada suave dos blocos ao rolar.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- chuva na foto de abertura ----------
(function chuva() {
  const media = document.querySelector('.hero__media');
  if (!media || reduce) return;
  const cv = document.createElement('canvas');
  cv.className = 'chuva';
  cv.setAttribute('aria-hidden', 'true');
  media.insertBefore(cv, media.querySelector('.hero__over'));
  const ctx = cv.getContext('2d');
  let w = 0, h = 0, dpr = 1, drops = [], splashes = [], on = true, last = 0;

  function size() {
    const r = media.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    cv.width = w * dpr; cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round((w * h) / 5500);
    drops = Array.from({ length: n }, () => drop(true));
  }
  function drop(anyY) {
    const z = Math.random(); // profundidade: perto = maior e mais rápido
    return { x: Math.random() * (w + 200) - 100, y: anyY ? Math.random() * h : -40 - Math.random() * 200,
      len: 10 + z * 26, v: 700 + z * 900, a: 0.22 + z * 0.4, lw: 0.6 + z * 1.1 };
  }
  const slant = 0.18;
  function frame(t) {
    if (!on) return;
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    for (const d of drops) {
      d.y += d.v * dt; d.x += d.v * dt * slant;
      if (d.y > h * (0.55 + Math.random() * 0.45)) {
        if (d.lw > 1.2 && splashes.length < 60) splashes.push({ x: d.x, y: d.y, r: 0, a: 0.5 });
        Object.assign(d, drop(false));
      }
      ctx.strokeStyle = `rgba(235,240,248,${d.a})`;
      ctx.lineWidth = d.lw;
      ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - d.len * slant, d.y - d.len); ctx.stroke();
    }
    // respingos: pequenos anéis achatados sobre a manta
    for (let i = splashes.length - 1; i >= 0; i--) {
      const s = splashes[i];
      s.r += 26 * dt; s.a -= 0.9 * dt;
      if (s.a <= 0) { splashes.splice(i, 1); continue; }
      ctx.strokeStyle = `rgba(235,240,248,${s.a})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
    }
    requestAnimationFrame(frame);
  }
  new ResizeObserver(size).observe(media);
  new IntersectionObserver(([e]) => {
    const was = on; on = e.isIntersecting;
    if (on && !was) { last = 0; requestAnimationFrame(frame); }
  }).observe(media);
  size();
  requestAnimationFrame(frame);
})();

// ---------- entrada dos blocos ao rolar ----------
(function entradas() {
  const groups = [
    '#problema .section-head, #problema .stack-5 > *',
    '#servicos .section-head > *, #servicos .rows > li, #servicos .frame',
    '#manta .section-head > *, #manta .layer-list > li, #manta .camadas',
    '#garantia .section-head, #garantia .rows > li, #garantia .prova',
    '#clientes .section-head > *, #clientes .depo > figure, #clientes .clientes',
    '.closing__cta .section-head > *, .closing__cta > .btn',
  ];
  if (reduce || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -12% 0px' });
  for (const sel of groups) {
    document.querySelectorAll(sel).forEach((el, i) => {
      // o que já está na tela ao carregar não espera
      if (el.getBoundingClientRect().top < innerHeight * 0.9) return;
      el.classList.add('sobe');
      el.style.setProperty('--d', `${Math.min(i, 6) * 80}ms`);
      io.observe(el);
    });
  }
  // rede de segurança: nada fica escondido
  setTimeout(() => document.querySelectorAll('.sobe:not(.is-in)').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) el.classList.add('is-in');
  }), 3000);
})();
