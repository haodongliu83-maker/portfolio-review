// Mobile only. One transparent surface for four full films and the free
// shards. The DOM continues to own type, input, layout and page scrolling.
'use strict';
let canvas,gl,layout,program,loc,frame=0,active=false,ready=false,failed=false,visible=1;
let optics,polished,crystal,tracks=[],stamp=0,clock=0,first=false,release=0;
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
async function still(path) {
  const response=await fetch(path);
  if(!response.ok)throw Error('Missing optical map');
  const bitmap=await createImageBitmap(await response.blob(),{premultiplyAlpha:'none'});
  const map=texture(bitmap);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  bitmap.close();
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
async function film(name) {
  const response=await fetch('prism-'+name+'-hd2.mp4');
  if(!response.ok) throw Error('Film unavailable');
  let received=0,data,reader;
  const size=Number(response.headers.get('content-length'));
  if(size>0 && size<=8e6 && response.body) {
    reader=response.body.getReader();
    data=new Uint8Array(size);
    const read=async()=>{
      const {value,done}=await reader.read();
      if(done){if(received!==size)throw Error('Interrupted film');return false}
      data.set(value,received);
      received+=value.length;
      return true;
    };
    while(received<16384 && await read()){}
    (async()=>{while(!failed && await read()){}})().catch(faults);
  }else{
    data=new Uint8Array(await response.arrayBuffer());received=data.length;
  }
  const {key,count,config,offsets}=table(data,data.length);
  const queue=[];
  const map=texture();
  let submitted=0,displayed=-1,age=0,uploaded=false;
  let decoder;
  function resume(){
    // Rejoin at the preceding sync sample, preserving the last texture.
    // Never seek or re-fetch a film on a short scroll reversal.
    submitted=displayed+1;
    while(submitted>0 && !key.has(submitted%count))submitted--;
    const current=decoder=new VideoDecoder({output:f=>{
      if(failed || decoder!==current || f.timestamp<=displayed*40000)f.close();
      else queue.push(f);
    },error:e=>{if(decoder===current)faults(e)}});
    decoder.configure(config);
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
    step(delta){
      if(!decoder)resume();
      if(uploaded)age=Math.min(80,age+delta);
      if(queue.length && (!uploaded || age>=39.98)) {
        let video=queue.shift();
        if(uploaded && age>=79.98 && queue.length){video.close();video=queue.shift();age-=40}
        displayed=Math.round(video.timestamp/40000);
        gl.bindTexture(gl.TEXTURE_2D,map);
        try{
          if(uploaded)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,video);
          else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,video);
        }
        finally{video.close()}
        age=uploaded?Math.max(0,age-40):0;
        uploaded=true;
      }
      feed();
      return uploaded;
    },
    get number(){return displayed},
    close(){ for(const f of queue) f.close();queue.length=0;
      if(decoder && decoder.state!=='closed') decoder.close();
      decoder=null;age=0; }
  };
  return track;
}
const vertex=`#version 300 es
precision highp float;
uniform vec2 viewport;
uniform vec4 rect;
uniform vec4 turn;
uniform int kind;
out vec2 uv;
void main() {
  vec2 a=vec2(gl_VertexID&1,gl_VertexID>>1)-.5;
  if(kind==0) a*=1.34;
  uv=a+.5;
  vec2 v=a*rect.zw;
  float z=dot(v,turn.zw);
  v-=z*turn.zw*.5;
  vec2 rotated=mat2(turn.x,turn.y,-turn.y,turn.x)*v;
  float depth=1.-z/(viewport.x*1.55);
  vec2 pos=(rect.xy*depth+rotated)*2./viewport-depth;
  gl_Position=vec4(pos.x,-pos.y,0.,depth);
}`;
const fragment=`#version 300 es
precision highp float;
precision highp int;
in vec2 uv;
out vec4 pixel;
uniform sampler2D body,scene;
uniform vec4 crop;
uniform vec4 edge[8];
uniform vec4 lamp;
uniform vec4 tone;
uniform vec2 framing;
uniform int kind;
float sat(float x){return clamp(x,0.,1.);}
float band(float d,float w){return 1.-smoothstep(0.,w,abs(d));}
vec3 desat(vec3 col,float a){return mix(col,vec3(dot(col,vec3(.24,.66,.10))),a);}
void main(){
  if(kind>0){
    vec4 src=texture(body,crop.xy+uv*crop.zw);
    vec2 q=uv-.5;
    float core=length(q*vec2(1.68,1.85));
    float bevel=smoothstep(.28,.94,core);
    float pass=band(dot(q,lamp.xy)-lamp.z,.18);
    float lace=band(dot(q,lamp.xy)-lamp.z,.031);
    float coverage=kind==2?.94:mix(.49,.97,bevel);
    float alpha=src.a*sat(coverage*tone.x+pass*.18);
    vec3 light=desat(src.rgb,.14)*(1.18+.15*bevel)
      +vec3(.52,.77,1.)*(pass*.24+lace*.48)*(.27+.73*bevel);
    // Keep clear centres on the small prisms, tint their travelling rim.
    light+=mix(vec3(.18,.64,1.),vec3(1.,.57,.28),uv.y)*(.19*bevel+.09*pass);
    pixel=vec4(light*alpha,alpha);
    return;
  }
  // Inward distance and normal on each real cut. The two closest
  // planes define the broad bevel and its narrower prismatic return.
  float d=10.,d2=10.;
  vec2 normal=vec2(0.);
  float index=0.;
  for(int i=0;i<8;i++){
    float t=dot(vec3(uv,1.),edge[i].xyz);
    if(t<d){d2=d;d=t;normal=edge[i].xy;index=edge[i].w;}
    else d2=min(d2,t);
  }
  vec2 ray=(uv-lamp.xy)*vec2(1.,tone.y);
  vec2 axis=vec2(tone.z,tone.w);
  float hot=lamp.z;
  float r2=dot(ray,ray);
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
    pixel=vec4(halo*scatter+vec3(.73,.88,1.)*flash,sat(flash+scatter*.42));return;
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
  vec2 f=vec2(p.x-framing.x,(p.y-.5)*tone.y*1.7777778)/framing.y+.5;
  float cut=1.-smoothstep(.444,.599,max(abs(f.x-.5),abs(f.y-.5)));
  float inner=smoothstep(.003,.126,d);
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
  pixel=vec4(color*alpha,alpha);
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
function fit(next) {
  layout=next;
  if(!gl)return;
  const {w,h,dpr,plates}=layout;
  if(canvas.width!==Math.round(w*dpr))canvas.width=Math.round(w*dpr);
  if(canvas.height!==Math.round(h*dpr))canvas.height=Math.round(h*dpr);
  gl.viewport(0,0,canvas.width,canvas.height);
  gl.uniform2f(loc.viewport,w,h);
  for(const plate of plates){
    const {outline:[...vertices],height,width}=plate;
    const xs=vertices.map(p=>p[0]),ys=vertices.map(p=>p[1]);
    const left=Math.min(...xs),top=Math.min(...ys);
    const w=Math.max(...xs)-left,h=Math.max(...ys)-top;
    const u=vertices.map(([x,y])=>[(x-left)/w,(y-top)/h]);
    plate.crop=[left/1672,top/941,w/1672,h/941];
    plate.normals=new Float32Array(32);
    for(let j=0;j<8;j++){
      if(j>=u.length){plate.normals[4*j+2]=5;continue}
      const [a,b]=u[j],[c,d]=u[(j+1)%u.length];
      const len=Math.hypot((a-c)*width,(b-d)*height);
      const nx=(b-d)*height/len,ny=(c-a)*width/len;
      const k=nx*(.5-a)+ny*(.5-b)>0?1:-1;
      const x=k*nx,y=k*ny*height/width;
      plate.normals.set([x,y,-a*x-b*y,(j*7%5)*.46],j*4);
    }
    plate.tip=u[plate.tipIndex];
    const clipped=Math.max(0,width*.5-plate.x,plate.x+width*.5-layout.w)/width;
    plate.focus=[.5+(plate.x>layout.w*.5?-.36:.33)*clipped,1.-clipped*.48];
  }
}
function surface(map,unit){
  gl.activeTexture(unit);gl.bindTexture(gl.TEXTURE_2D,map);
}
function draw(){
  const {w,h,dpr,plates,pieces,calm}=layout;
  const t=clock*.001;
  const sway=calm?.17:1;
  gl.clear(gl.COLOR_BUFFER_BIT);
  if(visible<.73){
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0,0,canvas.width,Math.ceil(canvas.height*(visible+.27)));
  }
  gl.uniform1i(loc.kind,0);
  surface(optics,gl.TEXTURE0);
  for(let i=0;i<4;i++){
    const p=plates[i];
    const phase=t*(.55+.044*i)+.34+i*2.31;
    const theta=phase+sin(phase*1.31)*.18;
    const k=cos(theta)*sway, m=sin(theta)*sway;
    const angle=(k+.26*sin(phase*1.73)*sway)*p.spin;
    const x=p.x+p.dx*(k*.77+.19*m),y=p.y+p.dy*(m*.86-.09*k);
    gl.uniform4f(loc.rect,x,y,p.width,p.height);
    gl.uniform4f(loc.turn,cos(angle),sin(angle),.109*k,.139*m);
    gl.uniform4fv(loc.edge,p.normals);
    gl.uniform4fv(loc.crop,p.crop);
    gl.uniform2fv(loc.framing,p.focus);
    const hot=.12+Math.pow((1+sin(t*1.32+4.1*i))*.5,9)*.96;
    const dir=p.axis+.11*sin(phase);
    const a=cos(dir),b=sin(dir);
    gl.uniform4f(loc.tone,1/(p.width*dpr),p.height/p.width,a,b);
    gl.uniform4f(loc.lamp,...p.tip,hot,1.36*sin(t*(.45+.05*i)+i*2.6)-(a+b)*.5);
    surface(tracks[i].map,gl.TEXTURE1);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  for(const item of pieces){
    const {cell,x,y,length,glass,ratio,angle}=item;
    const atlas=cell<16;
    const phase=(t*(.48+.035*(cell%8))+cell*2.38);
    const dx=(2.4+cell%3)*cos(phase)*sway,dy=(2.7+cell%4*.69)*sin(phase+.2)*sway;
    const roll=sin(phase+.24)*sway;
    const a=angle+roll*(.062+.012*(cell%6));
    const turn=cos(phase*.77)*sway;
    const offset=!atlas && cell<20?length*.12:0;
    gl.uniform4f(loc.rect,x+dx+sin(a)*offset,y+dy-cos(a)*offset,length*ratio,length);
    gl.uniform4f(loc.turn,cos(a),sin(a),turn*.32,roll*.18);
    gl.uniform1i(loc.kind,atlas&&cell>=7?2:1);
    gl.uniform4f(loc.tone,glass*(.97+.09*cos(phase)),0,0,0);
    gl.uniform4f(loc.lamp,.81,.45,sin(phase*1.39+.96)*.89,0);
    if(atlas)gl.uniform4f(loc.crop,(cell%5+.006)/5,(Math.floor(cell/5)+.006)/3,.988/5,.988/3);
    else gl.uniform4f(loc.crop,(cell%4+.005)/4,(Math.floor((cell-16)/4)+.005)/4,.99/4,.99/4);
    surface(atlas?crystal:polished,gl.TEXTURE0);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
  if(visible<.73)gl.disable(gl.SCISSOR_TEST);
}
function tick(now){
  frame=0;
  if(!active||failed)return;
  if(stamp && now-stamp<15) { frame=requestAnimationFrame(tick);return; }
  const dt=stamp?Math.max(0,Math.min(80,now-stamp)):0;
  stamp=now;clock+=dt;
  try {
    gl.activeTexture(gl.TEXTURE1);
    const available=tracks.map(track=>track.step(dt));
    if(available.every(Boolean)){
      draw();
      if(!first){
        if(gl.getError()!==gl.NO_ERROR)throw Error('Film upload');
        first=true;postMessage({type:'painted'});
      }
    }
  } catch(error){faults(error);return}
  frame=requestAnimationFrame(tick);
}
function sync(run){
  active=run;
  clearTimeout(release);
  if(!active && frame){cancelAnimationFrame(frame);frame=0;stamp=0}
  if(!active && ready)release=setTimeout(()=>{for(const track of tracks)track.close()},1600);
  if(active && ready && !frame&&!failed)frame=requestAnimationFrame(tick);
}
async function start(options) {
  canvas=options.canvas;
  gl=canvas.getContext('webgl2',{alpha:true,depth:false,stencil:false,antialias:false,
    premultipliedAlpha:true,powerPreference:'low-power'});
  if(!gl||!self.VideoDecoder||!self.requestAnimationFrame||!self.createImageBitmap)throw Error('No accelerated surface');
  canvas.addEventListener('webglcontextlost',()=>faults('Context lost'));
  const info=await VideoDecoder.isConfigSupported({codec:'avc1.64001f',codedWidth:640,codedHeight:360,optimizeForLatency:true});
  if(!info.supported)throw Error('No AVC decoder');
  program=programFor(vertex,fragment);
  loc={};
  for(const key of ['viewport','rect','turn','body','scene','edge','crop','lamp','tone','kind','framing']){
    loc[key]=gl.getUniformLocation(program,key==='edge'?'edge[0]':key);
  }
  gl.uniform1i(loc.body,0);gl.uniform1i(loc.scene,1);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.clearColor(0,0,0,0);
  const maps=Promise.all(['assets/crystal-optics.webp','assets/mobile/facets.webp','phone-gems-v1.webp'].map(still));
  const clips=Promise.all(['renxia-full','assemble','s1113','airfryer'].map(film));
  [[optics,crystal,polished],tracks]=await Promise.all([maps,clips]);
  fit(layout||options.layout);
  ready=true;
  sync(active);
}
onmessage=({data})=>{
  if(data.canvas){active=true;start(data).catch(faults)}
  else if(data.layout){layout=data.layout;if(ready)fit(layout)}
  else if(data.visible!==undefined)visible=data.visible;
  else if(data.status)postMessage({type:'position',frames:tracks.map(v=>v.number)});
  else sync(data.run);
};
