whenChapterNear(document.getElementById('manuals'), () => {
  'use strict';
  const stage = document.querySelector('#manuals');
  const reader = document.querySelector('#manual-reader');
  if (!stage || !reader) return;

  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const pick = (s, root = stage) => root.querySelector(s);
  const get = s => pick(s, reader);
  const serial = n => String(n).padStart(2, '0');
  const {catalog,panel}=manualPlates();

  const desk = pick('.manual-desk');
  const stack = pick('.manual-fold');
  const languageEditions = {'zh-CN':'中文版',en:'英语版',ru:'俄语版',ko:'韩语版',fr:'法语版',de:'德语版'};
  const list = pick('.manual-list');
  const under = pick('.manual-shadow');
  const viewport = get('.manual-viewport');
  const strip = get('.manual-sheet');
  const chapters = get('.manual-chapters');
  const fit = get('[data-zoom="fit"]');
  let current = 0;
  // Viewing history belongs to this document only. A refresh starts a new visit.
  const seen = new Set();
  let visible = false;
  let mounted = false;
  let motion = 0;
  let replay = 0;
  let held = null;
  let swipe = false;
  let focusFold = -1;
  let viewScale = 1, dx = 0, dy = 0, drag = null;
  let width = 0, height = 0;
  const clamp = (n, lo=0, hi=1) => Math.min(hi, Math.max(lo,n));
  const smooth = n => n * n * (3 - 2 * n);
  const locationLabel = item => item.language + ' · ' + item.topic;
  function design(root, item) {
    root.style.setProperty('--press',item.color);
    root.style.setProperty('--wash',item.tint);
    root.dataset.model = item.model;
    root.lang = item.lang;
  }
  function buildIndex() {
    for (const [i,item] of catalog.entries()) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label',item.name);
      btn.innerHTML = '<span class="manual-mini" aria-hidden="true"></span><span><b>' + item.short +
        '</b><small>' + item.language + ' · ' + item.topic + '</small></span>';
      const mini = btn.firstElementChild;
      design(mini, item);
      mini.innerHTML = panel(item,0);
      btn.onclick = () => show(i);
      list.append(btn);
    }
  }
  function print() {
    const item = catalog[current];
    design(stack, item);
    pick('.manual-number').textContent = serial(current+1);
    pick('.manual-total').textContent = serial(catalog.length);
    pick('.manual-language').textContent = languageEditions[item.lang] || item.language+'版';
    pick('.manual-model').textContent = item.edition || item.model;
    pick('#manual-name').textContent = item.name;
    pick('#manual-summary').textContent = item.summary;
    Array.from(list.children).forEach((b,i) => b.setAttribute('aria-pressed',i===current));
    if (list.scrollWidth > list.clientWidth) {
      const tab = list.children[current];
      list.scrollTo({left:tab.offsetLeft - (tab.offsetParent===list ? 0 : list.offsetLeft) - (list.clientWidth - tab.offsetWidth)/2, behavior:reduce.matches ? 'instant' : 'smooth'});
    }
    // The right edge of each part is the pivot for the next. All four parts
    // share one transform hierarchy, including the front cover.
    let sheet = '';
    for (let k=3; k>=0; k--) {
      sheet = '<span class="manual-joint"><span class="manual-side">' + panel(item,k) +
        '</span><span class="manual-back"></span>' + sheet + '</span>';
    }
    stack.innerHTML = sheet;
    if (unitObserver) watchPaperUnits(stage);
  }
  // Older embedded engines lack container units. Measure the actual faces
  // only on those engines, including the tiny covers in the selection rail.
  const unitObserver = handheldView.matches && !CSS.supports('width:1cqw') ?
    new ResizeObserver(entries => {
      for (const {target,contentRect} of entries) {
        const unit = Math.min(contentRect.width*.01,contentRect.height*.00625);
        if (unit) target.firstElementChild?.style.setProperty('--unit',unit+'px');
      }
    }) : null;
  function watchPaperUnits(scope) {
    unitObserver.disconnect();
    for (const face of scope.querySelectorAll('.manual-side,.manual-mini,.manual-flat')) unitObserver.observe(face);
  }
  function pose(open, entrance, direction) {
    const a = 178 * (1-open);
    const yaw = -Math.min(29, (180-a)*.53, a*.5);
    const start = 1-open;
    const lift = 1-entrance;
    // Keep the paper centred while the two pairs of folds rotate. The
    // outermost vertex changes sides as the reverse folds pass 90 degrees.
    const front = Math.cos(yaw*Math.PI/180), reverse = Math.cos((yaw+a)*Math.PI/180);
    const span = 2*front+reverse+Math.max(0,reverse);
    const x = (4-span)/2-(1-front)*.5+direction*start*.65;
    stack.style.transform = 'translate3d('+(x*100)+'%,'+ (lift*5)+'%,0) rotateZ('+
      (-2.78*start)+'deg) rotateX('+(2.6*start+lift*9)+'deg) rotateY('+yaw+'deg) scale('+(1-lift*.095)+')';
    stack.style.setProperty('--bend',a+'deg');
    stack.style.setProperty('--crease',String(.15 + .75*Math.sin(a*Math.PI/180)));
    stack.style.opacity = clamp(entrance*2);
    under.style.transform = 'translateX('+(x*25)+'%) scaleX(' + (span/4) + ')';
    under.style.opacity = .68*entrance;
  }
  function settle() {
    cancelAnimationFrame(motion);
    seen.add(current);
    pose(1,1,0);
    stage.dataset.paper = 'open';
  }
  function unfold(direction=0) {
    cancelAnimationFrame(motion);
    const animate = !seen.has(current) && (handheldView.matches || !reduce.matches) && visible && !reader.open;
    stage.toggleAttribute('data-reveal',animate);
    if (!animate) { settle();return; }
    // Count the first opening even if another selection interrupts it.
    seen.add(current);
    stage.dataset.paper = direction ? 'changing' : 'opening';
    const gentle = handheldView.matches && reduce.matches;
    const duration = gentle ? 600 : 1000;
    let start;
    pose(gentle ? .68 : 0,0,direction);
    function draw(now) {
      start ??= now;
      const progress = clamp((now-start)/duration);
      pose(gentle ? .68+.32*smooth(progress) : smooth(progress),1-Math.pow(1-clamp(progress/.22),3),direction);
      if (progress<1) motion=requestAnimationFrame(draw);
      else settle();
    }
    motion=requestAnimationFrame(draw);
  }
  let changeEffects = [];
  function show(next, direction=next>current ? 1 : -1) {
    const target=(next+catalog.length)%catalog.length;
    if (target===current) return;
    replay++;
    current=target;
    const revisit=seen.has(current);
    print();
    unfold(direction);
    changeEffects.forEach(effect=>effect.cancel());
    if (handheldView.matches && visible && !reader.open && !reduce.matches) {
      // The first visit already has a full paper animation. On return the
      // open sheet follows the new caption without folding a second time.
      const pieces = [pick('.manual-copy')];
      if (revisit) pieces.push(desk);
      changeEffects = pieces.map(piece=>piece.animate([
        {opacity:.42,transform:'translateX(' + direction * 10 + 'px)'},
        {opacity:1,transform:'translateX(0)'}
      ],{duration:240,easing:'cubic-bezier(.2,.74,.3,1)'}));
    }
    if (reader.open) showReader();
  }
  function mount() {
    if (mounted) return;
    mounted=true;
    buildIndex();
    print();
    pose(0,0,0);
  }
  // Only instantiate the print artwork as the visitor approaches this screen.
  if (handheldView.matches) mount();
  else {
    const near = new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)) {
        mount();
        near.disconnect();
      }
    },{rootMargin:'85% 0px'});
    near.observe(stage);
  }
  const viewing = new IntersectionObserver(entries=>{
    for(const e of entries) {
      // On short windows the 400px spread is taller than the viewport.
      const height = Math.min(e.boundingClientRect.height, innerHeight);
      const fraction = height > 0 ? e.intersectionRect.height / height : 0;
      if(fraction>=.58 && !visible) {
        visible=true;
        mount();
        if (seen.has(current)) continue;
        const generation=++replay;
        const firstArt=pick('.mp-photo img',stack);
        const ready=firstArt?.decode?.().catch(()=>{}) || Promise.resolve();
        const artReady = Promise.race([ready,new Promise(resolve=>setTimeout(resolve,680))]);
        Promise.all([artReady,document.getElementById('folio-load')?.entered]).then(()=>{
          if(generation===replay && visible && !reader.open) unfold();
        });
      } else if(fraction<.09 && visible) {
        visible=false;
        replay++;
        stage.removeAttribute('data-reveal');
        // Leave the selected sheet in place, fully flat, even on a fast scroll.
        if (stage.dataset.paper && stage.dataset.paper!=='open') settle();
      }
    }
  },{threshold:[0,.09,.15,.24,.36,.48,.58]});
  viewing.observe(stage);
  reduce.addEventListener('change',()=>{if(visible && reduce.matches)settle();});
  document.querySelectorAll('#manuals [data-step], #manual-reader [data-step]').forEach(button=>{
    const dir=Number(button.dataset.step);
    button.addEventListener('click',()=>show(current+dir,dir));
  });

  desk.onpointerdown=e=>{
    if(e.button!==0 || !e.isPrimary)return;
    held={x:e.clientX,y:e.clientY};
    swipe=false;
    desk.setPointerCapture(e.pointerId);
  };
  desk.onpointermove=e=>{
    if (held && Math.abs(e.clientX-held.x)>7) swipe=true;
  };
  desk.onpointerup=e=>{
    if(!held || !e.isPrimary)return;
    const x=e.clientX-held.x,y=e.clientY-held.y;
    held=null;
    if(Math.abs(x)>38 && Math.abs(x)>Math.abs(y)){
      swipe=true;
      show(current+(x<0?1:-1));
    }
  };
  desk.onpointercancel=()=>{held=null;swipe=false;};
  desk.onclick=e=>{if(!swipe||!e.detail)open();swipe=false;};
  pick('.manual-read').onclick = open;
  // A trackpad flick can keep sending deltas long past the first fold.
  // Keep vertical gestures available to the full-page scroll handler.
  let lastFlick = 0, travel = 0, flipped = false;
  stage.addEventListener('wheel',e=>{
    if (!visible || reader.open || e.ctrlKey || e.metaKey || e.defaultPrevented ||
        Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    const now = performance.now();
    if (now-lastFlick > 165 || e.deltaX*travel < 0) {
      flipped=false;
      travel=0;
    }
    lastFlick=now;
    travel+=e.deltaX*(e.deltaMode===1 ? 16 : e.deltaMode===2 ? innerWidth : 1);
    if (!flipped && Math.abs(travel) >= 38) {
      flipped=true;
      show(current+Math.sign(travel));
    }
  },{passive:false});
  function open(){
    if(reader.open || !mounted)return;
    replay++;
    settle();
    reader.showModal();
    showReader();
  }
  get('.manual-close').onclick=()=>reader.close();
  reader.addEventListener('close',()=>{
    strip.replaceChildren();
    drag=null;
    if (unitObserver) watchPaperUnits(stage);
  });
  function showReader(){
    const item=catalog[current];
    get('#manual-reader-title').textContent=item.name;
    get('.manual-reader-brief').textContent=item.text;
    get('.manual-reader-head small').textContent=serial(current+1)+' / '+serial(catalog.length)+'　'+locationLabel(item);
    design(strip,item);
    // One unbroken sheet in the reader too. Chapter links move the viewport,
    // never extract a single page or hide the neighbouring material.
    strip.innerHTML=[0,1,2,3].map(n=>'<div class="manual-flat">'+panel(item,n)+'</div>').join('');
    if (unitObserver) watchPaperUnits(strip);
    chapters.replaceChildren();
    ['整张','封面',...item.tabs].forEach((title,i)=>{
      const b=document.createElement('button');
      b.type='button';
      b.textContent=title;
      b.onclick=()=>seek(i-1);
      chapters.appendChild(b);
    });
    focusFold=handheldView.matches && innerWidth<=innerHeight ? 0 : -1;
    if (handheldView.matches) width=0;
    resize();
  }
  const printDensity = () => handheldView.matches ? 3 : 1;
  function resize(){
    if(!reader.open)return;
    const oldWidth=width;
    width=Math.min(viewport.clientWidth*.943,viewport.clientHeight*2.42);
    if (!width) return;
    height=width/2.5;
    // Typeset at reading size so the phone does not round the four-up
    // proof's very small glyphs before applying its chapter zoom.
    const density = printDensity();
    strip.style.width=width*density+'px';
    strip.style.height=height*density+'px';
    // Mobile chrome changes the visible area during a gesture. Keep the
    // inspected point in view instead of snapping back to the whole sheet.
    if (handheldView.matches && oldWidth && viewScale>1 && focusFold<0) {
      dx*=width/oldWidth;
      dy*=width/oldWidth;
      position(false);
      return;
    }
    seek(focusFold,false);
  }
  window.addEventListener('resize',resize);
  if (handheldView.matches) new ResizeObserver(() => {
    if (reader.open && !drag) resize();
  }).observe(viewport);
  function labelFold(){
    Array.from(strip.children).forEach((panel,i) => {
      panel.toggleAttribute('data-neighbour',focusFold>=0 && i!==focusFold);
    });
    viewport.toggleAttribute('data-reading',focusFold>=0);
    Array.from(chapters.children).forEach((b,i)=>b.setAttribute('aria-pressed',i-1===focusFold && (i>0||viewScale===1)));
    const active=chapters.querySelector('[aria-pressed="true"]');
    if (active && chapters.scrollWidth>chapters.clientWidth)
      chapters.scrollLeft += active.getBoundingClientRect().left-chapters.getBoundingClientRect().left-(chapters.clientWidth-active.offsetWidth)/2;
  }
  function seek(n, animate=true){
    focusFold=n;
    // A portrait reader needs the complete page from masthead to folio.
    // The other panels remain on the same strip during a horizontal swipe.
    if (n>=0 && handheldView.matches && innerWidth<=innerHeight) {
      viewScale=Math.min(3.86,viewport.clientWidth*3.68/width,viewport.clientHeight*.985/height);
    } else if(n>=0) {
      // A desktop chapter should read like a column of text, even on ultrawide screens.
      const column=Math.min(viewport.clientWidth*.64,clamp(viewport.clientHeight*.79,510,790));
      viewScale=clamp(column*4/width,1,3.8);
    } else {
      viewScale=1;
    }
    dx=n<0?0:(1.5-n)*width*.25*viewScale;
    dy=n<0?0:Math.max(0,(viewScale*height-viewport.clientHeight)*.5);
    position(animate);
    labelFold();
  }
  function position(animate=true){
    const edge=focusFold>=0 ? width*.375*viewScale : 0;
    const maxX=Math.max(edge,(width*viewScale-viewport.clientWidth)*.5+12);
    const maxY=Math.max(0,(height*viewScale-viewport.clientHeight)*.5+10);
    dx=clamp(dx,-maxX,maxX);
    dy=clamp(dy,-maxY,maxY);
    strip.style.transition=animate&&!reduce.matches?'transform .32s cubic-bezier(.2,.76,.22,1)':'none';
    const scale = viewScale/printDensity();
    strip.style.transform='translate(-50%,-50%) translate('+dx+'px,'+dy+'px) scale('+scale+')';
    fit.textContent=Math.round(viewScale*100)+'%';
  }
  function zoom(target,event){
    if(target<=1) {seek(-1,event?.type!=='wheel');return;}
    const box=viewport.getBoundingClientRect();
    const x=event?event.clientX-box.left-box.width/2:0;
    const y=event?event.clientY-box.top-box.height/2:0;
    const next=clamp(target,1,4.8);
    dx=x-(x-dx)*next/viewScale;
    dy=y-(y-dy)*next/viewScale;
    viewScale=next;
    focusFold=-1;
    position(event?.type!=='wheel');
    labelFold();
  }
  fit.onclick=()=>seek(-1);
  bindArtPinch(viewport,origin=>{
    drag=null;
    const rect=viewport.getBoundingClientRect(), cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
    const scale=viewScale, x=(origin.x-cx-dx)/scale, y=(origin.y-cy-dy)/scale;
    return (factor,now)=>{
      viewScale=clamp(scale*factor,1,4.8);
      dx=now.x-cx-x*viewScale;
      dy=now.y-cy-y*viewScale;
      focusFold=-1;
      position(false);
      labelFold();
    };
  });
  get('[data-zoom="out"]').onclick=()=>zoom(viewScale/1.28);
  get('[data-zoom="in"]').onclick=()=>zoom(viewScale*1.28);
  viewport.addEventListener('wheel',e=>{
    if(e.ctrlKey)return;
    e.preventDefault();
    if(focusFold>=0 && !handheldView.matches) {
      const units=e.deltaMode===1?18:e.deltaMode===2?viewport.clientHeight:1;
      dy-=e.deltaY*units;
      position(false);
      return;
    }
    zoom(viewScale*Math.exp(-.0019*e.deltaY),e);
  },{passive:false});
  viewport.onpointerdown=e=>{
    if(e.button!==0 || !e.isPrimary)return;
    drag={x:e.clientX,y:e.clientY,dx,dy,touch:e.pointerType==='touch'};
    viewport.setPointerCapture(e.pointerId);
  };
  viewport.onpointermove=e=>{
    if(!drag || viewScale===1 || !e.isPrimary)return;
    dx=drag.dx+e.clientX-drag.x;
    dy=drag.dy+e.clientY-drag.y;
    position(false);
  };
  viewport.onpointerup=e=>{
    if(!drag || !e.isPrimary)return;
    const x=e.clientX-drag.x,y=e.clientY-drag.y,touch=drag.touch;
    drag=null;
    if(Math.hypot(x,y)<6 && (viewScale===1 || focusFold>=0) && !handheldView.matches) {
      const rect=strip.getBoundingClientRect();
      const index=Math.floor((e.clientX-rect.left)*4/rect.width);
      const onPaper=e.clientY>=rect.top && e.clientY<rect.bottom && index>=0 && index<4;
      seek(onPaper && index!==focusFold ? index : -1);
    } else if(Math.hypot(x,y)<6) zoom(viewScale===1?2:1,e);
    else if(viewScale===1 && Math.abs(x)>46 && Math.abs(x)>Math.abs(y))show(current+(x<0?1:-1));
    else if(touch && focusFold>=0 && Math.abs(x)>Math.abs(y) && Math.abs(x)>34)
      seek(clamp(focusFold-Math.sign(x),0,3));
    else if(touch && focusFold>=0 && Math.abs(x)>Math.abs(y))seek(focusFold);
    else if(Math.abs(x)>24){focusFold=-1;labelFold();}
  };
  viewport.onpointercancel=()=>{drag=null;};
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey)return;
    if(!reader.open && (!visible || document.querySelector('dialog[open]') ||
        e.target.closest('input,textarea,[role="slider"],[contenteditable=true],.music-wizard')))return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft') {
      e.preventDefault();
      show(current+(e.key==='ArrowRight'?1:-1));
    }
    if(reader.open && ['+','=','-','0'].includes(e.key)){
      e.preventDefault();
      zoom(e.key==='0'?1:e.key==='-'?viewScale/1.28:viewScale*1.28);
    }
  });
});
