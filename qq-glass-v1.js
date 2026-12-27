// QQ on Android can return a working GL context but display a blank
// GPU-backed canvas. Keep the optics and videos in the prism worker.
// Only the finished pixels cross into the WebView's software compositor.
const threaded=typeof document==='undefined';
export function createGlass({canvas:output,posters,layout,optics,crops,present,fail}){
  const inputs=posters.map(p=>({src:p.src,film:p.dataset.film}));
  let renderer,worker,running=false,stopped=false,shown=false,watch=0;
  let tilt=[0,0],pending=null,frame=0,accelerated=false;
  const view=document.createElement('canvas');
  const screen=view.getContext('2d',{willReadFrequently:true});
  if(!screen)throw Error('No frame destination');
  output.append(view);
  const root=document.documentElement,stage=document.getElementById('prism-stage');
  const section=document.getElementById('overview');
  const work=document.getElementById('work'),gates=work?.querySelector('.commerce-portals');
  let gateBusy=false,lastY=-1,movingUntil=0;
  let enabled=false,unified=false,near=false,wanted=false,busy=false,bed,geometry;
  let resize,state;
  function place(on){
    if(unified===on)return;
    unified=on;
    root.toggleAttribute('data-qq-scene',on);
    if(!on){root.removeAttribute('data-qq-aura');root.removeAttribute('data-qq-gates')}
    (on?stage:output).append(view);
    view.classList.toggle('qq-scene',on);
  }
  function position(event){
    const y=Math.max(0,event?.type==='portfolio:pan'?event.detail:scrollY);
    near=!!geometry && y<geometry.top+geometry.height+geometry.gates && !document.hidden &&
      !root.classList.contains('phone-covered');
    if(near){
      if(lastY<0 || Math.abs(lastY-y)>.5 || y===0&&lastY!==0){
        movingUntil=performance.now()+115;
        worker.postMessage({pageY:y});
      }
      lastY=y;
    }else{lastY=-1;place(false)}
    drive(wanted||near);
  }
  function measure(){
    const scene=section.querySelector('.overview-scene');
    const field=section.querySelector('.profile-field');
    const panel=section.querySelector('.overview-copy');
    if(!field||!scene||!panel||!enabled)return;
    const width=panel.offsetWidth,length=panel.offsetHeight;
    const top=section.getBoundingClientRect().top+scrollY;
    if(width>=length || !field.offsetWidth || Math.abs(layout.h-top)>4 ||
        Math.abs(stage.clientHeight-layout.h)>5){
      geometry=null;
      worker.postMessage({pageY:0});
    }else{
      geometry={top,height:section.offsetHeight,width,length,
        gates:gates&&!gates.hidden&&work.hasAttribute('data-render-sequence')?gates.offsetHeight:0,
        cx:scene.offsetLeft+panel.offsetLeft+width/2,
        cy:scene.offsetTop+panel.offsetTop+length/2,
        fw:field.offsetWidth,fh:field.offsetHeight,arrived:section.classList.contains('phone-arrived')};
      worker.postMessage({portrait:geometry});
    }
    position();
  }
  async function rings({detail:canvas}){
    if(gateBusy||!enabled||!near||!geometry?.gates)return;
    gateBusy=true;
    const owner=worker;
    try{
      const ring=await createImageBitmap(canvas);
      if(owner===worker&&enabled&&near)owner.postMessage({ring},[ring]);
      else ring.close();
    }catch{ /* Keep the live DOM surface until a complete composite is available. */ }
    finally{gateBusy=false}
  }
  // A shared clock keeps the original rim lighting, smoke mesh and dust
  // in registration. Transfer only their current samples, never a backlog.
  async function lights({detail}){
    if(busy||!near||!enabled||!geometry)return;
    const [base,spark,ribbon]=detail;
    if(!base?.width||!spark?.width||!ribbon?.width)return;
    const owner=worker,stamp=base.width+'x'+base.height;
    busy=true;
    try{
      const layers=await Promise.all([bed===stamp?null:createImageBitmap(base),
        createImageBitmap(spark),createImageBitmap(ribbon)]);
      if(owner===worker&&enabled&&near){
        owner.postMessage({layers},layers.filter(Boolean));bed=stamp;
      }else for(const layer of layers)layer?.close();
    }catch{ /* Original canvases stay visible until the first successful pass. */ }
    finally{busy=false}
  }
  function enable(){
    if(enabled||!stage||!section||!window.ResizeObserver)return;
    enabled=true;
    resize=new ResizeObserver(measure);
    for(const el of [stage,section,section.querySelector('.overview-copy'),gates])if(el)resize.observe(el);
    state=new MutationObserver(measure);
    state.observe(root,{attributes:true,attributeFilter:['class']});
    state.observe(section,{attributes:true,attributeFilter:['class']});
    if(work)state.observe(work,{attributes:true,attributeFilter:['data-render-sequence']});
    gates?.addEventListener('portfolio:rings',rings);
    window.addEventListener('portfolio:pan',position);
    window.addEventListener('scroll',position,{passive:true});
    document.addEventListener('visibilitychange',position);
    section.addEventListener('portfolio:lights',lights);
    measure();
  }
  function drive(on){
    if(stopped||running===on)return;
    running=on;
    if(!on){
      cancelAnimationFrame(frame);frame=0;
      accept(pending);pending=null;
    }
    if(worker)worker.postMessage(accelerated?{run:on}:{on});
    else renderer?.run(on);
    arm();
  }

  function arm(){
    clearTimeout(watch);
    if(worker&&running)watch=setTimeout(fallback,shown?3500:5400);
  }
  function show(packet){
    const image=packet.image||packet;
    if(view.width!==image.width||view.height!==image.height){
      view.width=image.width;
      view.height=image.height;
    }
    screen.putImageData(image,0,0);
    // At the top the ordinary cover already fills the screen. Do not
    // make QQ redraw a fixed background behind it on every sensor pose.
    place(!!packet.book && near && (packet.y>0 || lastY>0));
    if(unified && packet.gates!==root.hasAttribute('data-qq-gates'))root.toggleAttribute('data-qq-gates',!!packet.gates);
    if(unified && packet.aura && !root.hasAttribute('data-qq-aura'))root.setAttribute('data-qq-aura','');
    if(!shown){shown=true;present()}
    arm();
  }
  function accept(image){
    if(!worker||!image)return;
    if(!accelerated){worker.postMessage({accepted:true});return}
    const recycle=(image.image||image).data.buffer;
    worker.postMessage({recycle},[recycle]);
  }
  function paintLatest(){
    frame=0;
    const image=pending;
    pending=null;
    if(!image||stopped)return;
    try{
      if(running)show(image);
      accept(image);
    }catch{fallback()}
  }
  function cleanup(){
    if(enabled){
      enabled=false;
      resize.disconnect();state.disconnect();
      window.removeEventListener('scroll',position);
      window.removeEventListener('portfolio:pan',position);
      gates?.removeEventListener('portfolio:rings',rings);
      document.removeEventListener('visibilitychange',position);
      section.removeEventListener('portfolio:lights',lights);
      near=false;geometry=null;
      place(false);
      running=wanted;
    }
    clearTimeout(watch);
    cancelAnimationFrame(frame);
    pending=null;frame=0;
    worker?.terminate();
    worker=null;
  }
  function fallback(){
    if(stopped)return;
    cleanup();
    if(accelerated && window.ImageDecoder){start(false);return}
    if(renderer||!window.ImageDecoder){fail();return}
    try{
      renderer=paint({inputs,layout,optics,crops},show,fail);
      renderer.postMessage({tilt});
      renderer.run(running);
    }catch{fail()}
  }
  function start(gpu){
    accelerated=gpu;
    try{
      if(!window.OffscreenCanvas)throw Error('No worker surface');
      const target=worker=gpu?new Worker('phone-prism.js?v=ee3fd12ec941&qq-frame'):
        new Worker(import.meta.url,{type:'module'});
      target.onerror=()=>{if(worker===target)fallback()};
      target.onmessage=({data})=>{
        if(worker!==target||stopped)return;
        if(data.failed||data.type==='fallback'){fallback();return}
        if(data.type==='book'){enable();return}
        if(data.type)return;
        if(!running){accept(data);return}
        // Match the phone's presentation clock. If a later pose arrives
        // before the next paint, discard the old one without a DOM update.
        accept(pending);
        pending=data;
        // During a pan the worker already follows the scroll frame.
        // A second rAF here would show the previous pose for another tick.
        if(accelerated && performance.now()<movingUntil){
          cancelAnimationFrame(frame);
          paintLatest();
        }else if(!frame)frame=requestAnimationFrame(paintLatest);
      };
      if(gpu){
        const canvas=new OffscreenCanvas(1,1);
        target.postMessage({canvas,layout},[canvas]);
      }else target.postMessage({start:{inputs,layout,optics,crops}});
      target.postMessage(gpu?{run:running}:{on:running});
      target.postMessage({tilt});
      arm();
    }catch{fallback()}
  }
  start(!!window.VideoDecoder);
  return {
    postMessage(data){
      if(stopped)return;
      if(data.tilt)tilt=data.tilt;
      if(data.layout){layout=data.layout;if(enabled)measure()}
      (renderer||worker)?.postMessage(data);
    },
    run(on){
      wanted=on;
      drive(on||near);
    },
    terminate(){
      stopped=true;
      cleanup();renderer?.terminate();
      view.remove();
    }
  };
}
if(threaded){
  let renderer;
  const fail=()=>postMessage({failed:true});
  self.onmessage=({data})=>{
    try{
      if(data.start)renderer=paint(data.start,image=>postMessage(image,[image.data.buffer]),fail);
      else if('on' in data)renderer.run(data.on);
      else renderer.postMessage(data);
    }catch{fail()}
  };
}
function paint({inputs,layout,optics,crops},deliver,fail){
  const surface=()=>threaded?new OffscreenCanvas(1,1):document.createElement('canvas');
  const canvas=surface();
  if(!threaded)canvas.className='phone-prism';
  let posters;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx) throw Error('No cover surface');
  const stop=new AbortController();
  const tracks=[];
  let running=false,done=false,ready=false,shown=false,frame=0,clock=0,last=0;
  let x=0,y=0,targetX=0,targetY=0,sky,crystal,sheets,edges,plates,pieces,star;
  const {sin,cos,PI}=Math;
  const load=async src=>{
    if(threaded){
      const r=await fetch(src,{signal:stop.signal});
      if(!r.ok)throw Error('Missing optic');
      return createImageBitmap(await r.blob());
    }
    const image=new Image();
    image.decoding='async';
    image.src=src;
    await image.decode();
    return image;
  };
  const error=()=>{if(!done)fail()};
  function decode(track) {
    if(done||track.pending||track.next)return;
    track.pending=true;
    track.reader.decode({frameIndex:track.index}).then(({image})=>{
      if(done){image.close();return}
      track.next=image;
      track.pending=false;
      track.index=(track.index+1)%track.count;
      if(running)advance(track);
      request();
    }).catch(error);
  }
  async function open(poster,i){
    const url=poster.film.replace(/^facet-/,'pane-');
    const response=await fetch(url,{signal:stop.signal});
    if(!response.ok)throw Error('Missing crystal film');
    const data=await response.arrayBuffer();
    if(done)return;
    const reader=new ImageDecoder({data,type:'image/webp',preferAnimation:true});
    const track=tracks[i]={reader,index:0,delay:0};
    await reader.tracks.ready;
    if(done)return;
    track.count=reader.tracks.selectedTrack?.frameCount;
    if(!(track.count>1))throw Error('Incomplete animation');
    decode(track);
  }
  // Decode against the film time, not the number of screen refreshes.
  // The next frame is held only until its presentation time. A late paint
  // can consume several elapsed samples without accumulating a queue.
  function advance(track) {
    if(!track.next || track.delay>0)return;
    track.image?.close();
    track.image=track.next;track.next=null;
    track.delay+=(track.image.duration||40000)/1000;
    decode(track);
  }
  function film(track,elapsed){
    if(!track)return;
    if(track.image)track.delay=Math.max(-300,track.delay-elapsed);
    advance(track);
    return track.image;
  }
  function polygon(list,box,w,h){
    const path=new Path2D();
    for(const [u,v] of list)path.lineTo(((u-box.x)/box.w-.5)*w,((v-box.y)/box.h-.5)*h);
    path.closePath();
    return path;
  }
  function fit(){
    const {w,h}=layout;
    const d=Math.min(layout.dpr,2.1,Math.sqrt(885000/(w*h)));
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    plates=layout.plates.map(({width:a,height:b,...pose},i)=>{
      const {outline,aperture}=optics[i],xs=outline.map(p=>p[0]),ys=outline.map(p=>p[1]);
      const x=Math.min(...xs),y=Math.min(...ys);
      const box={x,y,w:Math.max(...xs)-x,h:Math.max(...ys)-y};
      const [cw,ch,left,full]=crops[i],s=a/full;
      const tint=ctx.createLinearGradient(0,-a*9/32,0,a*9/32);
      for(const [at,color] of [[0,'#09062b99'],[.17,'#88baff29'],[.42,'#97b7ff05'],[.68,'#c69eef08'],[.89,'#ac6fea42'],[1,'#07032688']])tint.addColorStop(at,color);
      const flare=ctx.createLinearGradient(-a*.15,0,a*.15,0);
      for(const [at,color] of [[0,'#a9aaff00'],[.4,'#a1cfff31'],[.49,'#ffffff8c'],[.54,'#eaffff34'],[.75,'#ffabec16'],[1,'#ffaad900']])flare.addColorStop(at,color);
      const tip=outline[pose.tipIndex];
      return {...pose,a,b,box,tint,flare,cut:polygon(outline,box,a,b),window:polygon(aperture,box,a,b),
        dest:[left*s-a/2,-a*9/32,cw*s,ch*s],sx:((tip[0]-x)/box.w-.5)*a,sy:((tip[1]-y)/box.h-.5)*b};
    });
    pieces=layout.pieces.map(p=>{
      const atlas=p.cell<16,im=sheets[+atlas],cols=atlas?5:4,rows=atlas?3:4,n=atlas?p.cell:p.cell-16;
      const w=(im.naturalWidth||im.width)/cols,h=(im.naturalHeight||im.height)/rows;
      return {...p,im,src:[n%cols*w,Math.floor(n/cols)*h,w,h],offset:!atlas&&n<4?.12:0};
    });
  }
  function cover(t){
    const {w,h}=layout;
    ctx.drawImage(sky[0],0,0,w,h);
    const u=sin(t*.43),v=cos(t*.58);
    ctx.globalAlpha=.72+u*.18;
    ctx.drawImage(sky[1],w*(-.085+u*.042)-x*9,h*(-.08+v*.036)-y*9,w*1.17,h*1.16);
    for(let i=0;i<2;i++){
      const phase=sin(t*(.71+i*.13)+i*3.7);
      ctx.save();
      ctx.translate(w*(.5+phase*.064)-x*56,h*(.5+phase*.08)-y*39);
      ctx.rotate(phase*.22);
      ctx.globalAlpha=.84+phase*.14;
      ctx.drawImage(sky[2+i],-w*.69,-h*.69,w*1.38,h*1.38);
      ctx.restore();
    }
    ctx.globalAlpha=1;
  }
  function drawPlate(p,i,t,dt,amp){
    const {a,b,box}=p,phase=t*(.55+i*.038)+i*2.31,theta=sin(phase)*amp;
    const left=Math.max(0,-x),shoulder=i===1;
    ctx.save();
    ctx.translate(p.x+p.dx*theta+19*x+(shoulder?Math.max(0,x)*10-left*23:0),
      p.y+p.dy*amp*cos(phase)+y*15-(shoulder?left*3+Math.max(0,y)*11:0));
    if(shoulder)ctx.scale(1+left*.112,1+left*.112);
    ctx.rotate(p.spin*theta);
    ctx.save();
    ctx.clip(p.cut);
    ctx.drawImage(crystal,box.x,box.y,box.w,box.h,-a/2,-b/2,a,b);
    ctx.clip(p.window);
    ctx.globalAlpha=.94;
    const image=film(tracks[i],dt);
    if(image)ctx.drawImage(image,...p.dest);
    else if(posters[i].width)ctx.drawImage(posters[i],-a/2,-a*9/32,a,a*9/16);
    ctx.fillStyle=p.tint;ctx.fillRect(-a/2,-b/2,a,b);
    const light=((t*.125+i*.39)%1)*2.5-1.1;
    if(light<.96){
      ctx.translate(light*a,0);
      ctx.rotate(i%2?-.66:.66);ctx.globalAlpha=.54;
      ctx.fillStyle=p.flare;ctx.fillRect(-a*.16,-b,a*.32,b*2);
    }
    ctx.restore();
    ctx.drawImage(edges[i],-a/2,-b/2,a,b);
    ctx.translate(p.sx,p.sy);
    ctx.rotate(i%2?.3:-.32);
    const pulse=Math.pow((cos(t*1.09+i*1.87)+1)/2,6);
    const size=a*(.26+.38*pulse);
    ctx.globalAlpha=.27+.72*pulse;
    ctx.drawImage(star,-size/2,-size/6,size,size/3);
    ctx.restore();
  }
  let inFlight=0;
  function request(){
    if(done||!running||!ready||frame||inFlight)return;
    if(threaded)frame=setTimeout(()=>draw(performance.now()),Math.max(0,16-performance.now()+last));
    else frame=requestAnimationFrame(draw);
  }
  function publish(){
    const frame=ctx.getImageData(0,0,canvas.width,canvas.height);
    if(!shown){
      const i=((canvas.height>>1)*canvas.width+(canvas.width>>1))*4;
      const pixel=frame.data;
      if(pixel[i+3]<200||Math.min(pixel[i],pixel[i+1],pixel[i+2])>220){error();return}
      shown=true;
    }
    if(threaded)inFlight++;
    deliver(frame);
  }
  function draw(now){
    frame=0;
    if(done||!running)return;
    const dt=last?Math.min(300,now-last):0;
    last=now;clock+=dt;
    const t=clock*.001,amp=layout.calm?.26:1;
    const follow=1-Math.exp(-dt/84);
    x+=(targetX-x)*follow;y+=(targetY-y)*follow;
    try {
      cover(t);
      for(let i=0;i<plates.length;i++)drawPlate(plates[i],i,t,dt,amp);
      for(const p of pieces){
        const phase=t*(.52+p.cell%7*.047)+p.cell;
        ctx.save();ctx.globalAlpha=p.glass*(.92+sin(phase)*.08);
        ctx.translate(p.x+33*x+amp*3.7*cos(phase),p.y+24*y+amp*4.3*sin(phase));
        ctx.rotate(p.angle+.09*amp*sin(phase));
        const w=p.length*p.ratio;
        ctx.drawImage(p.im,...p.src,-w*.5,-p.length*(.5+p.offset),w,p.length);
        ctx.restore();
      }
      ctx.drawImage(sky[4],0,0,layout.w,layout.h);
      publish();
    } catch {error();return}
    request();
  }
  function glint(){
    const el=surface();el.width=240;el.height=80;
    const c=el.getContext('2d');
    c.translate(120,40);
    for(const [width,height,alpha] of [[40,38,.54],[119,1.6,1],[1.1,36,.95],[13,12,.89]]){
      c.setTransform(width,0,0,height,120,40);
      const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,'white');g.addColorStop(.3,'#b0e6ffab');g.addColorStop(1,'#655bff00');
      c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(-1,-1,2,2);
    }
    return el;
  }
  async function init(){
    [sky,edges,crystal,sheets,posters]=await Promise.all([
      Promise.all([0,1,2,3,4].map(i=>load('qq-sky'+i+'-v1.webp'))),
      Promise.all([0,1,2,3].map(i=>load('qq-cut'+i+'-v1.webp'))),
      load('assets/crystal-optics.webp'),Promise.all(['phone-gems-v1.webp','assets/mobile/facets.webp'].map(load)),
      Promise.all(inputs.map(p=>load(p.src)))
    ]);
    if(done)return;
    star=glint();fit();ready=true;request();
    await Promise.all(inputs.map(open));
  }
  init().catch(error);
  return {
    run(on){running=on;if(on)request();else{threaded?clearTimeout(frame):cancelAnimationFrame(frame);frame=last=0}},
    postMessage(data){
      if(data.accepted){inFlight--;request()}
      if(data.layout){layout=data.layout;if(ready)fit()}
      if(data.tilt)[targetX,targetY]=data.tilt;
    },
    terminate(){
      done=true;stop.abort();threaded?clearTimeout(frame):cancelAnimationFrame(frame);
      for(const t of tracks)if(t){t.reader.close();t.image?.close();t.next?.close()}
    }
  };
}
