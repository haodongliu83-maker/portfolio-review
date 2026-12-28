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
  const phoneBeat = matchMedia('(max-width:700px) and (prefers-reduced-motion:no-preference), (max-height:500px) and (pointer:coarse) and (prefers-reduced-motion:no-preference)');
  const meter = figureButton.querySelector('.wizard-label');
  const needles = [];

  function sampleBeat() {
    const {attack, bass, mid, high} = portfolioSoundtrack.read();
    if (phoneBeat.matches) {
      const levels = [bass, Math.max(mid,attack), high];
      needles.forEach((bar,i) => {
        bar.style.transform = 'scaleY(' + Math.min(1,.23+levels[i]*1.15).toFixed(2) + ')';
      });
      return;
    }
    character.style.setProperty('--wizard-beat', Math.min(1, attack * 1.35).toFixed(2));
  }

  function syncBeat(event) {
    clearInterval(beatTimer);
    const phone = phoneBeat.matches;
    if ((motion.matches || phone) && !document.hidden && event?.type !== 'waiting' &&
        !audio.paused && document.body.classList.contains('sound-on')) {
      if (phone && !needles.length) {
        for (let i=0;i<3;i++) needles.push(meter.appendChild(document.createElement('i')));
        meter.classList.add('has-meter');
      }
      sampleBeat();
      beatTimer = setInterval(sampleBeat, phone ? 80 : 40);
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

  const bubble = wizard.querySelector('#header-sound-tip');
  const prompt = wizard.querySelector('#header-sound-prompt');
  const guide = wizard.querySelector('#wizard-portal-hint');
  const panel = wizard.querySelector('#wizard-panel');
  const visited = new Set();
  let chapter = '', kind = '', timeout, settling;

  const guidance = {
    commerce: ['点击传送门可以查看作品'],
    gallery: ['左右拖动这叠图', '点开还能放大看细节'],
    render: ['拖动模型，换个角度看', '点右侧渲染图可以放大'],
    'ai-video': ['点片单切换影片', '点画面放大，听原声'],
    manuals: ['左右拖动，翻到下一本', '点纸面就能放大阅读'],
    packaging: ['点「展开包装」看折法', '拖动盒子，还能转个面'],
    flat: ['点左侧刀模图', '放大查看尺寸和折线'],
  };
  const notices = {
    home: '有音乐听哦，要不要开启呢？',
    blocked: '播放被拦截了，点我继续',
    failed: '加载失败，点我重试',
    interrupted: '音乐暂停了，点我继续',
  };
  function current() {
    if (document.documentElement.hasAttribute('data-domestic-page')) return 'gallery';
    const link = navigation.querySelector('[aria-current]');
    return link?.dataset.collection || link?.hash.slice(1) || 'home';
  }

  // Only layout changes can move the anchor. Neither scrolling nor changing
  // the text or size of a popup can change the wizard's position.
  function placePopup() {
    const popup = panel.hidden ? bubble : panel;
    if (popup.hidden || !desktop.matches) return;
    const {left, top, right, bottom, width, height} = figureButton.getBoundingClientRect();
    const available = document.documentElement.clientWidth - 8;
    const room = chapter === 'home'
      ? Math.min(available, document.querySelector('.signature--desktop').getBoundingClientRect().left - 8)
      : available;
    const below = right + 10 + popup.offsetWidth > room;
    const x = below ? Math.max(8, Math.min(available - popup.offsetWidth, right - popup.offsetWidth)) : right + 10;
    const y = Math.max(8, Math.min(innerHeight - 8 - popup.offsetHeight,
      below ? bottom + 9 : top + (height - popup.offsetHeight) / 2));
    wizard.dataset.popSide = below ? 'below' : 'right';
    wizard.style.setProperty('--wizard-popup-x', (x - left) + 'px');
    wizard.style.setProperty('--wizard-popup-y', (y - top) + 'px');
    wizard.style.setProperty('--wizard-tail-x', (left + width / 2 - x) + 'px');
    wizard.style.setProperty('--wizard-tail-y', (top + height / 2 - y) + 'px');
  }
  function dock() {
    if (!desktop.matches) return;
    const bar = navigation.getBoundingClientRect();
    const gap = Math.max(10, Math.min(innerWidth * .012, 24));
    const x = Math.min(bar.right + gap, document.documentElement.clientWidth - figureButton.offsetWidth - 8);
    const y = Math.max(6, bar.top + (bar.height - figureButton.offsetHeight) / 2);
    wizard.style.setProperty('--wizard-x', x + 'px');
    wizard.style.setProperty('--wizard-y', y + 'px');
    center = undefined;
    placePopup();
  }
  function closeTip() {
    clearTimeout(timeout);
    if (bubble.contains(document.activeElement)) figureButton.focus({preventScroll:true});
    bubble.hidden = true;
    figureButton.removeAttribute('aria-describedby');
    kind = '';
  }
  function timeOut() {
    clearTimeout(timeout);
    if (guidance[kind] && motion.matches) {
      timeout = setTimeout(() => {
        if (!bubble.matches(':hover,:focus-within')) closeTip();
      }, 6600);
    }
  }
  function speak(key = chapter) {
    if (!desktop.matches || !panel.hidden || document.hidden || document.querySelector('dialog[open]')) return;
    const state = portfolioSoundtrack.state;
    if (notices[state] && !visited.has(state)) key = state;
    if (kind === key || visited.has(key) || (key === 'home' && state !== 'off')) return;
    const lines = guidance[key];
    if (!notices[key] && !lines) return;
    kind = key;
    prompt.hidden = !!lines;
    guide.hidden = !lines;
    if (lines) {
      visited.add(key);
      guide.replaceChildren(...lines.map(line => {
        const item = document.createElement('span');
        item.textContent = line;
        return item;
      }));
    } else prompt.textContent = notices[key];
    figureButton.setAttribute('aria-describedby', lines ? guide.id : prompt.id);
    bubble.hidden = false;
    placePopup();
    timeOut();
  }
  function toggle(open, focus = false) {
    if (open) {
      if (kind) visited.add(kind);
      closeTip();
    }
    panel.hidden = !open;
    wizard.toggleAttribute('data-open', open);
    figureButton.setAttribute('aria-expanded', String(open));
    figureButton.setAttribute('aria-label', open ? '收起音乐控制' : '展开音乐控制');
    if (open) placePopup();
    if (focus) (open ? (audio.paused ? playButton : stopButton) : figureButton).focus({preventScroll:true});
  }
  function dismiss() {
    if (kind) visited.add(kind);
    closeTip();
  }
  function updateChapter() {
    if (!desktop.matches || document.hidden || document.documentElement.hasAttribute('data-portfolio-loading')) return;
    const next = current();
    if (next !== chapter) {
      closeTip();
      toggle(false);
      chapter = next;
    }
    speak();
  }
  function schedule() {
    clearTimeout(settling);
    settling = setTimeout(updateChapter, 130);
  }
  wizard.addEventListener('stage-enter', () => { toggle(false); closeTip(); });
  figureButton.addEventListener('click', event => {
    if (!wizard.inert) toggle(panel.hidden, !event.detail);
  });
  wizard.querySelector('#header-sound-dismiss').addEventListener('click', dismiss);
  bubble.addEventListener('pointerleave', timeOut);
  bubble.addEventListener('pointerenter', () => clearTimeout(timeout));
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (!panel.hidden) toggle(false, true);
    else if (!bubble.hidden) dismiss();
    else return;
    event.stopPropagation();
  }, true);
  function outside(event) {
    if (wizard.contains(event.target)) return;
    if (!panel.hidden) toggle(false);
    if (guidance[kind]) dismiss();
  }
  document.addEventListener('pointerdown', outside);
  document.addEventListener('focusin', outside);
  wizard.addEventListener('scorechange', ({detail: {state}}) => {
    closeTip();
    visited.add('home');
    if (notices[state]) {
      visited.delete(state);
      speak();
    }
  });
  new MutationObserver(schedule).observe(navigation, {
    subtree:true, attributes:true, attributeFilter:['aria-current']
  });
  new MutationObserver(schedule).observe(document.documentElement, {
    attributes:true, attributeFilter:['data-domestic-page']
  });
  const fold = document.getElementById('pkg-toggle');
  new MutationObserver(() => {
    if (chapter !== 'packaging') return;
    if (fold.getAttribute('aria-pressed') === 'true') speak('flat');
    else if (kind === 'flat') closeTip();
  }).observe(fold, {attributes:true, attributeFilter:['aria-pressed']});
  window.addEventListener('scroll', () => {
    if (!panel.hidden) toggle(false);
    if (!desktop.matches) return;
    if (current() !== chapter) closeTip();
    schedule();
  }, {passive:true});
  document.addEventListener('close', schedule, true);
  document.addEventListener('visibilitychange', schedule);
  window.addEventListener('resize', dock, {passive:true});
  desktop.addEventListener('change', () => {
    closeTip();
    toggle(false);
    dock();
    schedule();
  });
  const layout = new ResizeObserver(dock);
  layout.observe(navigation);
  layout.observe(figureButton);
  const popups = new ResizeObserver(placePopup);
  popups.observe(bubble);
  popups.observe(panel);
  dock();
  window.addEventListener('DOMContentLoaded', updateChapter, {once:true});
  window.addEventListener('portfolio:enter', updateChapter, {once:true});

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
  for (const event of ['playing', 'pause', 'waiting', 'ended', 'error', 'emptied','volumechange']) {
    audio.addEventListener(event, syncBeat);
  }
  phoneBeat.addEventListener('change',syncBeat);
  document.addEventListener('visibilitychange', syncBeat);
  window.addEventListener('blur', resetAim);
  document.documentElement.addEventListener('pointerleave', resetAim);
  motion.addEventListener('change', updateMotionPreference);
  updateMotionPreference();
})();
