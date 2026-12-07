(() => {
  const smokeTextures = ['overview-vapor.webp', 'overview-veil.webp', 'overview-inflow-weave.webp'];
  const vertexSource = `
    attribute vec2 vertex;
    varying vec2 uv;
    void main() {
      uv = vec2(vertex.x, -vertex.y) * .5 + .5;
      gl_Position = vec4(vertex, 0., 1.);
    }`;
  const fragmentSource = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D vapor, veil, weave;
    uniform vec2 canvasSize;
    uniform vec4 panel;
    uniform float clock, density, presence;

    float hash(vec2 p) {
      vec3 value = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
      value += dot(value, value.yzx + 33.33);
      return fract((value.x + value.y) * value.z);
    }

    vec3 sampleVapor(vec2 point) {
      vec3 gas = texture2D(vapor, clamp(point, .002, .998)).rgb;
      float outside = min(min(point.x + .04, 1.04 - point.x), min(point.y + .025, 1.025 - point.y));
      return gas * smoothstep(0., .065, outside);
    }

    // Backtrace a slow current in two phases, overlapping them only as the
    // oldest folds dissolve. Small, uneven curls bend the photographed volume.
    vec3 current(vec2 point, vec2 travel, float period, float seed) {
      float phase = fract(clock / period + seed);
      float curl = sin(point.x * 11.4 - clock * .61 + seed * 7.3)
                + .44 * sin(point.y * 23. + point.x * 18. - clock * .47);
      vec2 local = point + vec2(.013, -.027) * curl;
      vec3 near = sampleVapor(local - (phase - .5) * travel);
      vec3 deep = sampleVapor(local - (fract(phase + .5) - .5) * travel);
      return mix(deep, near, .5 - .5 * cos(6.2831853 * phase));
    }

    float dust(vec2 p, float width, float select) {
      vec2 cell = floor(p), local = fract(p);
      float seed = hash(cell);
      if (seed < select) return 0.;
      vec2 center = vec2(hash(cell + 2.17), hash(cell + 6.42)) * .66 + .17;
      vec2 delta = (local - center) * width;
      float distance = length(delta);
      float glitter = .36 + .64 * pow(.5 + .5 * sin(clock * (seed + .41) + seed * 125.), 2.);
      return (exp(-distance * distance) + .23 * exp(-distance * distance * .12)) * glitter;
    }

    const vec3 luma = vec3(.27,.58,.15);
    const vec3 warm = vec3(1.,.74,.53);
    const vec3 lilac = vec3(.79,.63,1.);
    const vec3 teal = vec3(.51,.84,.94);
    const float turn = 6.2831853;

    // Each stream bends clockwise as it approaches the crystal. The weave
    // advances down the path even at rest, so incoming vapor never freezes.
    vec3 inlet(float radius, float angle, float floorRadius, float arrival,
        float entryAngle, float width, float phase, vec3 light) {
      float distance = radius - floorRadius;
      float turnIn = entryAngle - .91 * distance - .17 * sin(distance * 3.1 + phase);
      float fold = sin(radius * (9.1 + phase) - clock * .55 + phase * 11.);
      float sway = (.045 * fold + .029 * sin(radius * 17. - clock*.71 + phase * 19.))
        * smoothstep(-.12,.34,distance);
      float delta = mod(angle - turnIn + .5*turn, turn) - .5*turn + sway;
      float spread = width * (1.04 + .19*fold + .31*smoothstep(.12,1.1,distance));
      float body = exp(-delta * delta / (spread * spread));
      float taper = smoothstep(-.12,.13,distance) *
        (1.-smoothstep(1.4,2.15,distance)) * smoothstep(arrival-.19,arrival+.16,radius);
      float weight = body * taper;
      if (weight < .006) return vec3(0.);
      float progress = -distance * (.62 + phase * .5) - clock * (.19 + phase*.025) + phase;
      float ribbon = clamp(.50 + .43 * delta/spread, .015, .985);
      float mirrored = 1.-abs(mod(progress,2.)-1.);
      vec3 silk = texture2D(weave, vec2(mirrored, ribbon)).rgb;
      float brightness = pow(dot(silk, luma), .89);
      return mix(silk, light * brightness * 1.23, .64) * weight;
    }

    vec3 circling(float angle, float radius) {
      // Angular backtrace in screen coordinates is clockwise. Radius also
      // breathes slightly and varies around the irregular optical rim.
      float phase = angle - clock*.275;
      float bend = .029*sin(2.*angle - clock*.63)+.023*sin(5.*angle + clock*.37);
      float tube = radius + bend;
      vec2 source = .5 + vec2(cos(phase),sin(phase)) * tube * vec2(.405,.409);
      vec3 strands = texture2D(veil,clamp(source,.002,.998)).rgb;
      float active = smoothstep(.77,.935,radius) * (1.-smoothstep(1.32,1.55,radius));
      float pulse = .66+.34*pow(.5+.5*sin(4.*phase+.8),2.);
      return strands * active * pulse;
    }

    void main() {
      vec2 fromCenter = (uv - panel.xy)/max(panel.zw*.5,vec2(.01));
      float radius = length(fromCenter);
      float angle = atan(fromCenter.y, fromCenter.x + .00001);
      float stage = smoothstep(.025,.98,density);
      float collected = smoothstep(.14,.82,presence);
      float inner = mix(.24,1.015,collected);
      float leadingEdge = mix(2.40,.22,stage);

      vec3 air = current(uv*vec2(.94,.91)+.037, vec2(.12,-.09),10.7,.13);
      vec3 opposite = current(vec2(.87*uv.x + .05,.93 - .78*uv.y),vec2(-.10,-.04),11.6,.48);
      float halo = pow(dot(opposite,luma),.58);
      float ambientMask = smoothstep(.69,1.32,radius);
      vec3 color = (air*.42 + mix(lilac,teal,uv.x)*halo*.12) * ambientMask * (.18+.82*stage);

      vec3 streams = inlet(radius,angle,inner,leadingEdge,2.49,.214,.31,warm) * 1.32
        + inlet(radius,angle,inner,leadingEdge,-.74,.192,.69,teal) * 1.19
        + inlet(radius,angle,inner,leadingEdge,1.16,.145,.41,lilac) * .75
        + inlet(radius,angle,inner,leadingEdge,-2.29,.120,.83,lilac) * .72
        + inlet(radius,angle,inner,leadingEdge,2.92,.057,.22,teal) * .58
        + inlet(radius,angle,inner,leadingEdge,-.20,.064,.54,warm) * .62;
      float pressure = .88 + .12*sin(clock*.52 + angle*2.);
      color += streams * pressure * (.2+.8*stage);
      color += circling(angle,radius) * (collected*1.16);

      float dustBand = smoothstep(.025,.27,dot(color,luma)) * smoothstep(.73,.98,radius);
      vec2 area = canvasSize/23.;
      vec2 tangent = vec2(-fromCenter.y,fromCenter.x) * 3.;
      float glints = dust(uv*area - tangent * clock*.075, 16., .95) * dustBand;
      color += mix(warm,lilac,.5 + .5*sin(angle)) * (.54*glints);

      // Keep the reading surface calm even while transparency allows some of
      // the approaching smoke to catch the glass and the central foil.
      float center = smoothstep(.45,.99,radius);
      color *= mix(.45+.55*center,.12+.88*center,collected);
      gl_FragColor = vec4(color,1.);
    }`;

  function compile(gl, type, code) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    throw new Error('Smoke shader unavailable');
  }

  function createProgram(gl) {
    const vertex = compile(gl, gl.VERTEX_SHADER, vertexSource);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
    gl.deleteProgram(program);
    throw new Error('Smoke renderer unavailable');
  }

  function makeVeil(className) {
    const layer = document.createElement('div');
    layer.className = 'overview-smoke ' + className;
    layer.setAttribute('aria-hidden', 'true');
    return layer;
  }

  window.createOverviewAtmosphere = (scene, copy) => {
    const profile = scene.closest('#overview');
    const crystal = copy.querySelector('.overview-panel');
    const rear = makeVeil('overview-smoke--rear');
    const front = makeVeil('overview-smoke--front');
    const wisps = document.createElement('span');
    wisps.className = 'overview-smoke-wisps';
    const canvas = document.createElement('canvas');
    const images = smokeTextures.map(() => new Image());
    const textures = [];
    let gl, program, buffer, uniforms;
    let sceneWidth = 0, sceneHeight = 0, bounds;
    let lastFrame = [0, 0, 0], disposed = false, ready = false;
    rear.append(canvas, wisps);
    scene.append(rear);
    copy.querySelector('.overview-content').before(front);

    function resize() {
      const sceneFrame = scene.getBoundingClientRect();
      sceneWidth = sceneFrame.width;
      sceneHeight = sceneFrame.height;
      if (!sceneWidth || !sceneHeight) return;
      const copyFrame = copy.getBoundingClientRect();
      // The glass can extend beyond the text. Use its layout box so bobbing
      // never shifts the refraction zone when a resize happens mid-animation.
      const x = copyFrame.left - sceneFrame.left + crystal.offsetLeft;
      const y = copyFrame.top - sceneFrame.top + crystal.offsetTop;
      const width = crystal.offsetWidth;
      const height = crystal.offsetHeight;
      bounds = [
        (x + width / 2) / sceneWidth,
        (y + height / 2) / sceneHeight,
        width / sceneWidth,
        height / sceneHeight,
      ];
      const scale = Math.min(1, 1170 / sceneWidth, Math.sqrt(750000 / (sceneWidth * sceneHeight)));
      const w = Math.round(sceneWidth * scale), h = Math.round(sceneHeight * scale);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        if (ready) gl.viewport(0, 0, w, h);
      }
    }
    const crystalSize = window.ResizeObserver && new ResizeObserver(() => {
      resize();
      if (profile.classList.contains('overview-on-screen')) paint();
    });
    crystalSize?.observe(crystal);

    function paint() {
      if (!ready || !bounds || document.hidden) return;
      gl.uniform2f(uniforms.canvasSize, canvas.width, canvas.height);
      gl.uniform4fv(uniforms.panel, bounds);
      gl.uniform1f(uniforms.clock, lastFrame[0]);
      gl.uniform1f(uniforms.density, lastFrame[1]);
      gl.uniform1f(uniforms.presence, lastFrame[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function setup() {
      if (disposed || !images.every(image => image.naturalWidth) || gl.isContextLost()) return;
      try {
        program = createProgram(gl);
        gl.useProgram(program);
        buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const vertex = gl.getAttribLocation(program, 'vertex');
        gl.enableVertexAttribArray(vertex);
        gl.vertexAttribPointer(vertex, 2, gl.FLOAT, false, 0, 0);
        uniforms = Object.fromEntries(['canvasSize','panel','clock','density','presence'].map(name => [name, gl.getUniformLocation(program, name)]));
        for (const [unit, name] of ['vapor', 'veil', 'weave'].entries()) {
          const texture = gl.createTexture();
          textures[unit] = texture;
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, images[unit]);
          gl.uniform1i(gl.getUniformLocation(program, name), unit);
        }
        gl.viewport(0, 0, canvas.width, canvas.height);
        ready = true;
        rear.classList.add('overview-smoke--drawn');
        paint();
      } catch {
        ready = false;
        rear.classList.remove('overview-smoke--drawn');
      }
    }

    function contextLost(event) {
      event.preventDefault();
      ready = false;
      rear.classList.remove('overview-smoke--drawn');
    }

    try {
      gl = canvas.getContext('webgl', {
        alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power',
      });
    } catch {}
    if (gl) {
      canvas.addEventListener('webglcontextlost', contextLost);
      canvas.addEventListener('webglcontextrestored', setup);
      Promise.all(images.map((image, index) => {
        image.src = 'assets/' + smokeTextures[index];
        return image.decode();
      })).then(setup).catch(() => {});
    }

    return {
      resize,
      draw(seconds, smoke, panelStrength = 1) {
        if (disposed) return;
        lastFrame = [seconds, smoke, panelStrength];
        if (!sceneWidth) resize();
        if (!ready) rear.style.opacity = String(.12 + .88 * smoke);
        else if (rear.style.opacity) rear.style.removeProperty('opacity');
        wisps.style.opacity = String(smoke);
        front.style.setProperty('--front-mist', (.16 + .84 * panelStrength) * smoke);
        paint();
      },
      destroy() {
        disposed = true;
        crystalSize?.disconnect();
        canvas.removeEventListener('webglcontextlost', contextLost);
        canvas.removeEventListener('webglcontextrestored', setup);
        if (gl && !gl.isContextLost()) {
          textures.forEach(texture => gl.deleteTexture(texture));
          gl.deleteBuffer(buffer);
          gl.deleteProgram(program);
          gl.getExtension('WEBGL_lose_context')?.loseContext();
        }
        rear.remove();
        front.remove();
      },
    };
  };
})();
