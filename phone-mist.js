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
  art.append(document.createElement('canvas'));
  const main=document.getElementById('portfolio-main');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  // Reproject the two desktop portal materials once. The rim is sampled
  // along the circumference. Mirror the woven sheet at both seams, as in
  // commerce-portals.js, so the smoke can keep moving without a jump.
  function portalInk(image,ring){
    const plate=document.createElement('canvas');
    const side=512;
    plate.width=ring?side:384;
    plate.height=ring?side:96;
    const src=plate.getContext('2d',{willReadFrequently:true});
    if(!src)return null;
    src.drawImage(image,0,0,plate.width,plate.height);
    const pixels=src.getImageData(0,0,plate.width,plate.height).data;
    const ink=document.createElement('canvas');
    ink.width=96;ink.height=ring?1440:768;
    const brush=ink.getContext('2d');
    if(!brush)return null;
    const field=brush.createImageData(ink.width,ink.height),out=field.data;
    for(let y=0;y<ink.height;y++){
      const theta=y*Math.PI*2/ink.height;
      const dx=Math.cos(theta)*side*.44,dy=Math.sin(theta)*side*.44;
      for(let x=0;x<96;x++){
        const u=(x+.5)/96;
        let tone;
        if(ring){
          const r=1.098-u*.62;
          const at=(Math.round(256+dy*r)*side+Math.round(256+dx*r))*4;
          const peak=Math.max(pixels[at],pixels[at+1],pixels[at+2]);
          tone=(.8*peak+.0667*(pixels[at]+pixels[at+1]+pixels[at+2]))*
            Math.min(1,u*10,(1-u)*4);
        }else{
          const at=(x*384+(y<384?y:767-y))*4;
          const l=.31*pixels[at]+.48*pixels[at+1]+.21*pixels[at+2];
          tone=l*1.46*(.84+.16*Math.min(1,l/199));
        }
        const i=4*(y*96+x);
        out[i]=out[i+1]=out[i+2]=255;out[i+3]=tone;
      }
    }
    brush.putImageData(field,0,0);
    return ink;
  }
  function portalMaterials(){
    const layers={};
    // The wheel shares the portal images. Two readbacks on their load
    // events can otherwise land in a single frame during a fast turn.
    const pending=[];
    function schedule(){
      requestAnimationFrame(()=>{
        if(window.requestIdleCallback)requestIdleCallback(project,{timeout:350});
        else setTimeout(project,0);
      });
    }
    function project(){
      if(assistedPageY!==null || movingOnPhone(performance.now()) ||
         document.getElementById('folio-load')?.classList.contains('fl-cut')){
        setTimeout(schedule,150);
        return;
      }
      const [key,image]=pending.shift();
      try{layers[key]=portalInk(image,key==='rim')}catch{}
      if(pending.length)schedule();
    }
    function load(key,url){
      const image=new Image();
      image.decoding='async';
      image.onload=()=>{
        if(pending.push([key,image])===1)schedule();
      };
      image.src=url;
    }
    load('silk','assets/overview-inflow-weave.webp');
    load('rim','assets/2d/portal-ring-domestic.webp');
    return layers;
  }
  function createAir(ctx,width,height,materials){
    const sin=Math.sin,mid=height/2,phase=Math.random()*Math.PI*2;
    const colors=['#30e1ff','#709dff','#af74ff','#ff94d9','#ffcc9c','#a88aff'];
    const n=Math.ceil(height/(qqPhone()?4.5:2.7)),dy=height/n,line=new Float32Array(n+1);
    const at=y=>{
      const i=Math.min(n-.001,Math.max(0,y/dy)),j=i|0;
      return line[j]+(i-j)*(line[j+1]-line[j]);
    };
    function stroke(w,a,color){
      ctx.strokeStyle=color;ctx.globalAlpha=a;ctx.lineWidth=w;ctx.stroke();
    }
    function spectrum(t){
      const period=Math.max(460,height*.74),start=-(t%1)*period;
      const hue=ctx.createLinearGradient(0,start,0,start+period*3);
      for(let i=0;i<=18;i++)hue.addColorStop(i/18,colors[i%6]);
      return hue;
    }
    const edge=ctx.createLinearGradient(0,0,width,0);
    edge.addColorStop(0,'#ffffff4d');edge.addColorStop(.14,'#fff');
    edge.addColorStop(.43,'#fff');edge.addColorStop(.68,'#ffffff39');edge.addColorStop(1,'#ffffff00');
    // Inward-rolling rim, a slow translucent sheet and a narrow return
    // current. The texture coordinates, widths and tangents move separately.
    function portal(t,roll,hue){
      function layer(tex,span,length,travel,x,lean,gain){
        if(!tex)return;
        ctx.save();
        ctx.translate(x,mid);ctx.transform(1,0,lean,1,0,0);
        if(span<0){ctx.scale(-1,1);span=-span}
        ctx.globalAlpha=gain;
        const offset=travel-length*Math.floor(travel/length);
        for(let y=-mid-offset;y<mid;y+=length)ctx.drawImage(tex,0,y,span,length);
        ctx.restore();
      }
      const a=t*.81+phase,b=sin(a*1.23),c=sin(a*.76+1.8);
      layer(materials.silk,(45+6*b),426,t*58+roll*16,
        -5+5*c,.033*sin(a),.26);
      layer(materials.silk,(-28+4*c),294,-t*65+roll*15,
        32+7*sin(a),.037*sin(a+2.42),.13);
      layer(materials.rim,(33+5*c),592,t*103+roll*31,
        4+4.3*b,.015*c,.20);
      ctx.globalCompositeOperation='source-in';
      ctx.fillStyle=hue;ctx.fillRect(0,0,width,height);
      ctx.globalCompositeOperation='destination-in';
      ctx.fillStyle=edge;ctx.fillRect(0,0,width,height);
    }
    // The paths wind around a steady centre. Only short portions catch
    // the light, with the same taper in the reflection and its soft halo.
    const strands=[
      ['#32cbff','#a9f7ff'],['#916aff','#dbcaff'],['#f575cf','#ffcae9']
    ].map(([edge,core],i)=>{
      const shades=color=>Array.from({length:48},(_,j)=>
        color+Math.round(255*j/47).toString(16).padStart(2,'0'));
      return {angle:i*2*Math.PI/3,rim:shades(edge),silk:shades(core),
        spacing:[.041,.034,.045][i],drift:[1.69,1.24,1.48][i]};
    });
    const orbit=new Float32Array(n+1),radius=new Float32Array(n+1);
    const pitch=2*Math.PI/Math.min(239,Math.max(166,height*.29));
    const stride=Math.max(1,Math.round(6/dy));
    function beam(t,roll,hue,lift){
      const turn=phase+1.92*t+.92*roll+.23*sin(.87*t);
      ctx.globalCompositeOperation='lighter';
      ctx.lineJoin='round';
      ctx.beginPath();
      for(let j=0;j<=n;j++){
        const y=j*dy,d=y-mid;
        line[j]=12+.48*sin(d*.019)*sin(.92*t+phase+d*.011);
        orbit[j]=turn+d*pitch+.37*sin(d*.016-1.02*t)+.15*sin(d*.037+.83*t);
        // Ease the three paths closer to the rolling dot. The outside
        // curve never runs underneath the vertical chapter lettering.
        const waist=1/(1+d*d/420);
        radius[j]=7.68+.73*sin(d*.025-1.48*t+phase)+.42*lift-2.18*waist;
        ctx.lineTo(line[j],y);
      }
      stroke(12,.038,hue);stroke(5,.11,hue);stroke(2.25,.32,hue);
      stroke(.91,.9,'#e0faff');
      for(const {angle,rim,silk,spacing,drift} of strands){
        const colour=ctx.createLinearGradient(0,0,0,height);
        const halo=ctx.createLinearGradient(0,0,0,height);
        const phaseShift=angle+.16*sin(t*1.19+angle);
        const stream=drift*t+angle+phase+.84*roll;
        ctx.beginPath();
        for(let j=0;j<=n;j++){
          const y=j*dy,a=orbit[j]+phaseShift;
          const x=radius[j]*sin(a);
          ctx.lineTo(line[j]+x*(x>0 ? .85 : 1.06),y);
          if(j%stride===0||j===n){
            const front=.5+.5*Math.cos(a);
            const d=y-mid;
            const wave=spacing*d+stream+.52*sin(d*.018-.75*t+angle);
            const veil=.5+.5*Math.cos(wave);
            const strength=veil*veil*(.54+.39*front+.06*lift);
            const k=Math.round(47*strength);
            colour.addColorStop(j/n,silk[k]);
            halo.addColorStop(j/n,rim[k]);
          }
        }
        stroke(5.2,.12,halo);stroke(1.8,.29,halo);
        ctx.globalCompositeOperation='source-over';
        stroke(.79,.82,colour);
        ctx.globalCompositeOperation='lighter';
      }
    }
    // Dim ruler marks move with the labels. Reserve the centre for the
    // actual rolling dot rather than drawing a stationary reticle over it.
    function ticks(roll){
      const gap=Math.min(10,height*.014);
      ctx.fillStyle='#ccf6ff';
      for(const side of [-1,1]){
        for(let i=-4;i<14;i++){
          const step=i+side*4*(Math.floor(roll)-roll);
          const v=step/9;
          if(v<=0||v>=1)continue;
          const y=mid+side*(20+step*gap);
          const arm=i%4===0?4.1:2;
          ctx.globalAlpha=sin(Math.PI*v)**.55*.29;
          ctx.fillRect(at(y)-arm-1.4,y-.35,arm,.7);
        }
      }
    }
    return function paint(t,roll,lift){
      ctx.clearRect(0,0,width,height);
      const hue=spectrum(t*.164+.03*roll);
      portal(t*.45,roll,hue);
      beam(t,roll,hue,lift);
      ticks(roll);
      ctx.globalAlpha=1;
      ctx.globalCompositeOperation='source-over';
    };
  }
  let materialCache;
  function startMist(){
    const canvas=art.querySelector('canvas');
    const ctx=canvas.getContext('2d');
    if(!ctx)return ()=>{};
    const root=document.documentElement;
    const materials=materialCache??=portalMaterials();
    const width=42;
    let frame=0,last=0,time=Math.random()*9,draw,h=0,lift=0;
    function run(now){
      phoneRefresh.sample(now);
      // Follow the display during a roll; drift slowly between gestures.
      const rolling=press||Math.abs(velocity)>.01;
      const normal=qqPhone()?(movingOnPhone(now)?64:32):(rolling?14:24);
      const interval=reduced.matches ? 65 : phoneRefresh.interval(normal,rolling && !qqPhone() ? 1 : 2);
      if(!last||now-last>=interval){
        const dt=last?Math.min(.08,(now-last)*.001):0;
        last=now;
        const speed=reduced.matches?0:Math.min(1,Math.abs(velocity)*.37);
        lift+=(speed-lift)*(1-Math.exp(-dt*(speed>lift?10:3.8)));
        time+=dt*(reduced.matches ? .18 : 1+.56*lift);
        draw(time,displayed,lift);
      }
      frame=requestAnimationFrame(run);
    }
    function halt(){
      cancelAnimationFrame(frame);frame=last=0;
    }
    function fit(){
      if(document.hidden||main.hidden||root.hasAttribute('data-portfolio-loading')||
         phoneDialogOpen())return;
      const height=art.clientHeight;
      if(!height)return;
      const dpr=Math.min(2,window.devicePixelRatio||1);
      // Do not reseed the smoke when a browser toolbar changes size.
      if(!draw||Math.abs(height-h)>h*.28||canvas.width!==Math.round(width*dpr)){
        h=height;
        canvas.width=Math.round(width*dpr);canvas.height=Math.round(h*dpr);
        ctx.setTransform(canvas.width/width,0,0,canvas.height/h,0,0);
        draw=createAir(ctx,width,h,materials);
        art.classList.add('has-mist');
      }
      run(performance.now());
    }
    function refit(event){
      // Resizing the URL bar must not freeze the simulation mid-swipe.
      const stamp=last;
      halt();
      if(event?.type==='resize')last=stamp;
      if(!document.hidden)frame=requestAnimationFrame(fit);
    }
    const visible=new MutationObserver(refit);
    visible.observe(main,{attributes:true,attributeFilter:['hidden']});
    visible.observe(root,{attributes:true,attributeFilter:['data-portfolio-loading']});
    const dialogs=watchPhoneDialogs(refit);
    window.addEventListener('resize',refit,{passive:true});
    document.addEventListener('visibilitychange',refit);
    window.addEventListener('pagehide',halt);
    window.addEventListener('pageshow',refit);
    reduced.addEventListener('change',refit);
    refit();
    return ()=>{
      halt();visible.disconnect();dialogs.disconnect();
      window.removeEventListener('resize',refit);
      document.removeEventListener('visibilitychange',refit);
      window.removeEventListener('pagehide',halt);
      window.removeEventListener('pageshow',refit);
      reduced.removeEventListener('change',refit);
      art.classList.remove('has-mist');
    };
  }
  let enabled=false,press=null,selection=-1,blockClick=0,stopMist;
  const clamp=v=>Math.min(links.length-1,Math.max(0,v));
  const chapters=Array.from(main.querySelectorAll('#home,#overview,#work,#render-stage,#ai-screening,#manuals,#packaging,#portfolio-end'));
  const work=document.getElementById('work');
  let stops,frame=0,lastTime=0,displayed=0,velocity=0;
  const arc=.834,rad=Math.sin(arc);
  let strip=null;
  function readWheel(){
    const pitch=nav.getBoundingClientRect().height;
    if(!pitch)return;
    // Capture the flat layout only on mount or resize. Individual glyphs
    // ride a cylinder, while their links keep full-height tap targets.
    strip=links.map(a=>({
      pitch, dot:a.querySelector('.rail-dot'), letters:Array.from(a.querySelectorAll('span'),s=>{
        const y=(s.offsetTop+s.offsetHeight/2)/pitch-.5;
        return {s,y,phase:Math.asin(y*rad)};
      })
    }));
  }
  // For the closing link treat the two trailing rows as neighbours just
  // above home. Reuse the same projected glyphs, light and spring.
  let looping=false;
  function wrapTail(on) {
    if (looping===on) return;
    looping=on;
    if(!on)links[0].style.opacity='1';
    for(const link of links.slice(-2))link.style.transform=on?'translateY(-'+links.length*100+'%)':'';
  }
  window.addEventListener('portfolio:home-return',()=>{
    if(!enabled)return;
    reset();
    target=0;
    if(!reduced.matches && displayed>links.length-1.5){
      wrapTail(true);
      position(displayed-links.length);
    }else position(0);
    follow();
  });
  function position(index) {
    if(index>=0)wrapTail(false);
    if(!strip)readWheel();
    displayed=index;
    nav.style.transform='translate3d(0,'+(-index*100)+'%,0)';
    const next=(Math.round(index)+links.length)%links.length;
    links.forEach((a,i)=>{
      if(next!==selection){
        a.toggleAttribute('data-lit',i===next);
        a.tabIndex=i===next?0:-1;
      }
      if(!strip)return;
      const row=strip[i],z=i-index-(looping&&i>=links.length-2?links.length:0),dist=Math.abs(z);
      const hidden=dist>1.52;
      if(row.hidden!==hidden){
        row.hidden=hidden;
        a.style.opacity=hidden?'0':'1';
      }
      if(hidden)return;
      if(looping && (i===0 || i===links.length-1)){
        a.style.opacity=String(Math.min(1,Math.max(0,(1-dist)*3)));
      }
      // Offset the three-glyph labels so the edge falls between letters.
      const side=Math.min(1,dist),end=side*side*(3-2*side);
      // Narrow the gap between short names while they cross the centre.
      const count=row.letters.length;
      const tuck=(.017+.036*(4-count))*Math.sin(Math.PI*side)**2;
      const inset=(count===3 ? .086*end:0)+tuck;
      const turn=(z-Math.sign(z)*inset)*arc;
      // Project the centre of the row exactly like a glyph at phase zero.
      // The next point rises while the previous one rolls out of view.
      const dotRise=(Math.sin(turn)/rad-z)*row.pitch;
      const focus=Math.cos(side*Math.PI*.5);
      row.dot.style.transform='translate3d(0,'+dotRise.toFixed(3)+'px,0) scale('+
        (.36+.64*focus).toFixed(3)+','+(.21+.79*focus).toFixed(3)+')';
      row.dot.style.opacity=focus.toFixed(3);
      for(const {s,y,phase} of row.letters){
        const angle=Math.max(-1.43,Math.min(1.43,turn+phase));
        const rise=(Math.sin(angle)/rad-z-y)*row.pitch;
        const tilt=turn+phase*Math.min(1,dist*4),face=Math.cos(tilt);
        s.style.transform=dist<.001?'none':
          'translate3d(0,'+rise.toFixed(3)+'px,0) perspective(155px) rotateX('+(-tilt*.94).toFixed(4)+'rad) scaleX('+(.75+.25*face).toFixed(4)+')';
        s.style.opacity=(1-.09*end).toFixed(3);
      }
    });
    selection=next;
  }
  // Use the real page boundaries. A long page remains selected while the
  // visitor reads its middle. Only the final viewport rolls the title.
  function progress(){
    if(!work.hasAttribute('data-render-sequence'))
      return Math.max(0,links.findIndex(a=>a.hasAttribute('aria-current')));
    // During an assisted turn the book has just written this position.
    // Reading it back after drawing the carton forces synchronous layout.
    // Use the real viewport for first measurement and native gestures.
    const y=stops && assistedPageY!==null ? assistedPageY : window.scrollY;
    if(!stops){
      const bottom=document.documentElement.scrollHeight-innerHeight;
      // The live closing layer covers home briefly. The last stop still
      // belongs at the end of the book, including during the next swipe.
      const tops=chapters.map(page=>page.getBoundingClientRect().top+y);
      if(main.hasAttribute('data-returning'))tops[tops.length-1]=bottom;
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
    cancelAnimationFrame(frame);frame=lastTime=velocity=0;
  }
  // The spring keeps moving after scrollend. Sample the page only when
  // its position changes, never from a settling frame after DOM writes.
  let target=0,readPosition=true;
  function glide(now){
    frame=0;
    if(!enabled||main.hidden||(press&&!press.moved))return;
    if(readPosition){
      target=press?press.value:progress();
      readPosition=false;
    }
    const gap=displayed-target;
    if(selection<0||Math.abs(gap)<.00035&&Math.abs(velocity)<.012){
      if(!strip||selection<0||target!==displayed)position(target);
      lastTime=velocity=0;return;
    }
    // Analytic, critically damped travel. Keep velocity between samples
    // so fast swipes, interrupted snaps and tap jumps all remain continuous.
    const dt=lastTime?Math.min(.032,Math.max(.001,(now-lastTime)*.001)):phoneRefresh.period()*.001;
    const omega=press?54:(reduced.matches?28:14.2);
    const decay=Math.exp(-omega*dt),carry=(velocity+omega*gap)*dt;
    lastTime=now;
    velocity=(velocity-omega*carry)*decay;
    const step=target+(gap+carry)*decay;
    position(looping ? Math.max(-1.5,step) : clamp(step));
    frame=requestAnimationFrame(glide);
  }
  function follow(){
    readPosition=true;
    if(enabled&&!frame)frame=requestAnimationFrame(glide);
  }
  function measure(){
    // An instant pan step can emit scrollend on every frame. Keep the
    // measured chapter positions until the drag has landed.
    if(!document.documentElement.style.scrollSnapType)stops=null;
    follow();
  }
  function reflow(){strip=null;measure()}
  const layout=new MutationObserver(reflow);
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
    }
    const value=clamp(press.base+delta/press.step);
    press.value=value;follow();
  }
  function finish(e){
    if(!press || press.id!==e.pointerId)return;
    const drag=press.moved,chosen=drag?Math.round(press.value):selection;
    press=null;
    velocity=Math.max(-5,Math.min(5,velocity));
    if(!drag){follow();return}
    blockClick=performance.now()+460;
    if(e.type==='pointerup'){
      if(!links[chosen].hasAttribute('aria-current'))links[chosen].click();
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
        const dot=document.createElement('i');
        dot.setAttribute('aria-hidden','true');
        dot.className='rail-dot';
        a.replaceChildren(dot,...parts.map(word=>{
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
      window.addEventListener('resize',reflow,{passive:true});
      layout.observe(work,{attributes:true,attributeFilter:['data-render-sequence']});
      layout.observe(main,{attributes:true,attributeFilter:['hidden']});
      window.addEventListener('scrollend',measure,{passive:true});
      stopMist=startMist();measure();
    }else{
      window.removeEventListener('scroll',follow);
      window.removeEventListener('resize',reflow);
      window.removeEventListener('scrollend',measure);
      strip=null;
      wrapTail(false);reset();stopMist();layout.disconnect();change.disconnect();press=null;selection=-1;
      bar.classList.remove('rail-ready');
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
