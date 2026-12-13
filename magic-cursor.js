(() => {
  const desktop = matchMedia('(min-width: 701px) and (any-hover: hover) and (any-pointer: fine)');
  const highContrast = matchMedia('(forced-colors: active)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const page = document.documentElement;
  const hero = document.querySelector('.hero');
  const actions = 'a[href],button:enabled,summary,[role="button"]:not([aria-disabled="true"]),input:is([type=button],[type=submit],[type=reset]):enabled';
  const nativeControls = 'input,textarea,select,iframe,[contenteditable]:not([contenteditable="false"]),[role=textbox],video[controls],audio[controls],:disabled,[aria-disabled=true]';
  const specialCursor = /(?:^|,\s*)(?:grab|grabbing|crosshair|wait|progress|move|help|not-allowed|no-drop|copy|alias|cell|zoom-in|zoom-out|all-scroll|(?:[nesw]{1,4}|col|row)-resize)$/;
  const cursor = document.createElement('div');
  cursor.id = 'magic-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  cursor.inert = true;
  cursor.hidden = true;
  const arrow = document.createElement('img');
  arrow.className = 'cursor-arrow';
  arrow.alt = '';
  arrow.draggable = false;
  cursor.append(arrow);

  let loading = false, ready = false, keyboardMode = false;
  let position = null, lastMousePosition = null, gesture = null;
  let orbitPointer = null;
  let swallowDragClick = false, checkedTarget = null, hasSpecialCursor = false;
  let host = document.body, effects = null;
  let sampleTime = 0, sampleX = NaN, sampleY = NaN;

  const allowed = () => desktop.matches && !highContrast.matches;
  const motionAllowed = () => !reduced.matches && !hero.classList.contains('motion-paused');
  const nativeTarget = el => el instanceof Element && !el.closest(actions) && !!el.closest(nativeControls);

  function endOrbitGrip(event) {
    if (orbitPointer === null || (event?.pointerId != null && event.pointerId !== orbitPointer)) return;
    orbitPointer = null;
    page.classList.remove('turntable-gripping');
  }

  function endPath(time = performance.now()) {
    sampleTime = time;
    sampleX = sampleY = NaN;
    effects?.endDrift();
  }

  function hideCursor() {
    cursor.hidden = true;
    page.classList.remove('magic-cursor-visible');
    endPath();
  }

  function reset() {
    hideCursor();
    page.classList.remove('magic-cursor-ready');
    position = null;
    checkedTarget = null;
    gesture = null;
    swallowDragClick = false;
    effects?.clear();
  }

  function coordinateIsOnPage(x, y) {
    return x >= 0 && y >= 0 && x < page.clientWidth && y < innerHeight;
  }

  function paint(target) {
    if (ready && position) page.classList.add('magic-cursor-managed');
    if (!ready || !allowed() || !position || !(target instanceof Element) || nativeTarget(target)) {
      hideCursor();
      return;
    }
    if (target !== checkedTarget) {
      checkedTarget = target;
      hasSpecialCursor = specialCursor.test(getComputedStyle(target).cursor);
    }
    const {x, y} = position;
    if (!coordinateIsOnPage(x, y) || hasSpecialCursor) {
      hideCursor();
      return;
    }
    if (cursor.parentNode !== host) host.append(cursor);
    cursor.dataset.state = gesture ? 'press' : target.closest(actions) ? 'hover' : 'idle';
    cursor.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    cursor.hidden = false;
    page.classList.add('magic-cursor-visible');
  }

  function refresh() {
    if (position) paint(document.elementFromPoint(position.x, position.y));
  }

  function loadArt() {
    if (!allowed()) { endOrbitGrip(); reset(); return; }
    if (loading) return;
    loading = true;
    arrow.src = 'assets/cursor-arrow.webp';
    arrow.decode().then(() => {
      ready = true;
      if (allowed() && !keyboardMode && !document.hidden && document.hasFocus()) {
        page.classList.add('magic-cursor-ready');
        refresh();
        if (!cursor.hidden && motionAllowed()) sample(position.x, position.y, performance.now());
      }
    }).catch(reset);
  }

  function updateHost() {
    endOrbitGrip();
    const dialogs = document.querySelectorAll('dialog[open]');
    const next = dialogs[dialogs.length - 1] || document.body;
    if (next !== host) {
      endPath();
      host = next;
      effects?.setHost(host);
    }
    checkedTarget = null;
    refresh();
  }

  function getEffects() {
    if (!effects) {
      effects = window.createCrystalCursorEffects();
      effects.setHost(host);
    }
    return effects;
  }

  function track(event) {
    if (event.pointerType !== 'mouse' || document.hidden || !allowed()) { reset(); return; }
    const next = {x: event.clientX, y: event.clientY};
    if (keyboardMode) {
      // A keyboard scroll can send pointerover under a stationary mouse.
      const moved = event.type === 'pointermove' && (!lastMousePosition ||
        next.x !== lastMousePosition.x || next.y !== lastMousePosition.y);
      if (!moved && event.type !== 'pointerdown') return;
      keyboardMode = false;
    }
    lastMousePosition = position = next;
    if (ready) page.classList.add('magic-cursor-ready');
    paint(event.target);
  }

  // Older event implementations sometimes use epoch milliseconds rather than the rAF clock.
  function eventTime(event, now) {
    const time = event.timeStamp > 1e12 ? event.timeStamp - performance.timeOrigin : event.timeStamp;
    return Number.isFinite(time) && time > 0 ? Math.min(time, now) : now;
  }

  function sample(x, y, time) {
    if ((x === sampleX && y === sampleY) || time < sampleTime) return;
    getEffects().drift(x, y, time);
    sampleX = x;
    sampleY = y;
    sampleTime = time;
  }

  function enter(event) {
    const fromOutside = !event.relatedTarget && !position;
    track(event);
    if (fromOutside && !cursor.hidden && motionAllowed()) {
      sample(event.clientX, event.clientY, Math.max(sampleTime, eventTime(event, performance.now())));
    }
  }

  function sampleMovement(event) {
    const now = performance.now(), end = eventTime(event, now);
    const points = event.getCoalescedEvents?.();
    if (points?.length) {
      const width = page.clientWidth, height = innerHeight;
      for (const point of points) {
        const time = eventTime(point, end);
        if (time < sampleTime) continue;
        if (point.clientX >= 0 && point.clientX < width && point.clientY >= 0 && point.clientY < height) {
          sample(point.clientX, point.clientY, time);
        } else {
          // A captured pointer can briefly leave the viewport between two dispatched moves.
          endPath(time);
        }
      }
    }
    sample(event.clientX, event.clientY, Number.isNaN(sampleX) ? Math.max(sampleTime, end) : end);
  }

  function press(event) {
    swallowDragClick = false;
    if (event.pointerType !== 'mouse' || !allowed()) { reset(); return; }
    if (event.button !== 0) return;
    track(event);
    if (event.target instanceof Element && event.target.closest('.render-turntable.is-interactive model-viewer')) {
      orbitPointer = event.pointerId;
      page.classList.add('turntable-gripping');
      return;
    }
    if (!(event.target instanceof Element) || nativeTarget(event.target) || hasSpecialCursor ||
        !coordinateIsOnPage(event.clientX, event.clientY)) return;
    gesture = {x: event.clientX, y: event.clientY, dragging: false};
    cursor.dataset.state = 'press';
    if (!event.target.closest(actions) && motionAllowed()) {
      getEffects().burst(gesture.x, gesture.y);
    }
  }

  function move(event) {
    if (!(event.buttons & 1)) endOrbitGrip(event);
    track(event);
    if (orbitPointer !== null || event.target?.closest?.('#pkg-stage.drag')) endPath();
    else if (!cursor.hidden && motionAllowed()) sampleMovement(event);
    if (!gesture) return;
    if (!(event.buttons & 1)) {
      gesture = null;
      refresh();
    } else if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) >= 5) {
      gesture.dragging = true;
    }
  }

  function release(event) {
    if (event.button !== 0) return;
    endOrbitGrip(event);
    swallowDragClick = !!gesture?.dragging;
    gesture = null;
    track(event);
  }

  // Cover dynamic project details and stop the browser's translucent link/image drag previews.
  for (const type of ['selectstart', 'dragstart']) {
    document.addEventListener(type, event => {
      if (desktop.matches && !nativeTarget(event.target)) event.preventDefault();
    }, true);
  }
  document.addEventListener('click', event => {
    if (swallowDragClick && event.detail > 0) {
      event.preventDefault();
      event.stopImmediatePropagation();
      swallowDragClick = false;
    }
  }, true);
  document.addEventListener('pointerdown', press, {capture: true, passive: true});
  document.addEventListener('pointermove', move, {capture: true, passive: true});
  document.addEventListener('pointerover', enter, {capture: true, passive: true});
  document.addEventListener('pointerup', release, true);
  document.addEventListener('pointerout', event => { if (!event.relatedTarget) reset(); }, true);
  document.addEventListener('lostpointercapture', endOrbitGrip, true);
  document.addEventListener('pointercancel', event => { endOrbitGrip(event); reset(); }, true);
  document.addEventListener('keydown', () => { keyboardMode = true; reset(); }, true);
  function leavePage() { endOrbitGrip(); reset(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) leavePage(); });
  window.addEventListener('blur', leavePage);
  window.addEventListener('pagehide', leavePage);
  window.addEventListener('scroll', refresh, {passive: true, capture: true});
  window.addEventListener('resize', refresh, {passive: true});
  window.addEventListener('hashchange', updateHost);
  const dialogChanges = new MutationObserver(updateHost);
  document.querySelectorAll('dialog').forEach(dialog =>
    dialogChanges.observe(dialog, {attributes: true, attributeFilter: ['open']}));
  new MutationObserver(() => {
    if (!motionAllowed()) { endPath(); effects?.clear(); }
  }).observe(hero, {attributes: true, attributeFilter: ['class']});
  reduced.addEventListener('change', () => endPath());
  desktop.addEventListener('change', loadArt);
  highContrast.addEventListener('change', loadArt);
  updateHost();
  loadArt();
})();
