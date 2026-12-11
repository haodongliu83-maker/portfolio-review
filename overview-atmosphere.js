(() => {
  const vertexSource = `
    attribute vec2 position;
    varying vec2 uv;
    void main() {
      uv = vec2(position.x, -position.y)*.5+.5;
      gl_Position = vec4(position,0.,1.);
    }`;

  const fragmentSource = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D veil;
    uniform sampler2D mineral;
    uniform vec4 gemBox;
    uniform vec2 sceneSize;
    uniform float clock, progress, gemAngle;
    uniform vec2 formation; // physical radius, then the transition to orbit

    float noiseSeed(vec2 p) {
      vec3 x=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      x+=dot(x,x.yzx+33.33);
      return fract((x.x+x.y)*x.z);
    }
    vec2 rotatePoint(vec2 p, float a) {
      return vec2(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a));
    }
    vec3 smoke(vec2 pos) {
      // The element deliberately extends through both horizontal edges. Its
      // top and bottom taper, so the strip joins the section naturally.
      return texture2D(veil,clamp(pos,.001,.999)).rgb*
        smoothstep(-.02,.015,pos.y)*(1.-smoothstep(.985,1.02,pos.y));
    }
    vec2 upstream(vec2 field,float phase,float closeup,float arrive) {
      // Backtrace in screen space: earlier fluid was farther out and
      // counterclockwise of the pixel it is passing through now.
      vec2 origin=gemBox.xy+.5*gemBox.zw;
      float radial=length(field)/max(1.,.5*gemBox.z*sceneSize.x);
      float feed=(1.-formation.y)*exp(-radial*radial*.94);
      // Optical backtracking: incoming mist seen close to the axis came from a
      // larger radius and from behind it. Curl and travel tail off at the walls,
      // making a funnel instead of scaling an already-formed circular veil.
      vec2 dir=field/max(length(field),3.);
      vec2 source=field+dir*(.54+.23*phase)*gemBox.z*sceneSize.x*feed;
      vec2 pos=rotatePoint(source,-phase*mix(.15,.24,closeup)-feed*(.41+.45*phase));
      return origin+pos*(1.+phase*.11-.065*(1.-arrive))/sceneSize;
    }
    float grains(vec2 position, float t) {
      vec2 cell=floor(position), local=fract(position);
      float seed=noiseSeed(cell);
      if(seed<.968) return 0.;
      vec2 offset=vec2(noiseSeed(cell+.27),noiseSeed(cell+19.61))*.72+.14;
      float d=length(local-offset)*18.;
      float blink=.32+.68*pow(.5+.5*sin(t*(.54+seed)+seed*89.),2.);
      return min(1.,exp(-d*d*1.7)+.21*exp(-d*d*.11))*blink;
    }
    void main() {
      float t=clock;
      float closeup=smoothstep(.30,.84,uv.y+.22*(.48-uv.x));
      float nearBreath=.5+.5*sin(t*.76-.88);
      float farBreath=.5+.5*sin(t*.51+1.62);
      float arrive=smoothstep(.04,.93,progress);
      vec2 field=(uv-gemBox.xy-.5*gemBox.zw)*sceneSize;
      // Let adjacent regions hand their folds on at slightly different
      // times, so the full veil never settles into a single pose at once.
      float phase=fract(t*.16+dot(field/sceneSize,vec2(.37,.21)));
      float blend=.5+.5*cos(6.2831853*phase);
      vec2 p=upstream(field,phase-.5,closeup,arrive);
      vec2 q=upstream(field,fract(phase+.5)-.5,closeup,arrive);
      vec3 silk=mix(smoke(p),smoke(q),blend);
      vec3 scattered=mix(smoke(p+vec2(.004,.012)),smoke(q+vec2(.004,.012)),blend);

      vec2 screenGem=((uv-gemBox.xy)/gemBox.zw-.5)*2.;
      float fieldRadius=length(screenGem);
      vec2 plateSize=gemBox.zw*sceneSize;
      vec2 texUV=.5+rotatePoint(field,-gemAngle)/plateSize;
      float within=step(0.,texUV.x)*step(0.,texUV.y)*step(texUV.x,1.)*step(texUV.y,1.);
      vec4 surface=texture2D(mineral,clamp(texUV,0.,1.));
      float occlusion=1.-surface.a*within;
      // Preserve separation between the terraced fracture and the veil just
      // outside it. This soft pocket follows the photographed lower-left face.
      float ledge=length((texUV-vec2(.14,.75))/vec2(.33,.32));
      occlusion*=.64+.36*smoothstep(0.,1.,ledge);
      // Brighten the plume near the passing light while the mineral's alpha
      // keeps the smoke outside the photographed face.
      float crest=1.50+t*.23;
      vec2 direction=field/max(length(field),.001);
      vec2 key=vec2(cos(crest),sin(crest));
      float contact=pow(max(0.,dot(direction,key)),15.);
      float breathing=mix(farBreath,nearBreath,closeup);
      float wave=.5+.5*sin(fieldRadius*12.-3.*atan(screenGem.y,screenGem.x+.00001)+t*.72);
      vec3 volume=silk*(.76+.48*breathing+.19*wave+.33*contact)+scattered*.14;
      volume*=occlusion;
      float body=dot(silk,vec3(.24,.52,.24));
      float specks=grains((uv*sceneSize+vec2(t*1.6,-t*.55))/18.,t);
      volume+=mix(vec3(.46,.68,.71),vec3(.99,.78,.55),closeup)*specks*
              smoothstep(.002,.16,body+.06*dot(scattered,vec3(.33)))*occlusion;

      float suction=(1.-formation.y)*(.20+.32*exp(-fieldRadius*fieldRadius*2.));
      gl_FragColor=vec4(volume*(mix(.23,.57,arrive)+suction),1.);
    }`;

  function compile(gl, type, source) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(gl.getShaderParameter(shader,gl.COMPILE_STATUS)) return shader;
    gl.deleteShader(shader);
    throw Error('Atmosphere shader unavailable');
  }

  function textureFrom(gl, image, unit) {
    const texture=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    return texture;
  }

  function imageFrom(url) {
    return new Promise((resolve,reject) => {
      const image=new Image();
      image.onload=() => resolve(image);
      image.onerror=reject;
      image.src=url;
    });
  }

  // Angles and distances are measured in the on-screen plate, in units of
  // half its displayed height. This remains accurate if a narrower screen stretches the image.
  function createContour() {
    const samples=new Float32Array(1024);
    const tau=2*Math.PI;
    let alpha,w=0,h=0,aspect=0;
    const contour={
      revision:0, maximum:0, image:null,
      fit(image) {
        const buffer=document.createElement('canvas');
        w=buffer.width=Math.min(900,image.naturalWidth);
        h=buffer.height=Math.max(1,Math.round(w*image.naturalHeight/image.naturalWidth));
        const ctx=buffer.getContext('2d',{willReadFrequently:true});
        if(!ctx) return;
        ctx.drawImage(image,0,0,w,h);
        alpha=ctx.getImageData(0,0,w,h).data;
        contour.image=image;
        sample();
      },
      resize(width,height) {
        const next=width/height;
        if(!Number.isFinite(next) || next<=0 || Math.abs(next-aspect)<.0005) return;
        aspect=next;
        sample();
      },
      distance(angle) {
        const turns=angle/tau;
        const i=(turns-Math.floor(turns))*samples.length;
        const a=Math.floor(i), f=i-a;
        return samples[a%samples.length]*(1-f)+samples[(a+1)%samples.length]*f;
      }
    };
    function sample() {
      if(!alpha || !aspect) return;
      let maximum=0;
      for(let i=0;i<samples.length;i++) {
        const angle=i*tau/samples.length;
        const dx=Math.cos(angle)/aspect,dy=Math.sin(angle);
        let r=Math.min(1/Math.abs(dx),1/Math.abs(dy));
        for(;r>0;r-=1/h) {
          const x=Math.min(w-1,Math.max(0,Math.floor((1+r*dx)*w/2)));
          const y=Math.min(h-1,Math.max(0,Math.floor((1+r*dy)*h/2)));
          if(alpha[(y*w+x)*4+3]>90) break;
        }
        samples[i]=Math.max(0,r);
        maximum=Math.max(maximum,r);
      }
      contour.maximum=maximum;
      contour.revision++;
    }
    return contour;
  }

  // Inclusions stay almost still inside the glass. Each bright grain catches
  // the light briefly, then another grain elsewhere in the same bed takes over.
  function createCrystalDust(gem,image) {
    const canvas=document.createElement('canvas');
    const ctx=canvas.getContext('2d');
    if(!ctx) return;
    canvas.className='overview-stardust';
    canvas.setAttribute('aria-hidden','true');
    gem.append(canvas);

    // Read the upper and lower facets. Sample in crystal space so even the
    // sloped shoulder and the narrow tips contain inclusions.
    const scan=document.createElement('canvas');
    scan.width=160;
    scan.height=Math.max(1,Math.round(scan.width*image.naturalHeight/image.naturalWidth));
    const sample=scan.getContext('2d');
    sample.drawImage(image,0,0,scan.width,scan.height);
    const pixels=sample.getImageData(0,0,scan.width,scan.height).data;
    const columns=[];
    const top=new Float32Array(scan.width), bottom=new Float32Array(scan.width);
    for(let x=0;x<scan.width;x++) {
      let first=0,last=scan.height-1;
      while(first<=last && pixels[(first*scan.width+x)*4+3]<128) first++;
      while(last>=first && pixels[(last*scan.width+x)*4+3]<128) last--;
      if(last<first) continue;
      top[x]=first/scan.height;
      bottom[x]=(last+1)/scan.height;
      // Weight columns by their visible area, so the points at the ends of
      // the cut have the same density as points in the wide central face.
      for(let y=first;y<=last;y++) columns.push(x);
    }
    if(!columns.length) { canvas.remove(); return; }
    const tints=['140,210,255','179,156,255','225,175,249','255,205,152'];
    function tintAt(x) {
      const local=x+(Math.random()-.5)*.28;
      return local<.28 ? 0 : local<.62 ? 1 : local<.83 ? 2 : 3;
    }
    function scatter(zone=-1) {
      const column=columns[Math.floor(Math.random()*columns.length)];
      const x=(column+Math.random())/scan.width;
      let depth=Math.random();
      if(zone>=0) depth=(zone+depth)/3;
      else if(Math.random()<.20) depth=.50+.15*Math.sin(8*x+.4)+.27*(depth-.5);
      const y=top[column]+(.012+.976*depth)*(bottom[column]-top[column]);
      // The lettering sits on two slightly quieter pools of glass. Light is
      // still visible through both instead of leaving a blank text-shaped box.
      const left=((x-.32)/.19)**2+((y-.56)/.23)**2;
      const right=((x-.67)/.23)**2+((y-.45)/.26)**2;
      return {x,y,tint:tintAt(x),light:1-.36*Math.exp(-Math.min(left,right))};
    }
    const stars=tints.map(rgb=>{
      const sprite=document.createElement('canvas');
      sprite.width=sprite.height=64;
      const pen=sprite.getContext('2d');
      pen.translate(32,32);
      const glow=pen.createRadialGradient(0,0,0,0,0,30);
      glow.addColorStop(0,'#fff'); glow.addColorStop(.13,'rgba('+rgb+',.88)');
      glow.addColorStop(.42,'rgba('+rgb+',.22)'); glow.addColorStop(1,'rgba('+rgb+',0)');
      pen.fillStyle=glow; pen.fillRect(-32,-32,64,64);
      pen.beginPath(); pen.moveTo(0,-30);
      pen.quadraticCurveTo(1,-3,18,0); pen.quadraticCurveTo(2,2,0,30);
      pen.quadraticCurveTo(-1,3,-18,0); pen.quadraticCurveTo(-2,-2,0,-30);
      pen.fillStyle='rgba('+rgb+',.94)'; pen.fill();
      pen.beginPath(); pen.arc(0,0,3.2,0,Math.PI*2); pen.fillStyle='#fffaf4'; pen.fill();
      return sprite;
    });
    const bed=document.createElement('canvas');
    const still=bed.getContext('2d');
    const sparks=[];
    let w=0,h=0,unit=1;
    function place(glint,t,alreadyGlowing) {
      const period=glint.flare ? 1.45+Math.random()*2.1 : .68+Math.random()*1.1;
      Object.assign(glint,scatter(glint.zone),{
        period,start:t-(alreadyGlowing ? Math.random()*period : 0),
        size:glint.flare ? 16+Math.random()**1.6*23 : 1.05+Math.random()**2*2.2,
        angle:(Math.random()-.5)*.85
      });
    }
    function resize(t) {
      const width=gem.clientWidth, height=gem.clientHeight;
      if(!width || !height) return;
      const ratio=Math.min(1.35,devicePixelRatio||1,1400/width);
      const nextW=Math.round(width*ratio), nextH=Math.round(height*ratio);
      if(w===nextW && h===nextH) return;
      w=canvas.width=bed.width=nextW; h=canvas.height=bed.height=nextH;
      unit=Math.min(1.35,Math.max(.7,w/1120));

      // Coloured haze and the smallest shards are drawn once at each resolution.
      for(let i=0;i<12;i++) {
        const x=.07+i*.079, y=bottom[Math.floor(x*scan.width)]-.053-.022*Math.sin(i*2.4);
        const rgb=tints[tintAt(x)];
        still.save(); still.translate(x*w,y*h); still.scale(w*(.09+.035*Math.sin(i)),h*(.065+.025*Math.cos(i)));
        const veil=still.createRadialGradient(0,0,0,0,0,1);
        veil.addColorStop(0,'rgba('+rgb+',.19)'); veil.addColorStop(.46,'rgba('+rgb+',.085)');
        veil.addColorStop(1,'rgba('+rgb+',0)');
        still.fillStyle=veil; still.fillRect(-1,-1,2,2); still.restore();
      }
      const grains=Math.round(w/unit*1.6);
      for(let i=0;i<grains;i++) {
        const p=scatter(), r=(.47+Math.random()**3*1.55)*unit;
        still.fillStyle='rgba('+tints[p.tint]+','+((.28+Math.random()*.58)*p.light)+')';
        still.beginPath();still.ellipse(p.x*w,p.y*h,r,r*(.64+Math.random()*.44),-.4,0,2*Math.PI);still.fill();
      }
      sparks.length=0;
      for(let i=0;i<Math.round(grains*.13);i++) {
        const flare=i%7===0;
        const glint={flare,zone:flare ? (i/7)%3 : -1};
        place(glint,t,true); sparks.push(glint);
      }
    }
    function draw(t) {
      if(!w || !h) return;
      ctx.clearRect(0,0,w,h);
      ctx.drawImage(bed,0,0);
      for(const glint of sparks) {
        if(t>=glint.start+glint.period || t<glint.start) place(glint,t,t===0);
        const phase=(t-glint.start)/glint.period;
        const flash=Math.sin(Math.PI*phase)**(glint.flare ? 3 : 2);
        const intensity=flash*glint.light;
        if(intensity<.012) continue;
        const x=glint.x*w,y=glint.y*h;
        const size=glint.size*unit*(.54+.46*flash);
        ctx.globalAlpha=intensity;
        if(glint.flare) {
          ctx.save();ctx.translate(x,y);ctx.rotate(glint.angle);
          ctx.drawImage(stars[glint.tint],-size/2,-size/2,size,size);ctx.restore();
        } else {
          ctx.fillStyle='rgb('+tints[glint.tint]+')';
          ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fill();
        }
      }
      ctx.globalAlpha=1;
    }
    return {draw,resize,destroy:()=>canvas.remove()};
  }

  window.createOverviewAtmosphere = (scene,gem) => {
    const desktop=matchMedia('(min-width:701px)');
    const layer=document.createElement('div');
    layer.className='overview-smoke-field';
    layer.setAttribute('aria-hidden','true');
    const canvas=document.createElement('canvas');
    const contour=createContour();
    let inflow, radiance, stardust, flatCanvas, flat, flatArt, flatLoading;
    let gl, program, buffer, locations;
    let textures=[], loaded, mounted=false, disposed=false, ready=false;
    let width=0, height=0, bounds=[0,0,1,1], last=[0,1,0,1,1];
    let veilOrbit=1;

    function resize() {
      const frame=scene.getBoundingClientRect(), stone=gem.getBoundingClientRect();
      width=frame.width;
      height=frame.height;
      if(!width || !height) return;
      contour.resize(stone.width,stone.height);
      bounds=[(stone.left-frame.left)/width,(stone.top-frame.top)/height,stone.width/width,stone.height/height];
      // Art is sampled at a bounded resolution. The copy stays native DOM.
      const scale=Math.min(1,1500/width,Math.sqrt(1000000/(width*height)));
      const w=Math.round(width*scale), h=Math.round(height*scale);
      if(canvas.width!==w || canvas.height!==h) {
        canvas.width=w; canvas.height=h;
      }
      if(gl) gl.viewport(0,0,w,h);
      if(flat) {
        const factor=Math.min(.8,960/width);
        flatCanvas.width=Math.max(1,Math.round(width*factor));
        flatCanvas.height=Math.max(1,Math.round(height*factor));
        flat.setTransform(flatCanvas.width/width,0,0,flatCanvas.height/height,0,0);
      }
      inflow?.resize();
      radiance?.resize();
      stardust?.resize(last[0]);
    }

    function paint() {
      if(disposed || !width || !height || document.hidden) return;
      const [t, progress, angle, growth, orbit]=last;
      stardust?.draw(t);
      inflow?.draw(t,progress,angle,growth,orbit);
      radiance?.draw(t,progress,angle,inflow?.ports ?? []);
      if(!ready) {
        if(flat) paintFlat(t,progress,angle,veilOrbit);
        return;
      }
      gl.uniform2f(locations.sceneSize,width,height);
      gl.uniform4fv(locations.gemBox,bounds);
      gl.uniform1f(locations.clock,t);
      gl.uniform1f(locations.progress,progress);
      gl.uniform1f(locations.gemAngle,angle);
      gl.uniform2f(locations.formation,growth,veilOrbit);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }

    function setup() {
      if(disposed || !gl || gl.isContextLost() || !loaded) return;
      try {
        const vertex=compile(gl,gl.VERTEX_SHADER,vertexSource);
        const fragment=compile(gl,gl.FRAGMENT_SHADER,fragmentSource);
        program=gl.createProgram();
        gl.attachShader(program,vertex); gl.attachShader(program,fragment);
        gl.linkProgram(program);
        gl.deleteShader(vertex); gl.deleteShader(fragment);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Atmosphere program unavailable');
        gl.useProgram(program);
        buffer=gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
        const pos=gl.getAttribLocation(program,'position');
        gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
        locations={};
        for(const key of ['gemBox','sceneSize','clock','progress','gemAngle','formation']) locations[key]=gl.getUniformLocation(program,key);
        for(const [i,name] of ['veil','mineral'].entries()) {
          textures.push(textureFrom(gl,loaded[i],i));
          gl.uniform1i(gl.getUniformLocation(program,name),i);
        }
        ready=true; canvas.hidden=false;
        layer.classList.remove('overview-smoke-field--still');
        flatCanvas?.remove();
        flatCanvas=flat=null;
        resize(); paint();
      } catch { fallback(); }
    }

    function paintFlat(t,progress,angle,orbit) {
      const cx=width*(bounds[0]+bounds[2]*.5),cy=height*(bounds[1]+bounds[3]*.5);
      const breath=.5+.5*Math.sin(t*.66);
      const intake=1-orbit;
      flat.clearRect(0,0,width,height);
      if(flatArt) {
        flat.globalCompositeOperation='screen';
        const w=width*(1.03+.02*breath),h=height*(1.02+.04*breath);
        const shift=w*.405*intake, x=(width-w)*(.5+.1*Math.sin(t*.29)), y=(height-h)*.5;
        const transmission=(.42+.19*breath)*(.63+.37*progress);
        flat.globalAlpha=transmission*(1-.37*intake);
        flat.drawImage(flatArt,x+shift,y,w,h);
        if(intake>.001) {
          flat.globalAlpha=transmission*.68*intake;
          flat.drawImage(flatArt,x-shift,y,w,h);
        }
        flat.globalAlpha=1;flat.globalCompositeOperation='destination-out';
        if(contour.image) {
          flat.save();
          flat.translate(cx,cy);
          flat.rotate(angle);
          const w=width*bounds[2],h=height*bounds[3];
          flat.drawImage(contour.image,-w/2,-h/2,w,h);
          flat.translate(-.36*w,.25*h);flat.scale(.33*w,.32*h);
          const clearance=flat.createRadialGradient(0,0,0,0,0,1);
          clearance.addColorStop(0,'rgba(0,0,0,.36)');
          clearance.addColorStop(.5,'rgba(0,0,0,.18)');
          clearance.addColorStop(1,'transparent');
          flat.fillStyle=clearance;flat.fillRect(-1,-1,2,2);
          flat.restore();
        }
      }
    }

    function fallback() {
      if(disposed) return;
      ready=false; canvas.hidden=true;
      if(!flatCanvas) {
        flatCanvas=document.createElement('canvas');
        flat=flatCanvas.getContext('2d');
        if(!flat) { layer.classList.add('overview-smoke-field--still'); return; }
        layer.append(flatCanvas);resize();
      }
      if(!flatLoading) flatLoading=(loaded ? Promise.resolve(loaded[0]) : imageFrom('assets/overview-veil.webp')).then(image=>{
        if(disposed) return;
        // Feather the actual image boundary once so the two approaching plumes
        // combine optically, without the rectangular edge of a translated tile.
        flatArt=document.createElement('canvas');
        const w=flatArt.width=Math.min(960,image.width),h=flatArt.height=Math.round(w*image.height/image.width);
        const pen=flatArt.getContext('2d');
        pen.drawImage(image,0,0,w,h);pen.globalCompositeOperation='destination-in';
        for(const edge of [pen.createLinearGradient(0,0,w,0),pen.createLinearGradient(0,0,0,h)]) {
          edge.addColorStop(0,'transparent');edge.addColorStop(.085,'#000');
          edge.addColorStop(.915,'#000');edge.addColorStop(1,'transparent');
          pen.fillStyle=edge;pen.fillRect(0,0,w,h);
        }
        paint();
      }).catch(()=>{});
      paint();
    }
    function lost(event) {
      event.preventDefault();
      ready=false; textures=[]; fallback();
    }
    function mount() {
      mounted=true;
      layer.append(canvas); scene.append(layer);
      inflow=window.createOverviewInflow?.(scene,gem,contour);
      radiance=window.createOverviewRadiance?.(scene,gem,contour);
      const material=document.getElementById('overview-material');
      const stone=imageFrom(material.href);
      stone.then(image => {
        if(disposed) return;
        contour.fit(image);
        stardust=createCrystalDust(gem,image);
        resize();
        paint();
      }).catch(() => {});
      try { gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'}); }
      catch { fallback(); return; }
      if(!gl) { fallback(); return; }
      canvas.addEventListener('webglcontextlost',lost);
      canvas.addEventListener('webglcontextrestored',setup);
      Promise.all([imageFrom('assets/overview-veil.webp'),stone]).then(images => {
        if(disposed) return;
        loaded=images; setup();
      }).catch(fallback);
    }

    return {
      resize,
      draw(seconds,progress,angleRadians=0,growth=1,orbit=1) {
        // The diffuse veil follows the denser streams with some inertia. Keep
        // both drawing paths in phase when rendering a still or resuming a visit.
        const delta=seconds-last[0];
        if(seconds===0 || delta<0 || orbit===0) veilOrbit=orbit;
        else veilOrbit+=(orbit-veilOrbit)*(-Math.expm1(-delta/1.65));
        last=[seconds,progress,angleRadians,growth,orbit];
        if(disposed || !desktop.matches) return;
        if(!mounted) mount();
        if(!width) resize();
        paint();
      },
      destroy() {
        disposed=true;
        inflow?.destroy();
        radiance?.destroy();
        stardust?.destroy();
        canvas.removeEventListener('webglcontextlost',lost);
        canvas.removeEventListener('webglcontextrestored',setup);
        if(gl && !gl.isContextLost()) {
          textures.forEach(texture=>gl.deleteTexture(texture));
          if(buffer) gl.deleteBuffer(buffer);
          if(program) gl.deleteProgram(program);
          gl.getExtension('WEBGL_lose_context')?.loseContext();
        }
        layer.remove();
      },
    };
  };
})();
