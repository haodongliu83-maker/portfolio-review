(() => {
  const hero = document.querySelector('.hero');
  const viewer = document.getElementById('viewer');
  const screeningPlayer = document.getElementById('screening-player');
  const manualReader = document.getElementById('manual-reader');
  const packagingReader = document.getElementById('packaging-reader');
  const transport = document.querySelector('#transport');
  const transportText = document.querySelector('#transport-text');
  const transportGlyph = transport.querySelector('.transport-glyph');
  const sound = document.querySelector('#sound');
  const soundHome = sound.parentElement;
  const desktop = matchMedia('(min-width: 701px)');
  const finePointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let surface;
  const continuation = new Map(
    Array.from(document.querySelectorAll('#overview-refraction, #work-refraction, #render-refraction, #screening-refraction, #manual-refraction, #packaging-refraction'), canvas => [
      canvas.parentElement, {canvas, surface: null, visible: false},
    ]),
  );
  const theatrePanes = [...continuation].filter(([, {canvas}]) =>
    canvas.id === 'render-refraction' || canvas.id === 'screening-refraction' || canvas.id === 'manual-refraction' || canvas.id === 'packaging-refraction');
  const lowPower = navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
  let shards;
  const crystalStage = hero.querySelector('.hero-shards');
  let depthX = 0, depthY = 0;
  function setDepth(x = 0, y = 0) {
    if (x === depthX && y === depthY) return;
    depthX = x;
    depthY = y;
    crystalStage.style.setProperty('--pointer-shift-x', x + 'px');
    crystalStage.style.setProperty('--pointer-shift-y', y + 'px');
  }
  const bands = ['bass', 'mid', 'high', 'attack'];
  const frame = {time: 0, swell: 0, x: .5, y: .45, bass: 0, mid: 0, high: 0, attack: 0};
  const pointer = {x: frame.x, y: frame.y};
  let paused = reduce.matches || Boolean(navigator.connection?.saveData);
  const initialHero = hero.getBoundingClientRect();
  let visible = initialHero.height > 0 && initialHero.bottom > 0 && initialHero.top < innerHeight;
  let nextFrame = 0;
  let lastDraw = 0;
  let lastBandUpdate = 0;
  let frameInterval = 1 / 72;

  function continuationOnScreen() {
    if (!desktop.matches) return false;
    for (const pane of continuation.values()) {
      if (pane.visible) return true;
    }
    return false;
  }
  function drawFoil() {
    if (visible) {
      surface ??= createRefraction(document.querySelector('#refraction'));
      surface.draw(frame);
    }
    if (!desktop.matches) return;
    for (const pane of continuation.values()) {
      if (!pane.visible) continue;
      pane.surface ??= createRefraction(pane.canvas,hero);
      pane.surface.draw(frame);
    }
  }
  function step(now) {
    nextFrame = 0;
    if ((!visible && !continuationOnScreen()) || document.hidden || paused) return;
    const elapsed = (now - lastDraw) / 1000;
    if (!lastDraw || elapsed >= frameInterval - .001) {
      const dt = lastDraw ? Math.min(.12, elapsed) : 1 / 30;
      lastDraw = now;
      const sample = portfolioSoundtrack.read();
      for (const band of bands) {
        const target = sample[band];
        const speed = target > frame[band] ? 28 : 12;
        frame[band] += (target - frame[band]) * (1 - Math.exp(-dt * speed));
      }
      frame.swell += (frame.bass - frame.swell) * (1 - Math.exp(-dt * 3.2));
      frame.time += dt * (.61 + frame.mid * .50 + frame.swell * .17);
      frame.x += (pointer.x - frame.x) * (1 - Math.exp(-dt * 5));
      frame.y += (pointer.y - frame.y) * (1 - Math.exp(-dt * 5));
      drawFoil();
      if (desktop.matches && visible) shards.light.draw(now,dt,frame);
      if (visible && now - lastBandUpdate >= 40) {
        for (const band of bands) hero.style.setProperty('--' + band, frame[band].toFixed(3));
        lastBandUpdate = now;
      }
    }
    nextFrame = requestAnimationFrame(step);
  }

  function syncMotion() {
    cancelAnimationFrame(nextFrame);
    nextFrame = 0;
    lastDraw = 0;
    const covered = desktop.matches && (screeningPlayer?.open || manualReader?.open || packagingReader?.open ||
      (viewer.open && viewer.dataset.view === 'gallery'));
    const animating = visible && !document.hidden && !paused && !covered;
    if (!animating) setDepth();
    if (visible) shards ??= mountHeroShards();
    shards?.setActive(animating);
    if (!animating) shards?.light.clear();
    if (covered || (!visible && !continuationOnScreen()) || document.hidden) return;
    drawFoil();
    // Set one cadence for both sides of the cut, including the 2D renderer.
    const quietProjection = !visible && theatrePanes.some(([projection, pane]) =>
      pane.visible && (lowPower || projection.closest('section')?.dataset.renderer === 'canvas2d'));
    frameInterval = quietProjection || hero.dataset.renderer === "canvas2d" ? 1 / 30 : 1 / 72;
    if (!paused) nextFrame = requestAnimationFrame(step);
  }

  function updateControls() {
    const label = paused ? '开启动效' : '暂停动效';
    transport.setAttribute('aria-label', label);
    transportText.textContent = label;
    transportGlyph.textContent = paused ? '▷' : 'Ⅱ';
    hero.classList.toggle('motion-paused', paused);
  }

  transport.addEventListener('click', () => {
    paused = !paused;
    updateControls();
    syncMotion();
  });
  reduce.addEventListener('change', () => {
    paused = reduce.matches;
    updateControls();
    syncMotion();
  });
  hero.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || paused) { setDepth(); return; }
    if (desktop.matches) {
      if (finePointer.matches && !reduce.matches) {
        const rect = hero.getBoundingClientRect();
        const x = Math.max(-1, Math.min(1, 2 * (event.clientX - rect.left) / rect.width - 1));
        const y = Math.max(-1, Math.min(1, 2 * (event.clientY - rect.top) / rect.height - 1));
        // Limit the nearest layer to ±7px horizontally and ±4.5px vertically.
        setDepth(Math.round(x * 7 * 10) / 10, Math.round(y * 4.5 * 10) / 10);
      }
      if (finePointer.matches && !reduce.matches && !event.target.closest('.greet-word,.overline,.manifesto,.hero-bottom,.masthead a,.masthead button')) {
        shards?.light.aim(event.clientX,event.clientY,performance.now());
      } else {
        shards?.light.leave();
      }
      return;
    }
    const box = hero.getBoundingClientRect();
    pointer.x = (event.clientX - box.left) / box.width;
    pointer.y = (event.clientY - box.top) / box.height;
  }, {passive: true});
  function releasePointer() {
    setDepth();
    pointer.x=.5; pointer.y=.45;
    shards?.light.leave();
  }
  hero.addEventListener('pointerleave', releasePointer);
  hero.addEventListener('pointercancel', releasePointer);
  hero.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse') releasePointer();
  }, {passive:true});
  finePointer.addEventListener('change', releasePointer);
  window.addEventListener('blur', releasePointer);
  window.addEventListener('resize', () => {
    if (!document.hidden && paused) drawFoil();
  }, {passive: true});

  // One gently damped pointer position for both sides of a section boundary.
  window.addEventListener('pointermove', event => {
    if (!desktop.matches || paused || event.pointerType !== 'mouse') return;
    pointer.x = event.clientX / innerWidth;
    pointer.y = event.clientY / innerHeight;
  }, {passive: true});

  function positionSound() {
    const dialog = document.querySelector('dialog[open]');
    const parent = desktop.matches ? soundHome : dialog || (visible ? soundHome : document.body);
    if (sound.parentNode !== parent) parent.append(sound);
    sound.classList.toggle('floating-sound', parent !== soundHome);
  }

  desktop.addEventListener('change', () => {
    releasePointer();
    frame.x=pointer.x; frame.y=pointer.y;
    shards?.light.clear();
    lastPoint=null;
    particles.length=0;
    if (context) context.clearRect(0,0,canvas.width,canvas.height);
    positionSound();
    syncMotion();
  });
  const observeDialogs = new MutationObserver(records => {
    positionSound();
    if (records.some(record => record.target === viewer || record.target === screeningPlayer ||
        record.target === manualReader || record.target === packagingReader)) syncMotion();
  });
  document.querySelectorAll('dialog').forEach(dialog => {
    observeDialogs.observe(dialog, {attributes: true, attributeFilter: ['open', 'data-view']});
  });
  function syncSurfaceVisibility() {
    document.body.classList.toggle('beyond-hero', !visible);
    positionSound();
    syncMotion();
  }
  if ('IntersectionObserver' in window) {
    const surfaces = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const onScreen = entry.isIntersecting && entry.intersectionRect.height > 0;
        if (entry.target === hero) visible = onScreen;
        else continuation.get(entry.target).visible = onScreen;
      }
      syncSurfaceVisibility();
    }, {threshold: [0,.0001,.03]});
    surfaces.observe(hero);
    for (const projection of continuation.keys()) surfaces.observe(projection);
  } else {
    const isOnScreen = element => {
      const {top, bottom, height} = element.getBoundingClientRect();
      return height > 0 && bottom > 0 && top < innerHeight;
    };
    const updateVisible = () => {
      visible = isOnScreen(hero);
      for (const [projection, pane] of continuation) pane.visible = isOnScreen(projection);
      syncSurfaceVisibility();
    };
    window.addEventListener('scroll',updateVisible,{passive:true});
    window.addEventListener('resize',updateVisible,{passive:true});
    window.addEventListener('hashchange',updateVisible);
    updateVisible();
  }
  document.addEventListener('visibilitychange', syncMotion);
  updateControls();
  syncMotion();

  const menu = document.querySelector('#menu');
  const menuOpen = document.querySelector('#menu-open');
  const menuClose = document.querySelector('#menu-close');
  menuOpen.addEventListener('click', () => {
    menu.showModal();
    menuOpen.setAttribute('aria-expanded','true');
    menuClose.focus();
  });
  menuClose.addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => {
    menuOpen.setAttribute('aria-expanded','false');
  });
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => menu.close()));
  menu.querySelector('[data-menu-about]').addEventListener('click', () => {
    menu.close();
    document.querySelector('footer [data-open="about"]').click();
    document.querySelector('#viewer').addEventListener('close', () => menuOpen.focus({preventScroll:true}), {once:true});
  });

  const canvas = document.querySelector('#traces');
  const context = canvas.getContext('2d');
  const particles = [];
  let trailFrame = 0;
  let lastPoint;
  function drawTrail(now) {
    trailFrame = 0;
    context.clearRect(0,0,canvas.width,canvas.height);
    for (let index = particles.length - 1; index >= 0; index--) {
      const p = particles[index], age = (now - p.born) / 680;
      if (age >= 1 || !visible || paused || reduce.matches) { particles.splice(index,1); continue; }
      context.fillStyle = 'rgba(196,217,255,' + ((1-age)*.48) + ')';
      context.beginPath();
      context.arc(p.x + p.dx * age, p.y - age * 10, 1.25-age*.9, 0, Math.PI*2);
      context.fill();
    }
    if (particles.length) trailFrame = requestAnimationFrame(drawTrail);
  }
  hero.addEventListener('pointermove', event => {
    if (!context || desktop.matches || event.pointerType !== 'mouse' || paused || reduce.matches) return;
    const rect = hero.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    if (!lastPoint || Math.hypot(x-lastPoint.x, y-lastPoint.y)>14) {
      lastPoint = {x,y};
      if (canvas.width !== hero.clientWidth || canvas.height !== hero.clientHeight) {
        canvas.width = hero.clientWidth; canvas.height = hero.clientHeight;
      }
      if (particles.length < 28) particles.push({x,y,dx:Math.random()*8-4,born:performance.now()});
      if (!trailFrame) trailFrame = requestAnimationFrame(drawTrail);
    }
  }, {passive:true});
  hero.addEventListener('pointerleave', () => {
    lastPoint = null;
  });
})();
