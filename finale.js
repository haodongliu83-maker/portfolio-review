(() => {
  const end = document.querySelector('#portfolio-end');
  const wizard = document.querySelector('.music-wizard');
  const main = document.querySelector('#portfolio-main');
  const stage = end.querySelector('.ep-world');
  const march = stage.querySelector('video');
  const credits = end.querySelector('.ep-credits');
  const desktop = matchMedia('(min-width:701px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  let inView = false, here = false, toast;
  function stop() {
    march.pause();
  }
  function sync() {
    if (reduced.matches) delete stage.dataset.playing;
    if (!inView || document.hidden || reduced.matches || document.querySelector('dialog[open]') ||
        document.documentElement.hasAttribute('data-portfolio-loading')) {
      stop();
      return;
    }
    if (!march.hasAttribute('src')) {
      march.muted = true;
      const path = 'assets/finale/march-v2.mp4';
      march.src = window.portfolioMedia?.(path) || path;
    }
    if (march.paused && !march.error) {
      // Keep the matching first frame in place when autoplay is unavailable.
      march.play().catch(() => {
        if (!march.currentTime && march.paused) delete stage.dataset.playing;
      });
    }
  }
  march.addEventListener('playing', () => {
    if (!reduced.matches) stage.dataset.playing = '';
  });
  march.addEventListener('error', () => { delete stage.dataset.playing; });

  function check() {
    const rect = end.getBoundingClientRect();
    const visible = desktop.matches && !main.hidden && rect.height > 0;
    main.toggleAttribute('data-finale-cover',visible && rect.top<=1 && rect.bottom>=innerHeight-1);
    // Contacts are independent of media readiness, including on a direct footer link.
    const near = visible && rect.top < innerHeight * 1.5;
    if (near && !end.hasAttribute('data-near')) end.dataset.near = '';
    stage.toggleAttribute('hidden', !near);
    credits.toggleAttribute('hidden', !desktop.matches);

    const active = visible && rect.top <= innerHeight * (here ? .19 : .12);
    if (active !== here) {
      here = active;
      wizard.inert = here;
      if (here) wizard.dispatchEvent(new Event('stage-enter'));
    }
    const next = visible && rect.top < innerHeight && rect.bottom > 0;
    if (next !== inView) {
      inView = next;
      sync();
    }
  }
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
  window.addEventListener('portfolio:enter',sync,{once:true});
  document.addEventListener('visibilitychange',sync);
  const dialogs = new MutationObserver(sync);
  for (const dialog of document.querySelectorAll('dialog')) {
    dialogs.observe(dialog,{attributes:true,attributeFilter:['open']});
  }
  new MutationObserver(check).observe(main,{attributes:true,attributeFilter:['hidden']});
  new IntersectionObserver(check,{threshold:[0,.8,.9,1]}).observe(end);
  desktop.addEventListener('change',check);
  reduced.addEventListener('change',sync);
  check();
})();
