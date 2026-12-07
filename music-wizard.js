(() => {
  const wizard = document.querySelector('.music-wizard');
  const figureButton = document.querySelector('#header-sound');
  const playButton = document.querySelector('#header-sound-play');
  const stopButton = document.querySelector('#header-sound-stop');
  const audio = document.querySelector('#soundtrack');
  const character = wizard?.querySelector('.wizard-character');
  const motion = matchMedia('(min-width: 701px) and (prefers-reduced-motion: no-preference)');
  if (!character || !figureButton || !playButton || !stopButton || !audio) return;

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
    if (!motion.matches || event.pointerType === 'touch') return;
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
  window.addEventListener('resize', resetAim, {passive:true});
  window.addEventListener('blur', resetAim);
  document.documentElement.addEventListener('pointerleave', resetAim);
  motion.addEventListener('change', updateMotionPreference);
  updateMotionPreference();
})();
