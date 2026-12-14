(() => {
  const desktop = matchMedia('(min-width: 701px) and (any-hover: hover) and (any-pointer: fine)');
  const highContrast = matchMedia('(forced-colors: active)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const page = document.documentElement;
  const hero = document.querySelector('.hero');
  const actions = 'a[href],button:enabled,summary,[role="button"]:not([aria-disabled="true"]),input:is([type=button],[type=submit],[type=reset]):enabled';
  const nativeControls = 'input,textarea,select,iframe,[contenteditable]:not([contenteditable="false"]),[role=textbox],video[controls],audio[controls],:disabled,[aria-disabled=true]';
  const specialCursor = /(?:^|,\s*)(?:grab|grabbing|crosshair|wait|progress|move|help|not-allowed|no-drop|copy|alias|cell|zoom-in|zoom-out|all-scroll|(?:[nesw]{1,4}|col|row)-resize)$/;
  // Only sample the decorative trail. The arrow itself is a native CSS cursor.
  let gesture = null, orbitPointer = null;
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

  function reset() {
    endOrbitGrip();
    endPath();
    checkedTarget = null;
    gesture = null;
    swallowDragClick = false;
    effects?.clear();
  }

  function onPage(event) {
    return event.clientX >= 0 && event.clientY >= 0 &&
      event.clientX < innerWidth && event.clientY < innerHeight;
  }

  function acceptsEffects(target) {
    if (!(target instanceof Element) || nativeTarget(target) || !motionAllowed()) return false;
    if (target !== checkedTarget) {
      checkedTarget = target;
      hasSpecialCursor = specialCursor.test(getComputedStyle(target).cursor);
    }
    return !hasSpecialCursor;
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
  }

  function getEffects() {
    if (!effects) {
      effects = window.createCrystalCursorEffects();
      effects.setHost(host);
    }
    return effects;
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

  function sampleMovement(event) {
    const now = performance.now(), end = eventTime(event, now);
    const points = event.getCoalescedEvents?.();
    if (points?.length) {
      const width = innerWidth, height = innerHeight;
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
    if (event.target instanceof Element && event.target.closest('.render-turntable.is-interactive model-viewer')) {
      orbitPointer = event.pointerId;
      page.classList.add('turntable-gripping');
      return;
    }
    if (!onPage(event) || !acceptsEffects(event.target)) return;
    gesture = {x: event.clientX, y: event.clientY, dragging: false};
    if (!event.target.closest(actions)) {
      getEffects().burst(gesture.x, gesture.y);
    }
  }

  function move(event) {
    if (event.pointerType !== 'mouse' || document.hidden || !allowed() || !onPage(event)) {
      reset();
      return;
    }
    if (!(event.buttons & 1)) endOrbitGrip(event);
    if (orbitPointer !== null || event.target?.closest?.('#pkg-stage.drag') || !acceptsEffects(event.target)) endPath();
    else sampleMovement(event);
    if (!gesture) return;
    if (!(event.buttons & 1)) {
      gesture = null;
    } else if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) >= 5) {
      gesture.dragging = true;
    }
  }

  function release(event) {
    if (event.button !== 0) return;
    endOrbitGrip(event);
    swallowDragClick = !!gesture?.dragging;
    gesture = null;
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
  document.addEventListener('pointerup', release, true);
  document.addEventListener('pointerout', event => { if (!event.relatedTarget) reset(); }, true);
  document.addEventListener('lostpointercapture', endOrbitGrip, true);
  document.addEventListener('pointercancel', reset, true);
  page.addEventListener('pointerleave', reset);
  document.addEventListener('keydown', reset, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
  window.addEventListener('blur', reset);
  window.addEventListener('pagehide', reset);
  window.addEventListener('resize', reset, {passive: true});
  window.addEventListener('hashchange', updateHost);
  const dialogChanges = new MutationObserver(updateHost);
  document.querySelectorAll('dialog').forEach(dialog =>
    dialogChanges.observe(dialog, {attributes: true, attributeFilter: ['open']}));
  new MutationObserver(() => {
    if (!motionAllowed()) { endPath(); effects?.clear(); }
  }).observe(hero, {attributes: true, attributeFilter: ['class']});
  for (const query of [reduced, desktop, highContrast]) query.addEventListener('change', reset);
  updateHost();
})();
