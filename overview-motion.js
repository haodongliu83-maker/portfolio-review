(() => {
  const section = document.getElementById('overview');
  const scene = section?.querySelector('.overview-scene');
  const panel = section?.querySelector('.overview-copy');
  if (!scene || !panel || !window.IntersectionObserver || !window.ResizeObserver) return;

  const motion = matchMedia('(min-width:701px) and (prefers-reduced-motion:no-preference)');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const foreground = document.createElement('canvas');
  const near = foreground.getContext('2d');
  if (!ctx || !near) return;
  canvas.className = 'overview-atmosphere';
  foreground.className = 'overview-atmosphere overview-atmosphere--near';
  canvas.setAttribute('aria-hidden', 'true');
  foreground.setAttribute('aria-hidden', 'true');
  panel.before(canvas);
  panel.after(foreground);
  const desktop = matchMedia('(min-width:701px)');
  let aura;

  const colors = ['127,219,231', '176,149,237', '246,200,146'];
  const fog = colors.map(rgb => {
    const tile = document.createElement('canvas');
    tile.width = 192;
    tile.height = 64;
    const g = tile.getContext('2d');
    // Overlapping wisps make an irregular density field with feathered ends.
    for (let i = 0; i < 13; i++) {
      const x = 22 + i * 12, y = 31 + Math.sin(i * .63) * 8;
      const r = 8 + Math.sin(Math.PI * i / 12) * 13;
      const ink = g.createRadialGradient(x, y, 0, x, y, r);
      ink.addColorStop(0, `rgba(${rgb},.30)`);
      ink.addColorStop(.4, `rgba(${rgb},.15)`);
      ink.addColorStop(1, `rgba(${rgb},0)`);
      g.fillStyle = ink;
      g.fillRect(x-r, y-r, 2*r, 2*r);
    }
    return tile;
  });
  // The optical fracture plate and these eleven faces share one UV map.
  // Rejoining them reveals the uninterrupted surface of the finished mineral.
  const fragments = [
    { origin:[32.94,17], cut:[[0,0],[46.14,0],[46.19,13.19],[44.85,27.17],[26.56,28.99],[8.29,16.12],[0,9.76]] },
    { origin:[56.46,17.49], cut:[[46.14,0],[73.55,0],[65.13,25.66],[60.37,36.24],[59.41,36.2],[44.85,27.17],[46.19,13.19]] },
    { origin:[75.43,26.27], cut:[[73.55,0],[100,0],[100,28.74],[76.27,36.9],[65.61,39.74],[60.37,36.24],[65.13,25.66]] },
    { origin:[84.37,48.26], cut:[[100,28.74],[100,68.25],[80.74,61.07],[71.23,56.08],[65.61,39.74],[76.27,36.9]] },
    { origin:[76.11,72.73], cut:[[100,68.25],[100,100],[82.89,100],[70.81,87.56],[59.03,73.16],[63.67,67.45],[71.23,56.08],[80.74,61.07]] },
    { origin:[55.51,87.02], cut:[[82.89,100],[38.63,100],[43.37,87.04],[47.54,74.27],[59.03,73.16],[70.81,87.56]] },
    { origin:[32.3,79.39], cut:[[38.63,100],[1.61,100],[14.34,83.47],[30.53,60.75],[35.51,61.69],[47.54,74.27],[43.37,87.04]] },
    { origin:[15.22,64.86], cut:[[1.61,100],[0,100],[0,52.92],[7.27,54.11],[25.48,55.04],[30.53,60.75],[14.34,83.47]] },
    { origin:[14.92,39.76], cut:[[0,52.92],[0,9.76],[8.29,16.12],[26.56,28.99],[26.29,44.58],[25.48,55.04],[7.27,54.11]] },
    { origin:[38.82,42.24], cut:[[26.56,28.99],[44.85,27.17],[59.41,36.2],[45.7,51.44],[35.51,61.69],[30.53,60.75],[25.48,55.04],[26.29,44.58]] },
    { origin:[55.15,57.13], cut:[[59.41,36.2],[60.37,36.24],[65.61,39.74],[71.23,56.08],[63.67,67.45],[59.03,73.16],[47.54,74.27],[35.51,61.69],[45.7,51.44]] }
  ];
  const duration = 4000;
  const joins = [[44.85,27.17],[65.61,39.74],[71.23,56.08],[47.54,74.27],[25.48,55.04]];
  let width, height, box, frame = 0, previous = 0, elapsed = 0;
  let inView = false, entered = false, complete = false;
  let formedAt = 0;
  let assembly, material, fractureTexture, ready = false;
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)');
  let depthActive = false;

  function resetLook() {
    panel.style.removeProperty('--overview-type-offset');
    panel.style.removeProperty('--overview-core-offset');
  }
  function syncDepth() {
    const enabled = complete && inView && !document.hidden && motion.matches && finePointer.matches;
    if (depthActive === enabled) return;
    depthActive = enabled;
    section.classList.toggle('overview-depth-active', enabled);
    if (!enabled) resetLook();
  }
  function trackDepth(event) {
    if (!depthActive) return;
    if (event.pointerType !== 'mouse') { resetLook(); return; }
    // Measure the stationary scene. The two optical planes never affect the
    // contour used by the rotating rim or by the incoming smoke.
    const area = scene.getBoundingClientRect();
    const axis = value => Math.max(-1, Math.min(1, value * 2 - 1));
    const x = axis((event.clientX - area.left) / area.width);
    const y = axis((event.clientY - area.top) / area.height);
    const snap = px => Math.round(px * devicePixelRatio) / devicePixelRatio + 'px';
    panel.style.setProperty('--overview-type-offset', snap(x*15) + ' ' + snap(y*10));
    panel.style.setProperty('--overview-core-offset', snap(-x*13) + ' ' + snap(-y*9));
  }

  function prepareMaterial() {
    if (material) return;
    material = new Image();
    const fracture = new Image();
    const materialReady = new Promise(resolve => { material.onload = resolve; });
    const fractureReady = new Promise(resolve => {
      fracture.onload = () => { fractureTexture = fracture.src; resolve(); };
      fracture.onerror = resolve;
    });
    Promise.all([materialReady,fractureReady]).then(() => { ready = true; sync(); });
    material.onerror = () => { entered = true; settle(); sync(); };
    material.src = document.getElementById('overview-material').href;
    fracture.src = new URL('overview-fractures.webp',material.src).href;
  }

  function mountFacets() {
    assembly = document.createElement('span');
    assembly.className = 'overview-assembly';
    assembly.setAttribute('aria-hidden','true');
    assembly.style.setProperty('--mineral-texture',getComputedStyle(panel,'::before').backgroundImage);
    if (fractureTexture) assembly.style.setProperty('--cut-texture',`url("${fractureTexture}")`);
    for (const {cut,origin} of fragments) {
      const face = document.createElement('i');
      // Bound each composited piece tightly instead of uploading eleven full-screen layers.
      const xs = cut.map(p => p[0]), ys = cut.map(p => p[1]);
      const x = Math.min(...xs), y = Math.min(...ys);
      const w = Math.max(...xs)-x, h = Math.max(...ys)-y;
      const point = ([u,v]) => `${(u-x)*100/w}% ${(v-y)*100/h}%`;
      Object.assign(face.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%',transformOrigin:point(origin)});
      face.style.setProperty('--fracture','polygon('+cut.map(point).join(',')+')');
      face.style.setProperty('--uv-size',`${10000/w}% ${10000/h}%`);
      face.style.setProperty('--uv-position',`${100*x/(100-w)}% ${100*y/(100-h)}%`);
      face.append(document.createElement('b'));
      assembly.append(face);
    }
    panel.prepend(assembly);
  }

  function settle() {
    complete = true;
    formedAt = elapsed;
    section.classList.remove('overview-gathering');
    syncDepth();
    assembly?.remove();
    assembly = null;
    panel.style.removeProperty('--formed');
    panel.style.removeProperty('--writing');
    canvas.width = canvas.height = foreground.width = foreground.height = 1;
    canvas.remove();
    foreground.remove();
  }

  function measure() {
    const area = scene.getBoundingClientRect(), surface = panel.getBoundingClientRect();
    width = area.width;
    height = area.height;
    box = { x:surface.x-area.x, y:surface.y-area.y, w:surface.width, h:surface.height };
    aura?.resize();
    if (complete) return;
    const ratio = Math.min(devicePixelRatio || 1, 1.25, 2250 / Math.max(1,width));
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    foreground.width = canvas.width;
    foreground.height = canvas.height;
    near.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function wisp(layer, x, y, w, h, angle, color, alpha) {
    layer.save();
    layer.translate(x, y);
    layer.rotate(angle);
    layer.globalAlpha = alpha;
    layer.drawImage(fog[color], -w/2, -h/2, w, h);
    layer.restore();
  }

  function journey(i, time) {
    const [u,v] = fragments[i].origin;
    const start = (i*7%11)*.008;
    const t = clamp((time-start)/(.81 + (i*3%5)*.014-start));
    const rest = 1-t*t*(3-2*t);
    const angle = Math.atan2(v-50,u-50);
    const close = i >= 9;
    const turn = (.88+.13*Math.sin(i*1.62))*rest;
    const rx = close ? 27 : Math.min(76,width/box.w*39);
    const ry = close ? 19 : 38 + 4*Math.sin(i*1.7);
    const dx = u-50, dy = v-50;
    const alongX = (1-rest)*Math.hypot(dx,dy) + rest*rx;
    const alongY = (1-rest)*Math.hypot(dx,dy) + rest*ry;
    return {
      x:alongX*Math.cos(angle-turn)-dx,
      y:alongY*Math.sin(angle-turn)-dy,
      roll:(i%2 ? -1 : 1)*(18+i*3)*rest,
      yaw:(i%3 === 0 ? 1 : -1)*(33+i*1.9)*rest,
      pitch:Math.cos(i*1.3)*39*rest,
      scale:1-(.40+.026*(i%5))*rest,
      visible:clamp((time-start*.4+.02)/.09),
      cutLight:clamp((rest-.015)/.35),
    };
  }

  function assemble(progress) {
    const faces = assembly.children;
    for (let i=0; i<faces.length; i++) {
      const pose = journey(i,progress);
      faces[i].style.transform = `translate(${box.w*pose.x/100}px,${box.h*pose.y/100}px) perspective(${box.w*1.8}px) rotateZ(${pose.roll}deg) rotateY(${pose.yaw}deg) rotateX(${pose.pitch}deg) scale(${pose.scale})`;
      faces[i].style.opacity = pose.visible;
      faces[i].style.setProperty('--cut-light',pose.cutLight);
      const old = journey(i,Math.max(0,progress-.04));
      const [u,v] = fragments[i].origin;
      const x = box.x + box.w*(u+pose.x)/100, y = box.y + box.h*(v+pose.y)/100;
      const dx=(old.x-pose.x)*box.w/100, dy=(old.y-pose.y)*box.h/100;
      const wake = Math.sin(Math.PI*clamp(progress/.87))*Math.min(1,Math.hypot(dx,dy)/9);
      if (wake < .01) continue;
      const trailAngle=Math.atan2(dy,dx);
      for(let j=1; j<=5; j++) {
        const past=journey(i,Math.max(0,progress-j*.021)), f=j/6;
        const sx=box.x+box.w*(u+past.x)/100, sy=box.y+box.h*(v+past.y)/100;
        wisp(ctx,sx,sy,box.w*(.09+.04*f),box.h*(.014+.014*f),
          trailAngle+Math.sin(i+f*4)*.08,i%3,wake*(1-f)*.60);
      }
      if (wake>.38) {
        const flightAngle = trailAngle+.6*Math.sin(progress*5+i);
        wisp(near,x+dx*.63,y+dy*.63,box.w*.040,2,flightAngle,i%3,wake*.27);
      }
    }
    panel.style.setProperty('--writing',clamp((progress-.35)/.35));
    panel.style.setProperty('--formed',clamp((progress-.84)/.11));
    // A few contact points catch the light in sequence as the final edges seal.
    for (const [i,[u,v]] of joins.entries()) {
      const peak = Math.sin(Math.PI*clamp((progress-.765-i*.023)/.091))**2;
      if (peak < .01) continue;
      const x=box.x+u*box.w/100, y=box.y+v*box.h/100;
      wisp(near,x,y,box.w*(.065+.05*peak),5,-.54+i*.24,i%3,peak*.9);
    }
  }

  const clamp = n => Math.min(1,Math.max(0,n));

  function draw(now) {
    frame = requestAnimationFrame(draw);
    const interval = complete ? 1000/24 : 1000/40;
    if (previous && now - previous < interval-1) return;
    elapsed += previous ? now-previous : 0;
    previous = now;
    if (!complete) {
      ctx.clearRect(0,0,width,height);
      near.clearRect(0,0,width,height);
    }
    const p = complete ? 1 : Math.min(1, elapsed/duration);
    if (!complete && p < 1) assemble(p);
    else if (!complete) settle();
    const angle = complete ? (elapsed - formedAt) / 120000 * 2 * Math.PI : 0;
    if (complete) panel.style.setProperty('--crystal-angle', angle + 'rad');
    aura?.draw(elapsed/1000, p, angle);
  }

  function sync() {
    syncDepth();
    if (motion.matches) prepareMaterial();
    if (desktop.matches && inView && !aura) {
      aura = window.createOverviewAtmosphere?.(scene, panel);
      aura?.resize();
    }
    if (desktop.matches && !motion.matches && inView) {
      entered = true;
      if (!complete) settle();
      panel.style.removeProperty('--crystal-angle');
      aura?.draw(0, 1);
    } else if (!desktop.matches && aura) {
      aura.destroy();
      aura = null;
    }
    const active = motion.matches && ready && inView && !document.hidden;
    section.classList.toggle('overview-motion-active', active);
    section.classList.toggle('overview-awaiting', motion.matches && !entered && !active);
    if (!active) {
      cancelAnimationFrame(frame);
      frame = previous = 0;
      if (!motion.matches && entered && !complete) settle();
      return;
    }
    if (!entered) {
      entered = true;
      mountFacets();
      section.classList.add('overview-gathering');
    }
    if (!frame) { measure(); previous = performance.now(); frame = requestAnimationFrame(draw); }
  }

  const resize = new ResizeObserver(() => {
    if (!desktop.matches || !inView) return;
    measure();
    if (!motion.matches) aura?.draw(0, 1);
  });
  resize.observe(section);
  resize.observe(panel);
  new IntersectionObserver(([entry]) => {
    const visibleHeight = Math.min(entry.rootBounds?.height || innerHeight,entry.boundingClientRect.height);
    const threshold = entered ? 1 : visibleHeight * .58;
    inView = entry.isIntersecting && entry.intersectionRect.height >= threshold;
    sync();
  // A section touching the bottom of the viewport can remain "intersecting"
  // at zero visible pixels. Cross a positive threshold to stop both canvases.
  }, {threshold:[0,.0001,...Array.from({length:25}, (_, i) => (i+1)/25)]}).observe(section);
  motion.addEventListener('change', sync);
  finePointer.addEventListener('change', syncDepth);
  scene.addEventListener('pointermove', trackDepth, {passive:true});
  scene.addEventListener('pointerleave', resetLook);
  scene.addEventListener('pointercancel', resetLook);
  window.addEventListener('blur', resetLook);
  desktop.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  sync();
})();
