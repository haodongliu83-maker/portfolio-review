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
  const wash = document.createElement('span');
  wash.className = 'overview-lightwash';
  wash.setAttribute('aria-hidden', 'true');
  panel.prepend(wash);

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
  // The six rim pieces share edges with the irregular central face. At rest
  // their texture coordinates are those of the single finished crystal.
  const core = [[31,28],[59,22],[74,47],[64,70],[39,75],[24,55]];
  const outside = [[[10,0],[74,0]],[[74,0],[100,0],[100,31]],
    [[100,31],[100,100],[94,100]],[[94,100],[30,100]],
    [[30,100],[0,100],[0,64]],[[0,64],[0,0],[10,0]]];
  const launches = [[-26,-8],[23,-12],[34,6],[21,11],[-31,10],[-34,-5],[-23,17]];
  const origins = [[44,14],[76,26],[84,60],[55,85],[22,72],[17,39],[48,48]];
  const cuts = outside.map((edge,i) => [...edge,core[(i+1)%core.length],core[i]]);
  cuts.push(core);
  const dust = Array.from({length:64}, (_, i) => ({
    position: (i * .618033989) % 1, spread: (i * .41421356) % 1,
    phase: i * 1.37, size: .55 + (i % 5) * .2, color: i % 3,
  }));
  const duration = 4000;
  let width, height, box, textAreas = [], frame = 0, previous = 0, elapsed = 0;
  let inView = false, entered = false, complete = false;
  let assembly = null;
  let ready = false, material;

  function prepareMaterial() {
    if (material) return;
    material = new Image();
    material.onload = () => { ready = true; sync(); };
    material.onerror = () => { entered = true; settle(); sync(); };
    material.src = document.getElementById('overview-material').href;
  }

  function mountFacets() {
    assembly = document.createElement('span');
    assembly.className = 'overview-assembly';
    assembly.setAttribute('aria-hidden','true');
    assembly.style.setProperty('--mineral-texture',getComputedStyle(panel,'::before').backgroundImage);
    for (const [index, cut] of cuts.entries()) {
      const face = document.createElement('i');
      face.style.setProperty('--fracture','polygon(' + cut.map(([x,y]) => x+'% '+y+'%').join(',') + ')');
      face.style.transformOrigin = origins[index].map(value => value+'%').join(' ');
      assembly.append(face);
    }
    panel.prepend(assembly);
  }

  function settle() {
    complete = true;
    section.classList.remove('overview-gathering');
    assembly?.remove();
    assembly = null;
    panel.style.removeProperty('--formed');
    panel.style.removeProperty('--writing');
  }

  function measure() {
    const area = scene.getBoundingClientRect(), surface = panel.getBoundingClientRect();
    width = area.width;
    height = area.height;
    box = { x:surface.x-area.x, y:surface.y-area.y, w:surface.width, h:surface.height };
    textAreas = [...panel.querySelectorAll('.overview-intro, .overview-story')].map(el => {
      const r = el.getBoundingClientRect();
      return { left:r.left-area.x, right:r.right-area.x, top:r.top-area.y, bottom:r.bottom-area.y };
    });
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

  function journey(index, time) {
    const start = (index % 3) * .035;
    const t = clamp((time - start) / (.83 - start + (index % 2) * .036));
    const eased = t*t*(3-2*t);
    const theta = eased * 1.12;
    const [dx,dy] = launches[index];
    return {
      x:(dx*Math.cos(theta) - dy*Math.sin(theta)) * (1-eased),
      y:(dx*Math.sin(theta) + dy*Math.cos(theta)) * (1-eased),
      spin:((index%2 ? 23 : -19) + index) * (1-eased),
      scale:.47 + .53*eased,
      light:clamp((time-start*.5+.025)/.12),
    };
  }

  function assemble(progress) {
    const faces = assembly.children;
    assembly.style.setProperty('--exposed-depth',Math.min(14,box.w*.016)*(1-clamp((progress-.50)/.34))+'px');
    for (let i=0; i<faces.length; i++) {
      const face = journey(i,progress);
      faces[i].style.transform = `translate(${face.x}%,${face.y}%) rotate(${face.spin}deg) scale(${face.scale})`;
      faces[i].style.opacity = face.light;
      // A physical wake follows each moving face on its own curved trajectory.
      for (let k=1; k<=7; k++) {
        const behind = k/8, past = journey(i,Math.max(0,progress-.15*behind));
        const x = box.x + box.w*(origins[i][0]+past.x)/100;
        const y = box.y + box.h*(origins[i][1]+past.y)/100;
        const wake = Math.sin(Math.PI*Math.min(1,progress/.88))*(1-behind);
        const curl = progress*7 + i + behind*4.8;
        wisp(ctx,x+9*behind*Math.cos(curl),y+13*behind*Math.sin(curl),
          box.w*(.10+.07*behind),box.h*(.018+.022*behind),curl*.37,i%3,wake*.7);
        const radius = box.w*.028*behind;
        const dustX = x + radius*Math.cos(curl*1.3+i);
        const dustY = y + radius*Math.sin(curl*1.3+i);
        ctx.fillStyle = `rgba(${colors[i%3]},${wake*.70})`;
        ctx.fillRect(dustX,dustY,1.5+behind,1.5+behind);
      }
    }
    panel.style.setProperty('--writing',clamp((progress-.23)/.39));
    panel.style.setProperty('--formed',clamp((progress-.83)/.10));
    // As the joins close, brief caustics catch the actual fracture junctions.
    for (const [i,point] of core.entries()) {
      const intensity = Math.max(0,1-Math.abs(progress-(.85+i*.014))/.038);
      if (!intensity) continue;
      const x = box.x + point[0]*box.w/100, y = box.y + point[1]*box.h/100;
      wisp(near,x,y,box.w*.09,6,-.72,i%3,intensity*.85);
    }
  }

  const tau = Math.PI * 2;
  const clamp = n => Math.min(1,Math.max(0,n));
  function clearance(x,y,reachX,reachY) {
    let fade = 1;
    for (const area of textAreas) {
      const dx = Math.max(0,area.left-x,x-area.right)/reachX;
      const dy = Math.max(0,area.top-y,y-area.bottom)/reachY;
      fade = Math.min(fade,clamp((Math.hypot(dx,dy)-.65)/.75));
    }
    return fade;
  }
  function orbit(a, band, t) {
    const c = Math.cos(a), s = Math.sin(a);
    const bend = Math.sin(a*3 + t*.16 + band) * .037;
    const x = (.427 + bend + band*.012) * c;
    const y = (.356 + bend - band*.012) * s - c*.14 + .044*Math.sin(2*a - t*.13);
    return { x:box.x+(x+.5)*box.w, y:box.y+(y+.5)*box.h, depth:Math.sin(a+.35) };
  }
  function atmosphere(t, gain) {
    for (let band=0; band<3; band++) {
      const start = t*(.058+band*.009) + band*2.13 + 2.4;
      for (let i=0; i<19; i++) {
        const u = (i+.5)/19;
        const a = start + (u-.5)*(1.62+band*.21);
        const point = orbit(a,band,t), next = orbit(a+.025,band,t);
        const tangent = Math.atan2(next.y-point.y,next.x-point.x);
        const envelope = Math.sin(Math.PI*u)**1.6;
        const curl = Math.sin(u*10.4+t*.32+band);
        const thickness = 13 + (.5+.5*curl) * Math.min(45,box.h*.11);
        const opacity = envelope*(.24+.09*curl)*gain;
        const front = clamp((point.depth+.22)/.44);
        const w = Math.max(55,box.w*(.095+envelope*.055));
        if (front<1) wisp(ctx,point.x,point.y,w,thickness,tangent+.07*curl,band,opacity*(1-front));
        // A soft clearance follows the actual copy columns even when text reflows.
        const fade = clearance(point.x,point.y,w*.52,thickness*.9+w*Math.abs(Math.sin(tangent))*.45);
        // The far pass also leaves a faint transmitted glow on the glass face.
        if (fade>0) wisp(near,point.x,point.y,w,thickness,tangent+.07*curl,band,opacity*(.14+.86*front)*fade);
      }
    }
    for (const d of dust) {
      const a = d.position*tau + t*(.052+d.color*.009);
      const point = orbit(a,d.color,t);
      const x = point.x + Math.sin(a*3+d.phase)*d.spread*24;
      const y = point.y + Math.cos(a*4+d.phase)*d.spread*32;
      const alpha = (.19+.17*Math.sin(t*.47+d.phase)) * gain * clearance(x,y,32,24);
      const layer = point.depth>0 ? near : ctx;
      layer.fillStyle = `rgba(${colors[d.color]},${alpha})`;
      layer.fillRect(x,y,d.size,d.size);
    }
  }

  function draw(now) {
    frame = requestAnimationFrame(draw);
    const interval = complete ? 1000/24 : 1000/40;
    if (previous && now - previous < interval-1) return;
    elapsed += previous ? now-previous : 0;
    previous = now;
    ctx.clearRect(0,0,width,height);
    near.clearRect(0,0,width,height);
    const p = Math.min(1, elapsed/duration);
    if (!complete && p < 1) assemble(p);
    else if (!complete) settle();
    atmosphere(elapsed/1000, Math.min(1,p*1.4));
  }

  function sync() {
    if (motion.matches) prepareMaterial();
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

  const resize = new ResizeObserver(() => { if (motion.matches && inView) measure(); });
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
  document.addEventListener('visibilitychange', sync);
  sync();
})();
