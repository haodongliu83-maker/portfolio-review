// Resolve a handset's new screen normal in the axes of its first pose.
// Only a bounded two-dimensional offset reaches the glass renderer.
// The portrait can be the first page of a shared link. Its pose must work
// even if no cover, decoder or prism worker has ever been mounted.
const phoneViewpoint=(()=>{
  const hero=document.querySelector('.hero'),profile=document.getElementById('overview');
  const root=document.documentElement;
  const orientation=window.DeviceOrientationEvent;
  const motion=window.DeviceMotionEvent;
  const gate=orientation?.requestPermission ? orientation :
    (!orientation && motion?.requestPermission ? motion : null);
  let plates,fragments,surface,layout,layer,shift,shoulder;
  let requested=false,home=false,portrait=false,away=false;
  let enabled=false,allowed=!gate,ref=null,gravity=null,read=false;
  let ask,note,hide=0,check=0,angle=0,frame=0,initial=0;
  let vx=0,vy=0,px=0,py=0,sentX=0,sentY=0;
  const rad=Math.PI/180;
  const clamp=x=>Math.min(1,Math.max(-1,x));
  // Filter in the handset's coordinates BEFORE applying the high gain.
  // A little play around the last held angle also stabilises off-centre
  // poses. The centre always snaps to a zero target, never a residual tilt.
  let heldX=0,heldY=0;
  function steady(value,held){
    if(Math.abs(value)<.0065)return 0;
    return Math.max(value-.0035,Math.min(held,value+.0035));
  }
  const range=v=>Math.sign(v)*Math.tanh(Math.max(0,Math.abs(v)-.0065)*19.8);
  function offset(el,x,y){
    el.style[shift]=shift==='translate' ? x+'px '+y+'px' : 'translate3d('+x+'px,'+y+'px,0)';
  }
  function resetSurface(){
    for(const el of [plates,fragments,layer])el.style.removeProperty(shift);
    if(shoulder){
      shoulder.style.removeProperty('translate');
      shoulder.style.removeProperty('scale');
    }
  }
  // The cover's worker already interpolates the raw targets. Only the
  // portrait needs a local easing clock, and only until the target settles.
  let profileFrame=0,stamp=0,tx=0,ty=0,xNow=0,yNow=0;
  function easePortrait(now){
    profileFrame=0;
    if(!portrait || document.hidden)return;
    const weight=1-Math.exp(-(stamp ? Math.min(64,now-stamp) : 1000/60)/64);
    xNow+=(tx-xNow)*weight;
    yNow+=(ty-yNow)*weight;
    if(Math.abs(tx-xNow)+Math.abs(ty-yNow)<.002){
      xNow=tx;yNow=ty;
      stamp=0;
    }else{
      stamp=now;
      profileFrame=requestAnimationFrame(easePortrait);
    }
    window.dispatchEvent(new CustomEvent('portfolio:profile-tilt',{detail:{x:xNow,y:yNow}}));
  }
  function aimPortrait(force){
    const x=clamp(vx+px),y=clamp(vy+py);
    if(!force && Math.abs(x-tx)+Math.abs(y-ty)<=.006 &&
       !(x===0 && tx!==0 || y===0 && ty!==0))return;
    tx=x;ty=y;
    if(!profileFrame)profileFrame=requestAnimationFrame(easePortrait);
  }
  function apply(){
    frame=0;
    if(!home)return;
    const x=clamp(vx+px), y=clamp(vy+py);
    const instance=surface();
    if(instance){
      instance.worker.postMessage({tilt:[x,y]});
    }
    if(instance?.painted){
      if(plates.style[shift])resetSurface();
    }else{
      // Native full-length films in older WebViews follow the same input.
      const left=Math.max(0,-x);
      offset(plates,x*19-(shoulder?0:left*3),y*15);
      if(shoulder){
        offset(shoulder,-left*23+Math.max(0,x)*10,-left*3-Math.max(0,y)*11);
        shoulder.style.scale=String(1+left*.112);
      }
      offset(fragments,x*14,y*9);
      offset(layer,-x*56,-y*39);
    }
    sentX=x;sentY=y;
  }
  function updateCover(force){
    if(!home || frame)return;
    const x=clamp(vx+px),y=clamp(vy+py);
    if(!force && Math.abs(x-sentX)+Math.abs(y-sentY)<=.006)return;
    // The worker owns the frame clock. Give it the newest target directly,
    // even when layout or native scroll has delayed a main-thread frame.
    const instance=surface();
    if(instance?.painted){
      if(plates.style[shift])resetSurface();
      instance.worker.postMessage({tilt:[x,y]});
      sentX=x;sentY=y;
    }else frame=requestAnimationFrame(apply);
  }
  function schedule(force=false){
    if(portrait)aimPortrait(force);
    if(home)updateCover(force);
  }
  function move(x,y){
    const a=angle*rad;
    heldX=steady(x*Math.cos(a)+y*Math.sin(a),heldX);
    heldY=steady(y*Math.cos(a)-x*Math.sin(a),heldY);
    vx=range(heldX);
    vy=range(heldY);
    schedule(home && ((vx===0 && sentX!==px)||(vy===0 && sentY!==py)));
  }
  function pose(e){
    if(!enabled||initial||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
    const a=(Number.isFinite(e.alpha)?e.alpha:0)*rad,b=e.beta*rad,g=e.gamma*rad;
    const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cg=Math.cos(g),sg=Math.sin(g);
    if(!ref){
      read=true;
      window.removeEventListener('devicemotion',accelerometer);
      ref=[ca*cg-sa*sb*sg,sa*cg+ca*sb*sg,-cb*sg,-sa*cb,ca*cb,sb];
    }
    const x=ca*sg+sa*sb*cg,y=sa*sg-ca*sb*cg,z=cb*cg;
    move(x*ref[0]+y*ref[1]+z*ref[2],-(x*ref[3]+y*ref[4]+z*ref[5]));
  }
  function accelerometer(e){
    const g=e.accelerationIncludingGravity;
    if(!enabled||initial||ref||!g||![g.x,g.y,g.z].every(Number.isFinite))return;
    const l=Math.hypot(g.x,g.y,g.z);
    if(l<7.6||l>12.2)return;
    if(!gravity)gravity=[g.x/l,g.y/l,g.z/l];
    const sign=gravity[2]<0?-1:1;
    move((gravity[0]-g.x/l)*sign,(g.y/l-gravity[1])*sign);
  }
  function zero(){
    angle=screen.orientation?.angle??window.orientation??0;
    ref=gravity=null;
    heldX=heldY=vx=vy=px=py=0;
    schedule(true);
  }
  function rotate(){
    // Some phones fire both orientation events as the viewport turns.
    if(!initial)zero();
    clearTimeout(initial);
    initial=setTimeout(()=>{
      initial=0;
      read=false;
      zero();
      listen();
    },380);
  }
  let touchX=0,touchY=0,contact,profileBox;
  function follow(e){
    if(!e.isPrimary || e.pointerType!=='touch' || e.target.closest('a,button'))return;
    // Reuse the measured stage. Reading viewport dimensions here can
    // force layout in the middle of the first swipe.
    const second=e.currentTarget===profile;
    if(second && e.type==='pointerdown')profileBox={w:innerWidth,h:innerHeight};
    const box=second ? profileBox : layout();
    if(!box)return;
    if(e.type==='pointerdown'){
      contact=e.currentTarget;
      // Keep the current tilt when a thumb lands to start scrolling.
      touchX=read||gravity ? e.clientX : box.w*.5;
      touchY=read||gravity ? e.clientY : box.h*.5;
    }
    if(second && (contact!==profile || movingOnPhone(performance.now())))return up();
    const dx=e.clientX-touchX,dy=e.clientY-touchY;
    // A native pan cancels its pointer. Do not add a brief second tilt
    // to the sensor while the browser is deciding to start that pan.
    if((read||gravity) && Math.abs(dy)>=Math.abs(dx)){
      px=py=0;
      schedule();
      return;
    }
    const strength=(read||gravity) ? .36 : .86;
    px=dx/box.w*strength;
    py=dy/box.h*strength;
    schedule();
  }
  function up(){
    contact=profileBox=null;
    px=py=0;
    schedule();
  }
  function listen(){
    if(!enabled||!allowed||!window.isSecureContext)return;
    window.addEventListener('deviceorientation',pose,{passive:true});
    if(motion && (!motion.requestPermission||gate)){
      clearTimeout(check);
      check=setTimeout(()=>{
        if(enabled&&!read)window.addEventListener('devicemotion',accelerometer,{passive:true});
      },orientation?1350:0);
    }
  }
  function hint(text){
    if(!note){
      note=document.createElement('span');
      note.className='tilt-note';
      note.setAttribute('role','status');
      (portrait?profile:hero).append(note);
    }
    note.textContent=text;
    clearTimeout(hide);
    hide=setTimeout(()=>{note.remove();note=null},2200);
  }
  // Some browsers expose requestPermission even with existing access.
  // Querying the two permissions never opens a browser prompt.
  async function permission(){
    if(!gate || ask || allowed || !window.isSecureContext)return;
    try{
      const states=await Promise.all(['accelerometer','gyroscope'].map(
        name=>navigator.permissions.query({name}).then(item=>item.state)));
      if(!enabled||ask)return;
      if(states.every(state=>state==='granted')){
        allowed=true;
        listen();
        return;
      }
      if(states.includes('denied'))return;
    }catch{}
    if(!enabled||ask||allowed)return;
    ask=document.createElement('button');
    ask.type='button';
    ask.className='tilt-opt-in';
    ask.setAttribute('aria-label','开启体感视差');
    ask.innerHTML='<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><g transform="rotate(18 12 12)"><rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/></g><path d="M3 11q-.8-4 3-7m15 9q.8 4-3 7"/></svg>体感';
    ask.addEventListener('click',async()=>{
      if(!enabled||ask.disabled)return;
      ask.disabled=true;
      try{allowed=(await gate.requestPermission())==='granted'}catch{allowed=false}
      ask.remove();
      if(allowed){zero();listen()}
      if(enabled)hint(allowed?'轻倾手机，感受视差':'可轻触画面移动水晶');
    });
    (portrait?profile:hero).append(ask);
  }
  let keepUntil=0;
  function bindTouch(target,on){
    const method=on?'addEventListener':'removeEventListener';
    target[method]('pointerdown',follow,{passive:true});
    target[method]('pointermove',follow,{passive:true});
    target[method]('pointerup',up);
    target[method]('pointercancel',up);
    if(!on && contact===target)up();
  }
  function sync(){
    const open=handheldView.matches && !away && !document.hidden &&
      !root.hasAttribute('data-portfolio-loading') && !root.classList.contains('phone-covered');
    const nextHome=open && requested;
    const nextPortrait=open && !!profile?.classList.contains('phone-arrived');
    const homeChange=home!==nextHome,profileChange=portrait!==nextPortrait;
    if(!homeChange && !profileChange)return;
    home=nextHome;
    portrait=nextPortrait;
    if(homeChange){
      bindTouch(hero,home);
      if(!home){
        cancelAnimationFrame(frame);
        frame=0;
        resetSurface();
      }
    }
    if(profileChange){
      bindTouch(profile,portrait);
      if(!portrait){
        cancelAnimationFrame(profileFrame);
        profileFrame=stamp=0;
      }
    }
    const run=home||portrait;
    // Move the same opt-in, including a pending permission request, with
    // the reader. There is never a second prompt when changing chapters.
    if(run){
      const host=portrait?profile:hero;
      if(ask && !ask.disabled && ask.parentElement!==host)host.append(ask);
      if(note && note.parentElement!==host)host.append(note);
    }
    if(enabled===run){
      if(homeChange && home)updateCover(true);
      if(profileChange && portrait)aimPortrait(true);
      return;
    }
    enabled=run;
    if(enabled){
      if(performance.now()<keepUntil && angle===(screen.orientation?.angle??window.orientation??0)){
        // A short round trip is still the same viewing angle.
        schedule(true);
      }else{
        zero();
        read=false;
      }
      permission();
      listen();
      screen.orientation?.addEventListener?.('change',rotate);
      window.addEventListener('orientationchange',rotate);
    }else{
      window.removeEventListener('deviceorientation',pose);
      window.removeEventListener('devicemotion',accelerometer);
      window.removeEventListener('orientationchange',rotate);
      screen.orientation?.removeEventListener?.('change',rotate);
      clearTimeout(check);clearTimeout(initial);clearTimeout(hide);
      initial=0;
      ask?.remove();
      note?.remove();note=null;
      px=py=0;
      keepUntil=!away && !document.hidden && (profileChange || surface?.()?.painted) ? performance.now()+1600 : 0;
      if(!keepUntil)ref=gravity=null;
    }
  }
  // Reuse the chapter's existing intersection hysteresis (20% in, 2% out).
  // Neither the scroll handler nor the sensor reads layout to decide visibility.
  const state=new MutationObserver(sync);
  if(profile)state.observe(profile,{attributes:true,attributeFilter:['class']});
  state.observe(root,{attributes:true,attributeFilter:['class','data-portfolio-loading']});
  handheldView.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>{away=true;sync()});
  window.addEventListener('pageshow',()=>{away=false;sync()});
  sync();
  return (stage,panes,chips,getSurface,getLayout)=>{
    plates=panes;fragments=chips;surface=getSurface;layout=getLayout;
    layer=document.createElement('div');
    layer.className='phone-afterglow';
    stage.prepend(layer);
    shift='translate' in layer.style ? 'translate':'transform';
    shoulder=shift==='translate' && plates.querySelector('.crystal-plate--assemble');
    return {
      on(run){requested=run;sync()},
      refresh(){updateCover(true)}
    };
  };
})();

function mountHeroShards() {
  const stage = document.querySelector('.hero-shards');
  const plates = [...stage.querySelectorAll('.crystal-plate')];
  const posters = plates.map(plate => {
    const poster = plate.querySelector('.crystal-poster');
    if (poster) return poster;
    // A cached copy of the previous page can request the updated bundle.
    const old = plate.querySelector('video');
    const image = new Image();
    image.className = 'crystal-poster';
    image.alt = '';
    image.src = old.poster;
    image.dataset.desktop = old.dataset.src;
    image.dataset.film = old.dataset.src.replace('assets/crystal-','facet-').replace('.mp4','-v1.webp');
    old.replaceWith(image);
    return image;
  });
  const videos = [], films = [];
  // Keep the same full films when a phone turns sideways.
  const narrow = handheldView;
  const artSize = [1672, 941];
  const ns = 'http://www.w3.org/2000/svg';
  const surfaces = [];
  // Width/height and four diagonal supports of each sprite's alpha outline.
  const cuts = {
    1:[114/400,1.57,1.59,1.53,1.50], 2:[155/388,1.39,1.87,1.58,1.06],
    3:[106/400,1.56,1.51,1.41,1.50], 4:[126/400,1.62,1.50,1.45,1.49],
    5:[165/385,1.27,1.26,1.23,1.28], 7:[150/400,1.40,1.45,1.44,1.31],
    8:[124/400,1.47,1.48,1.27,1.38],
    9:[174/400,1.79,1.72,1.19,1.34], 10:[118/400,1.60,1.48,1.56,1.75],
    11:[200/400,1.18,1.30,1.79,1.72], 12:[121/400,1.49,1.27,1.67,1.72],
    13:[131/400,1.55,1.56,1.49,1.71], 14:[171/390,1.78,1.66,1.36,1.50],
    15:[151/400,1.14,1.76,1.71,.97], 16:[163/400,1.11,1.44,1.60,1.32],
  };
  const splinters = [
    // Art, parent, preferred position on its outline, nominal length and tilt.
    [1,0,.28,.99,225,64], [2,3,.40,.09,205,68], [4,1,.84,.74,183,54],
    [3,2,.96,.73,190,-37], [5,0,.57,.82,150,42], [8,3,-.34,.69,150,92],
    [11,2,-.04,.74,122,-19], [10,1,.61,.04,121,-119], [16,0,.45,.92,108,47],
    [7,3,.68,.03,113,71], [12,2,.40,1.03,103,-48], [9,1,1.02,.78,96,33],
    [13,0,.97,.30,94,74], [14,3,.18,.86,90,110],
    [3,0,.18,1.09,74,64], [5,2,.02,.91,64,-33], [4,1,.66,.92,74,49],
    [7,3,.82,-.04,65,61], [15,2,.85,1.02,62,-46], [2,1,.38,.03,57,-126],
    [1,0,.64,.75,58,54], [4,3,.30,.16,52,77],
  ].map(([art,parent,x,y,length,angle]) => {
    const [ratio,...corners] = cuts[art];
    return {
      art,parent,x:x+(Math.random()-.5)*.06,y:y+(Math.random()-.5)*.055,
      length,ratio,corners,angle:angle+(Math.random()-.5)*16,
      dx:(Math.random()-.5)*8,dy:(Math.random()-.5)*6,
      period:10+Math.random()*7,delay:-Math.random()*16,
    };
  });

  // Choose the strongest facets first. The companion cuts taper away
  // along two diagonals, leaving the strokes of the greeting untouched.
  // Cell, length, apparent tilt, opacity, portrait and landscape anchors (%).
  const phoneCuts = [
    [ 0,70,-24,.78,31,32,21,42], [ 1,65,-27,.76,54,70,78,59],
    [ 7,48,-38,.88,88,35,82,53], [12,49, 39,.95,14,86,14,87],
    [19,44,-29,.69,46,27,29,34], [22,40,-21,.70,71,67,70,66],
    [ 3,36,-35,.70,14,38,10,47], [24,35, 25,.72,28,90,25,90],
    [ 2,39,-16,.72,87,61,72,79], [11,30,-45,.82,94,30,91,48],
    [ 5,28, 52,.64, 7,80, 6,80], [31,26,-26,.68,54,23,33,28],
    [13,24,-58,.90, 7,43, 6,52], [26,20,-17,.62,83,40,87,59],
    [14,26, 36,.93,41,74,31,76], [ 8,22,-44,.85,93,56,75,75],
    [ 4,21,-29,.58,50,19,35,23], [28,21, 28,.62,38,81,28,83],
    [ 9,17, 55,.85, 6,60, 6,71], [ 6,16,-39,.69,94,39,91,63]
  ];

  function rotate(x,y,degrees) {
    const a = degrees * Math.PI / 180;
    return [x*Math.cos(a)-y*Math.sin(a), x*Math.sin(a)+y*Math.cos(a)];
  }
  const cross = (a,b,c) => (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
  function hull(points) {
    const sorted = points.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
    function edge(ordered) {
      const result = [];
      for (const p of ordered) {
        while (result.length >= 2 && cross(result[result.length-2],result[result.length-1],p)<=0) result.pop();
        result.push(p);
      }
      result.pop();
      return result;
    }
    return edge(sorted).concat(edge([...sorted].reverse()));
  }
  // All obstacles are convex. Starting at the top-left vertex puts their
  // outgoing edge directions in sorted order, once per shape.
  function orderedEdges(poly) {
    let start = 0;
    for (let i=1; i<poly.length; i++) {
      const [x,y] = poly[i], [sx,sy] = poly[start];
      if (y < sy || (y === sy && x < sx)) start = i;
    }
    return poly.map((_,i) => {
      const [x,y] = poly[(start+i)%poly.length];
      const [u,v] = poly[(start+i+1)%poly.length];
      const angle = Math.atan2(v-y,u-x);
      return {x,y,angle:angle < 0 ? angle+2*Math.PI : angle};
    });
  }
  // Minkowski sum of an obstacle and a reflected footprint. Merging edges
  // avoids sorting a cloud of every pair of vertices for every trial.
  function forbiddenRegion(a,b) {
    const points = [];
    let i=0, j=0;
    while (i<a.length || j<b.length) {
      const p=a[i] || a[0], q=b[j] || b[0];
      points.push([p.x+q.x,p.y+q.y]);
      if (j===b.length || (i<a.length && p.angle<q.angle)) i++;
      else if (i===a.length || q.angle<p.angle) j++;
      else { i++; j++; }
    }
    return {points,box:bounds(points)};
  }
  const rectangle = (l,t,r,b) => [[l,t],[r,t],[r,b],[l,b]];
  function plateSweep(plate, index) {
    const style = getComputedStyle(plate);
    const number = key => parseFloat(style.getPropertyValue(key));
    const shape = optics[index].outline, box = bounds(shape);
    const w = plate.offsetWidth, h = plate.offsetHeight, x = plate.offsetLeft, y = plate.offsetTop;
    const poses = [[0,0,0], [number('--drift-x'),number('--drift-y'),number('--turn')],
      [number('--return-x'),number('--return-y'),number('--return-turn')]];
    return hull(poses.flatMap(([dx,dy,turn]) => shape.map(([u,v]) => {
      const [rx,ry] = rotate(((u-box.left)/box.width-.52)*w, ((v-box.top)/box.height-.56)*h, turn);
      return [x + .52*w + dx + rx, y + .56*h + dy + ry];
    })));
  }
  const display = stage.querySelector('.crystal-plates');
  const cluster = document.createElement('div');
  cluster.className = 'small-crystals';
  Object.assign(cluster.style, {animationName:'crystal-float', animationDuration:'13.4s',
    animationDelay:'-3.1s', animationDirection:'alternate', animationTimingFunction:'ease-in-out',
    animationIterationCount:'infinite'});
  cluster.style.setProperty('--turn','0deg');

  const phonePieces = [];
  let mobileSurface, mobileLayout, viewpoint, nativeOnly=false;
  const calmGlass=matchMedia('(prefers-reduced-motion:reduce)');
  function placePhoneGems(w,h,polygons) {
    const portrait = h>=w;
    const scale = portrait ? Math.min(w/360,h/586,1.52) : Math.min(w/680,h/430,1);
    const offsets = [[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1],[1,1],[-1,-1],
      [2,0],[-2,0],[0,2],[0,-2],[2,-1],[-2,1],[1,-2],[-1,2]];
    // A short list of local alternatives replaces the desktop's scan lines.
    // Test each elongated gem against the swept silhouettes and live text.
    const barriers = polygons.filter(poly=>poly.length).map(poly=>poly.map(([x,y],i)=>{
      const [u,v] = poly[(i+1)%poly.length], d = Math.hypot(u-x,v-y);
      const nx=(v-y)/d, ny=(x-u)/d;
      return {nx,ny,limit:x*nx+y*ny};
    }));
    const placed = [];
    for (const [cell,size,tilt,glass,px,py,lx,ly] of phoneCuts) {
      const cx=(portrait ? px : lx)*w/100, cy=(portrait ? py : ly)*h/100;
      const [ux,uy]=rotate(1,0,tilt);
      // The long face fills ~86% of a square tile and is twice as wide
      // as it is deep. Project its ellipse onto each separating axis.
      const extent=(x,y)=>.45*Math.sqrt(.25+.75*(x*ux+y*uy)**2);
      const planes=barriers.map(edges=>edges.map(({nx,ny,limit})=>({
        nx,ny,limit,reach:extent(nx,ny)
      })));
      let position;
      for (const shrink of [1,.80,.63]) {
        const length=size*scale*shrink;
        if (length<11) break;
        const mx=extent(1,0)*length+7, my=extent(0,1)*length+7;
        for (const [dx,dy] of offsets) {
          const x=cx+dx*12*scale,y=cy+dy*12*scale;
          if (x<mx || x>w-mx || y<my || y>h-my) continue;
          if (planes.some(edges=>!edges.some(p=>x*p.nx+y*p.ny>p.limit+length*p.reach+6))) continue;
          if (placed.some(g=>{
            const vx=x-g.x,vy=y-g.y,d=Math.hypot(vx,vy);
            return d<6 || d<6+length*extent(vx/d,vy/d)+g.length*g.extent(vx/d,vy/d);
          })) continue;
          position={x,y,length,cell,glass,tilt,extent};
          break;
        }
        if (position) break;
      }
      if (position) placed.push(position);
    }
    // Read the film planes while the layout is still clean. Moving all the
    // small pieces first used to force a second layout on every rotation.
    mobileLayout=measurePhonePlates(w,h,placed);
    // The four foreground cuts have independent orbits. Smaller distant
    // fragments sharing a current move on a single tightly bounded layer.
    cluster.style.left=cluster.style.top='0';
    cluster.style.animationName='none';
    const currents=[];
    const elements = placed.map(({x,y,length,cell,glass,tilt})=>{
      const atlas=cell<16, ice=atlas && cell>=7;
      const angle=tilt+(atlas ? (cell%2 ? -90 : 90) : 1);
      let piece=phonePieces[cell];
      if (!piece) {
        piece=phonePieces[cell]=document.createElement('span');
        piece.className='phone-gem'+(atlas?' phone-gem--facet':'')+(ice?' phone-gem--ice':'');
        const style=piece.style;
        style.setProperty('--cell',atlas ? (cell%5)*25+'% '+Math.floor(cell/5)*50+'%' :
          (cell%4)*100/3+'% '+Math.floor((cell-16)/4)*100/3+'%');
        style.setProperty('--angle',angle+'deg');
        style.setProperty('--glass',Math.min(.97,glass+.045));
        style.setProperty('--float-time',9.6+(cell*7%13)*.53+'s');
        style.setProperty('--float-delay',-1.8-(cell*11%19)*.74+'s');
        style.setProperty('--float-x',((cell%2 ? -1 : 1)*(2+cell%4*.5))+'px');
        style.setProperty('--float-y',((cell%3 ? 1 : -1)*(2.8+cell%5*.46))+'px');
        style.setProperty('--roll',(cell%2 ? -1 : 1)*(3+cell%5)+'deg');
      }
      // On the coloured sheet only, the first row sits 12% below centre.
      // Correct in the gem's rotated coordinates, keeping the ice art intact.
      const [ox,oy]=!atlas && cell<20 ? rotate(0,length*.12,angle) : [0,0];
      piece.style.left=(x-ox)+'px';piece.style.top=(y-oy)+'px';
      piece.style.width=(atlas ? length*cuts[cell+(cell<5?1:2)][0] : length)+'px';
      piece.style.height=length+'px';
      if(![0,1,7,12].includes(cell)) {
        let flow=currents.find(item=>Math.hypot(item.x-x,item.y-y)<Math.max(74*scale,45));
        if(!flow) {
          const plane=document.createElement('span');
          plane.className='phone-current';
          plane.style.left=x+'px';plane.style.top=y+'px';
          for(const key of ['--float-time','--float-delay','--float-x','--float-y']) {
            plane.style.setProperty(key,piece.style.getPropertyValue(key));
          }
          plane.style.setProperty('--roll',cell%2?'1.6deg':'-1.6deg');
          currents.push(flow={x,y,plane});
        }
        piece.style.left=(x-ox-flow.x)+'px';
        piece.style.top=(y-oy-flow.y)+'px';
        flow.plane.append(piece);
        return null;
      }
      return piece;
    }).filter(Boolean);
    elements.push(...currents.map(item=>item.plane));
    if (!cluster.isConnected) display.append(cluster);
    if (elements.length!==cluster.childElementCount || elements.some((e,i)=>e!==cluster.children[i])) cluster.replaceChildren(...elements);
    mobileSurface?.worker.postMessage({layout:mobileLayout});
  }
  function measurePhonePlates(w,h,placed){
    // Read geometry only on an actual layout change. The worker can then
    // animate every facet without measuring or writing the document again.
    const dpr=Math.min(devicePixelRatio||1,2.75,Math.sqrt(1650000/(w*h)));
    const copy=stage.parentElement.querySelector('.greet-composition');
    return {
      w,h,dpr,calm:calmGlass.matches,
      copyW:copy.offsetWidth,copyH:copy.offsetHeight,
      plates:plates.map((plate,i)=>{
        const style=getComputedStyle(plate),num=k=>parseFloat(style.getPropertyValue(k));
        const width=plate.offsetWidth,height=plate.offsetHeight;
        return {width,height,x:plate.offsetLeft+width*.5,y:plate.offsetTop+height*.5,
          outline:optics[i].outline,tipIndex:[4,0,4,0][i],axis:[-.39,-.68,.49,.34][i],
          spin:num('--turn')*Math.PI/180,dx:num('--drift-x'),dy:num('--drift-y')};
      }),
      pieces:placed.map(({cell,x,y,length,tilt,glass})=>({cell,x,y,length,glass:Math.min(.98,glass+.07),
        angle:(tilt+(cell<16 ? (cell%2 ? -90 : 90) : 1))*Math.PI/180,
        ratio:cell<16?cuts[cell+(cell<5?1:2)][0]:1}))
    };
  }

  let layoutStamp = '';
  function placeSplinters() {
    const useSheet = narrow.matches;
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const clearanceX = useSheet ? 7 : Math.max(28,Math.min(53,innerWidth*.0345));
    const clearanceY = useSheet ? 7 : Math.max(20,Math.min(35,innerHeight*.0365));
    const fixedObstacles = plates.map(plateSweep);
    const stageBox = stage.getBoundingClientRect();
    for (const el of document.querySelectorAll('.greet-word,.greet-line .english-caption,.greeting .overline,.greeting .manifesto,.portfolio-nav,.portfolio-header,#header-sound,.signature--desktop,.hero-bottom .explore')) {
      if (!useSheet && el.classList.contains('portfolio-header')) continue;
      const box = el.getBoundingClientRect();
      if (!box.width) continue;
      const y = el.closest('.portfolio-header,.music-wizard') ? box.top : box.top-stageBox.top;
      fixedObstacles.push(rectangle(box.left-stageBox.left-clearanceX, y-clearanceY,
        box.right-stageBox.left+clearanceX, y+box.height+clearanceY));
    }
    const bottomBar = document.querySelector('.hero-bottom').getBoundingClientRect();
    const divider = bottomBar.height ? bottomBar.top-stageBox.top : h;
    const stamp = [w,h,useSheet,divider,JSON.stringify(fixedObstacles)].join('|');
    if (stamp===layoutStamp) return;
    layoutStamp = stamp;
    if (useSheet) return placePhoneGems(w,h,fixedObstacles);
    const unit = Math.min(w/1440,h/900,1.35);
    const travel = Math.min(1,Math.max(.65,unit));
    const driftX = 14*travel, driftY = 8*travel;
    // Neighbouring fragments share this main drift. Only their independent
    // sway contributes to spacing between them, so local trails can stay dense.
    const obstacles = fixedObstacles.filter(poly => poly.length).map(poly => orderedEdges(hull(poly.flatMap(([x,y]) =>
      [[x-driftX,y-driftY],[x+driftX,y+driftY]]))));
    const step = Math.max(5,Math.min(10,h/130));
    const result = [];
    const trials = [[1,true],[.90,true],[1,false],[.78,true],[.77,false],[.62,false],[.5,false]];
    for (const spec of splinters) {
      const plate = plates[spec.parent];
      const margin = 3.5;
      const tx = plate.offsetLeft+plate.offsetWidth*spec.x;
      const ty = plate.offsetTop+plate.offsetHeight*spec.y;
      const dx = spec.dx*travel, dy = spec.dy*travel;
      for (const [scale,local] of trials) {
        const length = spec.length*unit*scale;
        // Four diagonal supports measured from the artwork's alpha keep the
        // beveled tips in the calculation without reserving empty corners.
        const [br,bl,tl,tr] = spec.corners;
        const contour = [[1,1-tr],[1,br-1],[br-1,1],[1-bl,1],
          [-1,bl-1],[-1,1-tl],[1-tl,-1],[tr-1,-1]];
        // Extra pixels cover the rim and rotation between extreme poses.
        const hw = length*spec.ratio/2+margin, hh = length/2+margin;
        const footprint = hull([-1,1].flatMap(s => contour.map(([x,y]) => {
          const [rx,ry] = rotate(x*hw,y*hh,spec.angle+2*s);
          return [rx+s*dx,ry+s*dy];
        })));
        // Each convex obstacle expanded by the reflected footprint is the
        // complete region forbidden to the moving fragment's center.
        const reflected = orderedEdges(footprint.map(([u,v]) => [-u,-v]));
        const forbidden = obstacles.map(poly => forbiddenRegion(poly,reflected));
        const bb = bounds(footprint);
        let nearest, best = Infinity;
        const edgeReach = Math.min(36,length*.23);
        const minX = Math.max(-bb.left-edgeReach,local && spec.parent%2===1 ? w*.48 : -Infinity);
        const maxX = Math.min(w-bb.left-bb.width+edgeReach,local && spec.parent%2===0 ? w*.52 : Infinity);
        // Every convex obstacle blocks one interval per scan line; choosing the
        // nearest point in the remaining gaps avoids testing a full pixel grid.
        const firstY = -bb.top-edgeReach;
        const lastY = divider-2-bb.top-bb.height-clearanceY-driftY;
        if (firstY>lastY || minX>maxX) continue;
        // Start at the anchor and work outwards. Once the vertical distance
        // alone exceeds our best score, no remaining row can improve it.
        const lastRow = Math.floor((lastY-firstY)/step);
        let up = Math.min(lastRow, Math.max(-1,Math.floor((ty-firstY)/step)));
        let down = up+1;
        while (up>=0 || down<=lastRow) {
          const above = down>lastRow || (up>=0 && ty-firstY <= step*(up+down)/2);
          const y = firstY + (above ? up-- : down++)*step;
          const verticalCost = (y-ty)**2;
          if (verticalCost>best) break;
          const spans = [];
          for (const {points,box} of forbidden) {
            if (y<box.top || y>box.top+box.height || maxX<box.left || minX>box.left+box.width) continue;
            let left=Infinity, right=-Infinity;
            for (let i=0;i<points.length;i++) {
              const [ax,ay]=points[i], [bx,by]=points[(i+1)%points.length];
              if ((ay<y && by<y) || (ay>y && by>y)) continue;
              if (ay===by) {left=Math.min(left,ax,bx);right=Math.max(right,ax,bx);continue;}
              const x = ax+(y-ay)*(bx-ax)/(by-ay);
              left=Math.min(left,x); right=Math.max(right,x);
            }
            if (right>=minX && left<=maxX) spans.push([left-.5,right+.5]);
          }
          spans.sort((a,b)=>a[0]-b[0]);
          spans.push([maxX+1,Infinity]);
          let start=minX;
          for (const [left,right] of spans) {
            const end=Math.min(maxX,left);
            if (end>=start) {
              const x = Math.max(start,Math.min(end,tx));
              const score = (x-tx)**2 + verticalCost;
              if (score<best || (score===best && y<nearest[1])) {best=score;nearest=[x,y];}
            }
            start=Math.max(start,right);
            if (start>maxX) break;
          }
        }
        if (!nearest) continue;
        const [x,y] = nearest;
        result.push({spec,x,y,length,dx,dy});
        obstacles.push(orderedEdges(footprint.map(([u,v])=>[x+u,y+v])));
        break;
      }
    }
    cluster.style.left = -driftX+'px';
    cluster.style.top = -driftY+'px';
    cluster.style.animationName='crystal-float';
    cluster.style.animationDuration = '13.4s';
    cluster.style.setProperty('--drift-x',2*driftX+'px');
    cluster.style.setProperty('--drift-y',2*driftY+'px');
    const elements = [];
    for (const {spec,x,y,length,dx,dy} of result) {
      const url = 'assets/splinter-' + spec.art + '.webp';
      let piece = spec.element;
      if (!piece) {
        piece = spec.element = document.createElement('span');
        piece.className = 'small-crystal';
        if (spec.art >= 9) piece.classList.add('small-crystal--clear');
        piece.dataset.origin = plates[spec.parent].classList[1];
        piece.style.setProperty('--angle',spec.angle+'deg');
        piece.style.setProperty('--float-delay',spec.delay+'s');
        piece.style.setProperty('--facet','url("'+url+'")');
        const image = document.createElement('img');
        image.alt = ''; image.draggable = false; image.src = url;
        piece.append(image);
      }
      piece.style.left=x+'px'; piece.style.top=y+'px';
      piece.style.setProperty('--float-time',spec.period+'s');
      piece.style.height=length+'px'; piece.style.width=(length*spec.ratio)+'px';
      piece.style.setProperty('--float-x',dx+'px');
      piece.style.setProperty('--float-y',dy+'px');
      elements.push(piece);
    }
    if (!cluster.isConnected) display.append(cluster);
    if (elements.length!==cluster.childElementCount || elements.some((e,i)=>e!==cluster.children[i])) cluster.replaceChildren(...elements);
  }
  // Silhouettes and video apertures traced from the approved optics artwork.
  const optics = [
    {
      outline: [[0,0],[242,0],[549,109],[616,201],[619,210],[565,233],[61,448],[0,369]],
      aperture: [[85,0],[224,0],[375,88],[451,180],[231,264],[143,165]],
      fractures: 'M61 448l28-58 32-26 17-38m-51 77 21-12 29-31m481-150-73-22-35-26m43 30-37 10-28-4',
    },
    {
      outline: [[1142,423],[1259,224],[1338,176],[1605,65],[1573,268],[1293,418]],
      aperture: [[1321,238],[1577,101],[1547,262],[1330,379],[1303,349]],
      fractures: 'M1605 65l-39 57-8 26-31 38m44-69-27 11-20 18m-382 277 51-38 29-5 32-20m-63 31 23-30',
    },
    {
      outline: [[109,489],[113,485],[406,649],[482,720],[493,746],[441,834],[188,709],[159,642]],
      aperture: [[163,526],[394,657],[470,732],[441,779],[279,724],[203,675]],
      fractures: 'M113 485l37 63 23 16 14 35m-42-61 4 31 10 22m282 243-25-41-29-21-16-26m60 72 13-36-10-19',
    },
    {
      outline: [[1060,745],[1151,597],[1386,481],[1671,418],[1671,940],[1638,940],[1387,868],[1162,778]],
      aperture: [[1161,662],[1352,564],[1492,514],[1587,535],[1504,689],[1277,772],[1093,746]],
      fractures: 'M1060 745l64-31 26-24 43-19m-63 38 35 3 21-12m485-282-60 29-38 43-42 18m71-57-31 2-25 16',
    },
  ];

  function bounds(points) {
    const x = points.map(point => point[0]);
    const y = points.map(point => point[1]);
    const left = Math.min(...x), top = Math.min(...y);
    return {left, top, width: Math.max(...x)-left, height: Math.max(...y)-top};
  }
  const percent = n => (n*100).toFixed(3)+'%';
  function polygon(points, box) {
    return 'polygon('+points.map(([x,y]) => percent((x-box.left)/box.width)+' '+percent((y-box.top)/box.height)).join(', ')+')';
  }

  function preparePlate(plate, {outline, aperture, fractures}) {
    const box = bounds(outline);
    const opening = bounds(aperture);
    const media = plate.querySelector('.crystal-window');
    plate.style.aspectRatio = box.width+' / '+box.height;
    if (!CSS.supports('aspect-ratio: 1 / 1')) {
      plate.style.height = 'calc(var(--plate-size) * '+(box.height/box.width)+')';
    }
    plate.style.setProperty('--cut',polygon(outline,box));
    plate.style.setProperty('--aperture',polygon(aperture,box));
    plate.style.setProperty('--art-size',percent(artSize[0]/box.width)+' '+percent(artSize[1]/box.height));
    plate.style.setProperty('--art-position',percent(box.left/(artSize[0]-box.width))+' '+percent(box.top/(artSize[1]-box.height)));
    media.style.setProperty('--window-left',percent((opening.left-box.left)/box.width));
    media.style.setProperty('--window-top',percent((opening.top-box.top)/box.height));
    media.style.setProperty('--window-width',percent(opening.width/box.width));
    media.style.setProperty('--window-height',percent(opening.height/box.height));

    const stone = document.createElement('span');
    stone.className = 'crystal-stone';
    const detail = svg('svg', {viewBox:`${box.left} ${box.top} ${box.width} ${box.height}`, focusable:'false'});
    detail.append(svg('path',{
      d:fractures, fill:'none', stroke:'#d6defa', 'stroke-width':.9, 'stroke-opacity':.64,
      'stroke-linecap':'round', 'stroke-linejoin':'round'
    }));
    stone.append(detail);

    const rim = document.createElement('span');
    rim.className = 'crystal-rim';
    const path = outline.map(([x,y]) => ((x-box.left)/box.width*1000).toFixed(2)+' '+((y-box.top)/box.height*1000).toFixed(2));
    const stencil = '<svg xmlns="'+ns+'" viewBox="0 0 1000 1000" preserveAspectRatio="none"><path d="M'+path.join('L')+'Z" fill="none" stroke="white" stroke-width="3.3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>';
    rim.style.setProperty('--rim-mask','url("data:image/svg+xml,'+encodeURIComponent(stencil)+'")');
    // Let the deep colour of the original optical plate return gradually
    // towards the perimeter. A static mask keeps the film centre unobstructed.
    const polish = [[305,.12],[225,.18],[158,.24],[110,.36],[66,.58],[34,1]]
      .map(([width,opacity])=>'<path d="M'+path.join('L')+'Z" stroke-width="'+width+'" opacity="'+opacity+'"/>').join('');
    const frame = '<svg xmlns="'+ns+'" viewBox="0 0 1000 1000" preserveAspectRatio="none" fill="none" stroke="white" stroke-linejoin="round">'+polish+'</svg>';
    stone.style.setProperty('--polish','url("data:image/svg+xml,'+encodeURIComponent(frame)+'")');
    const edge = document.createElement('span');
    edge.className = 'crystal-edge-light';
    // Keep the facets registered with the source silhouette, even as it
    // rotates. Long faces catch the key light differently from their ends.
    const bevel = svg('svg',{class:'crystal-bevel',viewBox:detail.getAttribute('viewBox'),display:'none'});
    const inset = outline.map(([x,y],i) => {
      const depth = [.23,.11,.21,.14,.18][i%5];
      return [x+(box.left+box.width*.5-x)*depth,y+(box.top+box.height*.5-y)*depth];
    });
    const id='bevel-'+plates.indexOf(plate);
    const spectrum=svg('linearGradient',{id,gradientUnits:'userSpaceOnUse',
      x1:box.left,y1:box.top,x2:box.left+box.width,y2:box.top+box.height*.35});
    for (const [offset,color,opacity] of [
      [0,'#4337b4',.18],[.19,'#6acbff',.73],[.24,'#f8ffff',1],[.34,'#aa8ef7',.2],
      [.54,'#140e48',.73],[.72,'#ceaaff',.33],[.83,'#ffdda1',.85],[.86,'#fffaff',1],[1,'#8779ea',.27]
    ]) spectrum.append(svg('stop',{offset,'stop-color':color,'stop-opacity':opacity}));
    const defs = svg('defs',{});
    defs.append(spectrum);
    bevel.append(defs);
    outline.forEach(([x,y],i) => {
      const next = (i+1)%outline.length;
      const [u,v] = outline[next];
      if (Math.hypot(u-x,v-y) < box.width*.15) return;
      const light = (u-x + (v-y)*.6)/Math.hypot(u-x,v-y);
      bevel.append(svg('polygon',{
        points:[outline[i],outline[next],inset[next],inset[i]].join(' '),
        fill:light>0 ? (u>x ? '#7cdbff' : '#ffaff6') : '#140736',
        opacity:.08+.12*Math.abs(light)
      }));
      // A tapered return on each cut avoids a uniform outline over the glass.
      const p=[x*.64+u*.36,y*.64+v*.36];
      bevel.append(svg('polygon',{points:[p,inset[next],inset[i]].join(' '),
        fill:'url(#'+id+')',opacity:.14+.26*Math.abs(light)}));
      bevel.append(svg('polyline',{points:[p,inset[next],inset[i]].join(' '),fill:'none',
        stroke:'url(#'+id+')','stroke-opacity':.88,'stroke-width':1.6}));
    });
    bevel.append(svg('polygon',{class:'phone-border',points:outline.join(' '),fill:'none',
      stroke:'url(#'+id+')','stroke-width':1.6,'stroke-linejoin':'round'}));
    edge.append(bevel,rim);
    plate.append(stone, edge);
    return {surface:detail, outline};
  }

  function makeSurface(plate, video) {
    const media = video.parentElement;
    const canvas = document.createElement('canvas');
    canvas.className = 'crystal-film';
    const ctx = canvas.getContext('2d');
    if(!ctx) return () => {};
    media.append(canvas);
    let lastTime = -1;
    let lastWidth = 0, lastHeight = 0;
    let geometry;
    let ready = false;
    function frame() {
      if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) return;
      const width = plate.clientWidth;
      const fit = Math.min(devicePixelRatio,1.18,670/Math.max(1,width));
      const w = Math.max(1,Math.round(width*fit));
      const h = Math.max(1,Math.round(plate.clientHeight*fit));
      if(lastWidth!==w || lastHeight!==h) {
        canvas.width=w;
        canvas.height=h;
        lastWidth=w;
        lastHeight=h;
        const vw=video.videoWidth, vh=video.videoHeight;
        const fitInside=Math.min(w/vw,h/vh);
        const iw=Math.max(1,Math.round(vw*fitInside)), ih=Math.max(1,Math.round(vh*fitInside));
        const padX=(w-iw)/2,padY=(h-ih)/2;
        const extent=padX>0?w:h;
        const pad=Math.max(padX,padY)/extent;
        const shade=padX>0?ctx.createLinearGradient(0,0,w,0):ctx.createLinearGradient(0,0,0,h);
        for(const [stop,opacity] of [[0,.56],[pad,0],[1-pad,0],[1,.56]]) {
          shade.addColorStop(stop,'rgba(8,13,34,'+opacity+')');
        }
        geometry={iw,ih,padX,padY,vw,vh,shade};
        lastTime=null;
      }
      if (lastTime === video.currentTime) return;
      lastTime=video.currentTime;
      const {iw,ih,padX,padY,vw,vh,shade}=geometry;
      // Keep the center at its source aspect ratio. Extend only the outermost
      // pixels into the facets so a product or subtitle is never painted twice.
      const image = video, sx = 0, sy = 0;
      ctx.drawImage(image,sx,sy,vw,vh,padX,padY,iw,ih);
      if(padY>0) {
        ctx.drawImage(image,sx,sy,vw,1,0,0,w,padY+.5);
        ctx.drawImage(image,sx,sy+vh-1,vw,1,0,padY+ih-.5,w,padY+.5);
      } else if(padX>0) {
        ctx.drawImage(image,sx,sy,1,vh,0,0,padX+.5,h);
        ctx.drawImage(image,sx+vw-1,sy,1,vh,padX+iw-.5,0,padX+.5,h);
      }
      ctx.fillStyle=shade;
      ctx.fillRect(0,0,w,h);
      if (ready) return;
      ready = true;
      media.classList.add('is-composited');
    }
    video.addEventListener('loadeddata',()=>{if(!narrow.matches)frame()});
    return frame;
  }

  function svg(name, attributes) {
    const element=document.createElementNS(ns,name);
    for(const [key,value] of Object.entries(attributes)) element.setAttribute(key,value);
    return element;
  }
  const lightSurfaces = plates.map((plate,index)=>preparePlate(plate,optics[index]));
  const light = createCrystalLight(stage.querySelector('#crystal-light'),lightSurfaces,cluster);
  placeSplinters();
  let pendingLayout = 0;
  function queueLayout() {
    if (!pendingLayout) pendingLayout = requestAnimationFrame(() => {
      pendingLayout = 0;
      placeSplinters();
    });
  }
  const layoutObserver = new ResizeObserver(queueLayout);
  layoutObserver.observe(stage);
  layoutObserver.observe(document.querySelector('.greet-composition'));
  document.fonts.ready.then(queueLayout);
  stage.classList.add('is-ready');

  let active;
  let frameId=0;
  let lastDraw=0;
  function drawFilm(now) {
    frameId=0;
    if(!active || narrow.matches) return;
    if(now-lastDraw>=33) {
      for(const surface of surfaces) surface();
      lastDraw=now;
    }
    frameId=requestAnimationFrame(drawFilm);
  }
  function syncFilm() {
    cancelAnimationFrame(frameId);
    frameId=0;
    if(narrow.matches) return;
    if(!surfaces.length) {
      plates.forEach((plate,i)=>surfaces.push(makeSurface(plate,videos[i])));
    }
    for(const surface of surfaces) surface();
    if(active) frameId=requestAnimationFrame(drawFilm);
  }
  // In QQ keep the glass itself in the page. An OffscreenCanvas can report a
  // successful draw without ever presenting it to the in-app compositor.
  // Native animated images each hold one complete, independent film.
  let filmTimer=0;
  // [width, height, x, original width] in source pixels. Match the
  // aperture cut in tools/build-mobile-films.cjs --qq. Keep the fade in
  // the original 16:9 coordinate system even when the bottom is cropped.
  const paneCrops = [[236,138,48,384],[200,180,106,320],[240,162,36,288],[320,172,16,384]];
  function queueFilm(ms) {
    filmTimer=setTimeout(()=>{filmTimer=0;mountFilms()},ms);
  }
  function mountFilms() {
    if (!active || !narrow.matches || filmTimer) return;
    document.documentElement.removeAttribute('data-qq-optics');
    const qq = qqPhone();
    if (qq && films.length < posters.length && movingOnPhone(performance.now())) {
      queueFilm(155);
      return;
    }
    while (films.length < posters.length) {
      const slot = qq ? [0,3,1,2][films.length] : films.length;
      const poster=posters[slot];
      const film = new Image();
      film.alt = '';
      film.className = 'facet-film';
      film.decoding = 'async';
      film.draggable = false;
      if (qq) {
        // A lazy image doesn't hold the WebView's navigation progress open.
        film.loading = 'lazy';
        film.fetchPriority = films.length < 2 ? 'auto' : 'low';
      }
      const media = poster.parentElement;
      media.append(film);
      films.push(film);
      const src = poster.dataset.film;
      let cropped = qq && src.startsWith('facet-') && CSS.supports('clip-path','polygon(0 0,100% 0,0 100%)');
      if (cropped) {
        const [w,h,x,full] = paneCrops[slot], ratio = full*9/16/h;
        Object.assign(film.style,{
          left:percent(x/full),width:percent(w/full),aspectRatio:w+' / '+h,
          transform:'translate3d(0,'+percent(-ratio/2)+',0)',
          webkitMaskSize:'100% '+percent(ratio),maskSize:'100% '+percent(ratio)
        });
      }
      let retries = 0;
      film.onload = () => {
        if (!film.isConnected || !film.naturalWidth) return;
        media.classList.add('has-film');
        window.dispatchEvent(new Event('portfolio:film'));
      };
      film.onerror = () => {
        if (!film.isConnected) return;
        media.classList.remove('has-film');
        if (cropped) {
          cropped=false;
          film.removeAttribute('style');
          film.src=src;
          return;
        }
        if (retries++) return;
        const retry = () => { if (film.isConnected) film.src = src + '?retry=1'; };
        if (navigator.onLine) setTimeout(retry,750);
        else window.addEventListener('online',retry,{once:true});
      };
      film.src = cropped ? src.replace(/^facet-/,'pane-') : src;
      // Separate decoder starts, even on a warm cache. Scrolling away
      // cancels the next start. Resume with the same elements on return.
      if (qq && films.length < posters.length) {
        queueFilm(230);
        break;
      }
    }
  }
  // A single offscreen WebGL canvas owns all four mobile film tracks.
  // Keep the native full-length animations as a warm visual fallback for
  // embedded browsers without workers, WebCodecs or transferable canvases.
  // Only expose a resumed surface after its first complete home pose.
  // A delayed worker can still recover over the original optical plates.
  function homeFrame(){
    window.dispatchEvent(new Event('portfolio:home-frame'));
  }
  window.addEventListener('portfolio:home-fallback',()=>{
    if(!active || !mobileSurface?.painted)return;
    stage.classList.remove('prism-live');
    mobileSurface.painted=false;
    mobileSurface.run(true);
  });
  function leaveMobileSurface() {
    if(!mobileSurface)return;
    mobileSurface.finishOpening?.();
    mobileSurface.uncover?.();
    const {worker,canvas,timer,observer}=mobileSurface;
    mobileSurface=null;
    observer?.disconnect();
    clearTimeout(timer);
    worker.terminate();
    canvas.remove();
    stage.classList.remove('prism-live');
  }
  // CSS paints these exact images while the shaders initialise. An Image
  // joins the document's pending request even with a cold HTTP cache.
  // Transfer each decoded bitmap once, without a canvas copy or rescale.
  async function shareMap(worker,path){
    let bitmap;
    try{
      const image=new Image();
      image.decoding='async';
      image.fetchPriority='high';
      image.src=path;
      await image.decode();
      bitmap=await createImageBitmap(image,{premultiplyAlpha:'none'});
      worker.postMessage({path,bitmap},[bitmap]);
    }catch{
      bitmap?.close();
      worker.postMessage({path,bitmap:null});
    }
  }
  // Let all four original streams decode a complete first composite, then keep
  // their clocks at the beginning while the opaque opening owns the screen.
  function primeSurface(instance) {
    if(!document.getElementById('folio-load')?.wave?.staging)return;
    const worker=instance.worker;
    worker.postMessage({standby:true});
    window.addEventListener('portfolio:roll-film',()=>{
      if(mobileSurface===instance&&instance.worker===worker)worker.postMessage({standby:false});
    },{once:true});
  }
  // A cold swipe owns the optical plates until the reader returns. Keep
  // the four stream heads and worker, but don't replace the visible scene
  // with a late frame from the top of the page. Live films keep running.
  function guardOpening(instance){
    if(!document.getElementById('folio-load')?.opening)return;
    const run=instance.run;
    let away=false;
    function move(event){
      const next=(event.type==='portfolio:pan'?event.detail:scrollY)>0;
      if(next===away)return;
      away=next;
      if(active)instance.run(true);
    }
    instance.run=on=>{
      instance.parked=away;
      run(on&&!away);
    };
    instance.finishOpening=()=>{
      window.removeEventListener('portfolio:pan',move);
      window.removeEventListener('scroll',move);
      instance.run=run;
      instance.finishOpening=null;
    };
    window.addEventListener('portfolio:pan',move);
    window.addEventListener('scroll',move,{passive:true});
    away=scrollY>0;
  }
  function startMobileSurface() {
    if(qqPhone() && /Android/i.test(navigator.userAgent) && !nativeOnly && mobileLayout &&
       (window.VideoDecoder || window.ImageDecoder) && window.Path2D){
      const canvas=document.createElement('span');
      canvas.className='phone-prism';
      const instance=mobileSurface={canvas,timer:0,worker:{postMessage(){},terminate(){}},
        run(on){
          clearTimeout(instance.timer);
          // Once imported, the renderer owns the progress-aware watchdog.
          if(on && !instance.worker.run)instance.timer=setTimeout(fail,16000);
          instance.worker.run?.(on);
          alignBack();
        }};
      // The first frame already covers the entire viewport with opaque
      // colour. Don't ask QQ to sample a second fixed copy underneath it.
      // Restore that copy before the first pixel of the next chapter enters.
      const root=document.documentElement;
      let covered=false,unlock=0,arrival;
      function revealBack(){
        if(covered){covered=false;root.removeAttribute('data-qq-cover')}
      }
      function alignBack(){
        if(!active || !instance.painted || unlock || !qqPhone() || scrollY>0)revealBack();
        else if(!covered){covered=true;root.setAttribute('data-qq-cover','')}
      }
      function touch(){
        if(!active || root.hasAttribute('data-qq-scene') || instance.painted && !scrollY)return;
        revealBack();
        clearTimeout(unlock);
        unlock=setTimeout(()=>{unlock=0;alignBack()},680);
      }
      window.addEventListener('touchstart',touch,{passive:true});
      window.addEventListener('scroll',alignBack,{passive:true});
      instance.uncover=()=>{
        arrival?.cancel();
        arrival=null;
        root.removeAttribute('data-qq-glass');
        clearTimeout(unlock);
        window.removeEventListener('touchstart',touch);
        window.removeEventListener('scroll',alignBack);
        revealBack();
      };
      function fail(){
        if(mobileSurface!==instance)return;
        leaveMobileSurface();
        nativeOnly=true;
        stage.classList.toggle('is-held',!active);
        viewpoint?.refresh();
        mountFilms();
      }
      function completeMix(){
        if(mobileSurface!==instance)return;
        stage.classList.add('prism-live');
        root.setAttribute('data-qq-glass','');
        arrival?.cancel();
        arrival=null;
        instance.painted=true;
        instance.worker.joinScene();
        alignBack();
        homeFrame();
        viewpoint?.refresh();
      }
      function present(){
        if(mobileSurface!==instance||instance.parked)return;
        instance.finishOpening?.();
        clearTimeout(instance.timer);
        if(instance.painted){homeFrame();return}
        if(arrival)return;
        // If QQ's first opaque frame arrives late, mix it over the four
        // stills. Keep both layers in the cover until the mix completes.
        const panel=document.getElementById('folio-load');
        if(panel?.opening&&!panel.wave?.staging&&active&&!scrollY&&canvas.animate&&
           !matchMedia('(prefers-reduced-motion:reduce)').matches){
          arrival=canvas.animate([{opacity:0},{opacity:1}],{duration:190,easing:'ease-in-out',fill:'both'});
          arrival.onfinish=completeMix;
        }else completeMix();
        window.dispatchEvent(new Event('portfolio:film'));
      }
      display.append(canvas);
      guardOpening(instance);
      instance.run(active);
      import('./qq-glass-v1.js?v=fa1ddd6a6439').then(({createGlass})=>{
        if(mobileSurface!==instance)return;
        instance.worker=createGlass({shareMap,cadence:phoneRefresh.period,canvas,layout:mobileLayout,posters,optics,crops:paneCrops,fail,present});
        primeSurface(instance);
        instance.run(active);
        viewpoint?.refresh();
      }).catch(fail);
      return;
    }
    if(qqPhone() || nativeOnly || !mobileLayout || !window.Worker || !window.VideoDecoder ||
       !window.OffscreenCanvas || !HTMLCanvasElement.prototype.transferControlToOffscreen) {
      mountFilms();
      return;
    }
    const canvas=document.createElement('canvas');
    const fallback=()=>{
      if(mobileSurface && mobileSurface.canvas!==canvas)return;
      leaveMobileSurface();
      nativeOnly=true;
      stage.classList.toggle('is-held',!active);
      viewpoint?.refresh();
      if(active && narrow.matches) mountFilms();
    };
    try {
      canvas.className='phone-prism';
      const output=canvas.transferControlToOffscreen();
      const worker=new Worker('phone-prism.js?v=88148feaeece');
      const instance=mobileSurface={worker,canvas,timer:0,run(on){
        clearTimeout(instance.timer);
        if(on && !instance.painted)instance.timer=setTimeout(fallback,15000);
        worker.postMessage({run:on});
      }};
      worker.onerror=fallback;
      worker.onmessage=({data})=>{
        if(mobileSurface!==instance)return;
        if(data.type==='map'){shareMap(worker,data.path);return}
        if(data.type==='progress'){
          if(active && !instance.painted){
            clearTimeout(instance.timer);
            instance.timer=setTimeout(fallback,15000);
          }
          return;
        }
        if(data.type==='fallback'){fallback();return;}
        if(data.type!=='painted' && data.type!=='resumed')return;
        if(instance.parked)return;
        instance.finishOpening?.();
        homeFrame();
        if(instance.painted)return;
        instance.painted=true;
        clearTimeout(instance.timer);
        stage.classList.add('prism-live');
        viewpoint?.refresh();
        window.dispatchEvent(new Event('portfolio:film'));
      };
      display.append(canvas);
      guardOpening(instance);
      worker.postMessage({canvas:output,layout:mobileLayout,share:!!(window.createImageBitmap && Image.prototype.decode)},[output]);
      primeSurface(instance);
      // Cull only fully offscreen pixels. A margin protects rapid reversals.
      if(window.IntersectionObserver){
        instance.observer=new IntersectionObserver(list=>{
          if(mobileSurface!==instance)return;
          const entry=list[list.length-1];
          worker.postMessage({visible:entry.intersectionRatio});
        },{threshold:[0,.12,.24,.36,.48,.60,.72,.84,1]});
        instance.observer.observe(stage.closest('#home'));
      }
      instance.run(active);
    } catch {fallback()}
  }
  calmGlass.addEventListener?.('change',()=>{
    if(!narrow.matches || !mobileLayout)return;
    mobileLayout.calm=calmGlass.matches;
    mobileSurface?.worker.postMessage({layout:mobileLayout});
  });
  function mountDesktop() {
    if (videos.length) return;
    for (const poster of posters) {
      const video = document.createElement('video');
      video.muted = video.defaultMuted = video.loop = video.playsInline = true;
      video.preload = 'none';
      video.poster = poster.src;
      video.dataset.src = poster.dataset.desktop;
      poster.parentElement.append(video);
      videos.push(video);
    }
  }
  function playClip(video) {
    if (!video.hasAttribute('src')) {
      const path = video.dataset.src;
      const pending = window.portfolioHeroFilm?.(path);
      if (pending) {
        pending.then(url=>{
          if(!active || narrow.matches || !video.isConnected || video.hasAttribute('src')) return;
          video.src = url;
          playClip(video);
        });
        return;
      }
      video.src = window.portfolioMedia?.(path) || path;
    }
    video.play().catch(()=>{});
  }
  function syncClips() {
    if (!active || !narrow.matches) {
      clearTimeout(filmTimer);
      filmTimer=0;
    }
    if (narrow.matches) {
      for (const video of videos.splice(0)) {
        video.pause();
        video.removeAttribute('src');
        video.load();
        video.parentElement.classList.remove('is-composited');
        video.remove();
      }
      if (surfaces.length) {
        stage.querySelectorAll('.crystal-film').forEach(canvas=>canvas.remove());
        surfaces.length = 0;
      }
      if(mobileSurface)mobileSurface.run(active);
      else if(active)startMobileSurface();
      viewpoint??=phoneViewpoint(stage,display,cluster,()=>mobileSurface,()=>mobileLayout);
      viewpoint.on(active);
      if(active && !mobileSurface)homeFrame();
    } else {
      viewpoint?.on(false);
      leaveMobileSurface();
      for (const film of films.splice(0)) {
        film.parentElement.classList.remove('has-film');
        film.remove();
      }
      mountDesktop();
      for (const video of videos) {
        if (active) playClip(video);
        else video.pause();
      }
    }
    syncFilm();
  }
  // A resize callback may read narrow.matches before change is delivered.
  matchMedia(narrow.media).addEventListener('change',()=>{
    stage.classList.toggle('is-held',!active);
    placeSplinters();
    syncClips();
  });
  window.addEventListener('resize',()=>{
    if(!active && !narrow.matches) for(const surface of surfaces) surface();
  },{passive:true});

  return {
    light,
    setActive(next) {
      if (active===next) return;
      active=next;
      if(active || !mobileSurface?.painted) stage.classList.toggle('is-held',!active);
      syncClips();
    }
  };
}
