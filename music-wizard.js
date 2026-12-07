(() => {
  const wizard = document.querySelector('.music-wizard');
  const navigation = document.querySelector('.portfolio-nav');
  const figureButton = document.querySelector('#header-sound');
  const playButton = document.querySelector('#header-sound-play');
  const stopButton = document.querySelector('#header-sound-stop');
  const audio = document.querySelector('#soundtrack');
  const character = wizard?.querySelector('.wizard-character');
  const desktop = matchMedia('(min-width: 701px)');
  const motion = matchMedia('(min-width: 701px) and (prefers-reduced-motion: no-preference)');
  if (!character || !navigation || !figureButton || !playButton || !stopButton || !audio) return;

  const trackingRadius = 190;
  let center;
  let frame = 0;
  let lastFrameTime = 0;
  let x = 0;
  let y = 0;
  let targetX = 0;
  let targetY = 0;
  let pendingReaction;
  let reactionTimer;
  let beatTimer;
  let drag = null;

  function sampleBeat() {
    const {attack} = portfolioSoundtrack.read();
    character.style.setProperty('--wizard-beat', Math.min(1, attack * 1.35).toFixed(2));
  }

  function syncBeat() {
    clearInterval(beatTimer);
    if (motion.matches && !document.hidden && document.body.classList.contains('sound-on')) {
      sampleBeat();
      beatTimer = setInterval(sampleBeat, 40);
    } else {
      character.style.removeProperty('--wizard-beat');
    }
  }

  function setGaze() {
    wizard.style.setProperty('--wizard-gaze-x', x.toFixed(3));
    wizard.style.setProperty('--wizard-gaze-y', y.toFixed(3));
  }

  function animateGaze(time) {
    const elapsed = lastFrameTime ? Math.min(time - lastFrameTime, 48) : 16;
    lastFrameTime = time;
    const blend = 1 - Math.exp(-elapsed / 75);
    x += (targetX - x) * blend;
    y += (targetY - y) * blend;
    if (Math.hypot(targetX - x, targetY - y) < .008) {
      x = targetX;
      y = targetY;
      frame = 0;
      lastFrameTime = 0;
    } else {
      frame = requestAnimationFrame(animateGaze);
    }
    setGaze();
  }

  function aimAt(nextX, nextY) {
    targetX = nextX;
    targetY = nextY;
    if (!frame && Math.hypot(targetX - x, targetY - y) >= .008) {
      frame = requestAnimationFrame(animateGaze);
    }
  }

  function trackPointer(event) {
    if (!motion.matches || event.pointerType === 'touch' || drag?.moved) return;
    if (!center) {
      const box = figureButton.getBoundingClientRect();
      center = [box.left + box.width / 2, box.top + box.height / 2];
    }
    const dx = event.clientX - center[0];
    const dy = event.clientY - center[1];
    const distance = Math.hypot(dx, dy);
    if (distance >= trackingRadius) {
      aimAt(0, 0);
      return;
    }
    const strength = Math.min(1, (trackingRadius - distance) / 65);
    const clamp = value => Math.max(-1, Math.min(1, value));
    aimAt(clamp(dx / 61) * strength, clamp(dy / 61) * strength);
  }

  function resetAim() {
    center = undefined;
    aimAt(0, 0);
  }

  function stopMotion() {
    resetAim();
    cancelAnimationFrame(frame);
    frame = 0;
    lastFrameTime = 0;
    x = y = 0;
    setGaze();
    pendingReaction = undefined;
    clearTimeout(reactionTimer);
    delete wizard.dataset.reaction;
  }

  function animateReaction(state) {
    if (!motion.matches) return;
    clearTimeout(reactionTimer);
    wizard.dataset.reaction = state;
    // Rewind an in-progress spring when the visitor taps again.
    wizard.querySelector('.wizard-gesture').getAnimations().forEach(animation => {
      animation.currentTime = 0;
    });
    reactionTimer = setTimeout(() => { delete wizard.dataset.reaction; }, 720);
  }

  function reactToPlayback(state) {
    if (pendingReaction !== state) return;
    pendingReaction = undefined;
    animateReaction(state);
  }

  function updateMotionPreference() {
    syncBeat();
    if (motion.matches) {
      window.addEventListener('pointermove', trackPointer, {passive:true});
    } else {
      window.removeEventListener('pointermove', trackPointer);
      stopMotion();
    }
  }

  const invitation = wizard.querySelector('.wizard-invitation');
  const dock = wizard.querySelector('.wizard-dock');
  const positionKey = 'sivan-wizard-position-v1';
  const margin = 8;
  let position = null;
  let ignoreClickUntil = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(positionKey));
    if (Array.isArray(saved) && saved.length === 2 &&
        saved.every(n => Number.isFinite(n) && n >= 0 && n <= 1)) position = saved;
  } catch {}

  function dimensions() {
    return {
      width: document.documentElement.clientWidth,
      height: document.documentElement.clientHeight,
      handleWidth: figureButton.offsetWidth,
      handleHeight: figureButton.offsetHeight
    };
  }
  const bounded = (n, min, max) => Math.max(min, Math.min(max, n));
  function placePopups(left, top, box) {
    const {width, height, handleWidth, handleHeight} = box;
    const popup = dock.hidden ? invitation : dock;
    const popupWidth = popup.offsetWidth, popupHeight = popup.offsetHeight;
    if (!popupWidth || !popupHeight) return;
    const gap = 10;
    let side = 'right';
    let x = left + handleWidth + gap;
    let y = top + (handleHeight - popupHeight) / 2;
    if (x + popupWidth > width - margin) {
      if (position && left - gap - popupWidth >= margin) {
        side = 'left';
        x = left - gap - popupWidth;
      } else {
        // Leave the navigation accessible when the default dock is near the edge.
        side = top + handleHeight + gap + popupHeight <= height - margin ? 'below' : 'above';
        x = left + handleWidth - popupWidth;
        y = side === 'below' ? top + handleHeight + gap : top - gap - popupHeight;
      }
    }
    x = bounded(x, margin, width - popupWidth - margin);
    y = bounded(y, margin, height - popupHeight - margin);
    wizard.dataset.popSide = side;
    wizard.style.setProperty('--wizard-popup-x', (x - left) + 'px');
    wizard.style.setProperty('--wizard-popup-y', (y - top) + 'px');
    wizard.style.setProperty('--wizard-tail-x', bounded(left + handleWidth / 2 - x, 12, popupWidth - 12) + 'px');
    wizard.style.setProperty('--wizard-tail-y', bounded(top + handleHeight / 2 - y, 10, popupHeight - 10) + 'px');
  }
  function renderPosition(box = dimensions()) {
    if (!desktop.matches) return;
    wizard.toggleAttribute('data-placed', !!position);
    let left, top;
    if (position) {
      left = margin + position[0] * Math.max(0, box.width - box.handleWidth - 2 * margin);
      top = margin + position[1] * Math.max(0, box.height - box.handleHeight - 2 * margin);
    } else {
      const nav = navigation.getBoundingClientRect();
      const gap = bounded(box.width * .012, 10, 24);
      const beside = nav.right + gap;
      const fits = beside + box.handleWidth <= box.width - margin;
      left = fits ? beside : bounded(nav.right - box.handleWidth, margin, box.width - box.handleWidth - margin);
      top = fits ? nav.top + (nav.height - box.handleHeight) / 2 : nav.bottom + margin;
      top = bounded(top, margin, box.height - box.handleHeight - margin);
    }
    wizard.style.setProperty('--wizard-x', left + 'px');
    wizard.style.setProperty('--wizard-y', top + 'px');
    center = undefined;
    placePopups(left, top, box);
  }
  function moveWizard(event) {
    if (!drag || drag.id !== event.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 5) return;
    if (!drag.moved) {
      drag.moved = true;
      wizard.setAttribute('data-dragging', '');
      resetAim();
    }
    const {width, height, handleWidth, handleHeight} = drag.box;
    position = [
      bounded((event.clientX - drag.offsetX - margin) / Math.max(1, width - handleWidth - 2 * margin), 0, 1),
      bounded((event.clientY - drag.offsetY - margin) / Math.max(1, height - handleHeight - 2 * margin), 0, 1)
    ];
    renderPosition(drag.box);
  }
  function endDrag(commit) {
    if (!drag) return;
    const previous = drag;
    drag = null;
    wizard.removeAttribute('data-dragging');
    if (figureButton.hasPointerCapture(previous.id)) figureButton.releasePointerCapture(previous.id);
    if (!previous.moved) return;
    ignoreClickUntil = performance.now() + 750;
    if (commit) {
      try { localStorage.setItem(positionKey, JSON.stringify(position)); } catch {}
    } else {
      position = previous.start;
      renderPosition();
    }
  }

  // Some browsers dispatch the release click on a captured button, others
  // on an ancestor. The next pointer press and all keyboard activations are independent.
  window.addEventListener('pointerdown', () => { ignoreClickUntil = 0; }, true);
  window.addEventListener('click', event => {
    if (!ignoreClickUntil || !event.detail || performance.now() > ignoreClickUntil) return;
    ignoreClickUntil = 0;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);
  figureButton.addEventListener('pointerdown', event => {
    if (!desktop.matches || !event.isPrimary || event.button !== 0 || drag) return;
    const rect = figureButton.getBoundingClientRect();
    try { figureButton.setPointerCapture(event.pointerId); } catch {}
    drag = {id:event.pointerId, x:event.clientX, y:event.clientY, moved:false,
      offsetX:event.clientX-rect.left, offsetY:event.clientY-rect.top, box:dimensions(), start:position};
  });
  window.addEventListener('pointermove', moveWizard, {capture:true, passive:true});
  window.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return;
    moveWizard(event);
    endDrag(true);
  }, true);
  function cancelDrag(event) {
    if (drag?.id === event.pointerId) endDrag(false);
  }
  window.addEventListener('pointercancel', cancelDrag, true);
  figureButton.addEventListener('lostpointercapture', cancelDrag);
  window.addEventListener('blur', () => endDrag(false));
  window.addEventListener('resize', () => { endDrag(false); renderPosition(); }, {passive:true});
  desktop.addEventListener('change', () => { endDrag(false); renderPosition(); });
  if (window.ResizeObserver) {
    const observer = new ResizeObserver(() => renderPosition());
    for (const element of [navigation, figureButton, invitation, dock]) observer.observe(element);
  }
  renderPosition();

  figureButton.addEventListener('click', () => animateReaction('tap'));
  playButton.addEventListener('click', () => {
    pendingReaction = motion.matches && audio.paused ? 'play' : undefined;
  }, {capture:true});
  stopButton.addEventListener('click', () => {
    pendingReaction = motion.matches && !audio.paused ? 'pause' : undefined;
  }, {capture:true});
  audio.addEventListener('playing', () => reactToPlayback('play'));
  audio.addEventListener('pause', () => reactToPlayback('pause'));
  audio.addEventListener('error', () => { pendingReaction = undefined; });
  for (const event of ['playing', 'pause', 'waiting', 'ended', 'error', 'emptied']) {
    audio.addEventListener(event, syncBeat);
  }
  document.addEventListener('visibilitychange', syncBeat);
  window.addEventListener('blur', resetAim);
  document.documentElement.addEventListener('pointerleave', resetAim);
  motion.addEventListener('change', updateMotionPreference);
  updateMotionPreference();
})();
