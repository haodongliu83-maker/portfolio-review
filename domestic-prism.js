(() => {
  // Coordinates describe a 1000 × 600 frame, from the foot of each sheet to its upper lip.
  const sheets = [
    {spine: [[450,680,42],[294,454,120],[-110,334,208],[-69,-85,94]], phase: .2, gain: .91},
    {spine: [[424,672,41],[285,462,100],[24,234,66],[6,-68,77]], phase: 1.82, gain: .94},
    {spine: [[466,681,32],[504,498,82],[64,236,37],[211,-69,51]], phase: 3.4, gain: .53},
    {spine: [[522,682,54],[769,452,146],[980,218,70],[952,-63,99]], phase: 2.42, gain: .96, warm: true},
    {spine: [[552,675,70],[610,448,68],[1102,219,188],[1114,-72,139]], phase: 4.78, gain: .82},
    {spine: [[505,665,28],[625,476,62],[810,273,48],[771,-72,33]], phase: 5.8, gain: .40, warm: true}
  ];
  const ink = {
    air: [31,40,68,0], shadow: [8,13,26,.50], glass: [40,60,90,.42],
    violet: [102,85,157,.48], indigo: [63,94,183,.48], turquoise: [70,165,179,.48],
    ice: [169,209,222,.71], amber: [193,127,70,.55], pearl: [239,202,155,.75]
  };
  let plates;

  function strip(spine, a, b) {
    const [p,q,r,s] = spine;
    const path = new Path2D();
    path.moveTo(p[0] + p[2]*a, p[1]);
    path.bezierCurveTo(q[0] + q[2]*a,q[1],r[0] + r[2]*a,r[1],s[0] + s[2]*a,s[1]);
    path.lineTo(s[0] + s[2]*b,s[1]);
    path.bezierCurveTo(r[0] + r[2]*b,r[1],q[0] + q[2]*b,q[1],p[0] + p[2]*b,p[1]);
    path.closePath();
    return path;
  }

  function buildPlate(sheet) {
    const {spine, warm} = sheet;
    const left = Math.floor(Math.min(...spine.map(([x,,w]) => x - w*.52)));
    const right = Math.ceil(Math.max(...spine.map(([x,,w]) => x + w*.52)));
    const rasterScale = 1.25;
    const height = 620;
    const bitmap = document.createElement('canvas');
    bitmap.width = Math.ceil((right - left) * rasterScale);
    bitmap.height = Math.ceil(height * rasterScale);
    const g = bitmap.getContext('2d');
    g.scale(rasterScale, rasterScale);
    g.translate(-left, 0);
    const profile = [
      [-.50,ink.air],[-.44,ink.glass],[-.425,ink.violet],[-.413,ink.indigo],
      [-.39,ink.shadow],[-.29,ink.glass],[-.06,ink.shadow],
      [.08,ink.glass],[.17,ink.indigo],[.213,warm ? ink.amber : ink.turquoise],
      [.238,warm ? ink.pearl : ink.ice],[.254,ink.violet],[.277,ink.shadow],
      [.32,ink.glass],[.41,ink.shadow],[.425,warm ? ink.indigo : ink.amber],
      [.438,ink.glass],[.50,ink.air]
    ];
    // Sample tightly at the polished bevels and interpolate more gradually across broad faces.
    for (let i = 1; i < profile.length; i++) {
      const [a, from] = profile[i-1], [b, to] = profile[i];
      const steps = Math.max(2, Math.ceil((b-a)*60));
      for (let j = 0; j < steps; j++) {
        const t = (j+.5)/steps;
        const [r,green,blue,alpha] = from.map((v,k) => v + (to[k]-v)*t);
        g.fillStyle = `rgba(${r},${green},${blue},${alpha})`;
        g.fill(strip(spine,a+(b-a)*j/steps,a+(b-a)*(j+1)/steps+.0018));
      }
    }
    g.globalCompositeOperation = 'destination-in';
    const exposure = g.createLinearGradient(0,0,0,height);
    const levels = [.55,.92,.47,.81,1];
    levels.forEach((v,i) => exposure.addColorStop(i/4,`rgba(0,0,0,${v})`));
    g.fillStyle = exposure;
    g.fillRect(left,0,right-left,height);
    const fold = spine.map(([x,y,w],i) => [x + w*[.20,-.17,.43,.03][i],y,w]);
    const bloom = document.createElement('canvas');
    bloom.width = bloom.height = 96;
    const haze = bloom.getContext('2d');
    const tint = warm ? '245,162,92' : '134,200,221';
    const glow = haze.createRadialGradient(48,48,0,48,48,48);
    glow.addColorStop(0,`rgba(${tint},.27)`);
    glow.addColorStop(.24,`rgba(${tint},.15)`);
    glow.addColorStop(.66,`rgba(${tint},.035)`);
    glow.addColorStop(1,`rgba(${tint},0)`);
    haze.fillStyle = glow;
    haze.fillRect(0,0,96,96);
    return {...sheet,bitmap,bloom,left,width:right-left,height,
      face:strip(spine,-.36,.42), bevel:strip(spine,.207,.263), spectralLip:strip(spine,.253,.294),
      hairline:strip(spine,-.431,-.412),
      innerFace:strip(fold,-.095,0), innerEdge:strip(fold,0,.018)};
  }

  function pointOnGlass(spine,t) {
    const u = 1-t;
    const weights = [u*u*u,3*u*u*t,3*u*t*t,t*t*t];
    const x = spine.reduce((sum,p,i) => sum + weights[i]*(p[0]+.23*p[2]),0);
    const y = spine.reduce((sum,p,i) => sum + weights[i]*p[1],0);
    return [x,y];
  }

  function reflection(ctx, path, y, reach, rgb, alpha) {
    const light = ctx.createLinearGradient(0,y-reach,0,y+reach);
    light.addColorStop(0,`rgba(${rgb},0)`);
    light.addColorStop(.28,`rgba(${rgb},${alpha*.22})`);
    light.addColorStop(.52,`rgba(${rgb},${alpha})`);
    light.addColorStop(.76,`rgba(${rgb},${alpha*.30})`);
    light.addColorStop(1,`rgba(${rgb},0)`);
    ctx.fillStyle = light;
    ctx.fill(path);
  }

  window.drawDomesticPrism = (ctx, width, height, timeSeconds) => {
    plates ??= sheets.map(buildPlate);
    const phase = timeSeconds * Math.PI * 2 / 14;
    ctx.save();
    ctx.scale(width/1000,height/600);
    for (const plate of plates) {
      const angle = phase + plate.phase;
      const tilt = .043*Math.sin(angle) + .011*Math.sin(2*angle);
      ctx.save();
      ctx.transform(1,0,tilt,1,-tilt*650,0);
      ctx.globalAlpha *= plate.gain;
      ctx.drawImage(plate.bitmap,plate.left,0,plate.width,plate.height);
      const slide = .49 + .40*Math.sin(angle);
      const [x,y] = pointOnGlass(plate.spine,slide);
      const [nextX,nextY] = pointOnGlass(plate.spine,slide+.015);
      const rgb = plate.warm ? '230,173,114' : '141,188,216';
      const rim = Math.min(1,Math.abs(x-500)/400);
      const counterTint = plate.warm ? '111,211,224' : '244,174,99';
      ctx.save();
      ctx.translate(x,y);
      ctx.rotate(Math.atan2(nextY-y,nextX-x));
      ctx.drawImage(plate.bloom,-107,-43,214,86);
      ctx.restore();
      reflection(ctx,plate.face,y,103,rgb,.16);
      reflection(ctx,plate.innerFace,y+10,72,plate.warm ? '183,114,137' : '94,159,197',.25);
      reflection(ctx,plate.innerFace,y+39,46,counterTint,.30*rim);
      reflection(ctx,plate.innerEdge,y+3,51,plate.warm ? '244,179,122' : '161,209,228',.51);
      reflection(ctx,plate.bevel,y-13,86,plate.warm ? '255,223,181' : '206,232,239',.47);
      reflection(ctx,plate.spectralLip,y+15,38,counterTint,.57*rim);
      reflection(ctx,plate.hairline,385+167*Math.cos(angle),120,'142,142,218',.29);
      ctx.restore();
    }
    ctx.restore();
  };
})();
