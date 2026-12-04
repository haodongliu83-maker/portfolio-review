(() => {
  const section = document.getElementById('overview');
  const panel = section?.querySelector('.overview-copy');
  if (!panel || !window.IntersectionObserver || !window.ResizeObserver) return;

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
  // Each shard starts inside the viewport and lands on a different broad facet.
  const flights = [
    { art:3,  color:0, startX:.06, startY:.16, turn:-1.12, dockX:.33, dockY:.27, size:.096 },
    { art:11, color:2, startX:.94, startY:.18, turn:1.06, dockX:.70, dockY:.20, size:.077 },
    { art:13, color:1, startX:.10, startY:.88, turn:.89, dockX:.29, dockY:.75, size:.067 },
    { art:5,  color:0, startX:.94, startY:.77, turn:-1.04, dockX:.72, dockY:.79, size:.091 },
  ];
  const dust = Array.from({length:64}, (_, i) => ({
    position: (i * .618033989) % 1, spread: (i * .41421356) % 1,
    phase: i * 1.37, size: .55 + (i % 5) * .2, color: i % 3,
  }));
  const duration = 1600;
  let width, height, box, textAreas = [], frame = 0, previous = 0, elapsed = 0;
  let inView = false, entered = false, complete = false;
  let assembly = null;

  function mountFacets() {
    assembly = document.createElement('span');
    assembly.className = 'overview-assembly';
    assembly.setAttribute('aria-hidden','true');
    assembly.style.setProperty('--mineral-texture',getComputedStyle(panel,'::before').backgroundImage);
    for (let i=0; i<3; i++) assembly.append(document.createElement('i'));
    panel.prepend(assembly);
  }

  function settle() {
    complete = true;
    section.classList.remove('overview-gathering');
    assembly?.remove();
    assembly = null;
  }

  function measure() {
    const area = section.getBoundingClientRect(), surface = panel.getBoundingClientRect();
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

  function position(f, p) {
    const radius = Math.pow(1-p, 1.55);
    const dockX = box.x + f.dockX * box.w, dockY = box.y + f.dockY * box.h;
    const dx = f.startX - dockX / width, dy = f.startY - dockY / height;
    const reach = Math.hypot(dx,dy)*radius;
    const theta = Math.atan2(dy,dx) + f.turn * (1-radius);
    return {
      x:dockX + Math.cos(theta)*width*reach,
      y:dockY + Math.sin(theta)*height*reach,
      theta,
    };
  }

  function assemble(progress) {
    flights.forEach((f, i) => {
      const p = Math.min(1, Math.max(0, (progress - i * .035) / .87));
      if (p === 0 || p === 1) return;
      const alpha = Math.min(1, p * 8, (1-p) * 5);
      const head = position(f, p);
      const length = Math.min(width, 1800) * f.size * (1-p*.83);
      for (let j = 1; j <= 12; j++) {
        const trail = j / 12, q = Math.max(0, p - trail * .23);
        const past = position(f, q);
        const spin = past.theta + q*11 + trail*8;
        const spread = trail * (5 + length*.12);
        const x = past.x + Math.sin(spin)*spread;
        const y = past.y + Math.cos(spin)*spread;
        wisp(ctx, x, y, length*.85+18, length*.24+6, past.theta+.24, f.color, alpha*(1-trail)*.30);
        ctx.fillStyle = `rgba(${colors[f.color]},${alpha*(1-trail)*.77})`;
        ctx.fillRect(x + Math.cos(j*9)*spread, y + Math.sin(j*4)*spread, 1.5, 1.5);
      }
      const image = f.image;
      if (image?.complete && image.naturalWidth) {
        ctx.save();
        ctx.translate(head.x, head.y);
        ctx.rotate(head.theta + Math.PI*.48 + p*.98);
        ctx.globalAlpha = alpha*.93;
        const w = length * image.naturalWidth / image.naturalHeight;
        ctx.drawImage(image, -w/2, -length/2, w, length);
        ctx.restore();
      }
    });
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
    const active = motion.matches && inView && !document.hidden;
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
      for (const f of flights) {
        f.image = new Image();
        f.image.src = `assets/splinter-${f.art}.webp`;
      }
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
    const threshold = entered ? 1 : visibleHeight * .16;
    inView = entry.isIntersecting && entry.intersectionRect.height >= threshold;
    sync();
  }, {threshold:[0,.001,.08,.16,.2,.3,.5,1]}).observe(section);
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  sync();
})();
