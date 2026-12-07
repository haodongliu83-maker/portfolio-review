(() => {
  const stage = document.querySelector('.commerce-portals');
  const links = stage && [...stage.querySelectorAll('a[data-market]')];
  if (!links || links.length !== 2) return;

  const gates = links.map(link => ({
    link, art: link.querySelector('.portal-art'), emphasis: 0, selected: false,
    cool: link.dataset.market === 'crossborder', image: null, texture: null, viewport: null,
    pointer: null, lightX: 0, lightY: -1, targetX: 0, targetY: -1
  }));
  if (gates.some(gate => !gate.art)) return;
  const motion = matchMedia('(min-width:701px) and (prefers-reduced-motion:no-preference)');
  const canvas = document.createElement('canvas');
  canvas.className = 'portal-flow';
  canvas.setAttribute('aria-hidden', 'true');
  let gl, program, buffer, uniforms, visible = false, loading = false, failed = false;
  let frame = 0, previous = 0, time = 0;
  let renderQuality = 1, sampleTime = 0, sampleFrames = 0;
  for (const gate of gates) {
    function follow(event) {
      if (event.pointerType === 'touch') return;
      gate.selected = true;
      gate.pointer = event;
    }
    function resetLight() {
      gate.selected = gate.link.matches(':focus-visible');
      gate.pointer = null;
      gate.targetX = 0; gate.targetY = -1;
    }
    gate.link.addEventListener('pointerenter',follow);
    gate.link.addEventListener('pointermove',follow,{passive:true});
    gate.link.addEventListener('pointerleave',resetLight);
    gate.link.addEventListener('focus',() => { gate.selected = true; });
    gate.link.addEventListener('blur',() => { gate.selected = gate.link.matches(':hover'); });
  }

  const vertex = `
    attribute vec2 point;
    varying vec2 uv;
    void main() {
      uv = vec2(point.x,-point.y)*.5+.5;
      gl_Position = vec4(point,0.,1.);
    }`;
  const fragment = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    varying vec2 uv;
    uniform sampler2D plate, currents;
    uniform float phase, cool, emphasis;
    uniform vec2 lightDirection;
    const float tau = 6.2831853;
    vec3 plasma(float heat) {
      vec3 low = mix(vec3(.86,.065,.012),vec3(.26,.055,.87),cool);
      vec3 high = mix(vec3(1.,.83,.18),vec3(.26,.72,1.),cool);
      return mix(low,high,smoothstep(.16,.83,heat));
    }
    void main() {
      vec2 p = (uv-.5)/.44;
      float radius = length(p);
      if (radius > 1.13) discard;
      vec2 radial = p/max(radius,.001);
      vec2 tangent = vec2(-radial.y,radial.x);
      float facing = max(dot(radial,lightDirection),0.);
      float focus = emphasis*facing*facing*facing*facing;
      float turn = phase/tau;
      float z = sqrt(max(0.,1.-dot(p,p)));
      // Opposite hemispheres project different currents into the same aperture.
      // Tiled flow maps translate by whole periods so the seam is continuous.
      vec2 surface = p*vec2(.31,.235)+vec2(.35*z,-.17*z);
      vec2 wake = texture2D(currents,surface*.84+vec2(.29,2.*turn)).rg-.5;
      vec2 front = texture2D(currents,surface+wake*.23+vec2(cool*.31,4.*turn)).rg;
      vec2 back = texture2D(currents,p*vec2(.22,.30)-vec2(.26*z,.11*z)+vec2(-turn,-2.*turn)+wake*.12).gb;
      float bend = (.042+.016*emphasis)*(front.x-.5)+.012*(back.x-.5);
      vec2 q = uv + radial*(bend-.012*focus) + tangent*(front.y-.5)*(.032+.025*focus);
      // Advect the material in overlapping passes. The invisible pass resets on every fold.
      float travel = fract(8.*turn);
      float blend = .5-.5*cos(tau*travel);
      vec2 lift = vec2(-p.x*p.y*.056,-.020-.044*abs(p.x)) + tangent*(wake.y*.075);
      vec3 skin = mix(texture2D(plate,q-lift*(fract(travel+.5)-.5)).rgb,
                      texture2D(plate,q-lift*(travel-.5)).rgb,blend);
      float peak = max(skin.r,max(skin.g,skin.b));
      vec3 copper = mix(vec3(.80,.095,.018),vec3(1.,.85,.32),smoothstep(.16,.82,peak));
      vec3 indigo = mix(vec3(.27,.08,.79),vec3(.35,.78,1.),smoothstep(.10,.80,peak));
      vec3 material = mix(mix(copper,indigo,cool)*peak,skin,.39+.44*smoothstep(.67,.98,peak));
      // Preserve the yellow-white cores while separated pockets of the warm shell cool to ember red.
      float ember = (1.-cool)*(1.-smoothstep(.68,.98,peak))*
                    (.23+.77*smoothstep(-.65,.65,sin(p.y*4.-p.x*3.+1.4*back.x)));
      material *= vec3(1.+.12*ember,1.-.66*ember,1.-.49*ember);
      float ridge = 1.-smoothstep(.014,.105,abs(front.x-.49-.12*(front.y-.5)));
      float pocket = smoothstep(.43,.69,front.y);
      float dome = (1.-smoothstep(.94,1.04,radius))*smoothstep(.22,.82,radius);
      float flame = ridge*ridge*pocket*dome;
      float rear = smoothstep(.40,.78,back.x)*smoothstep(.34,.72,back.y)*dome;
      float rimDist = (radius-.99-(wake.x*.024));
      float corona = exp(-rimDist*rimDist*420.)*(.24+.76*back.x);
      float glint = smoothstep(.42,.72,front.x)*smoothstep(.32,.72,back.y);
      vec3 colour = material*(.81+.47*front.y+.46*glint+.19*emphasis)
        + plasma(back.x)*(.095*rear+.19*corona)
        + plasma(front.y)*flame*(.46+.23*emphasis);
      // Grazing light rides over the moving shell on the side closest to the pointer.
      float lip = radius-1.024-.018*(front.y-.5);
      float outerGlow = exp(-lip*lip*340.)*(.61+.55*glint);
      vec3 highlight = mix(vec3(1.,.59,.15),vec3(.48,.69,1.),cool);
      colour *= 1.-.11*emphasis+.55*focus;
      colour += highlight*focus*(outerGlow+.55*flame+.18*peak);
      float alpha = clamp(max(colour.r,max(colour.g,colour.b)),0.,1.);
      gl_FragColor = vec4(colour,alpha);
    }`;

  // A small periodic noise tile supplies independent, smoothly interpolated currents.
  // Baking the octaves once keeps each display frame to a few texture lookups.
  function makeCurrentTexture() {
    const size = 128;
    const pixels = new Uint8Array(size*size*4);
    let seed = 71023;
    const grids = [4,8,16,32].map(count => {
      const grid = new Float32Array(count*count*3);
      for (let i=0;i<grid.length;i++) {
        seed = (Math.imul(seed,1664525)+1013904223)>>>0;
        grid[i] = seed/4294967296;
      }
      return {count,grid};
    });
    for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
      const index = (y*size+x)*4;
      for (let channel=0;channel<3;channel++) {
        let value = 0;
        for (const [octave,{count,grid}] of grids.entries()) {
          const u = x*count/size, v = y*count/size;
          const ix = Math.floor(u), iy = Math.floor(v);
          const dx = u-ix, dy = v-iy;
          const sx = dx*dx*(3-2*dx), sy = dy*dy*(3-2*dy);
          const at = (a,b) => grid[((b%count)*count+a%count)*3+channel];
          const upper = at(ix,iy)*(1-sx)+at(ix+1,iy)*sx;
          const lower = at(ix,iy+1)*(1-sx)+at(ix+1,iy+1)*sx;
          value += ((1-sy)*upper+sy*lower)/(2**octave);
        }
        pixels[index+channel] = Math.round(value*255/1.875);
      }
      pixels[index+3] = 255;
    }
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  }

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }
  function resize() {
    if (!program || !visible) return;
    const area = stage.getBoundingClientRect();
    if (!area.width || !area.height) return;
    const scale = renderQuality*Math.min(devicePixelRatio || 1, 1.35, 2280/area.width, Math.sqrt(2100000/(area.width*area.height)));
    const w = Math.round(area.width*scale), h = Math.round(area.height*scale);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    for (const gate of gates) {
      const rect = gate.art.getBoundingClientRect();
      gate.viewport = [
        Math.round((rect.left-area.left)*w/area.width), Math.round((area.bottom-rect.bottom)*h/area.height),
        Math.round(rect.width*w/area.width), Math.round(rect.height*h/area.height)
      ];
    }
  }
  function draw(now) {
    frame = requestAnimationFrame(draw);
    const delta = previous ? Math.min((now-previous)/1000,.1) : 0;
    time += delta; previous = now;
    // Favour fluid motion on integrated GPUs. Only the artwork resolution changes.
    sampleTime += delta; sampleFrames++;
    if (sampleTime >= 1.5) {
      if (sampleFrames/sampleTime < 49 && renderQuality > .64) {
        renderQuality = Math.max(.64,renderQuality*.83); resize();
      }
      sampleTime = 0; sampleFrames = 0;
    }
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (const gate of gates) {
      if (!gate.viewport) continue;
      const cool = gate.cool;
      if (gate.pointer) {
        const rect = gate.art.getBoundingClientRect();
        const x = gate.pointer.clientX-(rect.left+rect.width/2);
        const y = gate.pointer.clientY-(rect.top+rect.height/2);
        const distance = Math.hypot(x,y);
        if (distance > rect.width*.045) {
          gate.targetX = x/distance; gate.targetY = y/distance;
        }
        gate.pointer = null;
      }
      const follow = 1-Math.exp(-delta*13);
      gate.lightX += (gate.targetX-gate.lightX)*follow;
      gate.lightY += (gate.targetY-gate.lightY)*follow;
      gate.emphasis += (Number(gate.selected)-gate.emphasis)*(1-Math.exp(-delta*8));
      const duration = cool ? 18 : 21;
      gl.viewport(...gate.viewport);
      gl.bindTexture(gl.TEXTURE_2D,gate.texture);
      gl.uniform1f(uniforms.phase,((time/duration+(cool ? .28 : 0))%1)*Math.PI*2);
      gl.uniform1f(uniforms.cool,cool ? 1 : 0);
      gl.uniform1f(uniforms.emphasis,gate.emphasis);
      gl.uniform2f(uniforms.lightDirection,gate.lightX,gate.lightY);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    if (!stage.classList.contains('portal-live')) stage.classList.add('portal-live');
  }

  function setup() {
    const vs = compile(gl.VERTEX_SHADER,vertex), fs = compile(gl.FRAGMENT_SHADER,fragment);
    program = gl.createProgram();
    gl.attachShader(program,vs); gl.attachShader(program,fs); gl.linkProgram(program);
    gl.deleteShader(vs); gl.deleteShader(fs);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Portal flow unavailable');
    gl.useProgram(program);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program,'point');
    gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
    uniforms = Object.fromEntries(['phase','cool','emphasis','lightDirection'].map(name => [name,gl.getUniformLocation(program,name)]));
    gl.uniform1i(gl.getUniformLocation(program,'plate'),0);
    gl.uniform1i(gl.getUniformLocation(program,'currents'),1);
    gl.activeTexture(gl.TEXTURE1);
    makeCurrentTexture();
    gl.activeTexture(gl.TEXTURE0);
    for (const gate of gates) {
      gate.texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,gate.texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,gate.image);
    }
    gl.clearColor(0,0,0,0);
  }
  async function initialize() {
    loading = true;
    try {
      await Promise.all(gates.map(async gate => {
        if (gate.image) return;
        const image = new Image();
        image.src = 'assets/2d/portal-ring-'+gate.link.dataset.market+'.webp';
        await image.decode();
        gate.image = image;
      }));
      if (!motion.matches || !visible || document.hidden) return;
      if (!gl) gl = canvas.getContext('webgl',{ alpha:true,antialias:false,depth:false,stencil:false });
      if (!gl) throw Error('WebGL unavailable');
      stage.append(canvas); setup();
    } catch {
      failed = true; program = null;
      canvas.remove();
    } finally {
      loading = false; sync();
    }
  }
  function sync() {
    const active = motion.matches && visible && !document.hidden;
    stage.classList.toggle('portal-awake',active);
    if (!active || failed) {
      cancelAnimationFrame(frame); frame = 0; previous = 0; sampleTime = 0; sampleFrames = 0;
      stage.classList.remove('portal-live');
      return;
    }
    if (!program) { if (!loading) initialize(); return; }
    if (!frame) { resize(); frame = requestAnimationFrame(draw); }
  }
  canvas.addEventListener('webglcontextlost',event => {
    event.preventDefault(); failed = true; program = null; sync();
  });
  canvas.addEventListener('webglcontextrestored',() => { failed = false; sync(); });
  const observer = new IntersectionObserver(entries => { visible = entries.at(-1).isIntersecting; sync(); });
  observer.observe(stage);
  const layout = new ResizeObserver(resize);
  layout.observe(stage);
  gates.forEach(gate => layout.observe(gate.art));
  motion.addEventListener('change',sync);
  document.addEventListener('visibilitychange',sync);
})();
