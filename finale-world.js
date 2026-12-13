import * as T from './vendor/three-170/three.module.min.js';
import {createMage} from './finale-mage.js?v=procession2';
import {createLegion} from './finale-legion.js?v=procession2';
import {smooth, mix} from './finale-flight.js';

const impact=11.15;
const vec=(...v)=>new T.Vector3(...v);
let seed=71288;
function random() {seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function lightCard() {
  const c=document.createElement('canvas'); c.width=c.height=128;
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
  for (const [p,a] of [[0,1],[.12,.6],[.31,.23],[.6,.07],[1,0]]) g.addColorStop(p,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c);
}

function valley(scene, uniforms) {
  // Build irregular, split hexagonal mineral points. Each face has its own
  // refraction and the clusters light up in the order the walker passes them.
  const pts=[], attrs=[], normals=[];
  function crystal(x,z,h,r,tilt,cue,hue){
    const base=[], crown=[], skew=random()*.32-.16;
    const tip=vec(x+tilt*h,h,z+skew*h);
    const offset=random()*6.28, facet=random()*.12+.62;
    for(let i=0;i<6;i++){
      const angle=offset+i*Math.PI/3;
      const dx=Math.cos(angle)*r, dz=Math.sin(angle)*r;
      base.push(vec(x+dx,-.12,z+dz));
      const y=h*(facet+random()*.19);
      crown.push(vec(x+dx+tilt*y,y,z+dz+skew*y));
    }
    function side(a,b,c,shine){
      const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      for(const p of [a,b,c]){
        pts.push(p.x,p.y,p.z);attrs.push(cue,p.y/h,hue,shine);normals.push(...normal.toArray());
      }
    }
    for(let i=0;i<6;i++){
      const next=(i+1)%6,v=random();
      side(base[i],crown[i],base[next],v);
      side(base[next],crown[i],crown[next],v*.82+random()*.18);
      side(crown[i],tip,crown[next],.86+random()*.15);
    }
  }
  for(const s of [-1,1]){
    for(let i=0;i<27;i++){
      const path=i<5, z=path?-5.5+i*1.46:-15+(i-5)*1.34+random()*.7;
      // Keep a clear aisle between the waystones and the valley walls.
      const x=s*(path?1.10+random()*.16:4.55+random()*2.35+2.1*(1-smooth(z,.65,8.8)));
      const h=path?.4+random()*.57:.65+random()**2*3.75;
      const cue=path?4.45+i*1.14:impact+.12+Math.hypot(x,z)*.116;
      const hue=random()*.9;
      for(let k=0;k<8;k++){
        const scale=k===0?h:(.12+random()*.64)*h;
        crystal(x+(k?random()-.5:0)*h*.42,z+(random()-.5)*h*.45,scale,
          scale*(.07+random()*.145),k?(random()-.47)*1.25:s*.14,cue+random()*.28,hue);
      }
    }
  }
  const gem=new T.BufferGeometry();
  for(const [key,values,n] of [['position',pts,3],['facet',attrs,4],['normal',normals,3]])
    gem.setAttribute(key,new T.Float32BufferAttribute(values,n));
  scene.add(new T.Mesh(gem,new T.ShaderMaterial({
    uniforms, side:T.DoubleSide,
    vertexShader:`
      attribute vec4 facet;
      varying vec4 v;
      varying vec3 world,n;
      void main(){
        world=position;v=facet;n=normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec4 v;
      varying vec3 world,n;
      uniform float time;
      uniform sampler2D sky;
      void main(){
        vec3 eye=normalize(cameraPosition-world);
        vec3 r=reflect(-eye,normalize(n));
        float lit=smoothstep(v.x,v.x+.57,time);
        float bloom=exp(-abs(time-v.x-.4)*3.6);
        float rim=pow(max(0.,1.-abs(dot(eye,n))),3.);
        vec3 gem=mix(vec3(.125,.42,1.),vec3(.61,.12,1.),v.z);
        vec3 env=texture2D(sky,vec2(.5+r.x*.49,.52+r.y*.45)).rgb;
        float pulse=.8+.17*sin(world.z+time*1.6+v.y*4.);
        float seam=pow(max(0.,cos(20.*v.y+v.w*11.+time*.6)),60.);
        float intensity=.05+lit*pulse+.69*bloom;
        vec3 rgb=vec3(.004,.003,.02)+env*(.24+v.w*1.45)
          +gem*(.024+.41*pow(v.w,3.)+rim*.35+seam*.17)*intensity
          +vec3(.58,.81,1.)*(rim*.24+pow(v.w,22.)*pow(max(0.,v.y),4.)*.87)*intensity;
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
      }`
  })));
}
function obsidian(scene,uniforms) {
  const plane=new T.Mesh(new T.PlaneGeometry(94,86),new T.ShaderMaterial({
    transparent:true,uniforms,depthWrite:false,
    vertexShader:`
      varying vec3 p; varying vec4 clip;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        p=world.xyz;clip=projectionMatrix*viewMatrix*world;gl_Position=clip;
      }`,
    fragmentShader:`
      uniform float time,shock,walker;
      uniform sampler2D reflection,sky;
      varying vec3 p;varying vec4 clip;
      float hash(vec2 v){
        vec3 a=fract(v.xyx*vec3(.1393,.1321,.1213));
        a+=dot(a,a.yzx+31.7); return fract((a.x+a.y)*a.z);
      }
      float grain(vec2 v){
        vec2 b=floor(v),f=fract(v);f=f*f*(3.-2.*f);
        return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),mix(hash(b+vec2(0,1)),hash(b+1.),f.x),f.y);
      }
      void main(){
        vec2 uv=clip.xy/clip.w*.5+.5;
        float texture1=grain(p.xz*vec2(3.,50.)+time*.052);
        float texture2=grain(p.xz*vec2(6.,145.));
        float b=grain(p.xz*2.+texture1*.26);
        vec2 rip=vec2(texture2-.5,texture1-.5)*(.006+.041*b);
        vec3 echo=texture2D(reflection,vec2(1.-uv.x,uv.y)+rip).rgb;
        vec3 env=texture2D(sky,vec2(.15+uv.x*.7,.53-uv.y*.5)+rip).rgb;
        vec3 rgb=vec3(.008,.005,.019)+env*.32+echo*(.08+.36*texture1);
        rgb*=.65+.74*b;
        vec2 origin=p.xz-vec2(-.14,.48);
        float radius=length(origin);
        float pulse=max(0.,shock)*6.45;
        float wave=exp(-abs(radius-pulse+.085*b)*5.)*step(0.,shock);
        float after=smoothstep(.0,1.,shock);
        float rings=pow(.5+.5*cos(radius*8.2-time*.98+b*.5),32.);
        rgb+=vec3(.255,.104,.56)*after*(.06+.26*rings)*exp(-radius*.3);
        rgb+=vec3(.72,.34,1.)*wave*(.4+b);
        rgb+=vec3(.58,.067,.22)*after*exp(-radius*1.9)*(1.+.25*sin(time*2.7));
        float s=length((p.xz-vec2(0.,walker))*vec2(1.5,1.1));
        rgb*=.28+.72*smoothstep(.09,.73,s);
        gl_FragColor=vec4(rgb,1.-smoothstep(10.,26.,length(p-cameraPosition)));
        #include <colorspace_fragment>
      }`
  }));
  plane.rotation.x=-Math.PI/2;
  plane.renderOrder=-3;scene.add(plane);return plane;
}
function sparks(scene,uniforms) {
  const points=new T.BufferGeometry(), values=[];
  for(let i=0;i<1720;i++)values.push(random()*2-1,random(),random());
  points.setAttribute('position',new T.Float32BufferAttribute(values,3));
  const field=new T.Points(points,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms,
    vertexShader:`
      uniform float time,shock;
      varying float intensity,kind;
      void main(){
        vec3 p=position;
        float d=fract(p.z*352.);
        if(p.y<.35){
          float t=max(0.,shock-p.y*.58);
          float r=t*(1.+p.z*6.);
          p=vec3(-.14+r*sin(position.x*3.14),t*(1.+d*5.)-3.7*t*t,.48+r*cos(position.x*3.14));
          intensity=step(.001,t)*(1.-smoothstep(.7,1.65,t));kind=1.;
        }else{
          p=vec3(p.x*8.+.22*sin(2.*time+p.z*16.),mod((p.y-.35)*11.+time*(.07+d*.15),7.),p.z*22.-11.);
          intensity=.35+.35*cos(time*2.7+d*632.);kind=.1+.35*d;
        }
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp((7.+d*21.)/max(1.,-eye.z),1.,13.);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying float intensity,kind;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(mix(vec3(.49,.53,1.),vec3(1.,.47,.34),kind),max(0.,1.-r)*intensity);
      }`
  }));
  field.frustumCulled=false;field.renderOrder=7;scene.add(field);
}

export function createWorld(canvas,skyImage,badges) {
  const weak=navigator.hardwareConcurrency<=4 || navigator.deviceMemory<=4;
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:!weak,powerPreference:'high-performance'});
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(38,1,.06,74), mirror=camera.clone();
  const mage=createMage(T),army=createLegion(T,badges),target=vec(),point=vec(),focus=vec();
  scene.add(mage.group,army.group);
  const sky=new T.Texture(skyImage);sky.colorSpace=T.SRGBColorSpace;sky.needsUpdate=true;
  const lake=new T.WebGLRenderTarget(512,288);
  const uniforms={reflection:{value:lake.texture},sky:{value:sky},time:{value:0},walker:{value:-4},shock:{value:-10}};
  const ground=obsidian(scene,uniforms);
  valley(scene,uniforms);sparks(scene,uniforms);
  scene.add(new T.HemisphereLight(0xcbbdff,0x866cc9,1.42));
  function key(hex,lum,x,y,z){
    const light=new T.DirectionalLight(hex,lum);
    light.position.set(x,y,z); scene.add(light);
  }
  key(0xffe3d4,2.25,-3,5,3);
  key(0x80c7ff,4.6,3,2,-4);
  key(0xc450ff,3.8,-4,1,-3);
  const hearth=new T.PointLight(0xff497c,0,5);
  scene.add(hearth);
  const glowMap=lightCard();
  function light(color) {
    const s=new T.Sprite(new T.SpriteMaterial({map:glowMap,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,color}));
    s.renderOrder=6;
    scene.add(s);return s;
  }
  const aura=light(0xab6dff), energy=light(0xff5ab2), flare=light(0xffede1);
  const banks=[];
  for (const sign of [-1,1])for (let j=0;j<5;j++) {
    const s=light(j%2?0x7395ff:0xd780ff);
    s.position.set(sign*1.18,.33,-5.5+j*1.46);s.scale.setScalar(1.7);banks.push(s);
  }
  let width,height,aspect,lastReflection=-1,quality=1,skyShift=0;
  function resize(){
    width=canvas.clientWidth; height=canvas.clientHeight;
    if(!width||!height)return;
    aspect=width/height;
    const px=Math.min(devicePixelRatio,1.5,Math.sqrt((weak?800000:2080000)/(width*height)))*quality;
    renderer.setSize(Math.round(width*px),Math.round(height*px),false);
    camera.aspect=aspect;camera.updateProjectionMatrix();
    lake.setSize(Math.round(280*aspect),280);
    lastReflection=-1;
  }
  resize();
  // Start linking the procession shaders before the camera reaches the valley.
  if (renderer.extensions.has('KHR_parallel_shader_compile')) renderer.compileAsync(scene,camera);
  const project=v=>{point.copy(v).project(camera);return {x:(point.x+1)*width/2,y:(1-point.y)*height/2}};
  let sluggish=0;
  function draw(t,dt) {
    if(!width||!height)resize();
    if(dt>.037 && dt<.15 && t>5 && quality>.66){
      if(++sluggish>=24) {quality*=.82;sluggish=0;resize()}
    } else sluggish=Math.max(0,sluggish-1);
    const step=smooth(t,4.33,4.88)*(1-smooth(t,8.73,9.24));
    const walkT=Math.max(0,Math.min(4.65,t-4.45));
    const z=(walkT-4.65)*.745;
    const strike=smooth(t,10.57,impact), raise=smooth(t,8.55,10.52);
    const shock=t-impact, reveal=smooth(t,3.6,4.93);
    const pull=smooth(shock,.1,3.53),summon=smooth(shock,1.83,3.48);
    uniforms.time.value=t;uniforms.walker.value=z;uniforms.shock.value=shock;
    mage.group.position.z=z;
    mage.update(t,step,raise,strike);
    hearth.position.set(-.34,.43,z+.59);
    hearth.intensity=.23+raise*.58+(shock>=0?8*Math.exp(-shock*3):0);
    banks.forEach((s,j)=>{s.material.opacity=smooth(t,4.43+(j%5)*1.14,5.02+(j%5)*1.14)*(.6+.12*Math.sin(j+t*2.2))});
    const orbit=smooth(t,4.1,9.6),zoom=Math.max(1,1.32/aspect);
    if(t<9.8){
      const angle=1.06*(1-orbit);
      const distance=mix(5.6,4.35,orbit)*zoom;
      camera.position.set(Math.sin(angle)*distance,1.09+.19*orbit,z+Math.cos(angle)*distance);
      target.set(0,1.04,z+.13);
    } else {
      // Match cut from the visor to the planted staff, then crane back over the procession.
      const approach=smooth(t,10.1,11.18);
      const shake=Math.exp(-Math.max(0,shock)*7)*(shock>0?.047:0);
      camera.position.set(.30*(1-approach)+shake*Math.sin(t*36),
        mix(.44,6.25,pull)+shake*Math.cos(t*43),mix(2.65,17,pull));
      target.set(0,mix(.4,.83,pull),mix(.42,6.1,pull));
    }
    camera.fov=38+pull*Math.max(0,Math.min(18,(1.5-aspect)*28));
    camera.updateProjectionMatrix();
    camera.lookAt(target);camera.updateMatrixWorld();
    // Follow the upward crane with the distant sky so the eclipse lands
    // behind the visor, away from the feet and the passing heads.
    const horizon=.5-.172*Math.max(1,aspect*skyImage.height/skyImage.width);
    const visor=project(focus.set(0,1.25,.12));
    const shift=Math.round(pull*Math.min(0,visor.y-horizon*height));
    if (shift!==skyShift || !canvas.parentElement.style.backgroundPosition) {
      canvas.parentElement.style.backgroundPosition='center calc(50% + '+shift+'px)';
      skyShift=shift;
    }
    army.update(Math.max(0,shock-1.83),summon,camera);
    mage.tip.getWorldPosition(focus);
    energy.position.copy(focus);
    energy.scale.setScalar(.28+.16*raise+(shock>=0?2.8*Math.exp(-shock*2.7):0));
    energy.material.opacity=.23+.65*raise;
    flare.position.copy(focus);flare.scale.set(4,.14,1);
    flare.material.opacity=shock<0?0:Math.exp(-shock*2.7);
    // As the tracking camera orbits, keep the familiar beyond the near shoulder.
    const flank=1.06*(1-orbit)*(1-raise);
    const side=.87+.105*Math.sin(2.2*t), forward=.38+.16*Math.cos(t*1.39);
    const buddy=vec(side*Math.cos(flank)+forward*Math.sin(flank),
      1.4-.19*strike+Math.sin(t*2.53)*.114,
      z+forward*Math.cos(flank)-side*Math.sin(flank));
    aura.position.copy(buddy);aura.scale.setScalar(1.18);aura.material.opacity=.55;
    const companion=project(buddy);
    companion.size=Math.max(50, Math.min(height*.32, height*.73 / (camera.position.distanceTo(buddy)*2*Math.tan(camera.fov*Math.PI/360))));
    if (reveal>0 && (t<9.38||t>10.22)) {
      if (lastReflection<0 || t<lastReflection || t-lastReflection>(t>14.7?.052:.03)) {
        // Mirror the camera only for a small, deliberately rippled reflection pass.
        mirror.copy(camera);
        mirror.position.y*=-1;
        mirror.up.set(0,-1,0);
        mirror.lookAt(target.x,-target.y,target.z);
        ground.visible=false;
        renderer.setRenderTarget(lake);
        renderer.render(scene,mirror);
        renderer.setRenderTarget(null);
        ground.visible=true;
        lastReflection=t;
      }
      renderer.render(scene,camera);
    }
    return {companion,origin:project(focus),reveal};
  }
  return {draw,resize};
}
