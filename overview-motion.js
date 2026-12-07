(() => {
  const section = document.getElementById('overview');
  const scene = section?.querySelector('.overview-scene');
  const panel = section?.querySelector('.overview-copy');
  const root = document.documentElement;
  if (!scene || !panel || !window.IntersectionObserver) return;

  const desktop = matchMedia('(min-width:701px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
  const entranceDuration = 2.84;
  const frameInterval = 1000 / 30;
  let state = 'awaiting';
  let visible = false;
  let frame = 0;
  let lastDraw = 0;
  let elapsed = 0;
  let atmosphere;
  let travelFrame = 0;
  let travelLight;
  let lastTravelDraw = 0;
  let caustic;
  let causticRequested = false;

  function setState(next) {
    section.classList.remove('overview-' + state);
    state = next;
    section.classList.add('overview-' + state);
  }

  function ease(start, end, time) {
    const progress = Math.max(0, Math.min(1, (time - start) / (end - start)));
    return progress * progress * (3 - 2 * progress);
  }

  function prepareCaustic() {
    if (causticRequested || !desktop.matches || reducedMotion.matches) return;
    causticRequested = true;
    const image = new Image();
    image.decoding = 'async';
    image.src = 'assets/overview-caustic.webp';
    image.decode().then(() => {
      const source = document.createElement('canvas');
      source.width = 400;
      source.height = 136;
      const ctx = source.getContext('2d', {willReadFrequently:true});
      if (!ctx) return;
      ctx.drawImage(image, 0, 0, source.width, source.height);
      const {width, height} = source;
      const pixels = ctx.getImageData(0, 0, width, height).data;
      const centreline = new Float32Array(width);
      // Register the fine fibers to their brightest crest so the image bends with the live edge.
      for (let x = 0; x < width; x++) {
        let weight = 0, vertical = 0;
        for (let y = 0; y < height; y++) {
          const intensity = (pixels[(y * width + x) * 4 + 1] / 255) ** 3;
          weight += intensity;
          vertical += y * intensity;
        }
        centreline[x] = weight > .02 ? vertical / weight : height / 2;
      }
      caustic = {pixels, centreline, width, height};
    }).catch(() => { /* The live light remains visible while the texture is unavailable. */ });
  }

  function createTravelLight() {
    const canvas = document.createElement('canvas');
    canvas.className = 'overview-scroll-light';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.width = 900;
    canvas.height = 200;
    const context = canvas.getContext('2d');
    if (!context) return null;
    const {width, height} = canvas;
    const surface = context.createImageData(width, height);
    const pixels = surface.data;
    const boundaries = new Float32Array(width);
    const drops = [.065, .188, .229, .366, .515, .692, .736, .895, .973];
    const channels = [.017, .079, .117, .196, .278, .363, .422, .563, .62, .724, .771, .856, .918, .989]
      .map((x, index) => ({
        x,
        phase: index * 1.77,
        width: .019 + .026 * random(index + 23),
        length: .12 + .25 * random(index + 103),
      }));

    function random(cell) {
      const value = Math.sin(cell * 127.1 + 42.6) * 43758.5453;
      return value - Math.floor(value);
    }

    function noise(value) {
      const cell = Math.floor(value);
      const position = value - cell;
      const weight = position * position * (3 - 2 * position);
      return random(cell) * (1 - weight) + random(cell + 1) * weight;
    }

    function front(x, time) {
      const folds = noise(x * 13.8 + time * .95) - .5;
      const threads = noise(x * 48 + time * .93 + 63) - .5;
      let stream = 0;
      for (const channel of channels) {
        const centre = channel.x + .014 * Math.sin(time * 1.8 + channel.phase);
        const depth = (x - centre) / channel.width;
        if (Math.abs(depth) >= 1) continue;
        const breath = .57 + .43 * Math.sin(time * 3.3 + channel.phase);
        const trough = (1 - depth * depth) ** 4 * channel.length * (.66 + breath * .34);
        stream = Math.max(stream, trough);
      }
      return height * (.365 + folds * .18 + threads * .095 + stream);
    }

    function draw(time) {
      pixels.fill(0);
      for (let column = 0; column < width; column++) {
        boundaries[column] = front(column / (width - 1), time);
      }
      for (let column = 0; column < width; column++) {
        const x = column / (width - 1);
        const boundary = boundaries[column];
        const texture = noise(x * 22 - time * .8 + 100);
        const strands = noise(x * 68 + time * .62 + 30) ** 2.8;
        const tailLength = 35 + texture * 49 + strands * 43;
        const heat = .42 + noise(x * 17 + time * 2.2 + 14) * .74;
        const rise = (boundaries[Math.min(width - 1, column + 1)] - boundaries[Math.max(0, column - 1)]) * .5;
        const thickness = (1.85 + texture * 1.85) * Math.min(2.1, Math.hypot(1, rise));
        const weave = (x * 1.32 + time * .10) % 2;
        const artColumn = caustic ? Math.floor((1 - Math.abs(weave - 1)) * (caustic.width - 1)) : 0;
        const lower = Math.min(height - 1, Math.ceil(boundary + 35));
        for (let row = Math.max(0, Math.floor(boundary - tailLength)); row <= lower; row++) {
          const distance = row - boundary;
          const edge = Math.max(0, 1 - Math.abs(distance) / thickness);
          const haze = Math.max(0, 1 - Math.abs(distance) / 32);
          const tail = distance < 0 ? Math.max(0, 1 + distance / tailLength) : 0;
          const fold = Math.max(0, 1 - Math.abs(distance + 5 + texture * 10) / (3.8 + strands * 3));
          const tailFalloff = tail * (.23 + .77 * tail);
          const ribbon = heat * (.52 * edge + .37 * haze * haze +
            (.57 + .26 * strands) * tailFalloff + .12 * texture * fold);
          const hue = edge * edge * .89 + .13 * tail * tail;
          const artRow = caustic ? Math.floor(caustic.centreline[artColumn] + distance * .46) : -1;
          const fiber = artRow >= 0 && artRow < caustic.height ?
            caustic.pixels[(artRow * caustic.width + artColumn) * 4 + 1] / 255 : 0;
          const pixel = (row * width + column) * 4;
          const feather = Math.min(1, row / 9, (height - 1 - row) / 12);
          pixels[pixel] = 23 + hue * 187 + fiber * 37;
          pixels[pixel + 1] = 99 + hue * 134 + fiber * 25 + (tail - edge) * 18;
          pixels[pixel + 2] = 255;
          pixels[pixel + 3] = (1 - (1 - Math.min(1, ribbon)) * (1 - fiber * .53)) * feather * 255;
        }
      }
      context.putImageData(surface, 0, 0);
      for (const start of drops) {
        const phase = (time * (1.4 + start) + start * 12) % 1;
        const x = start * width + Math.sin(time * 3.3 + start * 20) * 7;
        const y = front(x / width, time) + 10 + phase * (20 + start * 14);
        const intensity = ease(.07, .23, phase) * (1 - ease(.35, .93, phase));
        if (intensity <= .02) continue;
        const radius = 4 + start * 3;
        context.save();
        context.translate(x, y);
        context.scale(.68, 1.3);
        const glow = context.createRadialGradient(0, 0, 0, 0, 0, radius);
        glow.addColorStop(0, 'rgba(172,233,255,' + intensity * .85 + ')');
        glow.addColorStop(.17, 'rgba(74,170,255,' + intensity * .61 + ')');
        glow.addColorStop(1, 'rgba(41,113,255,0)');
        context.fillStyle = glow;
        context.fillRect(-radius, -radius, radius * 2, radius * 2);
        context.restore();
      }
    }

    document.body.append(canvas);
    return {canvas, draw};
  }

  function paintTravel(now) {
    travelFrame = 0;
    const top = section.getBoundingClientRect().top;
    // Read the position of the shared backdrop seam without altering the native scroll path.
    const crossing = desktop.matches && !reducedMotion.matches && !document.hidden &&
      top > 1 && top < innerHeight - 1;
    root.classList.toggle('overview-crossing', crossing);
    if (!crossing) return;
    const progress = 1 - top / innerHeight;
    root.style.setProperty('--overview-travel', progress.toFixed(4));
    root.style.setProperty('--overview-glancing-light',
      (ease(.015, .25, progress) * (1 - ease(.67, .98, progress))).toFixed(4));
    if (!travelLight) travelLight = createTravelLight();
    if (!travelLight) return;
    travelLight.canvas.style.top = top.toFixed(2) + 'px';
    if (now - lastTravelDraw >= frameInterval - .5) {
      lastTravelDraw = now;
      travelLight.draw(now * .001);
    }
    queueTravel();
  }

  function queueTravel() {
    if (!travelFrame) travelFrame = requestAnimationFrame(paintTravel);
  }

  function drawAtmosphere() {
    const time = reducedMotion.matches ? 4.1 : elapsed;
    const density = .07 + .93 * ease(.3, 1, time);
    const crystalStrength = ease(1, 1.7, time);
    atmosphere?.draw(time, density, crystalStrength);
  }

  function finishEntrance() {
    elapsed = Math.max(elapsed, entranceDuration);
    setState('revealed');
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    const delta = now - lastDraw;
    if (delta + .5 < frameInterval) return;
    elapsed += delta / 1000;
    lastDraw = now;
    if (state === 'revealing' && elapsed >= entranceDuration) finishEntrance();
    drawAtmosphere();
  }

  function resize() {
    atmosphere?.resize();
    if (visible && !document.hidden) drawAtmosphere();
  }

  function sync() {
    const active = desktop.matches && visible && !document.hidden;
    section.classList.toggle('overview-on-screen', active);
    if (!active || reducedMotion.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      // Once started, the introduction settles even if the visitor scrolls away.
      if (state === 'revealing') finishEntrance();
    }
    if (!desktop.matches) {
      atmosphere?.destroy();
      atmosphere = null;
    }
    if (!active) return;

    if (!atmosphere) {
      atmosphere = window.createOverviewAtmosphere?.(scene, panel);
      atmosphere?.resize();
    }
    if (reducedMotion.matches) {
      if (state !== 'revealed') finishEntrance();
    } else {
      if (state === 'awaiting') setState('revealing');
      if (!frame) {
        lastDraw = performance.now();
        frame = requestAnimationFrame(tick);
      }
    }
    drawAtmosphere();
  }

  setState('awaiting');
  const observer = new IntersectionObserver(entries => {
    const entry = entries.at(-1);
    const height = Math.min(entry.rootBounds?.height || innerHeight, entry.boundingClientRect.height);
    const requiredHeight = height * (state === 'awaiting' ? .55 : .04);
    visible = entry.isIntersecting && entry.intersectionRect.height >= requiredHeight;
    sync();
  }, {threshold: [0, .001, ...Array.from({length: 20}, (_, index) => (index + 1) / 20)]});
  observer.observe(section);
  if (window.ResizeObserver) {
    const sizes = new ResizeObserver(resize);
    sizes.observe(scene);
    sizes.observe(panel);
  }
  desktop.addEventListener('change', sync);
  reducedMotion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  desktop.addEventListener('change', queueTravel);
  reducedMotion.addEventListener('change', queueTravel);
  desktop.addEventListener('change', prepareCaustic);
  reducedMotion.addEventListener('change', prepareCaustic);
  window.addEventListener('scroll', queueTravel, {passive:true});
  window.addEventListener('resize', queueTravel, {passive:true});
  window.addEventListener('pageshow', queueTravel);
  document.addEventListener('visibilitychange', queueTravel);
  prepareCaustic();
})();
