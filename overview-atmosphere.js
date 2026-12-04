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
      vec2 centered=uv-.5;
      // Advection varies along the open spiral. A fold can billow while
      // another one rests; this preserves the fine filaments in the source.
      float angle=(-.018+.046*sin(t*.30+uv.y*2.7))*closeup+
                   .022*sin(t*.22+1.9)*(1.-closeup)-.072*(1.-arrive);
      vec2 field=rotatePoint(centered,angle)*
        (1.+.014*sin(t*.48+uv.x*3.)-.095*(1.-arrive));
      vec2 flow=.012*vec2(
        sin(t*.46+4.7*uv.y+2.7*uv.x)+.55*sin(9.3*uv.y-3.1*uv.x-t*.32),
        cos(t*.31+4.8*uv.x-2.1*uv.y)+.49*sin(11.2*uv.x+3.4*uv.y+t*.41));
      vec2 p=.5+field+flow*(.62+closeup*.82);
      float freeEdge=smoothstep(0.,.095,uv.x)*(1.-smoothstep(.905,1.,uv.x));
      p.x=mix(uv.x,p.x,freeEdge);
      vec3 silk=smoke(p);
      vec3 scattered=.5*(smoke(p+vec2(.004,.018))+smoke(p-vec2(.006,.015)));

      vec2 crystalUV=(uv-gemBox.xy)/gemBox.zw;
      vec2 centeredGem=(crystalUV-.5)*2.;
      float radius=length(centeredGem);
      vec2 texUV=.5+.5*rotatePoint(centeredGem,-gemAngle);
      float within=step(0.,texUV.x)*step(0.,texUV.y)*step(texUV.x,1.)*step(texUV.y,1.);
      vec4 surface=texture2D(mineral,clamp(texUV,0.,1.));
      float gemCoverage=surface.a*within;
      float readable=smoothstep(.63,.87,radius);
      // Mist is behind the top of the crystal. Only the thick, near sweep
      // crosses its lower lip, between the glass and the viewer.
      float occlusion=1.-gemCoverage*(1.-closeup*readable);

      // A moving pressure crest brightens a small patch of the cut rim and
      // the adjacent plume together. Sample the actual rotating mineral so
      // the highlight follows its irregular bevels instead of drawing a ring.
      float crest=1.50+.94*sin(t*.268+.4);
      vec2 direction=centeredGem/max(radius,.001);
      vec2 key=vec2(cos(crest),sin(crest));
      float contact=pow(max(0.,dot(direction,key)),15.);
      vec2 trailingKey=vec2(cos(crest+.27),sin(crest+.27));
      float trailing=pow(max(0.,dot(direction,trailingKey)),9.);
      float coolContact=pow(max(0.,dot(direction,-key)),20.);
      float breathing=mix(farBreath,nearBreath,closeup);
      float wave=.5+.5*sin(8.*p.x-2.*p.y-t*.57);
      vec3 volume=silk*(.76+.48*breathing+.19*wave+.33*contact)+scattered*.14;
      volume*=occlusion*mix(.88,1.0,readable);
      float body=dot(silk,vec3(.24,.52,.24));
      float specks=grains((p*sceneSize+vec2(t*1.6,-t*.55))/18.,t);
      volume+=mix(vec3(.46,.68,.71),vec3(.99,.78,.55),closeup)*specks*
              smoothstep(.002,.16,body+.06*dot(scattered,vec3(.33)))*occlusion;

      float bevel=smoothstep(.74,.95,radius)*gemCoverage;
      float polish=dot(surface.rgb,vec3(.27,.50,.23));
      vec3 warmth=vec3(1.,.72,.43)*(contact*(.20+.83*nearBreath)+trailing*.14);
      vec3 cool=vec3(.43,.88,.92)*coolContact*(.12+.53*farBreath);
      float lock=smoothstep(.74,.98,progress);
      vec3 glint=(warmth+cool)*bevel*(.025+.71*polish*polish)*lock;
      gl_FragColor=vec4((volume*mix(.24,1.,arrive)+glint),1.);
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

  window.createOverviewAtmosphere = (scene,gem) => {
    const desktop=matchMedia('(min-width:701px)');
    const layer=document.createElement('div');
    layer.className='overview-smoke-field';
    layer.setAttribute('aria-hidden','true');
    const canvas=document.createElement('canvas');
    let gl, program, buffer, locations;
    let textures=[], loaded, mounted=false, disposed=false, ready=false;
    let width=0, height=0, bounds=[0,0,1,1], last=[0,1,0];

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
    }

    function paint() {
      if(disposed || !width || !height || document.hidden) return;
      if(!ready) {
        if(layer.classList.contains('overview-smoke-field--still')) {
          const breath=.5+.5*Math.sin(last[0]*.66);
          layer.style.opacity=(.6+.28*breath)*(.35+.65*last[1]);
          layer.style.backgroundSize=(103+2*breath)+'% '+(102+4*breath)+'%';
          layer.style.backgroundPosition=(50+10*Math.sin(last[0]*.29))+'% center';
        }
        return;
      }
      gl.uniform2f(locations.sceneSize,width,height);
      gl.uniform4fv(locations.gemBox,bounds);
      gl.uniform1f(locations.clock,last[0]);
      gl.uniform1f(locations.progress,last[1]);
      gl.uniform1f(locations.gemAngle,last[2]);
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
        for(const key of ['gemBox','sceneSize','clock','progress','gemAngle']) locations[key]=gl.getUniformLocation(program,key);
        for(const [i,name] of ['veil','mineral'].entries()) {
          textures.push(textureFrom(gl,loaded[i],i));
          gl.uniform1i(gl.getUniformLocation(program,name),i);
        }
        ready=true; canvas.hidden=false;
        layer.classList.remove('overview-smoke-field--still');
        layer.style.removeProperty('opacity');
        resize(); paint();
      } catch { fallback(); }
    }

    function fallback() {
      if(disposed) return;
      ready=false; canvas.hidden=true;
      layer.classList.add('overview-smoke-field--still');
    }
    function lost(event) {
      event.preventDefault();
      ready=false; textures=[]; fallback();
    }
    function mount() {
      mounted=true;
      layer.append(canvas); scene.append(layer);
      try { gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'}); }
      catch { fallback(); return; }
      if(!gl) { fallback(); return; }
      canvas.addEventListener('webglcontextlost',lost);
      canvas.addEventListener('webglcontextrestored',setup);
      const material=document.getElementById('overview-material');
      Promise.all([imageFrom('assets/overview-veil.webp'),imageFrom(material.href)]).then(images => {
        if(disposed) return;
        loaded=images; setup();
      }).catch(fallback);
    }

    return {
      resize,
      draw(seconds,progress,angleRadians=0) {
        last=[seconds,progress,angleRadians];
        if(disposed || !desktop.matches) return;
        if(!mounted) mount();
        if(!width) resize();
        paint();
      },
      destroy() {
        disposed=true;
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
