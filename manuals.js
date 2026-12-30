prepareGalleryChapter(document.getElementById('manuals'), warm => {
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
  const stack = pick('.print-set');
  if (handheldView.matches) {
    // The first book and the carton need the identical original. Leave the
    // small print underneath until the large, transparent shaver is painted.
    const clearProof=e=>{
      if (e.target.matches('[data-model="S716"] .mp-photo img')) e.target.classList.add('printed');
    };
    stack.addEventListener('load',clearProof,true);
  }
  const languageEditions = {'zh-CN':'中文版',en:'英语版',ru:'俄语版',ko:'韩语版',fr:'法语版',de:'德语版'};
  const list = pick('.manual-list');
  const viewport = get('.manual-viewport');
  const strip = get('.manual-sheet');
  const chapters = get('.manual-chapters');
  const fit = get('[data-zoom="fit"]');
  let current = 0;
  const clamp = (n, lo=0, hi=1) => Math.min(hi, Math.max(lo,n));
  const locationLabel = item => item.language+' · '+item.topic;
  const shelf=pick('.print-shelf'), caption=pick('.print-copy'), read=pick('.manual-read');
  let mounted=false,visible=false,selected=0,held=null,swipe=false;
  const seen=new Set();
  function design(root,item) {
    root.style.setProperty('--press',item.color);
    root.style.setProperty('--wash',item.tint);
    root.dataset.model=item.model;
    root.lang=item.lang;
  }

  // Treat each face as a single piece of artwork, even on WebViews that
  // enforce a minimum font size. Never fit individual glyphs to thumbnails.
  function measure() {
    const w=Math.min(desk.clientWidth*.64,desk.clientHeight*.532);
    if (!w) return;
    const thumb=list.querySelector('.print-thumb');
    const thumbWidth=thumb && parseFloat(getComputedStyle(thumb).width);
    shelf.style.width=w+'px';
    shelf.style.height=w*1.6+'px';
    shelf.style.setProperty('--mp-scale',w/600);
    if(thumbWidth)list.style.setProperty('--mp-scale',thumbWidth/600);
  }
  // After a swipe a WebView may deliver pointerup but suppress click.
  // Consume that tap once and leave keyboard / switch clicks native.
  function onTap(button,act){
    let start,handled=-Infinity;
    button.onpointerdown=e=>{
      start=e.isPrimary && e.pointerType==='touch' ? [e.clientX,e.clientY] : null;
      handled=-Infinity;
    };
    button.onpointercancel=()=>{start=null};
    button.onpointerup=e=>{
      if(start && e.isPrimary && Math.hypot(e.clientX-start[0],e.clientY-start[1])<9){
        handled=performance.now();
        act();
      }
      start=null;
    };
    button.onclick=e=>{if((!e.detail && e.pointerType!=='touch') || performance.now()-handled>650)act()};
  }
  // Build the shell before the art. Give each full-size print plate its own
  // layout pass, front first. All faces use the very same markup as the reader.
  let covers=0,coverFrame=0,idle=0,deferrals=0,unprinted=[];
  // Keep the front plate ready across the seam. Interior photos can use
  // the connection after playback settles, or as soon as the book enters.
  const cinema=document.getElementById('ai-screening');
  let waitForFilm=warm && handheldView.matches && cinema?.hasAttribute('data-buffering-start');
  function printInside(){
    if (!waitForFilm) return;
    waitForFilm=false;
    window.removeEventListener('portfolio:screening-ready',printInside);
    const front=stack.querySelector('img[data-full-print]');
    if (front) {
      front.src=front.dataset.fullPrint;
      front.removeAttribute('data-full-print');
    }
    if (!coverFrame && !idle) queuePrint();
  }
  if (waitForFilm) {
    window.addEventListener('portfolio:screening-ready',printInside);
    whenChapterNear(stage,printInside,-.002);
  }
  function queuePrint(){
    coverFrame=requestAnimationFrame(()=>{
      coverFrame=0;
      if (unprinted.length || !window.requestIdleCallback || visible || !warm) return fillCovers();
      idle=requestIdleCallback(deadline=>{
        idle=0;
        if (!deadline.didTimeout && deadline.timeRemaining()<3 && deferrals++<2) return queuePrint();
        fillCovers();
      },{timeout:65});
    });
  }
  function fillCovers(){
    cancelAnimationFrame(coverFrame);
    if (idle) window.cancelIdleCallback?.(idle);
    idle=coverFrame=deferrals=0;
    // Entering the viewport can interrupt preprinting. Finish one plate per
    // display frame even then, rather than laying out twelve at touch release.
    // On a direct jump to packaging, the previous book can still be
    // printing when the next gesture begins. Yield until that turn lands.
    if (!visible && !unprinted.length && movingOnPhone(performance.now())) return queuePrint();
    const face=unprinted.shift();
    if (face) {
      const plate=panel(face.item,face.index);
      face.surface.innerHTML=waitForFilm && face.index===0
        ? plate.replace('src="assets/manuals/S716-front.webp"',
            'src="assets/manuals/small-S716-front.webp" data-full-print="assets/manuals/S716-front.webp"')
        : plate;
      face.surface.parentElement.style.visibility='';
      if (!unprinted.length && visible && !seen.has(current)) present();
    } else if (covers<catalog.length) {
      const cover=panel(catalog[covers],0);
      // These are the same press photos sized for a small filmstrip. Only
      // the selected book and its reader need the full, zoomable original.
      list.children[covers].firstElementChild.innerHTML=handheldView.matches
        ? cover.replace(/src="assets\/manuals\/([\w-]+)\.(?:jpg|webp)"/,
            'fetchpriority="low" src="assets/manuals/small-$1.webp"')
        : cover;
      covers++;
    }
    if (!waitForFilm && (unprinted.length || covers<catalog.length)) queuePrint();
  }
  function mount(){
    if(mounted)return;
    mounted=true;
    for(const [i,item] of catalog.entries()){
      const b=document.createElement('button');
      b.type='button';
      b.setAttribute('aria-label',item.name+' · '+item.language);
      b.innerHTML='<span class="print-thumb" aria-hidden="true"></span>';
      design(b.firstElementChild,item);
      onTap(b,()=>show(i));
      list.append(b);
    }
    displayBook(true);
    // The cover is the only exposed page at the start of the fan.
    for (const face of unprinted) face.surface.parentElement.style.visibility='hidden';
    fillCovers();
    if ('ResizeObserver' in window){
      const ro=new ResizeObserver(measure);
      ro.observe(desk);
      ro.observe(list.querySelector('.print-thumb'));
    } else {
      measure();
      window.addEventListener('resize',measure);
    }
  }
  function selectPage(k) {
    selected=k;
    const leaves=stack.children;
    for(let i=0;i<leaves.length;i++){
      const distance=(i+4-k)%4;
      leaves[i].dataset.place=['front','right','rear','left'][distance];
    }
    read.querySelector('span').textContent=k?'继续阅读':'翻阅内页';
    read.setAttribute('aria-label',read.textContent.trim()+'，'+catalog[current].summary);
    desk.setAttribute('aria-label','查看'+catalog[current].name+'，'+(k?catalog[current].tabs[k-1]:'封面')+'。左右滑动切换作品');
  }
  function displayBook(stagePrint=false){
    const item=catalog[current];
    design(stack,item);
    pick('.manual-number').textContent=serial(current+1);
    pick('.manual-total').textContent=serial(catalog.length);
    pick('.print-code').textContent=item.edition || item.model;
    pick('.print-lang').textContent=languageEditions[item.lang] || item.language+'版';
    pick('#manual-name').textContent=item.name;
    Array.from(list.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===current)));
    unprinted=[];
    stack.innerHTML=[0,1,2,3].map(i=>'<span class="print-page"><span class="print-surface">'+(stagePrint?'':panel(item,i))+'</span></span>').join('');
    if (stagePrint) unprinted=[0,1,3,2].map(index=>({
      item,index,surface:stack.children[index].firstElementChild
    }));
    selectPage(0);
  }

  // Only transform the sheets during a turn. The resting artwork has no
  // render loop, and hidden chapters release their temporary animation layers.
  let moves=[];
  function stopTurns(){
    moves.forEach(a=>a.cancel());
    moves=[];
    for (const old of shelf.querySelectorAll('.print-outgoing'))old.remove();
  }
  function present(dir=0){
    stopTurns();
    if(!visible || reader.open)return;
    const first=!seen.has(current);
    seen.add(current);
    if(reduce.matches||!stack.animate)return;
    const ease='cubic-bezier(.19,.78,.22,1)';
    const play=(element,frames,duration,delay=0)=>moves.push(element.animate(frames,{duration,delay,easing:ease,fill:'backwards'}));
    play(stack,[{transform:'translate3d('+dir*24+'%,4%,0) rotate('+(dir*4-1)+'deg)',opacity:dir?0:.25},{transform:'none',opacity:1}],dir?380:580);
    if(first) {
      for(const leaf of stack.children)if(leaf.dataset.place!=='front')
        play(leaf,[{transform:'rotate(-1deg) scale(.96)'}, {}],dir?490:720,dir?50:100);
    }
    if(dir)play(caption,[{opacity:.32,transform:'translateX('+dir*9+'px)'},{opacity:1,transform:'none'}],310);
  }
  function show(n,dir=n>current?1:-1){
    const target=(n+catalog.length)%catalog.length;
    if(!mounted)return;
    if(current===target) {
      if(!reader.open && selected)selectPage(0);
      return;
    }
    const previous=visible && !reader.open && !reduce.matches && stack.animate ? stack.cloneNode(false) : null;
    if(previous){
      previous.append(...Array.from(stack.children));
      shelf.prepend(previous);
    }
    current=target;
    displayBook();
    present(dir);
    if(previous){
      previous.classList.add('print-outgoing');
      const leave=previous.animate([{opacity:1},{transform:'translateX('+(-dir*28)+'%) rotate('+(-dir*6)+'deg) scale(.94)',opacity:0}],
        {duration:265,easing:'cubic-bezier(.28,.55,.21,1)'});
      leave.onfinish=leave.oncancel=()=>previous.remove();
      moves.push(leave);
    }
    if(reader.open)showReader(0);
  }
  const viewing=new IntersectionObserver(entries=>{
    const e=entries[entries.length-1];
    if(!visible&&e.intersectionRatio>=.14) {
      visible=true;
      printInside();
      mount();
      if (unprinted.length) fillCovers();
      else if (!seen.has(current)) present();
    }else if(visible && e.intersectionRatio<.1){
      visible=false;
      stopTurns();
      release();
    }
  },{threshold:[0,.1,.14]});
  viewing.observe(stage);
  mount();
  document.querySelectorAll('#manuals [data-step], #manual-reader [data-step]').forEach(button=>{
    const dir=Number(button.dataset.step);
    onTap(button,()=>show(current+dir,dir));
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTurns()});
  reduce.addEventListener('change',stopTurns);
  desk.onpointerdown=e=>{
    if(e.button!==0 || !e.isPrimary)return;
    held={x:e.clientX,y:e.clientY};
    swipe=false;
    desk.setPointerCapture(e.pointerId);
  };
  desk.onpointermove=e=>{
    if(!held || !e.isPrimary)return;
    const x=e.clientX-held.x,y=e.clientY-held.y;
    if(Math.abs(x)>9 && Math.abs(x)>Math.abs(y))swipe=true;
    if(swipe && !reduce.matches){
      stopTurns();
      shelf.style.transform='translateX('+clamp(x*.32,-52,52)+'px) rotate('+clamp(x*.035,-6,6)+'deg)';
    }
  };
  function release(){
    held=null;
    shelf.style.removeProperty('transform');
  }
  desk.onpointerup=e=>{
    if(!held || !e.isPrimary)return;
    const x=e.clientX-held.x,y=e.clientY-held.y;
    release();
    if(Math.abs(x)>34 && Math.abs(x)>Math.abs(y)) {
      swipe=true;
      show(current-Math.sign(x));
    }else if(Math.hypot(x,y)>9) swipe=true;
    else if(!swipe && e.pointerType==='touch') open(selected);
  };
  desk.onpointercancel=()=>{release();swipe=true;};
  desk.onclick=e=>{if(!swipe || !e.detail)open(selected);swipe=false;};
  onTap(read,()=>open(selected || 1));
  window.addEventListener('keydown',e=>{
    if(!visible||e.defaultPrevented||e.ctrlKey||e.altKey||e.metaKey||document.querySelector('dialog[open]')||
       e.target.closest('input,textarea,[role="slider"],[contenteditable=true],.music-wizard'))return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();show(current+(e.key==='ArrowRight'?1:-1));
    }
  });


  // The reader keeps a full viewport per leaf. Only the paper itself scales,
  // so panning a magnified page can never uncover part of its neighbour.
  const prevNext=get('.manual-prevnext');
  const bookletNumber=document.createElement('span');
  bookletNumber.className='manual-book-count';
  prevNext.firstElementChild.after(bookletNumber);
  const zoomOut=get('[data-zoom="out"]'), zoomIn=get('[data-zoom="in"]');
  fit.title='还原本页';
  fit.setAttribute('aria-label',fit.title);
  viewport.setAttribute('aria-label','左右滑动翻页，双击或双指缩放');
  viewport.setAttribute('role','group');
  const camera={z:1,x:0,y:0,w:0,h:0,width:0,height:0};
  let readingPage=0, readingFace, moving=null, lastTap=null;
  const readerTransition='transform 300ms cubic-bezier(.2,.74,.22,1)';
  const maxZoom=4;
  function open(page=0) {
    if(reader.open || !mounted)return;
    stopTurns();
    reader.showModal();
    showReader(page);
  }
  onTap(get('.manual-close'),()=>reader.close());
  reader.addEventListener('close',()=>{
    if (reader.open) return;
    moving=lastTap=readingFace=null;
    strip.replaceChildren();
    chapters.replaceChildren();
  });
  function showReader(page=0) {
    const item=catalog[current];
    const labels=['封面', ...item.tabs];
    get('#manual-reader-title').textContent=item.name;
    get('.manual-reader-brief').textContent=item.text;
    get('.manual-reader-head small').textContent=(item.edition || item.model)+'　'+locationLabel(item);
    bookletNumber.innerHTML='<b>'+serial(current+1)+'</b> / '+serial(catalog.length);
    bookletNumber.setAttribute('aria-label','第'+(current+1)+'本，共'+catalog.length+'本');
    design(strip,item);
    strip.innerHTML=labels.map((label,i)=>
      '<div class="manual-leaf"><div class="manual-flat">'+panel(item,i)+'</div></div>'
    ).join('');
    chapters.replaceChildren();
    labels.forEach((label,i)=>{
      const tab=document.createElement('button');
      tab.type='button';
      tab.textContent=label;
      onTap(tab,()=>turnTo(i));
      chapters.append(tab);
    });
    readingFace=null;
    measureReader();
    turnTo(Number.isInteger(page) ? page : 0,false);
  }
  function measureReader(){
    if(!reader.open)return;
    const w=viewport.clientWidth, h=viewport.clientHeight;
    if(!w || !h || w===camera.w && h===camera.h)return;
    const width=Math.min(w-16,(h-8)*.625);
    const ratio=camera.width ? width/camera.width : 1;
    Object.assign(camera,{w,h,width,height:width*1.6,x:camera.x*ratio,y:camera.y*ratio});
    strip.style.setProperty('--page-width',width+'px');
    strip.style.setProperty('--page-height',camera.height+'px');
    strip.style.setProperty('--mp-scale',width/600);
    moving=lastTap=null;
    if(readingFace) { slide(); framePage(); }
  }
  if ('ResizeObserver' in window) new ResizeObserver(measureReader).observe(viewport);
  else window.addEventListener('resize',measureReader);
  function slide(offset=0,animate=false){
    strip.style.transition=animate && !reduce.matches ? readerTransition : 'none';
    strip.style.transform='translateX('+(-readingPage*camera.w+offset)+'px)';
  }
  function turnTo(page,animate=true){
    if (!reader.open || !strip.children.length) return;
    const next=clamp(page,0,strip.children.length-1);
    const prev=readingFace;
    readingPage=next;
    readingFace=strip.children[next].firstElementChild;
    if(prev && prev!==readingFace)prev.style.removeProperty('transform');
    moving=lastTap=null;
    Array.from(chapters.children).forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(i===next));
      strip.children[i].setAttribute('aria-hidden',String(i!==next));
    });
    if (selected!==next) selectPage(next);
    slide(0,animate);
    Object.assign(camera,{z:1,x:0,y:0});
    framePage(animate && prev===readingFace);
  }
  function framePage(animate=false){
    const c=camera;
    // The 100% label and the swipe threshold must agree after a pinch.
    if(c.z<1.005)c.z=1;
    const maxX=Math.max(0,(c.width*c.z-c.w)/2+8);
    const maxY=Math.max(0,(c.height*c.z-c.h)/2+4);
    c.x=clamp(c.x,-maxX,maxX);
    c.y=clamp(c.y,-maxY,maxY);
    readingFace.style.transition=animate && !reduce.matches ? readerTransition : 'none';
    readingFace.style.transform='translate('+c.x+'px,'+c.y+'px) scale('+c.z+')';
    const percent=Math.round(c.z*100)+'%';
    if(fit.textContent!==percent)fit.textContent=percent;
    zoomOut.disabled=c.z<=1;
    zoomIn.disabled=c.z>=maxZoom;
  }
  function zoomTo(target,event,animate=true){
    const rect=viewport.getBoundingClientRect();
    const x=event ? event.clientX-rect.left-rect.width/2 : 0;
    const y=event ? event.clientY-rect.top-rect.height/2 : 0;
    const z=clamp(target,1,maxZoom);
    camera.x=x-(x-camera.x)*z/camera.z;
    camera.y=y-(y-camera.y)*z/camera.z;
    camera.z=z;
    framePage(animate);
  }
  onTap(fit,()=>zoomTo(1));
  onTap(zoomOut,()=>zoomTo(camera.z/1.4));
  onTap(zoomIn,()=>zoomTo(camera.z*1.4));
  viewport.addEventListener('wheel',e=>{
    if(e.ctrlKey)return;
    e.preventDefault();
    zoomTo(camera.z*Math.exp(-.002*e.deltaY),e,false);
  },{passive:false});
  bindArtPinch(viewport,origin=>{
    moving=lastTap=null;
    slide();
    const face=readingFace;
    const rect=viewport.getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
    const z=camera.z, x=(origin.x-cx-camera.x)/z, y=(origin.y-cy-camera.y)/z;
    return (factor,now)=>{
      if(!reader.open || readingFace!==face)return;
      camera.z=clamp(z*factor,1,maxZoom);
      camera.x=now.x-cx-x*camera.z;
      camera.y=now.y-cy-y*camera.z;
      framePage();
    };
  });
  viewport.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return;
    moving={id:e.pointerId,x:e.clientX,y:e.clientY,startX:camera.x,startY:camera.y,time:e.timeStamp};
    viewport.setPointerCapture(e.pointerId);
  };
  viewport.onpointermove=e=>{
    if(moving?.id!==e.pointerId)return;
    const x=e.clientX-moving.x,y=e.clientY-moving.y;
    if(camera.z>1) {
      camera.x=moving.startX+x;
      camera.y=moving.startY+y;
      framePage();
    } else {
      const end=readingPage===0 && x>0 || readingPage===strip.children.length-1 && x<0;
      slide(end ? x*.18 : x);
    }
  };
  viewport.onpointerup=e=>{
    if(moving?.id!==e.pointerId)return;
    const x=e.clientX-moving.x,y=e.clientY-moving.y,dt=e.timeStamp-moving.time;
    moving=null;
    if(Math.hypot(x,y)<7 && dt<350) {
      slide(0,true);
      if(lastTap && e.timeStamp-lastTap.time<320 && Math.hypot(lastTap.x-e.clientX,lastTap.y-e.clientY)<26){
        zoomTo(camera.z===1?2.1:1,e);
        lastTap=null;
      }else lastTap={x:e.clientX,y:e.clientY,time:e.timeStamp};
      return;
    }
    lastTap=null;
    if(camera.z>1)return;
    const threshold=dt<200 ? 28 : Math.min(66,camera.w*.16);
    if(Math.abs(x)>threshold && Math.abs(x)>Math.abs(y))turnTo(readingPage-Math.sign(x));
    else slide(0,true);
  };
  viewport.onpointercancel=viewport.onlostpointercapture=e=>{
    if(moving?.id!==e.pointerId)return;
    moving=lastTap=null;
    slide(0,true);
  };
  reader.addEventListener('keydown',e=>{
    if(!reader.open || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey)return;
    if(e.key==='ArrowRight' || e.key==='ArrowLeft')turnTo(readingPage+(e.key==='ArrowRight'?1:-1));
    else if(e.key==='Home' || e.key==='End')turnTo(e.key==='Home'?0:strip.children.length-1);
    else if(['+','=','-','0'].includes(e.key))zoomTo(e.key==='0'?1:e.key==='-'?camera.z/1.4:camera.z*1.4);
    else return;
    e.preventDefault();
  });
});
