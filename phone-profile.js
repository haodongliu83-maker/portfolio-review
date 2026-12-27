// Work in the desktop mineral's coordinates. Turn the complete optical plane
// for portrait screens so the smoke and reflected light meet the same cut.
(() => {
  const section=document.getElementById('overview');
  const panel=section?.querySelector('.overview-copy');
  const mineral=document.getElementById('overview-material');
  if(!panel || !mineral) return;
  const root=document.documentElement;
  const compact=matchMedia('(max-width:700px), (max-height:500px) and (pointer:coarse)');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const slow=navigator.hardwareConcurrency<=4 || navigator.deviceMemory<=4;
  const field=document.createElement('div');
  const gem=document.createElement('div');
  field.className='profile-field';
  field.setAttribute('aria-hidden','true');
  gem.className='profile-mineral';
  field.append(gem);
  let stone,flow,frame=0,measure=0,previous=0,time=0,revision=-1,rim;
  let loading=false,image,ready=false,awake=false;
  const lamps=[];
  function halo(rgb) {
    const sprite=document.createElement('canvas');
    sprite.width=sprite.height=96;
    const ctx=sprite.getContext('2d');
    const gradient=ctx.createRadialGradient(48,48,0,48,48,48);
    gradient.addColorStop(0,'#fff');
    gradient.addColorStop(.045,'rgba('+rgb+',.93)');
    gradient.addColorStop(.22,'rgba('+rgb+',.48)');
    gradient.addColorStop(.58,'rgba('+rgb+',.13)');
    gradient.addColorStop(1,'rgba('+rgb+',0)');
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,96,96);
    return sprite;
  }
  // Add the contact reflections to the existing animated dust surface.
  // Its outline and three soft light sprites are cached across frames.
  function reflect(ctx,w,h) {
    const {contour}=stone;
    const half=h/2;
    if(revision!==contour.revision) {
      revision=contour.revision;
      if(window.Path2D) {
        rim=new Path2D();
        for(let i=0;i<512;i++) {
          const a=Math.PI*i/256;
          const r=half*contour.distance(a)-1;
          rim.lineTo(Math.cos(a)*r,Math.sin(a)*r);
        }
        rim.closePath();
      }
    }
    ctx.save();
    ctx.translate(w/2,h/2);
    ctx.globalCompositeOperation='lighter';
    const angle=time*.43-1.7;
    if(rim) {
      const x=w*.55*Math.cos(angle),y=h*.55*Math.sin(angle);
      const light=ctx.createLinearGradient(-x,-y,x,y);
      light.addColorStop(0,'#ffbf77ee');
      light.addColorStop(.28,'#aaa1ff12');
      light.addColorStop(.53,'#9bdeff98');
      light.addColorStop(.68,'#a987ff24');
      light.addColorStop(.95,'#f7feffff');
      ctx.strokeStyle=light;
      ctx.lineJoin='round';
      ctx.lineWidth=h*.023; ctx.globalAlpha=.16; ctx.stroke(rim);
      ctx.lineWidth=Math.max(.9,h*.0045); ctx.globalAlpha=.85; ctx.stroke(rim);
    }
    const shine=(a,k,brightness,diameter) => {
      const r=half*contour.distance(a)-h*.02;
      const size=diameter*h;
      ctx.globalAlpha=Math.min(1,brightness);
      ctx.drawImage(lamps[k],Math.cos(a)*r-size/2,Math.sin(a)*r-size/2,size,size);
    };
    shine(angle,0,.96,.38);
    shine(angle+Math.PI+.14*Math.sin(time),1,.86,.42);
    shine(4.2-time*.34,2,.78,.31);
    for(const inlet of flow?.ports || []) {
      if(inlet.strength>.08) shine(inlet.angle,inlet.color[0]>.8?1:0,inlet.strength*.65,.29);
    }
    ctx.restore();
  }

  let fitWidth=0,fitHeight=0,fitStone;
  function fit() {
    measure=0;
    if(!compact.matches || !field.isConnected) return;
    const w=panel.clientWidth,h=panel.clientHeight;
    if(!w || !h) return;
    const turn=h>w;
    const width=turn?h:w,height=turn?w:h;
    const fw=Math.max(w+32,section.clientWidth*1.06);
    const fh=Math.max(h+48,section.clientHeight*1.16);
    const fieldWidth=Math.round(turn?fh:fw),fieldHeight=Math.round(turn?fw:fh);
    // The panel and section share one ResizeObserver. A font swap or a
    // return gesture can report the same box again after the first paint.
    if(fitWidth===w && fitHeight===h && fitStone===stone &&
        field.style.width===fieldWidth+'px' && field.style.height===fieldHeight+'px')return;
    fitWidth=w;fitHeight=h;fitStone=stone;
    field.style.width=fieldWidth+'px';
    field.style.height=fieldHeight+'px';
    field.style.setProperty('--portrait-turn',turn?'90deg':'0deg');
    gem.style.width=width+'px';
    gem.style.height=height+'px';
    if(stone) {
      revision=-1;
      stone.contour.resize(width,height);
      stone.dust?.resize(time);
      flow?.resize(slow ? .78 : 1);
      if(awake && reduced.matches) paint();
    }
  }
  function queueFit() {
    if(!measure && field.isConnected) measure=requestAnimationFrame(fit);
  }
  const observer=window.ResizeObserver && new ResizeObserver(queueFit);
  function prepare() {
    if(loading || image || root.hasAttribute('data-defer-profile')) return;
    loading=true;
    const art=new Image();
    art.decoding='async';
    art.fetchPriority='low';
    art.onload=()=>{
      image=art;
      loading=false;
      field.style.setProperty('--mineral-map','url("'+art.src+'")');
      sync();
    };
    art.onerror=()=>{
      if(!art.src.includes('?retry=')) art.src=mineral.href+'?retry=1';
      else loading=false;
    };
    art.src=mineral.href;
  }
  function paint() {
    const p=reduced.matches?1:Math.min(1,.095+time/2.7);
    flow?.draw(reduced.matches?0:time,p,0,1,reduced.matches?1:Math.min(1,time/1.8));
    stone?.dust?.draw(time,reflect);
    if(qqPhone() && root.hasAttribute('data-qq-scene')){
      const layers=field.querySelectorAll('.overview-stardust canvas,canvas.overview-inflow');
      if(layers.length===3)section.dispatchEvent(new CustomEvent('portfolio:lights',{detail:layers}));
    }
  }
  function makeFlow(contour) {
    const local=()=>window.createOverviewInflow(field,gem,contour,()=>{
      if(awake)sync();
      else warm();
    });
    if(qqPhone() || !window.Worker || !window.OffscreenCanvas || !HTMLCanvasElement.prototype.transferControlToOffscreen)
      return local();
    const canvas=document.createElement('canvas');
    canvas.className='overview-inflow';
    canvas.setAttribute('aria-hidden','true');
    let worker,waiting=true,busy=false,latest,size,disposed=false,timer;
    const fallback=()=>{
      if(disposed)return;
      bridge.destroy();
      if(!compact.matches || !field.isConnected)return;
      flow=local();
      flow.resize(slow ? .78 : 1);
    };
    // While a frame is rendering, coalesce requests into one clock value.
    // A late worker can resume at the latest time, never replay old gestures.
    function send(){
      if(disposed || waiting || busy || !size || !latest)return;
      busy=true;
      worker.postMessage({frame:latest});
      latest=null;
    }
    const bridge={
      ports:[],
      resize(quality){
        const samples=new Float32Array(512);
        for(let i=0;i<samples.length;i++)samples[i]=contour.distance(i*Math.PI/256);
        size={w:field.clientWidth,h:field.clientHeight,diameter:gem.clientHeight,
          quality,maximum:contour.maximum,revision:contour.revision,samples};
        if(!waiting)worker.postMessage({size});
      },
      draw(...args){latest=args;send()},
      destroy(){disposed=true;clearTimeout(timer);worker?.terminate();canvas.remove()}
    };
    try{
      const output=canvas.transferControlToOffscreen();
      worker=new Worker('overview-inflow.js?v=60bd57f62dd4');
      worker.onerror=fallback;
      worker.onmessage=({data})=>{
        if(disposed)return;
        if(data.fallback){fallback();return;}
        if(data.ready){
          waiting=false;
          if(size)worker.postMessage({size});
        }
        if(data.ports){
          clearTimeout(timer);
          bridge.ports=data.ports;
          busy=false;
        }
        send();
      };
      field.append(canvas);
      worker.postMessage({canvas:output},[output]);
      timer=setTimeout(fallback,9000);
      return bridge;
    }catch{
      bridge.destroy();
      return local();
    }
  }
  function mount() {
    if(ready) return;
    ready=true;
    try {
      stone=window.createPhoneMineral(gem,image);
      if(!stone) return;
      if(!lamps.length) lamps.push(halo('116,216,255'),halo('255,181,113'),halo('210,160,255'));
      fit();
      flow=makeFlow(stone.contour);
      flow.resize(slow ? .78 : 1);
    } catch {
      // Keep the CSS-lit mineral on restricted canvas surfaces.
    }
  }
  // Prepare the contour and first smoke mesh while the cover is idle.
  // There is no running animation below the fold.
  let queued=false,rewind=0;
  function warm(){
    if((qqPhone()&&!root.hasAttribute('data-qq-glass')) || queued || awake || !field.isConnected || document.hidden ||
        root.hasAttribute('data-portfolio-loading') || root.classList.contains('phone-covered'))return;
    queued=true;
    const once=()=>{
      queued=false;
      if(awake || document.hidden || !compact.matches || !field.isConnected ||
          root.classList.contains('phone-covered') || scrollY>innerHeight)return;
      if(typeof movingOnPhone==='function' && movingOnPhone(performance.now())){
        setTimeout(warm,160);
        return;
      }
      mount();
      paint();
    };
    if(window.requestIdleCallback)requestIdleCallback(once,{timeout:550});
    else setTimeout(once,100);
  }
  function tick(now) {
    frame=0;
    if(!awake) return;
    // The CSS-lit mineral and lettering are already in place. On QQ wait
    // until a real stop here before allocating smoke and particle surfaces.
    if(qqPhone() && !root.hasAttribute('data-qq-scene') && movingOnPhone(now)){
      previous=0;
      frame=requestAnimationFrame(tick);
      return;
    }
    mount();
    if(!stone) return;
    // Interpolate the same ribbons during the gesture and after release.
    if(!previous || now-previous>=(slow?39:32)) {
      if(previous)time+=Math.min(.1,(now-previous)/1000);
      previous=now;
      paint();
    }
    if(!reduced.matches) frame=requestAnimationFrame(tick);
  }
  function sync() {
    const active=compact.matches;
    if(active && !image && !loading) prepare();
    if(active && image && !field.isConnected) {
      panel.prepend(field);
      section.classList.add('profile-mounted');
      fit();
      observer?.observe(panel);
      observer?.observe(section);
    }
    const arrived=section.classList.contains('phone-arrived');
    awake=active && !!image && arrived && !document.hidden &&
      !root.hasAttribute('data-portfolio-loading') && !root.classList.contains('phone-covered');
    // Retain both interpolated smoke meshes for a quick reversal. Rebuild
    // their entrance pose offscreen, not at the next swipe's first frame.
    if(arrived || !active || qqPhone()){
      clearTimeout(rewind);
      rewind=0;
    }else if(time && !rewind){
      rewind=setTimeout(()=>{
        rewind=0;
        if(section.classList.contains('phone-arrived'))return;
        time=0;
        warm();
      },1600);
    }
    if(!awake) {
      previous=0;
      cancelAnimationFrame(frame);
      frame=0;
      if(!ready)warm();
    } else if(!frame) {
      previous=0;
      frame=requestAnimationFrame(tick);
    }
    if(!active && field.isConnected) {
      observer?.disconnect();
      flow?.destroy();
      stone?.dust?.destroy();
      stone=flow=null;
      time=fitWidth=fitHeight=0;
      fitStone=null;
      ready=false;
      field.remove();
      section.classList.remove('profile-mounted');
    }
  }
  const state=new MutationObserver(sync);
  state.observe(section,{attributes:true,attributeFilter:['class']});
  state.observe(root,{attributes:true,attributeFilter:['class','data-defer-profile','data-portfolio-loading','data-qq-glass']});
  for(const query of [compact,reduced]) {
    if(query.addEventListener) query.addEventListener('change',sync);
    else query.addListener(sync);
  }
  if(!observer) window.addEventListener('resize',queueFit,{passive:true});
  window.addEventListener('online',sync);
  window.addEventListener('pageshow',sync);
  document.addEventListener('visibilitychange',sync);
  sync();
})();
