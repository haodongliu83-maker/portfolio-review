(() => {
  const end = document.querySelector('#portfolio-end');
  const wizard = document.querySelector('.music-wizard');
  const main = document.querySelector('#portfolio-main');
  const stage = end.querySelector('.ep-world');
  const intro = stage.querySelector('[data-film="intro"]');
  const march = stage.querySelector('[data-film="march"]');
  const credits = end.querySelector('.ep-credits');
  const cut = end.querySelector('.ep-cut');
  const desktop = matchMedia('(min-width:701px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  let here = false, prepared = false, watched = false, current = null;
  let pending = 0, timeout, toast;
  function prepare() {
    if (prepared) return;
    prepared = true;
    end.dataset.near = '';
    if (reduced.matches) return;
    stage.dataset.playing = 'intro';
    load(intro);
  }
  function load(video) {
    if (video.hasAttribute('src')) return;
    video.muted = true;
    video.preload = 'auto';
    video.src = 'assets/finale/' + video.dataset.film + '-v1.mp4';
  }
  function showCredits(done) {
    end.dataset.phase = done ? 'loop' : 'intro';
    credits.hidden = !done;
    cut.hidden = reduced.matches || !!intro.error;
    cut.querySelector('span').textContent = done ? '重新播放' : '跳至片尾';
    cut.querySelector('path').setAttribute('d',done ? 'M4 10a8 8 0 1 1 1.3 7 M4 4v6h6' : 'm5 5 10 7-10 7zM19 5v14');
    if (done) watched = true;
  }
  function stop() {
    pending++;
    clearTimeout(timeout);
    intro.pause();
    march.pause();
  }
  function canPlay() {
    return here && !document.hidden && !document.querySelector('dialog[open]') && !reduced.matches;
  }
  function fallback() {
    stop();
    current = null;
    delete stage.dataset.playing;
    showCredits(true);
  }
  function play(video, restart = false) {
    stop();
    current = video;
    if (!canPlay()) return;
    load(video);
    if (restart && video.currentTime) video.currentTime = 0;
    const request = pending;
    const fail = () => {
      if (request !== pending || !canPlay()) return;
      if (video === intro) finish();
      else fallback();
    };
    if (video.error) return fail();
    timeout = setTimeout(fail, 7000);
    video.play().then(() => {
      if (request !== pending) return;
      clearTimeout(timeout);
      stage.dataset.playing = video.dataset.film;
      if (video === intro) load(march);
    }).catch(fail);
  }
  function finish() {
    showCredits(true);
    // The poster is the exact first frame of the procession, including on a slow connection.
    if (!intro.ended) delete stage.dataset.playing;
    play(march, true);
  }
  intro.addEventListener('ended', () => {
    if (here && current === intro) finish();
  });
  for (const video of [intro,march]) {
    video.addEventListener('waiting', () => {
      if (!canPlay() || current !== video) return;
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        if (canPlay() && current === video) video === intro ? finish() : fallback();
      }, 6500);
    });
    video.addEventListener('playing', () => {
      if (current === video) clearTimeout(timeout);
    });
    video.addEventListener('error', () => {
      if (here && current === video) video === intro ? finish() : fallback();
    });
  }
  function enter() {
    prepare();
    here = true;
    wizard.inert = true;
    wizard.dispatchEvent(new Event('stage-enter'));
    stage.hidden = false;
    if (reduced.matches) return fallback();
    showCredits(watched);
    play(watched ? march : intro, !watched);
  }
  function leave() {
    stop();
    here = false;
    current = null;
    wizard.inert = false;
    credits.hidden = cut.hidden = true;
    delete end.dataset.phase;
    if (!watched && !intro.error) {
      if (intro.currentTime) intro.currentTime = 0;
      stage.dataset.playing = 'intro';
    }
  }
  function check() {
    const rect = end.getBoundingClientRect();
    const visible = desktop.matches && !main.hidden && rect.height > 0;
    main.toggleAttribute('data-finale-cover',visible && rect.top<=1 && rect.bottom>=innerHeight-1);
    if (visible && rect.top < innerHeight*1.5) {
      prepare();
      stage.hidden = false;
    }
    if (!here && visible && rect.top <= innerHeight*.12) enter();
    else if (here && (!visible || rect.top > innerHeight*.19)) leave();
    if (!visible) stage.hidden = true;
  }
  function sync() {
    if (!here) return;
    if (!canPlay()) stop();
    else if (current && current.paused) play(current);
  }
  cut.onclick = () => {
    if (!here || reduced.matches) return;
    if (current === intro) finish();
    else {
      showCredits(false);
      play(intro,true);
    }
  };
  for (const button of credits.querySelectorAll('button[data-copy]')) {
    button.addEventListener('click',async()=>{
      const notice = credits.querySelector('.ep-notice');
      clearTimeout(toast);
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        notice.textContent = button.firstElementChild.textContent+'已复制';
      } catch {
        const range=document.createRange();
        range.selectNodeContents(button.lastElementChild);
        const selection=window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        notice.textContent='已选中，按 Ctrl + C 复制';
      }
      toast=setTimeout(()=>{notice.textContent=''},1800);
    });
  }
  window.addEventListener('scroll',check,{passive:true});
  window.addEventListener('resize',check,{passive:true});
  window.addEventListener('pageshow',()=>{check();sync()});
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',sync);
  const dialogs = new MutationObserver(sync);
  for (const dialog of document.querySelectorAll('dialog')) {
    dialogs.observe(dialog,{attributes:true,attributeFilter:['open']});
  }
  new MutationObserver(check).observe(main,{attributes:true,attributeFilter:['hidden']});
  new IntersectionObserver(check,{threshold:[0,.8,.9,1]}).observe(end);
  desktop.addEventListener('change',check);
  reduced.addEventListener('change',()=>{
    if (!here) return;
    if (reduced.matches) fallback();
    else finish();
  });
  check();
})();
