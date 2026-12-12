function createRefraction(originalCanvas, referenceSection = originalCanvas.closest('section')) {
  const section = originalCanvas.closest('section');
  const continuation = section !== referenceSection;
  let canvas = originalCanvas;
  let width = 0,
    height = 0;
  let worldTop = 0,
    worldSpan = 1;
  let drawSurface;
  let gl;
  try {
    gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false,
    });
  } catch {}
  const fragment = `
// The same continuous, folded optical surface runs behind every section.
// All light is evaluated in document space, including the two moving reflections.
precision highp float;
uniform vec2 size, worldRows, pointer;
uniform vec4 music;
uniform float time, swell;
const vec3 ice=vec3(.26,.74,1.);
const vec3 iris=vec3(.53,.34,1.);
const vec3 rose=vec3(1.,.50,.64);
const vec3 gold=vec3(1.,.69,.39);
const vec3 pearl=vec3(.91,.95,1.);
float sq(float x){return x*x;}
float fall(float x){return 1./(1.+x*x);}
float hash(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  v+=dot(v,v.yzx+19.19);
  return fract((v.x+v.y)*v.z);
}
// One folded sheet. The narrow reflected lip, transmitted light, internal
// reflection and silk fibres share a curve but have different optical widths.
vec3 fold(vec2 p, float phase, float side, float t){
  float y=p.y;
  float h=y*3.72+phase;
  float bend=sin(h+t*.31+.62*sin(1.63*y-.29*t));
  float slope=cos(h*.532-t*.22);
  float curl=sin(h*1.41-t*.25+.43*slope);
  float w=.080+.047*(1.+slope)+.016*curl;
  float center=.172+.092*bend+.051*curl+.031*slope;
  center+=.023*swell*(.34+.66*slope)+.022*(pointer.x-.5)*side;
  float d=p.x-center;
  float u=d/w;
  float caustic=sin(y*4.37+phase*2.+t*.52+.45*u);
  float hot=fall((1.-caustic)*9.);
  float glint=fall((1.-sin(y*7.6-t*1.18+phase+u*.38))*21.);
  float pressure=.54+.46*sq(cos(h*.59-t*.47+phase));
  vec3 tint=mix(ice,iris,.5+.5*sin(y*3.4+phase+t*.27+u*1.94));
  tint=mix(tint,mix(rose,gold,.5+.5*slope),smoothstep(.24,.99,sin(h*.74-t*.30+u*1.45))*.82);
  float aa=max(.0007,1.32/size.x);
  // Secondary caustics gather, split and converge again as the fold twists.
  float lip=fall(d/aa), bloom=fall(u*10.);
  float back=fall((u+.33+.34*slope)*15.);
  float lining=fall((u-.49-.43*curl)*46.);
  float shell=fall(u*1.61)*smoothstep(-.04,.12,u);
  float flute=u*(.82+.24*slope)+.056*sin(u*7.+h*.63+.1*t);
  float fibre=sq(.5+.5*cos(127.*flute+4.*sin(flute*13.+h)));
  float comb=sq(.5+.5*cos(34.*flute+2.3*sin(flute*6.+h-.2*t)));
  float roll=.093+.22*hot+.12*music.x;
  vec3 light=tint*(shell*(.105+.055*comb+.026*fibre)+roll*fall(u*1.9));
  light+=mix(tint,pearl,.18)*(.18*back+.095*lining+.14*bloom);
  light+=mix(tint,pearl,.75)*(.09+.24*hot+.44*glint)*lip;
  light+=mix(ice,gold,.5+.5*side)*.13*fall((d-.0038)/(1.5*aa));
  light+=pearl*(.32*hot+.11*music.z+.23*music.w)*bloom;
  light+=tint*glint*(.32+.66*music.w)*fall(u*4.);
  float filigree=fall((u-.14-.22*slope-.08*bend)*85.);
  float crest=fall((u+.13+.20*curl)*105.);
  light+=mix(tint,pearl,.44)*(.095+.20*hot+.21*music.z)*(filigree+crest);
  return light*pressure*(1.28+.31*music.y);
}
// Sparse crystalline specks at a separate depth. No frame-random flicker.
vec3 dust(vec2 p,float t){
  vec2 v=p*vec2(33.,19.)+vec2(.25*sin(.21*t+p.y*3.),.137*t);
  float n=hash(floor(v));
  vec2 q=fract(v)-(.18+.64*fract(n*vec2(87.2,34.4)));
  float r=dot(q,q);
  float flicker=sq(.5+.5*cos(t*(1.+n)+n*160.));
  float pin=1./(1.+r*2280.);
  return mix(ice,pearl,n)*step(.74,n)*(.12+flicker*.56+music.z*.31)*pin;
}
void main(){
  vec2 uv=gl_FragCoord.xy/size;
  vec2 p=vec2(uv.x,worldRows.x+(1.-uv.y)*worldRows.y);
  float t=time;
  p.y+=.018*(pointer.y-.45);
  float edge=smoothstep(.055,.485,abs(p.x-.5));
  vec3 col=vec3(.016,.024,.055)+vec3(.017,.028,.063)*(.3+.7*edge);
  vec2 a=p,b=vec2(1.-p.x,p.y);
  float sweep=.34*sin(2.3*p.y-t*.21)+.52;
  col+=mix(iris,ice,sweep)*.12*fall((p.x-.12)*4.8);
  col+=mix(rose,iris,sweep)*.103*fall((p.x-.88)*4.);
  vec3 mainLight=fold(a,-.4,1.,t)+fold(b,2.55,-1.,t*.88);
  vec2 farSide=vec2(1.13*p.x-.14+.42*sin(p.y*2.03+t*.16),p.y*.69);
  vec3 distanceLight=fold(farSide,1.7,-1.,t*.64);
  // The moving, lower arc is a much wider reflection, only the rim
  // catches percussion. It reaches into the gaps between the hero shards.
  float ridge=sin(p.y*3.36+sin(uv.x*4.5-t*.28)*.53+uv.x*1.32+t*.16);
  float arc=ridge-.66+.12*sin(uv.x*7.3+t*.25);
  float focus=fall((arc+.062)*57.);
  vec3 lower=mix(iris,ice,.5+.5*cos(uv.x*11.-t*.58));
  float beam=fall((sin(uv.x*4.32+t*.71+ridge)*.5+.5)*9.);
  lower*=((.07+.20*beam+.08*music.x)*fall(arc*6.)+
    (.12+.23*music.w+.18*beam)*fall(arc*78.)+(.05+.12*beam)*focus);
  col+=(.18+edge)*(mainLight+distanceLight*.58)+(.14+.86*edge)*lower;
  col+=dust(p,t)*(.22+.78*edge);
  col=col/(1.+.58*col);
  col+=(hash(gl_FragCoord.xy)-.5)*.013;
  gl_FragColor=vec4(col,1.);
}`;
  function setupGL() {
    const program = gl.createProgram();
    const shaders = [];
    function attach(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      shaders.push(shader);
      gl.attachShader(program, shader);
    }
    attach(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){gl_Position=vec4(p,0.,1.);}');
    attach(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('Shader unavailable');
    gl.useProgram(program);
    shaders.forEach((shader) => gl.deleteShader(shader));
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    const uniform = {};
    for (const name of ['size', 'worldRows', 'time', 'swell', 'music', 'pointer'])
      uniform[name] = gl.getUniformLocation(program, name);
    drawSurface = (d) => {
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uniform.size, width, height);

      gl.uniform2f(uniform.worldRows, worldTop, worldSpan);
      gl.uniform1f(uniform.time, d.time);
      gl.uniform1f(uniform.swell, d.swell);
      gl.uniform2f(uniform.pointer, d.x, d.y);
      gl.uniform4f(uniform.music, d.bass, d.mid, d.high, d.attack);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    section.dataset.renderer = 'webgl';
  }

  // Canvas fallback uses the same Y coordinate and a set of ruled, curved
  // ribbons. Build their light profiles once, then bend them in narrow strips.
  function setupCanvas() {
    if (gl) {
      const fallback = document.createElement('canvas');
      fallback.id = canvas.id;
      canvas.replaceWith(fallback);
      canvas = fallback;
      gl = null;
      width = height = 0;
    }
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;
    const ribbons = ['#5faeff', '#ae8cff', '#ffba99'].map((tone, i) => {
      const map = document.createElement('canvas');
      map.width = 700;
      map.height = 1;
      const brush = map.getContext('2d');
      const g = brush.createLinearGradient(0, 0, 700, 0);
      for (const [pos, color] of [
        [0, tone + '00'],
        [0.31, tone + '0c'],
        [0.39, tone + '40'],
        [0.402, tone + '13'],
        [0.467, tone + '34'],
        [0.494, tone + '96'],
        [0.498, '#deecffc0'],
        [0.502, tone + '81'],
        [0.51, tone + '51'],
        [0.575, tone + '30'],
        [0.582, tone + '66'],
        [0.6, tone + '2e'],
        [0.78, tone + '0b'],
        [1, tone + '00'],
      ])
        g.addColorStop(pos, color);
      brush.fillStyle = g;
      brush.fillRect(0, 0, 700, 1);
      for (let n = 0; n < 33; n++) {
        brush.fillStyle = tone + '16';
        brush.fillRect(360 + n * (2 + n * 0.125), 0, 1, 1);
      }
      return map;
    });
    drawSurface = (d) => {
      const base = ctx.createLinearGradient(0, 0, width, 0);
      ['#122445', '#101931', '#060b18', '#161936', '#221b37'].forEach((c, i) => base.addColorStop(i * 0.25, c));
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, width, height);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const sign = i === 1 ? -1 : 1;
        const phase = i * 2.6;
        const t = d.time * (1 - 0.12 * i);
        const band = ribbons[i];
        for (let j = 0; j < height; j += 2) {
          const y = worldTop + (j / height) * worldSpan;
          const h = y * 3.72 + phase + 0.31 * t;
          const x = 0.124 + 0.158 * Math.sin(h) + 0.059 * Math.sin(5.3 * y + phase - 0.24 * t) + 0.02 * (d.x - 0.5);
          const w = 0.46 + 0.25 * Math.cos(h * 0.57 - 0.33 * t) + 0.045 * d.swell;
          ctx.globalAlpha = (i === 2 ? 0.25 : 0.47) + 0.17 * Math.cos(h * 1.5) + 0.14 * d.attack;
          ctx.drawImage(band, ((sign === 1 ? x : 1 - x) - w * 0.5) * width, j, w * width, 2);
        }
      }
      ctx.restore();
    };
    section.dataset.renderer = 'canvas2d';
  }
  if (gl) {
    try {
      setupGL();
    } catch (error) {
      console.warn(error);
      setupCanvas();
    }
  } else setupCanvas();
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    setupCanvas();
  });
  function draw(frame) {
    if (!drawSurface) return;
    const rect = section.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const limit = gl ? (navigator.hardwareConcurrency <= 4 ? 1040 : 1512) : 820;
    const ratio = Math.min(1.25, devicePixelRatio || 1, limit / rect.width, (limit * 0.8) / rect.height);
    const w = Math.round(rect.width * ratio),
      h = Math.round(rect.height * ratio);
    if (w !== width || h !== height) {
      width = canvas.width = w;
      height = canvas.height = h;
    }
    if (continuation) {
      const origin = document.getElementById('refraction');
      const reference = referenceSection.getBoundingClientRect();
      const anchor = origin.getBoundingClientRect(),
        pane = canvas.getBoundingClientRect();
      if (!anchor.height || !reference.height) return;
      // Both CSS surfaces overscan their sections. Measure the visible crop so
      // their shared scan line stays registered even at different section heights.
      worldTop = (pane.top - anchor.top) / anchor.height;
      worldSpan = pane.height / anchor.height;
    }
    drawSurface(frame);
    section.classList.add('live-surface');
  }
  return { draw };
}
