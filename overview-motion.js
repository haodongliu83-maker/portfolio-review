(() => {
  const section = document.getElementById('overview');
  const scene = section?.querySelector('.overview-scene');
  const panel = section?.querySelector('.overview-copy');
  if (!scene || !panel || !window.IntersectionObserver || !window.ResizeObserver) return;

  const desktop = matchMedia('(min-width:701px)');
  const motion = matchMedia('(min-width:701px) and (prefers-reduced-motion:no-preference)');
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)');
  const duration = 3.6;
  const turn = 2 * Math.PI;
  const frameInterval = 1000 / 30;
  let aura, contactLight, assets, assetsReady = false;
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

  function finish() {
    complete = true;
    section.classList.remove('overview-entering');
    contactLight?.remove();
    contactLight = null;
    scene.style.removeProperty('--overview-plumes');
    scene.style.removeProperty('--overview-flow-radius');
    for (const name of ['tilt','face','contact','key','polish','name','years','story']) {
      panel.style.removeProperty('--overview-' + name);
    }
  }

  function paint() {
    const progress = Math.min(1, elapsed / duration);
    // During the opening the streams travel to the lower lip of a mostly dark
    // crystal. After contact, their original advection and orbit take over.
    const growth = .96 + .04 * ease(0, .85, elapsed);
    const orbit = ease(.85, 2.8, elapsed);
    const upright = ease(.42, 2.12, elapsed);
    const angle = (upright - 1) * .055 * Math.PI + (elapsed - 2.12) * turn / 120;
    panel.style.setProperty('--crystal-angle', angle + 'rad');
    if (!complete) {
      panel.style.setProperty('--overview-tilt', (upright - 1) * 12 + 'deg');
      panel.style.setProperty('--overview-face', .09 + .91 * ease(.78, 1.98, elapsed));
      scene.style.setProperty('--overview-plumes', .22 + .78 * ease(.15, 1.95, elapsed));
      panel.style.setProperty('--overview-contact', ease(.04, .53, elapsed) * (1 - ease(1.96, 2.69, elapsed)));
      panel.style.setProperty('--overview-key', 181 + 219 * ease(.37, 2.50, elapsed) + 'deg');
      panel.style.setProperty('--overview-polish', ease(1.65, 2.68, elapsed));
      panel.style.setProperty('--overview-name', ease(1.04, 1.68, elapsed));
      panel.style.setProperty('--overview-years', ease(1.83, 2.45, elapsed));
      panel.style.setProperty('--overview-story', ease(2.34, 3.46, elapsed));
      if (progress === 1) {
        finish();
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
    const entranceTextures = [mineral, new URL('overview-inflow-weave.webp', mineral).href,
      new URL('overview-facet-glint.webp', mineral).href];
    assets = Promise.allSettled(entranceTextures.map(url => {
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
        entered = true;
        elapsed = Math.max(elapsed, duration);
        finish();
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
      if (active && !complete) aura?.draw(0, 0, 0, .96, 0);
      return;
    }
    if (!entered) {
      entered = true;
      contactLight = document.createElement('span');
      contactLight.className = 'overview-contact-light';
      contactLight.setAttribute('aria-hidden', 'true');
      panel.prepend(contactLight);
      section.classList.remove('overview-awaiting');
      section.classList.add('overview-entering');
      scene.style.setProperty('--overview-flow-radius', panel.offsetWidth / 2 + 'px');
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
    if (!complete) scene.style.setProperty('--overview-flow-radius', panel.offsetWidth / 2 + 'px');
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
