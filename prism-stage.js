// One continuous optical scene across the desktop and phone chapters.
// The first four numbers direct the edge light, the rest frame the glass and the model fill.
function createPrismStage(stage, redraw) {
  const canvas = stage.querySelector('canvas');
  const chapters = ['home','overview','work','render-stage','ai-screening','manuals','packaging']
    .map(id => document.getElementById(id));
  const cues = [
    [.47,.39,.46,.78, .14,.62,.34,0],
    [.61,.88,.58,.80, .092,.32,.52,0],
    [.30,.67,.37,.52, .196,.48,.66,0],
    [.65,.46,.94,.90, .122,.65,.40,1],
    [.24,.12,.28,.36, .21,.51,.27,0],
    [.40,.21,.39,.63, .145,.69,.45,.16],
    [.70,.89,.82,.86, .125,.55,.77,.21],
  ];
  const profile = new Float32Array(8);
  let renderer, positions = [], dirty = true, compileCheck = 0;
  const observer = new ResizeObserver(() => {
    dirty = true;
    redraw();
  });
  for (const node of [...chapters, stage]) observer.observe(node);

  function draw(frame) {
    if (!renderer) return;
    if (dirty) {
      const y = scrollY;
      positions = chapters.map(node => node.getBoundingClientRect().top + y);
      renderer.resize();
      dirty = false;
    }
    const y = scrollY;
    let i = 0;
    while (i < positions.length - 2 && y >= positions[i + 1]) i++;
    const f = Math.max(0, Math.min(1, (y - positions[i]) / Math.max(1, positions[i+1] - positions[i])));
    const progress = f * f * (3 - 2 * f);
    for (let k = 0; k < profile.length; k++) {
      profile[k] = cues[i][k] + (cues[i+1][k] - cues[i][k]) * progress;
    }
    renderer.paint(frame, i + progress);
  }

  // Retain a lightweight moving reflection if the GPU is unavailable.
  function useDiffuseLight() {
    renderer = null;
    stage.classList.remove('is-lit');
    stage.classList.add('is-diffuse');
  }
  const gl = canvas.getContext('webgl2', {
    alpha:false, depth:false, stencil:false, antialias:false, powerPreference:'low-power',
  });
  if (!gl) {
    useDiffuseLight();
    return { draw, ready:false };
  }
  // Give slow connections the moving optical fallback from the first paint.
  stage.classList.add('is-diffuse');
  const image = new Image();
  image.decoding = 'async';
  image.onload = initialize;
  image.onerror = useDiffuseLight;
  image.src = 'assets/prism-nocturne.webp';
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    cancelAnimationFrame(compileCheck);
    useDiffuseLight();
  });
  canvas.addEventListener('webglcontextrestored', initialize);

  function compileFailed(error) {
    useDiffuseLight();
    console.warn('Using the CSS prism backdrop.', error);
  }
  function initialize() {
    if (gl.isContextLost() || !image.naturalWidth) return;
    // Checking individual shader statuses forces the driver to block the
    // main thread. Let phone GPUs link in parallel while the CSS foil moves.
    const parallel = handheldView.matches && gl.getExtension('KHR_parallel_shader_compile');
    let program;
    try { program = compile(); }
    catch (error) { compileFailed(error); return; }
    finish();
    function finish() {
      if (gl.isContextLost()) return;
      if (movingOnPhone(performance.now()) ||
          (parallel && !gl.getProgramParameter(program,parallel.COMPLETION_STATUS_KHR))) {
        compileCheck = requestAnimationFrame(finish);
        return;
      }
      try {
        renderer = prepare(program);
        dirty = true;
        redraw();
      } catch (error) {
        compileFailed(error);
      }
    }
  }
  function compile() {
    const program = gl.createProgram();
    function shader(type, body) {
      const part = gl.createShader(type);
      gl.shaderSource(part, body);
      gl.compileShader(part);
      gl.attachShader(program, part);
      gl.deleteShader(part);
    }
    shader(gl.VERTEX_SHADER, `#version 300 es
    out vec2 uv;
    void main() {
      vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2);
      uv=vec2(p.x,1.-p.y);
      gl_Position=vec4(p*2.-1.,0.,1.);
    }`);
    shader(gl.FRAGMENT_SHADER, `#version 300 es
 precision highp float;
 uniform float t;
 uniform float section;
 uniform float portrait;
 uniform sampler2D plate;
 uniform vec4 lamp;
 uniform vec4 camera;
 uniform vec4 bands;   // low swell, body, treble, onset
 uniform vec4 story;   // colour, spread, voice, pitch
 uniform vec4 chorus;  // vocal envelope, reprise, sine and cosine of the phrase
 uniform vec3 wake;    // delayed attack samples
 uniform vec3 notes;
 uniform vec2 pointer;
 in vec2 uv;
 out vec4 frag;
 float sq(float x){return x*x;}
 float fall(vec2 p,vec2 scale){return exp2(-dot(p/scale,p/scale));}
 float noise(vec2 p){return fract(52.982*fract(.06711056*p.x+.00583715*p.y));}
 float nearLine(float d,float width){return 1./(1.+sq(d/width));}
 // A refracted sheet seen edge-on. The soft side and its fine secondary
 // reflection change width together as the virtual facet turns.
 vec3 lightSheet(float x,float d,float bend,float hotspot,vec3 tint) {
   float along=x-hotspot;
   float pool=nearLine(along,.155);
   float core=nearLine(along,.016);
   float spread=.012+.105*bend*bend;
   float width=.002+.003*abs(bend)+.004*abs(along);
   float veil=nearLine(d-spread*.44,.036+spread*.58);
   float ribbon=nearLine(d,.015+.29*spread)*(.34+.66*smoothstep(-.005,.004,d));
   float seam=nearLine(d,width);
   float echo=nearLine(d-spread,width*1.4);
   vec3 edge=mix(tint,vec3(.87,.95,1.),.38*pool+.42*core);
   vec3 fringe=mix(tint,vec3(.64,.32,1.),.58);
   // A second, more open facet crosses the first. Its spectral fringe
   // separates at the wide end, then tapers back to a single white point.
   float fan=d+.115*bend+.12*along;
   vec3 delta=vec3(fan)+vec3(-1.,0.,1.)*(.003+.009*abs(bend));
   vec3 split=delta/(.004+.016*abs(along));
   vec3 returnLight=(.22+.78*edge)/(1.+split*split);
   returnLight=mix(returnLight,edge*dot(returnLight,vec3(.33)),.36);
   float bloom=nearLine(along,.047)*nearLine(d,.022);
   float pin=core*nearLine(d,.003)+nearLine(along+.48*d,.0025)*nearLine(d,.016);
   return (.34+.66*pool)*(tint*(.098*veil+.19*ribbon)+fringe*.12*echo+
          edge*(.22*seam+.18*bloom+.39*pin)+returnLight*.17);
 }
 // A fold caustic has a very sharp cusp, and a softer tail on the illuminated side.
 vec3 focus(float d,float defocus,float spread) {
    vec3 r=vec3(d)+vec3(-1.,0.,1.)*spread;
    vec3 neg=max(-r,vec3(0.));
    r=abs(r);
    vec3 l=r/(.001+defocus);
    return .48/(1.+l*l)+.52*exp(-neg*150.)*exp(-r*32.)/sqrt(1.+r*410.);
 }
 // A short diffraction cross with a wide falloff, local to a single facet.
 float chime(vec2 d){
   d.x*=1.77778;
   float r=length(d);
   return .22*exp(-r*23.)+.54*exp(-r*138.)+
          .65*(nearLine(d.y+.24*d.x,.0009)*exp(-abs(d.x)*35.)+
               nearLine(d.x-.24*d.y,.0012)*exp(-abs(d.y)*64.));
 }
 void main(){
  vec2 p=uv; float u=p.x, v=p.y;
  float a=t*.315+section*.58, b=t*.49-section*.22;
  float glow=lamp.x, warmth=lamp.y, edge=lamp.z, haze=lamp.w;
  float tone=story.x, phrase=story.y-.43, song=story.z;
  float answer=(story.w-.5)*song;
  // Transients stay on the glass. Diffuse light responds only to long envelopes.
  float cam=camera.x+.018*sin(a*.8)+.012*phrase;
  vec2 centre=vec2(camera.y+.048*sin(a),camera.z+.073*sin(b*.7));
  centre+=pointer*vec2(.061,.047)+vec2(.036*song,-.086*answer);
  vec2 st=mix(p,centre,cam);
  vec3 tex=texture(plate,st).rgb;
  float side=abs(2.*u-1.);
  float mask=smoothstep(.20,1.,side);
  vec3 blue=vec3(.18,.47,.94), violet=vec3(.64,.36,1.);
  vec3 mint=vec3(.45,.85,.99),amber=vec3(1.,.67,.38);
  vec3 col = vec3(.014,.023,.044);
  col+=vec3(.035,.047,.085)*fall(p-vec2(.34+.08*cos(a),.52+.1*sin(b)),vec2(.44,.47))*haze;
  col+=vec3(.028,.045,.065)*fall(p-vec2(.27,.57),vec2(.24,.45))*camera.w;
  float s=sin(a*.77+1.6);
  vec3 cool=mix(vec3(.37,.62,.99),vec3(.39,.85,.97),.55+.43*sin(a));
  vec3 warm=mix(vec3(.57,.38,.97),vec3(1.,.57,.34),warmth);
  float ll=fall(p-vec2(.015,.56+.27*s),vec2(.225,.55));
  float rr=fall(p-vec2(.98,.32+.24*cos(a)),vec2(.265,.455));
  cool=mix(cool,mix(mint,vec3(.64,.46,1.),tone),.48);
  warm=mix(warm,mix(vec3(.34,.57,.99),vec3(1.,.56,.30),tone),.52);
  col+=(cool*ll*.12+warm*rr*.14)*haze;
  vec3 opal=mix(vec3(.29,.82,1.),vec3(.87,.34,.94),smoothstep(.05,.68,tone));
  opal=mix(opal,vec3(1.,.71,.36),smoothstep(.65,1.,tone));
  float nearLeft=fall(st-vec2(.094,.51),vec2(.096,.165));
  float nearRight=fall(st-vec2(.909,.205),vec2(.085,.15));
  float sunL=fall(st-vec2(.068+.028*cos(b),.59+.30*sin(b-.62)),vec2(.115,.144));
  float sunR=fall(st-vec2(.905-.046*sin(a),.13+.12*cos(b)),vec2(.106,.127));
  float spec=dot(tex,vec3(.25,.61,.14));
  vec3 ice=vec3(.78,.92,1.14);
  vec3 prismColor=mix(ice,vec3(1.23,.88,.85),smoothstep(.68,.91,u)*warmth);
  vec3 glass=mix(tex,tex.b*cool,.16*(1.-smoothstep(.15,.45,u)));
  float gleam=exp2(-sq((st.x*1.51-st.y+.48+.33*sin(a))/.082));
  float flash=exp2(-sq((st.x+st.y*.38-.98+.17*cos(a+.7))/.047));
  float bright=.52+.25*sunL+.26*sunR+.53*gleam+.48*flash;
  bright+=(.11*bands.x+.07*bands.z+.2*bands.w)*(.72*gleam+flash+.17);
  prismColor=mix(prismColor,.38+opal*.93,.12+.38*sqrt(abs(tone-.38)));
  col+=glass*prismColor*(.65+.35*mask)*bright*glow;
  col+=spec*spec*(sunL+sunR)*.21*glow;
  col+=amber*(nearLeft*(.06+.25*sunL)*(.42+.58*gleam)+nearRight*(.06+.17*sunR)*(.6+.4*flash))*glow;
  // Light scattered from the crossing of the two bevels onto a dark plane.
  vec2 q=(st-vec2(.092,.508))*vec2(1.77778,1.);
  float dL=q.y-(.67+.25*sin(a)+.18*answer)*q.x+.24*q.x*q.x;
  float lenL=exp(-abs(q.x)*3.85)*smoothstep(-.17,.013,q.x);
  float d0=(q.y+.51*q.x+q.x*q.x*.51+.22*sin(b));
  float qsoft=.6+.4*cos(b*.6);
  vec3 c1=focus(dL,.001+.018*abs(q.x),.0024+.007*abs(q.x))*mix(cool,vec3(1.,.79,.64),.64)*lenL*(.22+.15*cos(b));
  vec3 c2=focus(d0,.006+.01*qsoft,.007)*mix(blue,violet,.61)*exp2(-abs(q.x)*5.)*.18;
  vec2 z=(st-vec2(.913,.196))*vec2(1.77778,1.);
  float dR=z.y-(.22+.33*cos(a)-.28*answer)*z.x+z.x*z.x*.39;
  float lenR=exp(-abs(z.x)*3.65)*smoothstep(-.14,.04,-z.x);
  vec3 c3=focus(-dR,.001+abs(z.x)*.024,.002+.012*abs(z.x))*mix(vec3(.62,.6,1.),amber,warmth)*lenR*(.24+.12*cos(b));
  // Moving pool of light at the base. No feature repeats at the chapter boundary.
  float y0=1.07-.045*phrase-.07*answer-.16*sin(a*.69+.73)-.64*sq(u-.42)+.073*sin(u*6.+b*.73);
  float dB=v-y0;
  vec3 c4=focus(dB,.0009+.024*sq(cos(4.*u+a)),.0024+.003*sq(sin(a)))*mix(blue,vec3(.9,.63,1.),u)*
           (.04+.18*mask)*(.58+.41*sin(4.*u+b));
  col+=edge*(c1+c2+c3+c4)*(.91+.55*phrase+.18*bands.y+.12*bands.x);
  float k=(.07+.17*haze)*(.63+.37*sin(a));
  col+=blue*k*exp2(-sq((dL-.02)/.096))*lenL+warm*(.16-.064*cos(a))*exp2(-sq((dR-.02)/.09))*lenR*haze;
  float trail=u-.98+.092*cos(v*3.+b*.54)+.16*sq(v-.12);
  col+=warm*.048*haze*exp2(-sq(trail/.088))*(.83+.17*sin(a));
  // Broad secondary reflection. Focus and dispersion change under one fixed, large studio key.
  float cx=.74+.085*sin(a-.5);
  float ca=.04+.18*cos(a*.97)-.19*(u-.6)+.54*sq(u-cx);
  float pool=smoothstep(.36,.98,u)*smoothstep(.55,1.,side+.34);
  vec3 rim=mix(violet,amber,.3+.3*sin(a));
  col+=focus(v-ca,.003+.013*sq((u-cx)*6.),.006)*rim*pool*.19*edge;
  col+=.046*haze*cool*fall(p-vec2(.34+.24*cos(b),.985+.062*sin(a)),vec2(.37,.10));
  // Two trajectories trace the R&B call and response. They meet below the reading area.
  if(song>0.){
    float arc=.88-.45*sq(u-.44)+.042*sin(6.*u-a)-.21*answer;
    float weight=fall(p-vec2(.24+.11*sin(b),arc),vec2(.32,.12));
    vec3 echo=focus(v-arc,.001+.018*sq(u*2.-.3),.0035)*cool;
    echo+=focus(arc-v+.07*(u-.47),.006+.008*sq(u-.74),.004)*opal*.65;
    col+=edge*song*(.54*weight+.25*mask)*echo;
  }
  col+=haze*(.11*phrase+.055*song)*opal*(ll*.82+rr);
  col+=glow*(.1+.17*bands.x)*spec*opal*mask;
  col+=glow*(.095*bands.z+.12*bands.w)*prismColor*sq(spec);
  float margin=smoothstep(.40,.92,side);
  float refrain=chorus.x, reprise=chorus.y;
  float pulse=.42*bands.x+.23*bands.z+.35*bands.w;
  float strength=.34*pulse+.24*song+refrain*(.63+.38*song);
  // Two broad paths from the glass into the negative space. On tall
  // screens they run above and below the greeting rather than through it.
  float home=1.-smoothstep(.02,.94,section);
  float fill=home+(.14+.51*mask)*haze;
  if(fill>.001){
    float x=u+.024*pointer.x;
    float drift=.034*sin(a*1.34)+.014*phrase+.015*pointer.y;
    float slope=mix(.78,.32,portrait);
    float lift=mix(.271,.241,portrait);
    float turn=sin(b*.85+.53);
    float upper=.49-lift-slope*(x-.5)+drift+.063*turn-.48*sq(x-.40);
    float lower=.49+lift-slope*(x-.5)-.048*cos(a*1.24)-drift+.52*sq(x-.64);
    float hitL=.37+.24*sin(b*1.18-.57);
    float hitR=.61+.26*cos(a*1.55+.67);
    float cutL=x*1.9-.69+.41*cos(b);
    float cutR=1.29-x*1.8+.34*sin(a+.83);
    vec3 aqua=mix(vec3(.14,.64,1.),vec3(.58,.39,1.),smoothstep(.12,.61,x));
    vec3 amethyst=mix(vec3(.42,.33,1.),vec3(.95,.46,.73),smoothstep(.36,.90,x));
    amethyst=mix(amethyst,vec3(1.,.72,.36),.42*reprise);
    float text=fall(p-vec2(.50,.50),mix(vec2(.22,.32),vec2(.35,.15),portrait));
    vec3 light=lightSheet(x,v-upper,cutL,hitL,aqua);
    light+=lightSheet(x,lower-v,cutR,hitR,amethyst);
    if(home>0.){
      // Light grazing the two opposing stones fans into the title space.
      // Use the same time as the other facets, including on pause and resume.
      vec2 tip=vec2(.40+.065*portrait,.20-.066*portrait);
      vec2 r=vec2(x,v)-tip;
      vec2 h=vec2(.60-.065*portrait,.83-.033*portrait)-vec2(x,v);
      float rayA=r.y+r.x*(.46+.53*sin(b))-.022*turn;
      float rayB=h.y+h.x*(.27+.66*cos(b*.81))+.034*sin(a);
      float reachA=fall(r,vec2(.21,.16));
      float reachB=fall(h,vec2(.21,.14));
      vec3 sky=mix(vec3(.28,.72,1.),vec3(.86,.58,1.),.5+.5*turn);
      vec3 rose=mix(vec3(.56,.40,1.),vec3(1.,.64,.39),.45+.32*sin(a));
      light+=home*reachA*sky*(.15*nearLine(rayA,.022+.35*abs(r.x))+
        .14*nearLine(rayA-.53*r.x,.004+.07*abs(r.x))+.072*nearLine(rayA+.32*r.x,.012));
      light+=home*reachB*rose*(.14*nearLine(rayB,.036+.36*abs(h.x))+
        .17*nearLine(rayB+.58*h.x,.004+.10*abs(h.x)));
      // Sweep a band of split light from one crystal to its opposite.
      // Keep the glints at the shoulders, dimming the veil behind the type.
      float sweep=.52+.31*sin(.69*b);
      float axis=v-.49+mix(.57,.37,portrait)*(x-.5)+.076*sin(a+.95*x);
      float fold=.085*(x-sweep);
      float shine=nearLine(x-sweep,.20)+.37*nearLine(x-1.+sweep,.14);
      vec3 spectrum=mix(sky,rose,smoothstep(.14,.83,x));
      light+=home*(.22+.78*smoothstep(.12,.68,side))*spectrum*
        (.11*nearLine(axis,.075)+shine*(.21*nearLine(axis+fold,.009)+
        .13*nearLine(axis-fold,.026)+.085*nearLine(axis-.12,.044)));
    }
    light*=1.-.55*text;
    light+=.104*aqua*fall(p-vec2(.29+drift,.37+.09*turn),vec2(.24,.31));
    light+=.092*amethyst*fall(p-vec2(.68-.06*turn,.63+drift),vec2(.23,.30));
    float amount=fill*(1.+.18*song+.12*bands.x+.15*refrain);
    col+=max(vec3(0.),.84-col)*light*amount/(1.+light*amount*.74);
  }
  // Keep the stronger musical highlights on the outer bevels.
  if(margin*(strength+.28*max(wake.x,max(wake.y,wake.z)))>.0005){
    float hand=u<.5?1.:-1.;
    vec2 local=u<.5?q:-z;
    float turn=hand*chorus.z;
    float call=hand*chorus.w;
    float glide=turn*(.29+.11*call)+.27*answer+.16*sin(b)*(1.-refrain);
    float response=.76+.24*call;
    vec3 cold=mix(vec3(.26,.69,1.),vec3(.78,.57,1.),.46+.39*turn);
    vec3 sun=mix(vec3(.86,.56,1.),vec3(1.,.73,.37),.31+.57*reprise+.11*turn);
    vec3 tint=u<.5?cold:sun;
    // Split one grazing reflection into three slightly displaced colour samples.
    // Reuse the photographed facet ridges so they follow the original cut.
    float along=local.y+.48*local.x;
    float distanceToKey=along-(.075+.58*glide+.083*sin(b)+.045*pulse);
    float fan=nearLine(distanceToKey,.076)+.28*nearLine(distanceToKey-.09,.026);
    vec2 split=vec2(.8,-.55+glide)*(.0017+.004*fan+.0023*reprise);
    vec3 splitLight=vec3(texture(plate,st+split).r,tex.g,texture(plate,st-split).b);
    vec3 bevel=abs(splitLight-tex)*1.6+(splitLight+spec*.32)*(.28+1.22*fan);
    vec3 detail=bevel*mix(tint,vec3(1.),.41);
    // One expanding fold, with a soft penumbra and a near-white moving cusp.
    float x=local.x;
    float tangent=.77+glide+.13*sin(a);
    float fold=local.y-x*(tangent-.59*x)+.042*sin(x*7.+glide*3.)-.11*glide;
    float ray=exp2(-sq((x-.04)/.295));
    float head=x-(.127+.092*turn-.051*call+.031*answer);
    float hot=nearLine(head,.073);
    vec3 ribbon=focus(fold,.0016+.025*abs(x),.002+.007*abs(x)+.002*reprise);
    vec3 strand=focus(fold+x*(.28+.15*call)-.013,.003+.016*x*x,.002);
    vec3 veil=tint*(.20+.22*hot)*nearLine(fold-.013,.054);
    vec3 gleamColor=mix(tint,vec3(1.),.46*hot+.21*pulse);
    vec3 fluid=ray*(veil+gleamColor*(ribbon*(.55+.64*hot)+.27*strand));
    // In the longer answer a second, warmer reflection runs back across the cut.
    float backRay=local.y+.39*x-.09+.25*glide+.14*call+.65*x*x;
    vec3 counter=focus(-backRay,.002+.024*abs(x),.0034)*mix(sun,cold,.15);
    fluid+=reprise*ray*(counter*.65+.12*sun*nearLine(backRay,.052));
    vec3 shine=detail*(.39+.69*fan)+fluid*(.57+.43*response);
    // A tiny focused travelling glint, with its echo on the other side of the facet.
    vec3 pearl=mix(tint,vec3(1.,.97,1.),.74);
    float pin=nearLine(fold,.0019)*nearLine(head,.085);
    float tail=nearLine(fold-.012-.14*head,.003)*nearLine(head+.058,.068);
    float key=chime(vec2(head*.5625,fold))+.71*pin+.36*tail;
    shine+=(.74+1.12*bands.w+.52*song)*response*pearl*key;
    // A struck edge sends a short wave through the fold. Keep its tail thin.
    float path=clamp((x+.044)*7.65,0.,3.);
    vec4 taps=vec4(bands.w,wake);
    float hit=dot(taps,max(vec4(0.),1.-abs(path-vec4(0.,1.,2.,3.))));
    shine+=hit*ray*(pearl*nearLine(fold,.004)*.95+tint*nearLine(fold-.008,.036)*.55);
    shine+=reprise*vec3(1.,.77,.43)*(.44+.65*pulse)*
           chime(vec2((x-.155+.106*turn)*.5625,backRay));
    // Soft compression keeps the peak below the white of the art and type.
    float mixAmount=margin*(strength+.28*hit)*(.34+.66*edge)*(.34+.68*response);
    col+=max(vec3(0.),.84-col)*(1.-exp(-shine*mixAmount));
  }
  // The three attacks light the left bevel, its lower internal return and the far prism.
  if(any(greaterThan(notes,vec3(0.)))){
    vec2 middle=(st-vec2(.128,.843));
    col+=min(glow*1.9,1.)*(
       notes.x*(chime(q/vec2(1.77778,1.))+.32*lenL*nearLine(dL,.012))*mint+
       notes.y*(chime(middle)+.18*fall(middle,vec2(.06,.11)))*vec3(.79,.63,1.)+
       notes.z*(chime(z/vec2(1.77778,1.))+.44*lenR*nearLine(dR,.012))*vec3(1.,.78,.53));
  }
  // Reserve a dark mat around text, control silhouettes and the dieline legend.
  float quiet=1.-smoothstep(.0,.78,abs(section-6.));
  float guide=1.-smoothstep(.0,.82,abs(section-5.));
  float working=smoothstep(.032,.162,u)*smoothstep(.09,.31,v)*(1.-smoothstep(.32,.52,u));
  float control=fall(p-vec2(.904,.15),vec2(.125,.088));
  float arrows=fall(vec2(min(u,1.-u),v)-vec2(.05,.496),vec2(.065,.10));
  float low=fall(p-vec2(.22,.938),vec2(.28,.089));
  col=mix(col,vec3(.029,.046,.098),.52*quiet*working);
  col=mix(col,vec3(.029,.039,.078),.68*control*quiet);
  float summary=smoothstep(.63,.78,u)*(1.-smoothstep(.895,.978,u))*nearLine(v-.15,.115);
  float legend=smoothstep(.034,.117,u)*(1.-smoothstep(.28,.43,u))*nearLine(v-.775,.112);
  col=mix(col,vec3(.026,.041,.084),.78*guide*summary+.67*quiet*legend);
  col=mix(col,vec3(.032,.048,.075),.34*arrows*smoothstep(2.40,3.,section));
  col=mix(col,vec3(.016,.025,.056),(.47*low+.16*smoothstep(.72,1.,v))*smoothstep(4.65,5.6,section));
  // Fine, stationary film grain keeps the deep shadow gradients continuous.
  col+=(noise(gl_FragCoord.xy)-.5)*.0055;
  frag=vec4(clamp(col,0.,1.),1.);
 }`);
    gl.linkProgram(program);
    return program;
  }
  function prepare(program) {
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    for (const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) {
      gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
    }
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    const u = {};
    for (const k of ['t','section','portrait','lamp','camera','bands','story','chorus','wake','notes','pointer']) {
      u[k] = gl.getUniformLocation(program,k);
    }
    const lowPower = navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
    const budget = lowPower ? 650000 : 1650000;
    const mobileBudget = lowPower ? 115000 : 165000;
    function resize() {
      const w = stage.clientWidth, h = stage.clientHeight;
      const scale = Math.min(1,Math.sqrt((handheldView.matches ? mobileBudget : budget) / Math.max(1, w*h)));
      const width = Math.max(1,Math.round(w*scale)), height = Math.max(1,Math.round(h*scale));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      gl.viewport(0,0,width,height);
      gl.uniform1f(u.portrait,Math.max(0,Math.min(1,(1.47-width/height)/.89)));
    }
    function paint(frame, position) {
      gl.uniform1f(u.t,frame.time);
      gl.uniform1f(u.section,position);
      gl.uniform4fv(u.lamp,profile,0,4);
      gl.uniform4fv(u.camera,profile,4,4);
      gl.uniform4f(u.bands,frame.swell,frame.mid,frame.high,frame.attack);
      gl.uniform4f(u.story,frame.tone,frame.wash,frame.voice,frame.lift);
      gl.uniform4f(u.chorus,frame.chorus,frame.finale,frame.travel,frame.relay);
      gl.uniform3f(u.wake,frame.wake1,frame.wake2,frame.wake3);
      gl.uniform3f(u.notes,frame.left,frame.pearl,frame.right);
      gl.uniform2f(u.pointer,frame.x-.5,frame.y-.5);
      gl.drawArrays(gl.TRIANGLES,0,3);
      if (!stage.classList.contains('is-lit')) {
        stage.classList.remove('is-diffuse');
        stage.classList.add('is-lit');
      }
    }
    return { resize, paint };
  }
  return { draw, get ready() { return !!renderer; } };
}
