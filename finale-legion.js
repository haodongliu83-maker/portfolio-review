// The texture is an 8 x 4 atlas of the actual smart objects from portfolio page 02.
// Each entry names its source layer and sets the glass bevel, never the logo ink.
const badges = [
  ['Codex',0x8291ff], ['Doubao',0x93c7fe], ['Gemini',0x8ba8ff], ['Kimi',0x64aaff],
  ['DeepSeek',0x467fff], ['Jimeng',0x63effa], ['Kling',0x47dfc8], ['LibTV',0xbba4ff],
  ['WorkBuddy',0x2ce99f], ['Hunyuan',0x48d8ff], ['ChatGPT',0x87ffda], ['Claude',0xff9568],
  ['Qwen',0xd2a0ff], ['Feishu',0x55caff], ['Yingdao',0xff6972], ['C4D',0x98b8ff],
  ['Octane',0xc5d5ff], ['Maya',0x69e2e5], ['KeyShot',0xa0ddff], ['ZBrush',0xbda9ff],
  ['Photoshop',0x31adff], ['Illustrator',0xff9a12], ['CorelDRAW',0x66ef97], ['After Effects',0xaeabff],
  ['Jianying',0x84ffeb], ['Pinterest',0xff526b], ['Google',0x85aaff], ['Instagram',0xff99cd],
  ['Research 01',0x9fafff], ['Research 02',0xcba4ff], ['Everything',0xffad50]
];
const ranks = 6, columns = 5, count = ranks*columns;
const gap = 2.22, speed = .95, back = -2.48;
const period = ranks*gap, front = back+period;
const splitZ = .45, mergeZ = 6.7;

function shuffle(values) {
  for (let i=values.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [values[i],values[j]]=[values[j],values[i]];
  }
  return values;
}

// Each returning row takes the one spare mark and leaves a random one in its place.
function cast() {
  const pool=shuffle(badges.map((_,i)=>i));
  const rows=Array.from({length:ranks},()=>({lap:0,faces:pool.splice(0,columns)}));
  return (index,lap)=>{
    const row=rows[index];
    if (lap!==row.lap) {
      const out=Math.floor(Math.random()*columns);
      [row.faces[out],pool[0]]=[pool[0],row.faces[out]];
      shuffle(row.faces);
      row.lap=lap;
    }
    return row.faces;
  };
}
const TAU = 2 * Math.PI;
const clamp = x => Math.min(1, Math.max(0, x));
function ease(x) { x = clamp(x); return x * x * (3 - 2 * x); }

function iconAtlas(T, image) {
  const map = new T.Texture(image);
  map.colorSpace = T.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

// A shallow, rounded glass tile with a second bevel on its back edge.
function tile(T) {
  const p = [], uv = [], index = [], stride = 20;
  for (const [r, z] of [[.44, -.34], [.5, -.28], [.5, .25], [.465, .31]]) {
    const k = p.length / 3;
    for (let i = 0; i < stride; ++i) {
      const a = Math.floor(i / 5) * Math.PI / 2;
      const b = a + i % 5 * Math.PI / 8;
      const x = .33 * Math.SQRT2 * Math.cos(a + Math.PI / 4) + (r - .33) * Math.cos(b);
      const y = .33 * Math.SQRT2 * Math.sin(a + Math.PI / 4) + (r - .33) * Math.sin(b);
      p.push(x, y, z);
      uv.push(.5 + .966 * x, .5 + .966 * y);
      const u = k + i, v = k + (i + 1) % stride;
      if (k) index.push(u - stride, v - stride, u, v - stride, v, u);
      if (i > 0 && i < stride - 1) {
        if (!k) index.push(k, v, u);
        if (z === .31) index.push(k, u, v);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

function gem(T) {
  const p = [], index = [], n = 7;
  for (const [h, r, twist] of [[-.5, .27, -.17], [-.26, .8, .15], [.19, 1, 0], [.39, .76, .22], [.5, .24, .06]]) {
    const k = p.length / 3;
    for (let i = 0; i < n; i++) {
      const a = TAU * i / n + twist;
      p.push(r * Math.sin(a), h, r * Math.cos(a));
      const u = k + i, v = k + (i + 1) % n;
      if (k) index.push(u - n, v - n, u, v - n, v, u);
      if (i > 0 && i < n - 1) {
        if (!k) index.push(k, v, u);
        if (h === .5) index.push(k, u, v);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(index);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

// One small, seamless turbulence field, shared by the joints and the wakes.
function turbulence(T) {
  const n = 128, data = new Uint8Array(n * n);
  let seed = 383;
  for (let s = 4; s <= 64; s *= 2) {
    const v = Float32Array.from({length:s*s}, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    });
    const at = (x, y) => v[(x % s) + (y % s) * s];
    for (let i = 0; i < data.length; i++) {
      const x = (i % n) * s / n, y = (i >> 7) * s / n;
      const a = Math.floor(x), b = Math.floor(y);
      const u = ease(x-a), w = ease(y-b);
      const t = (at(a,b)*(1-u) + at(a+1,b)*u)*(1-w) + (at(a,b+1)*(1-u) + at(a+1,b+1)*u)*w;
      data[i] += Math.floor(t * 224 / Math.sqrt(s));
    }
  }
  const noise = new T.DataTexture(data, n, n, T.RedFormat);
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.minFilter = noise.magFilter = T.LinearFilter;
  noise.needsUpdate = true;
  return noise;
}

const output = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const crystalVS = `
attribute vec4 details;
varying vec3 vN, vEye, vPoint;
varying vec4 vData;
void main() {
  mat3 m = mat3(instanceMatrix);
  vec3 d = vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
  vN = normalize(normalMatrix * (m * (normal / max(d,vec3(.000001)))));
  vec4 p = instanceMatrix * vec4(position,1.);
  vec4 eye = modelViewMatrix * p;
  vPoint = p.xyz;
  vEye = -eye.xyz;
  vData = details;
  gl_Position = projectionMatrix * eye;
}`;
const crystalFS = `
uniform float time;
uniform sampler2D optics;
varying vec3 vN, vEye, vPoint;
varying vec4 vData;
void main() {
  vec3 n = normalize(vN), view = normalize(vEye);
  float edge = 1. - max(0.,dot(n,view));
  vec3 ray = reflect(-view,n);
  vec3 through = refract(-view,n,.67);
  float key = max(dot(n,normalize(vec3(-.53,.66,.45))),0.);
  float side = max(dot(n,normalize(vec3(.83,.4,-.2))),0.);
  float streak = max(0.,1.-abs(ray.y+.17*ray.x-.5)*7.);
  float glint = pow(max(0.,dot(ray,normalize(vec3(.24,.7,.67)))),18.);
  float band = sin(through.y * 17. + through.x*9. + vPoint.y*14. - time*2.9 + vData.w);
  float caustic = pow(.5+.5*band,5.);
  vec3 ice = vec3(.085,.63,1.);
  vec3 amethyst = vec3(.52,.085,1.);
  vec3 tint = mix(ice,amethyst,clamp(.08+vData.z*.84+ray.x*.36,0.,1.));
  float curl = sin(18.*vPoint.y+6.*vPoint.z-time*3.+1.3*sin(vPoint.x*11.+time));
  float vein = smoothstep(.86,.99,curl+.11*band);
  vec2 axis=vec2(.19+.18*through.x+.044*sin(vData.w+time*.45),.72+.22*ray.y+.13*vPoint.y);
  vec3 inset=texture2D(optics,axis+.08*ray.xy).rgb;
  vec3 color = vec3(.003,.003,.015)+inset*.72 + tint*(.021+.19*key*key+.15*caustic+.12*side+.08*vein);
  color += mix(ice,amethyst,.53+.47*ray.x) * (.68*edge*edge+.63*streak);
  color += vec3(.81,.94,1.) * (glint*1.62 + pow(edge,5.)*.6 + caustic*key*.27 + vein*edge*.21);
  float fire = pow(max(0.,sin(through.x * 6. - through.y * 5. + vPoint.y * 4. + time * 1.6)),6.);
  color += fire * (.31*key + .67*edge*edge + .5*streak)
    * mix(vec3(.92,.16,.48),vec3(1.,.65,.24),smoothstep(-.12,.69,ray.y));
  color += vec3(.93,.98,1.) * pow(streak,5.)*.86;
  color *= vData.y;
  gl_FragColor = vec4(color, vData.x * (.80 + .19*edge));
` + output;
const logoVS = `
attribute vec4 details;
varying vec4 vInk;
varying vec2 vUv;
varying vec3 vBase;
varying float vFace;
void main() {
  float i = details.w;
  vUv = (uv + vec2(mod(i,8.),3.-floor(i*.125))) * vec2(.125,.25);
  vBase = i==16. || i==28. ? vec3(.73,.77,.91) : vec3(.006,.005,.022) + details.rgb*.016;
  vInk = vec4(details.rgb, length(instanceMatrix[0].xyz));
  vFace = normal.z;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
}`;
const logoFS = `
varying vec4 vInk;
varying vec2 vUv;
varying vec3 vBase;
varying float vFace;
uniform sampler2D atlas;
uniform float power;
void main() {
  vec4 badge = texture2D(atlas,vUv);
  vec3 plane = mix(vBase,badge.rgb,badge.a);
  vec3 bevel = vFace > .1 ? vInk.rgb * 1.06 + .08 : vInk.rgb*.19;
  gl_FragColor = vec4(abs(vFace) > .99 ? plane : bevel, power * smoothstep(.03,.235,vInk.a));
` + output;

const vapourVS = `
attribute vec4 details;
varying vec2 vUv;
varying vec4 vData;
void main() {
  vec4 eye = modelViewMatrix * instanceMatrix[3];
  vec3 tangent = mat3(modelViewMatrix) * instanceMatrix[1].xyz;
  vec2 axis = tangent.xy - eye.xy * (tangent.z/min(-.01,eye.z));
  vec2 up = normalize(axis+vec2(0.,.00001));
  float width = instanceMatrix[0].x;
  eye.xy += vec2(up.y,-up.x) * position.x * width + up * position.y * (length(axis)+width*.78);
  vUv = uv; vData = details;
  gl_Position = projectionMatrix * eye;
}`;
const vapourFS = `
uniform sampler2D flow;
uniform float time;
varying vec2 vUv;
varying vec4 vData;
void main() {
  vec2 s = vUv * 2. - 1.;
  float falloff = max(0.,1.-dot(s,s));
  vec2 t = vUv*vec2(.37,.73) + vec2(vData.z+time*.042,-time*.21-vData.z);
  float a = texture2D(flow,t).r;
  float b = texture2D(flow,t.yx*.62 + vec2(-time*.09,a*.48)).r;
  float curve = s.x + (a+b-.92)*.76;
  float cloud = smoothstep(.36,.84,a*.56+b*.65) * falloff;
  float thread = max(0.,1.-abs(curve)*7.);
  float density = falloff * (.09 + cloud*.72 + thread*thread*.62 + vData.w*.22*falloff);
  vec3 color = mix(vec3(.18,.59,1.),vec3(.63,.21,1.),vData.y);
  gl_FragColor = vec4(color + thread*.17, vData.x*density);
` + output;

// The same translucent sheet that curls around the two 2D portals, carried
// continuously from one end of the aisle to the other in world coordinates.
const returnVS = `
attribute vec4 details;
uniform float time;
uniform float power;
varying vec4 yarn;
void main() {
  float start=details.x, finish=details.y, phase=details.z, seed=details.w;
  float f=uv.y, u=clamp(phase+.09-f*.43,0.,1.);
  float bow=sin(3.141593*u), side=sign(start);
  float z=mix(${front.toFixed(3)},${back},smoothstep(0.,1.,u));
  float x=mix(start,finish,smoothstep(${splitZ},${mergeZ},z));
  float turn=17.*u+seed+.26*sin(1.16*time+seed);
  x+=bow*(side*(abs(start)>5.?1.17:.78)+.114*sin(turn));
  float y=.78+.34*sin(6.283*u+.7)+.19*bow*cos(turn);
  float width=(.75+1.1*f+.23*sin(turn*.56))*(.46+.54*bow);
  float offset=width*position.x;
  vec3 p=vec3(x+offset,y+offset*.51*cos(turn),z);
  float fade=sin(3.141593*f)*smoothstep(0.,.11,u)*(1.-smoothstep(.87,1.,u));
  yarn=vec4(f,uv.x,seed,fade*power*(abs(finish)<.01?.39:.92));
  // Two permanent filaments at the edge of each bank. A curl arriving
  // from the walkers joins these and carries its light back up the aisle.
  if(phase< -1.){
    float wind=time*(.53+.11*finish)+seed;
    float a=f*11.-wind+.58*sin(8.*f-wind*.4);
    float bank=mix(4.23,6.65,smoothstep(.19,.76,f));
    float roll=a+.62*sin(f*4.+seed);
    vec3 spine=vec3(side*(bank+.41*cos(a)+.56*finish),
      1.18+.54*sin(roll)+.21*cos(1.7*a+seed),mix(11.9,-6.,f));
    vec3 across=vec3(side*(1.+.23*cos(roll)),.17+.31*sin(roll),.32*sin(a));
    p=spine+across*position.x*(2.36+.65*cos(roll*.69)-.43*finish);
    float ends=smoothstep(.02,.15,f)*(1.-smoothstep(.75,.99,f));
    yarn=vec4(1.-f,uv.x,seed,power*ends*(.34-.135*finish));
  }
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;
const returnFS = `
uniform sampler2D weave;
uniform float time;
varying vec4 yarn;
void main() {
  float u=yarn.x,v=yarn.y,s=yarn.z;
  float along=s+u*1.21+time*.117;
  float fold=(.066*sin(11.*u-time*.71+s)+.04*sin(27.*u+s+time*.53))*sin(3.141593*v);
  vec3 silk=texture2D(weave,vec2(along,clamp(v+fold,0.,1.))).rgb;
  float thin=texture2D(weave,vec2(along*.63+.051*time,clamp(1.-v+fold*.71,0.,1.))).g;
  float density=dot(silk,vec3(.31,.48,.21))+.33*thin;
  float crest=smoothstep(.26,.85,density);
  vec3 color=mix(vec3(.09,.42,.95),vec3(.52,.16,.90),.5+.5*sin(4.*u+s));
  color=mix(color,vec3(.98,.55,.31),smoothstep(.55,1.,cos(5.*u+s))*.71);
  gl_FragColor=vec4(color+crest*.41,density*yarn.w*1.77*smoothstep(0.,.16,min(v,1.-v)));
}`;

export function createLegion(T, image, weaveImage, optics) {
  const group = new T.Group();
  group.name = 'Crystal procession';
  const time = {value:0}, power = {value:0};
  function batch(name, geometry, count, vertexShader, fragmentShader, uniforms, blend = false) {
    const details = new T.InstancedBufferAttribute(new Float32Array(count*4),4);
    details.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('details',details);
    const material = new T.ShaderMaterial({
      uniforms, vertexShader, fragmentShader, transparent:true, depthWrite:!blend,
      blending:blend ? T.AdditiveBlending : T.NormalBlending
    });
    const mesh = new T.InstancedMesh(geometry,material,count);
    mesh.name = name;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.count = 0;
    group.add(mesh);
    return mesh;
  }
  const bodies = batch('Quartz', gem(T), count*32, crystalVS, crystalFS, {time,optics:{value:optics}});
  const heads = batch('Applications', tile(T), count, logoVS, logoFS, {atlas:{value:iconAtlas(T,image)},power});
  heads.material.toneMapped = false;
  const mist = batch('Silk', new T.PlaneGeometry(), 1550, vapourVS, vapourFS, {time,flow:{value:turbulence(T)}}, true);
  const weave = weaveImage ? new T.Texture(weaveImage) : new T.DataTexture(new Uint8Array(4),1,1);
  weave.wrapS=T.MirroredRepeatWrapping;
  weave.needsUpdate=true;
  const wakes=batch('Returning silk',new T.PlaneGeometry(1,1,1,80),columns*2+4,returnVS,returnFS,
    {time,power,weave:{value:weave}},true);
  wakes.material.side=T.DoubleSide;
  wakes.material.forceSinglePass=true;
  wakes.renderOrder=4;
  const shadows = batch('Footfalls', new T.PlaneGeometry(), count*2, `
    attribute vec4 details;
    varying vec3 vShadow;
    void main() {
      vShadow = vec3(uv * 2. - 1., details.x);
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
    }`, `
    varying vec3 vShadow;
    void main() {
      float r = max(0.,1.-dot(vShadow.xy,vShadow.xy));
      gl_FragColor = vec4(.004,.002,.018,vShadow.z*r*r);
    ` + output,{});
  shadows.material.depthWrite = false;
  shadows.renderOrder = 1;
  bodies.renderOrder = 2;
  heads.renderOrder = 3;
  mist.renderOrder = 4;
  group.visible = false;

  const m = new T.Matrix4(), q = new T.Quaternion(), euler = new T.Euler();
  const axis = new T.Vector3(0,1,0), scale = new T.Vector3(), centre = new T.Vector3(), dir = new T.Vector3();
  const palette = badges.map(([,ink]) => new T.Color(ink));
  const points = Array.from({length:128}, () => new T.Vector3());
  let next = 0, rootX, rootZ, height, tone, seed, appear, dissolve;
  let headingX=0,headingZ=1;
  const point = (x,y,z) => points[next++].set(
    rootX+(x*headingZ+z*headingX)*height, y*height, rootZ+(z*headingZ-x*headingX)*height);
  const opacity = y => ease(appear - .57*y) * ease(dissolve + .55*y);

  function smoke(a,b,width,alpha,hue,phase,halo=0) {
    if (alpha < .002) return;
    // Column 1 is a strand tangent. Expand the quad towards the eye in the shader.
    const i = mist.count++;
    const v = mist.instanceMatrix.array, j = i*16;
    v[j] = width;
    v[j+4] = b.x-a.x; v[j+5] = b.y-a.y; v[j+6] = b.z-a.z;
    v[j+12] = (a.x+b.x)*.5; v[j+13] = (a.y+b.y)*.5; v[j+14] = (a.z+b.z)*.5;
    mist.geometry.attributes.details.setXYZW(i, alpha*power.value,hue,phase,halo);
  }

  function shard(a,b,r,depth,light=1) {
    centre.lerpVectors(a,b,.5);
    const visible = opacity(centre.y);
    if (visible < .015) return;
    const i = bodies.count++;
    dir.subVectors(b,a);
    const length = dir.length();
    q.setFromUnitVectors(axis,dir.normalize());
    const size = .39+.61*visible;
    scale.set(r*height*size,length*size,depth*height*size);
    if (visible < 1) {
      const curl = seed*19 + centre.y*9 + time.value*4;
      centre.x += (1-visible)*Math.sin(curl)*.24;
      centre.y += (1-visible)*.18;
      centre.z += (1-visible)*.14*Math.cos(curl);
    }
    bodies.setMatrixAt(i,m.compose(centre,q,scale));
    bodies.geometry.attributes.details.setXYZW(i, visible*power.value, light, tone, seed);
  }

  function walk(phase, icon, camera) {
    const wave = Math.cos(TAU*phase), sway = Math.sin(TAU*phase);
    const shift = .032*sway, hip = .721-.018*Math.cos(2*TAU*phase);
    const chest = hip+.36, lean = .049+.012*sway;
    const pelvis = point(shift,hip,0);
    const sternum = point(shift*.62,chest,lean);
    const collar = point(shift*.58,chest+.089,lean);
    const head = point(shift*.53,chest+.244,lean+.024);
    const visible = opacity(.82);

    // Taper the chest into a free-floating waist and split its front into two
    // sweeping facets. Keep the neck and the insides of the joints luminous.
    shard(point(shift,hip-.055,0),point(shift,hip+.122,.01),.142,.096,.82);
    shard(pelvis,sternum,.115,.087,.74);
    shard(point(shift,hip+.135,.016),collar,.205,.11);
    shard(point(shift,chest-.147,lean+.109),point(shift*.6,chest+.034,lean+.12),.042,.031,1.7);
    smoke(pelvis,sternum,.36,.59*visible,tone,seed);
    smoke(sternum,head,.17,.92*visible,1-tone,seed+.6);
    smoke(point(shift,hip+.06,-.12),collar,.66,visible*.23,tone,seed+.82);
    smoke(point(shift,chest-.16,-.5),sternum,.42,visible*.24,1-tone,seed+.09);

    for (let sign = -1; sign <= 1; sign += 2) {
      // Stance covers half a stride at constant world-space foot speed. The
      // swing cubic matches both the position and velocity at heel strike.
      const footPhase = (phase + (sign<0 ? .5 : 0)) % 1;
      const u = Math.max(0,footPhase*2-1);
      const lift = Math.sin(Math.PI*u);
      const ankleZ = .44*(footPhase<.5 ? .5-2*footPhase : -.5-u+6*u*u-4*u*u*u)/height;
      const ankleY = .074+.116*lift*(1.13-.57*u);
      const legX = sign*.091;
      const socket = point(shift+legX, hip-.008*sign*sway, sign*wave*.037);
      const ankle = point(legX*.93+.015*sign*lift,ankleY,ankleZ);
      // Two equal-length links with the knee constrained to bend forwards.
      const dy = socket.y-ankle.y, dz = ankle.z-socket.z;
      const length = Math.max(.001,socket.distanceTo(ankle));
      const bend = Math.sqrt(Math.max(0,.34*.34*height*height-.25*length*length))/length;
      const knee = points[next++].lerpVectors(socket,ankle,.5);
      knee.y += dz*bend; knee.z += dy*bend;
      const heel = point(legX*.95,.046+lift*.133,ankleZ-.052);
      const toe = point(legX*1.07,.041+lift*(.049+.059*u),ankleZ+.145);
      shard(knee,socket,.083,.083,1.05);
      shard(ankle,knee,.067,.074,.89);
      shard(heel,toe,.061,.053,.97);
      shard(point(legX,ankleY-.026,ankleZ),point(legX,ankleY+.095,ankleZ),.054,.052,.72);
      shard(points[next++].copy(knee).add(dir.set(0,-.068,.024)),
            points[next++].copy(knee).add(dir.set(0,.057,.036)),.059,.058,1.23);
      smoke(socket,knee,.232,.68*opacity(knee.y+.15),tone,seed+sign*.14);
      smoke(knee,ankle,.205,.77*opacity(knee.y-.13),1-tone,seed+sign*.49);
      smoke(heel,toe,.204,.67*opacity(.08),tone,seed+sign*.35);
      const shadow = shadows.count++;
      m.makeRotationX(-Math.PI*.5);
      m.scale(scale.set(.33,.5,1));
      m.setPosition(ankle.x,.006,ankle.z+.04);
      shadows.setMatrixAt(shadow,m);
      shadows.geometry.attributes.details.setX(shadow,power.value*opacity(.08)*(.75-.45*lift));

      const arm = -sign*wave;
      const shoulder = point(shift*.58+sign*.21,chest+.012,lean+arm*.046);
      const elbow = point(shift*.58+sign*.245,chest-.219+.034*arm*arm,lean-.043+arm*.163);
      const wrist = point(shift*.5+sign*(.24-.016*arm),chest-.439+.08*arm*arm+.036*arm,lean+.027+arm*.263);
      const fist = points[next++].copy(wrist).add(dir.set(-sign*.017,-.112,.025+arm*.03));
      const crest = point(shift*.58+sign*.224,chest+.081,lean+arm*.048);
      shard(point(shift*.58+sign*.018,chest-.083,lean+.097),crest,.077,.052,1.18);
      shard(elbow,shoulder,.063,.065,.93);
      shard(point(shift*.57+sign*.232,chest-.081,lean+arm*.086),crest,.087,.09,1.12);
      shard(wrist,elbow,.061,.058,1.09);
      shard(fist,wrist,.044,.048,.93);
      smoke(shoulder,elbow,.195,.72*visible,tone,seed+sign*.3);
      smoke(elbow,fist,.169,.82*visible,1-tone,seed+sign*.67);
      smoke(shoulder,point(shift+sign*.289,chest-.28,-.35),.255,.39*visible,tone,seed+sign*.82);
    }

    const face = opacity(head.y);
    if (face > .016) {
      const i = heads.count++, tint = palette[icon];
      const size = .348*height*Math.sqrt(face);
      const pitch = -Math.atan2(camera.position.y-head.y,camera.position.z-rootZ)*.82;
      const yaw = -Math.atan2(rootX,camera.position.z-rootZ)*.68 + wave*.047 + headingX*.17;
      q.setFromEuler(euler.set(pitch,yaw,-sway*.028,'YXZ'));
      heads.setMatrixAt(i,m.compose(head,q,scale.setScalar(size)));
      heads.geometry.attributes.details.setXYZW(i,tint.r,tint.g,tint.b,icon);
      smoke(head,head,.63,.39*face,tone,seed+.4,1);
    }
    if (visible < 1) {
      const surge = 4*visible*(1-visible);
      for (let j = 0; j < 7; j++) {
        const a = 2.4*j+seed+time.value*3, y = .166*j+.06;
        smoke(point(.21*Math.cos(a),y,-.1),point(.31*Math.sin(a),y+.54,.1),
          .43,surge*.71,tone,seed+j*.272,1);
      }
    }
  }

  const facesFor = cast();
  // Leave the cloth simulation untouched. The first part of each rank
  // passes outside the cloak and the waystones. The fifth walker alternates
  // sides on successive ranks, then returns to the centre downstage.
  const outer = [-5.35, -3.74, 0, 3.74, 5.35];
  let laneStart, laneEnd;
  const pathX = z => laneStart+(laneEnd-laneStart)*ease((z-splitZ)/(mergeZ-splitZ));
  const route = (u,side) => {
    const bow = Math.sin(Math.PI*u);
    const bend = bow*(Math.abs(laneStart)>5 ? 1.17 : .78);
    const twist = 17*u + seed;
    const z = front+(back-front)*ease(u);
    return points[next++].set(
      pathX(z) + side*bend + .114*Math.sin(twist)*bow,
      .78 + .34*Math.sin(6.28*u+.7) + .19*bow*Math.cos(twist),
      z
    );
  };
  function returnFlow(progress,side) {
    wakes.geometry.attributes.details.setXYZW(wakes.count++,laneStart,laneEnd,progress,seed);
    // A ribbon swirls outside the column and folds into the next landing.
    if (progress < .18) {
      // Gather the last fragments around the old head before the wake bends.
      const gather = ease((progress+.2)*7)*ease((.18-progress)*6);
      for (let i=0;i<5;i++) {
        const a = seed + time.value*4 + i*TAU/5;
        const start = points[next++].set(laneEnd+.17*Math.sin(a), .99+.36*Math.cos(a), front-.25);
        const end = route(Math.max(0,progress+.092),side);
        end.y += .15*Math.sin(a);
        smoke(start,end,.39,gather*.41,tone,seed+i*.145,1);
      }
    }
    for (let j=0;j<30;j++) {
      const f = j/29;
      const u = progress+.095-f*.373;
      if (u<0 || u>1) continue;
      const a = route(u,side), b = route(Math.min(1,u+.027),side);
      const envelope = Math.sin(Math.PI*f) * ease(u*13) * ease((1-u)*13);
      const width = .13+.31*(1-f)+.072*Math.sin(seed+f*20);
      const strength = envelope * (laneEnd === 0 ? .13 : .20);
      smoke(a,b,width,strength,tone,seed+f*3.1);
      if (j%3===0) {
        const flutter = .15*Math.sin(seed+u*35+time.value*4);
        a.y += flutter; b.y += flutter;
        smoke(a,b,.075,strength*1.52,1-tone,seed+f*1.47,1);
      }
    }
  }

  const batches = [shadows,bodies,heads,mist,wakes];
  function update(seconds, intensity, camera) {
    group.visible = intensity > .001;
    if (!group.visible) return;
    time.value = seconds;
    power.value = clamp(intensity);
    for (const mesh of batches) mesh.count = 0;
    for (let i=0;weaveImage && i<4;i++) {
      wakes.geometry.attributes.details.setXYZW(wakes.count++, i<2?-1:1, i%2, -2, 1.87*i);
    }
    const travel = seconds*speed+1.31;
    const halfView = camera.aspect*Math.tan(camera.fov*Math.PI/360);
    const spacing = Math.min(1.85,3.18*halfView);
    for (let j=0;j<ranks;j++) {
      const total = j*gap+travel, d = total%period;
      const faces = facesFor(j,Math.floor(total/period));
      rootZ = back+d;
      appear = d*3.86;
      dissolve = (period-d)*3.6-.88;
      for (let lane=0;lane<columns;lane++) {
        next = 0;
        seed = (j*2.73 + lane*1.44) % TAU;
        tone = .5+.4*Math.cos(seed*2.7);
        laneStart = outer[lane] || (j%2 ? -2.12 : 2.12);
        laneEnd = (lane-2)*spacing;
        rootX = pathX(rootZ);
        const heading = Math.atan2(pathX(rootZ+.05)-pathX(rootZ-.05),.10);
        headingX = Math.sin(heading);
        headingZ = Math.cos(heading);
        height = .975+.017*Math.sin(seed*2.31);
        const phase = (travel/.88 + .045*Math.sin(seed) + lane*.065 + j*.15) % 1;
        walk(phase,faces[lane],camera);
        if (d>period-.55 || d<gap) {
          const progress = (d<gap ? d+.30 : d-period+.30)/(.82*gap);
          returnFlow(progress,Math.sign(laneStart));
        }
      }
    }
    for (const mesh of batches) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.geometry.attributes.details.needsUpdate = true;
    }
  }
  return {group,update};
}
