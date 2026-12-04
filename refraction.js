/* Corrugated foil lit by two broad sources. The centre stays in shadow. */
function createRefraction(originalCanvas, referenceSection = originalCanvas.closest('section')) {
  const section = originalCanvas.closest('section');
  const continuation = section !== referenceSection;
  let canvas = originalCanvas;
  let width = 0, height = 0;
  let sourceWidth=0, sourceHeight=0, worldTop=0, worldSpan=1;
  let drawSurface;
  let gl;
  try { gl = canvas.getContext('webgl', {alpha:false,antialias:false,depth:false,powerPreference:'low-power',preserveDrawingBuffer:false}); } catch {}
  // Opposite directions and unequal periods keep the two foils moving independently.
  // Both offsets are exactly zero at the first frame; pausing freezes this same clock.
  const hueTravel={left:0,right:0};
  function updateHue(time) {
    hueTravel.left=time/16+.019*Math.sin(time*.30);
    hueTravel.right=-time/20+.020*(Math.cos(time*.255+1)-Math.cos(1));
  }
  const flash={x:0,y:0,direction:1,power:0};
  function edgeLight(d) {
    // A single brief diffraction event, followed by at least 1.7 s of clear foil.
    const cycle=Math.floor(d.time/2.38), phase=(d.time-cycle*2.38-.71)/.49;
    flash.power=0;
    if(phase<=0 || phase>=1) return;
    const seed=cycle*.61803398875%1, side=cycle%4;
    const travel=phase-.5;
    const direction=cycle%3===0?-1:1;
    const along=.22+.55*seed;
    if(side===0 || side===2){
      flash.x=(side===0?.055:.945)+travel*.048;
      flash.y=along+travel*.082*direction;
    } else {
      const corner=seed<.5?.21:.78;
      flash.x=corner+travel*.080;
      flash.y=(side===1?.045:.955)+travel*.050*direction;
    }
    flash.direction=direction;
    flash.power=Math.sin(Math.PI*phase)**1.6*(.31+.10*d.high+.05*d.attack);
  }

  const fragment = `
    precision highp float;
    uniform vec2 size, pointer, hueTravel, sourceSize, worldRows;
    uniform vec4 music;
    uniform float time;
    uniform vec4 glint;
    float glow(float x, float width){return exp(-x*x/(width*width));}
    // A continuous interference palette, from arctic cyan to champagne,
    // amber, rose, amethyst and back through cobalt.
    vec3 pearl(float a) {
      float h=fract(a)*7., s=smoothstep(0.,1.,fract(h));
      vec3 ice=vec3(.28,.77,.96), mint=vec3(.49,.91,.76), gold=vec3(.97,.84,.60);
      vec3 amber=vec3(.95,.57,.33), rose=vec3(.90,.51,.72), violet=vec3(.57,.46,.90), blue=vec3(.29,.48,.88);
      if(h<1.)return mix(ice,mint,s); if(h<2.)return mix(mint,gold,s);
      if(h<3.)return mix(gold,amber,s); if(h<4.)return mix(amber,rose,s);
      if(h<5.)return mix(rose,violet,s); if(h<6.)return mix(violet,blue,s);
      return mix(blue,ice,s);
    }
    float sliver(vec2 p,float offset,float halfLength) {
      return glow(p.x,halfLength)*glow(p.y-offset,.10);
    }
    void main() {
      vec2 uv=vec2(gl_FragCoord.x/size.x,1.-gl_FragCoord.y/size.y);
      float t=time, bass=music.x, mid=music.y, high=music.z, attack=music.w;
      uv.y=worldRows.x+uv.y*worldRows.y;
      float ratio=sourceSize.x/sourceSize.y, x=uv.x,y=uv.y;
      vec2 nearCursor=vec2((x-pointer.x)*ratio,y-pointer.y);
      float touch=exp(-dot(nearCursor,nearCursor)*10.);
      float lean=y-.5;
      float axis=x + .018*sin(y*5.3+t*.29) + .019*lean*lean*sin(t*.25)
        + .012*touch*sin(nearCursor.y*12.) + .008*mid*sin(y*8.-t*.6);
      float ribs=clamp(sourceSize.x*.093,46.,145.);
      float angle=6.283185*(axis*ribs+.16*sin(axis*13.+t*.19)+.09*sin(y*4.4+axis*12.));
      float flute=sin(angle)+.22*sin(2.*angle-.65);
      float face=cos(angle);
      float wave=.033*sin(y*5.1+t*.31)+.016*sin(y*10.5-t*.22+x*3.);
      float ref=axis+wave+flute*(.009+.015*mid)+.016*touch*nearCursor.x;
      float left=.19+.064*sin(y*4.1+t*.28)+.026*sin(t*.23)-.040*bass;
      float right=.82+.045*sin(y*5.3-t*.31)+.04*sin(t*.27+1.)+.038*bass;
      float mainL=glow(ref-left,.105+.019*bass), mainR=glow(ref-right,.139+.026*bass);
      float spill=glow(ref-left+.12,.17)+.85*glow(ref-right-.10,.19);
      float silk1=glow(ref-left-.040,.024+.008*mid);
      float silk2=glow(ref-right+.051,.030+.008*bass);
      float belly=.56+.34*sin(y*4.6+ref*2.8+t*.36)+.10*sin(y*9.-t*.23);
      float ridge=.55+.45*flute;
      float brushed=.90+.1*sin(axis*1100.+y*5.);
      float view=.052*sin(t*.24)+.029*sin(t*.61+y*1.8)+.11*(pointer.x-.5)+.045*(pointer.y-.5);
      float interference=.11*y+.13*sin(y*4.8+axis*4.2+t*.17)+.075*face+.028*flute+.07*mid+view;
      vec3 foilL=pearl(.16+interference+1.35*(ref-left)+hueTravel.x);
      vec3 foilR=pearl(.63+interference+1.10*(ref-right)+hueTravel.y);
      vec3 color=vec3(.012,.019,.031)+vec3(.022,.039,.065)*spill;
      float fold=(.69+.30*ridge)*brushed;
      color+=foilL*mainL*(.37+.40*belly)*fold;
      color+=foilR*mainR*(.43+.29*(1.-belly))*fold;
      color+=mix(foilL,vec3(.90,.95,1.),.24)*silk1*(.12+.11*belly);
      color+=mix(foilR,vec3(.90,.95,1.),.22)*silk2*(.12+.1*ridge);
      float edge=pow(max(0.,face),8.);
      float beam=glow(ref-(left+.016*sin(3.*y+t*.66)),.060)
                +.85*glow(ref-(right+.03*cos(4.*y-t*.44)),.065);
      float sweep=.32+.68*glow(y-(.5+.38*sin(t*.38+ref*8.)+.045*attack),.24);
      float iridescence=.35+interference+.4*x;
      vec3 edgeTint=mix(pearl(iridescence+hueTravel.x),pearl(iridescence+hueTravel.y),smoothstep(.34,.66,x));
      edgeTint=mix(edgeTint,vec3(.86,.94,1.),.57);
      color+=edgeTint*edge*beam*sweep*(.29+.43*high+.18*attack);
      float leftPool=glow(ref-.16-.10*y,.24);
      float rightPool=glow(ref-.85+.05*sin(3.*y+t*.31),.20);
      float crest=glow(y-(.40+.13*sin(t*.39+ref*12.)+.10*ref+.060*bass),.09+.065*mid);
      float floorLight=smoothstep(.55,1.,y)*(.63+.37*sin(ref*10.+t*.35));
      float crown=glow(y,.23)*glow(ref-.53-.09*sin(t*.24),.30);
      vec3 fieldTint=mix(foilL,foilR,smoothstep(.30,.70,x));
      color+=fieldTint*.18*(leftPool+rightPool)*crest*(.48+.52*ridge)*(1.+.43*attack);
      color+=mix(fieldTint,vec3(.72,.86,.91),.34)*.26*floorLight*(leftPool+.65*rightPool)*(.56+.44*ridge);
      color+=vec3(.025,.043,.069)*crown;
      color*=.78+.22*glow(y-.49,.78);
      float outside=1.-smoothstep(.075,.165,min(min(x,1.-x),min(y,1.-y)));
      if(glint.w>0. && outside>0.) {
        vec2 delta=(uv-glint.xy)*sourceSize/min(sourceSize.x,sourceSize.y)/.037;
        vec2 q=vec2(delta.x*.82+delta.y*.572*glint.z,delta.y*.82-delta.x*.572*glint.z);
        vec3 diffracted=vec3(.96,.49,.37)*sliver(q,-.10,.70)+vec3(.46,.85,.71)*sliver(q,.02,.83)+vec3(.63,.57,.95)*sliver(q,.15,.57);
        color+=diffracted*glint.w*outside;
      }
      float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
      color+=grain*.013;
      gl_FragColor=vec4(color,1.);
    }`;

  function setupGL() {
    const program=gl.createProgram();
    const shaders=[];
    function attach(type,source) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source); gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error('Shader unavailable');
      shaders.push(shader);gl.attachShader(program,shader);
    }
    attach(gl.VERTEX_SHADER,'attribute vec2 p; void main(){gl_Position=vec4(p,0.,1.);}');
    attach(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error('Shader unavailable');
    gl.useProgram(program);
    shaders.forEach(shader=>gl.deleteShader(shader));
    const buffer=gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const p=gl.getAttribLocation(program,'p'); gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);
    const uniform={};
    for(const name of ['size','sourceSize','worldRows','time','music','pointer','glint','hueTravel']) uniform[name]=gl.getUniformLocation(program,name);
    drawSurface=(d)=>{
      gl.viewport(0,0,width,height);gl.uniform2f(uniform.size,width,height);
      gl.uniform2f(uniform.sourceSize,sourceWidth,sourceHeight);
      gl.uniform2f(uniform.worldRows,worldTop,worldSpan);
      gl.uniform1f(uniform.time,d.time);gl.uniform2f(uniform.pointer,d.x,d.y);
      gl.uniform4f(uniform.music,d.bass,d.mid,d.high,d.attack);
      gl.uniform2f(uniform.hueTravel,hueTravel.left,hueTravel.right);
      gl.uniform4f(uniform.glint,flash.x,flash.y,flash.direction,flash.power);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
    section.dataset.renderer='webgl';
  }

  function setupCanvas() {
    if(gl) {
      const fallback=document.createElement('canvas');
      fallback.id=canvas.id;canvas.replaceWith(fallback);canvas=fallback;
      gl=null; width=height=0;
    }
    const ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx) return;
    const field=document.createElement('canvas');
    field.width=960;field.height=640;
    const paint=field.getContext('2d');
    const palette=paint.createLinearGradient(0,0,960,0);
    [[0,'#0b1923'],[.09,'#214854'],[.17,'#478793'],[.23,'#6b9d97'],[.28,'#386271'],[.38,'#172e3b'],[.49,'#060b13'],
     [.59,'#101321'],[.68,'#302d4d'],[.77,'#73597b'],[.85,'#7b819d'],[.93,'#34445d'],[1,'#101521']].forEach(([n,c])=>palette.addColorStop(n,c));
    paint.fillStyle=palette;paint.fillRect(0,0,960,640);
    function streak(cx,cy,rx,ry,color) {
      paint.save();paint.translate(cx,cy);paint.scale(rx,ry);
      const fill=paint.createRadialGradient(0,0,0,0,0,1);
      fill.addColorStop(0,color);fill.addColorStop(1,'transparent');
      paint.fillStyle=fill;paint.fillRect(-1,-1,2,2);paint.restore();
    }
    paint.globalCompositeOperation='screen';
    streak(209,55,77,180,'#b8794c');streak(282,172,47,145,'#a16058');
    streak(185,328,72,188,'#2c97a3');streak(134,540,68,190,'#75a989');
    streak(756,53,72,163,'#775482');streak(813,224,60,122,'#c47d56');
    streak(740,391,52,138,'#aa6999');streak(850,571,81,197,'#3c999b');
    paint.globalCompositeOperation='source-over';
    // Put the flutes into the material itself so the scan-line warp bends their
    // highlights and shadows together, even without a fragment shader.
    paint.fillStyle='rgba(4,8,18,.14)';paint.fillRect(0,0,field.width,field.height);
    for(let x=0;x<field.width;x+=7.2){
      const u=x/field.width;
      const edge=Math.exp(-((u-.21)**2)/.019)+Math.exp(-((u-.82)**2)/.022);
      const rib=paint.createLinearGradient(x,0,x+7.2,0);
      rib.addColorStop(0,'rgba(3,10,23,'+(.43*edge)+')');
      rib.addColorStop(.30,'rgba(64,72,94,'+(.12*edge)+')');
      rib.addColorStop(.44,'rgba(228,239,233,'+(.29*edge)+')');
      rib.addColorStop(.63,'rgba(155,166,193,'+(.11*edge)+')');
      rib.addColorStop(1,'rgba(3,10,23,'+(.43*edge)+')');
      paint.fillStyle=rib;paint.fillRect(x,0,7.25,field.height);
    }
    const lens=document.createElement('canvas');
    lens.width=640; lens.height=320;
    const scan=lens.getContext('2d',{alpha:false});
    const tinted=document.createElement('canvas');
    tinted.width=field.width;tinted.height=field.height;
    const tintPaint=tinted.getContext('2d',{alpha:false});
    const half=field.width/2, seamWidth=112, seamX=half-seamWidth/2;
    const seam=document.createElement('canvas');
    seam.width=seamWidth;seam.height=field.height;
    const seamPaint=seam.getContext('2d');
    seamPaint.drawImage(field,seamX,0,seamWidth,field.height,0,0,seamWidth,field.height);
    seamPaint.globalCompositeOperation='destination-in';
    const feather=seamPaint.createLinearGradient(0,0,seamWidth,0);
    [[0,'transparent'],[.42,'#000'],[.58,'#000'],[1,'transparent']].forEach(([f,c])=>feather.addColorStop(f,c));
    seamPaint.fillStyle=feather;seamPaint.fillRect(0,0,seamWidth,field.height);
    const nativeTint='filter' in tintPaint;
    const pixels=nativeTint ? null : paint.getImageData(0,0,field.width,field.height).data;
    const rotated=nativeTint ? null : tintPaint.createImageData(half,field.height);
    function tintSide(x,degrees) {
      if(nativeTint) {
        tintPaint.filter='hue-rotate('+degrees.toFixed(2)+'deg)';
        tintPaint.drawImage(field,x,0,half,field.height,x,0,half,field.height);
        tintPaint.filter='none';
        return;
      }
      // Older 2D canvases have no CSS filter. Apply its hue matrix per half;
      // lookup tables keep the inner loop free of multiplications and trig.
      const angle=degrees*Math.PI/180, c=Math.cos(angle), s=Math.sin(angle);
      const weights=[.213+.787*c-.213*s,.715-.715*c-.715*s,.072-.072*c+.928*s,
        .213-.213*c+.143*s,.715+.285*c+.140*s,.072-.072*c-.283*s,
        .213-.213*c-.787*s,.715-.715*c+.715*s,.072+.928*c+.072*s];
      const m=weights.map(w=>Float32Array.from({length:256},(_,n)=>w*n));
      for(let y=0;y<field.height;y++){
        let from=(y*field.width+x)*4, to=y*half*4;
        for(let end=to+half*4;to<end;to+=4,from+=4){
          const r=pixels[from],g=pixels[from+1],b=pixels[from+2],out=rotated.data;
          out[to]=m[0][r]+m[1][g]+m[2][b];out[to+1]=m[3][r]+m[4][g]+m[5][b];
          out[to+2]=m[6][r]+m[7][g]+m[8][b];out[to+3]=255;
        }
      }
      tintPaint.putImageData(rotated,x,0);
    }
    let previousLeft=-100,previousRight=-100;
    drawSurface=d=>{
      const sourceWidth=792+40*d.bass;
      const angle=20*Math.sin(d.time*.27)+10*Math.sin(d.time*.61)+25*(d.x-.5);
      const left=angle+360*hueTravel.left,right=angle+360*hueTravel.right;
      if(Math.abs(previousLeft-left)>1.5 || Math.abs(previousRight-right)>1.5){
        tintSide(0,left);tintSide(half,right);
        if(Math.abs(left-right)>1)tintPaint.drawImage(seam,seamX,0);
        previousLeft=left;previousRight=right;
      }
      for(let j=0;j<lens.height;j++){
        const y=worldTop+j/lens.height*worldSpan;
        const bend=23*Math.sin(y*5.5+d.time*.34)+(6+5*d.mid)*Math.sin(y*9.0-d.time*.22);
        const sx=(960-sourceWidth)*.5+bend+(d.x-.5)*9;
        const sampleY=continuation ? 1-Math.abs(((y%2)+2)%2-1) : y;
        scan.drawImage(tinted,sx,sampleY*637,sourceWidth,2.2,0,j,lens.width,1.1);
      }
      ctx.drawImage(lens,0,0,width,height);
      const sheen=ctx.createLinearGradient(0,0,width,0);
      const level=.052*d.high+.038*d.attack;
      [[0,0],[.20,level],[.40,0],[.62,0],[.82,level],[1,0]].forEach(([f,a])=>sheen.addColorStop(f,'rgba(224,239,247,'+a+')'));
      ctx.fillStyle=sheen;ctx.fillRect(0,0,width,height);
      if(flash.power>0){
        const unit=Math.min(width,height)*.037;
        ctx.save();ctx.translate(flash.x*width,(flash.y-worldTop)/worldSpan*height);
        ctx.rotate(.609*flash.direction);ctx.scale(unit,unit);
        ctx.globalCompositeOperation='screen';ctx.globalAlpha=flash.power;
        for(const [offset,length,color] of [[-.10,.78,'#f58e64'],[.02,.92,'#85eabe'],[.15,.64,'#b29eed']]){
          ctx.save();ctx.translate(0,offset);ctx.scale(length,.12);
          const light=ctx.createRadialGradient(0,0,0,0,0,1.55);
          light.addColorStop(0,color);light.addColorStop(1,'transparent');
          ctx.fillStyle=light;ctx.fillRect(-1.55,-1.55,3.1,3.1);ctx.restore();
        }
        ctx.restore();
      }
    };
    section.dataset.renderer='canvas2d';
  }
  if(gl){try{setupGL();}catch{setupCanvas();}}else setupCanvas();
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();setupCanvas();});
  function draw(frame) {
    if(!drawSurface)return;
    const rect=section.getBoundingClientRect();
    if(!rect.width || !rect.height)return;
    const ratio=Math.min(1.25,devicePixelRatio||1,1200/rect.width,900/rect.height);
    const w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio);
    if(w!==width || h!==height){
      width=canvas.width=w;height=canvas.height=h;
    }
    if (continuation) {
      const origin=document.getElementById('refraction');
      const reference=referenceSection.getBoundingClientRect();
      const anchor=origin.getBoundingClientRect(), pane=canvas.getBoundingClientRect();
      if (!anchor.height || !reference.height) return;
      // Both CSS surfaces overscan their sections. Measure the visible crop so
      // their shared scan line stays registered even at different section heights.
      worldTop=(pane.top-anchor.top)/anchor.height;
      worldSpan=pane.height/anchor.height;
      const baseRatio=Math.min(1.25,devicePixelRatio||1,1200/reference.width,900/reference.height);
      sourceWidth=Math.round(reference.width*baseRatio);sourceHeight=Math.round(reference.height*baseRatio);
    } else {
      sourceWidth=w;sourceHeight=h;
    }
    edgeLight(frame);
    updateHue(frame.time);
    drawSurface(frame);
    section.classList.add('live-surface');
  }
  return {draw};
}
