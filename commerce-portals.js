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
  let smoke, smokeRequested = false;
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
    uniform sampler2D plate;
    uniform float phase, cool, emphasis;
    uniform vec2 lightPoint, texel;
    float luminance(vec3 c) { return dot(c,vec3(.23,.60,.17)); }
    void main() {
      vec4 stone=texture2D(plate,uv);
      if (stone.a < .004) discard;
      vec4 east=texture2D(plate,uv+vec2(texel.x,0.));
      vec4 north=texture2D(plate,uv-vec2(0.,texel.y));
      float value=luminance(stone.rgb);
      vec2 cut=vec2(luminance(east.rgb)-value,luminance(north.rgb)-value);
      float edge=smoothstep(.012,.22,length(cut)+abs(east.a-stone.a)+abs(north.a-stone.a));
      float polish=smoothstep(.23,.80,max(stone.r,max(stone.g,stone.b)));
      vec2 p=2.*uv-1., delta=p-lightPoint;
      float spot=exp(-dot(delta,delta)*6.);
      float line=dot(p,normalize(vec2(.79+.12*sin(phase),-.51)));
      float offset=line-.98*sin(phase);
      float sweep=exp(-22.*offset*offset);
      vec3 reflection=mix(vec3(1.,.83,.68),vec3(.71,.90,1.),cool);
      float shine=(.035*polish+.23*edge)*sweep + emphasis*spot*(.035+.13*polish+.39*edge);
      vec3 colour=stone.rgb*(.985+.035*sweep*polish)+reflection*shine;
      gl_FragColor=vec4(min(colour,vec3(1.))*stone.a,stone.a);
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
          const dx=(b[0]-a[0])/length,dy=(b[1]-a[1])/length, r=Math.hypot(x,y);
          const blend=Math.min(1,Math.max(0,(r-1)/.95));
          const u=j/count;
          const body = rim ? .65*Math.sin(Math.PI*u)**.7 :
            broad && depth === 0 ? .64+.46*Math.sin(Math.PI*u)-.18*u**3 :
            (.49+.55*Math.sin(Math.PI*u)) * (1-.48*u**3);
          return { x,y,u,dx,dy,r,angle:Math.atan2(y,x),
            dr:(x*dx+y*dy)/r, da:(x*dy-y*dx)/(r*r),
            contact:1-blend*blend*(3-2*blend), contactSlope:-6*blend*(1-blend)/.95,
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

  function smokeAtlas(material, cool) {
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
      const glow=Math.min(1,l*1.45);
      const red=cool ? .40+.32*glow : .85+.15*glow;
      const green=cool ? .37+.58*glow : .36+.51*glow;
      const blue=cool ? .92+.08*glow : .42+.24*glow;
      data[i]=255*red;data[i+1]=255*green;data[i+2]=255*blue;
      data[i+3]=255*Math.min(1,l*1.46)*falloff[(i/4)%tileWidth];
    }
    ink.putImageData(pixels,0,0);
    return { atlas,tiles,columns,tileWidth,tileHeight };
  }

  function smokeMesh(ribbons,material) {
    // Some WebGL 1 devices only support fragment texture reads. The Canvas
    // renderer follows the same sampled outlines on those devices.
    if (!gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)) return null;
    const contourLookup=`
      uniform sampler2D contours;
      float outline(vec2 direction,float family) {
        float angle=atan(direction.y,direction.x)/6.2831853;
        vec2 packedEdge=texture2D(contours,vec2(angle+.5/${contourSamples}.,(family+.5)*.5)).rg;
        return 2.*dot(packedEdge,vec2(256./257.,1./257.));
      }`;
    const vs=compile(gl.VERTEX_SHADER,`
      precision highp float;
      attribute vec4 station, edge;
      attribute vec3 dye;
      uniform vec4 gate;
      uniform float clock;
      uniform lowp float cool;
      varying mediump vec4 ribbon;
      varying mediump vec2 world;
      ${contourLookup}
      void main() {
        float seed=dye.y, u=station.z;
        float turn=cool*1.18+mix(.034*sin(clock*.19+seed),clock*(.078+.007*seed),station.w);
        float cs=cos(turn),sn=sin(turn);
        float sway=.019*sin(8.*u-clock*.38+seed)*sin(3.14159*u);
        vec2 p=station.xy+edge.xy+vec2(-edge.w,edge.z)*sway;
        vec2 q=vec2(cs*p.x-sn*p.y,sn*p.x+cs*p.y);
        float r=length(q), lip=outline(q,cool);
        world=q*(1.+(lip-1.)*(1.-smoothstep(1.,1.95,r))/max(r,.001));
        gl_Position=vec4(gate.xy+world*gate.zw,0.,1.);
        ribbon=vec4(u,dye);
      }`);
    const fs=compile(gl.FRAGMENT_SHADER,`
      #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
      #else
      precision mediump float;
      #endif
      uniform sampler2D weave;
      uniform vec3 other;
      uniform float yarnTime;
      uniform lowp float cool;
      varying mediump vec4 ribbon;
      varying mediump vec2 world;
      ${contourLookup}
      void main() {
        float u=ribbon.x,v=ribbon.y,seed=ribbon.z;
        float along=u*(1.28-.28*u)*(.88+.15*cos(seed))-yarnTime*(.092+.012*sin(seed))+seed;
        float fold=.026*sin(8.*u-yarnTime*.57+seed)*sin(3.14159*v);
        vec3 silk=texture2D(weave,vec2(along,clamp(v+fold,0.,1.))).rgb;
        float density=dot(silk,vec3(.31,.48,.21));
        float crest=smoothstep(.14,.78,density);
        vec3 warm=mix(vec3(.85,.36,.42),vec3(1.,.87,.66),crest);
        vec3 ice=mix(vec3(.40,.37,.92),vec3(.72,.95,1.),crest);
        float breathe=.93+.12*sin(5.*u-yarnTime*.49+seed);
        float aperture=smoothstep(-.014,.003,length(world)-outline(world,cool));
        vec2 peer=(world-other.xy)/other.z;
        float otherLip=smoothstep(-.014,.20,length(peer)-outline(peer,1.-cool));
        float alpha=density*ribbon.w*1.48*breathe*aperture*otherLip;
        gl_FragColor=vec4(mix(warm,ice,cool)*alpha,alpha);
      }`);
    const mesh=gl.createProgram();
    gl.attachShader(mesh,vs);gl.attachShader(mesh,fs);
    ['station','edge','dye'].forEach((name,i)=>gl.bindAttribLocation(mesh,i,name));
    gl.linkProgram(mesh);
    gl.deleteShader(vs);gl.deleteShader(fs);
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
    const vertices=gl.createBuffer(),faces=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(values),gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    const outlines=new Uint8Array(contourSamples*2*4);
    gates.forEach(({contour},g)=>contour.distances.forEach((r,i)=>{
      const n=Math.round(Math.min(1,r*.5)*65535),offset=(g*contourSamples+i)*4;
      outlines[offset]=n>>8;outlines[offset+1]=n&255;outlines[offset+3]=255;
    }));
    gl.activeTexture(gl.TEXTURE1);
    const shapeTexture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,shapeTexture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,contourSamples,2,0,gl.RGBA,gl.UNSIGNED_BYTE,outlines);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.activeTexture(gl.TEXTURE2);
    const texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,material);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE0);
    const params=Object.fromEntries(['gate','clock','yarnTime','cool','other','weave'].map(name=>[name,gl.getUniformLocation(mesh,name)]));
    gl.useProgram(mesh);gl.uniform1i(params.weave,2);
    gl.uniform1i(gl.getUniformLocation(mesh,'contours'),1);
    const shellPoint=gl.getAttribLocation(program,'point');
    return (positions,w,h,t)=>{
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
        gl.uniform1f(params.clock,t+i*2.8);gl.uniform1f(params.yarnTime,t+i*2.8);gl.uniform1f(params.cool,i);
        gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      });
      gl.disable(gl.BLEND);
      gl.disableVertexAttribArray(1);gl.disableVertexAttribArray(2);
      gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.enableVertexAttribArray(shellPoint);gl.vertexAttribPointer(shellPoint,2,gl.FLOAT,false,0,0);
    };
  }

  function makeSmoke(material) {
    const layer=document.createElement('canvas');
    const brush=layer.getContext('2d',{alpha:true});
    if (!brush) return null;
    layer.className='portal-smoke';
    layer.setAttribute('aria-hidden','true');
    stage.prepend(layer);
    const ribbons=smokeRibbons();
    let positions=[],exterior,lastPaint=-1,paintInterval=1/60,inks,mesh;
    function resize(area,rects) {
      const scale=Math.min(1,1480/area.width,Math.sqrt(1050000/(area.width*area.height)));
      layer.width=Math.round(area.width*scale); layer.height=Math.round(area.height*scale);
      positions=rects.map(r=>({x:(r.left-area.left+r.width/2)*scale,
        y:(r.top-area.top+r.height/2)*scale, radius:r.width*.44*scale}));
      exterior=new Path2D();
      exterior.rect(0,0,layer.width,layer.height);
      positions.forEach(({x,y,radius},g)=>{
        gates[g].contour.distances.forEach((edge,i)=>{
          const angle=i*tau/contourSamples;
          const px=x+Math.cos(angle)*radius*edge,py=y+Math.sin(angle)*radius*edge;
          if(i===0) exterior.moveTo(px,py); else exterior.lineTo(px,py);
        });
        exterior.closePath();
      });
      lastPaint=-1;
    }
    function draw(t) {
      if (!positions.length) return;
      if (program && !failed && mesh===undefined) mesh=smokeMesh(ribbons,material);
      if (program && !failed && mesh) {
        layer.hidden=true;
        mesh(positions,layer.width,layer.height,t);
        return;
      }
      layer.hidden=false;
      if (t-lastPaint+.001<paintInterval) return;
      lastPaint=t;
      inks??=gates.map(gate=>smokeAtlas(material,gate.cool));
      const started=performance.now();
      brush.setTransform(1,0,0,1,0,0);
      brush.clearRect(0,0,layer.width,layer.height);
      brush.globalCompositeOperation='lighter';
      brush.save();
      brush.clip(exterior,'evenodd');
      positions.forEach(({x,y,radius},g) => {
        const {atlas,tiles,columns,tileWidth,tileHeight}=inks[g], other=positions[1-g];
        const shape=gates[g].contour.distances,peerShape=gates[1-g].contour;
        const clock=t+g*2.8;
        for (const {stations,seed,gain,rim} of ribbons) {
          const rotation=g*1.18 + (rim ? clock*(.078+.007*seed) : .034*Math.sin(clock*.19+seed));
          const cs=Math.cos(rotation),sn=Math.sin(rotation);
          for (const s of stations) {
            const angle=(s.angle+rotation)/tau;
            const index=(angle-Math.floor(angle))*contourSamples;
            const i0=Math.floor(index),i1=(i0+1)%contourSamples;
            const slope=(shape[i1]-shape[i0])*contourSamples/tau;
            const lip=shape[i0]+(shape[i1]-shape[i0])*(index-i0);
            const r=s.r+(lip-1)*s.contact;
            const ux=(cs*s.x-sn*s.y)/s.r,uy=(sn*s.x+cs*s.y)/s.r;
            const dr=s.dr*(1+(lip-1)*s.contactSlope)+slope*s.da*s.contact;
            const tx=ux*dr-uy*r*s.da,ty=uy*dr+ux*r*s.da;
            const tangentLength=Math.max(.001,Math.hypot(tx,ty)),dx=tx/tangentLength,dy=ty/tangentLength;
            const sway=.019*Math.sin(8*s.u-clock*.38+seed)*Math.sin(Math.PI*s.u);
            const px=x+radius*(ux*r-dy*sway), py=y+radius*(uy*r+dx*sway);
            const length=radius*s.halfLength*tangentLength, width=radius*s.width;
            const margin=length+width;
            if (px < -margin || px > layer.width+margin || py < -margin || py > layer.height+margin) continue;
            const distance=Math.hypot(px-other.x,py-other.y)/other.radius;
            const fade=distance>=peerShape.max+.2 ? 1 : Math.min(1,Math.max(0,
              (distance-peerShape.radius(Math.atan2(py-other.y,px-other.x))+.014)/.214));
            const opacity=gain*s.alpha*fade;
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
      });
      brush.restore();
      const cost=(performance.now()-started)/1000;
      paintInterval+=.12*(Math.max(1/60,Math.min(1/25,cost*2.7))-paintInterval);
    }
    return {resize,draw,resetMesh:()=>{mesh=undefined;}};
  }

  async function loadSmoke() {
    smokeRequested=true;
    const material=new Image();
    material.src='assets/overview-inflow-weave.webp';
    try {
      await Promise.all([material.decode(),loadGems()]);
      smoke=makeSmoke(material);
      resize();
      sync();
    } catch { /* The underlying portal shells remain fully interactive. */ }
  }

  const contourSamples=256, tau=Math.PI*2;
  let gemAssets;
  function readContour(image) {
    const size=320, sample=document.createElement('canvas');
    sample.width=sample.height=size;
    const brush=sample.getContext('2d',{willReadFrequently:true});
    brush.drawImage(image,0,0,size,size);
    const {data}=brush.getImageData(0,0,size,size);
    const distances=new Float32Array(contourSamples);
    // Sample outside-in. Requiring a few consecutive solid texels ignores
    // stray glints while retaining a translucent bevel around a dark face.
    for(let k=0;k<contourSamples;k++) {
      const angle=k*tau/contourSamples,dx=Math.cos(angle),dy=Math.sin(angle);
      const limit=(size*.5-1)/Math.max(Math.abs(dx),Math.abs(dy));
      let run=0,edge=0;
      for(let r=limit;r>=0;r--) {
        const x=Math.floor(size*.5+dx*r),y=Math.floor(size*.5+dy*r);
        if(data[(y*size+x)*4+3]>=46) {
          if (++run===3) { edge=r+2; break; }
        } else run=0;
      }
      distances[k]=edge/(size*.44);
    }
    const radius=(angle)=>{
      const index=(angle/tau-Math.floor(angle/tau))*contourSamples;
      const i=Math.floor(index),f=index-i;
      return distances[i]*(1-f)+distances[(i+1)%contourSamples]*f;
    };
    return {distances,radius,max:Math.max(...distances)};
  }
  function loadGems() {
    return gemAssets??=Promise.all(gates.map(async gate=>{
      const image=new Image();
      image.src='assets/2d/gem-'+gate.link.dataset.market+'.webp';
      await image.decode();
      gate.image=image;
      gate.contour=readContour(image);
    }));
  }

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  }
  function resize() {
    if ((!program && !smoke) || !visible) return;
    const area = stage.getBoundingClientRect();
    if (!area.width || !area.height) return;
    const rects=gates.map(gate=>gate.art.getBoundingClientRect());
    smoke?.resize(area,rects);
    if (!program) return;
    const scale = renderQuality*Math.min(devicePixelRatio || 1, 1.35, 2280/area.width, Math.sqrt(2100000/(area.width*area.height)));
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
  function draw(now) {
    frame = requestAnimationFrame(draw);
    const delta = previous ? Math.min((now-previous)/1000,.1) : 0;
    time += delta; previous = now;
    if (!program || failed) { smoke?.draw(time); return; }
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
        gate.targetX = Math.max(-1,Math.min(1,2*x/rect.width));
        gate.targetY = Math.max(-1,Math.min(1,2*y/rect.height));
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
      gl.uniform2f(uniforms.lightPoint,gate.lightX,gate.lightY);
      gl.uniform2f(uniforms.texel,2.5/gate.image.width,2.5/gate.image.height);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    smoke?.draw(time);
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
    uniforms = Object.fromEntries(['phase','cool','emphasis','lightPoint','texel'].map(name => [name,gl.getUniformLocation(program,name)]));
    gl.uniform1i(gl.getUniformLocation(program,'plate'),0);
    gl.activeTexture(gl.TEXTURE0);
    for (const gate of gates) {
      gate.texture = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,gate.texture);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,gate.image);
    }
    gl.clearColor(0,0,0,0);
  }
  async function initialize() {
    loading = true;
    try {
      await loadGems();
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
    if (!active) {
      cancelAnimationFrame(frame); frame = 0; previous = 0; sampleTime = 0; sampleFrames = 0;
      stage.classList.remove('portal-live');
      return;
    }
    if (!smokeRequested) loadSmoke();
    if (!program && !failed && !loading) initialize();
    if (!program) stage.classList.remove('portal-live');
    if (!program && !smoke) return;
    if (!frame) { resize(); frame = requestAnimationFrame(draw); }
  }
  canvas.addEventListener('webglcontextlost',event => {
    event.preventDefault(); failed = true; program = null; smoke?.resetMesh(); sync();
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
