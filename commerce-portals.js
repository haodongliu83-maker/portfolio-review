(() => {
  const stage = document.querySelector('.commerce-portals');
  const links = stage && [...stage.querySelectorAll('a[data-market]')];
  if (!links || links.length !== 2) return;

  const gates = links.map(link => ({
    link, art: link.querySelector('.portal-art'), emphasis: 0, selected: false,
    variant: link.dataset.market === 'crossborder', image: null, texture: null, viewport: null,
    pointer: null, lightX: 0, lightY: -1, targetX: 0, targetY: -1,
    ignition: null, surge: 0, arrival: 0
  }));
  if (gates.some(gate => !gate.art)) return;
  // This narrow highlight is independent of the WebGL surface. It also
  // keeps a moving edge on the fallback while a phone finishes scrolling.
  function fitPhoneRims() {
    if (!handheldView.matches) return;
    for (const {art} of gates) {
      if (art.firstElementChild) continue;
      const glint = document.createElement('span');
      glint.className = 'portal-orbit';
      art.append(glint);
    }
  }
  fitPhoneRims();
  handheldView.addEventListener('change',fitPhoneRims);
  const motion = matchMedia('(prefers-reduced-motion:no-preference)');
  const modestGPU = navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
  if (!handheldView.matches) stage.classList.add('portal-near');
  const canvas = document.createElement('canvas');
  canvas.className = 'portal-flow';
  canvas.setAttribute('aria-hidden', 'true');
  let gl, program, buffer, uniforms, visible = false, loading = false, failed = false;
  let frame = 0, previous = 0, time = 0;
  let renderQuality = 1, sampleTime = 0, sampleFrames = 0;
  let smoke, smokeRequested = false;
  let revealTime = null, departing = false;
  // Separate the visible reveal from the wider loading/feather margin. A deep
  // link should get the same entrance once the loading screen has cleared.
  function reveal(force = false) {
    if (revealTime !== null || document.hidden || phoneDialogOpen() || document.documentElement.hasAttribute('data-portfolio-loading')) return;
    const box = stage.getBoundingClientRect();
    if (!force && (!box.height || Math.min(innerHeight,box.bottom)-Math.max(0,box.top) < Math.min(innerHeight,box.height)*.21)) return;
    revealTime = motion.matches ? performance.now() : -Infinity;
    entrance.disconnect();
    stage.classList.remove('portal-waiting');
    if (motion.matches && !handheldView.matches) {
      stage.classList.add('portal-arriving');
      setTimeout(()=>stage.classList.remove('portal-arriving'),1350);
    }
    sync();
  }
  const entrance = new IntersectionObserver(()=>reveal(),{threshold:[0,.22,.4]});
  if (!handheldView.matches) stage.classList.add('portal-waiting');
  entrance.observe(stage);
  window.addEventListener('portfolio:enter',()=>reveal(),{once:true});
  // Keep the active WebGL surface alive through the lateral page hand-off.
  // Cloning a canvas yields a blank frame and would swap in the fallback art.
  stage.addEventListener('portal:depart',({detail:outgoing})=>{
    if (!stage.classList.contains('portal-live')) return;
    departing = true;
    outgoing.classList.add('portal-live');
    outgoing.classList.remove('portal-arriving');
    outgoing.append(canvas);
  });
  stage.addEventListener('portal:release',()=>{
    if (!departing) return;
    departing = false;
    stage.append(canvas);
    sync();
  });
  // Decode on approach, then build a complete frame during a quiet moment
  // on the preceding page. Crossing the fold only resumes the existing clock.
  let nearby=false, primed=false, decoded, build, idle=0, settleTimer=0;
  let silk, decodedSilk, reliefTime=null, retryTimer=0, retries=0;
  function weaveMap() {
    if (!silk) {
      // The profile owns retries on this same image. A stalled download
      // must never block either portal or restart the shared clock.
      const link=document.getElementById('phone-profile');
      silk=link ? (link.art ||= new Image()) : new Image();
      const ready=()=>{decodedSilk=silk};
      const decode=()=>silk.decode().then(ready,()=>{if (silk.naturalWidth) ready()});
      if (!silk.src) silk.src='assets/overview-inflow-weave.webp';
      if (silk.complete && silk.naturalWidth) decode();
      else silk.addEventListener('load',decode,{once:true});
    }
    return silk;
  }
  function plate(gate) {
    // The other gate may fail while this one is still downloading. Retry
    // just the missing relief, even in a WebView caching the failed URL.
    if (gate.image || gate.pending) return gate.pending;
    const url='assets/2d/portal-ring-'+gate.link.dataset.market+'.webp';
    const saved=!gate.errors && document.getElementById('folio-load')?.stills?.get(url);
    const image=saved && (!saved.complete || saved.naturalWidth) ? saved : new Image();
    image.decoding='async';
    if (handheldView.matches) image.fetchPriority='high';
    if (!image.src) image.src=gate.errors ? url+'?retry='+gate.errors : url;
    gate.pending=image.decode().then(()=>{ gate.image=image; },error=>{
      gate.pending=null;
      gate.errors=(gate.errors||0)+1;
      throw error;
    });
    return gate.pending;
  }
  function materials() {
    return decoded ||= Promise.all(gates.map(plate));
  }
  function releaseQueue() {
    // This signal also changes the catalogue font. Keep its layout pass
    // out of the drag and the two original texture uploads.
    if (busy()) { setTimeout(releaseQueue,150); return; }
    window.dispatchEvent(new Event('portfolio:portals-ready'));
  }
  function prepareRelief() {
    if (decoded || retryTimer || !handheldView.matches || !motion.matches || failed) return;
    materials().then(()=>{
      if (visible && !stage.classList.contains('portal-detailed')) setTimeout(releaseQueue,520);
      else releaseQueue();
    },()=>{
      decoded=null;
      if (++retries<=2) retryTimer=setTimeout(()=>{
        retryTimer=0;
        if (eligible()) prepareRelief();
      },700*retries);
    });
  }
  window.addEventListener('online',()=>{if (eligible()) prepareRelief()});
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
    gate.link.addEventListener('portal:ignite',()=>{
      reveal(true);
      stage.classList.remove('portal-arriving');
      revealTime = -Infinity;
      gate.ignition = performance.now();
    });
    gate.link.addEventListener('portal:cancel',()=>{ gate.ignition = null; });
  }

  // Both pieces have the same lighting rig; the glass changes which wavelengths
  // travel through their facets. These swatches also colour the Canvas smoke.
  const glass = [
    { shadow:[57,54,91], body:[105,86,185], upperLeft:[100,181,216],
      lowerRight:[185,104,157], upperRight:[238,193,140] },
    { shadow:[46,58,69], body:[195,157,106], upperLeft:[221,153,123],
      lowerRight:[81,172,158], upperRight:[116,167,220] }
  ];
  const rgb = value => 'vec3('+value.map(v=>(v/255).toFixed(4)).join(',')+')';
  const reflection = key => 'mix('+rgb(glass[0][key])+','+rgb(glass[1][key])+',variant)';
  const mineralShader = `
    vec3 mineralReflection(vec2 d,float variant) {
      vec3 tone=mix(${reflection('shadow')},${reflection('body')},smoothstep(-.84,.32,d.y));
      tone=mix(tone,${reflection('upperLeft')},smoothstep(.02,.93,dot(d,vec2(-.82,-.5))));
      tone=mix(tone,${reflection('lowerRight')},smoothstep(.22,.94,dot(d,vec2(.83,.46))));
      return mix(tone,${reflection('upperRight')},.90*smoothstep(.80,.985,dot(d,vec2(.85,-.53))));
    }`;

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
    uniform sampler2D plate, currents, silk;
    uniform float phase, variant, emphasis, arrival, surge, handheld, relief, woven;
    uniform vec2 lightDirection;
    uniform vec4 refrain;
    const float tau = 6.2831853;
    ${mineralShader}
    void main() {
      vec2 local = (uv-.5)/.44;
      float side = 1.-2.*variant;
      vec2 axis = vec2(side*local.x,local.y);
      vec2 p = local;
      float push = smoothstep(.0,.75,surge)*(1.-smoothstep(.75,1.,surge));
      float heat = smoothstep(0.,.34,surge)*(1.-smoothstep(.55,1.,surge));
      p *= 1. + .115*(1.-arrival) - .24*push;
      float radius = length(p);
      if (radius > 1.13 || (handheld>.5 && radius<.30)) discard;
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
      vec2 front = texture2D(currents,surface+wake*.23+vec2(variant*.31,4.*turn)).rg;
      vec2 back = texture2D(currents,p*vec2(.22,.30)-vec2(.26*z,.11*z)+vec2(-turn,-2.*turn)+wake*.12).gb;
      float bend = (.042+.016*emphasis)*(front.x-.5)+.012*(back.x-.5);
      float tongues = (front.y-.5)*.36+(back.x-.5)*.28;
      vec2 q = p*.44+.5 + radial*(bend-.012*focus+heat*tongues) + tangent*(front.y-.5)*(.032+.025*focus+.13*heat);
      // Advect the material in overlapping passes. The invisible pass resets on every fold.
      float travel = fract(8.*turn);
      float blend = .5-.5*cos(tau*travel);
      vec2 lift = vec2(-p.x*p.y*.056,-.020-.044*abs(p.x)) + tangent*(wake.y*.075);
      vec3 skin = mix(texture2D(plate,q-lift*(fract(travel+.5)-.5)).rgb,
                      texture2D(plate,q-lift*(travel-.5)).rgb,blend);
      // On a cold scroll, the profile's live ribbons and the two original
      // current fields already exist. Grow the lip in that same field
      // until both reliefs can dissolve in, without restarting the clock.
      if (relief<1.) {
        float lip=radius-.976-.052*(front.y-.5)-.024*(back.x-.5);
        float u=atan(radial.y,radial.x)/tau;
        float v=.5+lip*1.75+(front.x-.5)*.37+.15*wake.y;
        // Bound the mip bias at the angular wrap so atan's discontinuity
        // cannot draw a dark radial line through the illuminated rim.
        vec3 lace=texture2D(silk,vec2(4.*u-turn*2.+.12*back.x,v),-9.).rgb;
        vec3 wisp=texture2D(silk,vec2(2.*u+.46+turn*2.+lip*.36,.95-v+.3*wake.x),-9.).rgb;
        float thread=exp(-lip*lip*1550.);
        float fold=lip+.065+.086*(wake.x+front.y-.5);
        float veil=exp(-fold*fold*26.)*(.3+.57*front.x);
        float curl=abs(fold+.11*(back.y-front.x)+.13*wake.y);
        float billow=abs(fold+.11+.29*(front.y-.5)+.21*(back.y-.5));
        vec3 filaments=vec3(.08+.43*exp(-curl*43.)+.18*front.y+.39*exp(-billow*26.));
        skin=mix(vec3(.32*thread+.12*exp(-lip*lip*190.))+
          (mix(filaments,lace*1.26+wisp*.94,woven)+vec3(.17))*veil,skin,relief);
      }
      float peak = max(skin.r,max(skin.g,skin.b));
      vec3 facet = mineralReflection(radial,variant);
      float detail=.80*peak+.20*dot(skin,vec3(.3333));
      float glimmer=smoothstep(.44,.94,min(skin.r,min(skin.g,skin.b)));
      vec3 material=mix(facet,vec3(.99,.97,.96),.035+.43*glimmer)*detail;
      material *= .87+.13*smoothstep(.10,.78,detail);
      float ridge = 1.-smoothstep(.014,.105,abs(front.x-.49-.12*(front.y-.5)));
      float pocket = smoothstep(.43,.69,front.y);
      float dome = (1.-smoothstep(.94,1.04,radius))*smoothstep(.22,.82,radius);
      float flame = ridge*ridge*pocket*dome;
      float rear = smoothstep(.40,.78,back.x)*smoothstep(.34,.72,back.y)*dome;
      float rimDist = (radius-.99-(wake.x*.024));
      float corona = exp(-rimDist*rimDist*420.)*(.24+.76*back.x);
      float glint = smoothstep(.42,.72,front.x)*smoothstep(.32,.72,back.y);
      vec3 colour = material*(.81+.47*front.y+.46*glint+.19*emphasis)
        + mix(facet*.78,facet,back.x)*(.095*rear+.19*corona)
        + mix(facet,vec3(.97,.95,1.),front.y*.29)*flame*(.46+.23*emphasis);
      // Grazing light rides over the moving shell on the side closest to the pointer.
      float lip = radius-1.024-.018*(front.y-.5);
      float outerGlow = exp(-lip*lip*340.)*(.61+.55*glint);
      vec3 highlight=mix(facet,vec3(.98,.97,1.),.34);
      colour *= 1.-.11*emphasis+.55*focus;
      colour += highlight*focus*(outerGlow+.55*flame+.18*peak);
      // The two rims answer one another. Preserve the label and the hover highlight.
      vec2 lead=vec2(refrain.x*(2.*variant-1.),refrain.y);
      float sweep=pow(max(0.,dot(radial,lead)),18.)*refrain.z;
      float echo=pow(max(0.,dot(radial,vec2(lead.x,-lead.y))),32.)*refrain.w;
      colour+=highlight*(sweep+echo)*(.57*outerGlow+.37*corona+.22*flame)*(1.-.7*emphasis);
      if (handheld>.5) {
        // Keep a continuous strand across dark folds in the source texture.
        // Both returns come from the same flow field, with no extra lookups.
        float curl=(front.y-.5)*.055+(back.x-.5)*.028;
        float edge=1.-smoothstep(.001,.014,abs(radius-.991-curl));
        float inner=1.-smoothstep(.001,.021,abs(radius-.935+curl*1.75));
        vec3 crystal=mix(facet,vec3(.99,.98,1.),.12+.30*glint);
        colour+=crystal*(edge*(.24+.25*back.y)+inner*glint*.32);
        colour+=facet*outerGlow*(.04+.075*glint);
        // Compress the peak uniformly so a bright fold keeps its mineral
        // colour instead of clipping the three channels independently.
        float crest=max(0.,max(colour.r,max(colour.g,colour.b))-.76);
        colour/=1.+.44*crest;
        colour*=smoothstep(.30,.68,radius);
      }
      // Sweep the light along the original smoke, then leave the idle ring untouched.
      float angle = dot(axis,vec2(.84,-.54))+.15*(front.y-.5);
      float fire = 1.-smoothstep(.0,.32,abs(angle - (1.5-3.*arrival)));
      float unfolding = smoothstep(.05,.46,arrival+.30*angle-.13);
      colour += highlight*(.49*fire+.28*heat)*(.45*corona+flame+.29*peak);
      colour *= smoothstep(.0,.43,arrival+.10*angle)*(.5+.5*unfolding);
      // Feather the expanding smoke at the edge of the viewport only during a burst.
      if (surge > 0.) {
        float edge = max(abs(local.x),abs(local.y));
        vec3 hot = max(colour-.58,vec3(0.));
        colour -= heat*(hot-hot/(1.+hot*2.45));
        colour *= 1.-smoothstep(1.01,1.13,edge);
      }
      float alpha = clamp(max(colour.r,max(colour.g,colour.b)),0.,1.);
      gl_FragColor = vec4(colour,alpha);
    }`;

  // A sheet of the overview's woven smoke is sampled along each spiral.
  // Working in radii lets off-screen tributaries meet the actual lip at any size.
  function smokeRibbons() {
    // Contact angle, clockwise sweep, starting radius, half-width, density.
    const inlets = [
      [.21,1.31,1.90,.245,.98], [.96,.82,1.67,.067,.60],
      [1.74,1.49,2.12,.305,.93], [2.61,.92,1.77,.083,.67],
      [3.43,1.16,2.26,.225,.89], [4.22,1.38,1.80,.068,.58],
      [4.72,.82,2.05,.265,.96], [5.72,1.15,1.72,.085,.64],
      [.66,.74,1.54,.205,.86], [2.22,1.05,1.97,.240,.81],
      [3.87,.82,1.73,.215,.83], [5.30,1.16,1.87,.255,.87]
    ];
    const ribbons = [];
    inlets.forEach(([angle,sweep,reach,width,density], i) => {
      const broad = width >= .2;
      function add(depth, side, rim = false) {
        const count = [24,18,14][depth];
        const start = depth ? .015 + .04 * (i % 4) : 0;
        const join = depth ? .58 + .065 * ((i + depth) % 5) : 1;
        function point(u) {
          const s = start + (join - start) * u, tail = 1 - s;
          // Branch displacement vanishes with zero slope at the junction.
          const branch = side * (1-u)**2;
          const a = rim ? angle + u * (1.08 + .11*(i%4)) :
            angle - sweep * (1 - (.66*s + .34*s*s)) +
            .048*Math.sin(Math.PI*s)*Math.sin(7*s+i) + branch*(.14+.36*u);
          const radius = rim ? 1.003 + .072*(1-u)**2 :
            .998 + (reach-1)*(.12*tail + .88*tail**1.72) + .18*branch;
          return [Math.cos(a)*radius, Math.sin(a)*radius];
        }
        const points = Array.from({length:count+1},(_,j) => point(j/count));
        const stations = points.map(([x,y],j) => {
          const a=points[Math.max(0,j-1)], b=points[Math.min(count,j+1)];
          const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
          const u=j/count;
          const body = rim ? .65*Math.sin(Math.PI*u)**.7 :
            broad && depth === 0 ? .64+.46*Math.sin(Math.PI*u)-.18*u**3 :
            (.49+.55*Math.sin(Math.PI*u)) * (1-.48*u**3);
          return { x,y,u, dx:(b[0]-a[0])/length,dy:(b[1]-a[1])/length,
            width:(depth ? Math.min(width,.14) : width) * [1,.48,.22][depth] * body,
            halfLength:length*(j===0 || j===count ? .96 : .55),
            alpha:Math.min(1, (j+.25)/2, (count-j+.25)/(depth ? 3 : 1.6)) };
        });
        ribbons.push({ stations, rim, seed:i*.79+depth*.31, gain:density*[1,.62,.40][depth] });
      }
      add(0,0);
      add(1,i%2 ? -1 : 1);
      if (broad) { add(2,i%2 ? 1 : -1); add(0,0,true); }
    });
    return ribbons;
  }

  function smokeAtlas(material) {
    const tileWidth=72,tileHeight=80,columns=12,tiles=96;
    const sheet=document.createElement('canvas');
    sheet.width=material.width*3; sheet.height=material.height;
    const brush=sheet.getContext('2d');
    for (let i=0;i<3;i++) {
      brush.setTransform(i===1 ? -1 : 1,0,0,1,(i+Number(i===1))*material.width,0);
      brush.drawImage(material,0,0);
    }
    const atlas=document.createElement('canvas');
    atlas.width=tileWidth*columns; atlas.height=tileHeight*(tiles/columns);
    const ink=atlas.getContext('2d',{willReadFrequently:true});
    for (let i=0;i<tiles;i++) {
      const span=material.width*.155;
      const left=material.width*(.5+2*i/tiles)-span/2;
      ink.drawImage(sheet,left,0,span,sheet.height,(i%columns)*tileWidth,Math.floor(i/columns)*tileHeight,tileWidth,tileHeight);
    }
    const pixels=ink.getImageData(0,0,atlas.width,atlas.height),data=pixels.data;
    const falloff=Array.from({length:tileWidth},(_,x)=>Math.sin(Math.PI*(x+.5)/tileWidth)**2);
    for (let i=0;i<data.length;i+=4) {
      const l=(.31*data[i]+.48*data[i+1]+.21*data[i+2])/255;
      data[i]=data[i+1]=data[i+2]=255;
      data[i+3]=255*Math.min(1,l*1.46)*(.84+.16*Math.min(1,l/.78))*falloff[(i/4)%tileWidth];
    }
    ink.putImageData(pixels,0,0);
    return { atlas,tiles,columns,tileWidth,tileHeight };
  }

  function smokeWash(brush,position,variant) {
    const wash=brush.createConicGradient(0,position.x,position.y);
    const palette=glass[variant];
    function smooth(a,b,x) {
      const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
      return t*t*(3-2*t);
    }
    for (let i=0;i<=64;i++) {
      const a=i*Math.PI/32,x=Math.cos(a),y=Math.sin(a);
      const tone=palette.shadow.slice();
      function mix(colour,amount) {
        for (let c=0;c<3;c++) tone[c]+=(colour[c]-tone[c])*amount;
      }
      mix(palette.body,smooth(-.84,.32,y));
      mix(palette.upperLeft,smooth(.02,.93,-.82*x-.5*y));
      mix(palette.lowerRight,smooth(.22,.94,.83*x+.46*y));
      mix(palette.upperRight,.90*smooth(.80,.985,.85*x-.53*y));
      mix([249,245,240],.12);
      wash.addColorStop(i/64,'rgb('+tone.map(Math.round).join(',')+')');
    }
    return wash;
  }

  // Probe completion on a later idle frame on browsers that can link
  // asynchronously. LINK_STATUS alone blocks on the graphics driver.
  function* linked(shader) {
    if (!handheldView.matches) return;
    const parallel=gl.getExtension('KHR_parallel_shader_compile');
    do { yield; } while (parallel && !gl.isContextLost() && !gl.getProgramParameter(shader,parallel.COMPLETION_STATUS_KHR));
  }
  function* smokeMesh(ribbons,material) {
    const vs=compile(gl.VERTEX_SHADER,`
      attribute vec4 station, edge;
      attribute vec3 dye;
      uniform vec4 gate;
      uniform float clock;
      uniform vec2 burst;
      uniform lowp float variant;
      varying vec4 ribbon;
      varying vec2 world;
      void main() {
        float seed=dye.y, u=station.z;
        if (burst.y<0.) {
          // Small split prisms ride the pressure front. Their two faces catch
          // the light at different angles as they turn towards the camera.
          float life=clamp((burst.x-.19*station.w)*1.34,0.,1.);
          float a=seed+.23*life*(1.-station.w);
          vec2 ray=vec2(cos(a),sin(a));
          float r=.59+.22*station.z+life*(1.73-.69*life)*(.47+station.z);
          float roll=sin(11.*life+seed*4.);
          vec2 shard=station.xy*vec2(1.+1.9*life,.62+.38*roll)*dye.z;
          world=ray*(r+shard.x)+vec2(-ray.y,ray.x)*(shard.y+.25*shard.x);
          gl_Position=vec4(gate.xy+world*gate.zw,0.,1.);
          ribbon=vec4(station.xy,roll,sin(life*3.14159265));
          return;
        }
        float turn=variant*1.18+mix(.034*sin(clock*.19+seed),clock*(.078+.007*seed),station.w);
        float cs=cos(turn),sn=sin(turn);
        float sway=.019*sin(8.*u-clock*.38+seed)*sin(3.14159*u);
        vec2 p=station.xy+edge.xy+vec2(-edge.w,edge.z)*sway;
        world=vec2(cs*p.x-sn*p.y,sn*p.x+cs*p.y);
        // The flow fans out from inside the lip in ribbons of different
        // lengths. A second counter-current curls back through the plume.
        if (burst.y>0.) {
          float energy = (.79+.21*sin(seed*7.2))*burst.x;
          float bearing = seed*2.62+variant+.66*burst.y+(.85-u)*(.85-1.25*energy);
          vec2 ray = vec2(cos(bearing),sin(bearing));
          float span = (.19+1.41*energy)*(.78+.43*sin(seed*3.));
          float r = .61+.32*energy + span*(1.-u)+.055*sin(seed+6.*u-burst.x*5.);
          float width = dot(edge.xy,vec2(-edge.w,edge.z));
          world=ray*r+vec2(-ray.y,ray.x)*width*(.48+1.24*energy);
        }
        gl_Position=vec4(gate.xy+world*gate.zw,0.,1.);
        ribbon=vec4(u,dye);
      }`);
    const fs=compile(gl.FRAGMENT_SHADER,`
      #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
      #else
      precision mediump float;
      #endif
      uniform sampler2D weave, currents;
      uniform vec3 other;
      uniform float yarnTime, woven;
      uniform vec3 pulse; // entrance, plume brightness (negative for sparks), rim expansion
      uniform lowp float variant;
      varying vec4 ribbon;
      varying vec2 world;
      ${mineralShader}
      void main() {
        float u=ribbon.x,v=ribbon.y,seed=ribbon.z;
        if (pulse.y<0.) {
          float gleam = .5+.5*sign(v)*seed;
          float opacity = ribbon.w*(.27+gleam)*smoothstep(.81,1.12,length(world-other.xy)/other.z);
          vec3 tint = mineralReflection(normalize(world),variant);
          gl_FragColor=vec4(mix(tint,vec3(1.),gleam*.8)*opacity,opacity);
          return;
        }
        float along=u*(1.28-.28*u)*(.88+.15*cos(seed))-yarnTime*(.092+.012*sin(seed))+seed;
        float fold=.026*sin(8.*u-yarnTime*.57+seed)*sin(3.14159*v);
        vec3 silk=texture2D(weave,vec2(along,clamp(v+fold,0.,1.))).rgb;
        float density=dot(silk,vec3(.31,.48,.21));
        // Keep the very same ribbons moving if the shared sheet is late.
        // Advect thin folds in material space, then only dissolve the ink.
        if(woven<1.) {
          vec2 eddy=texture2D(currents,vec2(along*.48,v*.53+seed)).rg-.5;
          vec2 fiber=texture2D(currents,vec2(along*1.12,v*1.43)+eddy.yx*.22).gb-.5;
          float d=v-.5+fold+.63*eddy.x+.23*fiber.y;
          float mist=.046+.24*exp(-d*d*36.)+.32*exp(-abs(d+.29*eddy.y)*62.);
          mist*=smoothstep(0.,.24,min(v,1.-v))*(.88+.81*fiber.x);
          density=mix(mist,density,woven);
        }
        float crest=smoothstep(.14,.78,density);
        vec3 tone=mix(mineralReflection(normalize(world),variant),vec3(.977,.961,.941),.16-.08*crest);
        float breathe=.93+.12*sin(5.*u-yarnTime*.49+seed);
        // Match the growing rim until the interior and exterior flows meet.
        float join = smoothstep(.45,1.,pulse.x)*(1.-pulse.z);
        float aperture=smoothstep(mix(.72,.984,join),mix(.97,1.001,join),length(world));
        float otherLip=smoothstep(.985,1.21,length(world-other.xy)/other.z);
        float alpha=density*ribbon.w*breathe*aperture*otherLip*(.84+.16*crest);
        if(pulse.y>0.) {
          float plume = smoothstep(.0,.32,u)*smoothstep(.0,.18,1.-u);
          alpha *= (.78+1.13*crest)*pulse.y*plume;
          tone = mix(tone,vec3(.98,.95,1.),crest*.33);
        } else {
          alpha *= 1.48*smoothstep(.0,.58,pulse.x);
        }
        gl_FragColor=vec4(tone*alpha,alpha);
      }`);
    const mesh=gl.createProgram();
    gl.attachShader(mesh,vs);gl.attachShader(mesh,fs);
    ['station','edge','dye'].forEach((name,i)=>gl.bindAttribLocation(mesh,i,name));
    gl.linkProgram(mesh);
    gl.deleteShader(vs);gl.deleteShader(fs);
    yield* linked(mesh);
    if (!gl.getProgramParameter(mesh,gl.LINK_STATUS)) {
      gl.deleteProgram(mesh);
      return null;
    }
    const values=[],indices=[];
    for (const {stations,seed,gain,rim} of ribbons) {
      stations.forEach((s,j)=>{
        const k=values.length/11;
        for(const side of [-1,1]) values.push(s.x,s.y,s.u,Number(rim),-s.dy*s.width*side,
          s.dx*s.width*side,s.dx,s.dy,(side+1)/2,seed,gain*s.alpha);
        if(j+1<stations.length) indices.push(k,k+1,k+2,k+2,k+1,k+3);
      });
    }
    const ribbonCount=indices.length;
    const corners=[[-1,0],[0,-.38],[.74,0],[0,.38]];
    for (let i=0;i<112;i++) {
      const k=values.length/11;
      const speed=(i*17%43)/43, delay=(i*23%57)/57;
      const scale=.006+.015*((i*19%59)/59)**3;
      for (const [x,y] of corners) values.push(x,y,speed,delay,0,0,0,0,0,i*2.39996,scale);
      indices.push(k,k+1,k+2,k+2,k+3,k);
    }
    const vertices=gl.createBuffer(),faces=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    gl.activeTexture(gl.TEXTURE2);
    const texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    let wovenAt=material!==silk || material===decodedSilk ? -1 : null;
    function uploadSilk() {
      uploadImage(material);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
    if (wovenAt!==null) uploadSilk();
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.activeTexture(gl.TEXTURE0);
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program,'silk'),2);
    const rimLight=gl.getUniformLocation(program,'woven');
    gl.uniform1f(rimLight,Number(wovenAt!==null));
    const params=Object.fromEntries(['gate','clock','yarnTime','variant','other','weave','burst','pulse','woven'].map(name=>[name,gl.getUniformLocation(mesh,name)]));
    gl.useProgram(mesh);gl.uniform1i(params.weave,2);
    gl.uniform1i(gl.getUniformLocation(mesh,'currents'),1);
    gl.uniform1f(params.woven,Number(wovenAt!==null));
    const shellPoint=gl.getAttribLocation(program,'point');
    gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.enableVertexAttribArray(shellPoint);gl.vertexAttribPointer(shellPoint,2,gl.FLOAT,false,0,0);
    return (positions,w,h,t,canUpload)=>{
      if (wovenAt===null && canUpload && material===decodedSilk) {
        gl.activeTexture(gl.TEXTURE2);
        uploadSilk();
        gl.activeTexture(gl.TEXTURE0);
        wovenAt=t;
      }
      if (wovenAt!==null && wovenAt>=0) {
        const u=Math.min(1,(t-wovenAt)/.38), light=u*u*(3-2*u);
        gl.uniform1f(rimLight,light);
        gl.useProgram(mesh);
        gl.uniform1f(params.woven,light);
        if (u===1) wovenAt=-1;
      }
      gl.useProgram(mesh);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);
      for (let i=0;i<3;i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,i===2 ? 3 : 4,gl.FLOAT,false,44,i*16);
      }
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
      positions.forEach(({x,y,radius},i)=>{
        const peer=positions[1-i];
        gl.uniform4f(params.gate,2*x/w-1,1-2*y/h,2*radius/w,-2*radius/h);
        gl.uniform3f(params.other,(peer.x-x)/radius,(peer.y-y)/radius,peer.radius/radius);
        gl.uniform1f(params.clock,t+i*2.8);gl.uniform1f(params.yarnTime,t+i*2.8);
        gl.uniform1f(params.variant,Number(gates[i].variant));
        const {arrival,surge} = gates[i];
        const power = Math.sin(Math.PI*surge);
        gl.uniform2f(params.burst,0,0);
        gl.uniform3f(params.pulse,arrival,0,power);
        gl.drawElements(gl.TRIANGLES,ribbonCount,gl.UNSIGNED_SHORT,0);
        if (surge > 0) {
          for (let jet=1;jet<=2;jet++) {
            gl.uniform2f(params.burst,1-(1-surge)**(3/jet),jet);
            gl.uniform3f(params.pulse,1,power,1);
            gl.uniform1f(params.yarnTime,t+jet*4-surge*5);
            gl.drawElements(gl.TRIANGLES,ribbonCount,gl.UNSIGNED_SHORT,0);
          }
          gl.uniform2f(params.burst,surge,-1);
          gl.uniform3f(params.pulse,1,-1,0);
          gl.drawElements(gl.TRIANGLES,indices.length-ribbonCount,gl.UNSIGNED_SHORT,ribbonCount*2);
        }
      });
      gl.disable(gl.BLEND);
      gl.disableVertexAttribArray(1);gl.disableVertexAttribArray(2);
      gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.enableVertexAttribArray(shellPoint);gl.vertexAttribPointer(shellPoint,2,gl.FLOAT,false,0,0);
    };
  }

  function makeSmoke(material) {
    const layer=document.createElement('canvas');
    // Phones draw the ribbons in the same pass as the rings. No second
    // full-screen backing store or DOM insertion is needed there.
    const phone=handheldView.matches;
    const output=phone ? null : layer.getContext('2d',{alpha:true});
    if (!phone) {
      if (!output) return null;
      layer.className='portal-smoke';
      layer.setAttribute('aria-hidden','true');
      stage.prepend(layer);
      layout.observe(layer);
    }
    const ribbons=smokeRibbons();
    let positions=[],lastPaint=-1,paintInterval=1/60,ink,mesh,strokes,brush,washes;
    function resize(area,rects) {
      const scale=Math.min(1,1480/area.width,Math.sqrt(1050000/(area.width*area.height)));
      const width=Math.round(area.width*scale), height=Math.round(area.height*scale);
      if (layer.width!==width) layer.width=width;
      if (layer.height!==height) layer.height=height;
      const sx=layer.width/area.width,sy=layer.height/area.height;
      positions=rects.map(r=>({x:(r.left-area.left+r.width/2)*sx,
        y:(r.top-area.top+r.height/2)*sy, radius:r.width*.44*sx}));
      washes=null;
      lastPaint=-1;
    }
    function* prime(){
      if (program && !failed && mesh===undefined) mesh=yield* smokeMesh(ribbons,material);
    }
    function draw(t,canUpload) {
      if (!positions.length) return;
      // Desktop does not yield, phones have already primed before draw.
      if (!handheldView.matches && mesh===undefined && program && !failed) prime().next();
      if (!output && !mesh) return;
      if (program && !failed && mesh) {
        layer.hidden=true;
        mesh(positions,layer.width,layer.height,t,canUpload);
        return;
      }
      layer.hidden=false;
      if (t-lastPaint+.001<paintInterval) return;
      lastPaint=t;
      if (!strokes) {
        strokes=document.createElement('canvas');
        brush=strokes.getContext('2d',{alpha:true});
        ink=smokeAtlas(material);
      }
      if (!washes) {
        strokes.width=layer.width;strokes.height=layer.height;
        washes=positions.map((p,i)=>smokeWash(brush,p,Number(gates[i].variant)));
      }
      const started=performance.now();
      output.clearRect(0,0,layer.width,layer.height);
      output.globalCompositeOperation='lighter';
      positions.forEach(({x,y,radius},g) => {
        const {atlas,tiles,columns,tileWidth,tileHeight}=ink, other=positions[1-g];
        const clock=t+g*2.8;
        brush.clearRect(0,0,layer.width,layer.height);
        // Build transmittance before applying the reflection. Summing the
        // white masks would clip the overlapping folds into a solid band.
        brush.globalCompositeOperation='source-over';
        brush.save();
        brush.beginPath();brush.rect(0,0,layer.width,layer.height);
        brush.moveTo(x+radius*.986,y);brush.arc(x,y,radius*.986,0,Math.PI*2);
        brush.moveTo(other.x+other.radius*.986,other.y);brush.arc(other.x,other.y,other.radius*.986,0,Math.PI*2);
        brush.clip('evenodd');
        for (const {stations,seed,gain,rim} of ribbons) {
          const rotation=g*1.18 + (rim ? clock*(.078+.007*seed) : .034*Math.sin(clock*.19+seed));
          const cs=Math.cos(rotation),sn=Math.sin(rotation);
          for (const s of stations) {
            const dx=cs*s.dx-sn*s.dy,dy=sn*s.dx+cs*s.dy;
            const sway=.019*Math.sin(8*s.u-clock*.38+seed)*Math.sin(Math.PI*s.u);
            const px=x+radius*(cs*s.x-sn*s.y-dy*sway), py=y+radius*(sn*s.x+cs*s.y+dx*sway);
            const length=radius*s.halfLength, width=radius*s.width;
            const margin=length+width;
            if (px < -margin || px > layer.width+margin || py < -margin || py > layer.height+margin) continue;
            const distance=Math.hypot(px-other.x,py-other.y)/other.radius;
            const opacity=gain*s.alpha*Math.min(1,Math.max(0,(distance-.99)*4.5));
            if (opacity<.012 || width<.3) continue;
            // Perturbations ride downstream along a stationary catchment. Mirrored
            // texture phases and overlapping stamps give it a seamless woven surface.
            const u=s.u*(1.28-.28*s.u)*(.88+.15*Math.cos(seed))-clock*(.092+.012*Math.sin(seed))+seed;
            const frame=((u%2+2)%2)*tiles/2, i=Math.floor(frame), w=frame-i;
            brush.setTransform(dx,dy,-dy,dx,px,py);
            for(let k=0;k<2;k++) {
              const idx=(i+k)%tiles;
              brush.globalAlpha=opacity*(k ? w : 1-w);
              brush.drawImage(atlas,(idx%columns)*tileWidth,Math.floor(idx/columns)*tileHeight,
                tileWidth,tileHeight,-length,-width,2*length,2*width);
            }
          }
        }
        brush.restore();
        brush.globalCompositeOperation='source-in';
        brush.fillStyle=washes[g];
        brush.fillRect(0,0,strokes.width,strokes.height);
        output.drawImage(strokes,0,0);
      });
      const cost=(performance.now()-started)/1000;
      paintInterval+=.12*(Math.max(1/60,Math.min(1/25,cost*2.7))-paintInterval);
    }
    return {layer,resize,draw,prime,resetMesh:()=>{mesh=undefined;}};
  }

  async function loadSmoke() {
    smokeRequested=true;
    const material=new Image();
    material.src='assets/overview-inflow-weave.webp';
    try {
      await material.decode();
      smoke=makeSmoke(material);
      resize();
      sync();
    } catch { /* The underlying portal shells remain fully interactive. */ }
  }

  // A small periodic noise tile supplies independent, smoothly interpolated currents.
  // Baking the octaves once keeps each display frame to a few texture lookups.
  function makeCurrentTexture() {
    const size = handheldView.matches ? 64 : 128;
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
        for (let octave=0;octave<grids.length;octave++) {
          const {count,grid}=grids[octave];
          const u = x*count/size, v = y*count/size;
          const ix = Math.floor(u), iy = Math.floor(v);
          const dx = u-ix, dy = v-iy;
          const sx = dx*dx*(3-2*dx), sy = dy*dy*(3-2*dy);
          const row=iy*count, next=((iy+1)%count)*count, right=(ix+1)%count;
          const upper=grid[(row+ix)*3+channel]*(1-sx)+grid[(row+right)*3+channel]*sx;
          const lower=grid[(next+ix)*3+channel]*(1-sx)+grid[(next+right)*3+channel]*sx;
          value += ((1-sy)*upper+sy*lower)/(1<<octave);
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
    if ((!program && !smoke) || (!visible && !(handheldView.matches && (nearby || preflight))) || departing) return;
    // Both surfaces can extend into the adjoining sections. The gate links stay
    // in the grid, so use the rendered canvas as the origin for both pipelines.
    let area = canvas.isConnected && canvas.getBoundingClientRect();
    if ((!area || !area.width || !area.height) && smoke) {
      if (!program || failed) smoke.layer.hidden = false;
      area = smoke.layer.getBoundingClientRect();
    }
    if (!area || !area.width || !area.height) return;
    const rects=gates.map(gate=>gate.art.getBoundingClientRect());
    smoke?.resize(area,rects);
    if (!program) return;
    const phone = handheldView.matches;
    const budget = phone ? (modestGPU ? 320000 : 520000) : 2100000;
    const density = phone ? (modestGPU ? 1.1 : 1.38) : 1.35;
    const scale = renderQuality*Math.min(devicePixelRatio || 1,density,2280/area.width,Math.sqrt(budget/(area.width*area.height)));
    const w = Math.round(area.width*scale), h = Math.round(area.height*scale);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gates.forEach((gate,index) => {
      const rect = rects[index];
      gate.viewport = [
        Math.round((rect.left-area.left)*w/area.width), Math.round((area.bottom-rect.bottom)*h/area.height),
        Math.round(rect.width*w/area.width), Math.round(rect.height*h/area.height)
      ];
    });
  }
  // Keep the browser's native four-channel path for the original mobile
  // images, including those that finish after the first visible frame.
  function uploadImage(image) {
    const format=handheldView.matches ? gl.RGBA : gl.RGB;
    gl.texImage2D(gl.TEXTURE_2D,0,format,format,gl.UNSIGNED_BYTE,image);
  }
  function draw(now, prime=false) {
    if (!prime) frame = requestAnimationFrame(draw);
    const moving = movingOnPhone(now) || (handheldView.matches && assistedPageY!==null);
    // During a swipe both chapters may be drawing. Keep the flow advancing
    // even on QQ, using the same simulation time as the settled animation.
    const shared = moving || modestGPU || qqPhone();
    const interval = phoneRefresh.interval(shared ? 30 : 13.5, shared ? 2 : 1);
    if (handheldView.matches && previous && now-previous < interval && !gates.some(g=>g.ignition !== null)) return;
    for (const gate of gates) {
      // A phone reveals the artwork by scrolling, without a second expansion.
      gate.arrival = handheldView.matches ? 1 : revealTime === null ? 0 :
        Math.max(0,Math.min(1,(now-revealTime-(gate.variant?115:0))/1010));
      gate.surge = gate.ignition === null ? 0 : Math.max(0,Math.min(1,(now-gate.ignition)/690));
      if (gate.surge >= 1) { gate.ignition = null; gate.surge = 0; }
    }
    const delta = previous ? Math.min((now-previous)/1000,.1) : 0;
    time += delta; previous = now;
    if (!program || failed) { smoke?.draw(time); return; }
    // Favour fluid motion on integrated GPUs. Only the artwork resolution changes.
    if (!moving) { sampleTime += delta; sampleFrames++; }
    if (sampleTime >= 1.5) {
      if (sampleFrames/sampleTime < (handheldView.matches ? 24 : 49) && renderQuality > .64) {
        renderQuality = Math.max(.64,renderQuality*.83); resize();
      }
      sampleTime = 0; sampleFrames = 0;
    }
    // Upload at most one late texture per refresh. Neither gate changes
    // material until the other side is ready, including after a reversal.
    let canUpload=!moving;
    if (reliefTime===null && canUpload) {
      const next=gates.find(g=>g.image && !g.mapped);
      if (next) {
        gl.bindTexture(gl.TEXTURE_2D,next.texture);
        uploadImage(next.image);
        next.mapped=true;
        canUpload=false;
      }
      if (gates.every(g=>g.mapped)) reliefTime=primed ? time : -1;
    }
    const blend=reliefTime===null?0:Math.min(1,(time-reliefTime)/.38);
    gl.uniform1f(uniforms.relief,blend*blend*(3-2*blend));
    gl.clear(gl.COLOR_BUFFER_BIT);
    const song=portfolioSoundtrack.read();
    gl.uniform1f(uniforms.handheld,Number(handheldView.matches));
    if (handheldView.matches && song.chorus<.06) {
      const theta=time*.98;
      gl.uniform4f(uniforms.refrain,Math.cos(theta),Math.sin(theta),.52+.14*Math.sin(time*1.7),.30);
    } else {
      gl.uniform4f(uniforms.refrain,song.relay,song.travel,song.chorus*(.55+.39*song.voice),song.finale*.55);
    }
    // Stacked portals can overlap on short screens. Composite their transparent
    // edges so the second viewport cannot punch a hole in the first plume.
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    for (const gate of gates) {
      if (!gate.viewport) continue;
      const variant = gate.variant;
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
      const duration = variant ? 18 : 21;
      gl.viewport(...gate.viewport);
      gl.bindTexture(gl.TEXTURE_2D,gate.texture);
      gl.uniform1f(uniforms.phase,((time/duration+(variant ? .28 : 0))%1)*Math.PI*2);
      gl.uniform1f(uniforms.variant,variant ? 1 : 0);
      gl.uniform1f(uniforms.arrival,gate.arrival);
      gl.uniform1f(uniforms.surge,gate.surge);
      gl.uniform1f(uniforms.emphasis,gate.emphasis);
      gl.uniform2f(uniforms.lightDirection,gate.lightX,gate.lightY);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    gl.disable(gl.BLEND);
    smoke?.draw(time,canUpload);
    if (!stage.classList.contains('portal-live')) {
      stage.classList.add('portal-live');
      stage.classList.remove('portal-poster');
    }
    if (blend===1 && !stage.classList.contains('portal-detailed')) stage.classList.add('portal-detailed');
    if (handheldView.matches) primed=true;
    if (prime) previous=0;
  }

  // Each yield is a safe point between complete GPU operations. Never expose
  // a half-uploaded pair of rings, or compile the smoke on the gesture frame.
  function* setup(weave) {
    if (!gl) gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false});
    if (!gl) throw Error('WebGL unavailable');
    if (!canvas.isConnected) stage.append(canvas);
    yield;
    const vs = compile(gl.VERTEX_SHADER,vertex), fs = compile(gl.FRAGMENT_SHADER,fragment);
    program = gl.createProgram();
    gl.attachShader(program,vs); gl.attachShader(program,fs); gl.linkProgram(program);
    gl.deleteShader(vs); gl.deleteShader(fs);
    yield* linked(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Portal flow unavailable');
    gl.useProgram(program);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program,'point');
    gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
    uniforms = Object.fromEntries(['phase','variant','emphasis','lightDirection','refrain','arrival','surge','handheld','relief'].map(name => [name,gl.getUniformLocation(program,name)]));
    gl.uniform1i(gl.getUniformLocation(program,'plate'),0);
    gl.uniform1i(gl.getUniformLocation(program,'currents'),1);
    gl.activeTexture(gl.TEXTURE1);
    makeCurrentTexture();
    gl.activeTexture(gl.TEXTURE0);
    reliefTime=null;
    // Reuse the opening queue on a warm connection without starting any
    // speculative transfer during the film or delaying setup for a decode.
    if (preflight && !decoded) {
      const stills=document.getElementById('folio-load')?.stills;
      const pair=gates.map(g=>stills?.get('assets/2d/portal-ring-'+g.link.dataset.market+'.webp'));
      // The normal approach still owns retries and the catalogue font.
      if (pair.every(image=>image?.complete && image.naturalWidth))
        gates.forEach(gate=>plate(gate)?.catch(()=>{}));
    }
    for (const gate of gates) {
      yield;
      gate.texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,gate.texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gate.mapped=!!gate.image;
      if (gate.mapped) uploadImage(gate.image);
      else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,null);
    }
    if (gates.every(g=>g.mapped)) reliefTime=-1;
    gl.clearColor(0,0,0,0);
    yield;
    if (handheldView.matches && !smokeRequested) {
      smokeRequested=true;
      if (weave) smoke=makeSmoke(weave);
    }
    if (handheldView.matches && smoke) yield* smoke.prime();
    resize();
    yield;
    if (handheldView.matches && gates.every(g=>g.viewport)) draw(performance.now(),true);
  }
  // A reader can cross both folds without an idle frame on the profile.
  // Spend idle slices on one offscreen frame during the opening. Leave
  // network priority to the cover and keep the logo handoff clear.
  let preflight=false, guardUntil=0;
  let poster;
  function showPoster() {
    if (!handheldView.matches || (!nearby && !visible) || !failed || poster) return;
    // Keep the animated CSS current until the fallback itself is drawable.
    poster=new Image();
    poster.decoding='async';
    poster.onload=()=>{
      if (failed && handheldView.matches) stage.classList.add('portal-poster');
      poster=null;
    };
    poster.onerror=()=>{poster=null};
    poster.src='phone-portal-start-v1.webp';
  }
  window.addEventListener('portfolio:prepare',()=>{
    if (!handheldView.matches || !motion.matches || navigator.connection?.saveData ||
        !document.getElementById('folio-load')?.opening) return;
    setTimeout(()=>{
      if (primed || failed || nearby || !handheldView.matches || scrollY>=innerHeight) return;
      preflight=true;
      sync();
    },90);
  },{once:true});
  window.addEventListener('portfolio:roll-film',()=>{
    if (handheldView.matches && document.getElementById('folio-load')?.opening) guardUntil=performance.now()+380;
  },{once:true});
  window.addEventListener('portfolio:enter',()=>{
    if (handheldView.matches && document.getElementById('folio-load')?.opening)
      guardUntil=Math.max(guardUntil,performance.now()+250);
  },{once:true});
  function eligible() {
    return motion.matches && !document.hidden && !phoneDialogOpen() &&
      (visible || departing || (handheldView.matches && (nearby || preflight)));
  }
  function busy() {
    const now=performance.now();
    return !departing && handheldView.matches &&
      (now<guardUntil || assistedPageY!==null || movingOnPhone(now) ||
       (!preflight && document.documentElement.hasAttribute('data-portfolio-loading')));
  }
  function deferBoot() {
    if (idle || loading || failed || !eligible()) return;
    if (busy()) {
      const pause = Math.max(64, Math.max(guardUntil,pageMovingUntil)-performance.now()+3);
      settleTimer=setTimeout(sync,pause);
      return;
    }
    const boot=()=>{
      idle=0;
      if (!eligible() || busy()) { sync(); return; }
      initialize();
    };
    if (!handheldView.matches) { boot(); return; }
    // One step per refresh, even when the idle queue is empty.
    idle=requestAnimationFrame(()=>{
      if (window.requestIdleCallback) idle=requestIdleCallback(boot,{timeout:70});
      else idle=setTimeout(boot,0);
    });
  }
  async function initialize() {
    loading=true;
    try {
      if (!build) {
        let weave;
        if (handheldView.matches) {
          if (!preflight || nearby || visible) prepareRelief();
          if (!navigator.connection?.saveData) weave=weaveMap();
        } else await materials();
        if (failed || !eligible() || busy()) return;
        build=setup(weave);
      }
      do {
        if (build.next().done) { build=null; preflight=false; break; }
      } while (!handheldView.matches);
    } catch {
      failed=true; program=null; build=null;
      showPoster();
      canvas.remove();
    } finally {
      loading=false; sync();
    }
  }
  function sync() {
    clearTimeout(settleTimer);
    const phone=handheldView.matches;
    const active=(motion.matches || phone) && (visible || departing) && !document.hidden && !phoneDialogOpen();
    stage.classList.toggle('portal-awake',active);
    if (eligible() && (!program || build) && !failed) deferBoot();
    if (!active || !motion.matches) {
      for (const gate of gates) gate.ignition=null;
      cancelAnimationFrame(frame); frame=0; previous=0; sampleTime=0; sampleFrames=0;
      if (!phone || !primed || !motion.matches || !program) stage.classList.remove('portal-live');
      return;
    }
    if (!smokeRequested && !phone && !navigator.connection?.saveData) loadSmoke();
    if (build || loading) return;
    if (!program) stage.classList.remove('portal-live');
    if ((!program && (phone || !smoke)) || (!phone && revealTime===null)) return;
    if (!frame) { resize(); frame=requestAnimationFrame(draw); }
  }
  // The warm zone stops short of the home screen. It also catches reverse
  // swipes from the rendering chapter without waking a second animation loop.
  const warm=new IntersectionObserver(entries=>{
    const entry=entries[entries.length-1];
    nearby=entry.isIntersecting && entry.boundingClientRect.width>0;
    if (!handheldView.matches) return;
    if (nearby) {
      preflight=false;
      stage.classList.add('portal-near');
      showPoster();
      prepareRelief();
    }
    sync();
  },{rootMargin:Math.round(innerHeight*.55)+'px 0px '+Math.round(innerHeight*.83)+'px'});
  warm.observe(stage);
  canvas.addEventListener('webglcontextlost',event => {
    event.preventDefault(); failed = true; primed=false; build=null; program = null; smoke?.resetMesh(); sync();
    stage.classList.remove('portal-detailed');
    showPoster();
  });
  canvas.addEventListener('webglcontextrestored',() => { failed = false; sync(); });
  // The scroll-linked tail is fully transparent when the 3D section settles.
  // A browser using only the spatial feather needs the full spill to scroll out.
  const exitMargin = CSS.supports('animation-timeline: view()') ? '-2px' : '180px';
  const observer = new IntersectionObserver(entries => {
    const entry=entries[entries.length-1];
    visible=entry.isIntersecting && entry.boundingClientRect.width>0;
    sync();
  }, {rootMargin:handheldView.matches ? '-3px 0px' : exitMargin + ' 0px 90px'});
  observer.observe(stage);
  const layout = new ResizeObserver(resize);
  layout.observe(stage);
  layout.observe(canvas);
  gates.forEach(gate => layout.observe(gate.art));
  motion.addEventListener('change',sync);
  function syncVisibility() {
    reveal();
    sync();
  }
  handheldView.addEventListener('change',syncVisibility);
  watchPhoneDialogs(() => { if (visible || departing) syncVisibility(); });
  document.addEventListener('visibilitychange',syncVisibility);
})();
