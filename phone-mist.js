// Cache the high frequency weave. Only the tips, eddies and traveling
// crests need to be redrawn while the paper index is open.
(() => {
  const menu = document.querySelector('#menu');
  const nav = menu.querySelector('nav');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const links = [...nav.querySelectorAll('a')];
  const art = document.createElement('div');
  art.className = 'index-mist';
  art.setAttribute('aria-hidden','true');
  const layers = [0,1,2,3].map(() => art.appendChild(document.createElement('canvas')));
  menu.prepend(art);
  const {PI,sin,cos,pow} = Math;
  const lean=navigator.hardwareConcurrency<=4 || navigator.deviceMemory<=4;
  const dpi = Math.min(devicePixelRatio || 1,lean?1.25:1.75);
  let W,H,cache,paths,waves,frame=0,queued=0,then=0,focus=null,clock=0;
  const stamp = (ctx,x,y,r,c,alpha) => {
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+c+','+alpha+')');
    g.addColorStop(1,'rgba('+c+',0)');
    ctx.fillStyle=g;
    ctx.fillRect(x-r,y-r,2*r,2*r);
  };
  function layer(index,resolution) {
    const el=layers[index];
    el.width=Math.round(W*resolution);
    el.height=Math.round(H*resolution);
    const ctx=el.getContext('2d');
    ctx.scale(resolution,resolution);
    return ctx;
  }

  // Distribute individual fibres across a curling surface. Their projected
  // density makes the folds brighter at the edges where the surface turns.
  function veil(ctx,spine,width,palette,seed,main) {
    const count=main?100:32, samples=main?122:40;
    const grad=ctx.createLinearGradient(...spine(0),...spine(1));
    palette.forEach((tone,i)=>grad.addColorStop(i/(palette.length-1),tone));
    const pts=[];
    for(let i=0;i<=samples;i++){
      const t=i/samples,[x,y]=spine(t),[x1,y1]=spine(t+.002);
      const d=Math.hypot(x1-x,y1-y)||1;
      const a=seed+PI*t*(main?6:2.1)+.62*sin(17*t+seed)+.1*sin(35*t);
      const envelope=main?.76+.21*sin(t*11+seed):pow(Math.max(0,sin(t*PI)),.8)*(.74+.28*cos(8*t+seed));
      pts.push({x,y,t,a,nx:(y-y1)/d*width*envelope,ny:(x1-x)/d*width*envelope});
    }
    ctx.strokeStyle=grad;
    for(let i=0;i<count;i++){
      const f=(i/(count-1)-.5)*2;
      ctx.globalAlpha=(main?.092:.11)*(.72+.28*cos(4*f+seed));
      ctx.lineWidth=i%9===0?.52:main?1.92:1.18;
      if(i===count-1||i===0) {ctx.lineWidth=.7;ctx.globalAlpha=.4}
      ctx.beginPath();
      for(const q of pts) {
        const {x,y,t,a,nx,ny}=q;
        const l=f*.43+sin(a+f*1.58)*.34+cos(a*2.2+f*3.2)*.18+
          .075*sin(a*4+f*5+sin(t*27+seed))+.027*sin(91*t+f*13+seed)+.008*sin(t*241+7*f);
        ctx.lineTo(x+nx*l,y+ny*l);
      }
      ctx.stroke();
    }
    ctx.globalAlpha=1;
  }

  function paint() {
    queued=0;
    if (!menu.open || document.hidden) return;
    const rect=menu.getBoundingClientRect();
    W=menu.clientWidth;
    H=Math.max(menu.clientHeight, Math.floor(nav.getBoundingClientRect().bottom-rect.top+menu.scrollTop));
    art.style.height=H+'px';
    const rows=links.map(link=>{
      const b=link.getBoundingClientRect();
      // The lettering lifts into place. Measure its final baseline even
      // when opening the menu midway through the entrance keyframes.
      const transform=getComputedStyle(link).transform;
      const lift=transform==='none'||!window.DOMMatrixReadOnly?0:new DOMMatrixReadOnly(transform).m42;
      return [b.right-rect.left+10,b.top-rect.top-lift+menu.scrollTop+b.height/2];
    });
    const key=[W,H,JSON.stringify(rows)].join(':');
    if(cache===key) {play();return}
    cache=key;
    const mist=layer(0,dpi), silk=layer(1,dpi), lanes=layer(2,dpi);
    const light=layer(3,Math.min(1.5,dpi));
    const wide=W>H, base=wide?.81:.8;
    const reach=Math.min(W*.32,H*.22);
    const axis=t=>W*base+reach*(.42*cos(t*10-.9)+.20*sin(t*18+1.4)+.22*cos(6*t));
    const path=t=>[axis(t*1.3-.15),H*(t*1.3-.15)];
    const near=t=>[axis(t*1.3-.15)+reach*.41*sin(t*14-1),H*(t*1.3-.15)];
    const back=t=>[W*(1.18-.53*t)+reach*.45*cos(11*t+1),H*(t*1.3-.15)];
    stamp(mist,base*W,.42*H,reach*1.7,'137,163,249',.34);
    stamp(mist,.92*W,.72*H,reach*1.25,'245,156,207',.42);
    veil(mist,back,reach*1.15,['#76ffff','#cbb4ee','#9493ee','#e3b5d7','#aae1fe'],.63,true);
    veil(silk,near,reach*.97,['#abe4ff','#488adb','#996cd4','#e690ba','#ffd5a6','#a4cbff'],2.5,true);
    veil(mist,path,reach*.76,['#c9d6ff','#8966c7','#4f66cc','#58bddb','#a689e6','#f4aec3','#8563e1'],4.6,true);
    paths=[];
    const colors=['#88a9ed','#a092e4','#428bcc','#7160d9','#bd69c2','#568fc4','#ad72bd','#afa6ed'];
    for(let i=0;i<rows.length;i++){
      let [x,y]=rows[i];
      if(i===0) {x-=9;y-=20}
      const offset=(i<4||i===7?-1:1)*Math.min(.153*H,.24*W);
      const destY=y+offset;
      const destX=Math.max(x+W*.23,axis(destY/H)+reach*.05);
      const end=wide&&(i===2||i===4)?x+W*.047:destX;
      const bend=wide&&(i===2||i===4)?offset*.095:offset;
      const stream=t=>{
        const m=1-t;
        const X=x+(end-x)*(1-m*m*(1+.32*t));
        const Y=y+bend*t*t*(1.92-.92*t)+sin(t*PI*2)*Math.min(10,Math.abs(bend)*.18)*(.8-i*.19)
          -(i===0?21:i===7?14:0)*sin(t*PI);
        return [X,Y];
      };
      const tone=colors[i];
      veil(lanes,stream,Math.min((end-x)*.25,i===0||i===7?12:31),['#cdc2f230',tone,'#9970c470','#a072e414'],i*1.72,false);
      const g=light.createLinearGradient(x,y,...stream(1));
      g.addColorStop(0,tone+'55');g.addColorStop(.35,tone+'e5');g.addColorStop(.87,'#ffffffcc');g.addColorStop(1,'#ffffff00');
      const points=Array.from({length:33},(_,j)=>[...stream(j/32),sin(j*PI/32)]);
      paths.push({link:links[i],stream,tone,g,points});
    }
    // A few fine stray threads catch the light beyond the denser folds.
    veil(silk,path,reach*.53,['#ffffff33','#fff','#e4f6ff','#ffffff','#ffffff57'],.16,true);
    // Sample the backbone once. Velocity and twisting width vary along
    // the spine, so the light can travel upstream around the deep folds.
    waves=Array.from({length:65},(_,i)=>{
      const t=i/64;
      return [axis(t),H*t,reach*(.16+.06*cos(t*19))];
    });
    play();
  }

  function ripple(ctx,seconds,calm){
    const a=seconds*(calm?.23:1);
    // A moving caustic with two feathered edges and a pearly centre.
    const lines=lean?6:11;
    for(let j=0;j<lines;j++) {
      const z=2*j/(lines-1)-1;
      ctx.beginPath();
      for(let i=0;i<waves.length;i++){
        const [x,y,w]=waves[i], phase=i*.24+a*1.46;
        const v=.9*sin(phase)+.51*cos(i*.49+a*.91)+.32*sin(i*.69-a);
        ctx.lineTo(x+w*(v+z*.8+.64*sin(z*1.6+phase*1.33)),y);
      }
      ctx.strokeStyle=j%4===0?'#7874d4':'#ffffff';
      ctx.lineWidth=j%4===0?1.1:4.5;
      ctx.globalAlpha=(lean?.27:.17)*(1-.55*Math.abs(z));
      ctx.stroke();
    }
    for(let i=0;i<7;i++){
      const t=1-((i*.143+a*(.087+i*.002))%1);
      const [x,y,w]=waves[Math.floor(t*64)];
      const u=x+w*(sin(t*15+a*1.46)+1.4*cos(i*8+t*7+a*.42));
      ctx.globalAlpha=Math.max(0,sin(PI*t))*.8;
      stamp(ctx,u,t*H,w*.81,'255,255,255',.88);
    }
  }

  function shine(now){
    frame=0;
    if(!menu.open||document.hidden||!paths) return;
    const slow=reduced.matches;
    frame=requestAnimationFrame(shine);
    if(now-then<(slow?75:lean?49:32)) return;
    clock+=Math.min(80,now-then);
    then=now;
    const ctx=layers[3].getContext('2d');
    ctx.clearRect(0,0,W,H);
    ripple(ctx,clock*.001,slow);
    paths.forEach(({stream,link,g,points},i)=>{
      const active=link===focus||(!focus&&link.hasAttribute('aria-current'));
      const time=1-((clock/(slow?11200:active?2780:4100+i*236)+i*.32)%1);
      const [x,y]=stream(time);
      const alpha=Math.min(1,Math.sin(PI*time)*2);
      const curl=(t,weight)=>weight*(sin(8*t+clock*.0022+i)*.68+cos(11*t-clock*.0016)*.32)*(slow?1:8);
      const glowY=y+curl(time,sin(time*PI));
      ctx.globalAlpha=alpha*(active?1:.76);
      stamp(ctx,x,glowY,active?32:18,'255,255,255',.98);
      const [x0,y0]=points[0];
      ctx.beginPath();
      for(let j=0;j<points.length;j++){
        const [u,v,w]=points[j];
        ctx.lineTo(u,v+curl(j/32,w));
      }
      ctx.globalAlpha=active?.24:.13;
      ctx.strokeStyle=g;ctx.lineWidth=active?6:4;ctx.stroke();
      ctx.globalAlpha=active?1:.74;
      ctx.strokeStyle=g;ctx.lineWidth=active?1.4:.7;ctx.stroke();
      ctx.globalAlpha=alpha;
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,glowY,active?2.2:1.4,0,PI*2);ctx.fill();
      if(active) {
        stamp(ctx,x0,y0,7,'141,124,248',.62);
        stamp(ctx,x0,y0,2.5,'255,255,255',1);
      }
    });
    ctx.globalAlpha=1;
  }
  function play(){
    if(!frame) frame=requestAnimationFrame(shine);
  }
  function sync(){
    if(!menu.open||document.hidden){
      cancelAnimationFrame(frame);cancelAnimationFrame(queued);
      frame=queued=0;focus=null;
    }else if(!queued) queued=requestAnimationFrame(paint);
  }
  new MutationObserver(sync).observe(menu,{attributes:true,attributeFilter:['open']});
  if(window.ResizeObserver) new ResizeObserver(sync).observe(nav);
  window.addEventListener('resize',sync,{passive:true});
  document.addEventListener('visibilitychange',sync);
  document.fonts?.ready.then(sync);
  for(const l of links) {
    const light=()=>{focus=l;play()};
    l.addEventListener('pointerenter',light);
    l.addEventListener('pointerdown',light,{passive:true});
    l.addEventListener('focus',light);
    l.addEventListener('pointerleave',()=>{focus=null;play()});
  }
})();
