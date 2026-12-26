(() => {
  // Each catchment starts on a different screen edge. Angles mark actual
  // destinations on the mineral, not positions on an ellipse behind it.
  // [perimeter angle, clockwise sweep in degrees, outer reach, bend, width, light, color]
  const groups = [
    [162,41,.19,.31,.130,.96,0], [178,58,.24,.81,.107,.87,1],
    [249,110,.13,.58,.049,.51,2], [111,65,.12,.37,.061,.60,0],
    [85,82,.16,.65,.028,.36,1], [172,121,.21,.46,.038,.46,2],
    [324,95,.18,.91,.113,.91,2], [297,74,.16,.66,.068,.65,1],
    [5,115,.24,.72,.083,.74,0], [45,101,.18,.39,.074,.73,1],
    [68,78,.13,.85,.037,.43,2], [274,94,.18,.27,.032,.33,1],
  ];
  const palette = [[1.00,.77,.63],[.72,.69,1.00],[.52,.86,.94]];
  const steps=36;
  const smooth=x=>x*x*(3-2*x);
  const clamp=x=>Math.max(0,Math.min(1,x));
  const seedValue=n=>{const x=Math.sin(n*39.17+11.31)*89437.12;return x-Math.floor(x)};
  const envelopeAt=Float32Array.from({length:steps+1},(_,i)=>Math.sin(Math.PI*i/steps));

  function endGain(r,u) {
    // The parent carries the vapour onwards after a confluence. Fade the
    // joining strands and the free rim tails before their final mesh edge.
    if(r.depth) return .08+.92*smooth(clamp((1-u)/.15));
    return r.rim ? smooth(clamp((1-u)/.13)) : 1;
  }

  function makeRibbons(compact) {
    const ribbons=[];
    function add(parent,group,start,join,bow,offset,width,gain,depth) {
      const id=ribbons.length;
      ribbons.push({parent,group,start,join,bow,offset,width,gain,depth,id,
        points:new Float32Array((steps+1)*2),angles:new Float32Array(steps+1),
        radii:new Float32Array(steps+1),halfWidths:new Float32Array(steps+1),
        arc:new Float32Array(steps+1)});
      return id;
    }
    groups.forEach((g,k)=>{
      const main=add(-1,k,0,1,0,0,g[4],g[5],0);
      const count=compact ? (g[4]>.07 ? 2 : 1) : (g[4]>.07 ? 4 : 2);
      for(let j=0;j<count;j++) {
        const seed=k*17+j*7, side=(j+k)%2 ? 1 : -1;
        const start=.012+.155*seedValue(seed+11);
        const join=.42+.51*seedValue(seed+3);
        const sub=add(main,k,start,join,side*(.065+.15*seedValue(seed+4)),
          side*(.047+.14*seedValue(seed+1)),g[4]*(.26+.32*seedValue(seed+2)),
          g[5]*(.38+.26*seedValue(seed+5)),1);
        // Some strands emerge from an eddy partway across the screen,
        // while others reach the same confluence from beyond the crop.
        const toes=compact ? 0 : j%2===0 && g[4]>.06 ? 2 : 1;
        for(let n=0;n<toes;n++) {
          const sign=n ? side : -side;
          add(sub,k,.02+.29*seedValue(seed+n+7),.47+.46*seedValue(seed+n+8),
            sign*(.020+.074*seedValue(seed+n+9)),sign*(.021+.072*seedValue(seed+n+10)),
            g[4]*(.11+.115*seedValue(seed+n+12)),g[5]*(.19+.18*seedValue(seed+n+13)),2);
        }
      }
    });
    // A feeder deposits vapor into a separate, advected layer at the lip.
    // This lets material orbit repeatedly without winding an anchored inlet
    // around the entire crystal or ever needing to reset a visible strand.
    groups.forEach((g,k)=>{
      const id=add(-2,k,0,1,0,0,g[4]*.53,g[5]*.90,0);
      ribbons[id].rim=true;
    });
    return ribbons;
  }

  const vertex = `
    attribute vec4 previousWorld, targetWorld;
    attribute vec2 coordinate;
    attribute vec4 ink;
    attribute vec3 motion;
    uniform vec2 size;
    uniform float blend[12];
    varying vec3 st;
    varying vec2 flow;
    varying vec4 dye;
    void main(){
      vec4 world=mix(previousWorld,targetWorld,blend[int(motion.z)]);
      gl_Position=vec4(2.*world.x/size.x-1.,1.-2.*world.y/size.y,0.,1.);
      st=vec3(coordinate,world.w); dye=vec4(ink.rgb,ink.a*world.z); flow=motion.xy;
    }`;
  const fragment = `
    precision highp float;
    varying vec3 st;
    varying vec2 flow;
    varying vec4 dye;
    uniform sampler2D weave;
    uniform float clock,arrival,front;
    void main(){
      // The advancing texture transports actual folds and caustics along
      // the mesh, right into the contact point, even when the path rests.
      float t=clock;
      float distanceAlong=st.z;
      // Separate, gently varying transport speeds keep the photographic
      // folds moving forward through the bend as neighbouring currents pass.
      float travel=t*(.097+.035*flow.x)+.072*sin(t*(.24+.13*flow.x)+flow.y*3.1)
                   +.027*sin(t*.57-flow.y*4.7);
      float x=distanceAlong*(.86+.34*flow.x)-travel+flow.y;
      float crossflow=sin(st.x*7.5-t*.64+flow.y*5.)*.033;
      float y=clamp(st.y+crossflow*sin(st.y*3.14159),0.,1.);
      vec3 silk=texture2D(weave,vec2(x,y)).rgb;
      float density=dot(silk,vec3(.31,.48,.21));
      float warm=max(0.,silk.r-silk.b*.77);
      vec3 tone=mix(silk,density*dye.rgb*1.19,.72)+vec3(.15,.085,.023)*warm;
      float light=.50+.28*sin(t*(.42+.12*flow.x)-distanceAlong*4.6+flow.y*3.1)
                     +.21*sin(t*.73-distanceAlong*6.4-flow.y*4.2);
      float softEnds=mix(1.,.77,smoothstep(.95,1.,st.x));
      // During the first intake the brighter head travels all the way to
      // the pole. Once it arrives, the woven texture keeps flowing behind it.
      float behind=smoothstep(st.x-.065,st.x+.035,front);
      float ridge=1.-smoothstep(.0,.115,abs(front-st.x-.025));
      gl_FragColor=vec4(tone*(.90+.29*light)*dye.a*arrival*softEnds*
        (.045+.955*behind)*(1.+.62*ridge),1.);
      #ifdef PHONE_FLOW
        gl_FragColor.a = max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b));
      #endif
    }`;

  function gpuRenderer(gl,image,ribbons,compact) {
    const shaders=[];
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
      const shader=gl.createShader(type); shaders.push(shader);
      gl.shaderSource(shader,compact && type===gl.FRAGMENT_SHADER ? '#define PHONE_FLOW\n'+source : source);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error('Cannot compile inflow shader');
    }
    const program=gl.createProgram();
    for(const shader of shaders) gl.attachShader(program,shader);
    gl.linkProgram(program);
    for(const shader of shaders) gl.deleteShader(shader);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Cannot link inflow shader');
    gl.useProgram(program);
    const texture=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
    gl.generateMipmap(gl.TEXTURE_2D);

    const vertCount=ribbons.length*(steps+1)*2;
    const xy=new Float32Array(vertCount*4), uvInk=new Float32Array(vertCount*9);
    const mesh=new Uint16Array(ribbons.length*steps*6);
    let vertexIndex=0,index=0;
    for(const r of ribbons) {
      const color=palette[groups[r.group][6]], phase=seedValue(r.id*11);
      for(let j=0;j<=steps;j++) {
        for(let side=0;side<=1;side++) {
          const offset=vertexIndex*9;
          const u=j/steps;
          const emerging=smooth(Math.min(1,u/(r.depth ? .20 : .085)));
          const mixing=endGain(r,u);
          uvInk.set([u,side,...color,r.gain*emerging*mixing,phase,.15+seedValue(r.id*3)*1.75,r.group],offset);
          vertexIndex++;
        }
        if(j===steps) continue;
        const a=vertexIndex-2;
        mesh.set([a,a+1,a+2,a+2,a+1,a+3],index); index+=6;
      }
    }
    const attributes=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,attributes);
    gl.bufferData(gl.ARRAY_BUFFER,uvInk,gl.STATIC_DRAW);
    for(const [name,n,offset] of [['coordinate',2,0],['ink',4,8],['motion',3,24]]) {
      const location=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,n,gl.FLOAT,false,36,offset);
    }
    const buffers=['previousWorld','targetWorld'].map(name=>{
      const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,xy.byteLength,gl.DYNAMIC_DRAW);
      const location=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,4,gl.FLOAT,false,0,0);
      return buffer;
    });
    // Each feeder and its children occupy one contiguous slice; its rim is
    // a second slice. Keep these views for every upload over the scene's life.
    const slices=groups.map(()=>[]);
    const stride=(steps+1)*8;
    for(let i=0;i<ribbons.length;){
      const first=i,group=ribbons[i].group;
      while(i<ribbons.length && ribbons[i].group===group)i++;
      slices[group].push(xy.subarray(first*stride,i*stride));
    }
    function stage(group,target) {
      gl.bindBuffer(gl.ARRAY_BUFFER,buffers[Number(target)]);
      for(const view of slices[group])gl.bufferSubData(gl.ARRAY_BUFFER,view.byteOffset,view);
    }
    const elements=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
    const size=gl.getUniformLocation(program,'size'),clock=gl.getUniformLocation(program,'clock');
    const blend=gl.getUniformLocation(program,'blend[0]');
    const arrival=gl.getUniformLocation(program,'arrival'),front=gl.getUniformLocation(program,'front');
    gl.clearColor(0,0,0,compact?0:1);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
    return {
      xy,stage,
      paint(w,h,time,gain,head,fractions) {
        gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);gl.clear(gl.COLOR_BUFFER_BIT);
        if(!gain)return;
        gl.uniform2f(size,w,h);gl.uniform1f(clock,time);gl.uniform1f(arrival,gain);gl.uniform1f(front,head);
        gl.uniform1fv(blend,fractions);
        gl.drawElements(gl.TRIANGLES,mesh.length,gl.UNSIGNED_SHORT,0);
      },
      destroy() {
        if(gl.isContextLost()) return;
        gl.deleteBuffer(elements);buffers.forEach(buffer=>gl.deleteBuffer(buffer));gl.deleteBuffer(attributes);
        gl.deleteTexture(texture);gl.deleteProgram(program);
      }
    };
  }

  // Build softly windowed samples from the same photographic weave. Adjacent
  // stamps overlap in a complementary taper, including through tight bends.
  // Hard rectangular texture slices are especially visible near the pole.
  function smokeStamps(image,compact) {
    const cols=12, rows=compact?3:8, width=compact?40:64, height=compact?44:72, count=cols*rows;
    const sw=compact?Math.min(image.width,512):image.width;
    const sh=compact?Math.min(image.height,128):image.height;
    const source=document.createElement('canvas');
    source.width=sw*4;source.height=sh;
    const brush=source.getContext('2d',{willReadFrequently:true});
    for(let i=0;i<4;i++) {
      const reverse=i%2===0;
      brush.setTransform(reverse ? -1 : 1,0,0,1,sw*(i+Number(reverse)),0);
      brush.drawImage(image,0,0,sw,sh);
    }
    const mask=document.createElement('canvas');mask.width=width;mask.height=height;
    const wc=mask.getContext('2d');
    const falloff=wc.createLinearGradient(0,0,width,0);
    for(let j=0;j<=12;j++) {
      const opacity=Math.sin(Math.PI*j/12)**2;
      falloff.addColorStop(j/12,'rgba(255,255,255,'+opacity+')');
    }
    wc.fillStyle=falloff;wc.fillRect(0,0,width,height);
    function sample(color) {
      const atlas=document.createElement('canvas');atlas.width=cols*width;atlas.height=rows*height;
      const ac=atlas.getContext('2d',{willReadFrequently:true});
      for(let i=0;i<count;i++) {
        const x=(i%cols)*width,y=Math.floor(i/cols)*height;
        const center=sw*(1+2*i/count), span=sw*.12;
        ac.drawImage(source,center-span/2,0,span,sh,x,y,width,height);
      }
      const pixels=ac.getImageData(0,0,atlas.width,atlas.height),data=pixels.data;
      for(let i=0;i<data.length;i+=4) {
        const luma=(.31*data[i]+.48*data[i+1]+.21*data[i+2])*1.19;
        if(compact) data[i+3]=luma;
        else for(let channel=0;channel<3;channel++) data[i+channel]=.28*data[i+channel]+.72*luma*color[channel];
      }
      ac.putImageData(pixels,0,0);
      ac.globalCompositeOperation='destination-in';
      ac.fillStyle=ac.createPattern(mask,'repeat');ac.fillRect(0,0,atlas.width,atlas.height);
      return atlas;
    }
    // In canvas-only WebViews, read the weave once. Three source-in fills
    // reuse its density without three full pixel readbacks and tint loops.
    const matte=compact && sample();
    const atlases=palette.map(color=>{
      if(!compact) return sample(color);
      const tint=document.createElement('canvas');
      tint.width=matte.width;tint.height=matte.height;
      const ctx=tint.getContext('2d');
      ctx.drawImage(matte,0,0);
      ctx.globalCompositeOperation='source-in';
      ctx.fillStyle='rgb('+color.map(c=>Math.round(255*(.22+.78*c))).join(',')+')';
      ctx.fillRect(0,0,tint.width,tint.height);
      return tint;
    });
    return {atlases,count,cols,width,height};
  }

  function flatRenderer(canvas,image,ribbons,compact) {
    const ctx=canvas.getContext('2d');
    if(!ctx)return null;
    const stamps=smokeStamps(image,compact);
    const branchCounts=groups.map(()=>0);
    const paths=ribbons.filter(r=>r.depth<=1).map(r=>{
      const floats=(steps+1)*4;
      return {r,from:new Float32Array(floats),to:new Float32Array(floats),screen:new Float32Array(floats),
        fromOpacity:0,toOpacity:0,branch:r.depth ? branchCounts[r.group]++ : -1,
        phase:seedValue(r.id*11),offset:.15+seedValue(r.id*3)*1.75};
    });
    const byGroup=groups.map((_,k)=>paths.filter(path=>path.r.group===k));
    let cost=5,detail=1,previousTime;
    return {
      pixelBudget:430000,
      // Keep only the centreline and width the photographic stamps need.
      // These snapshots follow the same staggered sampling clock as WebGL.
      stage(group,target) {
        for(const path of byGroup[group]) {
          if(!target){path.from.set(path.to);path.fromOpacity=path.toOpacity;continue;}
          const {r,to}=path,arcScale=.58/Math.max(.001,r.arc[steps]);
          path.toOpacity=r.opacity;
          for(let j=0;j<=steps;j++) {
            const i=j*4,u=j/steps;
            to[i]=r.points[j*2];to[i+1]=r.points[j*2+1];to[i+2]=r.halfWidths[j];
            to[i+3]=.42*u*(1.28-.28*u)+arcScale*r.arc[j];
          }
        }
      },
      paint(w,h,time,gain,head,fractions,quality) {
        const start=performance.now();
        const dt=previousTime==null ? 0 : clamp(time-previousTime);
        previousTime=time;
        const requested=Math.min(quality,Math.max(.52,7/Math.max(1,cost)));
        detail+=(requested-detail)*(1-Math.exp(-dt*5));
        const rx=canvas.width/w,ry=canvas.height/h;
        ctx.setTransform(1,0,0,1,0,0);
        ctx.clearRect(0,0,canvas.width,canvas.height);ctx.globalCompositeOperation='lighter';
        for(const path of paths) {
          const {r,phase,offset,from,to,screen,branch}=path;
          // Under load the fine tributaries lose density gradually. Every main
          // current, its contact, and its advancing texture retain the frame clock.
          const tributary=branch<=0 ? 1 : smooth(clamp((detail-.39-.11*branch)/.20));
          const mix=fractions[r.group];
          const opacity=path.fromOpacity+(path.toOpacity-path.fromOpacity)*mix;
          if(opacity*r.gain*gain*tributary<.008)continue;
          const atlas=stamps.atlases[groups[r.group][6]];
          const travel=time*(.097+.035*phase)+.072*Math.sin(time*(.24+.13*phase)+offset*3.1)
            +.027*Math.sin(time*.57-offset*4.7);
          const stride=r.rim || r.depth ? 6 : 3;
          for(let j=0;j<=steps;j+=stride) {
            const i=j*4;
            for(let k=i;k<i+4;k++)screen[k]=from[k]+(to[k]-from[k])*mix;
          }
          for(let j=0;j<=steps;j+=stride) {
            const i=j*4,a=Math.max(0,j-stride)*4,b=Math.min(steps,j+stride)*4;
            const x=screen[i],y=screen[i+1],radius=screen[i+2];
            const dx=screen[b]-screen[a],dy=screen[b+1]-screen[a+1],length=Math.sqrt(dx*dx+dy*dy);
            const left=Math.hypot(x-screen[a],y-screen[a+1]),right=Math.hypot(screen[b]-x,screen[b+1]-y);
            const reach=Math.max(left,right)+radius;
            if(length<.1 || radius<.15 || x+reach<0 || x-reach>w || y+reach<0 || y-reach>h)continue;
            const pos=j/steps;
            const behind=smooth(clamp((head-pos+.065)/.1));
            const ridge=1-smooth(clamp(Math.abs(head-pos-.025)/.115));
            const emerging=smooth(clamp(pos/(r.depth ? .20 : .085)));
            const alpha=Math.min(1,opacity*r.gain*gain*tributary*emerging*endGain(r,pos)*(.045+.955*behind)*(1+.62*ridge));
            if(alpha<.008)continue;
            const u=(screen[i+3]*(.86+.34*phase)-travel+offset)%2;
            const index=((u+2)%2)*stamps.count/2,tile=Math.floor(index),fraction=index-tile;
            ctx.setTransform(rx*dx/length,ry*dy/length,-rx*dy/length,ry*dx/length,rx*x,ry*y);
            const sampleWidth=j===steps ? stamps.width/2 : stamps.width;
            const sampleStart=j===0 ? stamps.width/2 : 0;
            for(let k=0;k<2;k++) {
              const id=(tile+k)%stamps.count;
              const weight=alpha*(k ? fraction : 1-fraction);
              if(weight<.004)continue;
              ctx.globalAlpha=weight;
              ctx.drawImage(atlas,(id%stamps.cols)*stamps.width+sampleStart,Math.floor(id/stamps.cols)*stamps.height,
                sampleWidth-sampleStart,stamps.height,-left,-radius,left+right,radius*2);
            }
          }
        }
        ctx.globalAlpha=1;
        cost+=(performance.now()-start-cost)*.10;
      },
      destroy(){}
    };
  }

  const createOverviewInflow=(scene,gem,contour,requestPaint,surface)=>{
    const compact=typeof requestPaint==='function';
    const ribbons=makeRibbons(compact);
    const mains=ribbons.filter(r=>r.parent===-1);
    const byGroup=groups.map((_,k)=>ribbons.filter(r=>r.group===k));
    const ports=groups.map(g=>({angle:g[0]*Math.PI/180,strength:0,color:palette[g[6]]}));
    // The two broad feeders leave a reflection on the shoulder where they
    // arrive. The rest of their light continues clockwise with the rim wisps.
    ports.push(...ports.slice(0,2).map(port=>({...port})));
    const previousLights=ports.map(port=>({...port}));
    const targetLights=ports.map(port=>({...port}));
    const field=groups.map((g,k)=>({
      inlet:g[0]*Math.PI/180,fullSweep:g[1]*Math.PI/180,
      variety:seedValue(k*23+7),seed:k*1.7,
      headings:new Float64Array(steps+1),response:new Float32Array(steps+1),
      rimGain:0,breath:1
    }));
    let canvas,renderer,gl,loaded,disposed=false,frameWidth=0,frameHeight=0;
    let cx=0,cy=0,gemRadius=0,last=[0,1,0,1,1],orbitPhase=0;

    const interval=.20;
    const due=new Float64Array(groups.length);
    const fractions=new Float32Array(groups.length);
    let meshRevision=-1,lastPaint=-Infinity,quality=1,redraw=false;

    function resize(ratio) {
      if(Number.isFinite(ratio) && ratio>0)quality=Math.min(1,ratio);
      // On narrow screens the entire plane is turned 90 degrees. Use its
      // untransformed local dimensions, even during a page transition.
      const stage=compact ? {width:scene.clientWidth,height:scene.clientHeight} : scene.getBoundingClientRect();
      const stone=compact ? {height:gem.clientHeight} : gem.getBoundingClientRect();
      const x=compact ? stage.width/2 : stone.left-stage.left+stone.width/2;
      const y=compact ? stage.height/2 : stone.top-stage.top+stone.height/2;
      if(frameWidth!==stage.width || frameHeight!==stage.height || gemRadius!==stone.height/2 ||
          cx!==x || cy!==y)meshRevision=-1;
      frameWidth=stage.width;frameHeight=stage.height;gemRadius=stone.height/2;cx=x;cy=y;
      if(!canvas || !frameWidth || !frameHeight)return;
      const budget=compact ? (renderer?.xy ? 300000 : 160000) : renderer?.pixelBudget ?? 970000;
      const scale=quality*Math.min(1,1450/frameWidth,Math.sqrt(budget/(frameWidth*frameHeight)));
      const width=Math.max(1,Math.round(frameWidth*scale)),height=Math.max(1,Math.round(frameHeight*scale));
      if(canvas.width!==width || canvas.height!==height){canvas.width=width;canvas.height=height;redraw=true;}
    }

    function updateField(k,t,p,age,clock) {
      const g=groups[k],port=targetLights[k];
      const f=field[k],smallSweep=f.fullSweep*.17;
      for(let j=0;j<=steps;j++){
        const u=j/steps,remaining=1-u,envelope=envelopeAt[j];
        // Angular momentum is transferred at the mineral first. The
        // upstream delay and slower response prevent the whole sheet from
        // turning at the end of the entrance. The critically damped ramp
        // starts with zero velocity and remains bounded for every cycle.
        const lag=remaining*remaining*(3.6+1.5*f.variety);
        const x=Math.max(0,age-lag)/(1.65+remaining*2.9+.48*f.variety);
        const response=x>18 ? 1 : 1-(1+x)*Math.exp(-x);
        f.response[j]=response;
        const flutter=.047*Math.sin(u*5.6-t*.26+k)*envelope*envelope;
        const phase=.74*u+.26*u*u+flutter;
        const opening=(.17*Math.sin(u*5.7+k*1.3-t*.21)+.09*Math.cos(u*3.6-k))*envelope;
        const outside=.032*Math.sin(age*(.105+.06*f.variety)+f.seed-u*2)+
          .020*Math.sin(age*.071+u*5.1-f.seed*.7);
        const fold=.10*envelope*Math.sin(6.4*u-age*(.30+.12*f.variety)+f.seed)+
          .035*u*Math.sin(age*.18+3*u-f.seed);
        f.headings[j]=f.inlet-smallSweep*(1-phase)+(1-response)*opening+
          response*(outside+fold+f.fullSweep*(.57+.12*f.variety)*u*u*(.64+.36*u));
      }
      // Passing wisps at the rim have different velocities and densities.
      // Their angles advance without modulo; the flow never jumps to a
      // different inlet when a wisp crosses the angular origin.
      const drift=(.20+.09*f.variety)*(Math.sin(clock*(.92+.24*f.variety)+f.seed)-Math.sin(f.seed))
        +.072*(Math.sin(clock*1.83-f.seed)-Math.sin(-f.seed));
      port.angle=f.inlet+clock*(.76+.51*f.variety)+drift;
      const phase=.15+seedValue(mains[k].id*3)*1.75;
      const crest=.50+.28*Math.sin(t*(.42+.12*seedValue(mains[k].id*11))-4.6+phase*3.1)
        +.21*Math.sin(t*.73-6.4-phase*4.2);
      const feed=Math.exp(2.1*(Math.cos(port.angle-f.headings[steps]-.34)-1));
      const breathe=.52+.26*Math.sin(age*(.39+.12*f.variety)+f.seed)+.19*Math.sin(age*.23-f.seed);
      const coupling=f.response[steps];
      const lowerLedge=Math.max(0,Math.cos(port.angle-2.43))**6;
      f.rimGain=coupling*(.25+.58*feed+.29*breathe)*(1-.32*lowerLedge);
      f.breath=1+coupling*(-.18+.26*Math.sin(age*(.22+.13*f.variety)+f.seed)+
        .11*Math.sin(age*.14-f.seed*.77));
      port.strength=g[5]*(.42+.47*crest*crest)*smooth(Math.min(1,p*1.25))*
        (1+coupling*(-.46+.37*feed+.20*breathe))*(1-.23*lowerLedge);
      if(k<2) {
        const shoulder=targetLights[groups.length+k];
        shoulder.angle=f.headings[steps];
        shoulder.strength=port.strength*.35;
        port.strength*=.65;
      }
    }

    function geometry(k,time,rotation,growth) {
      const scale=Math.min(frameWidth,frameHeight), vertices=renderer.xy;
      const surfaceRadius=gemRadius*growth;
      for(const r of byGroup[k]) {
        if(!vertices && r.depth>1) continue;
        let write=r.id*(steps+1)*8;
        const g=groups[r.group],points=r.points,parent=r.parent<0?null:ribbons[r.parent];
        const f=field[r.group],endAngle=f.headings[steps],sourceAngle=f.headings[0];
        r.opacity=r.rim ? f.rimGain : f.breath;
        if(r.rim && !r.opacity){
          const end=write+(steps+1)*8;
          vertices?.fill(0,write,end);continue;
        }
        const ca=Math.cos(sourceAngle),sa=Math.sin(sourceAngle);
        const xLimit=(ca>=0 ? frameWidth-cx : cx)/Math.max(.0001,Math.abs(ca));
        const yLimit=(sa>=0 ? frameHeight-cy : cy)/Math.max(.0001,Math.abs(sa));
        const edgeRadius=Math.max(0,surfaceRadius*contour.distance(endAngle-rotation)-Math.min(1.3,surfaceRadius*.04));
        const sourceRadius=Math.max(Math.min(xLimit,yLimit)*(1+g[2]),gemRadius*(1.55+g[2]));
        const travel=sourceRadius-edgeRadius;
        // Build each curve backward from its destination. This keeps every
        // station clockwise and closer than the previous one, including along
        // the short irregularities of a real cut instead of a nominal circle.
        for(let j=steps;j>=0;j--) {
          const u=j/steps,remaining=1-u,envelope=envelopeAt[j];
          let a,radius;
          const coupled=f.response[j];
          if(r.rim) {
            const span=.75+.61*f.variety+.13*Math.sin(time*.24+f.seed);
            a=targetLights[k].angle+(u-.80)*span;
            // The trailing fold sits further out, then settles onto the
            // bevel. It can pass an inlet with no pull on the distant source.
            const tail=remaining*remaining*(.048+.018*Math.sin(u*7.-time*.52+f.seed));
            radius=surfaceRadius*(contour.distance(a-rotation)+.003+tail);
          } else if(!parent) {
            a=f.headings[j];
            const grazing=.14*remaining+.86*Math.pow(remaining,1.44+g[3]*.35);
            radius=edgeRadius+travel*(remaining+(grazing-remaining)*coupled);
          } else {
            // Children travel on the same turning sheet. Their angle and
            // radius both meet the parent tangentially at the shared junction.
            const sample=(r.start+(r.join-r.start)*u)*steps,base=Math.floor(sample);
            const next=Math.min(steps,base+1),part=sample-base;
            const a0=parent.angles[base],r0=parent.radii[base];
            const plume=remaining*remaining;
            const flutter=.10*Math.sin(6*u-time*.34+r.id)*envelope;
            a=a0+(parent.angles[next]-a0)*part+
              plume*(r.offset*.83+2.1*r.bow*u+flutter/(r.depth+1));
            radius=r0+(parent.radii[next]-r0)*part+
              scale*plume*(r.offset+2.7*r.bow*u+.023*envelope*Math.sin(r.id-time*.19));
          }
          if(!r.rim && j<steps && coupled>0) {
            const limit=Math.min(a,r.angles[j+1]-(parent ? .00085 : .008));
            a+=coupled*(limit-a);
          }
          if(!r.rim && j<steps) {
            const surface=surfaceRadius*contour.distance(a-rotation);
            radius=Math.max(radius,r.radii[j+1]+(parent ? .2 : .42),surface+remaining*1.8);
          }
          r.angles[j]=a;r.radii[j]=radius;
          points[j*2]=cx+Math.cos(a)*radius;points[j*2+1]=cy+Math.sin(a)*radius;
          const original=.5+.5*Math.cos(u*6.4-time*.42+r.id*1.2);
          const billow=.50+.33*Math.cos(u*5.2-time*(.28+.13*f.variety)+r.id*.81)+
            .15*Math.sin(u*8.4-time*.19+r.id*1.17);
          const tide=original+coupled*(billow-original);
          const spread=(.33+.73*Math.sin(Math.PI*(u*.81+.12)))*(.76+.39*tide);
          const tip=1-(parent ? .80 : .56)*smooth(Math.max(0,(u-.7)/.3));
          const inlet=parent ? .08+.92*smooth(Math.min(1,u/.20)) : 1;
          const pole=parent ? 1 : 1-.96*(1-smooth(clamp(growth*5)))*smooth(clamp((u-.62)/.38));
          r.halfWidths[j]=scale*r.width*.5*spread*tip*inlet*pole;
          if(r.rim)r.halfWidths[j]*=envelope**.85;
        }
        // Parameter-space sections bunch together near a tight bevel. Measure
        // the bent sheet so its photographic folds continue past the turn.
        for(let j=1;j<=steps;j++) {
          const dx=points[2*j]-points[2*j-2],dy=points[2*j+1]-points[2*j-1];
          r.arc[j]=r.arc[j-1]+Math.sqrt(dx*dx+dy*dy);
        }
        const arcScale=.58/Math.max(.001,r.arc[steps]);
        for(let j=0;j<=steps;j++) {
          const prev=Math.max(0,j-1)*2,next=Math.min(steps,j+1)*2;
          const dx=points[next]-points[prev],dy=points[next+1]-points[prev+1];
          if(j>0 && j<steps) {
            const ax=points[j*2]-points[prev],ay=points[j*2+1]-points[prev+1];
            const bx=points[next]-points[j*2],by=points[next+1]-points[j*2+1];
            const la=r.arc[j]-r.arc[j-1], lb=r.arc[j+1]-r.arc[j];
            const dot=(ax*bx+ay*by)/Math.max(.0001,la*lb);
            const bend=Math.sqrt(Math.max(0,2-2*dot));
            // Offset curves fold back across themselves below this local
            // radius. Thin the narrow side-eddy naturally through the bend.
            r.halfWidths[j]=Math.min(r.halfWidths[j],.78*Math.min(la,lb)/Math.max(.001,bend));
          }
          if(!vertices)continue;
          const m=r.halfWidths[j]/Math.max(.001,Math.sqrt(dx*dx+dy*dy));
          const u=j/steps, distanceAlong=.42*u*(1.28-.28*u)+arcScale*r.arc[j];
          for(let side=-1;side<=1;side+=2){
            let x=points[j*2]-dy*m*side, y=points[j*2+1]+dx*m*side;
            // At the last bend, even the wide outside edge stops on the
            // irregular silhouette. It never becomes a band across the copy.
            const vx=x-cx,vy=y-cy,rr=Math.sqrt(vx*vx+vy*vy);
            if(rr<surfaceRadius*contour.maximum+.01){
              const edge=surfaceRadius*contour.distance(Math.atan2(vy,vx)-rotation)-2;
              if(rr<edge){const s=edge/Math.max(1,rr);x=cx+vx*s;y=cy+vy*s;}
            }
            vertices[write++]=x;vertices[write++]=y;vertices[write++]=r.opacity;vertices[write++]=distanceAlong;
          }
        }
      }
    }

    function interpolateLight(index,fraction) {
      const from=previousLights[index],to=targetLights[index],visible=ports[index];
      visible.angle=from.angle+(to.angle-from.angle)*fraction;
      visible.strength=from.strength+(to.strength-from.strength)*fraction;
    }
    function saveLights(k) {
      Object.assign(previousLights[k],targetLights[k]);
      if(k<2)Object.assign(previousLights[groups.length+k],targetLights[groups.length+k]);
    }

    function paint() {
      if(!renderer || disposed || !frameWidth || !gemRadius || !contour.revision || (!surface && document.hidden))return;
      const [time,progress,rotation,growth,orbit]=last;
      const reset=meshRevision!==contour.revision || time<lastPaint || time-lastPaint>.5;
      if(!reset && !redraw && time===lastPaint)return;
      const staticPose=time===0 && progress===1 && orbit===1;
      const age=staticPose ? 21 : orbitPhase*(43/(2*Math.PI)),clock=staticPose ? .8 : orbitPhase;
      // Sample each feeder together with its children and rim, spreading the
      // twelve updates over 200 ms. In between, the GPU moves its entire sheet
      // and the contact light in phase, while the weave advances every frame.
      for(let k=0;k<groups.length;k++){
        if(reset || time+.00001>=due[k]) {
          if(!reset){renderer.stage(k,false);saveLights(k);}
          updateField(k,time,progress,age,clock);
          geometry(k,time,rotation,growth);
          renderer.stage(k,true);
          if(reset){renderer.stage(k,false);saveLights(k);}
          if(reset)due[k]=time+interval*(k+1)/groups.length;
          else due[k]+=interval*(1+Math.floor(Math.max(0,time-due[k])/interval));
        }
        const fraction=reset ? 1 : clamp(1+(time-due[k])/interval);
        fractions[k]=fraction;
        interpolateLight(k,fraction);
        if(k<2)interpolateLight(groups.length+k,fraction);
      }
      redraw=false;
      meshRevision=contour.revision;lastPaint=time;
      const head=.12+1.06*smooth(clamp(progress/.17));
      renderer.paint(frameWidth,frameHeight,time,.57+.43*smooth(clamp(progress/.22)),head,fractions,quality);
    }
    function newCanvas() {
      const el=document.createElement('canvas');
      el.className='overview-inflow';el.setAttribute('aria-hidden','true');
      return el;
    }
    function releaseRenderer() {
      canvas?.removeEventListener('webglcontextlost',useFlatCanvas);
      renderer?.destroy();renderer=null;meshRevision=-1;
      if(gl && !gl.isContextLost()) gl.getExtension('WEBGL_lose_context')?.loseContext();
      gl=null;
    }
    function useFlatCanvas() {
      if(disposed)return;
      const old=canvas;
      releaseRenderer();
      // Context type is permanent for a canvas. Keep the operator's time
      // and contour, and swap just its drawing surface in the same layer.
      canvas=newCanvas();
      renderer=flatRenderer(canvas,loaded,ribbons,compact);
      if(!renderer){old?.remove();return;}
      if(old?.isConnected)old.replaceWith(canvas);
      else scene.append(canvas);
      resize();paint();
    }
    function install() {
      if(disposed)return;
      canvas=surface?.canvas || newCanvas();
      try{
        gl=canvas.getContext('webgl',{alpha:compact,depth:false,stencil:false,antialias:false,powerPreference:'low-power'});
        if(gl)renderer=gpuRenderer(gl,loaded,ribbons,compact);
      }catch{}
      if(surface){
        if(!renderer)throw Error('No offscreen inflow');
        resize();paint();
        return;
      }
      if(!renderer){useFlatCanvas();return;}
      canvas.addEventListener('webglcontextlost',useFlatCanvas,{once:true});
      scene.append(canvas);resize();paint();
    }
    let img;
    if(surface)loaded=surface.weave;
    else {
      img=new Image();
      img.onload=()=>{
        if(disposed) return;
        loaded=img;
        if(compact) requestPaint();
        else install();
      };
      img.src='assets/overview-inflow-weave.webp';
    }
    return {
      ports, resize,
      draw(t,p,angle=0,growth=1,orbit=1){
        growth=clamp(growth);
        orbit=growth===1 ? clamp(orbit) : 0;
        if(!orbit || t<last[0])orbitPhase=0;
        else if(last[4]>0)orbitPhase+=Math.max(0,t-last[0])*(last[4]+orbit)*.5*(Math.PI*2/43);
        if(t===last[0] && (p!==last[1] || angle!==last[2] || growth!==last[3] || orbit!==last[4]))meshRevision=-1;
        last=[t,p,angle,growth,orbit];
        if(compact && loaded && !canvas) install();
        else paint();
      },
      destroy(){disposed=true;if(img)img.onload=null;releaseRenderer();canvas?.remove?.();canvas=null;loaded=null;}
    };
  };
  if(typeof document!=='undefined'){
    window.createOverviewInflow=createOverviewInflow;
    return;
  }
  // On phones the same renderer can run in a dedicated worker. Only a
  // resize transmits the contour. The clock comes from the profile.
  const stage={},mineral={};
  const contour={
    distance(angle){
      const t=angle/(Math.PI*2),x=(t-Math.floor(t))*this.samples.length;
      const i=Math.floor(x),r=x-i,n=this.samples.length;
      return this.samples[i%n]*(1-r)+this.samples[(i+1)%n]*r;
    }
  };
  let flow,weave;
  const fallback=()=>postMessage({fallback:true});
  self.onmessage=async({data})=>{
    try{
      if(data.canvas){
        const canvas=data.canvas;
        canvas.addEventListener('webglcontextlost',fallback,{once:true});
        const response=await fetch('assets/overview-inflow-weave.webp');
        if(!response.ok)throw Error('Missing weave');
        weave=await createImageBitmap(await response.blob());
        flow=createOverviewInflow(stage,mineral,contour,()=>{},{canvas,weave});
        postMessage({ready:true});
      }else if(data.size){
        const {w,h,diameter,quality,revision,maximum,samples}=data.size;
        stage.clientWidth=w;stage.clientHeight=h;mineral.clientHeight=diameter;
        Object.assign(contour,{samples,revision,maximum});
        flow.resize(quality);
      }else if(data.frame){
        flow.draw(...data.frame);
        if(weave){weave.close();weave=null}
        postMessage({ports:flow.ports});
      }
    }catch{fallback()}
  };
})();
