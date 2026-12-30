// Mobile only. One transparent surface for four full films and the free
// shards. The DOM continues to own type, input, layout and page scrolling.
'use strict';
// Some Android QQ WebViews cannot present a GL texture. Only their worker
// sends opaque, top-down RGBA buffers to a software-backed display canvas.
const packed=new URL(self.location.href).searchParams.has('qq-frame');
let canvas,gl,layout,program,loc,frame=0,active=false,ready=false,failed=false,visible=1;
let resumed=false,standby=false,safety=0;
let optics,polished,crystal,horizon,tracks=[],stamp=0,clock=0,first=false,release=0;
const {PI,cos,sin}=Math;
const faults = error => {
  if (failed) return;
  failed=true;
  for(const track of tracks) track.close();
  postMessage({type:'fallback',reason:String(error?.message||error)});
};
self.onunhandledrejection=e=>faults(e.reason);
function texture(source) {
  const result=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,result);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  if(source) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  return result;
}
let share=false;
const waiting=new Map();
function fromPage(path){
  return new Promise(resolve=>{
    const timeout=setTimeout(()=>finish(null),14000);
    function finish(bitmap){
      clearTimeout(timeout);
      waiting.delete(path);
      resolve(bitmap);
    }
    waiting.set(path,finish);
    postMessage({type:'map',path});
  });
}
async function still(path) {
  let bitmap=share && await fromPage(path);
  if(!bitmap){
    // Some WebViews expose ImageBitmap but cannot transfer it.
    const response=await fetch(path);
    if(!response.ok)throw Error('Missing optical map');
    bitmap=await createImageBitmap(await response.blob(),{premultiplyAlpha:'none'});
  }
  const map=texture(bitmap);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  bitmap.close();
  if(!first)postMessage({type:'progress'});
  return map;
}

// The four silent MP4 files are single-track AVC, fast-start, 25 fps,
// one contiguous media range and no B-frames. Only parse the sample tables
// of this exact export. Feed the decoder before the transfer finishes.
function table(data,total) {
  const view=new DataView(data.buffer);
  const read=i=>view.getUint32(i);
  const box=(kind,start,end)=>{
    const k=kind.charCodeAt(0)*16777216+kind.charCodeAt(1)*65536+kind.charCodeAt(2)*256+kind.charCodeAt(3);
    for(let i=start;i+8<=end;) {
      const size=read(i);
      if(size<8 || i+size>total) throw Error('Invalid film size');
      if(read(i+4)===k) return [i+8,i+size];
      i+=size;
    }
    throw Error('Missing film data '+kind);
  };
  const path=(...names)=>names.reduce((range,name)=>box(name,...range),[0,total]);
  const st=path('moov','trak','mdia','minf','stbl');
  const sizes=box('stsz',...st)[0], keys=box('stss',...st)[0];
  const start=box('stco',...st)[0];
  const descriptor=box('stsd',...st);
  const entry=box('avc1',descriptor[0]+8,descriptor[1]);
  const avc=box('avcC',entry[0]+78,entry[1]);
  const count=read(sizes+8);
  if(!count || count>1600 || read(sizes+4)!==0 || read(start+4)<1)throw Error('Unexpected AVC layout');
  const offsets=new Uint32Array(count+1),key=new Set();
  offsets[0]=read(start+8);
  for(let i=0;i<count;i++) offsets[i+1]=offsets[i]+read(sizes+12+i*4);
  if(offsets[count]!==total) throw Error('Film extent');
  for(let c=1;c<read(start+4);c++) if(!offsets.includes(read(start+8+c*4))) throw Error('Non-contiguous chunks');
  for(let i=0;i<read(keys+4);i++) key.add(read(keys+8+i*4)-1);
  return {count,key,offsets,config:{
    codec:'avc1.64001f',optimizeForLatency:true,
    codedWidth:view.getUint16(entry[0]+24),codedHeight:view.getUint16(entry[0]+26),
    description:data.slice(...avc)
  }};
}
// A proxy may omit Content-Length. These exports end with a single
// sized mdat after the fast-start moov. Its end is the exact file size.
function filmExtent(header){
  const view=new DataView(header.buffer,header.byteOffset,header.byteLength);
  for(let i=0;i+8<=header.length;){
    const size=view.getUint32(i);
    if(size<8 || i+size>8e6)break;
    if(view.getUint32(i+4)===0x6d646174)return i+size;
    i+=size;
  }
  throw Error('Missing film extent');
}
// Keep enough original samples for an immediate first frame, then yield
// bandwidth to the chapter actually on screen. QQ keeps its GL renderer
// running behind the next page, so motion and network have separate gates.
const prefixSize=65536,waitingFilms=new Set(),transfers=new Set();
let parkTimer=0;
function needsFilm(){
  return active && !(packed && pages && layout && pageY>=layout.h-.5);
}
function updateTransfers(){
  if(needsFilm()){
    clearTimeout(parkTimer);parkTimer=0;
    for(const wake of waitingFilms)wake();
    waitingFilms.clear();
  }else if(transfers.size && !parkTimer){
    parkTimer=setTimeout(()=>{
      parkTimer=0;
      if(!needsFilm())for(const request of transfers)request.abort();
    },480);
  }
}
function extentOf(response){
  const m=/^bytes (\d+)-(\d+)\/(\d+)$/i.exec(response.headers.get('content-range')||'');
  if(m && +m[1]<=+m[2] && +m[2]<+m[3] && +m[3]<=8e6)
    return {from:+m[1],end:+m[2]+1,total:+m[3]};
}
async function opening(url){
  // A server that ignores Range returns a usable full stream. Keep it.
  let response;
  try{response=await fetch(url,{headers:{Range:'bytes=0-'+(prefixSize-1)}})}catch{}
  if(response?.ok && response.status!==206)return {response};
  const part=response?.status===206 && extentOf(response);
  if(part && !part.from && part.end===prefixSize && response.body?.getReader)
    return {response,part};
  await response?.body?.cancel();
  response=await fetch(url);
  if(!response.ok || response.status===206)throw Error('Film unavailable');
  return {response};
}
async function continueFilm(url,data,offset,advance){
  let retry=false;
  while(offset<data.length && !failed){
    if(!first || !needsFilm()){
      await new Promise(resolve=>waitingFilms.add(resolve));
      continue;
    }
    const request=new AbortController();
    transfers.add(request);
    try{
      const init={signal:request.signal};
      if(!retry)init.headers={Range:'bytes='+offset+'-'};
      const res=await fetch(url,init);
      let pos=0;
      if(res.status===206){
        const part=extentOf(res);
        if(!part || part.from!==offset || part.total!==data.length || part.end!==data.length)
          throw Error('Invalid film continuation');
        pos=offset;
      }else if(res.status!==200)throw Error('Film continuation unavailable');
      const reader=res.body.getReader();
      while(!failed){
        const {done,value}=await reader.read();
        if(done)break;
        // Some intermediaries return 200 on the second request. Skip
        // the already verified prefix without resetting clocks or frames.
        const skip=Math.max(0,offset-pos);
        pos+=value.length;
        if(pos>offset){
          data.set(value.subarray(skip),offset);
          offset=pos;advance(offset);
        }
      }
      if(offset!==data.length)throw Error('Incomplete film continuation');
    }catch(error){
      if(request.signal.aborted)continue;
      request.abort();
      if(retry)throw error;
      retry=true;
    }finally{transfers.delete(request)}
  }
}
async function film(name,slot) {
  const url='prism-'+name+'-hd2.mp4';
  const {response,part}=await opening(url);
  let received=0,data,reader;
  if(response.body?.getReader) {
    reader=response.body.getReader();
    let size=part?.total || Number(response.headers.get('content-length'));
    if(!(size>0 && size<=8e6)){
      const prefix=new Uint8Array(8192),chunks=[];
      while(received<prefix.length){
        const {value,done}=await reader.read();
        if(done)throw Error('Interrupted film header');
        prefix.set(value.subarray(0,prefix.length-received),received);
        chunks.push(value);
        received+=value.length;
      }
      size=filmExtent(prefix);
      data=new Uint8Array(size);
      received=0;
      for(const chunk of chunks){
        data.set(chunk,received);
        received+=chunk.length;
      }
    }else data=new Uint8Array(size);
    const read=async()=>{
      const {value,done}=await reader.read();
      if(done){
        if(received!==(part?.end||size))throw Error('Interrupted film');
        return false;
      }
      data.set(value,received);
      received+=value.length;
      return true;
    };
    while(received<8192 && await read()){}
    (async()=>{
      while(!failed && await read()){}
      if(part)await continueFilm(url,data,received,n=>{received=n});
    })().catch(faults);
  }else{
    data=new Uint8Array(await response.arrayBuffer());received=data.length;
  }
  const {key,count,config,offsets}=table(data,data.length);
  postMessage({type:'progress'});
  const queue=[];
  const map=texture();
  // Phase the four independent 25 fps clocks across a 40 ms interval.
  // Keep original timestamps and show every first frame together.
  const phase=slot*10-15;
  let submitted=0,displayed=-1,age=0,uploaded=false;
  let decoder,deferred;
  // Avoid synchronising the GL and video drivers four times per frame.
  // Start copying as the decoder produces a sample. Never delay the film
  // clock to wait for the copy. Old WebCodecs can only upload directly.
  let copy=packed;
  const pending=new WeakMap(),spares=[];
  function prepare(video){
    const w=video.displayWidth,h=video.displayHeight;
    const pixels=spares.pop()||new Uint8Array(w*h*4);
    try {
      video.copyTo(pixels,{format:'RGBA',colorSpace:'srgb'}).then(planes=>{
        if(planes.length!==1||planes[0].stride!==w*4){copy=false;return}
        if(video.format)pending.set(video,pixels);
      },()=>{copy=false});
    }catch{copy=false}
  }
  function resume(){
    // Rejoin at the preceding sync sample, preserving the last texture.
    // Never seek or re-fetch a film on a short scroll reversal.
    submitted=displayed+1;
    while(submitted>0 && !key.has(submitted%count))submitted--;
    const current=decoder=new VideoDecoder({output:f=>{
      if(failed || decoder!==current || f.timestamp<=displayed*40000)f.close();
      else {if(copy)prepare(f);queue.push(f)}
    },error:e=>{if(decoder===current)faults(e)}});
    decoder.configure(packed?{...config,hardwareAcceleration:'prefer-software'}:config);
    feed();
  }
  function feed(){
    // Bound both the decoded queue and the work needed to resume.
    let budget=6;
    while(budget-- && submitted-displayed<5 && decoder.decodeQueueSize<5){
      const i=submitted%count;
      if(offsets[i+1]>received)break;
      decoder.decode(new EncodedVideoChunk({type:key.has(i)?'key':'delta',
        timestamp:submitted*40000,duration:40000,data:data.subarray(offsets[i],offsets[i+1])}));
      submitted++;
    }
  }
  const track={
    map,
    step(delta,inView){
      if(!decoder)resume();
      if(uploaded)age=Math.min(80,age+delta);
      if(queue.length && (!uploaded || age>=39.98)) {
        let video=queue.shift();
        if(uploaded && age>=79.98 && queue.length){video.close();video=queue.shift();age-=40}
        displayed=Math.round(video.timestamp/40000);
        age=uploaded?Math.max(0,age-40):phase;
        deferred?.close();
        deferred=video;
      }
      // Keep time even out of view, but only transfer the latest frame
      // when the pane can be seen again. Always prime the first texture.
      if(deferred && (inView || !uploaded)){
        const video=deferred;
        deferred=null;
        gl.bindTexture(gl.TEXTURE_2D,map);
        try{
          const pixels=packed&&pending.get(video);
          if(pixels){
            const w=video.displayWidth,h=video.displayHeight;
            if(uploaded)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
            else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
            pending.delete(video);
            if(spares.length<5)spares.push(pixels);
          }else if(uploaded)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,video);
          else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video);
        }
        finally{video.close()}
        uploaded=true;
      }
      feed();
      return uploaded;
    },
    get number(){return displayed},
    close(){ for(const f of queue) f.close();queue.length=0;
      deferred?.close();deferred=null;
      if(decoder && decoder.state!=='closed') decoder.close();
      decoder=null;age=phase; }
  };
  return track;
}
const vertex=`#version 300 es
precision highp float;
uniform vec2 viewport;
uniform vec4 rect;
uniform vec4 turn;
uniform int kind;
// Instance records are in the original back-to-front paint order.
uniform vec4 shard[96];
layout(location=0) in vec4 cut;
layout(location=1) in vec3 plane;
out vec2 bevels;
flat out vec3 facets;
flat out vec4 tile;
out vec2 uv;
void main() {
  vec2 a=vec2(gl_VertexID&1,gl_VertexID>>1)-.5;
  vec4 placement=rect,rotation=turn;
  if(kind==1){
    int i=gl_InstanceID*3;
    placement=shard[i];
    rotation=shard[i+1];
    facets=shard[i+2].xyz;
    int cell=int(facets.x);
    if(cell<16)tile=vec4(float(cell%5)+.006,float(cell/5)+.006,.988,.988)/vec4(5.,3.,5.,3.);
    else tile=vec4(float(cell%4)+.005,float((cell-16)/4)+.005,.99,.99)*.25;
  }
  if(kind==0){
    a=cut.xy-.5;
    bevels=cut.zw;
    facets=plane;
  }
  uv=a+.5;
  vec2 v=a*placement.zw;
  float z=dot(v,rotation.zw);
  v-=z*rotation.zw*.5;
  vec2 rotated=mat2(rotation.x,rotation.y,-rotation.y,rotation.x)*v;
  float depth=1.-z/(viewport.x*1.55);
  vec2 pos=(placement.xy*depth+rotated)*2./viewport-depth;
  gl_Position=vec4(pos.x,${packed?'':'-'}pos.y,0.,depth);
}`;
const fragment=`#version 300 es
precision highp float;
precision highp int;
in vec2 uv;
in vec2 bevels;
flat in vec3 facets;
flat in vec4 tile;
out vec4 pixel;
uniform sampler2D body,scene;
uniform vec4 crop;
uniform vec4 lamp;
uniform vec4 tone;
uniform vec2 framing;
uniform vec2 gaze;
uniform float invHeight;
uniform int kind;
float sat(float x){return clamp(x,0.,1.);}
float band(float d,float w){return 1.-smoothstep(0.,w,abs(d));}
vec3 desat(vec3 col,float a){return mix(col,vec3(dot(col,vec3(.24,.66,.10))),a);}
void main(){
  if(kind==3){
    // Reproject the same far glass as the page beneath the cover. Ease
    // into the edge of the source instead of exposing an empty border.
    vec2 p=vec2(.5)+(uv-.5)*vec2(.892857,1.);
    vec2 fade=smoothstep(vec2(0.),vec2(.28),.5-abs(p-.5));
    p+=gaze*vec2(.153,.098)*fade;
    vec3 base=texture(body,p).rgb*.68+vec3(.014,.021,.042);
    // Return to the fixed page artwork before reaching the moving edge.
    float alpha=${packed?'1.':'tone.x*smoothstep(.006,.245,1.-uv.y)'};
    pixel=vec4(base*alpha,alpha);
    return;
  }
  float edgeFade=smoothstep(.002,.057,${packed?'1.-':''}gl_FragCoord.y*invHeight);
  if(kind==1){
    vec2 st=tile.xy+uv*tile.zw;
    vec4 src=facets.x<16. ? texture(body,st) : texture(scene,st);
    vec2 q=uv-.5;
    float core=length(q*vec2(1.68,1.85));
    float bevel=smoothstep(.28,.94,core);
    float pass=band(dot(q,vec2(.81,.45))-facets.z,.18);
    float lace=band(dot(q,vec2(.81,.45))-facets.z,.031);
    float coverage=facets.x>=7. && facets.x<16. ? .94 : mix(.49,.97,bevel);
    float alpha=src.a*sat(coverage*facets.y+pass*.18);
    vec3 light=desat(src.rgb,.14)*(1.18+.15*bevel)
      +vec3(.52,.77,1.)*(pass*.24+lace*.48)*(.27+.73*bevel);
    // Keep clear centres on the small prisms, tint their travelling rim.
    light+=mix(vec3(.18,.64,1.),vec3(1.,.57,.28),uv.y)*(.19*bevel+.09*pass);
    pixel=vec4(light*alpha,alpha)*edgeFade;
    return;
  }
  // The same exact distances, perspective-interpolated within each cut.
  float d=bevels.x,d2=bevels.y;
  vec2 normal=facets.xy;
  float index=facets.z;
  vec2 ray=(uv-lamp.xy)*vec2(1.,tone.y);
  vec2 axis=vec2(tone.z,tone.w);
  float hot=lamp.z;
  float r2=dot(ray,ray);
  // Outside the bevel, only the tip's star and its halo can contribute.
  // Reject pixels beyond both supports before evaluating their highlights.
  if(d<-.084 && r2>max(.027,(114.*hot-1.)/490.))discard;
  float bloom=.95/(1.+r2*490.);
  float crossRay=dot(ray,axis);
  float ray2=dot(ray,vec2(-axis.y,axis.x));
  float star=(band(ray2,.0035)*band(crossRay,.164)
            +band(crossRay,.0025)*band(ray2,.08)+band(length(ray),.014))*hot;
  float flash=hot*bloom*.48+star*.77;
  float px=tone.x;
  if(d< -px){
    if(d<-.084 && flash<.004)discard;
    float spread=band(d,.084);
    float scatter=spread*spread*(.037+.076*band(dot(uv,axis)+lamp.w,.22));
    vec3 halo=mix(vec3(.32,.72,1.),vec3(.93,.49,.89),uv.y);
    pixel=vec4(halo*scatter+vec3(.73,.88,1.)*flash,sat(flash+scatter*.42))*edgeFade;return;
  }
  vec2 p=clamp(uv,vec2(.001),vec2(.999));
  vec3 stone=texture(body,crop.xy+p*crop.zw).rgb;
  float internal=1.-smoothstep(.01,.13,d);
  float joint=1.-smoothstep(.01,.066,abs(d2-d));
  float phase=dot(p,axis)+lamp.w;
  float light=sin(phase*5.9+index*.97)*.5+.5;
  // Leave the subject and its lettering at their original aspect ratio.
  // Near an edge, turn the refracted ray inward, fading the excess height
  // back into the mineral instead of exposing the rectangle of the film.
  float inner=smoothstep(.003,.126,d);
  vec2 f=vec2(p.x-framing.x,(p.y-.5)*tone.y*1.7777778)/framing.y+.5;
  // The film sits below the top facet. Slide the reflected subject a
  // little against the rim without stretching the frame or its lettering.
  f+=gaze*vec2(.045,.058)*(.6+.4*inner);
  float cut=1.-smoothstep(.444,.599,max(abs(f.x-.5),abs(f.y-.5)));
  vec2 bend=normal*(.012+.037*internal)*internal;
  f+=bend;
  f.y=clamp(f.y,.002,.998);
  vec3 movie=texture(scene,f).rgb;
  vec3 glass=desat(stone,.22);
  vec3 vein=desat(movie,.13)*.93+vec3(.022,.024,.048);
  float transmit=(.27+.585*inner)*cut*(1.-.27*joint*internal);
  vec3 color=mix(glass*.91,vein,transmit);
  color+=glass*vec3(.17,.16,.20)*(1.-.76*movie);
  float rim=1.-smoothstep(.0,px*1.46,d);
  float depth=abs(d-.049-.016*index);
  float crest=band(depth,px*1.18)*(.12+.20*light)*internal;
  float fillet=band(d2-d,px*1.4)*internal*.19;
  vec3 spectrum=mix(vec3(.38,.76,1.),vec3(1.,.67,.53),light);
  float caustic=band(phase,.104)*.115+band(phase,.018)*.165;
  float arc=band(phase+.18,.053)*.066;
  vec3 reflection=spectrum*(crest+fillet+rim*(.33+.43*light)+caustic*(.46+internal))
        +vec3(.67,.54,.92)*arc+vec3(.84,.91,1.)*flash+spectrum*light*light*internal*.16;
  reflection+=vec3(.19,.46,.94)*band(d-.026,.033)*(.07+.19*(1.-light));
  color+=reflection*(1.-.55*min(color,vec3(1.)));
  float alpha=max(smoothstep(-px,px,d)*(.92+.08*internal),sat(flash));
  pixel=vec4(color*alpha,alpha)*edgeFade;
}`;
function programFor(v,f){
  const result=gl.createProgram();
  for(const [kind,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,src);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(result,shader);gl.deleteShader(shader);
  }
  gl.linkProgram(result);
  if(!gl.getProgramParameter(result,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(result));
  gl.useProgram(result);
  return result;
}
const batch=new Float32Array(32*12);
let cutArray,cutBuffer;
// Both edge distances are affine wherever the nearest two edges stay the
// same. Partition that region once on resize. This avoids eight plane tests
// per pixel and keeps the bevels sharp at any device pixel ratio.
function clip(poly,a,b,c){
  if(!poly.length)return poly;
  const out=[];
  let prev=poly[poly.length-1],d=a*prev[0]+b*prev[1]+c;
  for(const point of poly){
    const x=point[0],y=point[1],s=a*x+b*y+c;
    if((s>=0)!==(d>=0)){
      const k=d/(d-s);
      out.push([prev[0]+(x-prev[0])*k,prev[1]+(y-prev[1])*k]);
    }
    if(s>=0)out.push(point);
    prev=point;d=s;
  }
  return out;
}
function buildCuts(plate,data){
  const planes=plate.planes,box=[[-.17,-.17],[1.17,-.17],[1.17,1.17],[-.17,1.17]];
  function nearest(poly,plane,skip){
    for(const e of planes){
      if(e===plane || e===skip)continue;
      poly=clip(poly,e[0]-plane[0],e[1]-plane[1],e[2]-plane[2]);
      if(poly.length<3)break;
    }
    return poly;
  }
  function emit(poly,e,f){
    for(let i=2;i<poly.length;i++){
      for(const [x,y] of [poly[0],poly[i-1],poly[i]]){
        data.push(x,y,x*e[0]+y*e[1]+e[2],x*f[0]+y*f[1]+f[2],e[0],e[1],e[3]);
      }
    }
  }
  plate.first=data.length/7;
  for(const e of planes){
    const cell=nearest(box,e);
    if(cell.length<3)continue;
    const core=clip(cell,e[0],e[1],e[2]+.084);
    for(const f of planes)if(f!==e && core.length>=3)emit(nearest(core,f,e),e,f);
    // Outside the reflected rim only the tip flare contributes. Its
    // maximum intensity is 1.59. Keep the entire .004 support plus margin.
    let flare=clip(cell,-e[0],-e[1],-e[2]-.084);
    for(let i=0;i<12 && flare.length>=3;i++){
      const a=cos(i*PI/6),b=sin(i*PI/6)*plate.height/plate.width;
      flare=clip(flare,a,b,.62-a*plate.tip[0]-b*plate.tip[1]);
    }
    emit(flare,e,e);
  }
  plate.count=data.length/7-plate.first;
}
function fit(next) {
  layout=next;
  if(packed)layout.dpr=Math.min(layout.dpr,2.1,Math.sqrt(885000/(layout.w*layout.h)));
  if(!gl)return;
  const {w,h,dpr,plates}=layout;
  if(canvas.width!==Math.round(w*dpr))canvas.width=Math.round(w*dpr);
  if(canvas.height!==Math.round(h*dpr))canvas.height=Math.round(h*dpr);
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.uniform2f(loc.viewport,w,h);
  gl.uniform1f(loc.invHeight,1/canvas.height);
  const data=[];
  for(const plate of plates){
    const {outline:[...vertices],height,width}=plate;
    const xs=vertices.map(p=>p[0]),ys=vertices.map(p=>p[1]);
    const left=Math.min(...xs),top=Math.min(...ys);
    const w=Math.max(...xs)-left,h=Math.max(...ys)-top;
    const u=vertices.map(([x,y])=>[(x-left)/w,(y-top)/h]);
    plate.crop=[left/1672,top/941,w/1672,h/941];
    plate.planes=[];
    for(let j=0;j<u.length;j++){
      const [a,b]=u[j],[c,d]=u[(j+1)%u.length];
      const len=Math.hypot((a-c)*width,(b-d)*height);
      const nx=(b-d)*height/len,ny=(c-a)*width/len;
      const k=nx*(.5-a)+ny*(.5-b)>0?1:-1;
      const x=k*nx,y=k*ny*height/width;
      plate.planes.push([x,y,-a*x-b*y,(j*7%5)*.46]);
    }
    plate.tip=u[plate.tipIndex];
    plate.corners=u;
    buildCuts(plate,data);
    plate.trim=u.filter(p=>p[0]===0 || p[0]===1);
    const clipped=Math.max(0,width*.5-plate.x,plate.x+width*.5-layout.w)/width;
    plate.focus=[.5+(plate.x>layout.w*.5?-.36:.33)*clipped,1.-clipped*.48];
  }
  if(!cutArray){
    cutArray=gl.createVertexArray();
    cutBuffer=gl.createBuffer();
    gl.bindVertexArray(cutArray);
    gl.bindBuffer(gl.ARRAY_BUFFER,cutBuffer);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);
    gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,16);
    gl.bindVertexArray(null);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,cutBuffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);
}
function surface(map,unit){
  gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,map);
}
// The reflected caustics travel on four curved sheets. Evaluate the curves
// at the vertices, not once per display pixel. The centre is reserved for type.
const beamV=`#version 300 es
precision highp float;
uniform vec4 scene;
uniform vec3 eye;
uniform int stars;
out vec4 light;
out vec4 ray;
out vec2 pulsePosition;
float hash(float n){return fract(sin(n*17.7+1.3)*3528.137);}
void main(){
  float t=scene.z;
  vec2 size=scene.xy;
  float gain=scene.w;
  vec2 shift=eye.xy;
  float spark=eye.z;
  vec2 p;
  bool wide=size.x>size.y;
  if(stars==1){
    float i=float(gl_VertexID);
    float a=hash(i+3.),b=hash(i+13.),c=hash(i+81.);
    float z=.22+.78*c;
    float v=fract(b+t*(.024+.042*c));
    float x=fract(a+sin(v*6.28+t*.36+i)*.044+v*.29);
    p=vec2(x,1.-v)+shift*(.54-z)*vec2(.31,.18);
    float flare=pow(.5+.5*sin(t*(1.2+z*1.71)+i*2.936),6.);
    float fade=smoothstep(.0,.11,min(v,1.-v))*smoothstep(.18,.42,length((p-.5)*vec2(1.,1.54)));
    float radius=(3.+z*4.+flare*14.*c*c)*clamp(min(size.x,size.y)/760.,.62,1.65);
    gl_PointSize=radius;
    light=vec4(mix(vec3(.34,.78,1.),vec3(1.,.72,.91),b),fade*(.24+.67*flare+.23*spark)*gain);
    ray=vec4(c,flare,i,0.);
    pulsePosition=vec2(0.);
  } else {
    int k=gl_InstanceID;
    float u=float(gl_VertexID/2)/104.;
    float s=float(gl_VertexID%2)*2.-1.;
    float j=float(k);
    float a=t*(.79+.082*j)+j*2.45;
    float f=sin(a),g=cos(a*.81);
    float x=u*1.48-.24;
    float bend=sin(5.3*u-a*.65+.77*j);
    float wave=sin(8.4*u+a)*.017;
    // Parallel edges keep the interpolation linear between successive
    // spans. Vary the optical width inside the strip to avoid a saw edge.
    float w=k<2?.138:.102;
    float drift=.117*f+.043*sin(a*1.51);
    if(k<2){
      // Two luminous folds curling around the diagonally opposed cuts.
      float y=.265+.47*pow(abs(x-.65),2.)-.108*x+drift+.09*bend+wave;
      p=vec2(x,y+s*w);
      if(k==1)p=1.-p;
      if(wide)p.y+=k==0?-.06:.06;
    }else{
      float y=x;
      float side=.088+.097*f+.05*g+.08*bend-.23*(y-.5)+wave;
      p=vec2(side+s*w,y);
      if(k==3)p=1.-p;
    }
    p-=shift*vec2(.181,.102)*(k<2?1.:.74);
    float pulse=sin(u*6.74-a*2.06+.8)*.5+.5;
    float hue=.5+.5*cos(a*.79+u*6.4);
    vec3 cool=mix(vec3(.14,.38,1.),vec3(.31,.92,1.),hue);
    vec3 warm=mix(vec3(.57,.32,1.),vec3(1.,.63,.46),hue);
    vec3 tint=(k%2==0)?cool:warm;
    float edge=smoothstep(.1,.4,length((p-.5)*vec2(1.,1.7)));
    float power=(.53+.48*pulse+.59*pow(pulse,7.)+.35*spark)*(k<2?1.:.88);
    light=vec4(tint,gain*power*edge);
    ray=vec4(s,bend,g+u*4.8-a*.84,.73+.19*bend+.14*sin(a+u*6.7));
    float focus=fract(a*.225+.21+.13*j);
    pulsePosition=vec2((u-focus)*((k<2?size.x/size.y:size.y/size.x)*10.),sin(a*.71+u*8.));
  }
  gl_Position=vec4(p.x*2.-1.,${packed?'p.y*2.-1.':'1.-p.y*2.'},0.,1.);
}`;
const beamF=`#version 300 es
precision highp float;
precision highp int;
uniform int stars;
in vec4 light;
in vec4 ray;
in vec2 pulsePosition;
uniform vec4 scene;
out vec4 pixel;
float band(float x,float w){return 1.-smoothstep(0.,w,abs(x));}
void main(){
  vec3 color;
  if(stars==1){
    vec2 p=abs(gl_PointCoord-.5)*2.;
    float r=dot(p,p);
    float point=.78*band(r,.054)+.32*band(r,.76);
    float streak=band(p.x*p.y,.012)*band(r,1.)*ray.y*.77;
    color=(light.rgb+.21)*(point+streak);
  }else{
    float s=ray.x/ray.w;
    float strip=s-.21*ray.y;
    float halo=band(s,.99);
    float fold=band(strip,.39);
    float core=band(strip,.066);
    float high=band(strip+.024,.017);
    float veil=band(s+.29+.34*ray.y,.16);
    float filament=band(s+.29+.34*ray.y,.016);
    float fine=band(s-.29+.27*ray.y+.14*pulsePosition.y,.024);
    float ripple=.5+.5*sin(17.*strip+ray.z*3.);
    float silk=band(s-.18+.23*ray.y,.38)*ripple;
    vec2 pin=vec2(pulsePosition.x,strip*ray.w);
    float glint=band(pin.x,.37)*band(pin.y,.026)+band(pin.y,.13)*band(pin.x,.023);
    float pearl=1./(1.+dot(pin,pin)*113.);
    color=light.rgb*(halo*.19+fold*.24+veil*.18+silk*.19)
       +mix(light.rgb,vec3(1.),.42)*(core*.39+high*.47+filament*.21+fine*.17)
       +mix(light.rgb,vec3(1.),.62)*(glint*.61+pearl*.81)*halo;
  }
  color*=light.a*smoothstep(.007,.155,${packed?'1.-':''}gl_FragCoord.y/scene.y);
  pixel=vec4(color,max(color.r,max(color.g,color.b))*.51);
}`;
let beams,view,eye,stars;
function prepareLight(){
  beams=programFor(beamV,beamF);
  view=gl.getUniformLocation(beams,'scene');
  eye=gl.getUniformLocation(beams,'eye');
  stars=gl.getUniformLocation(beams,'stars');
}
function sky(t,x,y,spark,calm){
  gl.useProgram(beams);
  gl.uniform4f(view,canvas.width,canvas.height,calm?t*.31:t,calm?.63:1.);
  gl.uniform3f(eye,x,y,spark);
  gl.uniform1i(stars,0);
  gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,210,4);
  gl.uniform1i(stars,1);
  gl.drawArrays(gl.POINTS,0,94);
  gl.useProgram(program);
}
let lookX=0,lookY=0,depthX=0,depthY=0,lightKick=0;
let rateX=0,rateY=0;
function look(x,y){
  lookX=x;lookY=y;
}
// Closed-form critically damped camera. Retain velocity between samples,
// so direction changes remain smooth regardless of sensor or frame rate.
function advance(dt){
  const t=dt*.001,k=21,d=Math.exp(-k*t);
  const dx=depthX-lookX,dy=depthY-lookY;
  const ax=rateX+k*dx,ay=rateY+k*dy;
  depthX=lookX+(dx+ax*t)*d;
  depthY=lookY+(dy+ay*t)*d;
  rateX=(rateX-ax*k*t)*d;
  rateY=(rateY-ay*k*t)*d;
  // A held position should never pulse just because the sensor is noisy.
  const energy=Math.max(0,Math.min(1,(Math.hypot(rateX,rateY)-.5)*.16));
  lightKick=Math.max(energy,lightKick*Math.exp(-dt/260));
}
// Keep the two cropped faces just beyond the screen, even at full
// perspective. This is the same projection as the glass vertex shader.
function cropPlane(p,x,side,zoom,c,s,rx,ry,w){
  let limit=Infinity;
  for(const [u,v] of p.trim){
    if((u-.5)*side<0)continue;
    const dx=(u-.5)*p.width*zoom,dy=(v-.5)*p.height*zoom;
    const z=dx*rx+dy*ry;
    const edge=((dx-z*rx*.5)*c-(dy-z*ry*.5)*s)/(1-z/(w*1.55));
    limit=Math.min(limit,side*(x+edge-(side>0?w:0)));
  }
  // Smooth the stop over the final eight pixels.
  const inset=Math.max(0,8-limit);
  return x+side*(inset<8 ? inset*inset/16 : inset-4);
}
function approach(value,gap){
  return gap>0 ? gap*Math.tanh(value/gap) : 0;
}
// Project both outlines onto the diagonals along which their shoulders
// meet. Reuse the scratch space and ease apart only as the cuts converge.
const axes=[.4,.55,.7,.86,1.05,1.28,1.53];
const edges=[new Float32Array(axes.length),new Float32Array(axes.length)];
function shoulderSpace(i,p,x,y,zoom,c,s,rx,ry,w,unit){
  const side=edges[i],sign=i===0?1:-1;
  side.fill(-Infinity);
  for(const point of p.corners){
    const dx=(point[0]-.5)*p.width*zoom,dy=(point[1]-.5)*p.height*zoom,z=dx*rx+dy*ry;
    const u=dx-z*rx*.5,v=dy-z*ry*.5,depth=1-z/(w*1.55);
    const a=x+(u*c-v*s)/depth,b=y+(u*s+v*c)/depth;
    for(let j=0;j<axes.length;j++)side[j]=Math.max(side[j],sign*(a+axes[j]*b));
  }
  if(!i)return 0;
  let shift=Infinity;
  for(let j=0;j<axes.length;j++)shift=Math.min(shift,edges[0][j]+side[j]+unit*8);
  return .5*(shift+Math.sqrt(shift*shift+16));
}
// QQ shares one opaque backdrop across the first three chapters. Keep the
// portals and the profile on their scrolling surfaces beside their labels.
// Otherwise the backdrop worker can display a pose one scroll event late.
let book, pageY=0, pages, resting=false;
const plateV=`#version 300 es
out vec2 uv;
void main(){
  uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
const plateF=`#version 300 es
precision highp float;
in vec2 uv;
out vec4 pixel;
uniform sampler2D paper, mist, cover;
uniform vec4 drift;
uniform vec3 fade;
uniform vec2 size;
vec2 inverseTurn(vec2 v,vec2 cs){
  return vec2(dot(v,cs),dot(v,vec2(-cs.y,cs.x)));
}
void main(){
  vec2 xy=uv*size;
  vec2 sky=inverseTurn(xy-size*(.5+drift.xy),drift.zw)/(size*1.14)+.5;
  vec4 light=texture(mist,sky);
  vec3 bg=mix(texture(paper,uv).rgb,light.rgb,light.a*fade.x);
  if(uv.y+fade.y<1. && fade.z>0.){
    // As the lower edge lifts, dissolve it into the uninterrupted sky.
    // At rest the last row is identical to the full cover.
    float feather=.00001+.16*smoothstep(0.,.18,fade.y);
    float edge=smoothstep(0.,feather,1.-uv.y-fade.y);
    bg=mix(bg,texture(cover,uv+vec2(0.,fade.y)).rgb,fade.z*edge);
  }
  pixel=vec4(bg,1.);
}`;
async function prepareBook(){
  const maps=await Promise.all(['qq-sky0-v1.webp','qq-sky1-v1.webp'].map(still));
  const pass=programFor(plateV,plateF);
  const uniforms={};
  for(const key of ['size','drift','fade'])
    uniforms[key]=gl.getUniformLocation(pass,key);
  for(const [i,key] of ['paper','mist','cover'].entries()){
    gl.uniform1i(gl.getUniformLocation(pass,key),i);
    if(i>=2){
      maps.push(texture());
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    }
  }
  gl.useProgram(program);
  book={pass,maps,uniforms};
  postMessage({type:'book'});
}
function ramp(p,keys){
  for(let i=2;i<keys.length;i+=2){
    if(p<=keys[i])return keys[i-1]+(keys[i+1]-keys[i-1])*(p-keys[i-2])/(keys[i]-keys[i-2]);
  }
  return keys[keys.length-1];
}
function turn(){
  const {pass,maps,uniforms:u}=book;
  const {w,h}=layout;
  const t=Math.min(1,pageY/h),offset=Math.min(1,t+Math.min(1,t/.96)*.04);
  const opacity=ramp(t,[0,1,.22,1,.4,.93,.64,.55,.83,.14,.96,0]);
  if(opacity>0){
    // Copy just the remaining visible rows. Never sample the drawing
    // attachment while it is bound as a render target.
    surface(maps[2],gl.TEXTURE2);
    if(book.width!==canvas.width||book.height!==canvas.height){
      book.width=canvas.width;book.height=canvas.height;
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,canvas.width,canvas.height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    }
    const y=Math.max(0,Math.floor(offset*canvas.height)-1);
    gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,y,0,y,canvas.width,canvas.height-y);
  }
  gl.useProgram(pass);
  gl.disable(gl.BLEND);
  for(let i=0;i<maps.length;i++)surface(maps[i],gl.TEXTURE0+i);
  const wave=-cos((clock+1800)*PI/7000),rot=wave*PI/60;
  gl.uniform2f(u.size,w,h);
  gl.uniform4f(u.drift,.0456*wave,.0342*wave,cos(rot),sin(rot));
  gl.uniform3f(u.fade,.775+.225*wave,offset,opacity);
  gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.BLEND);
  gl.useProgram(program);
}
function draw(dt){
  const {w,h,dpr,plates,pieces,calm,copyW=w*.6,copyH=h*.28}=layout;
  const t=clock*.001;
  const sway=calm?.17:1;
  advance(dt);
  const travel=calm?.55:1;
  const tx=depthX*travel,ty=depthY*travel;
  // Ease through centre without a kink in the sensor response. The two
  // shoulders follow separate arcs so the inner tips can pass each other.
  const leftward=tx<0 ? tx*tx/(.05-tx) : 0;
  const rightward=tx>0 && h>=w ? tx*tx/(.05+tx) : 0;
  const speed=lightKick*sway;
  const unit=Math.min(1.36,Math.min(w,h)/360);
  gl.clear(gl.COLOR_BUFFER_BIT);
  if(visible<.73){
    gl.enable(gl.SCISSOR_TEST);
    const rows=Math.ceil(canvas.height*(visible+.27));
    gl.scissor(0,packed?canvas.height-rows:0,canvas.width,rows);
  }
  gl.uniform2f(loc.gaze,tx,ty);
  const movement=Math.max(Math.abs(tx),Math.abs(ty));
  if(horizon && (packed || movement>.002)){
    // The first pass replaces transparent black. No destination read.
    gl.disable(gl.BLEND);
    gl.uniform1i(loc.kind,3);
    gl.uniform4f(loc.rect,w*.5,h*.5,w,h);
    gl.uniform4f(loc.turn,1,0,0,0);
    gl.uniform4f(loc.tone,.93*Math.min(1,movement*3.3),0,0,0);
    surface(horizon,gl.TEXTURE0);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    gl.enable(gl.BLEND);
  }
  sky(t,tx,ty,speed,calm);
  gl.uniform1i(loc.kind,0);
  gl.bindVertexArray(cutArray);
  surface(optics,gl.TEXTURE0);
  for(let i=0;i<4;i++){
    const p=plates[i];
    const phase=t*(.84+.061*i)+.34+i*2.31;
    const theta=phase+sin(phase*1.31)*.18;
    const k=cos(theta)*sway, m=sin(theta)*sway;
    const front=i===0||i===3;
    const depth=front?42:19;
    const angle=(1.18*k+.29*sin(phase*1.73)*sway)*p.spin+tx*.077+ty*(front?-.03:.03);
    let x=p.x+p.dx*(k*.98+.19*m)+tx*depth*unit;
    let y=p.y+p.dy*(m*1.08-.09*k)+ty*unit*(front?30:13);
    const zoom=1+(front?.135:.043)*Math.max(0,i===0||i===2?tx:-tx)+(i===1?.075*leftward:0);
    if(i===0 && h>=w)y-=unit*(rightward*13+Math.max(0,ty)*9);
    if(i===1)x+=(rightward*13-leftward*26)*unit;
    const c=cos(angle),s=sin(angle),rx=.148*k+tx*.26,ry=.163*m+ty*.23;
    if(front)x=cropPlane(p,x,i===0?-1:1,zoom,c,s,rx,ry,w);
    if(i===1 && h>=w){
      // The inner tip is the lowest vertex. Bound its actual projection,
      // leaving the full horizontal stroke to pass over the distant light.
      const dx=-p.width*.5*zoom,dy=p.height*.5*zoom,z=dx*rx+dy*ry;
      const tip=((dx-z*rx*.5)*s+(dy-z*ry*.5)*c)/(1-z/(w*1.55));
      const limit=(h-copyH)*.5-10-tip;
      const gap=limit-y;
      y=limit-.5*(gap+Math.sqrt(gap*gap+49));
    }
    if(i<2 && h>=w)x+=shoulderSpace(i,p,x,y,zoom,c,s,rx,ry,w,unit);
    gl.uniform4f(loc.rect,x,y,p.width*zoom,p.height*zoom);
    gl.uniform4f(loc.turn,c,s,rx,ry);
    gl.uniform4fv(loc.crop,p.crop);
    gl.uniform2fv(loc.framing,p.focus);
    const hot=.15+Math.pow((1+sin(t*1.87+4.1*i+tx*1.8))*.5,8)*.98+speed*.46;
    const dir=p.axis+.18*sin(phase)+tx*.19+ty*.16;
    const a=cos(dir),b=sin(dir);
    gl.uniform4f(loc.tone,1/(p.width*dpr),p.height/p.width,a,b);
    gl.uniform4f(loc.lamp,...p.tip,hot,.97*sin(t*(.9+.065*i)+i*2.6)-(a+b)*.5+tx*.63+ty*.39);
    surface(tracks[i].map,gl.TEXTURE1);
    gl.drawArrays(gl.TRIANGLES,p.first,p.count);
  }
  gl.bindVertexArray(null);
  // Keep the individual orbits, refraction and both source atlases, but
  // submit one instanced pass instead of changing textures per fragment.
  gl.uniform1i(loc.kind,1);
  surface(crystal,gl.TEXTURE0);
  surface(polished,gl.TEXTURE1);
  let write=0;
  for(const item of pieces){
    const {cell,x,y,length,glass,ratio,angle}=item;
    const atlas=cell<16;
    const phase=(t*(.69+.048*(cell%8))+cell*2.38);
    // Restrict fragments alongside the type, keep a longer reach above and below.
    const flank=Math.abs(y-h*.5)<copyH*.5+length*.25+5;
    const reach=(flank?14:21+Math.min(1,length/62)*38)*unit;
    let dx=tx*reach,dy=ty*(flank?29*unit:reach*.62);
    if(flank && dx*(x-w*.5)<0)
      dx=approach(dx,Math.abs(x-w*.5)-copyW*.5-length*.36-6);
    if(!flank && dy*(y-h*.5)<0)
      dy=approach(dy,Math.abs(y-h*.5)-copyH*.5-length*.25-8);
    dx+=(3.1+cell%3)*cos(phase)*sway;
    dy+=(3.7+cell%4*.74)*sin(phase+.2)*sway;
    const roll=sin(phase+.24)*sway;
    const a=angle+roll*(.10+.018*(cell%6))+.17*tx-.09*ty;
    const turn=cos(phase*.77)*sway;
    const offset=!atlas && cell<20?length*.12:0;
    const c=cos(a),s=sin(a);
    batch[write++]=x+dx+s*offset;batch[write++]=y+dy-c*offset;
    batch[write++]=length*ratio;batch[write++]=length;
    batch[write++]=c;batch[write++]=s;
    batch[write++]=turn*.36+.21*tx;batch[write++]=roll*.28+.18*ty;
    batch[write++]=cell;batch[write++]=glass*(.97+.09*cos(phase));
    batch[write++]=sin(phase*1.77+.96)*.84+tx*.36-ty*.4;
    write++;
    if(write===batch.length || item===pieces[pieces.length-1]){
      gl.uniform4fv(loc.shard,batch,0,write);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,write/12);
      write=0;
    }
  }
  if(visible<.73)gl.disable(gl.SCISSOR_TEST);
}
// While QQ is compositing a swipe, wait for a returned buffer instead of
// queueing old poses. The display can have at most one waiting frame and
// the worker at most one in progress. Use a timer on the detached surface.
let outstanding=0, lastPan=0, mistTick=false, period=1000/60;
const pool=[];
function schedule(){
  if(frame||!ready||!active||failed||(first&&standby))return;
  if(!packed){frame=requestAnimationFrame(tick);return}
  // Avoid queueing a second full-screen transfer while the page moves.
  if(outstanding>=(pageY>0?1:2))return;
  const now=performance.now();
  // Only the slow mist remains behind both chapters once a turn settles.
  mistTick=!!pages && pageY>=layout.h*.96 && now-lastPan>125;
  frame=setTimeout(()=>tick(performance.now()),Math.max(1,(mistTick?period*2:period)-now+stamp));
}
function publish(){
  const w=canvas.width,h=canvas.height,size=w*h*4;
  const reuse=pool.pop();
  const bytes=reuse?.byteLength===size ? new Uint8Array(reuse) : new Uint8Array(size);
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
  if(!first && bytes[4*((h>>1)*w+(w>>1))+3]<240)throw Error('Incomplete cover');
  outstanding++;
  const image=new ImageData(new Uint8ClampedArray(bytes.buffer),w,h);
  postMessage(book&&pages?{image,book:true,y:pageY,generation:pages.generation}:image,[bytes.buffer]);
}
function tick(now){
  frame=0;
  if(!active||failed)return;
  // A transferred canvas is already synchronized to the display. Keep
  // every tick, including 8.33 ms. Video timestamps and tilt use real time.
  const dt=stamp?Math.max(0,Math.min(80,now-stamp)):0;
  stamp=now;clock+=dt;
  try {
    gl.activeTexture(gl.TEXTURE1);
    let available=true;
    // Different download and decoder start times must not change the
    // stagger. Hold the four clocks until the first composite is ready.
    const turning=packed&&book&&pages&&pageY>0;
    if(packed)visible=turning?Math.max(0,1-pageY/layout.h):1;
    const coverVisible=!first||!turning||visible>.04;
    if(!coverVisible&&!resting){
      resting=true;
      release=setTimeout(()=>{if(resting)for(const track of tracks)track.close()},1600);
    }else if(coverVisible&&resting){
      clearTimeout(release);resting=false;
    }
    const topVisible=visible>(layout.h>=layout.w ? .48 : .24);
    for(let i=0;coverVisible&&i<tracks.length;i++){
      if(!tracks[i].step(first?dt:0,i>=2 || topVisible))available=false;
    }
    if(available){
      if(coverVisible)draw(dt);
      if(turning)turn();
      if(packed)publish();
      else if(resumed && visible>=.73){
        resumed=false;
        postMessage({type:'resumed'});
      }
      if(!first){
        if(gl.getError()!==gl.NO_ERROR)throw Error('Film upload');
        first=true;updateTransfers();postMessage({type:'painted'});
        if(packed && !layout.calm)prepareBook().catch(()=>gl.useProgram(program));
      }
    }
  } catch(error){faults(error);return}
  schedule();
}
function sync(run){
  if(!packed && run && first)resumed=true;
  active=run;
  updateTransfers();
  if(!active)rateX=rateY=lightKick=0;
  clearTimeout(release);
  if(!active){
    if(frame)packed?clearTimeout(frame):cancelAnimationFrame(frame);
    frame=0;stamp=0;
  }
  if(!active && ready)release=setTimeout(()=>{
    lookX=lookY=depthX=depthY=0;
    for(const track of tracks)track.close();
  },1600);
  schedule();
}
async function start(options) {
  canvas=options.canvas;
  gl=canvas.getContext('webgl2',{alpha:true,depth:false,stencil:false,antialias:false,
    premultipliedAlpha:true,powerPreference:packed?'high-performance':'low-power'});
  if(!gl||!self.VideoDecoder||(!packed&&!self.requestAnimationFrame)||!self.createImageBitmap)throw Error('No accelerated surface');
  canvas.addEventListener('webglcontextlost',()=>faults('Context lost'));
  const info=await VideoDecoder.isConfigSupported({codec:'avc1.64001f',codedWidth:640,codedHeight:360,optimizeForLatency:true});
  if(!info.supported)throw Error('No AVC decoder');
  share=options.share;
  // Overlap the optical maps and all four fast-start streams with GL setup.
  const maps=Promise.all(['assets/crystal-optics.webp','assets/mobile/facets.webp','phone-gems-v1.webp'].map(still));
  const backdrop=still('assets/prism-nocturne.webp').then(map=>{horizon=map});
  if(!packed)backdrop.catch(()=>{});
  const clips=Promise.all(['renxia-full','assemble','s1113','airfryer'].map(film));
  prepareLight();
  program=programFor(vertex,fragment);
  loc={};
  loc.shard=gl.getUniformLocation(program,'shard[0]');
  for(const key of ['viewport','rect','turn','body','scene','crop','lamp','tone','kind','framing','gaze','invHeight']){
    loc[key]=gl.getUniformLocation(program,key);
  }
  gl.uniform1i(loc.body,0);gl.uniform1i(loc.scene,1);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0,0,0,0);
  [[optics,crystal,polished],tracks]=await Promise.all([maps,clips,packed?backdrop:null]);
  fit(layout||options.layout);
  ready=true;
  sync(active);
}
onmessage=({data})=>{
  if(data.path){
    const finish=waiting.get(data.path);
    if(finish)finish(data.bitmap);
    else data.bitmap?.close();
  }else if(data.standby!==undefined){
    // Keep decoded frames, textures and in-flight downloads resident. Starting
    // the display clock from zero prevents a burst of catch-up on the reveal.
    clearTimeout(safety);
    standby=data.standby;
    if(standby)safety=setTimeout(()=>{standby=false;stamp=0;schedule()},3000);
    else {stamp=0;schedule()}
  }else if(packed && data.recycle){
    period=data.period||1000/60;
    outstanding--;
    if(pool.length<2)pool.push(data.recycle);
    schedule();
  }else if(packed && data.pages!==undefined){
    pages=data.pages;
    if(!pages)pageY=0;
    updateTransfers();
  }else if(packed && data.pageY!==undefined){
    const needed=needsFilm();
    pageY=data.pageY;
    if(needed!==needsFilm())updateTransfers();
    lastPan=performance.now();
    if(frame && mistTick){
      clearTimeout(frame);frame=0;
      schedule();
    }
  }
  else if(data.canvas){active=true;start(data).catch(faults)}
  else if(data.layout){layout=data.layout;if(ready)fit(layout)}
  else if(data.visible!==undefined)visible=data.visible;
  else if(data.tilt){if(active)look(data.tilt[0],data.tilt[1])}
  else if(data.status)postMessage({type:'position',frames:tracks.map(v=>v.number),eye:[depthX,depthY]});
  else if(data.run!==undefined)sync(data.run);
};
