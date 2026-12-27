// The profile shares the cover's calibrated tilt. Only the disconnected
// crystal planes move. Type never inherits a perspective transform.
(() => {
  const section=document.getElementById('overview');
  const tablet=section?.querySelector('.profile-tablet');
  const source=document.getElementById('phone-profile');
  const atlas=document.getElementById('phone-pieces');
  if(!tablet || !source || !atlas)return;
  const root=document.documentElement;
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  const art=document.createElement('div');
  art.className='profile-sculpture';
  art.setAttribute('aria-hidden','true');
  art.innerHTML='<div class="profile-aura"><canvas></canvas><canvas></canvas></div>'+
    '<div class="profile-far"></div><div class="profile-near"></div>';
  const stone=document.createElement('div');
  stone.className='profile-stone';
  stone.setAttribute('aria-hidden','true');
  stone.innerHTML='<div class="profile-glass"><img alt="" decoding="async"><div class="profile-flare"></div></div>';
  const [aura,far,near]=art.children;
  const glass=stone.firstChild,img=glass.firstChild,light=glass.lastChild;
  let tx=0,ty=0,frame=0,active=false,away=false,ready=false;
  // Cell, centre (percentage), scale, rotation, transmission, depth.
  const chips=[
    [5, 9, 22,12,-31,.56,1],[2,18,16,5,25,.63,0],[6,17,28,3,32,.58,0],
    [0,88,12,20,-13,.84,1],[8,78,19,6,-28,.85,1],[2,94,23,8,62,.66,0],
    [4,70,8,4,31,.58,0],[7,4,39,7,38,.38,0],[3,97,41,13,-28,.63,0],
    [6,91,36,4,8,.75,1],[4,13,93,14,-63,.77,1],[5,26,96,5,22,.64,0],
    [1,92,88,9,31,.6,1],[6,82,94,4,9,.76,0],[8,96,75,6,16,.38,0]
  ];
  function scatter(){
    if(ready)return;
    ready=true;
    chips.forEach(([n,x,y,w,r,alpha,z],i)=>{
      const chip=document.createElement('i');
      chip.style.cssText='left:'+x+'%;top:'+y+'%;width:min('+w+'vw,'+w*5+'px);'+
        'opacity:'+alpha+';--facet-angle:'+r+'deg;--phase:-'+(i*.73)+'s;--wave:'+(3.25+i%6*.64)+'s';
      chip.style.backgroundImage='url("'+atlas.href+'")';
      chip.style.backgroundPosition=(n%3)*50+'% '+Math.floor(n/3)*50+'%';
      (z?near:far).append(chip);
    });
  }
  // Paint each optical band once. Compositor transforms carry the light
  // across the rim; there is no continuous canvas loop during page changes.
  function caustic(canvas,flip){
    const g=canvas.getContext('2d');
    if(!g)return;
    canvas.width=960;canvas.height=560;
    g.scale(2,2);
    if(flip){g.translate(480,280);g.rotate(Math.PI)}
    const ramp=g.createLinearGradient(0,0,480,0);
    for(const [s,c] of [[0,'#478aff00'],[.14,'#71dcff'],[.3,'#92c9ff64'],[.45,'#898bff10'],
        [.6,'#6d90ff38'],[.78,'#ae9eff'],[.9,'#fdbedf'],[1,'#9996f600']])ramp.addColorStop(s,c);
    g.globalCompositeOperation='lighter';
    g.strokeStyle=ramp;
    for(let j=0;j<3;j++){
      g.beginPath();
      g.moveTo(-14,243-26*j);
      g.bezierCurveTo(96,46+64*j,313,305-16*j,502,-41+35*j);
      for(const [w,a] of [[76,.016],[48,.026],[28,.04],[15,.06],[6,.1],[1.4,.34],[.54,.48]]){
        g.lineWidth=w/(1+.38*j);g.globalAlpha=a/(1+1.3*j);g.stroke();
      }
    }
    for(let i=0;i<46;i++){
      const a=(i*.618)%1,b=1-a;
      const x=3*b*b*a*96+3*b*a*a*313+502*a*a*a-14*b*b*b;
      const y=243*b*b*b+3*b*b*a*46+3*b*a*a*305-41*a*a*a+Math.sin(i*7.4)*(i%8)*3;
      const r=i%6===1?9:3;
      const fog=g.createRadialGradient(x,y,0,x,y,r);
      fog.addColorStop(0,'#fff');fog.addColorStop(.2,'#a5d0ff60');fog.addColorStop(1,'#658cff00');
      g.globalAlpha=.62;g.fillStyle=fog;g.fillRect(x-r,y-r,r*2,r*2);
    }
  }
  function move(){
    frame=0;
    if(!active)return;
    const q=calm.matches ? .15 : 1, x=tx*q,y=ty*q;
    const depth=(el,u,v)=>{el.style.transform='translate3d('+x*u+'px,'+y*v+'px,0)'};
    depth(aura,-16,-13);depth(far,-8,-7);depth(near,22,17);
    glass.style.transform='perspective(800px) translate3d('+x*4+'px,'+y*3+'px,0) rotateY('+x*5+'deg) rotateX('+-y*4+'deg)';
    depth(light,10,7);
  }
  function request(){if(active && !frame)frame=requestAnimationFrame(move)}
  function load(){
    if(img.hasAttribute('src') || !art.isConnected)return;
    img.onload=()=>{glass.dataset.lit='';art.dataset.ready='true'};
    img.onerror=()=>{
      if(img.src===source.href && navigator.onLine!==false){img.src=source.href+'?retry=1';return}
      img.removeAttribute('src');
    };
    img.src=source.href;
    if(!ready){caustic(aura.firstChild,false);caustic(aura.lastChild,true)}
    scatter();
  }
  function sync(){
    if(handheldView.matches && !art.isConnected){
      section.prepend(art);tablet.prepend(stone);
    }
    const arrived=section.classList.contains('phone-arrived');
    if(handheldView.matches && (!root.hasAttribute('data-defer-profile') || arrived))load();
    active=handheldView.matches && arrived && !away && !document.hidden &&
      !root.hasAttribute('data-portfolio-loading') && !root.classList.contains('phone-covered') && !phoneDialogOpen();
    section.classList.toggle('profile-live',active);
    if(!active){
      cancelAnimationFrame(frame);frame=0;
      if(!handheldView.matches && art.isConnected){art.remove();stone.remove()}
    }else request();
  }
  const watcher=new MutationObserver(sync);
  watcher.observe(section,{attributes:true,attributeFilter:['class']});
  watcher.observe(root,{attributes:true,attributeFilter:['class','data-portfolio-loading','data-defer-profile']});
  window.addEventListener('portfolio:profile-tilt',({detail})=>{
    tx=detail.x;ty=detail.y;request();
  });
  watchPhoneDialogs(sync);
  handheldView.addEventListener('change',sync);
  calm.addEventListener('change',sync);
  window.addEventListener('online',sync);
  window.addEventListener('pageshow',()=>{away=false;sync()});
  window.addEventListener('pagehide',()=>{away=true;sync()});
  document.addEventListener('visibilitychange',sync);
  sync();
})();
