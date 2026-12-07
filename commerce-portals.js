(() => {
  const stage = document.querySelector('.commerce-portals');
  const links = stage && [...stage.querySelectorAll('a[data-market]')];
  if (!links || links.length !== 2) return;

  const gates = links.map(link => ({
    link, art: link.querySelector('.portal-art'), emphasis: 0,
    image: null, texture: null, viewport: null
  }));
  if (gates.some(gate => !gate.art)) return;
  const motion = matchMedia('(min-width:701px) and (prefers-reduced-motion:no-preference)');
  const canvas = document.createElement('canvas');
  canvas.className = 'portal-flow';
  canvas.setAttribute('aria-hidden', 'true');
  let gl, program, buffer, uniforms, visible = false, loading = false, failed = false;
  let frame = 0, previous = 0, time = 0;

  const vertex = `
    attribute vec2 point;
    varying vec2 uv;
    void main() {
      uv = vec2(point.x,-point.y)*.5+.5;
      gl_Position = vec4(point,0.,1.);
    }`;
  const fragment = `
    precision mediump float;
    varying vec2 uv;
    uniform sampler2D plate;
    uniform float phase, cool, emphasis;
    const float tau = 6.2831853;

    vec3 samplePlate(vec2 q) {
      vec2 inside = smoothstep(vec2(0.),vec2(.018),q) *
                    (1.-smoothstep(vec2(.982),vec2(1.),q));
      return texture2D(plate,clamp(q,.001,.999)).rgb * inside.x * inside.y;
    }
    void main() {
      vec2 p = uv-.5;
      float angle = atan(p.y,p.x+.00001);
      // The long warm ribbons travel up and into the crown. The blue
      // filaments advect around the closed aperture along its tangent.
      vec2 up = vec2((.5-uv.x)*(.07+.08*(1.-uv.y)),-.092);
      vec2 orbit = vec2(-p.y*.21,p.x*.16);
      vec2 flow = mix(up,orbit,cool);
      float breathing = .015*sin(phase+angle*2.)+.008*sin(2.*phase-angle*3.);
      vec2 q = .5+p*(1.065+breathing-.024*emphasis);
      q.x += .010*sin(uv.y*15.+2.*phase)+.004*sin(uv.y*36.-3.*phase);
      q.y += .008*sin(uv.x*17.-phase)+.003*sin(uv.x*27.+3.*phase);

      // Two overlapping flow passes reset only when their weight is zero.
      // All oscillators share the same periodic phase, including the glints.
      float stepA = fract(phase/tau*3.);
      float stepB = fract(stepA+.5);
      float weightA = .5-.5*cos(tau*stepA);
      vec3 moving = mix(samplePlate(q-flow*(stepB-.5)),samplePlate(q-flow*(stepA-.5)),weightA);
      vec3 detail = samplePlate(q+.17*flow*sin(phase*3.-uv.y*13.));
      float along = mix(uv.y*19.+phase*4.,angle*4.-phase*3.,cool);
      float crest = pow(.5+.5*cos(along+1.4*sin(uv.x*11.+phase)),3.);
      float sheen = .5+.5*sin(phase*2.-angle*5.+3.*uv.y);
      vec3 colour = mix(moving,detail,.25)*(.85+.28*sheen+.25*crest+.18*emphasis);
      colour += moving*detail*crest*(.42+.25*emphasis);
      // Premultiplied light leaves the portfolio background visible in the hollow and at the texture edges.
      float alpha = clamp(max(colour.r,max(colour.g,colour.b)),0.,1.);
      gl_FragColor = vec4(colour,alpha);
    }`;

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
    const scale = Math.min(devicePixelRatio || 1, 1.35, 2050/area.width, Math.sqrt(1750000/(area.width*area.height)));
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
    if (now-previous < 1000/30-1) return;
    const delta = previous ? Math.min((now-previous)/1000,.10) : 0;
    time += delta; previous = now;
    gl.clear(gl.COLOR_BUFFER_BIT);
    for (const gate of gates) {
      if (!gate.viewport) continue;
      const cool = gate.link.dataset.market === 'crossborder';
      const selected = gate.link.matches(':hover,:focus-visible') ? 1 : 0;
      gate.emphasis += (selected-gate.emphasis)*(1-Math.exp(-delta*6));
      const duration = cool ? 6.8 : 8.4;
      gl.viewport(...gate.viewport);
      gl.bindTexture(gl.TEXTURE_2D,gate.texture);
      gl.uniform1f(uniforms.phase,((time/duration+(cool ? .28 : 0))%1)*Math.PI*2);
      gl.uniform1f(uniforms.cool,cool ? 1 : 0);
      gl.uniform1f(uniforms.emphasis,gate.emphasis);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    stage.classList.add('portal-live');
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
    uniforms = Object.fromEntries(['phase','cool','emphasis'].map(name => [name,gl.getUniformLocation(program,name)]));
    gl.uniform1i(gl.getUniformLocation(program,'plate'),0);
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
        image.src = 'assets/2d/portal-'+gate.link.dataset.market+'.webp';
        await image.decode();
        gate.image = image;
      }));
      if (!motion.matches || !visible || document.hidden) return;
      if (!gl) gl = canvas.getContext('webgl',{ alpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power' });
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
      cancelAnimationFrame(frame); frame = 0; previous = 0;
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
