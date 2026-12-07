(() => {
  const section = document.getElementById('overview');
  const scene = section?.querySelector('.overview-scene');
  const panel = section?.querySelector('.overview-copy');
  if (!scene || !panel || !window.IntersectionObserver) return;

  const desktop = matchMedia('(min-width:701px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
  const entranceDuration = 2.84;
  const frameInterval = 1000 / 30;
  let state = 'awaiting';
  let visible = false;
  let frame = 0;
  let lastDraw = 0;
  let elapsed = 0;
  let atmosphere;

  function setState(next) {
    section.classList.remove('overview-' + state);
    state = next;
    section.classList.add('overview-' + state);
  }

  function ease(start, end, time) {
    const progress = Math.max(0, Math.min(1, (time - start) / (end - start)));
    return progress * progress * (3 - 2 * progress);
  }

  function drawAtmosphere() {
    const time = reducedMotion.matches ? 4.1 : elapsed;
    const density = .07 + .93 * ease(.3, 1, time);
    const crystalStrength = ease(1, 1.7, time);
    atmosphere?.draw(time, density, crystalStrength);
  }

  function finishEntrance() {
    elapsed = Math.max(elapsed, entranceDuration);
    setState('revealed');
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    const delta = now - lastDraw;
    if (delta + .5 < frameInterval) return;
    elapsed += delta / 1000;
    lastDraw = now;
    if (state === 'revealing' && elapsed >= entranceDuration) finishEntrance();
    drawAtmosphere();
  }

  function resize() {
    atmosphere?.resize();
    if (visible && !document.hidden) drawAtmosphere();
  }

  function sync() {
    const active = desktop.matches && visible && !document.hidden;
    section.classList.toggle('overview-on-screen', active);
    if (!active || reducedMotion.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      // Once started, the introduction settles even if the visitor scrolls away.
      if (state === 'revealing') finishEntrance();
    }
    if (!desktop.matches) {
      atmosphere?.destroy();
      atmosphere = null;
    }
    if (!active) return;

    if (!atmosphere) {
      atmosphere = window.createOverviewAtmosphere?.(scene, panel);
      atmosphere?.resize();
    }
    if (reducedMotion.matches) {
      if (state !== 'revealed') finishEntrance();
    } else {
      if (state === 'awaiting') setState('revealing');
      if (!frame) {
        lastDraw = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    drawAtmosphere();
  }

  setState('awaiting');
  const observer = new IntersectionObserver(entries => {
    const entry = entries.at(-1);
    const height = Math.min(entry.rootBounds?.height || innerHeight, entry.boundingClientRect.height);
    const requiredHeight = height * (state === 'awaiting' ? .55 : .04);
    visible = entry.isIntersecting && entry.intersectionRect.height >= requiredHeight;
    sync();
  }, {threshold: [0, .001, ...Array.from({length: 20}, (_, index) => (index + 1) / 20)]});
  observer.observe(section);
  if (window.ResizeObserver) {
    const sizes = new ResizeObserver(resize);
    sizes.observe(scene);
    sizes.observe(panel);
  }
  desktop.addEventListener('change', sync);
  reducedMotion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
})();
