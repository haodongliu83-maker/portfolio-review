(() => {
  const media = handheldView;
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  const viewer = document.getElementById('viewer');
  const studio = document.getElementById('render-stage');
  const pages = [...document.querySelectorAll('.domestic-page')];

  function spareBandwidth() {
    const c = navigator.connection;
    return !c?.saveData && (!c?.effectiveType || c.effectiveType === '4g') &&
      (!c?.downlink || c.downlink >= 4);
  }

  // Never start both model decoders on a phone. The original small GLBs
  // remain the default for constrained connections and smaller devices.
  function fullModel() {
    return spareBandwidth() && !(navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4);
  }

  // The stand is already present in the stylesheet. Only uncover the
  // full-size print once the WebView can composite it. Never let a late
  // print cover the live viewer or a different product.
  function standPrint(slot,url) {
    if (!slot.hasAttribute('data-stand-primer')) return;
    const held=document.getElementById('folio-load')?.stills?.get(url);
    const image=held || new Image();
    image.fetchPriority='high';
    if (!held) {
      image.decoding='async';
      image.src=url;
    }
    const show=()=>{
      if (image.naturalWidth && slot.hasAttribute('data-stand-primer'))
        slot.dataset.standPrimer='full';
    };
    if (image.decode) image.decode().then(show,()=>{});
    else if (image.complete) show();
    else image.addEventListener('load',show,{once:true});
  }

  // The stand has a transparent 1507 x 1137 render from the opening camera.
  // Keep that render through shader compilation and the first few WebGL
  // frames, but let direct manipulation bypass the cross-fade immediately.
  function openingShot() {
    const slot=studio.querySelector('.render-turntable');
    if (!slot.style.getPropertyValue('--render-poster')) slot.dataset.standPrimer='waiting';
    let revealFrame,opening;
    function release(e) {
      if (!opening || (e?.type==='pointerdown' && !opening.modelIsVisible)) return;
      cancelAnimationFrame(revealFrame);
      opening.setAttribute('auto-rotate-delay','900');
      slot.toggleAttribute('data-grabbed',e?.type==='pointerdown' || e?.type==='keydown');
      slot.removeAttribute('data-opening');
      opening=null;
    }
    slot.addEventListener('load', e=>{
      const model=e.target;
      if (model.localName!=='model-viewer') return;
      release();
      slot.removeAttribute('data-grabbed');
      if (!media.matches || !slot.hasAttribute('data-stand')) return;
      opening=model;
      slot.setAttribute('data-opening','');
      model.setAttribute('auto-rotate-delay','1600');
      // The mobile renderer now prepares materials before load. Align the
      // poster handoff with the live canvas, even on a slow first orbit.
      let painted=0;
      const reveal=()=>{
        if (model!==opening)return;
        if (!model.isConnected) return release();
        if (!model.modelIsVisible) {
          painted=0;
          model.addEventListener('model-visibility',reveal,{once:true});
          return;
        }
        if (++painted>=3) return release();
        revealFrame=requestAnimationFrame(reveal);
      };
      revealFrame=requestAnimationFrame(reveal);
    },true);
    slot.addEventListener('pointerdown',release,{capture:true,passive:true});
    slot.addEventListener('keydown',release,true);
    slot.addEventListener('studio:change',release);
    media.addEventListener('change',release);
  }

  let clearGallery;
  function gallery({stage,rail,table,artwork,zoom,slides,loop,setScale,getIndex,prev,next}) {
    if (!viewer.open || !stage?.isConnected) return;
    clearGallery?.();
    if (!media.matches || !rail) return;
    const life = new AbortController();
    const {signal} = life;
    const events = {signal,passive:true};
    const bar = rail.parentElement;
    viewer.setAttribute('data-studio','');
    // Reuse the original controls, slide state, keyboard handling and focus.
    // This frees a whole row for the artwork, especially in landscape.
    bar.prepend(prev);
    bar.append(next);
    bar.toggleAttribute('data-single',slides.length < 2);
    if (slides[0].ratio) rail.style.setProperty('--thumb-ratio',slides[0].ratio);
    let previous=getIndex(),direction=1,warmTimer=0,nearby,animation,frame=0;
    const measure = () => {
      if (!viewer.open || !table.isConnected) return;
      const w=table.clientWidth, h=table.clientHeight;
      if (!w || !h) return;
      table.style.setProperty('--picture-w',w+'px');
      table.style.setProperty('--picture-h',Math.max(1,h-8)+'px');
      const selected=rail.querySelector('[aria-current]');
      if (selected && rail.scrollWidth>rail.clientWidth)
        rail.scrollLeft=selected.offsetLeft-(rail.clientWidth-selected.offsetWidth)/2;
    };
    const geometry = new ResizeObserver(measure);
    geometry.observe(table);
    measure();

    function warm() {
      clearTimeout(warmTimer);
      if (!spareBandwidth() || slides.length < 2 || zoom.disabled) return;
      warmTimer=setTimeout(()=>{
        if (signal.aborted || !viewer.open || document.hidden || stage.classList.contains('is-zoomed')) return;
        let i=getIndex()+direction;
        if (loop) i=(i+slides.length)%slides.length;
        if (!slides[i]) return;
        // Keep a single neighbouring original warm, never the entire deck.
        nearby = new Image();
        nearby.decoding='async';
        nearby.fetchPriority='low';
        nearby.src=slides[i].src;
      },420);
    }
    function ready() {
      table.removeAttribute('data-fetching');
      warm();
    }
    artwork.addEventListener('load',ready,events);
    artwork.addEventListener('error',()=>table.removeAttribute('data-fetching'),events);
    function changed() {
      clearTimeout(warmTimer);
      const i=getIndex(), diff=i-previous;
      if (diff) direction=Math.sign(loop && Math.abs(diff)>slides.length/2 ? -diff : diff);
      previous=i;
      table.toggleAttribute('data-fetching',!artwork.complete);
      if (artwork.complete && artwork.naturalWidth) warm();
      animation?.cancel();
      if (diff && !calm.matches && stage.animate) {
        animation=stage.animate([
          {transform:'translate3d('+direction*22+'px,0,0)',opacity:.78},
          {transform:'none',opacity:1}
        ],{duration:245,easing:'cubic-bezier(.15,.75,.17,1)'});
      }
    }
    const selected = new MutationObserver(changed);
    selected.observe(artwork,{attributes:true,attributeFilter:['src']});
    changed();

    // The existing pinch and drag handlers own multi-touch, horizontal
    // swipes and zoomed pans. Only two stationary clicks toggle point zoom.
    let tap;
    stage.addEventListener('click',e=>{
      if (!e.detail || zoom.disabled) return;
      const match=tap && tap.index===getIndex() && e.timeStamp-tap.time<330 &&
        Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<24;
      if (!match) {
        tap={index:getIndex(),time:e.timeStamp,x:e.clientX,y:e.clientY};
        return;
      }
      tap=null;
      if (stage.classList.contains('is-zoomed')) {
        setScale(1);stage.scrollTo(0,0);
      } else {
        const rect=stage.getBoundingClientRect();
        const x=(e.clientX-rect.left)/rect.width,y=(e.clientY-rect.top)/rect.height;
        setScale(2.35);
        stage.scrollTo(artwork.clientWidth*x-stage.clientWidth/2,artwork.clientHeight*y-stage.clientHeight/2);
      }
    },events);

    let pull;
    function stopPull() {
      cancelAnimationFrame(frame);frame=0;pull=null;
      table.removeAttribute('data-dismissing');
      table.style.removeProperty('--lower');
    }
    stage.addEventListener('pointerdown',e=>{
      animation?.cancel();
      stopPull();
      if (!e.isPrimary) {tap=null;return}
      if (e.pointerType==='touch' && !stage.classList.contains('is-zoomed'))
        pull={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0};
    },events);
    // The shared swipe handler releases pointer capture on vertical motion.
    // Follow the touch until it ends, even outside the translated image.
    window.addEventListener('pointerdown',e=>{if (!e.isPrimary) stopPull()},events);
    window.addEventListener('pointermove',e=>{
      if (e.pointerId!==pull?.id) return;
      const x=Math.abs(e.clientX-pull.x), y=e.clientY-pull.y;
      if (x<10 && Math.abs(y)<10) return;
      tap=null;
      if (x*1.45>y || stage.classList.contains('is-zoomed')) return stopPull();
      pull.distance=y;
      if (!frame && !calm.matches) frame=requestAnimationFrame(()=>{
        frame=0;
        if (!pull) return;
        table.setAttribute('data-dismissing','');
        table.style.setProperty('--lower',Math.min(100,pull.distance*.48)+'px');
      });
    },events);
    window.addEventListener('pointerup',e=>{
      if (pull?.id!==e.pointerId) return;
      const delta=e.clientY-pull.y;
      const leave=pull.distance>0 && delta>Math.max(80,innerHeight*.125) &&
        delta>Math.abs(e.clientX-pull.x)*1.6 && !stage.classList.contains('is-zoomed');
      stopPull();
      if (leave) viewer.querySelector('#close').click();
    },events);
    window.addEventListener('pointercancel',stopPull,events);
    window.addEventListener('blur',stopPull,events);

    clearGallery=()=>{
      life.abort();geometry.disconnect();selected.disconnect();
      stopPull();clearTimeout(warmTimer);nearby=null;
      animation?.cancel();
      table.prepend(prev);table.append(next);
      viewer.removeAttribute('data-studio');
      clearGallery=null;
    };
    viewer.addEventListener('close',()=>{if (!viewer.open) clearGallery?.()},events);
    media.addEventListener('change',()=>{if (!media.matches) clearGallery?.()},events);
  }

  // Restrict animations to visible cards. In particular, a long collection
  // should not repaint every platform mark while the viewer is open.
  function activate() {
    if (!media.matches) return;
    openingShot();
    const cards = new IntersectionObserver(entries=>{
      for (const {target,isIntersecting} of entries) {
        target.classList.toggle('studio-visible',isIntersecting);
        if (isIntersecting) target.classList.add('studio-seen');
      }
    },{rootMargin:'40px 0px'});
    cards.observe(studio);
    for (const page of pages) {
      for (const work of page.querySelectorAll('.domestic-work')) cards.observe(work);
    }
    media.removeEventListener('change',activate);
  }
  media.addEventListener('change',activate);
  activate();
  window.phoneStudio={fullModel,gallery,standPrint};
})();
