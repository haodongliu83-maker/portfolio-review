(() => {
  const section = document.getElementById('overview');
  const scene = section?.querySelector('.overview-scene');
  const panel = section?.querySelector('.overview-copy');
  if (!scene || !panel) return;

  // A narrow screen uses the portrait stone and CSS light passes. Keep its
  // entrance independent of the desktop canvas, texture loading and RAF loop.
  const phone = matchMedia('(max-width:700px), (max-height:500px) and (pointer:coarse)');
  const portraitArt = matchMedia('(max-width:700px)');
  let fetchingType = false;
  function prepareLettering() {
    if (!portraitArt.matches || fetchingType || section.classList.contains('phone-lettered')) return;
    fetchingType = true;
    // The original 1x plates cover a 3x mobile layout. Keep HTML as the
    // readable fallback until all three transparent plates have loaded.
    const plates = [
      ['.overview-identity .overview-lettering', 'assets/profile-type-identity-1x.png'],
      ['.overview-experience', 'assets/profile-type-stats-1x.png'],
      ['.overview-headline', 'assets/profile-type-headline-1x.png']
    ];
    Promise.all(plates.map(([selector,src]) => new Promise((resolve,reject) => {
      const layer = panel.querySelector(selector);
      if (!layer) { reject(); return; }
      const image = new Image();
      image.decoding = 'async';
      image.fetchPriority = 'low';
      image.alt = '';
      image.className = 'phone-profile-art';
      image.onload = () => resolve([layer,image]);
      image.onerror = reject;
      image.src = src;
    }))).then(images => {
      for (const [layer,image] of images) layer.append(image);
      section.classList.add('phone-lettered');
    }).catch(() => { fetchingType = false; });
  }
  function revealPhone(height, area) {
    const ratio = area > 0 ? height / area : 0;
    if (ratio >= .2) {
      prepareLettering();
      section.classList.add('phone-arrived');
    } else if (ratio <= .02) {
      // Do not replay on small scroll corrections or toolbar resizes.
      section.classList.remove('phone-arrived');
    }
  }
  const phoneObserver = window.IntersectionObserver && new IntersectionObserver(entries => {
    if (!phone.matches) return;
    const entry = entries[entries.length - 1];
    revealPhone(entry.intersectionRect.height,
      Math.min(entry.rootBounds?.height || innerHeight,entry.boundingClientRect.height));
  }, {threshold:[0,.01,.02,.1,.2,.32,.5]});
  let phoneFrame = 0;
  function measurePhone() {
    if (phoneFrame) return;
    phoneFrame = requestAnimationFrame(() => {
      phoneFrame = 0;
      if (!phone.matches) return;
      const rect = section.getBoundingClientRect();
      revealPhone(Math.min(innerHeight,rect.bottom) - Math.max(0,rect.top), Math.min(innerHeight,rect.height));
    });
  }
  function syncPhone() {
    if (phone.matches) {
      if (!document.documentElement.hasAttribute('data-portfolio-loading')) prepareLettering();
      if (phoneObserver) phoneObserver.observe(section);
      else {
        window.addEventListener('scroll',measurePhone,{passive:true});
        window.addEventListener('resize',measurePhone);
        measurePhone();
      }
    } else {
      phoneObserver?.disconnect();
      window.removeEventListener('scroll',measurePhone);
      window.removeEventListener('resize',measurePhone);
      section.classList.remove('phone-arrived');
    }
  }
  for (const query of [phone,portraitArt]) {
    if (query.addEventListener) query.addEventListener('change',syncPhone);
    else query.addListener(syncPhone);
  }
  window.addEventListener('portfolio:enter',prepareLettering,{once:true});
  window.addEventListener('online',prepareLettering);
  syncPhone();

  if (!window.IntersectionObserver || !window.ResizeObserver) return;

  const desktop = matchMedia('(min-width:701px)');
  const motion = matchMedia('(min-width:701px) and (prefers-reduced-motion:no-preference)');
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)');
  const duration = 3.6;
  let aura, assets, assetsReady = false, needsResize = true;
  let elapsed = 0, previous = null, frame = 0;
  let quality = 1, slowFrames = 0, measuredFrames = 0, sampleTime = 0;
  let entered = false, inView = false, complete = false, depthActive = false;

  function resetLook() {
    panel.style.removeProperty('--overview-type-offset');
    panel.style.removeProperty('--overview-core-offset');
  }
  function syncDepth() {
    const enabled = complete && inView && !document.hidden && !phone.matches && motion.matches && finePointer.matches;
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
    scene.style.removeProperty('--overview-plumes');
    for (const name of ['face','name','years','story']) {
      panel.style.removeProperty('--overview-' + name);
    }
  }

  function paint() {
    const progress = Math.min(1, elapsed / duration);
    // During the opening the streams travel to the lower lip of a mostly dark
    // crystal. After contact, their original advection and orbit take over.
    const growth = 1;
    const orbit = ease(.85, 2.8, elapsed);
    const upright = ease(.42, 2.12, elapsed);
    const drift = .0055 * Math.sin(elapsed * .19) + .002 * Math.sin(elapsed * .31);
    const angle = (upright - 1) * .045 + upright * drift;
    panel.style.setProperty('--crystal-angle', angle.toFixed(6) + 'rad');
    if (!complete) {
      panel.style.setProperty('--overview-face', .09 + .91 * ease(.78, 1.98, elapsed));
      scene.style.setProperty('--overview-plumes', .22 + .78 * ease(.15, 1.95, elapsed));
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
    const dt = previous === null ? 0 : Math.max(0, now - previous);
    previous = now;
    // Stay on the display clock. A blocked main thread must not teleport the
    // next visible fold across the crystal or skip an entire entrance cue.
    elapsed += Math.min(dt, 48) / 1000;
    if (dt > 0 && dt < 180 && quality > .60) {
      sampleTime += dt;
      measuredFrames++;
      if (dt > 24) slowFrames++;
      if (sampleTime >= 1500) {
        if (slowFrames > measuredFrames * .55) {
          quality = quality === 1 ? .78 : .60;
          aura?.resize(quality);
        }
        sampleTime = slowFrames = measuredFrames = 0;
      }
    }
    paint();
  }

  function prepare() {
    if (assets) return;
    const mineral = document.getElementById('overview-material').href;
    const entranceTextures = [mineral, new URL('overview-inflow-weave.webp', mineral).href,
      new URL('overview-veil.webp', mineral).href];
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

  function prepareScene() {
    if (!desktop.matches || phone.matches || document.hidden) return;
    if (!aura) {
      aura = window.createOverviewAtmosphere?.(scene, panel);
      aura?.draw(0, 0, -.045, 1, 0);
    }
    if (motion.matches) prepare();
  }

  function sync() {
    if (!desktop.matches || phone.matches) {
      aura?.destroy();
      aura = null;
      needsResize = true;
      if (entered && !complete) finish();
      panel.style.removeProperty('--crystal-angle');
    } else if (inView && !document.hidden) {
      prepareScene();
      if (needsResize && aura) {
        aura.resize(quality);
        needsResize = false;
      }
      if (!motion.matches) {
        entered = true;
        elapsed = Math.max(elapsed, duration);
        finish();
        panel.style.removeProperty('--crystal-angle');
        aura?.draw(0, 1, 0, 1, 1);
      }
    }

    const active = motion.matches && !phone.matches && inView && !document.hidden &&
      !document.documentElement.hasAttribute('data-portfolio-loading');
    section.classList.toggle('overview-awaiting', motion.matches && !phone.matches && !entered);
    section.classList.toggle('overview-motion-active', active);
    syncDepth();
    if (!active || !assetsReady) {
      cancelAnimationFrame(frame);
      frame = 0;
      return;
    }
    if (!entered) {
      entered = true;
      section.classList.remove('overview-awaiting');
      section.classList.add('overview-entering');
    }
    if (!frame) {
      paint();
      previous = null;
      sampleTime = slowFrames = measuredFrames = 0;
      frame = requestAnimationFrame(tick);
    }
  }

  window.addEventListener('portfolio:enter',sync,{once:true});
  const resize = new ResizeObserver(() => {
    needsResize = true;
    if (!desktop.matches || phone.matches || !inView || document.hidden) return;
    if (aura) {
      aura.resize(quality);
      needsResize = false;
    }
    if (!motion.matches) aura?.draw(0, 1, 0, 1, 1);
  });
  resize.observe(scene);
  resize.observe(panel);
  // Decode and initialize the still pose before an approaching section
  // starts animating. The ongoing render loop only runs while it is visible.
  new IntersectionObserver(entries => {
    if (entries[entries.length-1].isIntersecting && motion.matches) prepareScene();
  }, {rootMargin:'280px 0px'}).observe(section);
  new IntersectionObserver(entries => {
    // A direct #overview visit may queue both the pre-scroll and settled positions.
    const entry = entries[entries.length - 1];
    const height = Math.min(entry.rootBounds?.height || innerHeight, entry.boundingClientRect.height);
    inView = entry.isIntersecting && entry.intersectionRect.height >= (entered ? 1 : height * .16);
    sync();
  }, {threshold:[0,.0001,...Array.from({length:25}, (_, i) => (i+1)/25)]}).observe(section);
  motion.addEventListener('change', sync);
  finePointer.addEventListener('change', syncDepth);
  desktop.addEventListener('change', sync);
  phone.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  scene.addEventListener('pointermove', trackDepth, {passive:true});
  scene.addEventListener('pointerleave', resetLook);
  scene.addEventListener('pointercancel', resetLook);
  window.addEventListener('blur', resetLook);
  sync();
})();
