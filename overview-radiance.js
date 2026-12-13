(() => {
  const tau = 2*Math.PI;
  const vertex = `
    attribute vec2 point;
    varying vec2 uv;
    void main() {
      uv=vec2(point.x,-point.y)*.5+.5;
      gl_Position=vec4(point,0.,1.);
    }`;
  const fragment = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D mineral, outline, inlets;
    uniform vec2 texel;
    uniform float aspect;
    uniform vec3 clock; // seconds, angle of the crystal and closing progress
    uniform vec3 pointerLamp;
    uniform vec4 score;
    uniform vec4 chorus;
    const float tau=6.283185307;
    vec2 direction(float a) { return vec2(cos(a),sin(a)); }
    vec2 turn(vec2 p,float angle) {
      vec2 axis=direction(angle);
      return vec2(dot(p,vec2(axis.x,-axis.y)),dot(p,axis.yx));
    }
    float strip(vec2 radial,vec2 key,float tightness) {
      return pow(max(dot(radial,key),0.),tightness);
    }
    float band(float difference,float width) {
      float q=difference/width;
      return exp(-q*q);
    }
    void main() {
      vec2 world=(uv-.5)*2.08*vec2(aspect,1.);
      float r=length(world), lock=smoothstep(.008,.145,clock.z);
      if(r<.2 || lock<=.001) { gl_FragColor=vec4(0.); return; }
      vec2 n=world/r, local=turn(world,-clock.y);
      vec2 localUV=local*vec2(.5/aspect,.5)+.5;
      float localAngle=atan(local.y,local.x);
      vec2 edgeSample=texture2D(outline,vec2(fract(localAngle/tau),.5)).rg;
      float edgeRadius=dot(edgeSample,vec2(1.,1./255.))*4.;
      float depth=edgeRadius-r;
      if(depth<-.042 || depth>.40) { gl_FragColor=vec4(0.); return; }
      vec4 cut=texture2D(mineral,clamp(localUV,0.,1.));
      float inside=cut.a*step(0.,localUV.x)*step(0.,localUV.y)*step(localUV.x,1.)*step(localUV.y,1.);
      vec3 luma=vec3(.26,.56,.18);
      float polish=dot(cut.rgb,luma);
      float dx=dot(texture2D(mineral,localUV+vec2(texel.x,0.)).rgb-
                   texture2D(mineral,localUV-vec2(texel.x,0.)).rgb,luma);
      float dy=dot(texture2D(mineral,localUV+vec2(0.,texel.y)).rgb-
                   texture2D(mineral,localUV-vec2(0.,texel.y)).rgb,luma);
      vec2 slope=vec2(dx,dy);
      float ridge=min(1.,length(slope)*1.55);
      vec2 normal=turn(slope/max(.001,length(slope)),clock.y);
      float t=clock.x;
      float sweep=smoothstep(.11,.66,clock.z);
      float keyAngle=mix(2.37,tau-1.08+t*.265+.105*sin(t*.46),sweep);
      float fillAngle=2.18+t*.198-.13*cos(t*.36);
      vec2 key=direction(keyAngle),fill=direction(fillAngle);
      float first=strip(n,key,19.),second=strip(n,fill,26.)*smoothstep(.40,.76,clock.z);
      float warmWing=strip(n,direction(keyAngle-.19),8.);
      float coolWing=strip(n,direction(fillAngle+.21),9.)*smoothstep(.40,.76,clock.z);
      float pointerCore=strip(n,pointerLamp.xy,32.)*pointerLamp.z;
      float pointerWing=strip(n,pointerLamp.xy,6.)*pointerLamp.z;
      float broad=.72*warmWing+.55*coolWing+1.30*pointerWing;
      float hot=.95*first+.83*second+2.0*pointerCore;
      vec3 lightColour=vec3(1.,.84,.66)*warmWing*.62+
        vec3(.67,.87,1.)*coolWing*.63+vec3(.98,.89,.76)*pointerWing;
      vec4 inlet=texture2D(inlets,vec2(fract((localAngle+clock.y)/tau),.5));
      hot+=inlet.a*1.42;
      broad+=dot(inlet.rgb,vec3(.23,.54,.23))*.72;
      lightColour+=inlet.rgb*.80;
      vec3 bells=score.xyz*vec3(strip(n,direction(3.4),18.),
        strip(n,direction(1.82),20.),strip(n,direction(-.38),18.));
      hot+=dot(bells,vec3(1.4));
      lightColour+=mat3(vec3(.48,.83,1.),vec3(.84,.67,1.),vec3(1.,.77,.46))*bells;
      lightColour+=score.w*vec3(.32,.19,.40)*(warmWing+coolWing);
      float airy=1.-smoothstep(.24,.4,depth);
      float rim=band(depth-.004,.0048);
      float etched=ridge*ridge*(.5+2.*ridge)+ridge*.25;
      // A planar softbox stretches across one optical face, then breaks direction
      // at the next. Normals come directly from the gradients of the photographed bevels.
      float facetLamp=.27+.73*strip(normal,key,2.8)+.36*strip(normal,fill,3.8);
      float refracted=.125*dot(normal,n)+.057*sin(2.3*localAngle+t*.42);
      float inset=depth + refracted;
      float echo=band(inset-.145,.019);
      float pearl=band(inset-.19,.071);
      float lip=band(depth-.024,.033);
      float facets=inside*airy;
      // Follow the photographed edge rather than drawing a ring across the copy.
      // The returning vocal adds a second lamp moving in the opposite direction.
      vec2 lead=-chorus.wz;
      vec2 reply=vec2(chorus.w,-chorus.z);
      float sung=chorus.x*strip(n,lead,28.)*(.62+.76*score.w);
      float answer=chorus.y*strip(n,reply,44.)*(.65+.61*score.w);
      float fire=sung+answer;
      hot+=1.31*fire;
      broad+=.57*fire;
      vec3 spectrum=vec3(.28,.75,1.)*sung+vec3(1.,.59,.25)*answer;
      lightColour+=spectrum;
      // A lapped face reflects a broad source. Only naturally broken edges
      // catch a sharp crest; tracing the whole silhouette looks like a frame.
      float edgeWhite=hot*(rim*(.18+.48*polish)+etched*facets*1.15);
      float narrowReturn=facets*echo*(.15+1.05*polish)*facetLamp;
      vec3 colour=vec3(1.,.978,.933)*edgeWhite;
      colour+=facets*spectrum*(.28+.72*ridge)*(
        band(inset-.091,.014)+.46*band(inset-.139,.035));
      colour+=vec3(.88,.89,1.)*narrowReturn*(hot*.81+broad*.46);
      colour+=lightColour*(lip*.53+facets*(.15+.75*polish)*pearl*facetLamp*.64);
      colour+=vec3(1.,.77,.46)*band(depth+.002,.025)*hot*.15;
      // The faint interior return is restricted to the crystal shoulders.
      colour+=vec3(.62,.77,1.)*facets*band(inset-.26,.028)*
        (.1+.53*ridge)*facetLamp*broad*.85;
      // The broad return travels through coloured glass. Only the sharp
      // specular crest reflects the softbox directly.
      float peak=max(cut.r,max(cut.g,cut.b));
      float chroma=peak-min(cut.r,min(cut.g,cut.b));
      float glint=smoothstep(.47,.92,hot*max(rim,ridge*ridge));
      float throughGlass=.68*inside*smoothstep(.055,.38,chroma)*(1.-glint);
      colour*=mix(vec3(1.),cut.rgb/max(.12,peak),throughGlass);
      colour=(1.-exp(-colour*1.5))*lock;
      float alpha=max(colour.r,max(colour.g,colour.b));
      gl_FragColor=vec4(colour/max(.0001,alpha),alpha);
    }`;

  function shader(gl,type,source) {
    const s=gl.createShader(type);
    gl.shaderSource(s,source); gl.compileShader(s);
    if(gl.getShaderParameter(s,gl.COMPILE_STATUS)) return s;
    gl.deleteShader(s);
    throw Error('Crystal radiance shader unavailable');
  }

  window.createOverviewRadiance=(scene,gem,contour) => {
    const canvas=document.createElement('canvas');
    canvas.className='overview-radiance';
    canvas.setAttribute('aria-hidden','true');
    canvas.style.cssText='position:absolute;left:-2%;top:-2%;width:104%;height:104%;pointer-events:none;z-index:0;mix-blend-mode:screen';
    gem.prepend(canvas);
    const fine=matchMedia('(hover:hover) and (pointer:fine)');
    const reduced=matchMedia('(prefers-reduced-motion:reduce)');
    let gl,program,buffer,textures=[],loc={},fallback,paint,ready=false,disposed=false;
    let width=0,height=0,lastTime,aim=null,strength=0,lx=1,ly=0,quality=1;
    let state=[0,0,0,[]];
    const map=new Image();
    const contourSize=512;
    let contourRevision;
    const inletSize=128,inletPixels=new Uint8Array(inletSize*4);
    const inletLight=new Float32Array(inletPixels.length);
    const inletDirections=Array.from({length:inletSize},(_,i)=>[
      Math.cos(tau*(i+.5)/inletSize),Math.sin(tau*(i+.5)/inletSize)]);
    function updateInlets(contacts) {
      inletLight.fill(0);
      for(const contact of contacts) {
        const strength=Math.min(1,Math.max(0,contact.strength))**1.3;
        if(strength<.002) continue;
        const ax=Math.cos(contact.angle), ay=Math.sin(contact.angle);
        const red=.58+.42*(contact.color?.[0] ?? 1);
        const green=.49+.42*(contact.color?.[1] ?? .83);
        const blue=.4+.42*(contact.color?.[2] ?? .66);
        for(let i=0;i<inletSize;i++){
          const direction=inletDirections[i], d=direction[0]*ax+direction[1]*ay;
          if(d<.48) continue;
          const d2=d*d, d4=d2*d2, d8=d4*d4;
          const wide=d8*d2*strength, j=i*4;
          inletLight[j]+=wide*red;
          inletLight[j+1]+=wide*green;
          inletLight[j+2]+=wide*blue;
          inletLight[j+3]+=wide*d8*d8*d;
        }
      }
      for(let j=0;j<inletPixels.length;j++) inletPixels[j]=255*Math.min(1,inletLight[j]);
      gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,textures[2]);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,inletSize,1,gl.RGBA,gl.UNSIGNED_BYTE,inletPixels);
    }
    function silhouette() {
      const pixels=new Uint8Array(contourSize*4);
      for(let i=0;i<contourSize;i++){
        const radius=contour.distance((i+.5)*tau/contourSize);
        const value=Math.round(Math.max(0,Math.min(1,radius/4))*65025);
        pixels[i*4]=Math.floor(value/255); pixels[i*4+1]=value%255; pixels[i*4+3]=255;
      }
      return pixels;
    }
    function texture(unit, data, tableWidth=0) {
      const tex=gl.createTexture(); textures.push(tex);
      gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,tableWidth ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      if(tableWidth) gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,tableWidth,1,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
      else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,data);
    }
    function useFallback() {
      if(disposed) return;
      ready=false; canvas.hidden=true;
      if(!fallback) {
        fallback=canvas.cloneNode(false); fallback.hidden=false;
        canvas.after(fallback); paint=fallback.getContext('2d'); resize();
      }
      if(!document.hidden) drawFallback(...state);
    }
    function setup() {
      if(disposed || !gl || gl.isContextLost() || !map.naturalWidth) return;
      try {
        const vs=shader(gl,gl.VERTEX_SHADER,vertex),fs=shader(gl,gl.FRAGMENT_SHADER,fragment);
        program=gl.createProgram();
        gl.attachShader(program,vs); gl.attachShader(program,fs); gl.linkProgram(program);
        gl.deleteShader(vs); gl.deleteShader(fs);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Crystal radiance unavailable');
        gl.useProgram(program);
        buffer=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
        const a=gl.getAttribLocation(program,'point');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
        texture(0,map);texture(1,silhouette(),contourSize);texture(2,inletPixels,inletSize);
        contourRevision=contour.revision;
        gl.uniform1i(gl.getUniformLocation(program,'mineral'),0); gl.uniform1i(gl.getUniformLocation(program,'outline'),1);
        gl.uniform1i(gl.getUniformLocation(program,'inlets'),2);
        for(const name of ['clock','pointerLamp','aspect','score','chorus']) loc[name]=gl.getUniformLocation(program,name);
        gl.uniform2f(gl.getUniformLocation(program,'texel'),2/map.naturalWidth,2/map.naturalHeight);
        ready=true; canvas.hidden=false; fallback?.remove(); fallback=null; paint=null;
        resize(); draw(...state);
      } catch { useFallback(); }
    }
    function contextLost(event) {
      event.preventDefault(); textures=[]; program=buffer=null; useFallback();
    }
    function resize(nextQuality=quality) {
      quality=nextQuality;
      const bounds=gem.getBoundingClientRect();
      const factor=Math.min(1350/Math.max(1,bounds.width),1.2,devicePixelRatio||1)*quality;
      width=Math.max(2,Math.round(bounds.width*1.04*factor));
      height=Math.max(2,Math.round(bounds.height*1.04*factor));
      for(const layer of [canvas,fallback]) {
        if(layer && (layer.width!==width || layer.height!==height)) {
          layer.width=width;layer.height=height;
        }
      }
      if(gl && !gl.isContextLost()) {
        gl.viewport(0,0,width,height);
        if(ready)gl.uniform1f(loc.aspect,bounds.width/bounds.height);
      }
      if(ready && contourRevision!==contour.revision) {
        contourRevision=contour.revision;
        gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,textures[1]);
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,contourSize,1,gl.RGBA,gl.UNSIGNED_BYTE,silhouette());
      }
    }
    function track(e) {
      if(reduced.matches || !fine.matches || e.pointerType==='touch') return;
      const b=gem.getBoundingClientRect();
      const x=(e.clientX-b.left-b.width/2)*2/b.height,y=(e.clientY-b.top-b.height/2)*2/b.height;
      const r=Math.hypot(x,y);
      const localLimit=contour.distance(Math.atan2(y,x)-state[2]);
      const distance=r/Math.max(.01,localLimit);
      if(distance>1.45) { aim=null; return; }
      const fade=Math.min(1,Math.max(0,(1.45-distance)/.47));
      if(r>.10) aim={x:x/r,y:y/r,power:fade*(.26+.74*Math.min(1,distance/.78))};
      else aim=null;
    }
    function leave() { aim=null; }
    function drawFallback(t,p,rotation,contacts) {
      if(!paint || !width || !height || !contour.revision) return;
      paint.clearRect(0,0,width,height);
      const smooth=(from,to,x)=>{
        const v=Math.max(0,Math.min(1,(x-from)/(to-from)));
        return v*v*(3-2*v);
      };
      const lock=smooth(.008,.145,p);
      if(!lock) return;
      const half=height/2.08;
      const sweep=smooth(.11,.66,p);
      const key=2.37+(tau-1.08+t*.265+.105*Math.sin(t*.46)-2.37)*sweep;
      const lights=[[key,.91],[2.18+t*.198,.82*smooth(.40,.76,p)],
        ...contacts.map(c=>[c.angle,c.strength]),[Math.atan2(ly,lx),strength*1.4]];
      paint.save();paint.translate(width/2,height/2);paint.lineCap='round';
      function stroke(dy,line,col,opacity) {
        paint.lineWidth=half*line;
        for(const [a,level] of lights) {
          if(level<.015) continue;
          for(let i=-12;i<12;i++) {
            const theta=a+i*.032, to=theta+.032;
            const dist=(contour.distance(theta-rotation)-dy)*half;
            const end=(contour.distance(to-rotation)-dy)*half;
            paint.strokeStyle='rgba('+col+','+Math.min(1,level*lock*opacity*Math.exp(-i*i/54))+')';
            paint.beginPath(); paint.moveTo(Math.cos(theta)*dist,Math.sin(theta)*dist);
            paint.lineTo(Math.cos(to)*end,Math.sin(to)*end);paint.stroke();
          }
        }
      }
      stroke(.008,.024,'255,218,165',.18);
      stroke(.040,.007,'213,221,255',.30);
      if(contour.image) {
        paint.save();
        paint.globalCompositeOperation='source-atop';
        paint.globalAlpha=.42;
        paint.rotate(rotation);
        paint.drawImage(contour.image,-width/2.08,-half,width/1.04,half*2);
        paint.restore();
      }
      stroke(.003,.0048,'255,249,234',.52);
      paint.restore();
    }
    function draw(t,p,angle=0,contacts=[]) {
      state=[t,p,angle,contacts];
      if(disposed || document.hidden) return;
      const dt=lastTime==null ? .04 : Math.max(0,Math.min(.18,t-lastTime));
      lastTime=t;
      const f=1-Math.exp(-dt*10);
      strength+=((aim?.power||0)-strength)*(1-Math.exp(-dt*(aim ? 8 : 4)));
      if(aim) {
        const from=Math.atan2(ly,lx),to=Math.atan2(aim.y,aim.x);
        const delta=Math.atan2(Math.sin(to-from),Math.cos(to-from));
        const a=strength<.02 ? to : from+delta*f;
        lx=Math.cos(a); ly=Math.sin(a);
      }
      if(!contour.revision) return;
      if(!ready) { drawFallback(t,p,angle,contacts); return; }
      updateInlets(contacts);
      gl.uniform3f(loc.clock,t,angle,p);gl.uniform3f(loc.pointerLamp,lx,ly,strength);
      const mix=portfolioSoundtrack.read();
      gl.uniform4f(loc.score,mix.left,mix.pearl,mix.right,mix.voice);
      gl.uniform4f(loc.chorus,mix.chorus,mix.finale,mix.travel,mix.relay);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    scene.addEventListener('pointermove',track,{passive:true});
    scene.addEventListener('pointerleave',leave);
    try { gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,depth:false,stencil:false,antialias:false,powerPreference:'low-power'}); }
    catch { gl=null; }
    if(gl){
      canvas.addEventListener('webglcontextlost',contextLost);
      canvas.addEventListener('webglcontextrestored',setup);
      map.onload=setup; map.onerror=useFallback;
      map.src=document.getElementById('overview-material').href;
    } else useFallback();
    resize();
    return {draw,resize,destroy(){
      disposed=true; scene.removeEventListener('pointermove',track);scene.removeEventListener('pointerleave',leave);
      canvas.removeEventListener('webglcontextlost',contextLost);canvas.removeEventListener('webglcontextrestored',setup);
      if(gl && !gl.isContextLost()) {
        textures.forEach(tex=>gl.deleteTexture(tex));if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
      map.onload=map.onerror=null; canvas.remove();fallback?.remove();
    }};
  };
})();
