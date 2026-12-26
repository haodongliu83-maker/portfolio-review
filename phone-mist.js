// Two translucent folds rendered at the size of the open index. A small,
// separate light layer follows their curves without repainting the folds.
(() => {
  const menu = document.querySelector('#menu');
  const nav = menu.querySelector('nav');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const links = [...nav.querySelectorAll('a')];
  const art = document.createElement('div');
  art.className = 'index-mist';
  art.setAttribute('aria-hidden','true');
  const layers = [0,1,2].map(() => art.appendChild(document.createElement('canvas')));
  menu.prepend(art);
  const {PI,sin,cos,pow} = Math;
  const dpi = Math.min(devicePixelRatio || 1,2);
  let W,H,cache,paths,frame=0,queued=0,then=0,focus=null;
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
    const count=main?164:56, samples=main?144:52;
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
      ctx.globalAlpha=(main?.065:.077)*(.72+.28*cos(4*f+seed));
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
      return [b.right-rect.left+10,b.top-rect.top+menu.scrollTop+b.height/2];
    });
    const key=[W,H,JSON.stringify(rows)].join(':');
    if(cache===key) {play();return}
    cache=key;
    const mist=layer(0,dpi), lanes=layer(1,dpi);
    layer(2,Math.min(1.5,dpi));
    const wide=W>H, base=wide?.81:.8;
    const reach=Math.min(W*.32,H*.22);
    const axis=t=>W*base+reach*(.42*cos(t*10-.9)+.20*sin(t*18+1.4)+.22*cos(6*t));
    const path=t=>[axis(t*1.3-.15),H*(t*1.3-.15)];
    const near=t=>[axis(t*1.3-.15)+reach*.41*sin(t*14-1),H*(t*1.3-.15)];
    const back=t=>[W*(1.18-.53*t)+reach*.45*cos(11*t+1),H*(t*1.3-.15)];
    stamp(mist,base*W,.42*H,reach*1.7,'137,163,249',.34);
    stamp(mist,.92*W,.72*H,reach*1.25,'245,156,207',.42);
    veil(mist,back,reach*1.15,['#76ffff','#cbb4ee','#9493ee','#e3b5d7','#aae1fe'],.63,true);
    veil(mist,near,reach*.97,['#abe4ff','#488adb','#996cd4','#e690ba','#ffd5a6','#a4cbff'],2.5,true);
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
      paths.push({link:links[i],stream,tone});
    }
    // A few fine stray threads catch the light beyond the denser folds.
    veil(lanes,path,reach*.53,['#ffffff33','#fff','#e4f6ff','#ffffff','#ffffff57'],.16,true);
    play();
  }

  function shine(now){
    frame=0;
    if(!menu.open||document.hidden||!paths) return;
    const slow=reduced.matches;
    frame=requestAnimationFrame(shine);
    if(now-then<(slow?65:32)) return;
    then=now;
    const ctx=layers[2].getContext('2d');
    ctx.clearRect(0,0,W,H);
    paths.forEach(({stream,link,tone},i)=>{
      const active=link===focus||(!focus&&link.hasAttribute('aria-current'));
      const time=1-((now/(slow?11200:active?2350:4600+i*263)+i*.32)%1);
      const [x,y]=stream(time);
      const alpha=Math.min(1,Math.sin(PI*time)*2);
      ctx.globalAlpha=alpha*(active?1:.76);
      stamp(ctx,x,y,active?25:15,'255,255,255',.98);
      const [x0,y0]=stream(0);
      ctx.beginPath();
      for(let j=0;j<=42;j++){
        const t=j/42;
        const [u,v]=stream(t);
        ctx.lineTo(u,v+sin(6*t+now*.0018+i)*sin(t*PI)*(slow?0:3.2));
      }
      const g=ctx.createLinearGradient(x0,y0,...stream(1));
      g.addColorStop(0,tone+'55');g.addColorStop(.35,tone+'e5');g.addColorStop(.87,'#ffffffcc');g.addColorStop(1,'#ffffff00');
      ctx.globalAlpha=active?1:.74;
      ctx.strokeStyle=g;ctx.lineWidth=active?1.4:.7;ctx.stroke();
      ctx.globalAlpha=alpha;
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,active?2.2:1.4,0,PI*2);ctx.fill();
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
