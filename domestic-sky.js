(() => {
  const page = document.getElementById('domestic-page');
  const canvas = page.querySelector('.domestic-sky');
  const crystal = page.querySelector('.domestic-crystal-field');
  const atmosphere = crystal.parentElement;
  const desktop = matchMedia('(min-width: 701px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const colors = ['235,196,143', '249,221,175', '127,155,226'];
  const loopSeconds = 16;
  let renderCrystal;
  let ctx;
  let width = 0;
  let height = 0;
  let stars = [];
  let trails = [];
  let frame = 0;
  let clock = 0;
  let lastPaint = null;

  function randomSequence(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function prepare() {
    const rand = randomSequence(79123);
    const count = Math.min(600, Math.ceil(width * height / 4200));
    stars = Array.from({length: count}, () => ({
      x: rand() * width, y: rand() * height,
      radius: .4 + rand() * .72, tint: rand() < .14 ? colors[2] : colors[Math.floor(rand() * 2)],
      phase: rand() * Math.PI * 2, oscillations: 1 + Math.floor(rand() * 3),
      strength: .12 + rand() * .23, glint: rand() < .04,
    }));

    // Each path has its own stagger and a few permanent dust motes in its wake.
    trails = [
      {x: -.03, y: .86, delay: 0},
      {x: .81, y: .49, delay: 8.6},
    ].map(trail => ({
      ...trail, length: Math.min(width * .23, height * .47, 395) * (.85 + rand() * .3),
      life: 3.5 + rand() * .85,
      dust: Array.from({length: 29}, () => ({
        behind: .018 + rand() * .36, scatter: rand() * 2 - 1, size: .45 + rand() * .8,
      })),
    }));
  }

  function glint(x, y, size, tint, alpha) {
    const halo = ctx.createRadialGradient(x, y, 0, x, y, size * 1.8);
    halo.addColorStop(0, 'rgba(' + tint + ',' + alpha * .46 + ')');
    halo.addColorStop(1, 'rgba(' + tint + ',0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - size * 1.8, y - size * 1.8, size * 3.6, size * 3.6);
    ctx.fillStyle = 'rgba(' + tint + ',' + alpha + ')';
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.quadraticCurveTo(x + size * .08, y - size * .1, x + size * .72, y);
    ctx.quadraticCurveTo(x + size * .08, y + size * .1, x, y + size);
    ctx.quadraticCurveTo(x - size * .08, y + size * .1, x - size * .72, y);
    ctx.quadraticCurveTo(x - size * .08, y - size * .1, x, y - size);
    ctx.fill();
  }

  function paintTrail(trail) {
    const time = (clock + loopSeconds + 1.25 - trail.delay) % loopSeconds;
    const progress = time / trail.life;
    if (progress >= 1) return;

    const startX = width * trail.x;
    const startY = height * trail.y;
    const length = trail.length;
    const pathX = p => startX + length * p;
    const pathY = p => startY - length * (.73 * p - .18 * p * p);
    const x = pathX(progress);
    const y = pathY(progress);
    const tail = Math.max(0, progress - .34);
    const opacity = Math.sin(Math.PI * progress) ** 2;
    const stroke = ctx.createLinearGradient(pathX(tail), pathY(tail), x, y);
    stroke.addColorStop(0, 'rgba(189,146,92,0)');
    stroke.addColorStop(.7, 'rgba(224,180,118,' + opacity * .17 + ')');
    stroke.addColorStop(1, 'rgba(250,221,174,' + opacity * .48 + ')');
    ctx.strokeStyle = stroke;
    ctx.lineWidth = .85;
    ctx.beginPath();
    ctx.moveTo(pathX(tail), pathY(tail));
    const mid = (tail + progress) / 2;
    ctx.quadraticCurveTo(pathX(mid), 2 * pathY(mid) - (pathY(tail) + y) / 2, x, y);
    ctx.stroke();

    for (const mote of trail.dust) {
      const p = progress - mote.behind;
      if (p < 0) continue;
      const scatter = mote.scatter * (.7 + mote.behind * 14);
      const alpha = opacity * (1 - mote.behind / .4) * .4;
      ctx.fillStyle = 'rgba(235,196,143,' + alpha + ')';
      ctx.fillRect(pathX(p), pathY(p) + scatter, mote.size, mote.size);
    }
    glint(x, y, 1.3 + 3.1 * opacity, colors[1], .72 * opacity);
  }

  function paint() {
    renderCrystal?.(width, height, clock);
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = .38;
    for (const star of stars) {
      const pulse = .5 + .5 * Math.sin(clock * Math.PI * 2 / loopSeconds * star.oscillations + star.phase);
      const alpha = star.strength * (.25 + .75 * pulse * pulse);
      if (star.glint && pulse > .48) {
        glint(star.x, star.y, .8 + 2.9 * pulse * pulse, star.tint, alpha * 1.55);
      }
      ctx.fillStyle = 'rgba(' + star.tint + ',' + alpha + ')';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius * (.8 + .2 * pulse), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = .39;
    trails.forEach(paintTrail);
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    if (lastPaint === null || now - lastPaint >= 1000 / 30 - 1) {
      if (lastPaint !== null) clock = (clock + Math.min(now - lastPaint, 100) / 1000) % loopSeconds;
      paint();
      lastPaint = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function active() {
    return !page.hidden && desktop.matches && !document.hidden;
  }

  function onCrystalReady() {
    // A cached texture may finish during creation. Draw once after the renderer is assigned.
    queueMicrotask(() => {
      if (!renderCrystal) return;
      if (active()) paint();
      atmosphere.classList.add('is-ready');
    });
  }

  function sync() {
    cancelAnimationFrame(frame);
    lastPaint = null;
    if (!active()) return;

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    if (renderCrystal === undefined) {
      renderCrystal = window.createDomesticCrystalRenderer?.(crystal, onCrystalReady) ?? null;
    }
    ctx = ctx || canvas.getContext('2d');
    const scale = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2800000 / (w * h)));
    if (w !== width || h !== height || canvas.width !== Math.round(w * scale) ||
        canvas.height !== Math.round(h * scale)) {
      width = w;
      height = h;
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      ctx?.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0);
      prepare();
    }
    paint();
    if (!reducedMotion.matches) frame = requestAnimationFrame(tick);
  }

  crystal.addEventListener('webglcontextlost', () => atmosphere.classList.remove('is-ready'));
  new MutationObserver(sync).observe(page, {attributes: true, attributeFilter: ['hidden']});
  window.addEventListener('resize', sync);
  document.addEventListener('visibilitychange', sync);
  desktop.addEventListener('change', sync);
  reducedMotion.addEventListener('change', sync);
  sync();
})();
