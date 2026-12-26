(() => {
  const canvases = Array.from(document.querySelectorAll('.domestic-page > .domestic-sky'));
  const viewer = document.getElementById('viewer');
  const projection = document.getElementById('gallery-projection');
  const desktop = matchMedia('(min-width: 701px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const colors = ['147,197,238', '191,163,233', '236,200,156'];
  const loopSeconds = 14;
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
    const count = Math.min(1400, Math.ceil(width * height / 2300));
    stars = Array.from({length: count}, () => ({
      x: rand() * width, y: rand() * height,
      radius: .4 + rand() * .72, tint: rand() < .14 ? colors[2] : colors[Math.floor(rand() * 2)],
      phase: rand() * Math.PI * 2, cycles: 1 + Math.floor(rand() * 3),
      strength: .12 + rand() * .23, glint: rand() < .055,
    }));

    // Each path has its own stagger and a few permanent dust motes in its wake.
    trails = [
      {x: -.03, y: .86, delay: 0, tint: colors[0]},
      {x: .894, y: .51, delay: 4.7, tint: colors[2]},
      {x: .41, y: .23, delay: 8.2, tint: colors[0]},
      {x: .63, y: .84, delay: 11.2, tint: colors[1]},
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
    const time = (clock + 1.25 - trail.delay + loopSeconds) % loopSeconds;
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
    stroke.addColorStop(0, 'rgba(' + trail.tint + ',0)');
    stroke.addColorStop(.7, 'rgba(' + trail.tint + ',' + opacity * .17 + ')');
    stroke.addColorStop(1, 'rgba(' + trail.tint + ',' + opacity * .48 + ')');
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
      ctx.fillStyle = 'rgba(' + trail.tint + ',' + alpha + ')';
      ctx.fillRect(pathX(p), pathY(p) + scatter, mote.size, mote.size);
    }
    glint(x, y, 1.3 + 3.1 * opacity, trail.tint, .72 * opacity);
  }

  // Secondary galleries keep their original artwork. A filtered accent on
  // the dust and a small change in drift connect them to the same score.
  let accent=0;
  const edgeLight=new Image();
  edgeLight.decoding='async';
  edgeLight.src='assets/prism-nocturne.webp';
  function paint() {
    ctx.clearRect(0, 0, width, height);
    // The existing folds stay visible in the collections and their large image viewer.
    if (!edgeLight.src) edgeLight.src='assets/prism-nocturne.webp';
    if (edgeLight.naturalWidth) {
      const track=portfolioSoundtrack.read();
      ctx.save();
      ctx.globalCompositeOperation='screen';
      ctx.globalAlpha=.105+.047*track.wash+.02*track.voice;
      ctx.drawImage(edgeLight,0,0,width,height);
      ctx.restore();
    }
    window.drawDomesticFolds?.(ctx, width, height, clock);
    window.drawDomesticPrism?.(ctx, width, height, clock);
    ctx.globalAlpha = .52 + .24 * accent;
    for (const star of stars) {
      const pulse = .5 + .5 * Math.sin(clock * Math.PI * 2 / loopSeconds * star.cycles + star.phase);
      const alpha = star.strength * (.25 + .75 * pulse * pulse);
      if (star.glint && pulse > .48) {
        glint(star.x, star.y, .8 + 2.9 * pulse * pulse, star.tint, alpha * 1.55);
      }
      ctx.fillStyle = 'rgba(' + star.tint + ',' + alpha + ')';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius * (.8 + .2 * pulse), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = .45 + .18 * accent;
    trails.forEach(paintTrail);
    ctx.globalAlpha = 1;
  }

  function tick(now) {
    // Retain the current canvas behind a swipe or pinch. Give the compositor
    // and image decoder the frame budget until the gesture settles.
    const phone = handheldView.matches;
    const hold = phone && (movingOnPhone(now) || touching);
    const interval = phone && !accent ? 50 : 1000 / 30;
    if (!hold && (lastPaint === null || now - lastPaint >= interval - 1)) {
      if (lastPaint !== null) {
        const dt=Math.min(now-lastPaint,100)/1000;
        const audio=portfolioSoundtrack.read();
        const bell=Math.max(audio.left,audio.pearl,audio.right);
        accent+=(.5*audio.high+.36*audio.attack+.45*bell-accent)*(1-Math.exp(-dt*9));
        clock=(clock+dt*(1+.16*audio.mid))%loopSeconds;
      }
      paint();
      lastPaint = now;
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    lastPaint = null;
    if (document.hidden) return;
    // Hand the existing phase to the open gallery and back to its collection.
    let canvas;
    if (viewer.open) {
      if (viewer.dataset.view !== 'gallery') return;
      canvas = projection;
    } else {
      canvas = canvases.find(node => !node.parentElement.hidden && !node.parentElement.inert);
    }
    if (!canvas) return;

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    ctx = canvas.getContext('2d');
    if (!ctx) return;
    const scale = Math.min(devicePixelRatio || 1, handheldView.matches ? 1 : 1.5,
      Math.sqrt((handheldView.matches ? 360000 : 2800000) / (w * h)));
    const bitmapWidth = Math.round(w * scale);
    const bitmapHeight = Math.round(h * scale);
    if (canvas.width !== bitmapWidth) canvas.width = bitmapWidth;
    if (canvas.height !== bitmapHeight) canvas.height = bitmapHeight;
    ctx.setTransform(bitmapWidth / w, 0, 0, bitmapHeight / h, 0, 0);
    if (w !== width || h !== height) {
      width = w;
      height = h;
      prepare();
    }
    paint();
    if (!reducedMotion.matches) frame = requestAnimationFrame(tick);
  }

  const observer = new MutationObserver(sync);
  let touching = false;
  const watchGesture = e => { touching = e.touches.length > 0; };
  for (const type of ['touchstart','touchend','touchcancel'])
    document.addEventListener(type,watchGesture,{passive:true,capture:true});
  observer.observe(viewer, {attributes: true, attributeFilter: ['open', 'data-view']});
  for (const canvas of canvases) {
    observer.observe(canvas.parentElement, {attributes: true, attributeFilter: ['hidden', 'inert']});
  }
  window.addEventListener('resize', sync);
  document.addEventListener('visibilitychange', () => { touching=false; sync(); });
  desktop.addEventListener('change', sync);
  reducedMotion.addEventListener('change', sync);
  sync();
})();
