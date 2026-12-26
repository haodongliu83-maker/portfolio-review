// Each link still goes through the original chapter router. Only the phone
// view lends those links to the wheel, and returns them on a wide display.
(() => {
  const nav=document.querySelector('.portfolio-nav');
  const bar=nav.closest('.portfolio-header');
  const links=Array.from(nav.querySelectorAll('a'));
  const names=links.map(a=>a.textContent.trim());
  const slot=document.createElement('div');
  slot.className='rail-window';
  const art=document.createElement('div');
  art.className='rail-thread';
  art.setAttribute('aria-hidden','true');
  art.innerHTML=`<canvas></canvas><svg viewBox="0 0 24 64" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="folio-inlay" x1="0" y1="0" x2="1" y2="1">
        <stop stop-color="#fff"/><stop offset=".5" stop-color="currentColor"/><stop offset="1" stop-color="#7974d7"/>
      </linearGradient>
    </defs>
    <path d="M12 1 10.5 6 12 10l1.5-4ZM12 54l-1.5 4L12 63l1.5-5Z" fill="currentColor"/>
    <path d="M12 13Q10 26 2 32q8 6 10 19 2-13 10-19-8-6-10-19Z" fill="#101935" stroke="currentColor" stroke-width="1.1"/>
    <path d="m12 19 6.5 13-6.5 13-6.5-13Z" fill="url(#folio-inlay)"/>
    <path d="m12 19 1.7 11 4.8 2H12Z" fill="#fff" opacity=".9"/>
    <path d="M5.5 32H12v13Z" fill="#817ad9" opacity=".62"/>
    <path d="M12 23q.7 8.3 5.4 9-4.7.7-5.4 9-.7-8.3-5.4-9 4.7-.7 5.4-9Z" fill="#fff"/>
  </svg>`;
  const main=document.getElementById('portfolio-main');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  // Each wisp has a different phase, speed and wavelength. Reuse the
  // sampled paths for both the illuminated edges and the translucent veil.
  function startMist(){
    const canvas=art.querySelector('canvas');
    const ctx=canvas.getContext('2d');
    if(!ctx)return ()=>{};
    const rand=Math.random, sin=Math.sin;
    const phases=Array.from({length:5},()=>rand()*6.28);
    const palette=['#37edff','#496aff','#a460ff','#ff81d2','#9573ff','#43beff'];
    const sparks=Array.from({length:7},(_,i)=>[(i+rand()*.65)/7,.055+rand()*.048,rand()*6.28]);
    let frame=0,h=0,prev=0,t=rand()*13;
    let center,left,right;
    function draw(){
      const count=center.length-1, dy=h/count;
      ctx.clearRect(0,0,24,h);
      const cycle=h*1.3,top=-(t*.125%1)*cycle;
      const hue=ctx.createLinearGradient(0,top,0,top+2*cycle);
      for(let i=0;i<=12;i++)hue.addColorStop(i/12,palette[i%6]);
      ctx.globalCompositeOperation='lighter';
      for(let j=0;j<=count;j++){
        const y=dy*j, pinch=Math.min(1,Math.abs(y-h/2)/38);
        const a=sin(y*.021+t*.87+phases[0]),b=sin(y*.039+t*1.46+phases[1]);
        const c=sin(y*.065+t*1.96+phases[2]);
        const swirl=sin(y*.014-t*.64+phases[3]), twist=sin(y*.047+t*1.39+phases[4]+swirl);
        center[j]=12+pinch*(2.25*a+1.14*b+.64*c+.84*swirl);
        const curl=sin(y*.084+t*2.55+twist*1.4+phases[2]);
        left[j]=pinch*(4.5*twist+2*swirl+1.3*c*twist);
        right[j]=pinch*(3.3*swirl-2.7*b+1.9*curl);
      }
      function filament(side,k,width,alpha,color=hue){
        ctx.beginPath();
        for(let j=0;j<=count;j++)ctx.lineTo(center[j]+k*side[j],j*dy);
        ctx.strokeStyle=color;ctx.lineWidth=width;ctx.globalAlpha=alpha;ctx.stroke();
      }
      filament(left,0,14,.05);
      filament(left,0,8,.10);
      filament(left,0,4,.2);
      for(const side of [left,right]){
        for(let i=1;i<=7;i++)filament(side,i/7,1.45,.063);
        filament(side,1,.67,.8);
        filament(side,.8,.42,.45);
      }
      ctx.globalCompositeOperation='source-over';
      filament(left,0,1.3,.9);
      filament(left,0,.65,.75,'#d8f9ff');
      ctx.globalCompositeOperation='lighter';
      for(const [seed,speed,phase] of sparks){
        const f=1-((seed+speed*t)%1), idx=f*count, j=Math.floor(idx);
        const x=center[j]+(center[Math.min(j+1,count)]-center[j])*(idx-j);
        const y=f*h, pulse=.5+.5*sin(t*2.3+phase);
        ctx.globalAlpha=.46+.52*pulse;
        const glow=ctx.createRadialGradient(x,y,0,x,y,5);
        glow.addColorStop(0,'#fff');glow.addColorStop(.17,'#d4edffbf');glow.addColorStop(1,'#8ab8ff00');
        ctx.fillStyle=glow;ctx.fillRect(x-5,y-5,10,10);
        ctx.beginPath();ctx.moveTo(x,y-4-3*pulse);ctx.lineTo(x+.95,y);
        ctx.lineTo(x,y+3);ctx.lineTo(x-.95,y);ctx.fillStyle='#fff';ctx.fill();
      }
    }
    function run(now){
      if(document.hidden||!h)return;
      if(now-prev>=30||!prev){
        t+=Math.min(65,now-prev)*.001;prev=now;draw();
      }
      if(!reduced.matches)frame=requestAnimationFrame(run);
    }
    function fit(){
      cancelAnimationFrame(frame);
      h=art.clientHeight;
      if(!h||document.hidden)return;
      const dpr=Math.min(2.5,window.devicePixelRatio||1);
      canvas.width=Math.round(24*dpr);canvas.height=Math.round(h*dpr);
      ctx.setTransform(canvas.width/24,0,0,canvas.height/h,0,0);
      const n=Math.ceil(h/4)+1;
      center=new Float32Array(n);left=new Float32Array(n);right=new Float32Array(n);
      prev=0;run(performance.now());art.classList.add('has-mist');
    }
    // Coalesce toolbar and rotation resizes. Size the canvas after layout,
    // without writing intrinsic dimensions in a ResizeObserver callback.
    function refit(){
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(fit);
    }
    const visible=new MutationObserver(refit);
    visible.observe(main,{attributes:true,attributeFilter:['hidden']});
    window.addEventListener('resize',refit,{passive:true});
    document.addEventListener('visibilitychange',refit);
    refit();
    reduced.addEventListener('change',fit);
    return ()=>{
      cancelAnimationFrame(frame);visible.disconnect();
      window.removeEventListener('resize',refit);
      document.removeEventListener('visibilitychange',refit);
      reduced.removeEventListener('change',fit);
      art.classList.remove('has-mist');
    };
  }
  let enabled=false,press=null,selection=-1,blockClick=0,stopMist;
  const clamp=v=>Math.min(links.length-1,Math.max(0,v));
  const chapters=Array.from(main.querySelectorAll('#home,#overview,#work,#render-stage,#ai-screening,#manuals,#packaging,#portfolio-end'));
  const work=document.getElementById('work');
  let stops,frame=0,lastTime=0,displayed=0,lead=0;
  const emphasis=[];
  function position(index) {
    displayed=index;
    nav.style.transform='translate3d(0,'+(-index*100)+'%,0)';
    const next=Math.round(index);
    links.forEach((a,i)=>{
      // Only the two titles trading places change scale and brightness.
      const offset=Math.max(-1,Math.min(1,index-i));
      if(emphasis[i]!==offset){
        emphasis[i]=offset;
        const d=Math.abs(offset),focus=1-d*d*(3-2*d);
        // Place the mask edge between glyphs for odd-length titles too.
        const shift=a.childElementCount===3?Math.sign(offset)*(1-focus)*.49:0;
        a.style.opacity=(.9+.1*focus).toFixed(3);
        a.style.transform=d===0?'none':'translateY('+shift.toFixed(3)+'em) scale('+(.86+.14*focus).toFixed(4)+')';
      }
      if(next!==selection){
        a.toggleAttribute('data-lit',i===next);
        a.tabIndex=i===next?0:-1;
      }
    });
    selection=next;
  }
  // Use the real page boundaries. A long page remains selected while the
  // visitor reads its middle. Only the final viewport rolls the title.
  function progress(){
    if(!work.hasAttribute('data-render-sequence')||reduced.matches)
      return Math.max(0,links.findIndex(a=>a.hasAttribute('aria-current')));
    const y=window.scrollY;
    if(!stops){
      const bottom=document.documentElement.scrollHeight-innerHeight;
      const tops=chapters.map(page=>page.getBoundingClientRect().top+y);
      stops=tops.slice(1).map((top,i)=>[Math.max(tops[i],top-innerHeight),Math.min(top,bottom)]);
    }
    for(let i=0;i<stops.length;i++){
      const [from,to]=stops[i];
      if(y<=from+.75)return i;
      if(y<to-.75)return i+(y-from)/(to-from);
    }
    return links.length-1;
  }
  function reset(){
    cancelAnimationFrame(frame);frame=lastTime=0;lead=displayed;
  }
  function glide(now){
    frame=0;
    if(!enabled||press||main.hidden)return;
    const target=progress();
    if(selection<0||reduced.matches||Math.abs(target-displayed)<.0008&&Math.abs(target-lead)<.0008){
      if(selection<0||target!==displayed)position(target);
      lastTime=0;lead=target;return;
    }
    // Two time-based filters smooth uneven scroll delivery without queuing
    // CSS transitions. A reversal keeps the current velocity and position.
    const dt=lastTime?Math.min(40,now-lastTime):16;
    const mix=1-Math.exp(-dt/36);
    lastTime=now;
    lead+=(target-lead)*mix;
    position(displayed+(lead-displayed)*mix);
    frame=requestAnimationFrame(glide);
  }
  function follow(){
    if(enabled&&!press&&!frame)frame=requestAnimationFrame(glide);
  }
  function measure(){stops=null;follow()}
  const layout=new MutationObserver(measure);
  const change=new MutationObserver(follow);
  function down(e){
    if(!enabled || !e.isPrimary || e.button!==0 || press)return;
    reset();blockClick=0;
    press={id:e.pointerId,x:e.clientX,y:e.clientY,base:displayed,
      step:nav.offsetHeight,moved:false};
    // Keep the initial target for native link taps, including when a
    // finger crosses the rail boundary before lifting.
    if(e.isTrusted && e.target.setPointerCapture)e.target.setPointerCapture(e.pointerId);
  }
  function move(e){
    if(!press || e.pointerId!==press.id)return;
    const delta=press.y-e.clientY;
    if(!press.moved){
      if(Math.abs(delta)<6 || Math.abs(e.clientX-press.x)>Math.abs(delta))return;
      press.moved=true;
      bar.classList.add('rail-scrubbing');
    }
    const value=clamp(press.base+delta/press.step);
    position(value);
    art.style.setProperty('--deflection',-4*Math.sin(value*Math.PI*2)+'px');
  }
  function finish(e){
    if(!press || press.id!==e.pointerId)return;
    const drag=press.moved;
    press=null;
    bar.classList.remove('rail-scrubbing');
    art.style.removeProperty('--deflection');
    reset();
    if(!drag){follow();return}
    blockClick=performance.now()+460;
    if(e.type==='pointerup'){
      if(!links[selection].hasAttribute('aria-current'))links[selection].click();
    }
    follow();
  }
  function click(e){
    if(!enabled || !e.detail)return;
    if(performance.now()<blockClick){
      e.preventDefault();e.stopImmediatePropagation();return;
    }
    if(e.target.closest('a'))return;
    const box=slot.getBoundingClientRect();
    const direction=Math.sign(e.clientY-box.top-box.height/2);
    const next=clamp(selection+direction);
    if(next!==selection)links[next].click();
  }
  function key(e) {
    if(!enabled || e.altKey || e.metaKey || e.ctrlKey)return;
    const next={ArrowUp:selection-1,ArrowDown:selection+1,Home:0,End:links.length-1}[e.key];
    if(next==null)return;
    e.preventDefault();e.stopPropagation();
    const link=links[clamp(next)];
    link.click();link.focus({preventScroll:true});
  }
  function sync(){
    if(enabled===handheldView.matches)return;
    enabled=handheldView.matches;
    if(enabled){
      links.forEach((a,i)=>{
        a.setAttribute('aria-label',names[i]);
        const parts=names[i].match(/2D|3D|AI|./gu);
        a.replaceChildren(...parts.map(word=>{
          const s=document.createElement('span');
          s.textContent=word;
          if(word.length>1)s.className='rail-pair';
          return s;
        }));
      });
      bar.append(art,slot);slot.append(nav);
      bar.setAttribute('data-free-scroll','');
      bar.classList.add('rail-ready');
      change.observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-current']});
      window.addEventListener('scroll',follow,{passive:true});
      window.addEventListener('resize',measure,{passive:true});
      layout.observe(work,{attributes:true,attributeFilter:['data-render-sequence']});
      layout.observe(main,{attributes:true,attributeFilter:['hidden']});
      window.addEventListener('scrollend',measure,{passive:true});
      stopMist=startMist();measure();
    }else{
      window.removeEventListener('scroll',follow);
      window.removeEventListener('resize',measure);
      window.removeEventListener('scrollend',measure);
      emphasis.length=0;
      reset();stopMist();layout.disconnect();change.disconnect();press=null;selection=-1;
      art.style.removeProperty('--deflection');
      bar.classList.remove('rail-ready','rail-scrubbing');
      bar.removeAttribute('data-free-scroll');
      bar.append(nav);art.remove();slot.remove();
      nav.style.removeProperty('transform');
      links.forEach((a,i)=>{
        a.textContent=names[i];
        a.style.removeProperty('opacity');
        a.style.removeProperty('transform');
        for(const name of ['aria-label','data-lit','tabindex'])a.removeAttribute(name);
      });
    }
  }
  bar.addEventListener('pointerdown',down,{passive:true});
  bar.addEventListener('pointermove',move,{passive:true});
  for(const event of ['pointerup','pointercancel','lostpointercapture'])bar.addEventListener(event,finish);
  bar.addEventListener('click',click,true);
  bar.addEventListener('keydown',key,true);
  // Keep the notification query separate from synchronous layout reads.
  matchMedia(handheldView.media).addEventListener('change',sync);
  sync();
})();
