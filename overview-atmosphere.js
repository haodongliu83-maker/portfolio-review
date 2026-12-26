(() => {
  // The veil bends on a coarse mesh. Only the image lookup and the precise
  // mineral silhouette need to run at the resolution of the smoke canvas.
  const vertexSource = `
    attribute vec2 position;
    uniform vec4 gemBox;
    uniform vec2 sceneSize;
    uniform float clock, progress, gemAngle, intake;
    varying vec4 veilCoords;
    varying vec2 stoneUV;
    varying vec2 light;

    vec2 rotatePoint(vec2 p, float a) {
      float c=cos(a), s=sin(a);
      return vec2(c*p.x-s*p.y,s*p.x+c*p.y);
    }
    void main() {
      vec2 uv=vec2(position.x,-position.y)*.5+.5;
      vec2 origin=gemBox.xy+.5*gemBox.zw;
      vec2 field=(uv-origin)*sceneSize;
      vec2 stoneSize=gemBox.zw*sceneSize;
      stoneUV=.5+rotatePoint(field,-gemAngle)/stoneSize;
      vec2 radius=2.*field/stoneSize;
      float feed=intake*exp(-dot(radius,radius)*.9);
      float nearSide=smoothstep(.24,.86,uv.y+.2*(.48-uv.x));

      // Local changes travel through the veil. Neighbouring folds meet the
      // current at different times and the broad eddies evolve between passes.
      float eddy=sin(dot(uv,vec2(5.8,3.7))-clock*.243
                   +.68*sin(uv.y*4.1+clock*.097));
      float crossflow=sin(dot(uv,vec2(-3.2,7.1))+clock*.193+.58*eddy);
      float phase=fract(clock*.118+dot(uv,vec2(.38,-.25))+.12*eddy);
      float a=phase-.5, b=fract(phase+.5)-.5;
      vec2 drift=vec2(.011*crossflow,.013*eddy+.006*sin(uv.x*6.-clock*.131));
      vec2 direction=field/max(length(field),3.);
      vec2 source=field+direction*stoneSize.x*.52*feed;
      vec2 pivot=rotatePoint(source,-.45*feed+.028*eddy);
      vec2 travel=(vec2(-pivot.y,pivot.x)*(-.24-.09*nearSide-.45*feed)
                   +pivot*.11+direction*stoneSize.x*.18*feed)/sceneSize;
      vec2 base=origin+pivot/sceneSize+drift;
      veilCoords=vec4(base+a*travel,base+b*travel);
      light.x=.5+.5*cos(6.2831853*phase);
      vec2 key=vec2(cos(1.5+clock*.23),sin(1.5+clock*.23));
      float contact=pow(max(0.,dot(direction,key)),15.);
      float density=1.13+.14*eddy+.10*crossflow+.31*contact;
      light.y=density*(mix(.23,.57,smoothstep(.04,.93,progress))+.20*intake+.32*feed);
      gl_Position=vec4(position,0.,1.);
    }`;

  const fragmentSource = `
    precision highp float;
    uniform sampler2D veil, mineral;
    varying vec4 veilCoords;
    varying vec2 stoneUV;
    varying vec2 light;

    vec3 smoke(vec2 p) {
      float edge=smoothstep(-.02,.015,p.y)*(1.-smoothstep(.985,1.02,p.y));
      return texture2D(veil,p).rgb*edge;
    }
    void main() {
      float clear=1.;
      if(all(greaterThanEqual(stoneUV,vec2(0.))) && all(lessThanEqual(stoneUV,vec2(1.)))) {
        clear-=texture2D(mineral,stoneUV).a;
      }
      vec2 ledge=(stoneUV-vec2(.14,.75))/vec2(.33,.32);
      clear*=.64+.36*smoothstep(0.,1.,dot(ledge,ledge));
      vec3 volume=mix(smoke(veilCoords.xy),smoke(veilCoords.zw),light.x);
      gl_FragColor=vec4(volume*(light.y*clear),1.);
    }`;

  function veilMesh() {
    const columns=40, rows=24, vertices=[];
    for(let y=0;y<rows;y++) {
      const top=1-2*y/rows, bottom=1-2*(y+1)/rows;
      if(y) vertices.push(-1,top);
      for(let x=0;x<=columns;x++) {
        const left=2*x/columns-1;
        vertices.push(left,top,left,bottom);
      }
      if(y+1<rows) vertices.push(1,bottom);
    }
    return new Float32Array(vertices);
  }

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

  // The phone never needs to synchronously decode or read back the 1664 x
  // 886 mineral on the first swipe. These are its measured alpha bounds.
  // Radii in 1/1024 of a half-side in unit-square space, 640 directions
  // clockwise from +X, threshold 90. Dust uses 160 x 85, threshold 128.
  const phoneOutline = {
    radii: [1001,1001,1001,1001,1002,1002,1003,1003,1004,1005,1006,1007,1008,1009,1011,1012,1014,1015,1015,1016,1018,1020,1023,1025,1027,1030,1033,1038,1038,1041,1039,1043,
      1043,1044,1045,1047,1045,1047,1046,1047,1044,1046,1048,1046,1048,1048,1048,1051,1052,1055,1058,1059,1063,1065,1069,1071,1075,1077,1082,1085,1088,1096,1099,1100,
      1104,1106,1107,1112,1114,1117,1122,1125,1131,1132,1134,1133,1138,1133,1128,1124,1115,1111,1110,1110,1107,1105,1100,1099,1095,1094,1091,1083,1081,1078,1076,1070,
      1068,1059,1058,1052,1047,1044,1044,1036,1037,1035,1030,1031,1030,1031,1033,1032,1034,1028,1028,1030,1025,1025,1020,1018,1019,1014,1015,1018,1014,1011,1007,1003,
      1000,996,993,990,987,984,984,976,968,961,959,951,949,947,945,943,947,945,949,953,952,956,955,954,953,952,951,946,945,945,945,944,
      944,950,950,950,950,951,951,947,948,943,944,940,936,937,934,935,937,933,935,937,936,936,938,938,940,948,951,958,966,975,988,996,
      1005,1013,1022,1031,1040,1049,1053,1053,1057,1062,1061,1066,1069,1069,1074,1079,1090,1096,1102,1113,1115,1119,1120,1119,1116,1116,1118,1111,1113,1114,1115,1116,
      1112,1113,1112,1114,1114,1114,1114,1112,1108,1104,1100,1092,1089,1081,1079,1075,1068,1065,1064,1061,1061,1056,1054,1055,1054,1051,1053,1050,1047,1048,1046,1046,
      1042,1041,1038,1037,1034,1029,1026,1024,1021,1017,1018,1016,1012,1008,1005,1004,998,992,989,984,981,979,977,972,972,968,966,965,966,964,963,960,
      961,960,962,959,964,964,963,963,966,969,969,972,972,978,979,982,985,986,988,989,993,992,993,992,991,993,992,994,994,994,996,996,
      998,998,999,999,999,1000,1000,1001,1004,1005,1006,1007,1008,1009,1011,1010,1011,1010,1009,1009,1006,1005,1005,1002,1002,1002,1002,999,997,998,998,991,
      989,990,989,987,986,988,989,988,988,990,992,994,994,997,997,1000,1000,1004,1007,1011,1012,1016,1018,1017,1016,1018,1016,1016,1019,1019,1020,1021,
      1024,1026,1030,1030,1034,1040,1045,1048,1054,1060,1064,1071,1074,1076,1082,1085,1091,1095,1100,1104,1110,1110,1108,1109,1105,1099,1104,1101,1101,1104,1107,1113,
      1119,1123,1128,1132,1137,1141,1144,1147,1145,1145,1138,1131,1115,1095,1079,1060,1044,1033,1023,1012,1002,992,982,972,962,958,956,947,943,934,920,911,
      897,883,875,862,853,848,840,832,830,822,820,820,818,816,814,818,816,817,821,819,818,822,821,820,819,819,818,817,817,817,816,816,
      816,816,811,811,812,807,803,803,799,794,795,791,787,789,790,789,790,792,799,801,803,800,799,797,799,794,797,794,797,797,795,799,
      800,798,799,803,807,808,817,822,829,838,843,851,861,866,874,879,882,888,892,898,902,906,917,924,929,941,951,959,970,978,984,990,
      999,1011,1020,1027,1034,1042,1050,1061,1069,1078,1088,1097,1099,1104,1110,1108,1112,1108,1107,1110,1107,1105,1106,1104,1100,1102,1104,1101,1101,1099,1097,1098,
      1091,1093,1089,1086,1085,1082,1077,1075,1073,1068,1061,1060,1056,1052,1046,1042,1041,1036,1030,1028,1025,1022,1018,1015,1016,1012,1010,1008,1007,1005,1004,1003,
      1005,1001,1001,1000,1000,999,997,999,999,997,997,997,995,996,997,997,996,999,998,999,1000,999,1001,1002,1002,1001,1003,1002,1002,1001,1001,1001],
    low: [85,85,35,33,32,31,30,29,27,25,23,21,20,19,18,17,16,14,12,11,9,8,8,8,7,7,7,6,5,4,3,3,
      2,2,2,2,2,2,2,3,3,3,4,4,4,4,5,5,5,5,5,5,6,6,6,6,6,7,7,8,8,8,8,9,
      9,9,9,9,9,9,9,9,9,9,9,8,8,8,9,9,9,9,9,9,9,10,10,10,10,10,10,10,10,10,10,11,
      11,11,11,11,11,11,11,11,11,11,10,10,10,10,10,10,10,10,10,10,10,10,9,9,9,9,9,9,9,9,9,9,
      9,9,9,9,9,9,9,9,9,9,9,9,9,10,11,11,12,13,13,14,15,16,18,19,23,27,29,32,35,37,85,85],
    high: [84,84,44,47,48,50,51,52,54,56,60,63,65,66,67,68,69,70,71,72,73,74,75,76,77,78,78,78,79,79,80,80,
      80,81,81,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,82,81,81,81,81,80,80,80,80,80,
      80,80,80,80,80,80,80,80,80,81,81,81,81,81,81,81,81,81,81,81,81,81,81,81,81,81,81,80,80,80,80,80,
      80,81,81,81,81,81,81,81,81,81,81,81,81,81,81,80,80,80,80,80,80,79,79,79,79,78,78,78,78,78,78,78,
      77,77,77,77,77,77,76,76,76,76,75,75,75,74,74,74,74,73,73,72,70,69,68,65,63,61,60,58,57,55,84,84],
    rows:85
  };
  const knownMineral=image=>image.naturalWidth===1664 && image.naturalHeight===886;
  // Angles and distances are measured in the on-screen plate, in units of
  // half its displayed height. This remains accurate if a narrower screen stretches the image.
  function createContour(compact=false) {
    const samples=new Float32Array(compact ? 512 : 1024);
    const tau=2*Math.PI;
    let alpha,w=0,h=0,aspect=0,outline;
    const contour={
      revision:0, maximum:0, image:null,
      fit(image) {
        if (compact && knownMineral(image)) {
          contour.image=image;
          outline=phoneOutline.radii;
          sample();
          return;
        }
        const buffer=document.createElement('canvas');
        w=buffer.width=Math.min(compact ? 448 : 900,image.naturalWidth);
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
      if(!(alpha || outline) || !aspect) return;
      let maximum=0;
      for(let i=0;i<samples.length;i++) {
        const angle=i*tau/samples.length;
        const dx=Math.cos(angle)/aspect,dy=Math.sin(angle);
        if(outline) {
          const turn=Math.atan2(dy,dx)/tau;
          const p=(turn-Math.floor(turn))*outline.length;
          const index=Math.floor(p), f=p-index;
          const d=(outline[index%outline.length]*(1-f)+outline[(index+1)%outline.length]*f)
            /(1024*Math.hypot(dx,dy));
          samples[i]=d;
          maximum=Math.max(maximum,d);
          continue;
        }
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
  function createCrystalDust(gem,image,compact=false) {
    const layer=document.createElement('div');
    const bed=document.createElement('canvas');
    const canvas=document.createElement('canvas');
    const still=bed.getContext('2d');
    const ctx=canvas.getContext('2d');
    if(!ctx || !still) return;
    layer.className='overview-stardust';
    layer.setAttribute('aria-hidden','true');
    for(const surface of [bed,canvas]) {
      Object.assign(surface.style,{position:'absolute',inset:'0',width:'100%',height:'100%'});
      layer.append(surface);
    }

    // Read the upper and lower facets. Sample in crystal space so even the
    // sloped shoulder and the narrow tips contain inclusions.
    const scan=document.createElement('canvas');
    scan.width=160;
    scan.height=Math.max(1,Math.round(scan.width*image.naturalHeight/image.naturalWidth));
    let pixels;
    if(!compact || !knownMineral(image) || scan.height!==phoneOutline.rows) {
      const sample=scan.getContext('2d');
      if(!sample) return;
      sample.drawImage(image,0,0,scan.width,scan.height);
      pixels=sample.getImageData(0,0,scan.width,scan.height).data;
    }
    const columns=[];
    const top=new Float32Array(scan.width), bottom=new Float32Array(scan.width);
    for(let x=0;x<scan.width;x++) {
      let first=phoneOutline.low[x],last=phoneOutline.high[x];
      if(pixels) {
        first=0;last=scan.height-1;
        while(first<=last && pixels[(first*scan.width+x)*4+3]<128) first++;
        while(last>=first && pixels[(last*scan.width+x)*4+3]<128) last--;
      }
      if(last<first) continue;
      top[x]=first/scan.height;
      bottom[x]=(last+1)/scan.height;
      // Weight columns by their visible area, so the points at the ends of
      // the cut have the same density as points in the wide central face.
      for(let y=first;y<=last;y++) columns.push(x);
    }
    if(!columns.length) return;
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
    const dots=tints.map(rgb=>{
      const sprite=document.createElement('canvas');
      sprite.width=sprite.height=16;
      const pen=sprite.getContext('2d');
      pen.fillStyle='rgb('+rgb+')';
      pen.beginPath(); pen.arc(8,8,7,0,Math.PI*2); pen.fill();
      return sprite;
    });
    const sparks=[];
    let w=0,h=0,unit=1,lastDraw=-1;
    function place(glint,t,alreadyGlowing) {
      const period=glint.flare ? 1.6+Math.random()*2.8 : .72+Math.random()*1.4;
      const wait=glint.flare ? .5+Math.random()*1.7 : .1+Math.random()*.8;
      Object.assign(glint,scatter(glint.zone),{
        period,start:t+(alreadyGlowing ? wait-Math.random()*(period+wait) : wait),
        peak:.28+.32*Math.random(),
        size:glint.flare ? 16+Math.random()**1.6*23 : 1.05+Math.random()**2*2.2,
        angle:(Math.random()-.5)*.85
      });
    }
    function resize(t) {
      const width=gem.clientWidth, height=gem.clientHeight;
      if(!width || !height) return;
      const ratio=Math.min(1.35,devicePixelRatio||1,1400/width,
        compact ? Math.sqrt(340000/(width*height)) : Infinity);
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
      const grains=Math.round(w/unit*(compact ? .9 : 1.6));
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
    function draw(t,lightPass) {
      if(!w || !h) return;
      ctx.clearRect(0,0,w,h);
      for(const glint of sparks) {
        if(t<lastDraw) place(glint,t,true);
        else if(t>=glint.start+glint.period) place(glint,t,false);
        if(t<=glint.start) continue;
        const phase=(t-glint.start)/glint.period;
        const u=phase<glint.peak ? phase/glint.peak : (1-phase)/(1-glint.peak);
        const flash=u*u*(3-2*u);
        const intensity=flash*glint.light;
        if(intensity<.012) continue;
        const x=glint.x*w,y=glint.y*h;
        const size=glint.size*unit*(.54+.46*flash);
        ctx.globalAlpha=intensity;
        if(glint.flare) {
          ctx.save();ctx.translate(x,y);ctx.rotate(glint.angle);
          ctx.drawImage(stars[glint.tint],-size/2,-size/2,size,size);ctx.restore();
        } else {
          ctx.drawImage(dots[glint.tint],x-size,y-size,2*size,2*size);
        }
      }
      lastDraw=t;
      ctx.globalAlpha=1;
      if (lightPass) lightPass(ctx,w,h);
    }
    gem.append(layer);
    return {draw,resize,destroy:()=>layer.remove()};
  }

  // The phone turns the same cut, inclusions and inlet geometry as one
  // optical plane. Keep the display lettering independent of its orientation.
  window.createPhoneMineral = (gem,image) => {
    const contour = createContour(true);
    contour.fit(image);
    if (!contour.image) return;
    const dust = createCrystalDust(gem,image,true);
    return {contour,dust};
  };

  window.createOverviewAtmosphere = (scene,gem) => {
    const desktop=matchMedia('(min-width:701px)');
    const layer=document.createElement('div');
    layer.className='overview-smoke-field';
    layer.setAttribute('aria-hidden','true');
    const canvas=document.createElement('canvas');
    const contour=createContour();
    let inflow, radiance, stardust, flatCanvas, flat, flatArt, flatMask, flatLoading;
    let gl, program, buffer, locations, vertexCount;
    let textures=[], loaded, mounted=false, disposed=false, ready=false;
    let width=0, height=0, bounds=[0,0,1,1], last=[0,1,0,1,1];
    let veilOrbit=1, resolutionQuality=1;

    function resize(quality=resolutionQuality) {
      resolutionQuality=quality;
      const frame=scene.getBoundingClientRect(), stone=gem.getBoundingClientRect();
      width=frame.width;
      height=frame.height;
      if(!width || !height) return;
      contour.resize(stone.width,stone.height);
      bounds=[(stone.left-frame.left)/width,(stone.top-frame.top)/height,stone.width/width,stone.height/height];
      // Art is sampled at a bounded resolution. The copy stays native DOM.
      const scale=quality*Math.min(.8,1120/width,Math.sqrt(460800/(width*height)));
      const w=Math.max(1,Math.round(width*scale)), h=Math.max(1,Math.round(height*scale));
      if(canvas.width!==w || canvas.height!==h) {
        canvas.width=w; canvas.height=h;
      }
      if(ready) {
        gl.viewport(0,0,w,h);
        gl.uniform2f(locations.sceneSize,width,height);
        gl.uniform4fv(locations.gemBox,bounds);
      }
      if(flat) {
        const factor=quality*Math.min(.72,960/width,Math.sqrt(400000/(width*height)));
        const flatW=Math.max(1,Math.round(width*factor)), flatH=Math.max(1,Math.round(height*factor));
        if(flatCanvas.width!==flatW) flatCanvas.width=flatW;
        if(flatCanvas.height!==flatH) flatCanvas.height=flatH;
        flat.setTransform(flatW/width,0,0,flatH/height,0,0);
      }
      inflow?.resize(quality);
      radiance?.resize(quality);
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
      gl.uniform1f(locations.clock,t);
      gl.uniform1f(locations.progress,progress);
      gl.uniform1f(locations.gemAngle,angle);
      gl.uniform1f(locations.intake,1-veilOrbit);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,vertexCount);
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
        const mesh=veilMesh();
        vertexCount=mesh.length/2;
        gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW);
        const pos=gl.getAttribLocation(program,'position');
        gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
        locations={};
        for(const key of ['gemBox','sceneSize','clock','progress','gemAngle','intake']) locations[key]=gl.getUniformLocation(program,key);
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
      const drift=Math.sin(t*.193+.58*Math.sin(t*.097));
      const lift=Math.sin(t*.243+.68*Math.sin(t*.131));
      const breath=.5+.25*drift+.25*lift;
      const intake=1-orbit;
      flat.clearRect(0,0,width,height);
      if(flatArt) {
        flat.globalCompositeOperation='screen';
        const w=width*(1.07+.016*lift),h=height*(1.06+.014*drift);
        const shift=w*.405*intake, x=(width-w)*.5+.014*width*drift, y=(height-h)*.5+.012*height*lift;
        const transmission=(.42+.19*breath)*(.63+.37*progress);
        flat.globalAlpha=transmission*(1-.37*intake);
        flat.save();
        flat.transform(1,.009*drift,.013*lift,1,-.0065*lift*height,-.0045*drift*width);
        flat.drawImage(flatArt,x+shift,y,w,h);
        if(intake>.001) {
          flat.globalAlpha=transmission*.68*intake;
          flat.drawImage(flatArt,x-shift,y,w,h);
        }
        flat.restore();
        flat.globalAlpha=1;flat.globalCompositeOperation='destination-out';
        if(contour.image) {
          if(!flatMask) {
            // Include the soft pocket outside the lower-left face in the same
            // stamp as the stone. The extra margin preserves its feathered edge.
            flatMask=document.createElement('canvas');
            const sw=Math.min(800,contour.image.naturalWidth);
            const sh=Math.max(1,Math.round(sw*contour.image.naturalHeight/contour.image.naturalWidth));
            flatMask.width=Math.ceil(sw*1.25); flatMask.height=Math.ceil(sh*1.125);
            const pen=flatMask.getContext('2d');
            pen.setTransform(sw,0,0,sh,sw*.25,0);
            pen.drawImage(contour.image,0,0,1,1);
            pen.translate(.14,.75); pen.scale(.33,.32);
            const clearance=pen.createRadialGradient(0,0,0,0,0,1);
            clearance.addColorStop(0,'rgba(0,0,0,.36)');
            clearance.addColorStop(.5,'rgba(0,0,0,.18)');
            clearance.addColorStop(1,'transparent');
            pen.fillStyle=clearance; pen.fillRect(-1,-1,2,2);
          }
          flat.save();
          flat.translate(cx,cy);
          flat.rotate(angle);
          const w=width*bounds[2],h=height*bounds[3];
          flat.drawImage(flatMask,-.75*w,-.5*h,1.25*w,1.125*h);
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
