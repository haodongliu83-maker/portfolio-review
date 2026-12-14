(() => {
  const room = document.getElementById('ai-screening');
  const player = document.getElementById('screening-player');
  if (!room || !player) return;

  const desktop = matchMedia('(min-width:701px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
  const lineup = room.querySelector('.screening-lineup');
  const list = document.getElementById('screening-list');
  const entries = Array.from(list.children);
  const counter = lineup.querySelector('.screening-count b');
  const progress = lineup.querySelector('.screening-progress');
  const seek = progress.querySelector('input');
  const screen = room.querySelector('.screening-screen');
  const cover = screen.querySelector('.screening-poster');
  const housePoster = cover.src;
  const video = screen.querySelector('.screening-preview');
  const label = screen.querySelector('.screening-film-label');
  const actionLabel = screen.querySelector('.screening-play span');
  const still = player.querySelector('.screening-still');
  const fullscreen = player.querySelector('.screening-fullscreen');
  const error = player.querySelector('.screening-error');
  const score = document.getElementById('soundtrack');
  let selected, screenVisible = false, alternatives = [], previewTimer;
  let opener, scoreMuted = false;
  const film = Number(new URLSearchParams(location.search).get('film'));
  const initial = Number.isInteger(film) && entries[film - 1]?.dataset.src ? film - 1 : 0;
  let position = initial, target = initial, animation = 0, lastFrame = 0;
  let progressFrame = 0;
  let drag;
  const wrap = index => ((index % entries.length) + entries.length) % entries.length;
  // Five rows can be visible at once. Recycle the sixth just above the list.
  const offsetFor = index => wrap(index - position + 1) - 1;

  entries.forEach((entry, index) => {
    entry.id = 'screening-film-' + (index + 1);
    entry.dataset.title = entry.textContent.trim();
    entry.setAttribute('aria-selected', 'false');
    const frame = document.createElement('span');
    frame.className = 'screening-frame';
    if (entry.dataset.poster) {
      const thumbnail = new Image();
      thumbnail.alt = '';
      thumbnail.loading = 'lazy';
      thumbnail.src = entry.dataset.poster;
      frame.append(thumbnail);
    }
    const duration = document.createElement('span');
    duration.className = 'screening-duration';
    duration.textContent = entry.dataset.duration || '--:--';
    duration.setAttribute('aria-hidden', 'true');
    entry.prepend(frame);
    entry.append(duration);
  });

  function sourcesFor(entry) {
    const {src, webm} = entry.dataset;
    const sources = [];
    if (src && (video.canPlayType('video/mp4') || !webm)) sources.push(src);
    if (webm && video.canPlayType('video/webm')) sources.push(webm);
    return sources;
  }

  function canPreview() {
    return desktop.matches && screenVisible && !room.hidden && !document.hidden &&
      !document.documentElement.hasAttribute('data-portfolio-loading') &&
      !player.open && !drag && selected?.dataset.src;
  }
  // Use the film's clock, including buffering, native seeking and loop wrap.
  // Only run a frame loop while the in-page preview is actually playing.
  function paintProgress() {
    progressFrame = 0;
    const {duration, currentTime} = video;
    if (animation || drag?.moved || video.error || !video.hasAttribute('src') ||
        !Number.isFinite(duration) || duration <= 0) {
      progress.hidden = true;
      return;
    }
    if (progress.hidden || Number(seek.max) !== duration) {
      seek.max = duration;
      progress.hidden = false;
    }
    progress.style.setProperty('--played', Math.min(1,currentTime / duration));
    const description = Math.floor(currentTime) + ' 秒，共 ' + Math.round(duration) + ' 秒';
    if (seek.getAttribute('aria-valuetext') !== description) seek.setAttribute('aria-valuetext', description);
    seek.value = currentTime;
    if (!video.paused && !video.ended && !player.open && screenVisible && !document.hidden) {
      requestProgress();
    }
  }
  function requestProgress() {
    if (!progressFrame) progressFrame = requestAnimationFrame(paintProgress);
  }
  for (const type of ['durationchange','playing','pause','seeking','seeked','timeupdate','error']) {
    video.addEventListener(type, requestProgress);
  }
  seek.addEventListener('input', () => {
    if (Number.isFinite(video.duration)) video.currentTime = seek.valueAsNumber;
    requestProgress();
  });
  function clearPreview() {
    clearTimeout(previewTimer);
    progress.hidden = true;
    seek.value = 0;
    alternatives = [];
    screen.classList.remove('is-showing');
    if (!video.hasAttribute('src')) return;
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
  function startFilm() {
    if (!player.open && !canPreview()) return;
    if (!video.hasAttribute('src') || video.error) {
      if (!alternatives.length) {
        if (player.open) error.hidden = false;
        return;
      }
      const path = alternatives.shift();
      video.src = window.portfolioMedia?.(path) || path;
    }
    // The cover and full player controls remain available if autoplay is blocked.
    video.play().catch(() => {});
  }
  function syncPreview() {
    clearTimeout(previewTimer);
    if (player.open) return;
    if (!canPreview()) {
      video.pause();
      return;
    }
    video.muted = true;
    if (video.hasAttribute('src')) {
      requestProgress();
      startFilm();
      return;
    }
    // Don't request intermediate movies while the user is still choosing.
    alternatives = sourcesFor(selected);
    previewTimer = setTimeout(startFilm, 140);
  }
  video.addEventListener('playing', () => {
    if (player.open) return;
    if (canPreview()) screen.classList.add('is-showing');
    else video.pause();
  });
  video.addEventListener('error', () => {
    screen.classList.remove('is-showing');
    startFilm();
  });
  new IntersectionObserver(entries => {
    screenVisible = entries.at(-1).intersectionRatio >= .55;
    syncPreview();
  }, {threshold:.55}).observe(screen);
  document.addEventListener('visibilitychange', syncPreview);
  window.addEventListener('pageshow', syncPreview);
  window.addEventListener('portfolio:enter', syncPreview, {once:true});

  function select(index) {
    const entry = entries[wrap(index)];
    if (selected === entry) return;
    clearPreview();
    selected?.setAttribute('aria-selected', 'false');
    selected = entry;
    entry.setAttribute('aria-selected', 'true');
    seek.setAttribute('aria-label', '《' + entry.dataset.title + '》播放进度');
    list.setAttribute('aria-activedescendant', entry.id);
    counter.textContent = String(wrap(index) + 1).padStart(2, '0');
    const {src, poster, title, kind} = entry.dataset;
    const status = src ? (kind || '展映作品') : '待映';
    label.querySelector('b').textContent = title;
    label.querySelector('small').textContent = status;
    if (cover.src !== (poster || housePoster)) cover.src = poster || housePoster;
    actionLabel.textContent = src ? '放大播放' : '放大查看';
    screen.setAttribute('aria-label', src ? '放大播放《' + title + '》' : '放大查看' + title + '待映封面');
    if (!drag) syncPreview();
  }

  // Every item has one DOM node. Recycle it only once it has moved beyond
  // the visible rows, so either end of the list can cross the first row.
  function layout() {
    entries.forEach((entry, index) => {
      const offset = offsetFor(index);
      entry.style.transform = 'translateY(' + offset * 100 + '%)';
    });
    select(drag ? Math.round(position) : target);
    if (animation || drag?.moved) progress.hidden = true;
    else requestProgress();
  }
  function settle(now) {
    const dt = Math.max(0, Math.min(50, now - lastFrame));
    lastFrame = now;
    position += (target - position) * (1 - Math.exp(-dt / 62));
    if (Math.abs(target - position) < .003 || reducedMotion.matches) {
      position = target = wrap(target);
      animation = 0;
    } else {
      animation = requestAnimationFrame(settle);
    }
    layout();
  }
  function moveTo(index) {
    target = index;
    if (selected === entries[wrap(target)]) syncPreview();
    else select(target);
    if (animation) return;
    lastFrame = performance.now();
    animation = requestAnimationFrame(settle);
  }
  function step(direction) {
    if (!drag) moveTo(target + direction);
  }
  layout();
  lineup.querySelector('.screening-prev').addEventListener('click', () => step(-1));
  lineup.querySelector('.screening-next').addEventListener('click', () => step(1));
  lineup.addEventListener('keydown', event => {
    if (event.target === seek || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      step(event.key === 'ArrowUp' ? -1 : 1);
    } else if (event.target === list && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      if (!event.repeat) play(selected, list);
    }
  });

  // A wheel notch or a trackpad flick selects one film. Absorb the fading
  // tail of a flick locally so it cannot also turn the page.
  let lastWheel = 0, lastStep = 0, direction = 0, distance = 0;
  lineup.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    event.preventDefault();
    const now = performance.now();
    const sign = Math.sign(event.deltaY);
    const newGesture = sign !== direction || now - lastWheel > 145;
    if (newGesture) distance = 0;
    direction = sign;
    lastWheel = now;
    const pixels = Math.abs(event.deltaY) * (event.deltaMode === 0 ? 1 : 16);
    distance += pixels;
    if (newGesture) lastStep = 0;
    const deliberateScroll = now - lastStep >= 190 && distance >= 90 && pixels >= 6;
    if ((!lastStep && distance >= 10) || deliberateScroll) {
      lastStep = now;
      distance = 0;
      step(sign);
    }
  }, {passive:false});

  list.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || drag) return;
    const entry = event.target.closest('[role="option"]');
    if (!entry) return;
    cancelAnimationFrame(animation);
    animation = 0;
    drag = {id:event.pointerId, y:event.clientY, start:position, entry,
      height:entry.getBoundingClientRect().height, moved:false};
    list.setPointerCapture(event.pointerId);
    list.focus({preventScroll:true});
  });
  list.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dy = drag.y - event.clientY;
    if (!drag.moved && Math.abs(dy) < 5) return;
    drag.moved = true;
    position = drag.start + dy / drag.height;
    layout();
  });
  function release(event) {
    if (drag?.id !== event.pointerId) return;
    const {entry, moved} = drag;
    drag = null;
    if (moved || event.type !== 'pointerup') {
      moveTo(Math.round(position));
      return;
    }
    const offset = offsetFor(entries.indexOf(entry));
    moveTo(Math.round(position + offset));
  }
  list.addEventListener('pointerup', release);
  list.addEventListener('pointercancel', release);
  list.addEventListener('lostpointercapture', release);
  list.addEventListener('click', event => {
    // Screen readers and switch input can activate an option without a pointer.
    const entry = event.target.closest('[role="option"]');
    if (entry && event.detail === 0) moveTo(entries.indexOf(entry));
  });

  function play(entry, control) {
    if (!entry || !desktop.matches || room.hidden || player.open || opener) return;
    opener = control;
    const {title, kind, src} = entry.dataset;
    player.querySelector('.screening-now-kind').textContent = src ? (kind || '展映作品') : '待映';
    player.querySelector('#screening-now-title').textContent = title;
    error.hidden = true;
    clearTimeout(previewTimer);
    if (!src) {
      still.src = cover.src;
      still.alt = title + '待映封面';
      still.hidden = false;
      player.showModal();
      return;
    }
    error.querySelector('a').href = src;
    if (!video.hasAttribute('src') || video.error) alternatives = sourcesFor(entry);
    player.showModal();
    // Keep the same looping video and playback position in all three views.
    error.before(video);
    video.className = 'screening-film';
    video.removeAttribute('aria-hidden');
    video.setAttribute('aria-labelledby', 'screening-now-title');
    video.poster = cover.src;
    video.controls = true;
    video.muted = false;
    if (score) {
      scoreMuted = score.muted;
      score.muted = true;
    }
    startFilm();
  }

  screen.addEventListener('click', () => play(selected, screen));
  function isExpanded() {
    return player.contains(document.fullscreenElement) || player.classList.contains('is-expanded');
  }
  function shrink() {
    if (player.contains(document.fullscreenElement)) document.exitFullscreen().catch(() => {});
    player.classList.remove('is-expanded');
    fullscreen.querySelector('span').textContent = '全屏';
  }
  fullscreen.addEventListener('click', async () => {
    if (isExpanded()) return shrink();
    const media = still.hidden ? video : still;
    if (document.fullscreenEnabled && media.requestFullscreen) {
      try {
        await media.requestFullscreen();
        return;
      } catch { /* A host may restrict fullscreen to the current window. */ }
    }
    if (player.open) {
      player.classList.add('is-expanded');
      fullscreen.querySelector('span').textContent = '退出全屏';
    }
  });
  // Most browsers consume Escape themselves in native fullscreen. If it
  // reaches the dialog, leave the film open and dismiss only the top layer.
  player.addEventListener('cancel', event => {
    if (!isExpanded()) return;
    event.preventDefault();
    shrink();
  });
  still.addEventListener('click', () => { if (isExpanded()) shrink(); });
  player.querySelector('.screening-close').addEventListener('click', () => player.close());
  player.addEventListener('click', event => {
    if (event.target === player) player.close();
  });
  player.addEventListener('close', () => {
    if (player.open) return;
    shrink();
    if (!still.hidden) {
      still.hidden = true;
      still.removeAttribute('src');
    } else {
      video.muted = true;
      video.controls = false;
      video.removeAttribute('poster');
      video.removeAttribute('aria-labelledby');
      video.setAttribute('aria-hidden', 'true');
      video.className = 'screening-preview';
      cover.after(video);
      if (!video.paused && !video.error) screen.classList.add('is-showing');
      if (score) score.muted = scoreMuted;
    }
    syncPreview();
    if (opener?.getClientRects().length && room.getBoundingClientRect().bottom > 0 &&
        room.getBoundingClientRect().top < innerHeight) opener.focus({preventScroll:true});
    opener = null;
  });
  function closePlayer() { if (player.open) player.close(); }
  window.addEventListener('hashchange', closePlayer);
  window.addEventListener('pagehide', closePlayer);
  desktop.addEventListener('change', () => { if (!desktop.matches) closePlayer(); });
})();
