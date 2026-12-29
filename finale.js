(() => {
  const end = document.querySelector('#portfolio-end');
  const wizard = document.querySelector('.music-wizard');
  const main = document.querySelector('#portfolio-main');
  const stage = end.querySelector('.ep-world');
  const march = stage.querySelector('video');
  const contacts = end.querySelector('.ep-lines');
  const record = end.querySelector('.ep-record');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let inView=false, here=false, awake=true, toast, retry, film, attempts=0;
  let nearby=false, warmTimer, deferrals=0;
  const carton=document.getElementById('packaging');
  const live=()=>awake && !main.hidden && !document.hidden && !document.querySelector('dialog[open]') &&
    !document.documentElement.hasAttribute('data-portfolio-loading');

  function prepare() {
    film ??= phoneFilm(march,'march-loop-1.webp',15,present);
    if (!march.hasAttribute('src') || (march.error && attempts <= 2)) {
      march.preload='auto';
      const path=attempts===0 ? 'assets/mobile/march-v2-720.mp4' : 'assets/finale/march-v2.mp4';
      march.src=window.portfolioMedia?.(path) || path;
    }
  }

  // Prime the very same muted element during a pause on the carton.
  // Keep playback, the fallback clock and the title at their own crossings.
  function warm() {
    clearTimeout(warmTimer);
    if (!nearby || inView || !live() || reduced.matches || march.hasAttribute('src') ||
        navigator.connection?.saveData || /2g/.test(navigator.connection?.effectiveType)) return;
    // A mounted carton stays in 'wait' during its entrance rotation. Its ink
    // is already uploaded at data-current, so the decoder can start then.
    if (movingOnPhone(performance.now()) || (carton?.dataset.ready==='wait' && !carton.dataset.current)) {
      if (deferrals++<16) warmTimer=setTimeout(warm,65);
      return;
    }
    prepare();
  }

  function present(image) {
    if (image !== march && !image.isConnected) stage.append(image);
    if (stage.hasAttribute('data-loop') !== (image !== march))
      stage.toggleAttribute('data-loop',image !== march);
    if (!stage.hasAttribute('data-playing')) stage.dataset.playing='';
  }
  function stop(){
    clearTimeout(retry);
    film?.stop();
    march.pause();
    end.removeAttribute('data-lit');
  }
  function sync(){
    clearTimeout(warmTimer);
    const enabled=live();
    if (!enabled || !inView || reduced.matches) {
      stop();
      if (reduced.matches) {
        stage.removeAttribute('data-playing');
        stage.removeAttribute('data-loop');
      } else if (nearby && !inView && enabled && !march.hasAttribute('src')) {
        deferrals=0;
        warmTimer=setTimeout(warm,165);
      }
      return;
    }
    end.toggleAttribute('data-lit',here);
    prepare();
    film.start();
  }
  march.addEventListener('playing',()=>{attempts=0});
  march.addEventListener('error',()=>{
    if(!stage.hasAttribute('data-loop')) stage.removeAttribute('data-playing');
    if (inView && ++attempts<=2) retry=setTimeout(sync,750*attempts);
  });

  // The observer measures both boxes in the same layout pass. No scroll
  // listener or synchronous geometry query is needed during a mobile drag.
  function check(entry){
    const rect=entry.boundingClientRect;
    const height=Math.min(entry.rootBounds?.height || innerHeight,rect.height);
    const visible=!main.hidden && height>0;
    const fraction=visible ? entry.intersectionRect.height/height : 0;
    main.toggleAttribute('data-finale-cover',visible && rect.top<=1 && rect.bottom>=height-1 && !main.hasAttribute('data-returning'));
    const active=fraction>=(here ? .56 : .74);
    const next=fraction>=(inView ? .08 : .3);
    if (active && !end.hasAttribute('data-arrived')) end.dataset.arrived='';
    if (fraction<=0) end.removeAttribute('data-arrived');
    if (active===here && next===inView) return;
    if (next && !inView) attempts=0;
    inView=next;
    if (active!==here) {
      here=active;
      end.toggleAttribute('data-credits',here);
      if (here) wizard.dispatchEvent(new Event('stage-enter'));
    }
    sync();
  }
  const notice=contacts.querySelector('.ep-confirm');
  end.append(notice);
  let copyRequest=0;
  for(const row of contacts.querySelectorAll('button.ep-line')){
    row.setAttribute('aria-label',row.title+' '+row.dataset.copy);
    row.removeAttribute('title');
  }
  for (const button of end.querySelectorAll('[data-copy]')) {
    const row = button.closest('.ep-line');
    const value = row ? row.querySelector('b') : record.querySelector('.ep-code');
    const label = row ? row.querySelector('.ep-label').textContent.trim() : '备案号';
    button.addEventListener('click', async () => {
      const request = ++copyRequest;
      clearTimeout(toast);
      end.querySelector('[data-copied]')?.removeAttribute('data-copied');
      notice.textContent='';
      try {
        await navigator.clipboard.writeText(value.textContent);
        if (request !== copyRequest) return;
        button.dataset.copied = '';
        notice.textContent = label + '已复制';
      } catch {
        if (request !== copyRequest) return;
        const range = document.createRange();
        range.selectNodeContents(value);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        const keys = /Mac/.test(navigator.platform) ? '⌘ + C' : 'Ctrl + C';
        notice.textContent = handheldView.matches ? '已选中，长按复制' : '已选中，按 ' + keys + ' 复制';
      }
      toast = setTimeout(() => {
        notice.textContent = '';
        delete button.dataset.copied;
      }, 2100);
    });
  }

  new IntersectionObserver(entries=>check(entries[entries.length-1]),{
    threshold:[0,.001,.08,.3,.56,.74,.99,.999,1]
  }).observe(end);
  new IntersectionObserver(entries=>{
    nearby=entries[entries.length-1].isIntersecting;
    if (nearby) end.dataset.near='';
    stage.hidden=!nearby;
    if (!inView) sync();
  },{rootMargin:'0px 0px '+Math.ceil(innerHeight*.55)+'px'}).observe(end);
  window.addEventListener('pageshow',()=>{awake=true;sync()});
  window.addEventListener('pagehide',()=>{awake=false;clearTimeout(warmTimer);stop()});
  window.addEventListener('portfolio:enter',sync,{once:true});
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('online',()=>{attempts=0;sync()});
  const dialogs=new MutationObserver(sync);
  for(const dialog of document.querySelectorAll('dialog')) dialogs.observe(dialog,{attributes:true,attributeFilter:['open']});
  new MutationObserver(sync).observe(main,{attributes:true,attributeFilter:['hidden']});
  reduced.addEventListener('change',sync);
})();
