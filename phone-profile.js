// Only the mobile profile owns this scene. Its three planes share the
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
  const gaps=new Float32Array(4);
  const smoke=new Image();
  smoke.decoding='async';
  // Keep the cover's two families of cuts around the name only.
  const chips=[
    [17,9,19,15,26,.8,1],[11,18,12,7,22,.56,0],[9,15,26,4,38,.43,0],
    [4,88,11,19,25,.89,1],[19,78,19,9,-37,.85,1],[12,95,22,8,53,.74,0],
    [21,69,7,4,39,.66,0],[18,5,33,6,-22,.53,0],[22,94,32,10,-39,.75,0]
  ];
  function scatter(){
    for(const [i,[n,x,y,w,r,alpha,z]] of chips.entries()){
      const chip=document.createElement('i');
      const long=n<16,cell=long?n:n-16;
      if(long)chip.className='long-cut';
      chip.style.cssText='left:'+x+'%;top:'+y+'%;width:min('+(long?w/2:w)+'vw,'+w*(long?2.5:5)+'px);'+
        'opacity:'+alpha+';--cut:'+r+'deg;--phase:-'+(i*.73)+'s;--period:'+(2.55+i%5*.42)+'s';
      chip.style.backgroundImage='url("'+(long?'assets/mobile/facets.webp':atlas.href)+'")';
      const cols=long?5:4;
      chip.style.backgroundPosition=(cell%cols)*100/(cols-1)+'% '+Math.floor(cell/cols)*100/(long?2:3)+'%';
      (z?near:far).append(chip);
    }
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
    if(canvas.width!==cw || canvas.height!==ch){canvas.width=cw;canvas.height=ch}
    const top=offset(heading),end=offset(story)+story.offsetHeight;
    gaps[0]=(offset(years)+years.offsetHeight+top)*.5/h;
    gaps[1]=(end+.47*(h-end))/h;
    gaps[2]=top/h;gaps[3]=end/h;
    air.style.setProperty('--cross',gaps[0]*100+'%');
    air.style.setProperty('--tide',gaps[1]*100+'%');
    dirty=true;request();
  }
  function renderer(){
    const gl=canvas.getContext('webgl2',{alpha:true,depth:false,stencil:false,antialias:false,powerPreference:'low-power'});
    if(!gl)return;
    const program=gl.createProgram();
    for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,code);gl.compileShader(shader);
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
      console.warn('Profile light',gl.getProgramInfoLog(program));gl.deleteProgram(program);return;
    }
    gl.useProgram(program);
    const loc=name=>gl.getUniformLocation(program,name);
    const scene=loc('scene'),eye=loc('eye'),stars=loc('stars'),gap=loc('gap');
    const tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,smoke);
    gl.uniform1i(loc('weave'),0);
    gl.clearColor(0,0,0,0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    return (t,x,y)=>{
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform4f(scene,canvas.width,canvas.height,t,Math.min(1.6,canvas.width/650));
      gl.uniform4fv(gap,gaps);gl.uniform2f(eye,x,y);
      gl.uniform1i(stars,0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,210,5);
      gl.uniform1i(stars,1);gl.drawArrays(gl.POINTS,0,97);
    };
  }
  function prepare(){
    if(!art.isConnected || !handheldView.matches || queued || paint || unavailable || !smoke.naturalWidth)return;
    queued=true;
    const warm=()=>{
      queued=false;
      if(!art.isConnected || document.hidden || !handheldView.matches || paint)return;
      try{paint=renderer()}catch{paint=null}
      unavailable=!paint;
      dirty=true;request();
    };
    if(window.requestIdleCallback)requestIdleCallback(warm,{timeout:540});
    else setTimeout(warm,55);
  }
  function tick(now){
    frame=0;
    if(!active)return;
    const q=calm.matches ? .15 : 1, x=tx*q,y=ty*q;
    if(dirty){
      const move=(el,u,v)=>{el.style.transform='translate3d('+x*u+'px,'+y*v+'px,0)'};
      move(air,-12,-7);move(far,-10,-9);move(near,18,13);
    }
    if(!paint){dirty=false;return}
    const interval=movingOnPhone(now)?30:dirty?12:16;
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
      if(!loaded){loaded=true;scatter();smoke.src=source.href}
      if(!away)prepare();
    }
    active=handheldView.matches && arrived && !away && !document.hidden &&
      !root.hasAttribute('data-portfolio-loading') && !root.classList.contains('phone-covered') && !phoneDialogOpen();
    section.classList.toggle('profile-live',active);
    if(!active){
      cancelAnimationFrame(frame);frame=previous=0;
      if(!handheldView.matches && art.isConnected){box?.disconnect();art.remove()}
    }else{dirty=true;request()}
  }
  smoke.onload=prepare;
  smoke.onerror=()=>{if(smoke.src===source.href && navigator.onLine!==false)smoke.src=source.href+'?retry=1'};
  canvas.addEventListener('webglcontextlost',event=>{
    event.preventDefault();paint=null;delete art.dataset.lit;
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
  handheldView.addEventListener('change',sync);
  calm.addEventListener('change',sync);
  window.addEventListener('online',()=>{if(loaded && !smoke.naturalWidth)smoke.src=source.href});
  window.addEventListener('pageshow',()=>{away=false;sync()});
  window.addEventListener('pagehide',()=>{away=true;sync()});
  document.addEventListener('visibilitychange',sync);
  const vertex=`#version 300 es
precision highp float;
uniform vec4 scene; // width, height, clock, density
uniform vec4 gap;   // upper light, lower light, start and end of copy
uniform vec2 eye;
uniform int stars;
out vec4 beam;
out vec4 ink;
out vec4 flow;
float hash(float n){return fract(sin(n*17.7+1.3)*3528.137);}
void main(){
  float t=scene.z;
  vec2 p;
  if(stars==1){
    float i=float(gl_VertexID);
    float a=hash(i+3.),b=hash(i+13.),c=hash(i+81.);
    float z=.22+.78*c;
    float v=fract(b+t*(.024+.042*c));
    float x=fract(a+sin(v*6.28+t*.36+i)*.044+v*.29);
    p=vec2(x,1.-v)+eye*(.54-z)*vec2(.20,.12);
    float flare=pow(.5+.5*sin(t*(1.2+z*1.71)+i*2.936),6.);
    float fade=smoothstep(.0,.11,min(v,1.-v))*smoothstep(.19,.42,length((p-.5)*vec2(1.,1.05)));
    gl_PointSize=(3.+z*4.+flare*17.*c*c)*scene.w;
    ink=vec4(mix(vec3(.31,.8,1.),vec3(1.,.72,.91),b),fade*(.29+.7*flare));
    beam=vec4(c,flare,i,0.);flow=vec4(0.);
  }else{
    int k=gl_InstanceID;
    float u=float(gl_VertexID/2)/104.;
    float s=float(gl_VertexID%2)*2.-1.;
    float j=float(k);
    float a=t*(.74+.073*j)+j*2.45;
    float f=sin(a),g=cos(a*.81);
    float x=u*1.36-.18;
    float bend=sin(5.3*u-a*.65+.77*j);
    float wave=sin(8.4*u+a)*.017;
    float side=abs(x-.5)*2.;
    float drift=.082*f+.032*sin(a*1.51)+.063*bend+wave;
    float w=.124;
    float intensity=1.;
    // The crests meet the whitespace, with longer travel at the margins.
    if(k<2){
      bool lower=k==1;
      float distance=x-.5;
      float y=(lower?gap.y:gap.x)+(lower?-.56:.55)*distance*distance
        +distance*(lower?-.137:-.195)+(.014*f+.008*g)+side*side*drift*.72;
      y-=eye.y*(.013+.026*side);
      w*=lower?1.1:.82;
      p=vec2(x,y+s*w);
      intensity=(lower?1.21:1.05)*mix(.70,1.,smoothstep(.1,.65,side));
    }else if(k<4){
      // These long shafts carry the cover's caustics through the seam.
      float y=x;
      float edge=.041+.075*f+.042*g+.089*bend-.18*(y-.5)+wave;
      w=.141;
      p=vec2(edge+s*w,y);
      if(k==3)p=1.-p;
      p-=eye*vec2(.066,.029);
      intensity=.89;
    }else{
      float y=.14-.14*x+.056*f+.058*bend+wave;
      p=vec2(x,y+s*.11)-eye*vec2(.04,.037);
      intensity=.73;
    }
    float pulse=.5+.5*sin(u*6.74-a*2.06+.8);
    float hue=.5+.5*cos(a*.79+u*6.4);
    vec3 cool=mix(vec3(.14,.38,1.),vec3(.31,.92,1.),hue);
    vec3 warm=mix(vec3(.57,.32,1.),vec3(1.,.60,.51),hue);
    float mixage=k<2 ? smoothstep(.11,.89,x+.145*g) : (k==2?0.:1.);
    vec3 tint=mix(cool,warm,mixage);
    if(k==4)tint=mix(warm,cool,.27);
    float strength=(.64+.46*pulse+.49*pow(pulse,7.))*intensity;
    ink=vec4(tint,strength);
    beam=vec4(s,bend,g+u*4.8-a*.84,.72+.15*bend+.12*sin(a+u*6.7));
    float focus=fract(a*.169+.21+.13*j);
    if(k==1||k==3)focus=1.-focus;
    float speed=k==1||k==3?-.081:.096;
    flow=vec4((u-focus)*7.8,sin(a*.71+u*8.),u*(.98+.18*j)-t*speed+.044*sin(.68*t+j),k<2?1.:.66);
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
in vec4 beam;
in vec4 ink;
in vec4 flow;
out vec4 pixel;
float band(float x,float w){return 1.-smoothstep(0.,w,abs(x));}
void main(){
  vec2 pos=vec2(gl_FragCoord.x/scene.x,1.-gl_FragCoord.y/scene.y);
  vec3 color;
  if(stars==1){
    vec2 p=abs(gl_PointCoord-.5)*2.;
    float r=dot(p,p);
    float point=.78*band(r,.054)+.32*band(r,.76);
    float streak=band(p.x*p.y,.012)*band(r,1.)*beam.y*.77;
    color=(ink.rgb+.21)*(point+streak);
  }else{
    // Reuse the hero optics: spectral folds, two fine filaments, a travelling
    // pin light. Sample the desktop vapour in this same moving coordinate space.
    float s=beam.x/beam.w;
    float strip=s-.21*beam.y;
    float halo=band(s,1.);
    float fold=band(strip,.39);
    float core=band(strip,.055);
    float high=band(strip+.024,.017);
    float veil=band(s+.29+.34*beam.y,.16);
    float filament=band(s+.29+.34*beam.y,.016);
    float fine=band(s-.29+.27*beam.y+.14*flow.y,.024);
    float ripple=.5+.5*sin(17.*strip+beam.z*3.);
    float silk=band(s-.18+.23*beam.y,.38)*ripple;
    vec2 pin=vec2(flow.x,strip*beam.w);
    float glint=band(pin.x,.58)*band(pin.y,.021)+band(pin.y,.24)*band(pin.x,.021);
    float pearl=1./(1.+dot(pin,pin)*114.);
    float v=beam.x*.5+.5;
    float crossflow=sin(flow.z*7.5-scene.z*.64+flow.y)*.068;
    vec3 smoke=texture(weave,vec2(flow.z,v+crossflow*sin(v*3.14159))).rgb;
    float density=dot(smoke,vec3(.31,.48,.21));
    vec3 vapor=mix(smoke,density*ink.rgb*1.45,.77)*flow.w*band(beam.x,1.);
    color=ink.rgb*(halo*.20+fold*.25+veil*.19+silk*.21)
       +mix(ink.rgb,vec3(1.),.42)*(core*.45+high*.44+filament*.28+fine*.19)
       +mix(ink.rgb,vec3(1.),.62)*(glint*.7+pearl*.92)*halo+vapor*.93;
  }
  float edge=smoothstep(.24,.47,abs(pos.x-.5));
  float body=smoothstep(gap.z-.042,gap.z,pos.y)*(1.-smoothstep(gap.w,gap.w+.045,pos.y));
  float intro=smoothstep(.028,.115,pos.y)*(1.-smoothstep(gap.x-.078,gap.x-.021,pos.y));
  float clear=mix(1.-max(.955*body,.89*intro),1.,edge);
  float ends=smoothstep(.0,.047,min(pos.y,1.-pos.y));
  float rail=band(pos.x-.066,.105)*band(pos.y-.50,.265);
  color*=ink.a*clear*ends*(1.-.76*rail);
  color/=1.+color*.22;
  pixel=vec4(color,max(color.r,max(color.g,color.b))*.5);
}`;
  sync();
})();
