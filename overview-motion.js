(() => {
  const section = document.getElementById('overview');
  const scene = section?.querySelector('.overview-scene');
  const panel = section?.querySelector('.overview-copy');
  if (!scene || !panel || !window.IntersectionObserver || !window.ResizeObserver) return;

  const desktop = matchMedia('(min-width:701px)');
  const motion = matchMedia('(min-width:701px) and (prefers-reduced-motion:no-preference)');
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)');
  const birth = .95, fullSize = 3.5, duration = 4.6;
  const turn = 2 * Math.PI;
  const frameInterval = 1000 / 30;
  let aura, assets, assetsReady = false;
  let elapsed = 0, previous = 0, nextPaint = 0, frame = 0;
  let entered = false, inView = false, complete = false, depthActive = false;

  function resetLook() {
    panel.style.removeProperty('--overview-type-offset');
    panel.style.removeProperty('--overview-core-offset');
  }
  function syncDepth() {
    const enabled = complete && inView && !document.hidden && motion.matches && finePointer.matches;
    if (depthActive === enabled) return;
    depthActive = enabled;
    section.classList.toggle('overview-depth-active', enabled);
    if (!enabled) resetLook();
  }
  function trackDepth(event) {
    if (!depthActive) return;
    if (event.pointerType !== 'mouse') { resetLook(); return; }
    // Measure the stationary scene. The two optical planes never affect the
    // contour used by the rotating rim or by the incoming smoke.
    const area = scene.getBoundingClientRect();
    const axis = value => Math.max(-1, Math.min(1, value * 2 - 1));
    const x = axis((event.clientX - area.left) / area.width);
    const y = axis((event.clientY - area.top) / area.height);
    const snap = px => Math.round(px * devicePixelRatio) / devicePixelRatio + 'px';
    panel.style.setProperty('--overview-type-offset', snap(x*15) + ' ' + snap(y*10));
    panel.style.setProperty('--overview-core-offset', snap(-x*13) + ' ' + snap(-y*9));
  }

  function ease(start, end, value) {
    const u = Math.min(1, Math.max(0, (value - start) / (end - start)));
    return u * u * (3 - 2 * u);
  }

  function paint() {
    const progress = Math.min(1, elapsed / duration);
    const growth = ease(birth, fullSize, elapsed);
    const orbit = ease(fullSize, duration, elapsed);
    // The last part of the entrance has the same angular speed as the idle turn.
    const angle = (growth - 1) * .82 * Math.PI + (elapsed - fullSize) * turn / 120;
    panel.style.setProperty('--crystal-angle', angle + 'rad');
    if (!complete) {
      panel.style.setProperty('--overview-growth', growth);
      panel.style.setProperty('--overview-writing', ease(.76, 1, growth));
      if (progress === 1) {
        complete = true;
        section.classList.remove('overview-entering');
        panel.style.removeProperty('--overview-growth');
        panel.style.removeProperty('--overview-writing');
        syncDepth();
      }
    }
    aura?.draw(elapsed, progress, angle, growth, orbit);
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now + .5 < nextPaint) return;
    elapsed += (now - previous) / 1000;
    previous = now;
    // Keep the smoke on the same cadence through the end of the introduction.
    // Advance by whole intervals so irregular display refreshes don't accumulate drift.
    nextPaint += (1 + Math.floor((now + .5 - nextPaint) / frameInterval)) * frameInterval;
    paint();
  }

  function prepare() {
    if (assets) return;
    // Start the shared clock once the photograph and the flow texture can be drawn.
    const mineral = document.getElementById('overview-material').href;
    assets = Promise.allSettled([mineral, new URL('overview-inflow-weave.webp', mineral).href].map(url => {
      const image = new Image();
      image.src = url;
      return image.decode();
    }));
    const startClock = () => {
      if (assetsReady) return;
      assetsReady = true;
      sync();
    };
    // Slow image requests must not keep the overview copy hidden indefinitely.
    const deadline = setTimeout(startClock, 1800);
    assets.then(() => { clearTimeout(deadline); startClock(); });
  }

  function sync() {
    if (!desktop.matches) {
      aura?.destroy();
      aura = null;
    } else if (inView && !document.hidden) {
      if (!aura) {
        aura = window.createOverviewAtmosphere?.(scene, panel);
        aura?.resize();
      }
      if (motion.matches) {
        prepare();
      } else {
        entered = complete = true;
        elapsed = Math.max(elapsed, duration);
        section.classList.remove('overview-entering');
        panel.style.removeProperty('--overview-growth');
        panel.style.removeProperty('--overview-writing');
        panel.style.removeProperty('--crystal-angle');
        aura?.draw(0, 1, 0, 1, 1);
      }
    }

    const active = motion.matches && inView && !document.hidden;
    section.classList.toggle('overview-awaiting', motion.matches && !entered);
    section.classList.toggle('overview-motion-active', active);
    syncDepth();
    if (!active || !assetsReady) {
      cancelAnimationFrame(frame);
      frame = 0;
      if (active && !complete) aura?.draw(0, 0, -.82 * Math.PI, 0, 0);
      return;
    }
    if (!entered) {
      entered = true;
      section.classList.remove('overview-awaiting');
      section.classList.add('overview-entering');
    }
    if (!frame) {
      paint();
      previous = performance.now();
      nextPaint = previous + frameInterval;
      frame = requestAnimationFrame(tick);
    }
  }

  const resize = new ResizeObserver(() => {
    if (!desktop.matches || !inView || document.hidden) return;
    aura?.resize();
    if (!motion.matches) aura?.draw(0, 1, 0, 1, 1);
  });
  resize.observe(scene);
  resize.observe(panel);
  new IntersectionObserver(entries => {
    // A direct #overview visit may queue both the pre-scroll and settled positions.
    const entry = entries[entries.length - 1];
    const height = Math.min(entry.rootBounds?.height || innerHeight, entry.boundingClientRect.height);
    inView = entry.isIntersecting && entry.intersectionRect.height >= (entered ? 1 : height * .58);
    sync();
  }, {threshold:[0,.0001,...Array.from({length:25}, (_, i) => (i+1)/25)]}).observe(section);
  motion.addEventListener('change', sync);
  finePointer.addEventListener('change', syncDepth);
  desktop.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  scene.addEventListener('pointermove', trackDepth, {passive:true});
  scene.addEventListener('pointerleave', resetLook);
  scene.addEventListener('pointercancel', resetLook);
  window.addEventListener('blur', resetLook);
  sync();
})();
