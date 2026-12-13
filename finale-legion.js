// The unit of distance along a lane is also the clock for the feet and the
// returning vapour. A figure keeps its own head all the way around the loop.
const TAU = 2 * Math.PI;
const clamp = x => Math.min(1, Math.max(0, x));
function ease(x) { x = clamp(x); return x * x * (3 - 2 * x); }
const icons = [
  ['Ps', '#31adff', '#001e36'], ['Ai', '#ff9a12', '#330500'],
  ['Ae', '#aeabff', '#10054b'], ['Pr', '#b3a3ff', '#09004b'],
  ['Id', '#ff4287', '#49021f'], ['Au', '#4ee7e7', '#002534'],
  ['Lr', '#55c0ff', '#001b35'], ['Xd', '#ff75f6', '#440337']
];

function iconAtlas(T) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  icons.forEach(([label, ink, base], i) => {
    ctx.save();
    ctx.translate((i % 4) * 256, (i >> 2) * 256);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    const sheen = ctx.createLinearGradient(48, 0, 155, 256);
    sheen.addColorStop(0, ink + '50');
    sheen.addColorStop(.46, ink + '08');
    sheen.addColorStop(.51, ink + '00');
    sheen.addColorStop(1, ink + '26');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 256, 256);
    ctx.font = 'bold 151px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = ink;
    const m = ctx.measureText(label);
    ctx.fillText(label, 128, 128 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2, 201);
    ctx.restore();
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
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
  vec3 color = vec3(.005,.004,.038) + tint*(.037+.34*key*key+.25*caustic+.19*side+.14*vein);
  color += mix(ice,amethyst,.53+.47*ray.x) * (.89*edge*edge+.78*streak);
  color += vec3(.81,.94,1.) * (glint*1.62 + pow(edge,5.)*.6 + caustic*key*.27 + vein*edge*.21);
  color *= vData.y;
  gl_FragColor = vec4(color, vData.x * (.80 + .19*edge));
` + output;
const logoVS = `
attribute vec4 details;
varying vec4 vInk;
varying vec2 vUv;
varying float vFace;
void main() {
  float i = details.w;
  vUv = (uv + vec2(mod(i,4.),1.-floor(i*.25))) * vec2(.25,.5);
  vInk = vec4(details.rgb, length(instanceMatrix[0].xyz));
  vFace = normal.z;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
}`;
const logoFS = `
varying vec4 vInk;
varying vec2 vUv;
varying float vFace;
uniform sampler2D atlas;
uniform float power;
void main() {
  vec3 plane = texture2D(atlas,vUv).rgb;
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

export function createLegion(T) {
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
  const bodies = batch('Quartz', gem(T), 1600, crystalVS, crystalFS, {time});
  const heads = batch('Applications', tile(T), 48, logoVS, logoFS, {atlas:{value:iconAtlas(T)},power});
  heads.material.toneMapped = false;
  const mist = batch('Silk', new T.PlaneGeometry(), 1550, vapourVS, vapourFS, {time,flow:{value:turbulence(T)}}, true);
  const shadows = batch('Footfalls', new T.PlaneGeometry(), 96, `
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
  const palette = icons.map(([,ink]) => new T.Color(ink));
  const points = Array.from({length:128}, () => new T.Vector3());
  let next = 0, rootX, rootZ, height, tone, seed, appear, dissolve;
  const point = (x,y,z) => points[next++].set(rootX+x*height,y*height,rootZ+z*height);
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

  function walk(phase, icon) {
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
      const size = .311*height*Math.sqrt(face);
      const pitch = -Math.atan2(3.8-head.y,14-rootZ)*.75;
      const yaw = -Math.atan2(rootX,14-rootZ)*.68 + wave*.047;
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

  const gap = 1.92, speed = .93, front = 10.16;
  const lanes = [-3.1,-1.55,0,1.55,3.1];
  const route = (u,x,back,side) => {
    const bow = Math.sin(Math.PI*u);
    const bend = bow*(Math.abs(x)>3 ? 1.17 : .78);
    const twist = 17*u + seed;
    return points[next++].set(
      x + side*bend + .114*Math.sin(twist)*bow,
      .78 + .34*Math.sin(6.28*u+.7) + .19*bow*Math.cos(twist),
      front + (back-front)*ease(u)
    );
  };
  function returnFlow(progress,x,back,side) {
    // A ribbon swirls outside the column and folds into the next landing.
    // The centre lane turns early, keeping the kneeling figure unobscured.
    if (progress < .18) {
      // Gather the last fragments around the old head before the wake bends.
      const gather = ease((progress+.2)*7)*ease((.18-progress)*6);
      for (let i=0;i<5;i++) {
        const a = seed + time.value*4 + i*TAU/5;
        const start = points[next++].set(x+.17*Math.sin(a), .99+.36*Math.cos(a), front-.25);
        const end = route(Math.max(0,progress+.092),x,back,side);
        end.y += .15*Math.sin(a);
        smoke(start,end,.39,gather*.41,tone,seed+i*.145,1);
      }
    }
    for (let j=0;j<30;j++) {
      const f = j/29;
      const u = progress+.095-f*.373;
      if (u<0 || u>1) continue;
      const a = route(u,x,back,side), b = route(Math.min(1,u+.027),x,back,side);
      const envelope = Math.sin(Math.PI*f) * ease(u*13) * ease((1-u)*13);
      const width = .13+.31*(1-f)+.072*Math.sin(seed+f*20);
      const strength = envelope * (x === 0 ? .25 : .39);
      smoke(a,b,width,strength,tone,seed+f*3.1);
      if (j%3===0) {
        const flutter = .15*Math.sin(seed+u*35+time.value*4);
        a.y += flutter; b.y += flutter;
        smoke(a,b,.075,strength*1.52,1-tone,seed+f*1.47,1);
      }
    }
  }

  const batches = [shadows,bodies,heads,mist];
  function update(seconds, intensity) {
    group.visible = intensity > .001;
    if (!group.visible) return;
    time.value = seconds;
    power.value = clamp(intensity);
    for (const mesh of batches) mesh.count = 0;
    const travel = seconds*speed;
    for (let lane=0;lane<5;lane++) {
      const back = lane===2 ? 3.6 : -6;
      const span = front-back, slots = lane===2 ? 5 : 10;
      const period = slots*gap, duration = period-span;
      for (let j=0;j<slots;j++) {
        const d = (j*gap+travel) % period;
        next = 0;
        seed = (j*2.73 + lane*1.44) % TAU;
        tone = .5+.4*Math.cos(seed*2.7);
        rootX = lanes[lane];
        rootZ = back+d;
        height = .975+.042*Math.sin(seed*2.31);
        if (d<span) {
          appear = d*2.17;
          dissolve = (span-d)*2.05-.86;
          const phase = (travel/.88 + .065*Math.sin(seed) + lane*.09 + j*.19) % 1;
          walk(phase,(lane*3 + j*5 + (lane===2 ? 1 : 0)) % icons.length);
        }
        if (d>span-.2*duration || d<.84) {
          const progress = d<.84 ? 1+d/duration : (d-span)/duration;
          returnFlow(progress,rootX,back,Math.sign(rootX) || (j%2 ? -1 : 1));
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
