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
      float phase=fract(t*.16);
      float blend=.5+.5*cos(6.2831853*phase);
      vec2 p=upstream(field,phase-.5,closeup,arrive);
      vec2 q=upstream(field,fract(phase+.5)-.5,closeup,arrive);
      vec3 silk=mix(smoke(p),smoke(q),blend);
      vec3 scattered=mix(smoke(p+vec2(.004,.012)),smoke(q+vec2(.004,.012)),blend);

      vec2 screenGem=((uv-gemBox.xy)/gemBox.zw-.5)*2.;
      float fieldRadius=length(screenGem);
      vec2 centeredGem=screenGem/max(.012,formation.x);
      float radius=length(centeredGem);
      vec2 texUV=.5+.5*rotatePoint(centeredGem,-gemAngle);
      float within=step(0.,texUV.x)*step(0.,texUV.y)*step(texUV.x,1.)*step(texUV.y,1.);
      vec4 surface=texture2D(mineral,clamp(texUV,0.,1.));
      float gemCoverage=surface.a*within*smoothstep(.004,.034,formation.x);
      float readable=smoothstep(.63,.87,radius);
      // Backlight gives the incoming ribbons depth. The polished face
      // occludes the broad veil as soon as it reaches the cut edge.
      float occlusion=1.-gemCoverage*(1.-.12*closeup*readable);

      // A moving pressure crest brightens a small patch of the cut rim and
      // the adjacent plume together. Sample the actual rotating mineral so
      // the highlight follows its irregular bevels instead of drawing a ring.
      float crest=1.50+t*.23;
      vec2 direction=screenGem/max(fieldRadius,.001);
      vec2 key=vec2(cos(crest),sin(crest));
      float contact=pow(max(0.,dot(direction,key)),15.);
      vec2 trailingKey=vec2(cos(crest+.27),sin(crest+.27));
      float trailing=pow(max(0.,dot(direction,trailingKey)),9.);
      float coolContact=pow(max(0.,dot(direction,-key)),20.);
      float breathing=mix(farBreath,nearBreath,closeup);
      float wave=.5+.5*sin(fieldRadius*12.-3.*atan(screenGem.y,screenGem.x+.00001)+t*.72);
      vec3 volume=silk*(.76+.48*breathing+.19*wave+.33*contact)+scattered*.14;
      volume*=occlusion*mix(.88,1.0,readable);
      float body=dot(silk,vec3(.24,.52,.24));
      float specks=grains((uv*sceneSize+vec2(t*1.6,-t*.55))/18.,t);
      volume+=mix(vec3(.46,.68,.71),vec3(.99,.78,.55),closeup)*specks*
              smoothstep(.002,.16,body+.06*dot(scattered,vec3(.33)))*occlusion;

      float bevel=smoothstep(.74,.95,radius)*gemCoverage;
      float polish=dot(surface.rgb,vec3(.27,.50,.23));
      vec3 warmth=vec3(1.,.72,.43)*(contact*(.20+.83*nearBreath)+trailing*.14);
      vec3 cool=vec3(.43,.88,.92)*coolContact*(.12+.53*farBreath);
      float lock=smoothstep(.08,.86,formation.x);
      vec3 glint=(warmth+cool)*bevel*(.025+.71*polish*polish)*lock;
      // Scattered light compresses where the inflow meets, before the crystal
      // is large enough to have a reflective edge. This spot never becomes a disc.
      float gather=smoothstep(.015,.17,progress)*(1.-smoothstep(.035,.45,formation.x));
      float dist=length(field*vec2(.87,1.25));
      float scale=max(8.,min(17.,gemBox.z*sceneSize.x*.017));
      float nucleus=.36*exp(-dist*dist/(scale*scale))+
                    .085*exp(-dist*dist/(scale*scale*9.));
      vec3 seed=vec3(1.,.84,.66)*gather*nucleus;
      float suction=(1.-formation.y)*(.20+.32*exp(-fieldRadius*fieldRadius*2.));
      gl_FragColor=vec4(volume*(mix(.23,.57,arrive)+suction)+glint+seed,1.);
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

  // Measure the silhouette from the same alpha map that rotates on screen.
  // Both the incoming smoke and the light it deposits use these distances.
  function createContour() {
    const samples=new Float32Array(720).fill(.955);
    return {
      revision:0,
      fit(image) {
        const size=512, center=size/2;
        const buffer=document.createElement('canvas');
        buffer.width=buffer.height=size;
        const ctx=buffer.getContext('2d',{willReadFrequently:true});
        if(!ctx) return;
        ctx.drawImage(image,0,0,size,size);
        const rgba=ctx.getImageData(0,0,size,size).data;
        for(let i=0;i<samples.length;i++) {
          const a=i*2*Math.PI/samples.length, dx=Math.cos(a), dy=Math.sin(a);
          for(let r=center-1;r>center*.5;r-=.5) {
            const x=Math.floor(center+r*dx), y=Math.floor(center+r*dy);
            if(rgba[(y*size+x)*4+3] < 130) continue;
            samples[i]=r/center;
            break;
          }
        }
        this.revision++;
      },
      distance(angle) {
        const turns=angle/(2*Math.PI);
        const index=(turns-Math.floor(turns))*samples.length;
        const floor=Math.floor(index), fraction=index-floor;
        return samples[floor%samples.length]*(1-fraction)+samples[(floor+1)%samples.length]*fraction;
      },
    };
  }

  window.createOverviewAtmosphere = (scene,gem) => {
    const desktop=matchMedia('(min-width:701px)');
    const layer=document.createElement('div');
    layer.className='overview-smoke-field';
    layer.setAttribute('aria-hidden','true');
    const canvas=document.createElement('canvas');
    const contour=createContour();
    let inflow, radiance, flatCanvas, flat, flatArt, flatLoading;
    let gl, program, buffer, locations;
    let textures=[], loaded, mounted=false, disposed=false, ready=false;
    let width=0, height=0, bounds=[0,0,1,1], last=[0,1,0,1,1];
    let veilOrbit=1;
    const smooth=(a,b,x)=>{
      const u=Math.max(0,Math.min(1,(x-a)/(b-a)));
      return u*u*(3-2*u);
    };

    function resize() {
      const frame=scene.getBoundingClientRect(), stone=gem.getBoundingClientRect();
      width=frame.width;
      height=frame.height;
      if(!width || !height) return;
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
    }

    function paint() {
      if(disposed || !width || !height || document.hidden) return;
      const [t, progress, angle, growth, orbit]=last;
      inflow?.draw(t,progress,angle,growth,orbit);
      const polish=.70+.30*smooth(.035,.83,growth);
      radiance?.draw(t,polish,angle,inflow?.ports ?? []);
      if(!ready) {
        if(flat) paintFlat(t,progress,growth,veilOrbit);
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

    function paintFlat(t,progress,growth,orbit) {
      const cx=width*(bounds[0]+bounds[2]*.5),cy=height*(bounds[1]+bounds[3]*.5);
      const radius=Math.max(1,width*bounds[2]*.5*growth);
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
        const shadow=flat.createRadialGradient(cx,cy,radius*.66,cx,cy,radius);
        shadow.addColorStop(0,'#000');shadow.addColorStop(1,'transparent');flat.fillStyle=shadow;
        flat.fillRect(cx-radius,cy-radius,2*radius,2*radius);
      }
      const seed=smooth(.015,.17,progress)*(1-smooth(.035,.45,growth));
      flat.globalCompositeOperation='screen';
      if(seed>.001) {
        const r=Math.min(46,width*bounds[2]*.05),light=flat.createRadialGradient(cx,cy,0,cx,cy,r);
        light.addColorStop(0,`rgba(255,224,185,${seed*.64})`);
        light.addColorStop(.32,`rgba(231,185,151,${seed*.19})`);light.addColorStop(1,'transparent');
        flat.fillStyle=light;flat.fillRect(cx-r,cy-r,2*r,2*r);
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
