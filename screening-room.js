// Assemble the still artwork before the turn, without requesting video
// or running the film lights while the visitor is inspecting the model.
prepareGalleryChapter(document.getElementById('ai-screening'), warm => {
  const room = document.getElementById('ai-screening');
  const player = document.getElementById('screening-player');
  if (!room || !player) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
  const lineup = room.querySelector('.screening-lineup');
  const list = document.getElementById('screening-list');
  const entries = Array.from(list.children);
  const counter = lineup.querySelector('.screening-count b');
  const progress = lineup.querySelector('.screening-progress');
  const seek = progress.querySelector('input');
  const screen = room.querySelector('.screening-screen');
  const cover = screen.querySelector('.screening-poster');
  if (warm && !navigator.connection?.saveData) {
    cover.decoding='async';
    cover.loading='eager';
  }
  const housePoster = cover.dataset.src || cover.src;
  const video = screen.querySelector('.screening-preview');
  const label = screen.querySelector('.screening-film-label');
  const actionLabel = screen.querySelector('.screening-play span');
  const still = player.querySelector('.screening-still');
  const fullscreen = player.querySelector('.screening-fullscreen');
  const quality = player.querySelector('.screening-quality');
  const reel = player.querySelector('.screening-reel');
  const smallScreen = handheldView;
  if (smallScreen.matches) {
    // Screen and seek stay siblings in a single box even when the phone turns.
    const picture = document.createElement('div');
    picture.className = 'screening-picture';
    screen.before(picture);
    picture.append(screen, progress);
    video.playsInline = true;
    for (const flag of ['webkit-playsinline','x5-playsinline']) video.setAttribute(flag,'');
    video.setAttribute('x5-video-player-type','h5-page');
    video.disablePictureInPicture = true;
  }
  let useLightFilm = false;
  const error = player.querySelector('.screening-error');
  const score = document.getElementById('soundtrack');
  let selected, screenVisible = false, nearby = false, previewTimer, retryTimer, hintTimer;
  let attempts = 0, playId = 0, stallTimer;
  let opener, scoreMuted = false;
  const film = Number(new URLSearchParams(location.search).get('film'));
  const initial = Number.isInteger(film) && entries[film - 1]?.dataset.src ? film - 1 : 0;
  let position = initial, target = initial, animation = 0, lastFrame = 0;
  let progressFrame = 0, progressPaintedAt = -Infinity;
  let drag;
  const wrap = index => ((index % entries.length) + entries.length) % entries.length;
  // Five rows can be visible at once. Recycle the sixth just above the list.
  const offsetFor = index => wrap(index - position + 1) - 1;

  // A delayed poster must never reveal a blank picture, or the old
  // selection under a different title. Retain the real image at full size.
  function printPoster(image,surface,index,path) {
    if (smallScreen.matches && index>=0 && index<8) {
      surface.dataset.print=index;
      if (index) {
        surface.style.setProperty('--film-x',((index-1)%3)*50+'%');
        surface.style.setProperty('--film-y',60+Math.floor((index-1)/3)*20+'%');
      }
      image.removeAttribute('data-developed');
      image.onload=()=>{
        if (image.naturalWidth && image.getAttribute('src')===path)
          image.setAttribute('data-developed','');
      };
    } else surface.removeAttribute('data-print');
    image.src=path;
  }

  entries.forEach((entry, index) => {
    entry.id = 'screening-film-' + (index + 1);
    entry.dataset.title = entry.textContent.trim();
    entry.setAttribute('aria-selected', 'false');
    const frame = document.createElement('span');
    frame.className = 'screening-frame';
    if (smallScreen.matches && entry.dataset.mobile && entry.dataset.poster) {
      entry.dataset.poster = entry.dataset.mobile.replace('-720.mp4','-poster.webp');
    }
    if (entry.dataset.poster) {
      const thumbnail = new Image();
      thumbnail.alt = '';
      thumbnail.loading = 'lazy';
      thumbnail.decoding = 'async';
      if (smallScreen.matches) thumbnail.fetchPriority = 'low';
      printPoster(thumbnail,frame,index,entry.dataset.poster);
      frame.append(thumbnail);
    }
    const duration = document.createElement('span');
    duration.className = 'screening-duration';
    duration.textContent = entry.dataset.duration || '--:--';
    duration.setAttribute('aria-hidden', 'true');
    if (smallScreen.matches) {
      const title = document.createElement('span');
      title.className = 'film-caption';
      title.textContent = entry.dataset.title;
      const project = document.createElement('small');
      project.textContent = (entry.dataset.kind || '').split(' · ')[0];
      title.append(project);
      // The bars signal playback, not the volume of a muted preview.
      const indicator = document.createElement('span');
      indicator.className = 'film-signal';
      indicator.setAttribute('aria-hidden','true');
      for (let i=0; i<5; i++) indicator.append(document.createElement('i'));
      entry.replaceChildren(title, indicator);
    }
    entry.prepend(frame);
    entry.append(duration);
  });

  function canPreview() {
    return screenVisible && !room.hidden && !document.hidden &&
      !document.documentElement.hasAttribute('data-portfolio-loading') &&
      !player.open && !phoneDialogOpen() && !drag && selected?.dataset.src;
  }
  function showSignal(running) {
    if (smallScreen.matches) room.toggleAttribute('data-projecting', running && screen.classList.contains('is-showing'));
  }
  // Give the opening preview a small runway before warming the manual.
  // Moving on to chapter six bypasses this even if autoplay is blocked.
  if (smallScreen.matches) room.setAttribute('data-buffering-start','');
  function bufferedAhead() {
    const t=video.currentTime, buffered=video.buffered;
    for (let i=0;i<buffered.length;i++) {
      if (buffered.start(i)<=t && t<buffered.end(i)) return buffered.end(i)-t;
    }
    return 0;
  }
  function releasePrints() {
    if (!room.hasAttribute('data-buffering-start') || !screen.classList.contains('is-showing') ||
        !canPreview() || video.paused || video.readyState<3 ||
        bufferedAhead()<Math.min(4,video.duration-video.currentTime-.05)) return;
    room.removeAttribute('data-buffering-start');
    video.removeEventListener('progress',releasePrints);
    video.removeEventListener('timeupdate',releasePrints);
    window.dispatchEvent(new Event('portfolio:screening-ready'));
  }
  if (smallScreen.matches) {
    video.addEventListener('progress',releasePrints);
    video.addEventListener('timeupdate',releasePrints);
  }
  // 'playing' may precede the compositor's first video frame in WebViews.
  // Tie the reveal to this specific selection, including quick reversals.
  let pictureId,paintId;
  function cancelReveal() {
    if (pictureId!=null) video.cancelVideoFrameCallback?.(pictureId);
    cancelAnimationFrame(paintId);
    pictureId=paintId=null;
  }
  function revealPreview() {
    cancelReveal();
    const id=playId;
    const reveal=()=>{
      if (id!==playId || !canPreview() || video.paused || video.error || video.readyState<2) return;
      cancelReveal();
      screen.classList.add('is-showing');
      showSignal(video.readyState>=3 && !video.seeking);
      releasePrints();
    };
    if (!smallScreen.matches || screen.classList.contains('is-showing')) return reveal();
    if (video.requestVideoFrameCallback) pictureId=video.requestVideoFrameCallback(reveal);
    // Some embedded players only send the callback for the *next* frame.
    paintId=requestAnimationFrame(()=>{paintId=requestAnimationFrame(reveal)});
  }
  for (const type of ['pause','waiting','ended','seeking','emptied','error']) {
    video.addEventListener(type, () => showSignal(false));
  }
  video.addEventListener('seeked', () => {
    showSignal(canPreview() && !video.paused && video.readyState >= 3);
  });
  // Use the film's clock, including buffering, native seeking and loop wrap.
  // Only run a frame loop while the in-page preview is actually playing.
  function paintProgress(now) {
    progressFrame = 0;
    const {duration, currentTime} = video;
    if (animation || drag?.moved || video.error || !video.hasAttribute('src') ||
        !Number.isFinite(duration) || duration <= 0) {
      progress.hidden = true;
      return;
    }
    const playing = !video.paused && !video.ended && !player.open && screenVisible && !document.hidden &&
      !video.seeking && video.readyState >= 3;
    // The seek bar has far fewer pixels than a 120 Hz display has frames.
    // Keep the media clock authoritative, including during a seek or loop.
    if (playing && smallScreen.matches && !progress.hidden && !video.seeking &&
        now - progressPaintedAt < (movingOnPhone(now) ? 65 : 32)) {
      requestProgress();
      return;
    }
    progressPaintedAt = now;
    if (progress.hidden || Number(seek.max) !== duration) {
      seek.max = duration;
      progress.hidden = false;
    }
    progress.style.setProperty('--played', Math.min(1,currentTime / duration));
    const description = Math.floor(currentTime) + ' 秒，共 ' + Math.round(duration) + ' 秒';
    if (seek.getAttribute('aria-valuetext') !== description) seek.setAttribute('aria-valuetext', description);
    seek.value = currentTime;
    if (playing) requestProgress();
  }
  function requestProgress() {
    if (!player.open && !progressFrame) progressFrame = requestAnimationFrame(paintProgress);
  }
  for (const type of ['durationchange','playing','pause','seeking','seeked','timeupdate','error']) {
    video.addEventListener(type, requestProgress);
  }
  seek.addEventListener('input', () => {
    if (Number.isFinite(video.duration)) video.currentTime = seek.valueAsNumber;
    requestProgress();
  });
  function hint(mode = '') {
    clearTimeout(hintTimer);
    clearTimeout(stallTimer);
    const {title, src} = selected.dataset;
    const text = mode === 'blocked' ? '点击播放' : mode === 'failed' ? '点击重试' :
      mode === 'waiting' ? '缓冲中…' : src ? '放大播放' : '放大查看';
    if (mode) screen.dataset.playback = mode;
    else delete screen.dataset.playback;
    actionLabel.textContent = text;
    screen.setAttribute('aria-label', text + '《' + title + '》');
    if (mode === 'blocked' || mode === 'failed') screen.removeAttribute('aria-haspopup');
    else screen.setAttribute('aria-haspopup','dialog');
    if (mode === 'waiting') watchBuffer();
  }
  // A slow transfer can still be healthy. Reset the watchdog on every data arrival.
  function watchBuffer() {
    clearTimeout(stallTimer);
    if (screen.dataset.playback !== 'waiting' || !canPreview()) return;
    stallTimer = setTimeout(() => {
      if (canPreview() && video.readyState < 3) retryPreview(true);
    }, 9000);
  }
  function waiting() {
    if (!canPreview() || screen.dataset.playback) return;
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => {
      if (canPreview() && video.readyState < 3) hint('waiting');
    }, 650);
  }
  // The first 'playing' on a congested connection can mean only a few
  // frames. Protect the opening shot once, while the artwork is still on
  // screen. A user gesture, a new selection or leaving the room cancels it.
  let requestedAt=0,primed=false,preroll=0,bufferStart,bufferBase;
  function stopPreroll() {
    clearTimeout(preroll);
    preroll=0;
    video.removeEventListener('progress',checkPreroll);
    video.removeEventListener('canplaythrough',checkPreroll);
  }
  function roll() {
    stopPreroll();
    if (canPreview()) startFilm();
  }
  function checkPreroll() {
    const ahead=bufferedAhead(), ms=performance.now()-bufferStart;
    // Compare media seconds arriving to seconds elapsed. On a slow link
    // cover the estimated shortfall of this clip, with a bounded wait.
    const rate=(ahead-bufferBase)*1000/Math.max(1,ms);
    const deficit=(video.duration-video.currentTime)*(1-rate)+.9;
    const target=ms<900 || !Number.isFinite(deficit) ? 1.8 : Math.min(3.6,Math.max(1.8,deficit));
    if (video.readyState===4 || ahead>=target || ms>=4600) return roll();
    // A player which stops downloading while paused must not hang here.
    clearTimeout(preroll);
    preroll=setTimeout(roll,Math.min(1450,4600-ms));
  }
  function bufferOpening() {
    if (primed || !smallScreen.matches || !canPreview()) return false;
    primed=true;
    if (video.readyState!==3 || video.currentTime>.1 || performance.now()-requestedAt<650 ||
        !video.buffered.length || bufferedAhead()>=1.2) return false;
    hint('waiting');
    bufferStart=performance.now();
    bufferBase=bufferedAhead();
    video.pause();
    video.addEventListener('progress',checkPreroll);
    video.addEventListener('canplaythrough',checkPreroll);
    preroll=setTimeout(roll,1450);
    return true;
  }
  function cancelPreview() {
    stopPreroll();
    cancelReveal();
    clearTimeout(previewTimer);
    clearTimeout(retryTimer);
    clearTimeout(hintTimer);
    clearTimeout(stallTimer);
    ++playId;
  }
  function clearPreview() {
    primed=false;
    showSignal(false);
    cancelPreview();
    attempts = 0;
    progress.hidden = true;
    seek.value = 0;
    screen.classList.remove('is-showing');
    if (!video.hasAttribute('src')) return;
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
  function prepareFilm(preload = 'auto') {
    const path = useLightFilm ? selected.dataset.mobile : selected.dataset.src;
    if (video.preload !== preload) video.preload = preload;
    if (!video.hasAttribute('src') || video.error) {
      requestedAt=performance.now();
      video.src = window.portfolioMedia?.(path) || path;
    }
  }
  function retryPreview(reload = false) {
    if (!canPreview()) return;
    cancelPreview();
    if (attempts >= 2 || !navigator.onLine) {
      hint('failed');
      return;
    }
    hint('waiting');
    retryTimer = setTimeout(() => {
      if (reload && video.readyState < 3) {
        const time = video.currentTime;
        video.load();
        if (time > 0) video.currentTime = time;
      }
      startFilm();
    }, ++attempts * 750);
  }
  function startFilm() {
    if (preroll || (!player.open && !canPreview())) return;
    const id = ++playId;
    prepareFilm();
    if (!player.open) {
      video.muted = true;
      waiting();
    }
    video.play().catch(reason => {
      // A source change, pause or dialog transition invalidates the previous play promise.
      if (id !== playId || !canPreview() || !video.paused || video.error) return;
      if (reason.name === 'NotAllowedError') hint('blocked');
      else retryPreview();
    });
  }
  function syncPreview() {
    if (player.open) return;
    if (!canPreview()) {
      showSignal(false);
      cancelPreview();
      video.pause();
      if (screen.dataset.playback) hint();
      // Reuse this very element for preview, dialog and fullscreen. No second media request.
      if (nearby && !drag && !document.hidden && !navigator.connection?.saveData &&
          document.getElementById('folio-load')?.onDemand &&
          !document.documentElement.hasAttribute('data-portfolio-loading') &&
          selected?.dataset.src && !video.hasAttribute('src')) prepareFilm(smallScreen.matches ? 'metadata' : 'auto');
      return;
    }
    clearTimeout(previewTimer);
    clearTimeout(retryTimer);
    video.muted = true;
    requestProgress();
    if (!video.paused && !video.error) {
      if (video.readyState>=3 && !screen.classList.contains('is-showing')) revealPreview();
      showSignal(video.readyState >= 3 && !video.seeking);
      return;
    }
    // Defer only rapid list changes, never the initial scroll into view.
    if (animation && !video.hasAttribute('src')) previewTimer = setTimeout(startFilm, 120);
    else startFilm();
  }
  // Some embedded browsers require a real touch after the preview comes into view.
  window.addEventListener('touchend', () => {
    if (screen.dataset.playback === 'blocked' && canPreview() && !player.open) startFilm();
  }, {passive:true});
  video.addEventListener('waiting', waiting);
  video.addEventListener('progress', watchBuffer);
  video.addEventListener('canplay', () => {
    if (canPreview() && video.paused && !video.error && !screen.dataset.playback) startFilm();
  });
  video.addEventListener('stalled', waiting);
  video.addEventListener('pause', () => {
    // Never undo a deliberate pause in the expanded player.
    if (canPreview() && video.paused && !video.error && !screen.dataset.playback &&
        screen.classList.contains('is-showing')) syncPreview();
  });
  video.addEventListener('playing', () => {
    if (preroll || bufferOpening()) return;
    attempts = 0;
    hint();
    if (player.open) return;
    if (canPreview()) revealPreview();
    else video.pause();
  });
  video.addEventListener('error', () => {
    if (!video.error || !video.hasAttribute('src')) return;
    stopPreroll();
    cancelReveal();
    screen.classList.remove('is-showing');
    if (useLightFilm) {
      useLightFilm = false;
      quality.hidden = true;
      if (player.open || canPreview()) startFilm();
      return;
    }
    if (player.open) error.hidden = false;
    else retryPreview();
  });
  // The screen sits high on the page. Watch the entire chapter as well:
  // start after the turntable exits, and keep the current frame on a
  // small reversal instead of repeatedly pausing and seeking.
  let inRoom=!smallScreen.matches;
  function checkView(force = false, entry) {
    const rect = entry?.boundingClientRect || screen.getBoundingClientRect();
    const height = innerHeight;
    // The phone keeps the 3D chapter's bandwidth free until the screen enters.
    const near = rect.height > 0 && (smallScreen.matches ?
      (entry?.isIntersecting ?? (rect.top <= height && rect.bottom >= 0)) :
      rect.top < height * 2.4 && rect.bottom > -height);
    const visibleHeight = Math.min(rect.bottom, height) - Math.max(0, rect.top);
    // Use the observer's own threshold measurement at fractional pixel boundaries.
    const visible = (!smallScreen.matches || inRoom) && near && (entry ? entry.intersectionRatio >= .35 :
      visibleHeight >= Math.min(rect.height, height) * .35);
    if (force !== true && screenVisible === visible && nearby === near) return;
    if (visible !== screenVisible) attempts = 0;
    nearby = near;
    screenVisible = visible;
    syncPreview();
  }
  const resume = () => checkView(true);
  watchPhoneDialogs(resume);
  if (smallScreen.matches) {
    new IntersectionObserver(entries=>{
      const view=entries[entries.length-1];
      const capacity=Math.min(view.boundingClientRect.height,view.rootBounds?.height || innerHeight);
      const next=capacity>0 && view.intersectionRect.height>=capacity*(inRoom ? .42 : .61);
      if (inRoom===next) return;
      inRoom=next;
      checkView();
    },{threshold:[0,.35,.42,.5,.55,.61,.7,.85,1]}).observe(room);
    new IntersectionObserver(entries => checkView(false, entries[entries.length-1]),
      {threshold:[0,.35]}).observe(screen);
  } else window.addEventListener('scroll', checkView, {passive:true});
  window.addEventListener('resize', checkView, {passive:true});
  new ResizeObserver(() => checkView()).observe(screen);
  document.addEventListener('visibilitychange', resume);
  window.addEventListener('pageshow', resume);
  window.addEventListener('focus', resume);
  window.addEventListener('online', () => { attempts = 0; resume(); });
  window.addEventListener('portfolio:enter', resume, {once:true});

  function select(index) {
    const entry = entries[wrap(index)];
    if (selected === entry) return;
    clearPreview();
    selected?.setAttribute('aria-selected', 'false');
    selected = entry;
    useLightFilm = smallScreen.matches && !!selected.dataset.mobile;
    entry.setAttribute('aria-selected', 'true');
    seek.setAttribute('aria-label', '《' + entry.dataset.title + '》播放进度');
    list.setAttribute('aria-activedescendant', entry.id);
    counter.textContent = String(wrap(index) + 1).padStart(2, '0');
    const {src, poster, title, kind} = entry.dataset;
    const status = src ? (kind || '展映作品') : '待映';
    label.querySelector('b').textContent = title;
    label.querySelector('small').textContent = status;
    printPoster(cover,cover.parentElement,poster ? wrap(index) : -1,poster || housePoster);
    hint();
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
    if (!animation) {
      lastFrame = performance.now();
      animation = requestAnimationFrame(settle);
    }
    if (selected === entries[wrap(target)]) syncPreview();
    else select(target);
  }
  function step(direction) {
    if (!drag) moveTo(target + direction);
  }
  if (smallScreen.matches && location.hash === '#/work/ai-video') checkView();
  layout();
  mountScreeningLights(room,screen,entries,reducedMotion);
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
    // Phone users can scroll the page directly over the playlist. Swipe sideways to browse films.
    const sideways = event.pointerType === 'touch' && smallScreen.matches;
    drag = {id:event.pointerId, sideways, x:event.clientX, y:event.clientY, start:position, entry,
      height:entry.getBoundingClientRect().height, moved:false};
    list.setPointerCapture(event.pointerId);
    // Focusing the active option during touchstart can re-snap the viewport
    // before the browser has classified a vertical page swipe.
    if (!sideways) list.focus({preventScroll:true});
  });
  list.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    const dy = drag.sideways ? drag.x - event.clientX : drag.y - event.clientY;
    if (drag.paging) return;
    if (!drag.moved && drag.sideways) {
      const vertical=Math.abs(event.clientY-drag.y);
      if (vertical>=9 && vertical>Math.abs(dy)) drag.paging=true;
      if (drag.paging || Math.abs(dy)<9) return;
    }
    if (!drag.moved && Math.abs(dy) < 5) return;
    drag.moved = true;
    position = drag.start + dy / (drag.sideways ? Math.max(80,drag.height) : drag.height);
    layout();
  });
  function release(event) {
    if (drag?.id !== event.pointerId) return;
    const {entry, moved} = drag;
    // An owned book gesture can end with pointerup, even after a long
    // vertical drag. Never interpret its starting card as a film choice.
    const paging = drag.sideways && !moved && (drag.paging ||
      event.type!=='pointerup' || Math.abs(event.clientY-drag.y)>=9);
    drag = null;
    if (paging) {
      if (position!==target) moveTo(target);
      else syncPreview();
      return;
    }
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
  window.addEventListener('blur', () => {
    if (drag) release({pointerId:drag.id, type:'pointercancel'});
  });
  list.addEventListener('click', event => {
    // Screen readers and switch input can activate an option without a pointer.
    const entry = event.target.closest('[role="option"]');
    if (entry && !drag && entry !== selected) moveTo(entries.indexOf(entry));
  });

  // Reuse the existing posters. Only the selected movie gets a video source.
  function updateReel() {
    if (!player.open || !smallScreen.matches || !selected.dataset.src) return;
    if (!reel.childElementCount) {
      for (const [index,entry] of entries.entries()) {
        if (!entry.dataset.src) continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = entry.dataset.title;
        button.dataset.index = index;
        const poster = entry.querySelector('img');
        if (poster) button.prepend(poster.cloneNode());
        button.onclick = () => {
          if (selected === entry) return;
          cancelAnimationFrame(animation);
          animation = 0;
          position = target = index;
          layout();
          showFilmInfo(entry);
          video.poster = cover.src;
          startFilm();
        };
        reel.append(button);
      }
    }
    const current = entries.indexOf(selected);
    for (const button of reel.children) {
      const active = Number(button.dataset.index) === current;
      button.setAttribute('aria-pressed',String(active));
      if (active && reel.clientWidth)
        reel.scrollTo({left:button.offsetLeft-(reel.clientWidth-button.offsetWidth)/2,
          behavior:reducedMotion.matches ? 'instant' : 'smooth'});
    }
  }
  function showFilmInfo(entry) {
    const {title, kind, src} = entry.dataset;
    player.querySelector('.screening-now-kind').textContent = src ? (kind || '展映作品') : '待映';
    player.querySelector('#screening-now-title').textContent = title;
    error.hidden = true;
    quality.hidden = !useLightFilm;
    if (src) error.querySelector('a').href = src;
    reel.hidden = !src;
    updateReel();
  }
  window.addEventListener('resize',updateReel);
  function play(entry, control) {
    if (!entry || room.hidden || player.open || opener) return;
    showSignal(false);
    opener = control;
    const {title, src} = entry.dataset;
    cancelPreview();
    player.showModal();
    showFilmInfo(entry);
    if (!src) {
      still.src = cover.src;
      still.alt = title + '待映封面';
      still.hidden = false;
      return;
    }
    // Keep the same looping video and playback position in all three views.
    error.before(video);
    video.className = 'screening-film';
    if (smallScreen.matches) video.disablePictureInPicture = false;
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

  screen.addEventListener('click', () => {
    if (['failed','blocked'].includes(screen.dataset.playback)) {
      if (screen.dataset.playback === 'failed' && !video.error) video.load();
      attempts = 0;
      hint();
      startFilm();
    } else play(selected, screen);
  });
  quality.addEventListener('click', () => {
    const time = video.currentTime;
    useLightFilm = false;
    quality.hidden = true;
    video.removeAttribute('src');
    prepareFilm();
    video.currentTime = time;
    startFilm();
  });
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
    if (media.webkitEnterFullscreen && media.readyState >= 1) {
      try { media.webkitEnterFullscreen(); return; } catch { /* Keep the in-page option. */ }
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
      if (smallScreen.matches) video.disablePictureInPicture = true;
      cover.after(video);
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
});
