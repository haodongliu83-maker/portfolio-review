(() => {
  const end = document.querySelector('#portfolio-end');
  const wizard = document.querySelector('.music-wizard');
  const main = document.querySelector('#portfolio-main');
  const stage = end.querySelector('.ep-world');
  const march = stage.querySelector('video');
  const credits = end.querySelector('.ep-credits');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  // Contacts are independent of media readiness, including on a direct footer link.
  credits.hidden = false;

  let inView = false, warm = false, here = false, toast, retry, film, attempts = 0;
  function present(image) {
    if (image !== march && !image.isConnected) stage.append(image);
    stage.toggleAttribute('data-loop', image !== march);
    if (!stage.hasAttribute('data-playing')) stage.dataset.playing = '';
  }
  function stop() {
    clearTimeout(retry);
    film?.stop();
    march.pause();
  }
  function sync() {
    const still = reduced.matches && !handheldView.matches;
    if (!handheldView.matches) {
      film?.stop();
      delete stage.dataset.loop;
    }
    if (still) delete stage.dataset.playing;
    if (!warm || document.hidden || still || document.querySelector('dialog[open]') ||
        document.documentElement.hasAttribute('data-portfolio-loading')) {
      stop();
      return;
    }
    if (!inView) {
      stop();
      if (navigator.connection?.saveData || !document.getElementById('folio-load')?.onDemand) return;
    }
    if (!march.hasAttribute('src') || (inView && march.error && attempts <= 2)) {
      march.muted = true;
      march.preload = 'auto';
      const path = attempts === 0 && handheldView.matches
        ? 'assets/mobile/march-v2-720.mp4' : 'assets/finale/march-v2.mp4';
      march.src = window.portfolioMedia?.(path) || path;
    }
    if (inView && handheldView.matches) {
      film ??= phoneFilm(march,'march-loop-1.webp',15,present);
      film.start();
    } else if (inView && march.paused && !march.error) {
      // Keep the matching first frame in place when autoplay is unavailable.
      march.play().catch(() => {
        if (!march.currentTime && march.paused) delete stage.dataset.playing;
      });
    }
  }
  march.addEventListener('playing', () => {
    attempts = 0;
    if (!handheldView.matches && !reduced.matches) present(march);
  });
  march.addEventListener('error', () => {
    if (!stage.hasAttribute('data-loop')) delete stage.dataset.playing;
    if (inView && ++attempts <= 2) retry = setTimeout(sync, 750 * attempts);
  });

  function check() {
    const rect = end.getBoundingClientRect();
    const visible = !main.hidden && rect.height > 0;
    main.toggleAttribute('data-finale-cover',visible && rect.top<=1 && rect.bottom>=innerHeight-1);
    const near = visible && rect.top < innerHeight * 1.5;
    if (near && !end.hasAttribute('data-near')) end.dataset.near = '';
    stage.toggleAttribute('hidden', !near);

    const active = visible && rect.top <= innerHeight * (here ? .19 : .12);
    if (active !== here) {
      here = active;
      if (handheldView.matches) end.toggleAttribute('data-credits',here);
      // On phones the sound control belongs to the persistent top bar.
      wizard.inert = here && !handheldView.matches;
      if (here) wizard.dispatchEvent(new Event('stage-enter'));
    }
    const next = visible && rect.top < innerHeight && rect.bottom > 0;
    // On phones only the matching still is needed on the approach.
    const approach = handheldView.matches ? next : visible && rect.top < innerHeight * 2.1;
    if (next !== inView || approach !== warm) {
      if (next) attempts = 0;
      warm = approach;
      inView = next;
      sync();
    }
  }
  let copyAttempt = 0;
  const contacts = credits.querySelectorAll('button[data-copy]');
  for (const button of contacts) {
    button.addEventListener('click',async()=>{
      const attempt = ++copyAttempt;
      const notice = credits.querySelector('.ep-notice');
      const row = button.firstElementChild ? button : button.previousElementSibling;
      clearTimeout(toast);
      for (const contact of contacts) contact.removeAttribute('data-copied');
      notice.textContent='';
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        if (attempt !== copyAttempt) return;
        if (handheldView.matches) button.setAttribute('data-copied','');
        notice.textContent = row.firstElementChild.textContent+'已复制';
      } catch {
        if (attempt !== copyAttempt) return;
        const range=document.createRange();
        range.selectNodeContents(row.lastElementChild);
        const selection=window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        notice.textContent=handheldView.matches?'已选中，长按复制':'已选中，按 Ctrl + C 复制';
      }
      toast=setTimeout(()=>{
        notice.textContent='';
        button.removeAttribute('data-copied');
      },1800);
    });
  }
  // Only the last screen needs pixel-accurate cover and wizard transitions.
  if (handheldView.matches) {
    new IntersectionObserver(entries => {
      if (entries[entries.length-1].isIntersecting) window.addEventListener('scroll',check,{passive:true});
      else window.removeEventListener('scroll',check);
      check();
    },{rootMargin:'0px 0px ' + Math.ceil(innerHeight * .55) + 'px'}).observe(end);
  } else window.addEventListener('scroll',check,{passive:true});
  window.addEventListener('resize',check,{passive:true});
  window.addEventListener('pageshow',()=>{check();sync()});
  window.addEventListener('pagehide',stop);
  window.addEventListener('portfolio:enter',sync,{once:true});
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('online',()=>{attempts=0;sync()});
  window.addEventListener('focus',sync);
  window.addEventListener('pointerdown',()=>{if(inView && march.paused && !march.error) sync()},{passive:true});
  const dialogs = new MutationObserver(sync);
  for (const dialog of document.querySelectorAll('dialog')) {
    dialogs.observe(dialog,{attributes:true,attributeFilter:['open']});
  }
  new MutationObserver(check).observe(main,{attributes:true,attributeFilter:['hidden']});
  new IntersectionObserver(check,{threshold:[0,.8,.9,1]}).observe(end);
  reduced.addEventListener('change',sync);
  handheldView.addEventListener('change',()=>{
    wizard.inert = here && !handheldView.matches;
    sync();
  });
  check();
})();
