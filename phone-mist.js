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
  function createBloom(ctx){
    // Reuse one point sprite for ions and the moving pulse.
    const sprite=document.createElement('canvas');
    sprite.width=sprite.height=24;
    const pen=sprite.getContext('2d');
    const falloff=pen.createRadialGradient(12,12,0,12,12,12);
    falloff.addColorStop(0,'#ffffff');
    falloff.addColorStop(.22,'#bcddffb8');
    falloff.addColorStop(.52,'#928aff46');
    falloff.addColorStop(1,'#809aff00');
    pen.fillStyle=falloff;
    pen.fillRect(0,0,24,24);
    return (x,y,r,energy)=>{
      ctx.globalAlpha=energy;
      ctx.drawImage(sprite,x-r,y-r,2*r,2*r);
    };
  }
  // Independent of the stroke and plume. Time is absolute, in seconds.
  // offsetX(y, t) optionally returns the plume's displacement from x = 12.
  function createDust(ctx, width, height, bloom) {
    const tau = 2 * Math.PI;
    const colors = ['#b3d8ff', '#8ecaff', '#b4acff', '#97aaff', '#e6f6ff'];
    const nests = [];
    const count = Math.max(3, Math.round(height / 72));
    const axis = 12;
    let seed = Math.random()*4294967296 >>> 0;
    function random() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    function smooth(u) {
      u = Math.min(1, Math.max(0, u));
      return u * u * (3 - 2 * u);
    }
    function dot(x, y, radius, alpha) {
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, tau);
      ctx.fill();
    }
    for (let k = 0; k < count; k++) {
      const side = random() < .39 ? -1 : 1;
      const nest = {
        y: (k + .03 + random() * .94) * height / count,
        source: side * (2.7 + random() * (side > 0 ? 5.2 : 3.1)),
        rise: (random() < .19 ? 1 : -1) * (34 + random() * 55),
        spread: side * (side > 0 ? 6 + random() * 11 : 1 + random() * 3),
        spin: (random() < .5 ? -1 : 1) * (3.4 + random() * 3.2),
        phase: random() * tau, offset: random(), cycles: 4 + Math.floor(random() * 3),
        motes: []
      };
      const size = 3 + Math.floor(random() * 4);
      for (let j = 0; j < size; j++) {
        const glint = j === 0 && random() < .68;
        nest.motes.push({
          start: random() * .22, life: .5 + random() * .27,
          angle: random() * tau, reach: .42 + random() * .76,
          shear: (random() - .5) * 17, speed: .66 + random() * .61,
          tint: glint ? colors[4] : colors[Math.floor(random() * colors.length)],
          radius: glint ? 1.07 : .52 + random() * .39,
          intensity: glint ? .84 : .50 + random() * .36,
          spark: glint ? .27 + random() * .45 : -1
        });
      }
      nests.push(nest);
    }

    return function draw(t, offsetX) {
      const clock = ((t % 36) + 36) % 36 / 36;
      const light = ctx.globalAlpha;
      ctx.save();
      for (const n of nests) {
        const age = (clock * n.cycles + n.offset) % 1;
        const turn = clock * tau + n.phase;
        const y0 = n.y + n.rise * (age - .46) + 16 * Math.sin(turn * 2);
        const drift = offsetX ? offsetX(y0, t) : 0;
        const x0 = axis + (Number.isFinite(drift) ? drift : 0) + n.source +
          n.spread * age * age + 2.2 * Math.sin(turn * 3 + age * n.spin);
        for (const m of n.motes) {
          const u = (age - m.start) / m.life;
          if (u <= 0 || u >= 1) continue;
          // The filament opens into a loose eddy and separates as it fades.
          const a = m.angle + n.spin * m.speed * u + .8 * Math.sin(turn);
          const r = (1.25 + 7 * u) * m.reach;
          const x = x0 + r * Math.cos(a);
          const y = y0 + 1.6 * r * Math.sin(a) + m.shear * u;
          if (x <= 0 || x >= width || y <= 0 || y >= height) continue;
          const edge = smooth(Math.min(x, width - x) / 4) * smooth(Math.min(y, height - y) / 22);
          const text = 1 - smooth((x - 16) / 5) * smooth((148 - Math.abs(y - height / 2)) / 28);
          const fade = light * edge * text * smooth(u / .21) * smooth((1 - u) / .43);
          if (fade < .025) continue;
          const flash = smooth(1 - Math.abs(u - m.spark) * 15);
          const alpha = fade * (m.intensity * (.89 + .11 * Math.sin(2.6 * a)) + flash * .25);
          const radius = m.radius * (1.05 - .27 * u + flash * .26);
          ctx.fillStyle = m.tint;
          if (alpha > .31) bloom(x,y,radius*(4.6+flash),alpha*(.58+.28*flash));
          dot(x, y, radius, alpha);
          if (flash > .1) {
            ctx.globalAlpha = alpha * flash * .69;
            ctx.fillRect(x - 2.6, y - .24, 5.2, .48);
            ctx.fillRect(x - .21, y - 1.7, .42, 3.4);
          }
        }
      }
      ctx.restore();
    };
  }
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
    function load(key,url){
      const image=new Image();
      image.decoding='async';
      image.onload=()=>{
        // Keep the laser independent of texture decode and canvas readback.
        try{layers[key]=portalInk(image,key==='rim')}catch{}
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
    const bloom=createBloom(ctx);
    const dust=createDust(ctx,width,height,bloom);
    const n=Math.ceil(height/2.7),dy=height/n,line=new Float32Array(n+1);
    const sample=(xs,y)=>{
      const i=Math.min(n-.001,Math.max(0,y/dy)),j=i|0;
      return xs[j]+(i-j)*(xs[j+1]-xs[j]);
    };
    const at=y=>sample(line,y);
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
    function portal(t,force,roll,hue){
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
      const size=1+force*.07;
      layer(materials.silk,(45+6*b)*size,426,t*58+roll*16,
        -5+5*c,.033*sin(a),.26);
      layer(materials.silk,(-28+4*c)*size,294,-t*65+roll*15,
        32+7*sin(a),.037*sin(a+2.42),.13);
      layer(materials.rim,(33+5*c)*size,592,t*103+roll*31,
        4+4.3*b,.015*c,.20);
      ctx.globalCompositeOperation='source-in';
      ctx.fillStyle=hue;ctx.fillRect(0,0,width,height);
      ctx.globalCompositeOperation='destination-in';
      ctx.fillStyle=edge;ctx.fillRect(0,0,width,height);
    }
    // Stagger the crossings. Three points a third of a turn apart spend
    // most of each turn at distinct projected distances from the core.
    const orbit=[-4.6,4.6,9.2,9.2,9.2,9.2,4.6,-4.6,-9.2,-9.2,-9.2,-9.2];
    const arcs=[
      {edge:'#16ddff',core:'#a7ffff',dir:1},
      {edge:'#9862ff',core:'#dcc2ff',dir:-1},
      {edge:'#fc6ad1',core:'#ffc1eb',dir:1}
    ];
    const traces=arcs.map(()=>new Float32Array(n+1));
    const ease=v=>v*v*(3-2*v);
    // Give the moving discharge a round hot tip, a white tapered wake and
    // brief irregular forks. All lengths are relative to its own path.
    function discharge(xs,arc,y,clock,energy){
      const {edge,dir}=arc;
      const tail=y-dir*114;
      if(Math.max(y,tail)<-8||Math.min(y,tail)>height+8)return;
      const tip=sample(xs,y);
      const wake=ctx.createLinearGradient(0,tail,0,y);
      wake.addColorStop(0,edge+'00');wake.addColorStop(.62,edge+'99');
      wake.addColorStop(.9,edge);wake.addColorStop(1,'#fff');
      ctx.beginPath();ctx.moveTo(tip,y);
      for(let i=1;i<=48;i++){
        const py=y-dir*114*i/48;
        ctx.lineTo(sample(xs,py),py);
      }
      stroke(10,.14*energy,wake);stroke(4,.29*energy,wake);
      ctx.beginPath();
      for(const side of [-1,1]){
        for(let i=0;i<=38;i++){
          const q=side<0?i/38:1-i/38;
          const py=y-dir*93*q,thickness=.04+1.36*(1-q)**2;
          ctx.lineTo(sample(xs,py)+side*thickness,py);
        }
      }
      ctx.fillStyle='#f3fbff';ctx.globalAlpha=energy;ctx.fill();
      ctx.beginPath();ctx.arc(tip,y,1.35,0,Math.PI*2);ctx.fill();
      bloom(tip,y,7,.72*energy);
      // The forks grow behind the head, never beyond the lettering gutter.
      for(let branch=0;branch<3;branch++){
        const beat=clock*(.64+.075*branch)+branch*3.82;
        const life=.5+.5*sin(beat);
        const a=y-dir*(15+branch*17+5*sin(beat*.74));
        const x=sample(xs,a);
        const inward=Math.tanh((12-x)*.62+2.75*sin(beat*.38+branch));
        const reach=inward*(2.1+3.35*life);
        const span=dir*(15-branch*3+4*sin(beat*1.21))*(.62+.38*life);
        const flash=energy*(.16+.84*life)*Math.abs(inward);
        if(flash<.14)continue;
        // A torn edge near the tip, then a longer return stroke and a
        // fine loose end. Curvature and lifetime drift out of phase.
        ctx.beginPath();ctx.moveTo(x,a);
        const elbow=x+reach*(.58+.23*sin(beat*1.35));
        if(branch===0){
          ctx.lineTo(x+reach*.3,a-.22*span);
          ctx.lineTo(x+reach,a-.28*span);
          ctx.lineTo(elbow,a-.46*span);
          ctx.quadraticCurveTo(elbow+.9*inward,a-.8*span,sample(xs,a-span),a-span);
        }else if(branch===1){
          ctx.quadraticCurveTo(elbow,a+.7*dir,elbow,a-.45*span);
          ctx.lineTo(x+reach,a-.71*span);
          ctx.lineTo(x+.54*reach,a-.64*span);
          ctx.lineTo(x+.44*reach,a-span);
        }else{
          ctx.lineTo(elbow,a-.18*span);
          ctx.lineTo(x+reach*.41,a-.52*span);
          ctx.lineTo(x+reach,a-span);
        }
        stroke(3.5,flash*.4,edge);stroke(1.26-branch*.19,flash,'#f4ffff');
      }
    }
    function beam(t,force,roll,quiet,hue){
      const turn=phase+t*4.75+roll*2.12+.4*sin(t*2.23);
      const power=quiet ? .18:1;
      for(let j=0;j<=n;j++){
        const d=j*dy-mid;
        const angle=turn+d/38+.28*sin(d*.024-t*2.22)+.095*sin(d*.055+3.12*t);
        const k=Math.floor(angle),slot=(k%12+12)%12;
        const u=ease(Math.min(1,Math.max(0,(angle-k-.16)/.68)));
        line[j]=12+power*.48*sin(d*.037)*sin(t*2.1+phase);
        for(let i=0;i<3;i++){
          const a=(slot+4*i)%12;
          const x=orbit[a]+(orbit[(a+1)%12]-orbit[a])*u;
          const p=d*.143+arcs[i].dir*t*11+i*4;
          const jitter=.51*sin(p*.42+t*1.1)+.27*sin(p*1.4)+.17*sin(p*2.57+i);
          traces[i][j]=Math.min(21.65,Math.max(2.05,line[j]+x+power*jitter));
        }
      }
      ctx.lineCap='round';ctx.lineJoin='round';
      ctx.globalCompositeOperation='lighter';
      ctx.beginPath();
      for(let j=0;j<=n;j++)ctx.lineTo(line[j],j*dy);
      stroke(11,.04,hue);stroke(4,.12,hue);stroke(2.4,.33,hue);
      stroke(1.2,1,'#ecffff');
      for(let i=0;i<3;i++){
        const xs=traces[i],arc=arcs[i];
        ctx.beginPath();
        for(let j=0;j<=n;j++)ctx.lineTo(xs[j],j*dy);
        stroke(6,.095,arc.edge);stroke(3.1,.26,arc.edge);stroke(1.83,.7,arc.edge);
        ctx.globalCompositeOperation='source-over';
        stroke(1.06,.93,arc.core);
        ctx.globalCompositeOperation='lighter';
      }
      if(quiet)return;
      // A train of moving impulses keeps all three filaments active around
      // the selected chapter, including on short landscape viewports.
      const gap=Math.max(192,Math.min(268,height*.305));
      for(let i=0;i<3;i++){
        const arc=arcs[i];
        const clock=t*(i===1?1.21:1.04)+i*.25+.06*sin(t*2.3+i)+phase*.16+roll*.27;
        const base=mid+arc.dir*(clock-Math.floor(clock))*gap;
        const first=base-gap*Math.floor((base+124)/gap);
        for(let y=first;y<height+124;y+=gap){
          discharge(traces[i],arc,y,t*12.4+i*3.8+y*.025,.89+.1*force);
        }
      }
    }
    function wave(y,len,alpha){
      if(y < -len||y>height+len)return;
      const x=at(y);
      const glow=ctx.createLinearGradient(0,y-len,0,y+len);
      glow.addColorStop(0,'#63eaff00');glow.addColorStop(.37,'#80ddff7a');
      glow.addColorStop(.5,'#ffffff');glow.addColorStop(.56,'#efd0ffb8');
      glow.addColorStop(1,'#8667ff00');
      ctx.beginPath();
      for(let j=Math.max(0,Math.floor((y-len)/dy));j<=Math.min(n,Math.ceil((y+len)/dy));j++)ctx.lineTo(line[j],j*dy);
      stroke(6,.24*alpha,glow);stroke(2.1,.87*alpha,glow);
      bloom(x,y,10,alpha*.97);
      ctx.globalAlpha=alpha;
      ctx.fillStyle='#ddfaff';
      ctx.beginPath();ctx.moveTo(x,y-11);ctx.lineTo(x+.96,y-.82);
      ctx.lineTo(x+8,y);ctx.lineTo(x+.96,y+.82);ctx.lineTo(x,y+11);
      ctx.lineTo(x-.96,y+.82);ctx.lineTo(x-8,y);ctx.lineTo(x-.96,y-.82);
      ctx.closePath();ctx.fill();
    }
    // Dim ruler marks move with the labels. Reserve the centre for the
    // actual rolling dot rather than drawing a stationary reticle over it.
    function ticks(t,force,roll,quiet){
      const gap=Math.min(10,height*.014);
      ctx.fillStyle='#ccf6ff';
      for(const side of [-1,1]){
        for(let i=-4;i<14;i++){
          const step=i+side*4*(Math.floor(roll)-roll);
          const v=step/9;
          if(v<=0||v>=1)continue;
          const y=mid+side*(20+step*gap);
          const arm=i%4===0?4.1:2;
          const pass=quiet?0:.5+.5*sin(v*6.28-t*5);
          ctx.globalAlpha=sin(Math.PI*v)**.55*(.29+.25*pass+.18*force);
          ctx.fillRect(at(y)-arm-1.4,y-.35,arm,.7);
        }
      }
    }
    return function paint(t,force,quiet,roll=0,settle=1){
      ctx.clearRect(0,0,width,height);
      const hue=spectrum(t*.164+.03*roll);
      portal(t,force,roll,hue);
      beam(t,force,roll,quiet,hue);
      if(!quiet){
        const travel=height+160;
        wave(height+80-((t*.43+.14)%1)*travel,63,.38);
        const hit=Math.max(0,1-settle/.56);
        if(hit>0){
          const reach=9+(1-hit*hit)*Math.min(154,height*.23);
          wave(mid+reach,32,.68*hit);
          wave(mid-reach,32,.68*hit);
        }
        ctx.globalAlpha=.78;
        dust(t*1.68,y=>at(y)-12);
      }
      ticks(t,force,roll,quiet);
      ctx.globalAlpha=1;
      ctx.globalCompositeOperation='source-over';
    };
  }
  let materialCache;
  let impulse=null;
  function startMist(){
    const canvas=art.querySelector('canvas');
    const ctx=canvas.getContext('2d');
    if(!ctx)return ()=>{};
    const root=document.documentElement;
    const materials=materialCache??=portalMaterials();
    const width=42;
    let frame=0,last=0,time=Math.random()*9,draw,h=0,force=0,settle=1,locked=-1;
    function run(now){
      // Use the display cadence while rolling. Idle drift is capped.
      const rolling=force>.045||press||settle<.53;
      const interval=reduced.matches?65:(rolling?14:24);
      if(!last||now-last>=interval){
        const dt=last?Math.min(.08,(now-last)*.001):0;
        last=now;
        const speed=reduced.matches ? .18:1+force*.43;
        time+=dt*speed;
        force*=Math.exp(-dt*3.4);
        settle+=dt;
        const snap=Math.round(displayed);
        if(!press&&Math.abs(displayed-snap)<.035&&snap!==locked){
          if(locked>=0&&!reduced.matches)settle=0;
          locked=snap;
        }
        draw(time,force,reduced.matches,displayed,settle);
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
    impulse=delta=>{
      if(reduced.matches||Math.abs(delta)<.001)return;
      force=Math.min(1,force+Math.abs(delta)*2.35);
    };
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
      halt();visible.disconnect();dialogs.disconnect();impulse=null;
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
  function position(index) {
    if(!strip)readWheel();
    if(selection>=0)impulse?.(index-displayed);
    displayed=index;
    nav.style.transform='translate3d(0,'+(-index*100)+'%,0)';
    const next=Math.round(index);
    links.forEach((a,i)=>{
      if(next!==selection){
        a.toggleAttribute('data-lit',i===next);
        a.tabIndex=i===next?0:-1;
      }
      if(!strip)return;
      const row=strip[i],z=i-index,dist=Math.abs(z);
      const hidden=dist>1.52;
      if(row.hidden!==hidden){
        row.hidden=hidden;
        a.style.opacity=hidden?'0':'1';
      }
      if(hidden)return;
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
    cancelAnimationFrame(frame);frame=lastTime=velocity=0;
  }
  function glide(now){
    frame=0;
    if(!enabled||main.hidden||(press&&!press.moved))return;
    const target=press?press.value:progress();
    const gap=displayed-target;
    if(selection<0||Math.abs(gap)<.00035&&Math.abs(velocity)<.012){
      if(!strip||selection<0||target!==displayed)position(target);
      lastTime=velocity=0;return;
    }
    // Analytic, critically damped travel. Keep velocity between samples
    // so fast swipes, interrupted snaps and tap jumps all remain continuous.
    const dt=lastTime?Math.min(.032,Math.max(.001,(now-lastTime)*.001)):1/60;
    const omega=press?54:(reduced.matches?28:14.2);
    const decay=Math.exp(-omega*dt),carry=(velocity+omega*gap)*dt;
    lastTime=now;
    velocity=(velocity-omega*carry)*decay;
    const step=target+(gap+carry)*decay;
    position(clamp(step));
    frame=requestAnimationFrame(glide);
  }
  function follow(){
    if(enabled&&!frame)frame=requestAnimationFrame(glide);
  }
  function measure(){stops=null;follow()}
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
      reset();stopMist();layout.disconnect();change.disconnect();press=null;selection=-1;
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
