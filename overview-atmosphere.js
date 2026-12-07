(() => {
  const smokeTexture = 'assets/overview-vapor.webp';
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
    uniform sampler2D vapor;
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

    void main() {
      float x = uv.x, y = uv.y;
      vec2 halfPanel = panel.zw*.5;
      vec2 fromCenter = uv - panel.xy;
      // A small deflection along the distant side of the panel makes the
      // passing cloud brighten like light scattering through the crystal edge.
      float rimX = abs(fromCenter.x) - halfPanel.x;
      float rimY = abs(fromCenter.y) - halfPanel.y;
      float lipDistance = abs(max(rimX, rimY));
      float refraction = exp(-lipDistance*lipDistance/.00054) * presence;
      vec2 bent = uv + vec2(.009, -.013)*refraction * sin(22.*x - 9.*y - clock*.7);
      vec3 mainFog = current(bent*vec2(.94,.92)+vec2(.025,.034), vec2(.16,-.105), 9.6, .13);
      vec3 farFog = current(vec2(.83*x + .08,.97 - .76*y), vec2(-.13,-.07), 11.6, .48);
      vec3 pocket = current(vec2(x*.78+.10,y*.69+.17), vec2(.09,-.10), 10.8, .71);
      vec3 luma = vec3(.27,.58,.15);
      float body = dot(mainFog, luma);
      float reading = exp(-pow((x-.54)*3.1,2.) - pow((y-.50)*7.8,2.));
      float backlight = smoothstep(.005,.24,dot(farFog,luma));
      float leftBasin = exp(-pow((x-.26)*3.9,2.) - pow((y-.67)*4.6,2.));
      float rightRim = exp(-pow((x-.79)*4.,2.) - pow((y-.31)*5.4,2.));
      vec3 violet = vec3(.57,.34,1.), cyan = vec3(.22,.68,.83), gold = vec3(1.,.78,.50);
      vec3 coloredHalo = mix(violet, cyan, smoothstep(.27,.73,x));
      float depth = (1.-.84*reading) * (.41+.37*leftBasin+.32*rightRim);
      vec3 color = pow(mainFog,vec3(.94)) * (.80 + .15*refraction);
      color += cyan * backlight * depth * .27;
      color += coloredHalo * pow(dot(pocket,luma),.58) * depth * .36;
      color += mix(cyan,gold,.58 + .23*sin(clock*.62 + x*16.)) * refraction * body * .19;

      vec2 area = canvasSize/19.;
      float dustBand = smoothstep(.025,.25,body + .16*backlight) * (1.-.94*reading);
      float glints = dust(uv*area - vec2(clock*.49,-clock*.25), 16., .956) * dustBand;
      float depthDust = dust(uv*area*.62 + vec2(clock*.18,clock*.05), 13., .929) * dustBand;
      color += mix(gold,vec3(.72,.82,1.),smoothstep(.26,.76,x)) * (.69*glints + .22*depthDust);
      float entrance = smoothstep(0.,1.,density);
      float lead = mix(.28,1.13, entrance);
      float arrival = (1.-smoothstep(lead,lead+.19,x))*.78+.22;
      color *= arrival * mix(.065,1., entrance) * (1.-.56*reading*presence);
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
    const textureImage = new Image();
    let gl, texture, program, buffer, uniforms;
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
      if (disposed || !textureImage.naturalWidth || gl.isContextLost()) return;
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
        texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textureImage);
        gl.uniform1i(gl.getUniformLocation(program, 'vapor'), 0);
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
      textureImage.onload = setup;
      textureImage.src = smokeTexture;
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
        textureImage.onload = null;
        canvas.removeEventListener('webglcontextlost', contextLost);
        canvas.removeEventListener('webglcontextrestored', setup);
        if (gl && !gl.isContextLost()) {
          gl.deleteTexture(texture);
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
