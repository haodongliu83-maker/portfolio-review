(() => {
  const hero = document.querySelector('.hero');
  const viewer = document.getElementById('viewer');
  const screeningPlayer = document.getElementById('screening-player');
  const manualReader = document.getElementById('manual-reader');
  const packagingReader = document.getElementById('packaging-reader');
  const desktop = matchMedia('(min-width: 701px)');
  const finePointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const main = document.querySelector('#portfolio-main');
  const stage = document.querySelector('#prism-stage');
  let prism, prismPending = false;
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
  const signals = [...bands, 'wake1','wake2','wake3'];
  const frame = {time: 0, swell: 0, x: .5, y: .45, ...portfolioSoundtrack.read()};
  const story = ['tone','wash','pace','voice','lift','chorus','finale'];
  const phrasing = ['travel','relay'];
  const notes = ['left','pearl','right'];
  const pointer = {x: frame.x, y: frame.y};
  // The phone starts its visual layer independently from audio and video.
  // Reduced motion still suppresses spatial CSS transitions and parallax.
  const defaultPause = () => !handheldView.matches && (reduce.matches || !!navigator.connection?.saveData);
  let paused = defaultPause();
  const initialHero = hero.getBoundingClientRect();
  // Deep links are positioned by the router on the first frame. Wait for
  // an actual intersection instead of starting the home film during that jump.
  const deepLink = handheldView.matches && location.hash && location.hash !== '#home';
  let visible = !deepLink && initialHero.height > 0 && initialHero.bottom > 0 && initialHero.top < innerHeight;
  let nextFrame = 0;
  let lastDraw = 0;
  let lastBandUpdate = 0;
  let previousTick = 0, slowTicks = 0;
  let sliding = false, settleTimer;

  const menu = document.querySelector('#menu');
  function covered() {
    return main.hidden || main.hasAttribute('data-finale-cover') ||
      menu.open || screeningPlayer?.open || manualReader?.open ||
      packagingReader?.open || (viewer.open && (handheldView.matches || viewer.dataset.view === 'gallery'));
  }
  function suspended() {
    return document.hidden || sliding || covered() ||
      (handheldView.matches && document.documentElement.hasAttribute('data-portfolio-loading'));
  }
  function animateFoil() {
    // The mobile fallback already moves in CSS. It needs no frame clock
    // while the GPU is starting, unavailable, or recovering a lost context.
    return !paused && (!handheldView.matches || prism?.ready);
  }

  function drawFoil() {
    if (!prism && handheldView.matches) {
      if (prismPending) return;
      prismPending = true;
      stage.classList.add('is-diffuse');
      // Give the posters, lettering and controls the first paint before
      // opening a GPU context and starting the shader compiler.
      function start() {
        prismPending = false;
        if (!prism && !suspended()) prism = createPrismStage(stage, refreshStill);
      }
      if (window.requestIdleCallback) window.requestIdleCallback(start,{timeout:450});
      else setTimeout(start,80);
      return;
    }
    prism ??= createPrismStage(stage, refreshStill);
    prism.draw(frame);
  }

  function refreshStill() {
    if (nextFrame || suspended()) return;
    drawFoil();
    if (animateFoil()) nextFrame = requestAnimationFrame(step);
  }

  function step(now) {
    nextFrame = 0;
    if (!animateFoil() || suspended()) return;
    const elapsed = (now - lastDraw) / 1000;
    const phoneHome = handheldView.matches && visible;
    // During sustained frame pressure, give the films priority over the
    // background shader. A one-off layout or scroll costs no quality.
    if (phoneHome && previousTick) {
      slowTicks = Math.min(48,Math.max(0,slowTicks + (now-previousTick > 35 ? 2 : -1)));
    }
    previousTick = now;
    const interval = handheldView.matches ?
      1 / (phoneHome && slowTicks >= 16 ? 12 :
        portfolioSoundtrack.state === 'playing' || (phoneHome && !lowPower) ? 30 : lowPower ? 15 : 20) : 1 / (lowPower ? 30 : 72);
    if (!lastDraw || elapsed >= interval - .001) {
      const dt = lastDraw ? Math.min(.12, elapsed) : 1 / 30;
      lastDraw = now;
      const sample = portfolioSoundtrack.read();
      for (const band of signals) {
        const target = sample[band];
        const speed = target > frame[band] ? 28 : 12;
        frame[band] += (target - frame[band]) * (1 - Math.exp(-dt * speed));
      }
      frame.swell += (frame.bass - frame.swell) * (1 - Math.exp(-dt * 3.2));
      for (const key of story) frame[key] += (sample[key] - frame[key]) * (1 - Math.exp(-dt * 5));
      for (const key of phrasing) frame[key] += (sample[key] - frame[key]) * (1 - Math.exp(-dt * 18));
      for (const key of notes) frame[key] += (sample[key] - frame[key]) * (1 - Math.exp(-dt * 36));
      // Keep the glass moving when the visitor hasn't opted into music.
      const tempo = handheldView.matches && portfolioSoundtrack.state !== 'playing'
        ? (reduce.matches ? .75 : phoneHome ? 1.24 : 1.02) : .68;
      frame.time += dt * (tempo + frame.pace * .81 + frame.swell * .16);
      frame.x += (pointer.x - frame.x) * (1 - Math.exp(-dt * 5));
      frame.y += (pointer.y - frame.y) * (1 - Math.exp(-dt * 5));
      drawFoil();
      if (desktop.matches && !handheldView.matches && visible) shards.light.draw(now,dt,frame);
      if (visible && !handheldView.matches && now - lastBandUpdate >= 40) {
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
    previousTick = 0;
    if (stage.hidden) stage.hidden = false;
    const obscured = suspended();
    stage.classList.toggle('hold-light',paused || obscured);
    const animating = visible && !obscured && !paused &&
      !document.documentElement.hasAttribute('data-portfolio-loading');
    if (!animating) setDepth();
    if (visible && !sliding) shards ??= mountHeroShards();
    shards?.setActive(animating);
    if (!animating) shards?.light.clear();
    if (!obscured) refreshStill();
  }

  window.addEventListener('portfolio:enter',syncMotion,{once:true});

  function syncPreferences() {
    paused = defaultPause();
    hero.classList.toggle('motion-paused', paused);
    releasePointer();
    syncMotion();
  }
  reduce.addEventListener('change', syncPreferences);
  handheldView.addEventListener('change', syncPreferences);
  window.addEventListener('pageshow', syncMotion);
  // The two planes follow a fingertip at different depths. Leave native
  // scrolling in charge: the browser cancels the pointer as a swipe begins.
  function followTouch(event) {
    if (!event.isPrimary || !handheldView.matches || reduce.matches || suspended() ||
        !visible || event.target.closest('a,button')) return;
    pointer.x = event.clientX / innerWidth;
    pointer.y = event.clientY / innerHeight;
    setDepth((pointer.x - .5) * 19, (pointer.y - .5) * 15);
  }
  hero.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') { followTouch(event); return; }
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
  hero.addEventListener('pointerup', event => {
    if (event.pointerType === 'touch') releasePointer();
  }, {passive:true});
  hero.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch') followTouch(event);
    else if (event.pointerType !== 'mouse') releasePointer();
  }, {passive:true});
  finePointer.addEventListener('change', releasePointer);
  window.addEventListener('blur', releasePointer);
  window.addEventListener('resize', () => {
    if (paused) refreshStill();
  }, {passive: true});

  // One gently damped pointer position for both sides of a section boundary.
  window.addEventListener('pointermove', event => {
    if (!desktop.matches || paused || event.pointerType !== 'mouse') return;
    pointer.x = event.clientX / innerWidth;
    pointer.y = event.clientY / innerHeight;
  }, {passive: true});


  desktop.addEventListener('change', () => {
    releasePointer();
    frame.x=pointer.x; frame.y=pointer.y;
    shards?.light.clear();
    lastPoint=null;
    particles.length=0;
    if (context) context.clearRect(0,0,canvas.width,canvas.height);
    syncMotion();
  });
  const observeDialogs = new MutationObserver(records => {
    if (records.some(record => record.target === menu || record.target === viewer || record.target === screeningPlayer ||
        record.target === manualReader || record.target === packagingReader)) syncMotion();
  });
  document.querySelectorAll('dialog').forEach(dialog => {
    observeDialogs.observe(dialog, {attributes: true, attributeFilter: ['open', 'data-view']});
  });
  // The backdrop stays mounted between sections. Stop its clock behind full-page views.
  function syncSurfaceVisibility(onScreen) {
    if (visible === onScreen && document.body.classList.contains('beyond-hero') === !onScreen) return;
    visible = onScreen;
    document.body.classList.toggle('beyond-hero', !visible);
    syncMotion();
  }
  if ('IntersectionObserver' in window) {
    const surfaces = new IntersectionObserver(entries => {
      const last = entries[entries.length-1];
      syncSurfaceVisibility(last.isIntersecting && last.intersectionRect.height > 0);
    },{threshold: [0,.0001,.03]});
    surfaces.observe(hero);
  } else {
    const updateVisible = () => {
      const rect = hero.getBoundingClientRect();
      syncSurfaceVisibility(rect.height > 0 && rect.bottom > 0 && rect.top < innerHeight);
    };
    window.addEventListener('scroll',updateVisible,{passive:true});
    window.addEventListener('resize',updateVisible,{passive:true});
    updateVisible();
  }
  new MutationObserver(syncMotion).observe(main,{attributes:true,attributeFilter:['hidden','data-finale-cover']});
  // Keep the latest composited frames on screen while native scrolling
  // moves two chapters together. Resume only the surfaces still visible.
  function settle() {
    sliding = false;
    syncMotion();
  }
  window.addEventListener('scroll', () => {
    if (!handheldView.matches) {
      if (paused) refreshStill();
      return;
    }
    if (!sliding) {
      sliding = true;
      syncMotion();
    }
    clearTimeout(settleTimer);
    settleTimer = setTimeout(settle,145);
  }, {passive:true});
  document.addEventListener('visibilitychange', syncMotion);
  syncPreferences();

  const menuOpen = document.querySelector('#menu-open');
  const menuClose = document.querySelector('#menu-close');
  // Build the small-screen index from the same links as the desktop bar.
  const sections = [...document.querySelectorAll('.portfolio-nav a')];
  const links = sections.map((source, i) => {
    const link = document.createElement('a');
    link.href = source.hash;
    const number = document.createElement('span');
    number.textContent = String(i + 1).padStart(2, '0');
    link.append(number, source.textContent);
    link.addEventListener('click', event => {
      event.preventDefault();
      menu.close();
      source.click();
    });
    return link;
  });
  menu.querySelector('nav').prepend(...links);
  menuOpen.addEventListener('click', () => {
    links.forEach((link, i) => {
      if (sections[i].hasAttribute('aria-current')) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    menu.showModal();
    menuOpen.setAttribute('aria-expanded','true');
    menuClose.focus();
  });
  menuClose.addEventListener('click', () => menu.close());
  menu.addEventListener('close', () => {
    menuOpen.setAttribute('aria-expanded','false');
  });
  menu.querySelector('[data-menu-about]').addEventListener('click', () => {
    menu.close();
    document.querySelector('footer [data-open="about"]').click();
    document.querySelector('#viewer').addEventListener('close', () => menuOpen.focus({preventScroll:true}), {once:true});
  });

  const canvas = document.querySelector('#traces');
  let context;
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
    if (desktop.matches || event.pointerType !== 'mouse' || paused || reduce.matches) return;
    context ??= canvas.getContext('2d');
    if (!context) return;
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
