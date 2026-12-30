// Only the mobile profile owns this scene. The floating planes share the
// calibrated tilt with the cover and never move the live typography.
(() => {
  const section=document.getElementById('overview');
  const story=section?.querySelector('.profile-story');
  const source=document.getElementById('phone-profile');
  const atlas=document.getElementById('phone-pieces');
  if(!story || !source || !atlas)return;
  const root=document.documentElement;
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  const art=document.createElement('div');
  art.className='profile-sculpture';
  art.setAttribute('aria-hidden','true');
  art.innerHTML='<div class="profile-air"></div><canvas class="profile-sky"></canvas>'+
    '<div class="profile-far"></div><div class="profile-near"></div>';
  const [air,canvas,far,near]=art.children;
  const years=section.querySelector('.profile-years');
  const heading=section.querySelector('h3');
  let tx=0,ty=0,frame=0,active=false,away=false,loaded=false;
  let paint,previous=0,time=0,dirty=true,queued=false,unavailable=false;
  let priming=false,preflight=0,retryWarm=0;
  const opening=document.getElementById('folio-load');
  const moving=()=>assistedPageY!==null || movingOnPhone(performance.now()) || opening?.classList.contains('fl-cut');
  const gaps=new Float32Array(4);
  const smoke=source.art ||= new Image();
  smoke.decoding='async';
  smoke.fetchPriority='high';
  const plates=[source.facets || new Image(),atlas.art || new Image()];
  // The first two zones sit above and beside the identity, then the
  // crossing, the page margins and the open space below the last line.
  // Each tuple gives the atlas cell, position in the zone, size, roll
  // from horizontal, depth and transmission. Draw distant splinters first.
  // The elongated cuts use the 5×3 cover atlas. Starting at 16 the
  // softer cuts run across a 6×3 profile sheet. Each cut appears once.
  const clusters=[
    [[25,31,64,10,-21,-.48,.55],[7,40,34,6,19,.12,.64],[33,50,65,3.7,27,-.22,.36],
     [16,62,37,12.5,-12,.83,.82],[10,74,50,6,-27,.16,.76]],
    [[17,16,46,11.5,14,.76,.83],[28,20,20,6.8,-42,-.44,.52],[9,10,68,9,-38,.15,.66],
     [0,83,7,19,-44,.99,.91],[24,77,38,9,21,.30,.70],[32,90,61,9,35,-.5,.37],
     [19,88,83,4.5,34,.52,.50]],
    [[18,24,52,10,4,-.37,.61],[31,32,31,3.6,20,.52,.36],[22,76,65,5.4,-33,-.27,.50]],
    [[12,93,18,8,52,-.6,.49],[27,89,61,4.2,-30,.32,.40],[8,15,68,7,-58,-.31,.55]],
    [[26,24,40,5,-36,-.62,.47],[3,30,65,19,-27,.99,.90],[14,44,60,11,-9,.32,.69],
     [30,56,81,5.6,43,-.47,.53],[23,71,42,13.6,27,.60,.81],[20,83,22,7,25,-.56,.52],
     [21,70,77,5,42,-.19,.46],[4,15,74,6,-25,.24,.57],[29,51,27,3.6,-34,-.61,.43]]
  ];
  const chips=clusters.flatMap((list,zone)=>list.map(row=>[...row,zone])).sort((a,b)=>a[5]-b[5]);
  const poses=new Float32Array(chips.length*12),spares=[];
  let revision=0;
  function placeChip(i){
    const k=i*12;
    Object.assign(spares[i].style,{left:poses[k]*100+'%',top:poses[k+1]*100+'%',
      width:poses[k+2]*100*(chips[i][0]<16 ? .5 : 1)+'%',opacity:poses[k+7]});
  }
  function scatter(){
    if(loaded)return;
    loaded=true;
    // Keep each fallback sheet at its assigned pose. A cold sheet can
    // finish halfway through the second flick, before WebGL is ready.
    plates.forEach((image,i)=>{
      if(!image.complete || !image.naturalWidth)art.classList.add(i?'await-gems':'await-facets');
    });
    // A non-WebGL browser keeps the same composition and tilt.
    chips.forEach(([n,x,y,size,angle,z,alpha],i)=>{
      const chip=document.createElement('i'),long=n<16,cell=long?n:n-16,cols=long?5:6;
      if(long)chip.className='long-cut';
      chip.style.cssText='opacity:'+alpha+';--cut:'+(angle+(long?90:0))+'deg;--phase:-'+i*.73+'s;--period:'+(3.6+i%7*.61)+'s';
      chip.style.backgroundImage='url("'+(long?'assets/mobile/facets.webp':atlas.href)+'")';
      chip.style.backgroundPosition=(cell%cols)*100/(cols-1)+'% '+Math.floor(cell/cols)*50+'%';
      (z>.36?near:far).append(chip);spares.push(chip);
    });
    if(!plates[0].src)plates[0].src='assets/mobile/facets.webp';
    if(!plates[1].src)plates[1].src=atlas.href;
    // The section has already been measured. Apply its saved coordinates
    // to the spare planes without forcing a new layout after 27 inserts.
    if(revision)spares.forEach((_,i)=>placeChip(i));
    else fit();
    if(!smoke.src)smoke.src=source.href;
  }
  function compose(w,h,end,start,yearsEnd,top,nameWidth){
    const wide=w>h,unit=Math.min(w,h*.62,470)/100;
    const room=[[0,start],[start,yearsEnd],[yearsEnd,top],[top,end],[end,h]];
    const halfText=Math.max(nameWidth/2,w*.21);
    chips.forEach(([n,x,y,size,angle,z,alpha,zone],i)=>{
      const [a,b]=room[zone],height=b-a;
      let px=x*w*.01,py=a+y*height*.01;
      const span=Math.min(size*unit,height*(zone===0 ? .58:zone===1 ? .54:zone===4 ? .64:.41));
      if(wide && (zone===0 || zone===4))px=(x<50?x*.64:100-(100-x)*.64)*w*.01;
      if(wide && zone===1)py=Math.max(py,span*.81+3);
      const half=span*.48;
      const lean=Math.min(w*.135,h*.084)*z;
      let dx=lean,dy=lean*.57;
      if(zone===1){
        const safe=Math.max(3,Math.abs(px-w*.5)-halfText-half-4);
        dx=Math.sign(lean)*Math.min(Math.abs(lean),safe);
      }else if(zone===3){
        dx=lean*.19;
      }else{
        const safe=Math.max(1,Math.min(py-a,b-py)-half*.73-3);
        dy=Math.sign(lean)*Math.min(Math.abs(dy),safe);
      }
      // Keep the foreground out of the opt-in and audio controls on short pages.
      if(zone===1 && px<w*.3 && !wide)py=Math.max(76+span*.55,py);
      const dim=height<43&&zone===0 ? .26:1;
      poses.set([px/w,py/h,span/w,span/h,angle*Math.PI/180,n,z,alpha*dim,dx/w,dy/h,unit/w,unit/h],i*12);
      if(spares[i])placeChip(i);
    });
    revision++;
  }
  // Measure only after a layout change. Scroll and tilt transforms must not
  // change the height of the reading area or shift the two light paths.
  function offset(node){
    let y=0;
    for(let el=node;el && el!==section;el=el.offsetParent)y+=el.offsetTop;
    return y;
  }
  function fit(){
    if(!art.isConnected)return;
    const w=art.clientWidth,h=art.clientHeight;
    if(!w || !h)return;
    const scale=Math.min(devicePixelRatio||1,2,Math.sqrt((qqPhone()?475000:675000)/(w*h)));
    const cw=Math.round(w*scale),ch=Math.round(h*scale);
    // Measure the complete text stack once before touching any of the
    // 27 spare planes. Interleaving the reads forces multiple layouts.
    const top=offset(heading),end=offset(story)+story.offsetHeight;
    const start=offset(section.querySelector('#overview-label')),yearsEnd=offset(years)+years.offsetHeight;
    const nameWidth=section.querySelector('#overview-title').offsetWidth;
    if(canvas.width!==cw)canvas.width=cw;
    if(canvas.height!==ch)canvas.height=ch;
    compose(w,h,end,start,yearsEnd,top,nameWidth);
    gaps[0]=(yearsEnd+top)*.5/h;
    gaps[1]=(end+.47*(h-end))/h;
    gaps[2]=top/h;gaps[3]=end/h;
    air.style.setProperty('--cross',gaps[0]*100+'%');
    air.style.setProperty('--tide',gaps[1]*100+'%');
    dirty=true;request();
  }
  let linking;
  function renderer(){
    const gl=canvas.getContext('webgl2',{alpha:true,depth:false,stencil:false,antialias:false,powerPreference:'low-power'});
    if(!gl)return;
    if(!linking){
      const program=gl.createProgram();
      const parallel=gl.getExtension('KHR_parallel_shader_compile');
      for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(type);
        gl.shaderSource(shader,code);gl.compileShader(shader);
        gl.attachShader(program,shader);gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      linking={program,parallel};
    }
    const {program,parallel}=linking;
    // LINK_STATUS and uniform lookup can otherwise wait for the entire GPU
    // queue, including the wave and the first four decoded film frames.
    if(parallel && !gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR))return;
    linking=null;
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
      console.warn('Profile light',gl.getProgramInfoLog(program));gl.deleteProgram(program);return;
    }
    gl.useProgram(program);
    const loc=name=>gl.getUniformLocation(program,name);
    const scene=loc('scene'),eye=loc('eye'),stars=loc('stars'),gap=loc('gap');
    // Crossfade the real tail of the desktop smoke over its first fifth once.
    // Adjacent texels at the wrap now have the same direction and velocity.
    const plate=document.createElement('canvas'),g=plate.getContext('2d');
    const w=smoke.naturalWidth,h=smoke.naturalHeight,overlap=Math.round(w*.22);
    plate.width=w-overlap;plate.height=h;
    g.drawImage(smoke,0,0);
    const tail=document.createElement('canvas'),brush=tail.getContext('2d');
    tail.width=overlap;tail.height=h;
    brush.drawImage(smoke,-plate.width,0);
    const fade=brush.createLinearGradient(0,0,overlap,0);
    fade.addColorStop(0,'#fff');fade.addColorStop(.22,'#fffd');fade.addColorStop(.78,'#fff2');fade.addColorStop(1,'#fff0');
    brush.globalCompositeOperation='destination-in';brush.fillStyle=fade;
    brush.fillRect(0,0,overlap,h);g.drawImage(tail,0,0);
    function texture(unit,map){
      const tex=gl.createTexture();
      gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,unit<2?gl.REPEAT:gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,unit===1?gl.REPEAT:gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      if(unit===1)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,64,64,0,gl.RGBA,gl.UNSIGNED_BYTE,map);
      else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,map);
      if(unit>1){
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      }
    }
    let seed=41973;
    const noise=Uint8Array.from({length:64*64*4},()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>24;
    });
    texture(0,plate);texture(1,noise);
    gl.uniform1i(loc('weave'),0);gl.uniform1i(loc('field'),1);
    gl.clearColor(0,0,0,0);gl.enable(gl.BLEND);
    const cuts=loc('chips[0]'),cutMix=loc('cutMix');
    let seen=0,mapped=false,uploaded=0,mixAt=null;
    function bindCuts(){
      // A late sheet must not upload and generate two sets of mipmaps on
      // the same swipe frame. CSS keeps the original cuts and tilt until
      // the complete pair is ready, even on a quick return from the doors.
      if(mapped || !plates[uploaded].complete || !plates[uploaded].naturalWidth)return;
      if(moving() && !calm.matches)return;
      texture(2+uploaded,plates[uploaded]);
      if(++uploaded<2){request();prime();return}
      gl.uniform1i(loc('facets'),2);gl.uniform1i(loc('gems'),3);
      mapped=true;
      if(active && !calm.matches){
        // Late atlases dissolve over the moving fallback in the same pose.
        mixAt=time;
        art.dataset.mixing='';
      }else art.dataset.cuts='ready';
    }
    return (t,x,y)=>{
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4f(scene,canvas.width,canvas.height,t,Math.min(1.6,canvas.width/650));
      gl.uniform4fv(gap,gaps);gl.uniform2f(eye,x,y);
      gl.blendFunc(gl.ONE,gl.ONE);
      gl.uniform1i(stars,0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,210,5);
      gl.uniform1i(stars,1);gl.drawArrays(gl.POINTS,0,149);
      bindCuts();
      if(mapped){
        const mix=mixAt===null || calm.matches ? 1 : Math.min(1,(t-mixAt)/.22);
        gl.uniform1f(cutMix,mix);
        if(mixAt!==null && mix===1){
          art.dataset.cuts='ready';
          delete art.dataset.mixing;
          mixAt=null;
        }
        if(seen!==revision){gl.uniform4fv(cuts,poses);seen=revision}
        gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform1i(stars,2);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,chips.length);
      }
    };
  }
  // Reuse the real canvas. Stage the program and each original atlas on
  // separate frames behind the cover, without advancing any entrance clock.
  // A late shared weave may arrive after a double swipe. Let the portals
  // use it first. The arrival observer resumes a suspended link on return.
  const needed=()=>section.classList.contains('phone-arrived') || (priming && scrollY<innerHeight);
  function prime(){
    if(!priming || active || preflight || !paint || art.dataset.cuts)return;
    preflight=requestAnimationFrame(()=>{
      preflight=0;
      if(!paint || !priming || active || away || document.hidden || !art.isConnected || !needed() || moving())return;
      paint(time,tx,ty);
      art.dataset.lit='';
    });
  }
  function prepare(){
    if(!loaded || !art.isConnected || !handheldView.matches || queued || paint || unavailable || !smoke.naturalWidth || !needed())return;
    queued=true;
    const warm=()=>{
      queued=false;
      if(!art.isConnected || away || document.hidden || !handheldView.matches || paint || !needed())return;
      // A late texture should not force a shader link during a finger drag.
      if(moving() && !calm.matches){
        clearTimeout(retryWarm);
        retryWarm=setTimeout(prepare,155);
        return;
      }
      try{paint=renderer()}catch{paint=linking=null}
      if(linking){queued=true;requestAnimationFrame(warm);return}
      unavailable=!paint;
      dirty=true;request();prime();
    };
    if(window.requestIdleCallback)requestIdleCallback(warm,{timeout:540});
    else setTimeout(warm,55);
  }
  function tick(now){
    frame=0;
    if(!active)return;
    const q=calm.matches ? .15 : 1, x=tx*q,y=ty*q;
    if(dirty && !art.dataset.cuts){
      const move=(el,u,v)=>{el.style.transform='translate3d('+x*u+'px,'+y*v+'px,0)'};
      move(air,-12,-7);move(far,-10,-9);move(near,18,13);
    }
    if(!paint){dirty=false;return}
    const moving=movingOnPhone(now);
    const interval=phoneRefresh.interval(moving?30:dirty?12:16,moving?2:1);
    if(!previous || now-previous>=interval || calm.matches){
      if(previous && !calm.matches)time+=Math.min(.09,(now-previous)/1000);
      previous=now;dirty=false;
      paint(time,x,y);
      if(!art.hasAttribute('data-lit'))art.dataset.lit='';
    }
    if(!calm.matches)request();
  }
  function request(){if(active && !frame)frame=requestAnimationFrame(tick)}
  function sync(){
    if(handheldView.matches && !art.isConnected){
      section.prepend(art);fit();
      for(const node of [section,heading,story,years])box?.observe(node);
    }
    const arrived=section.classList.contains('phone-arrived');
    if(handheldView.matches && (!root.hasAttribute('data-defer-profile') || arrived)){
      scatter();
      if(!away)prepare();
    }
    active=handheldView.matches && arrived && !away && !document.hidden &&
      !root.hasAttribute('data-portfolio-loading') && !root.classList.contains('phone-covered') && !phoneDialogOpen();
    section.classList.toggle('profile-live',active);
    if(!active){
      cancelAnimationFrame(frame);frame=previous=0;
      if(!priming)clearTimeout(retryWarm);
      if(!handheldView.matches && art.isConnected){box?.disconnect();art.remove()}
    }else{priming=false;dirty=true;request()}
  }
  // A failed response may be cached by an in-app browser. Retry just the
  // lost plate. Keep the other layers, animation clock and tilt calibration.
  function monitor(image,url,ready){
    let timer=0,attempt=0;
    function retry(){
      if(timer || attempt>=2 || document.hidden || navigator.onLine===false || !handheldView.matches)return;
      timer=setTimeout(()=>{
        timer=0;
        if(document.hidden || navigator.onLine===false || !handheldView.matches ||
           !image.complete || image.naturalWidth)return;
        image.src=url+'?retry='+(++attempt);
      },attempt?1150:360);
    }
    function resume(){
      if(image.src && image.complete && !image.naturalWidth)retry();
    }
    image.addEventListener('load',()=>{clearTimeout(timer);timer=0;ready()});
    image.addEventListener('error',retry);
    document.addEventListener('visibilitychange',resume);
    window.addEventListener('online',()=>{attempt=0;resume()});
    resume();
  }
  plates.forEach((image,i)=>monitor(image,i?atlas.href:'assets/mobile/facets.webp',()=>{
    if(image.src.includes('?retry='))for(const chip of spares){
      if(chip.classList.contains('long-cut')===!i)chip.style.backgroundImage='url("'+image.src+'")';
    }
    art.classList.remove(i?'await-gems':'await-facets');
    dirty=true;request();prime();
  }));
  monitor(smoke,source.href,prepare);
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();paint=linking=null;delete art.dataset.lit;delete art.dataset.cuts;delete art.dataset.mixing;
  });
  canvas.addEventListener('webglcontextrestored',()=>{unavailable=false;prepare()});
  const box=window.ResizeObserver && new ResizeObserver(fit);
  if(!box)window.addEventListener('resize',fit,{passive:true});
  const watcher=new MutationObserver(sync);
  watcher.observe(section,{attributes:true,attributeFilter:['class']});
  watcher.observe(root,{attributes:true,attributeFilter:['class','data-portfolio-loading','data-defer-profile']});
  window.addEventListener('portfolio:profile-tilt',({detail})=>{
    tx=detail.x;ty=detail.y;dirty=true;request();
  });
  watchPhoneDialogs(sync);
  window.addEventListener('portfolio:prepare',()=>{
    if(!handheldView.matches || !art.isConnected || calm.matches || loaded || navigator.connection?.saveData)return;
    priming=true;
    requestAnimationFrame(()=>{
      if(away || !art.isConnected || active || !handheldView.matches)return;
      scatter();
      prepare();
    });
  },{once:true});
  handheldView.addEventListener('change',sync);
  calm.addEventListener('change',sync);
  window.addEventListener('pageshow',()=>{away=false;sync()});
  window.addEventListener('pagehide',()=>{away=true;sync()});
  document.addEventListener('visibilitychange',sync);
  const vertex=`#version 300 es
precision highp float;
uniform vec4 scene;
uniform vec4 gap;
uniform vec2 eye;
uniform int stars;
uniform vec4 chips[${poses.length/4}];
out vec4 beam;
out vec4 ink;
out vec4 flow;
out vec4 eddy;
out float knot;
uniform sampler2D field;
// Periodic value noise with C1 interpolation. Each channel is independent.
vec4 weather(vec2 p){
  vec2 a=fract(p);
  return textureLod(field,(floor(p)+.5+a*a*(3.-2.*a))/64.,0.)*2.-1.;
}
float hash(float n){return fract(sin(n*17.7+1.3)*3528.137);}
void main(){
  float t=scene.z;
  knot=0.;
  vec2 p;
  if(stars==2){
    int i=gl_InstanceID;
    vec4 box=chips[3*i],shape=chips[3*i+1],reach=chips[3*i+2];
    float id=float(i),z=shape.z;
    int cell=int(shape.y);
    bool tall=cell<16;
    vec2 a=vec2(gl_VertexID&1,gl_VertexID>>1)-.5;
    vec4 gust=weather(vec2(2.13*id+.095*t,8.7*id+t*.161));
    vec4 drift=weather(vec2(id*3.57-t*.21,id*2.1+t*.068));
    float yaw=gust.z*.57+eye.x*.45+drift.w*.29;
    float pitch=drift.z*.54+eye.y*.36;
    float angle=shape.x+(tall?1.5708:0.)+gust.w*.21+eye.x*z*.23+eye.y*.09;
    // Pitch and yaw of each face, followed by the perspective divide.
    vec2 v=a*(tall?vec2(.5,1.):vec2(1.));
    float depth=-v.x*sin(yaw);
    vec2 r=vec2(v.x*cos(yaw),v.y*cos(pitch)-depth*sin(pitch));
    depth=v.y*sin(pitch)+depth*cos(pitch);
    float cs=cos(angle),sn=sin(angle),lens=1.-.32*depth;
    vec2 offset=(vec2(cs*r.x-sn*r.y,sn*r.x+cs*r.y)/lens)*box.zw;
    p=box.xy+reach.xy*eye+offset+reach.zw*(gust.xy*1.4+drift.xy*.57)*(.61+.33*z);
    vec2 grid=tall?vec2(5,3):vec2(6,3);
    vec2 origin=tall?vec2(cell%5,cell/5):vec2((cell-16)%6,(cell-16)/6);
    beam=vec4((origin+.5+.981*a)/grid,a);
    flow=vec4(shape.w,yaw,pitch,drift.x*.63+gust.w*.31+dot(eye,vec2(.34,-.21)));
    ink=vec4(0.);eddy=vec4(0.,0.,z,tall?1.:0.);
    gl_Position=vec4((p*2.-1.)*vec2(1,-1)*lens,0.,lens);
    return;
  }
  if(stars==1){
    float i=float(gl_VertexID);
    float a=hash(i+3.),b=hash(i+13.),c=hash(i+81.);
    float z=.22+.78*c;
    float v=fract(b+t*(.013+.038*c));
    vec2 wind=weather(vec2(a*27.+v*2.2,i*.923+t*.117)).xy;
    float x=a+wind.x*.071+v*.19-.08;
    p=vec2(x,1.-v+.023*wind.y)+eye*(.52-z)*vec2(.31,.15);
    float fade=smoothstep(.0,.12,min(v,1.-v))*smoothstep(.17,.41,length((p-.5)*vec2(1.,1.05)));
    float spark=pow(.5+.5*wind.y,3.6);
    gl_PointSize=(3.2+z*3.5+spark*16.*c)*scene.w;
    ink=vec4(mix(vec3(.36,.77,1.),vec3(1.,.72,.88),b),fade*(.51+.94*spark));
    beam=vec4(c,spark,0.,0.);flow=eddy=vec4(0.);
  }else{
    int k=gl_InstanceID;
    float u=float(gl_VertexID/2)/104.;
    float s=float(gl_VertexID%2)*2.-1.;
    float j=float(k);
    float x=u*1.42-.21;
    float offset=16.347*j+1.07;
    float speed=k==1||k==3?-.078-.003*j:.064+.006*j;
    // Flow noise is advected along the ridge. The slower field governs the
    // broad current and faster eddies fold and split at changing positions.
    float path=x-t*speed;
    vec4 base=weather(vec2(path*1.57+offset,offset-.126*t));
    vec4 roll=weather(vec2(path*3.92+.147*base.x,t*.212+offset));
    vec4 curl=weather(vec2(path*8.37-.42*roll.w+offset,offset+t*.413));
    float turn=.78*base.x+.34*roll.x+.09*curl.x;
    float side=min(1.,abs(x-.5)*2.);
    float intensity=1.,w=.147;
    if(k<2){
      float d=x-.5;
      float lower=float(k);
      float y=mix(gap.x,gap.y,lower);
      float slope=mix(-.19,-.158,lower)+base.w*.099;
      float spread=.029+.086*side*side;
      y+=mix(.42,-.38,lower)*d*d+slope*d+turn*spread;
      y-=eye.y*(.01+.023*side)+eye.x*(.012+.019*side)*d;
      w*=mix(.85,1.04,lower);
      p=vec2(x,y+s*w);
      intensity=mix(.97,1.1,lower)*mix(.79,1.,smoothstep(.12,.67,side));
    }else if(k<4){
      float edge=.062+.155*turn-.12*(x-.5)+.043*base.z;
      p=vec2(edge+s*.19,x);
      if(k==3)p=1.-p;
      p-=eye*vec2(.078,.036);
      intensity=.78;
    }else{
      p=vec2(x,.136-.145*x+.084*turn+s*.13)-eye*vec2(.06,.052);
      intensity=.79;
    }
    float hue=clamp(.57+.53*base.z+.23*roll.z,0.,1.);
    vec3 cool=mix(vec3(.13,.40,1.),vec3(.28,.92,1.),hue);
    vec3 warm=mix(vec3(.61,.27,1.),vec3(1.,.62,.47),hue);
    float balance=k<2 ? smoothstep(.19,.84,x+.22*base.w+.11*roll.w) : (k==2?.085:.90);
    vec3 tint=mix(cool,warm,balance);
    if(k==4)tint=mix(warm,cool,.24);
    float breath=.68+.64*smoothstep(-.66,.76,.78*base.y+.47*roll.z+.14*curl.w);
    ink=vec4(tint,intensity*breath);
    beam=vec4(s,.66*roll.y+.34*base.w,.59*base.y+.41*roll.w,.73+.145*base.z+.082*roll.x);
    // Two sheets travel in the same general direction with different shear.
    // No focus or highlight resets to zero partway through a frame.
    flow=vec4(offset+path*.84+.033*roll.w,offset*1.46+x*1.31-t*speed*1.58+.028*base.z,
      roll.z*.52+base.w*.48,k<2?1.:.76);
    eddy=vec4(path*3.6+offset,t*.173+offset,.35*curl.x+.52*roll.x+.13*base.x,roll.y);
    knot=weather(vec2(eddy.x*1.34+.04*flow.y,eddy.y*.77)).x;
  }
  gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);
}`;
  const fragment=`#version 300 es
precision highp float;
precision highp int;
uniform vec4 scene;
uniform vec4 gap;
uniform sampler2D weave;
uniform int stars;
uniform sampler2D facets,gems;
uniform float cutMix;
in vec4 beam;
in vec4 ink;
in vec4 flow;
in vec4 eddy;
in float knot;
out vec4 pixel;
uniform sampler2D field;
// Periodic value noise with C1 interpolation. Each channel is independent.
vec4 weather(vec2 p){
  vec2 a=fract(p);
  return textureLod(field,(floor(p)+.5+a*a*(3.-2.*a))/64.,0.)*2.-1.;
}
float band(float x,float w){return 1.-smoothstep(0.,w,abs(x));}
void main(){
  vec2 pos=vec2(gl_FragCoord.x/scene.x,1.-gl_FragCoord.y/scene.y);
  vec3 color;
  if(stars==2){
    vec4 cut=eddy.w>.5?texture(facets,beam.xy):texture(gems,beam.xy);
    vec2 q=beam.zw;
    float bevel=smoothstep(.24,.92,length(q*vec2(1.67,1.87)));
    float pass=dot(q,vec2(.82+flow.z*.24,.48+flow.y*.21))-flow.w;
    float shine=band(pass,.165)*.24+band(pass,.026)*.56;
    vec3 tint=mix(vec3(.20,.66,1.),vec3(1.,.57,.32),q.y+.5);
    float glass=flow.x*(.78+.19*bevel)+shine*.14;
    vec3 rgb=mix(cut.rgb,vec3(dot(cut.rgb,vec3(.21,.66,.13))),.12);
    rgb=rgb*(1.22+.08*eddy.z)+tint*(.14*bevel+.09*shine)+vec3(.72,.87,1.)*shine*(.32+.68*bevel);
    float opacity=cut.a*min(1.,glass)*smoothstep(.0,.033,min(pos.y,1.-pos.y));
    pixel=vec4(rgb*opacity,opacity)*cutMix;return;
  }
  if(stars==1){
    vec2 p=abs(gl_PointCoord-.5)*2.;
    float r=dot(p,p);
    color=(ink.rgb+.23)*(.80*band(r,.069)+.36*band(r,.72)+band(p.x*p.y,.014)*band(r,1.)*beam.y);
  }else{
    float s=beam.x/beam.w;
    float skirt=band(beam.x,1.);
    vec4 n=weather(eddy.xy+vec2(s*.46,s*1.22));
    vec4 m=weather(eddy.xy*vec2(2.3,1.83)+vec2(-s*.53,s*2.45)+n.zw*.59);
    // Shear the smoke in local stream coordinates, then let the finer veil
    // slip across the main one. Scatter the caustic at folds of greater density.
    float axis=.16*beam.y+.107*eddy.z+.063*n.x;
    float r=s-axis;
    float v=r+.154*n.z+.065*m.x+.058*beam.z;
    float q=r-.285*eddy.w+.215*n.w+.07*m.z;
    vec3 silk=texture(weave,vec2(flow.x+r*(.047+.041*beam.y)+n.y*.019+m.y*.011,.49+v*.54)).rgb;
    vec3 fine=texture(weave,vec2(flow.y-r*.078+n.z*.029,.53-q*.68)).rgb;
    float layer=clamp(.53+.44*flow.z+.28*n.y+.16*m.x,.11,.93);
    vec3 smoke=mix(fine,silk,layer);
    float density=dot(smoke,vec3(.31,.48,.21));
    vec3 mist=mix(smoke,ink.rgb*density*1.42,.78)*flow.w*(1.67+.32*n.w)*skirt;
    float halo=band(r,.88);
    float fold=band(v,.31)*(.63+.37*m.y);
    float crest=r-.026*m.y-.03*beam.z;
    float intensity=smoothstep(-.49,.89,beam.z+.44*n.w+.27*m.z+.76*density);
    float thread=band(crest,.037)*(.22+.54*intensity);
    float contour=band(r-.23*eddy.w-.051*n.w,.018)*(.12+.34*layer);
    float fringe=band(r+.23*flow.z+.115*eddy.z+.08*n.z,.017)*(.12+.25*intensity);
    // Thin highlights stay attached to the vapour. Their small bright heads
    // condense within each crest instead of looping over the whole span.
    float lit=smoothstep(-.26,.76,knot+.36*eddy.w);
    float sparkle=lit*band(knot-.49,.109);
    float ray=band(crest,.017)*(.43+.63*lit)+band(crest,.088)*.21;
    float head=band(knot-.49,.028)*band(crest,.165);
    vec3 pearl=mix(ink.rgb,vec3(1.),.51);
    color=mist+ink.rgb*(halo*.205+fold*.264+.105*band(q,.21));
    color+=pearl*skirt*((thread+fringe+contour)*(.32+.80*intensity)
      +ray*(.24+.76*lit)+.56*sparkle*band(crest,.103)+head*.62*lit);
  }
  float edge=smoothstep(.24,.47,abs(pos.x-.5));
  float body=smoothstep(gap.z-.06,gap.z,pos.y)*(1.-smoothstep(gap.w,gap.w+.073,pos.y));
  float intro=smoothstep(.038,.147,pos.y)*(1.-smoothstep(gap.x-.078,gap.x-.021,pos.y));
  float clear=mix(1.-max(.932*body,.88*intro),1.,edge);
  float ends=smoothstep(.0,.057,min(pos.y,1.-pos.y));
  float rail=band(pos.x-.066,.105)*band(pos.y-.50,.265);
  color*=ink.a*clear*ends*(1.-.76*rail);
  color/=1.+color*.30;
  pixel=vec4(color,max(color.r,max(color.g,color.b))*.58);
}`;
  sync();
})();
