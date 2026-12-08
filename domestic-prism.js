(() => {
  const vertex = `
    attribute vec2 corner;
    varying vec2 screenUv;
    void main() {
      screenUv = vec2(corner.x, -corner.y) * .5 + .5;
      gl_Position = vec4(corner, 0., 1.);
    }`;

  const fragment = `
    precision highp float;
    varying vec2 screenUv;
    uniform sampler2D crystal;
    uniform vec2 cover, texel;
    uniform float phase;
    const float TAU = 6.28318530718;
    const vec2 hollow = vec2(.65, .56);
    float luminance(vec3 rgb) { return dot(rgb, vec3(.239, .595, .166)); }
    vec2 turn(vec2 p, float a) {
      float c = cos(a), s = sin(a);
      return vec2(c*p.x - s*p.y, s*p.x + c*p.y);
    }
    void main() {
      vec2 surface = (screenUv - .5) * cover + .5;
      vec2 p = (surface - hollow) * .935;
      vec2 plane = p * vec2(1.32, 1.);
      float radius = length(plane);
      float azimuth = atan(plane.y, plane.x + .00001);
      // Far faces are closely spaced. Their swell and illumination arrive at the rim later.
      float depth = log2(1. + 10.5 * radius);
      float band = TAU * 1.12 * depth - phase
                 + .63 * sin(3. * azimuth + .26 * sin(phase))
                 + .29 * sin(5. * azimuth - phase);
      float body = smoothstep(.015, .19, radius);
      float dilation = body * (.052 * sin(band) + .014 * sin(2. * band - .6))
                     + .019 * sin(phase - .35);
      float tilt = .027 * sin(band + .45) + .018 * sin(phase + .8);
      vec2 uv = hollow + turn(p, tilt) * (1. + dilation)
              + vec2(.008 * sin(phase), .006 * cos(phase));
      uv = clamp(uv, texel * 2., 1. - texel * 2.);

      vec3 original = texture2D(crystal, uv).rgb;
      float value = luminance(original);
      float dx = luminance(texture2D(crystal, uv + vec2(2.5*texel.x, 0.)).rgb) - value;
      float dy = luminance(texture2D(crystal, uv + vec2(0., 2.5*texel.y)).rgb) - value;
      vec2 normal = vec2(dx, dy);
      float cut = smoothstep(.018, .22, length(normal));
      vec2 direction = plane / max(.04, radius);
      vec2 dispersion = texel * (direction * 1.5 + normal * 7.) *
                        (.3 + .7 * cut) * (1. + .38 * sin(band));
      vec3 glass = vec3(texture2D(crystal, uv + dispersion).r, original.g,
                        texture2D(crystal, uv - dispersion).b);

      // Brightness changes stay attached to the photographed inclusions and bevels.
      float handoff = pow(.5 + .5 * cos(band - .38), 3.);
      float echo = pow(.5 + .5 * cos(band + 1.28 + .4 * sin(azimuth)), 5.);
      float facet = smoothstep(.15, .87, value);
      float bevel = clamp(.66 * facet + .44 * cut, 0., 1.);
      float exposure = .38 + .23 * handoff + .06 * echo;
      vec3 base = mix(vec3(value), glass, .88) * exposure;
      float warm = smoothstep(-.65, .65, sin(azimuth * 2. + .42 * depth - phase));
      vec3 tint = mix(vec3(.34,.62,.92), vec3(1.,.60,.24), warm);
      vec3 bounce = tint * bevel * (.17 * handoff + .036 * echo);
      float sparkle = pow(max(0., dot(normalize(normal + vec2(.0001)),
                          vec2(cos(phase),sin(phase)))), 5.) * cut * handoff;
      vec3 result = vec3(.019,.018,.030) + base + bounce + .061 * sparkle;
      float heading = 1. - smoothstep(.09,.48,length((screenUv - vec2(.18,.19))*vec2(1.4,1.)));
      gl_FragColor = vec4(result * (1. - .20 * heading), 1.);
    }`;

  window.createDomesticCrystalRenderer = (canvas, onReady) => {
    const gl = canvas.getContext('webgl', {
      alpha: true, antialias: false, depth: false, stencil: false,
      powerPreference: 'low-power',
    });
    if (!gl) return null;

    const plate = new Image();
    let uniforms;
    let ready = false;

    function compile(kind, source) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
      gl.deleteShader(shader);
      return null;
    }

    function initialize() {
      if (!plate.naturalWidth || gl.isContextLost()) return;
      const vs = compile(gl.VERTEX_SHADER, vertex);
      const fs = compile(gl.FRAGMENT_SHADER, fragment);
      if (!vs || !fs) {
        if (vs) gl.deleteShader(vs);
        if (fs) gl.deleteShader(fs);
        return;
      }
      const program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        return;
      }
      gl.useProgram(program);
      const corners = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, corners);
      // One triangle covers the viewport and avoids a diagonal interpolation seam.
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
      const corner = gl.getAttribLocation(program, 'corner');
      gl.enableVertexAttribArray(corner);
      gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, plate);
      gl.uniform1i(gl.getUniformLocation(program, 'crystal'), 0);
      gl.uniform2f(gl.getUniformLocation(program, 'texel'), 1/plate.naturalWidth, 1/plate.naturalHeight);
      uniforms = {cover: gl.getUniformLocation(program,'cover'), phase: gl.getUniformLocation(program,'phase')};
      ready = true;
      onReady();
    }

    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      ready = false;
    });
    canvas.addEventListener('webglcontextrestored', initialize);
    plate.onload = initialize;
    plate.src = 'assets/domestic-crystal-interior.webp';

    return (width, height, time) => {
      if (!ready) return;
      const scale = Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(1180000 / (width * height)));
      const w = Math.round(width * scale), h = Math.round(height * scale);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      const aspect = width / height / (plate.naturalWidth / plate.naturalHeight);
      gl.uniform2f(uniforms.cover, Math.min(1,aspect), Math.min(1,1/aspect));
      gl.uniform1f(uniforms.phase, (time % 16) * Math.PI / 8);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  };
})();
