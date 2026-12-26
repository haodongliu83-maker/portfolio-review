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
  function createBloom(ctx){
    // Share a small soft point sprite between the dust and the water eddies.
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
    const count = Math.max(3, Math.round(height / 50));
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
  // Each of the four rows of tiles is an independent vortex simulation.
  function createAir(ctx,width,height,sheet){
    const rand=Math.random,sin=Math.sin,phase=rand()*6.28;
    const count=Math.max(9,Math.round(height/34));
    const jets=Array.from({length:count},(_,i)=>({
      base:height*(i+.4+rand()*.5)/count, size:.8+rand()*.5,
      phase:rand(), rate:.265+rand()*.16, sway:rand()*6.28, hue:rand()*4,
      alpha:.63+rand()*.32
    }));
    // Stagger the centre emitters so another wisp is forming while one fades.
    for(let i=0;i<6;i++)jets.push({
      base:height*.5+(i-2.5)*Math.min(34,height*.048),
      phase:i*.381%1,rate:.35+.05*(i%3),sway:i*2.4,hue:i*.74,alpha:.92
    });
    const bloom=createBloom(ctx);
    const dust=createDust(ctx,width,height,bloom);
    const colors=['#4fefff','#597aff','#b184ff','#ff97de','#9983ff','#61caff'];
    const n=Math.ceil(height/4),dy=height/n,line=new Float32Array(n+1);
    const at=y=>{
      const i=Math.min(n-.001,Math.max(0,y/dy)),j=i|0;
      return line[j]+(i-j)*(line[j+1]-line[j]);
    };
    // An illuminated pulse travels along the same curve as the thread.
    function stroke(w,a,color){
      ctx.strokeStyle=color;ctx.globalAlpha=a;ctx.lineWidth=w;ctx.stroke();
    }
    function wave(y,len,alpha){
      if(y < -len||y>height+len)return;
      const glow=ctx.createLinearGradient(0,y-len,0,y+len);
      glow.addColorStop(0,'#92bcff00');glow.addColorStop(.42,'#97edff94');
      glow.addColorStop(.5,'#ffffff');glow.addColorStop(.58,'#ced6ffac');
      glow.addColorStop(1,'#947bff00');
      ctx.beginPath();
      for(let j=Math.max(0,Math.floor((y-len)/dy));j<=Math.min(n,Math.ceil((y+len)/dy));j++)ctx.lineTo(line[j],j*dy);
      stroke(5,.19*alpha,glow);stroke(1.54,.88*alpha,glow);
      ctx.fillStyle='#d5f6ff';ctx.globalAlpha=alpha;
      ctx.beginPath();ctx.ellipse(at(y),y,1.13,2.9,0,0,Math.PI*2);ctx.fill();
    }
    // A pair of etched scales travels with the names. A pulse runs out from
    // the central diamond only when a new chapter actually settles.
    function indicators(t,mid,force,roll,settle,quiet){
      const gap=Math.min(10,height*.014);
      const pass=quiet?0:(t*.54)%1;
      const hit=Math.max(0,1-settle/.64);
      for(const side of [-1,1]){
        for(let i=-4;i<14;i++){
          const step=i+side*4*(Math.floor(roll)-roll);
          const v=step/9;
          if(v<=0||v>=1)continue;
          const y=mid+side*(32+step*gap),x=at(y);
          const chase=quiet?0:Math.max(0,1-Math.abs(pass*1.6-v)*5);
          const a=sin(Math.PI*v)**.55;
          const major=i%4===0;
          const arm=major?4.5:2.1;
          ctx.fillStyle='#dafaff';
          ctx.globalAlpha=a*(.43+.29*chase+.22*force);
          ctx.fillRect(x-arm-1,y-.38,arm,.76);
          if(major)ctx.fillRect(x+1.6,y-.38,2.2,.76);
        }
        const y=mid+side*(37+hit*5);
        ctx.strokeStyle='#cdf6ff';
        ctx.lineWidth=.82;ctx.globalAlpha=.82;
        ctx.beginPath();ctx.moveTo(at(y)-3,y+side*2);
        ctx.lineTo(at(y),y-side);ctx.lineTo(at(y)+3,y+side*2);ctx.stroke();
        if(hit>0){
          const d=1-hit*hit;
          wave(mid+side*(17+d*Math.min(168,height*.24)),36,hit);
        }
        const angle=side*1.57+(quiet?0:t*.88+roll*2);
        ctx.beginPath();ctx.arc(12,mid,10.3+hit*1.5,angle-.75,angle+.75);
        ctx.strokeStyle='#b2ebff';ctx.globalAlpha=.67+.32*hit;ctx.lineWidth=.82;ctx.stroke();
        ctx.beginPath();ctx.arc(12,mid,10.3+hit*1.5,angle+.69,angle+.95);
        ctx.strokeStyle='#fff';ctx.globalAlpha=.92;ctx.lineWidth=1.6;ctx.stroke();
      }
      if(hit>0){
        const flare=ctx.createRadialGradient(12,mid,0,12,mid,14+hit*5);
        flare.addColorStop(0,'#fff');flare.addColorStop(.5,'#8ad4ff9c');flare.addColorStop(1,'#8181ff00');
        ctx.globalAlpha=hit;ctx.fillStyle=flare;ctx.fillRect(0,mid-19,31,38);
      }
    }
    // Small backlit droplets tumble out of the moving filament. Cluster
    // them beside the selector and keep the text column free.
    function eddies(t,mid,force,roll){
      const extent=Math.min(132,height*.2);
      for(let i=0;i<19;i++){
        const phi=i*2.4+phase;
        const age=(i*.618+t*(.32+.09*sin(phi)))%1;
        const strength=sin(age*Math.PI)**1.25;
        if(strength<.06)continue;
        const angle=phi+age*6.95+sin(t*1.34+i);
        const y=mid+extent*(1-2*age)+6*sin(angle)+3*sin(roll*4+phi);
        const r=(4.3+4*strength+1.35*force);
        const x=at(y)*.72+3.36+r*Math.cos(angle);
        if(x<1||x>21||Math.abs(y-mid)<14)continue;
        const glint=.5+.5*sin(2.87*angle+t);
        const energy=strength*(.53+.47*glint)*Math.min(1,(21-x)/3,x/2);
        bloom(x,y,3.5+glint*1.8,energy*.75);
        ctx.globalAlpha=energy;
        ctx.fillStyle='#e0f8ff';
        ctx.beginPath();ctx.ellipse(x,y,.52+glint*.34,.68+glint*.64,0,0,Math.PI*2);ctx.fill();
      }
    }
    return function paint(t,force,quiet,roll=0,settle=1){
      const mid=height/2;
      ctx.clearRect(0,0,width,height);
      const cycle=height*1.25,top=-(t*.143%1)*cycle;
      const hue=ctx.createLinearGradient(0,top,0,top+2*cycle);
      for(let j=0;j<=12;j++)hue.addColorStop(j/12,colors[j%6]);
      // A long swell carries the shorter ripples. Flow travels through the
      // jewel without moving its anchor or changing the endpoint fade.
      const bend=quiet ? .25:1+force*.33;
      const flow=t*77+roll*36;
      for(let i=0;i<=n;i++){
        const y=i*dy,d=Math.abs(y-mid),v=(y+flow)*.024;
        const k=Math.min(1,d/34),swell=sin(v+phase+.68*sin(v*.48-t*.37));
        const shear=sin(v*1.72-t*.46+.87*swell)+.53*sin(v*2.97-t*.69+phase);
        line[i]=12+k*bend*(3.5*swell+1.55*shear);
      }
      ctx.globalCompositeOperation='lighter';
      ctx.beginPath();
      for(let i=0;i<=n;i++)ctx.lineTo(line[i],i*dy);
      stroke(10,.038,hue);stroke(5,.085,hue);stroke(2.5,.19,hue);
      stroke(.96,.78,hue);stroke(.52,.35,'#edfbff');
      // Thin strands peel off the guide and rejoin it at moving nodes.
      if(!quiet){
        for(const side of [-1,1]){
          ctx.beginPath();
          for(let j=0;j<=n;j++){
            const y=j*dy,span=Math.min(1,Math.abs(y-mid)/42);
            const drift=y+flow+side*11*sin(y*.028+t*1.64);
            const flutter=sin(drift*.04+phase*side)+.52*sin(drift*.077-t*.87+side);
            const lift=.57+.41*sin(drift*.019+t*.42+side*1.5);
            ctx.lineTo(line[j]+side*span*lift*(4.7+3.1*flutter+1.45*force),y);
          }
          stroke(2,.1,hue);stroke(.65,.53,hue);
        }
      }

      if(sheet.complete&&sheet.naturalWidth){
        for(const j of jets){
          const tick=t*j.rate+j.phase,life=Math.floor(tick),age=tick-life;
          const pos=age*71,tile=pos|0,blend=pos-tile;
          const style=(life+Math.floor(j.hue))%4;
          const root=j.base+10*sin(life*7.63+j.sway)+7*sin(t*.95+j.sway);
          const near=1-Math.min(1,Math.max(0,(Math.abs(root-mid)-65)/138));
          const span=(quiet?23:35+6*force)*(1-.1*near)*j.size;
          const tall=(131+near*15)*j.size;
          const x=at(root)-span*(.35+.105*near)+3.15*sin(t*1.86+j.sway);
          const light=Math.min(1,(quiet ? .52:1)*j.alpha*(.98+force*.12)*(1+.34*near));
          // Blend two neighbouring simulation steps, never unrelated plumes.
          for(let step=0;step<=1;step++){
            const id=tile+step,alpha=light*(step?blend:1-blend);
            if(alpha<.01)continue;
            ctx.globalAlpha=alpha;
            ctx.drawImage(sheet,(id%18)*60,(style*4+Math.floor(id/18))*144,60,144,
              x,root-tall*.58,span,tall);
          }
        }
      }
      ctx.globalAlpha=1;
      if(!quiet){
        const travel=height+136;
        wave(height+68-((t*.28+.1)%1)*travel,61,.84);
        wave(height+68-((t*.212+.68)%1)*travel,48,.66);
        // The scan reverses immediately if the reader changes direction.
        if(force>.04)wave(mid+(.5-roll%1)*height*.73,64,force*.98);
        // Pulse opacity must not carry over into particle visibility.
        ctx.globalAlpha=1;
        dust(t*1.9,y=>at(y)-12);
        eddies(t,mid,force,roll);
      }
      indicators(t,mid,force,roll,settle,quiet);
      ctx.globalAlpha=1;
      ctx.globalCompositeOperation='source-over';
    };
  }
  let impulse=null;
  function startMist(){
    const canvas=art.querySelector('canvas');
    const ctx=canvas.getContext('2d');
    if(!ctx)return ()=>{};
    const root=document.documentElement;
    const sheet=new Image();
    sheet.decoding='async';
    sheet.src='plume-air-v1.webp';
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
        draw=createAir(ctx,width,h,sheet);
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
      pitch, letters:Array.from(a.children,s=>{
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
      bar.classList.add('rail-scrubbing');
    }
    const value=clamp(press.base+delta/press.step);
    press.value=value;follow();
    art.style.setProperty('--deflection',-4*Math.sin(value*Math.PI*2)+'px');
  }
  function finish(e){
    if(!press || press.id!==e.pointerId)return;
    const drag=press.moved,chosen=drag?Math.round(press.value):selection;
    press=null;
    bar.classList.remove('rail-scrubbing');
    art.style.removeProperty('--deflection');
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
