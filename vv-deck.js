function createVvDeck(button, panel, audio, motion) {
  const canvas = panel.querySelector('.vv-wave canvas');
  const ctx = canvas.getContext('2d');
  const sleeve = panel.querySelector('.vv-sleeve');
  const pause = panel.querySelector('#header-sound-stop');
  const crystal = document.createElement('span');
  crystal.className = 'vv-jewel';
  crystal.setAttribute('aria-hidden','true');
  button.parentNode.append(crystal);
  let pending = 0, last = 0, width = 0, height = 0, ink;
  const anims = new Set();
  const duration = () => Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : vvTrack.duration;
  const visible = () => !panel.hidden && !panel.inert && !document.hidden;
  function resize() {
    if (!ctx || !visible()) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ink = ctx.createLinearGradient(0,0,width,0);
    ink.addColorStop(0,'#70edff');
    ink.addColorStop(.55,'#a5baff');
    ink.addColorStop(1,'#f3bcff');
    paint();
  }
  function request() {
    if (!pending && visible() && ctx) pending = requestAnimationFrame(paint);
  }
  function paint(now = 0) {
    if (now) pending = 0;
    if (!ctx || !visible() || !width) return;
    const running = !audio.paused && !audio.seeking && audio.readyState >= 3 && motion.matches;
    if (running) request();
    if (running && now && now-last < 32) return;
    last = now;
    const progress = Math.min(1, audio.currentTime / duration());
    const values = vvTrack.envelope, spacing = width / values.length;
    const beat = running && portfolioSoundtrack.read();
    // Only the light pulses. The pause glyph remains fixed on the center.
    const intensity = beat ? Math.min(1,beat.bass*.5+beat.attack) : 0;
    pause.style.setProperty('--vv-pulse',intensity.toFixed(2));
    const levels = beat ? [beat.high,beat.mid,beat.bass,beat.attack,beat.voice] : [];
    ctx.clearRect(0,0,width,height);
    ctx.lineWidth = Math.max(1, spacing * .57);
    ctx.lineCap = 'round';
    const cursor = progress * width;
    for (let i = 0; i < values.length; i++) {
      const x = spacing * (i + .5);
      const d = Math.abs(cursor - x) / spacing;
      const amp = Math.max(.04,(values[i] - 42)/58);
      const pulse = (levels[i%5] || 0) * Math.max(0, 1 - d/8);
      const h = Math.min(height/2-3, 1.4 + height * (.36 * amp + .27 * pulse));
      ctx.strokeStyle = d < 1 ? '#fff' : x < cursor ? ink : '#d9e0ff73';
      ctx.beginPath();
      ctx.moveTo(x, height/2 - h);
      ctx.lineTo(x, height/2 + h);
      ctx.stroke();
    }
    ctx.fillStyle = '#e6f9ff';
    ctx.shadowBlur = 7;
    ctx.shadowColor = '#7edeff';
    ctx.fillRect(Math.min(width-2,cursor), 3, 2, height-6);
    ctx.shadowBlur = 0;
  }
  new ResizeObserver(resize).observe(canvas);
  for (const event of ['playing','timeupdate','pause','seeking','seeked','loadedmetadata']) audio.addEventListener(event,request);
  motion.addEventListener('change',request);
  document.addEventListener('visibilitychange',request);
  function reset() {
    for (const a of anims) { a.onfinish = null; a.cancel(); }
    anims.clear();
    cancelAnimationFrame(pending);
    pending = 0;
  }
  function play(el, keys, duration, delay = 0, done) {
    const a = el.animate(keys,{duration,delay,easing:'cubic-bezier(.22,.75,.24,1)',fill:'backwards'});
    anims.add(a);
    a.onfinish = () => { anims.delete(a); if (done) done(); };
  }
  function present(open, place) {
    reset();
    panel.inert = !open;
    if (open) { panel.hidden = false; place(); resize(); }
    if (panel.hidden || document.hidden || !motion.matches) { panel.hidden = !open; return; }
    // Anchor both ends to the actual artwork, including when clamped at a screen edge.
    const cover = sleeve.getBoundingClientRect(), hand = button.getBoundingClientRect();
    const dx = cover.left + cover.width/2 - hand.left - hand.width/2;
    const dy = cover.top + cover.height/2 - hand.top - hand.height*.72;
    const gem = (x,y,r,s,opacity) => ({transform:'translate('+x+'px,'+y+'px) rotate('+r+'deg) scale('+s+')',opacity});
    const path = [gem(0,0,0,.22,0),gem(dx*.16,dy*.04,36,.78,1),gem(dx*.78,dy*.4,98,1,1),gem(dx,dy,169,1.55,0)];
    play(crystal,open ? path : path.reverse(),open ? 515 : 410);
    const closed = {opacity:0,transform:'scale(.48,.33)'};
    const rest = {opacity:1,transform:'none'};
    if (open) {
      play(panel,[closed,{opacity:1,transform:'scale(1.017)',offset:.68},rest],360,95);
      play(sleeve,[{opacity:0,transform:'rotate(-36deg) scale(.24)'},rest],400,125);
    } else play(panel,[rest,closed],186,0,()=>{panel.hidden=true;});
  }
  return {present,reset,duration,request};
}
