// Android QQ can paint its WebView in software. Draw the animated optical
// layers into one opaque surface. All headings and hit targets stay native.
// In particular, do not attach a transferred canvas or a video to the page.
export function createGlass({canvas:output,layout,posters,optics,crops,fail,present}) {
  const canvas=document.createElement('canvas');
  canvas.className='phone-prism';
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx) throw Error('No cover surface');
  const stop=new AbortController();
  const tracks=[];
  let running=false,done=false,ready=false,shown=false,frame=0,clock=0,last=0;
  let x=0,y=0,targetX=0,targetY=0,sky,crystal,sheets,edges,plates,pieces,star;
  const {sin,cos,PI}=Math;
  const load=async src=>{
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
      request();
    }).catch(error);
  }
  async function open(poster,i){
    const url=poster.dataset.film.replace(/^facet-/,'pane-');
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
  function film(track,elapsed){
    if(!track)return;
    track.delay-=elapsed;
    if(track.delay<=0 && track.next){
      track.image?.close();
      track.image=track.next;
      track.next=null;
      track.delay=Math.max(-16,track.delay)+(track.image.duration||40000)/1000;
      decode(track);
    }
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
      const w=im.naturalWidth/cols,h=im.naturalHeight/rows;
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
    else if(posters[i].naturalWidth)ctx.drawImage(posters[i],-a/2,-a*9/32,a,a*9/16);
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
  function request(){
    if(!done && running && ready && !frame)frame=requestAnimationFrame(draw);
  }
  // Some QQ builds acknowledge a canvas update yet only show a white
  // rectangle. Keep the drawing buffer detached. Present through the same
  // native image path as the posters, with one encode and one URL in flight.
  let encoding=false,url='',next='';
  output.onerror=error;
  output.onload=()=>{
    if(done)return;
    if(url)URL.revokeObjectURL(url);
    url=next;next='';encoding=false;
    if(!shown){shown=true;present()}
  };
  function publish(){
    if(!shown){
      const pixel=ctx.getImageData(canvas.width>>1,canvas.height>>1,1,1).data;
      if(pixel[3]<200||Math.min(pixel[0],pixel[1],pixel[2])>220){error();return}
    }
    encoding=true;
    canvas.toBlob(blob=>{
      if(done)return;
      if(!blob || blob.size<4000){error();return}
      next=URL.createObjectURL(blob);
      output.src=next;
    },'image/jpeg',.94);
  }
  function draw(now){
    frame=0;
    if(done||!running)return;
    if(encoding || (last&&now-last<29)){request();return}
    const dt=last?Math.min(80,now-last):0;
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
    const el=document.createElement('canvas');el.width=240;el.height=80;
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
    [sky,edges,crystal,sheets]=await Promise.all([
      Promise.all([0,1,2,3,4].map(i=>load('qq-sky'+i+'-v1.webp'))),
      Promise.all([0,1,2,3].map(i=>load('qq-cut'+i+'-v1.webp'))),
      load('assets/crystal-optics.webp'),Promise.all(['phone-gems-v1.webp','assets/mobile/facets.webp'].map(load))
    ]);
    if(done)return;
    star=glint();fit();ready=true;request();
    await Promise.all(posters.map(open));
  }
  init().catch(error);
  return {
    run(on){running=on;if(on)request();else{cancelAnimationFrame(frame);frame=last=0}},
    postMessage(data){
      if(data.layout){layout=data.layout;if(ready)fit()}
      if(data.tilt)[targetX,targetY]=data.tilt;
    },
    terminate(){
      done=true;stop.abort();cancelAnimationFrame(frame);
      output.onload=output.onerror=null;
      if(url)URL.revokeObjectURL(url);
      if(next)URL.revokeObjectURL(next);
      for(const t of tracks)if(t){t.reader.close();t.image?.close();t.next?.close()}
    }
  };
}
