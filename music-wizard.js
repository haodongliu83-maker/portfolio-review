(() => {
  const wizard = document.querySelector('.music-wizard');
  const nav = document.querySelector('.portfolio-nav');
  const audio = document.getElementById('soundtrack');
  if (!wizard || !nav || !audio) return;
  const $ = selector => wizard.querySelector(selector);
  const button = $('#header-sound'), bubble = $('#header-sound-tip'), panel = $('#wizard-panel');
  const acting = createChimeActing(button);
  const flight = createChimeFlight(button,acting,wake);
  const start = $('#header-sound-play'), stop = $('#header-sound-stop'), volume = $('#wizard-volume');
  const title = $('#wizard-panel-title');
  const seek = $('.chime-track input'), clocks = wizard.querySelectorAll('.chime-track time');
  const hint = $('#wizard-portal-hint'), listen = $('#header-sound-prompt');
  const first = $('.chime-first'), second = $('.chime-second');
  const compact = matchMedia('(max-width:700px), (max-height:500px) and (pointer:coarse)');
  const motion = matchMedia('(prefers-reduced-motion:no-preference)');
  const deck = createVvDeck(button,panel,audio,motion);
  // One readable cue per scene. Leaving during the approach must not
  // silently consume a caption the visitor has never seen.
  const sceneKey = key => key === 'flat' ? 'packaging' : key;
  const seen = new Set();
  let approached='',retryFlight=false;
  const fold = document.getElementById('pkg-toggle');
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  let chapter = '', message = '', settling, timeout, hover, origin;
  const current = () => {
    if (document.documentElement.hasAttribute('data-domestic-page')) return 'gallery';
    const link = nav.querySelector('[aria-current]');
    const key = link?.dataset.collection || link?.hash.slice(1) || 'home';
    return key === 'packaging' && fold?.getAttribute('aria-pressed') === 'true' ? 'flat' : key;
  };
  const available = () => compact.matches && !wizard.inert && !document.hidden &&
    !document.documentElement.hasAttribute('data-portfolio-loading') && !document.querySelector('dialog[open]');
  const playing = () => ['playing','loading'].includes(portfolioSoundtrack.state);
  const focus = node => node.focus({preventScroll:true});

  // Let each chapter's own controls handle navigation, history and dialogs.
  const lines = {
    home: ['嗨，分你一只耳机？', '听听看', '先不听'],
    hello: ['嗨，我是 vv。', '点我调音乐，也可以拉拉帽子。'],
    overview: ['想先看浩东的哪类作品？', '平面设计', '#commerce-nav', '3D 渲染', 'a[data-collection="render"]'],
    commerce: ['先走哪扇门？', '国内电商', '.commerce-portal[data-market="domestic"]',
      '跨境电商', '.commerce-portal[data-market="crossborder"]'],
    gallery: ['一张后面，还有一叠。', '左右拖着翻，点开看大图。'],
    render: ['按住拖一拖，看看背面。', '换个模型', '.render-next'],
    'ai-video': ['这段值得看大画面。', '放大看', '.screening-screen', '换一条', '.screening-next'],
    manuals: ['这里能看清每一页。', '放大说明书', '.manual-read'],
    packaging: ['猜猜它是怎么折的？', '拆开看看', '#pkg-toggle'],
    flat: ['折线和尺寸都在这儿。', '看看刀模', '#pkg-view', '折回去', '#pkg-toggle'],
    blocked: ['轻点一下，咱们接着听。', '继续播放', '先不听'],
    interrupted: ['刚才听到这里。', '接着听', '先不听'],
    failed: ['唱片没转起来。', '再试一次', '先不听']
  };
  const problems = new Set(['failed', 'blocked', 'interrupted']);

  // The character has a fixed anchor. Only the speech tail moves when a
  // narrower display or the wordmark takes away room on the right.
  function place() {
    if (!compact.matches || !origin) return;
    const popup = !panel.hidden ? panel : bubble;
    if (popup.hidden) return;
    const {left,top,width,height,right,bottom} = origin;
    const limit = document.documentElement.clientWidth - 14;
    const logo = chapter==='home' && document.querySelector('.signature--desktop');
    const edge = logo && logo.offsetWidth ? Math.min(limit, logo.getBoundingClientRect().left - 6) : limit;
    const w = popup.offsetWidth, h = popup.offsetHeight;
    const below = popup === panel || right + 12 + w > edge;
    const x = below ? clamp(left + width * .5 - w * .42, 12, limit-w) : right + 12;
    const y = clamp(below ? bottom + 11 : top + (height-h)/2, 10, Math.max(10,innerHeight-h-10));
    wizard.dataset.popSide = below ? 'below' : 'right';
    popup.style.setProperty('--tail', (below ? clamp(left + width/2-x,26,w-25) : top+height*.53-y) + 'px');
    popup.style.left = Math.round(x-left)+'px';
    popup.style.top = Math.round(y-top)+'px';
  }
  function dock() {
    if (!compact.matches) return;
    origin = button.getBoundingClientRect();
    place();
  }
  const pop = (node, show) => {
    if (node.hidden === !show && !node.getAnimations().length) return;
    node.getAnimations().forEach(anim=>anim.cancel());
    if (show) {
      node.hidden = false;
      place();
    }
    node.inert = !show;
    if (!motion.matches || document.hidden || (!show && node.hidden)) { node.hidden = !show; return; }
    const out = {opacity:0,transform:'translateY(-4px) scale(.9)'};
    const rest = {opacity:1,transform:'none'};
    const animation = node.animate(show ? [out,{opacity:1, transform:'scale(1.016)',offset:.66},rest] : [rest,out],
      {duration:show?345:135, easing:show?'cubic-bezier(.21,.8,.28,1)':'ease-in'});
    if (!show) animation.onfinish = ()=>{ node.hidden = true; };
  };
  function dismiss(immediate = false) {
    clearTimeout(timeout);
    if (bubble.contains(document.activeElement)) focus(button);
    message = '';
    button.removeAttribute('aria-describedby');
    if (immediate) {
      dismissAnimation(bubble);
    } else pop(bubble,false);
  }
  function timeOut() {
    clearTimeout(timeout);
    if (!message || problems.has(message)) return;
    timeout = setTimeout(()=>{
      if (!bubble.matches(':focus-within') && !button.matches(':focus-visible')) dismiss();
    }, message==='home' ? 5200 : 4400);
  }
  function reply(label, selector, node) {
    node.hidden = !label;
    node.textContent = label || '';
    node.disabled = !!label && !selector && !['home','blocked','failed','interrupted'].includes(message);
    node.onclick = () => {
      const action = selector && document.querySelector(selector);
      dismiss();
      if (action) { smile(); action.click(); }
      else blink();
    };
  }
  function speak(key, requested=false) {
    if (flight.active || (!requested && ['overview','gallery'].includes(key))) return;
    if (!available() || !panel.hidden || !lines[key] || seen.has(sceneKey(key))) return;
    const invite = key==='home' || problems.has(key);
    if (!requested && !invite && !motion.matches) return;
    if (key==='home' && portfolioSoundtrack.state!=='off') return;
    if (message === key) return;
    const [line, a, target, b, other] = lines[key];
    message = key;
    hint.textContent = key==='home' && innerWidth<1000 ? '一起听歌吗？' : line;
    listen.hidden = !invite;
    listen.textContent = invite ? a : '';
    reply(invite ? null : a, target, first);
    reply(invite ? target : b, invite ? null : other, second);
    button.setAttribute('aria-describedby',hint.id);
    if (!bubble.hidden) dismissAnimation(bubble);
    pop(bubble,true);
    // No unsolicited overlays on the artwork when the side margin is too narrow.
    seen.add(sceneKey(key));
    if (!requested && !invite && (wizard.dataset.popSide==='below' || key==='gallery')) { dismiss(true); return; }
    if (key === 'home') greet();
    timeOut();
  }
  function dismissAnimation(node) {
    node.getAnimations().forEach(animation=>animation.cancel());
    node.hidden = true;
  }
  function toggle(open, keyboard=false) {
    if (open) {
      flight.cancel(true);
      dismiss(true);
      if (compact.matches) syncTrack();
    }
    if (compact.matches) deck.present(open, place);
    else { panel.hidden = !open; panel.inert = !open; }
    wizard.toggleAttribute('data-open',open);
    button.setAttribute('aria-expanded',String(open));
    button.setAttribute('aria-label',open ? 'vv，收起音乐控制' : 'vv，展开音乐控制');
    if (keyboard || (!open && panel.contains(document.activeElement))) focus(open ? (playing() ? stop : start) : button);
  }
  let launchY = 0;
  function update() {
    if (!available()) return;
    const next = current();
    const changed = sceneKey(chapter) !== sceneKey(next);
    if (changed) approached='';
    if (chapter !== next) {
      dismiss(true);
      if (wizard.hasAttribute('data-open')) toggle(false);
      chapter = next;
    }
    const state = portfolioSoundtrack.state;
    if ((changed || retryFlight) && !seen.has(sceneKey(next)) && motion.matches && !drag && !isOpen() && !problems.has(state)) {
      clearTimeout(hover);
      launchY=scrollY;
      retryFlight=false;
      const launched = flight.fly(sceneKey(next),()=>{ if (current()===next) blink(); },
        ()=>seen.add(sceneKey(next)));
      if (launched) {
        clearTimeout(grinTimer);
        wizard.removeAttribute('data-smile');
        approached=sceneKey(next);
        tx=ty=0;
        wake();
        return;
      }
    }
    if (approached!==sceneKey(chapter) || problems.has(state))
      speak(problems.has(state) ? state : chapter);
  }
  function schedule() {
    clearTimeout(settling);
    settling = setTimeout(update,chapter ? 315 : 760);
  }
  const isOpen = () => wizard.hasAttribute('data-open');
  function outside(e) {
    if (wizard.contains(e.target)) return;
    if (e.type==='pointerdown') {
      flight.cancel();
      clearTimeout(settling);
      retryFlight=false;
    }
    if (isOpen()) toggle(false);
    if (message) dismiss();
  }
  document.addEventListener('pointerdown',outside);
  document.addEventListener('focusin',outside);
  document.addEventListener('keydown', e=>{
    if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
    if (flight.active) flight.cancel();
    else if (isOpen()) toggle(false,true);
    else if (message) dismiss();
    else return;
    e.stopPropagation();
  },true);
  $('#header-sound-dismiss').onclick = () => dismiss();
  $('.wizard-card .chime-close').onclick = () => toggle(false,true);
  bubble.onpointerenter = () => clearTimeout(timeout);
  bubble.onpointerleave = bubble.onfocusout = timeOut;
  wizard.addEventListener('stage-enter',()=>{chapter='portfolio-end';toggle(false);dismiss(true);motionChanged()});
  function chapterChanged() {
    if (sceneKey(current())!==sceneKey(chapter)) flight.cancel();
    schedule();
  }
  new MutationObserver(chapterChanged).observe(nav,{attributes:true,subtree:true,attributeFilter:['aria-current']});
  new MutationObserver(chapterChanged).observe(document.documentElement,{attributes:true,attributeFilter:['data-domestic-page']});
  if (fold) new MutationObserver(schedule).observe(fold,{attributes:true,attributeFilter:['aria-pressed']});
  window.addEventListener('scroll',()=>{
    if (flight.active && Math.abs(scrollY-launchY)>20) flight.cancel();
    if (isOpen()) toggle(false);
    if (message && current() !== chapter) dismiss();
    if (compact.matches) schedule();
  },{passive:true});
  document.addEventListener('close',schedule,true);
  window.addEventListener('portfolio:enter',schedule);
  window.addEventListener('resize',()=>{
    if (flight.active) {
      retryFlight=button.dataset.flying!=='return' && !seen.has(sceneKey(chapter));
      flight.cancel(true);
    }
    dock();
    if (retryFlight) schedule();
  },{passive:true});
  const layout = new ResizeObserver(dock);
  layout.observe(nav); layout.observe(button);
  // ResizeObserver also reports the transition into and out of display:none.
  const deckSurface = panel.querySelector('.wizard-card');
  let stopTide;
  function refreshTide() {
    stopTide?.();
    stopTide = null;
    if (!canMove()) return;
    if (!panel.hidden && !panel.inert) stopTide = playChimeTide(deckSurface,{ambient:true});
    else if (!bubble.hidden) stopTide = playChimeTide(bubble);
  }
  const fit = new ResizeObserver(()=>{
    place();
    refreshTide();
  });
  fit.observe(bubble); fit.observe(panel);
  // The player uses the same audio element, volume preference and light track
  // as the rest of the site. Seeking and playback never start on hover.
  const stamp = s => Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
  function syncTrack() {
    const duration = deck.duration();
    seek.disabled = false;
    const time = audio.currentTime || 0;
    seek.max = duration;
    seek.value = time;
    seek.setAttribute('aria-valuetext', stamp(time));
    clocks[0].textContent = stamp(time);
    clocks[1].textContent = stamp(duration);
  }
  seek.addEventListener('input',()=>{
    if (!seek.disabled) audio.currentTime = Number(seek.value);
    syncTrack();
    // Before metadata arrives there is no seeked/timeupdate event.
    deck.request();
  });
  for (const event of ['timeupdate','loadedmetadata','durationchange'])
    audio.addEventListener(event,()=>{ if (isOpen() && compact.matches) syncTrack(); });
  function updateVolume() { volume.style.setProperty('--fill',volume.value+'%'); }
  volume.addEventListener('input',updateVolume);
  updateVolume();
  function syncPanel() {
    const on = playing();
    const hidden = on ? start : stop;
    const keyboard = hidden.matches(':focus-visible');
    start.hidden = compact.matches && on;
    stop.hidden = compact.matches && !on;
    if (compact.matches) {
      button.removeAttribute('title');
      title.textContent = '唱片机';
      start.setAttribute('aria-label',audio.currentTime>0?'继续播放':'播放音乐');
      stop.setAttribute('aria-label',portfolioSoundtrack.state==='loading'?'取消播放':'暂停音乐');
      if (keyboard) focus(on ? stop : start);
    } else {
      button.title = '点击调节音乐';
      title.textContent = '音乐控制';
      start.removeAttribute('aria-label');stop.removeAttribute('aria-label');
    }
  }
  wizard.addEventListener('scorechange',({detail:{state,previous}})=>{
    syncPanel();
    seen.add('home');
    if (problems.has(state)) {
      flight.cancel(true);
      seen.delete(state);
      if (!isOpen()) speak(state);
    } else if (message === 'home' || problems.has(message)) dismiss();
    if (state==='playing' && previous!=='playing') act('conduct',1380);
    if (state==='off') act('sweet',1180);
    wake();
  });

  // Independent eyes, hands, face and collar. A short critically damped
  // follow for the gaze and a softer, slower spring for a tug on the hat.
  const spirit = $('.chime-spirit'), face = $('.chime-face');
  const eyes = face.querySelectorAll('i'), meter = [...wizard.querySelectorAll('.chime-meter i')];
  let frame=0, last=0, beat=0, blinkTimer, grinTimer, drag, suppressClick=false;
  let idleTimer, lastGreeting=-Infinity;
  let gx=0, gy=0, tx=0, ty=0, dx=0, dy=0, vx=0, vy=0, pullX=0, pullY=0;
  const canMove = () => motion.matches && !document.hidden && !wizard.inert;
  function wake() {
    if (!frame && canMove()) frame = requestAnimationFrame(tick);
  }
  function tick(now) {
    frame=0;
    if (!canMove()) return;
    const dt=last ? Math.min(.034,(now-last)/1000) : .016;
    last=now;
    const ease=1-Math.exp(-dt*16);
    gx+=(tx-gx)*ease; gy+=(ty-gy)*ease;
    const spring=drag ? 315 : 182, damping=drag ? 27 : 15;
    vx+=((pullX-dx)*spring-damping*vx)*dt; vy+=((pullY-dy)*spring-damping*vy)*dt;
    dx+=vx*dt;dy+=vy*dt;
    const listening=document.body.classList.contains('sound-on');
    const song = listening && !flight.active ? portfolioSoundtrack.read() : null;
    const strength = song ? Math.min(1,song.attack*1.5+song.bass*.26) : 0;
    beat += (strength-beat)*(1-Math.exp(-dt*(strength>beat?26:7)));
    const n = v => Math.abs(v)<.01 ? 0 : +v.toFixed(2);
    const stretch=drag ? Math.min(.16,Math.hypot(dx,dy)*.006)-.065 : Math.min(.08,Math.hypot(vx,vy)*.00028);
    spirit.style.transform='translate3d('+n(dx+gx*2)+'px,'+n(dy+gy*1.5+beat*2.8)+'px,0) rotate('+n(gx*5+dx*.36+vx*.027-beat*3.7)+'deg) scale('+
      (1-stretch*.55+beat*.035)+','+(1+stretch-beat*.047)+')';
    face.style.translate=n(gx*9)+'% '+n(gy*13)+'%';
    if (song) {
      const levels=[song.left,song.mid,song.bass,song.high,song.right];
      meter.forEach((bar,i)=>bar.style.transform='scaleY('+n(.18+Math.min(1,levels[i]*1.05+beat*.42))+')');
    }
    if ((listening&&!flight.active) || beat>.005 || Math.abs(tx-gx)+Math.abs(ty-gy)>.004 ||
        Math.abs(dx-pullX)+Math.abs(dy-pullY)+Math.abs(vx)+Math.abs(vy)>.03) wake();
    else last=0;
  }
  function blink() {
    if (!canMove() || flight.active || acting.active || wizard.hasAttribute('data-smile')) return;
    eyes.forEach((eye,i)=>eye.animate([{scale:'1 1'},{scale:'1.06 .08',offset:.42},{scale:'1 1'}],
      {duration:158,delay:i*11,easing:'ease-in-out'}));
  }
  function nextBlink() {
    clearTimeout(blinkTimer);
    if (!canMove()) return;
    blinkTimer=setTimeout(()=>{ blink(); nextBlink(); },2300+Math.random()*4200);
  }
  function smile() {
    if (!canMove()) return;
    clearTimeout(grinTimer);
    wizard.toggleAttribute('data-smile',true);
    grinTimer=setTimeout(()=>wizard.removeAttribute('data-smile'),860);
    vy-=72;
    wake();
  }
  function act(name,duration) {
    if (!canMove() || flight.active || drag) return;
    clearTimeout(grinTimer);
    wizard.removeAttribute('data-smile');
    acting.perform(name,duration);
  }
  function greet() {
    if (performance.now()-lastGreeting<980) return;
    lastGreeting=performance.now();
    act('welcome',1120);
  }
  function nextAct() {
    clearTimeout(idleTimer);
    if (!canMove()) return;
    const music=document.body.classList.contains('sound-on');
    const duration=music?1320+Math.random()*390:1510+Math.random()*680;
    const rest=music?650+Math.random()*1450:1300+Math.random()*2450;
    idleTimer=setTimeout(()=>{
      if (available() && !acting.active && !flight.active && !isOpen() && !drag &&
          !wizard.matches(':hover') && !wizard.hasAttribute('data-smile')) {
        act(document.body.classList.contains('sound-on')?'music':'lounge',duration);
      }
      nextAct();
    },duration+rest);
  }
  function track(e) {
    if (!origin || drag || flight.active || !canMove() || (e.pointerType==='touch' && !wizard.contains(e.target))) return;
    const x=e.clientX-origin.left-origin.width*.5, y=e.clientY-origin.top-origin.height*.58;
    const weight=clamp((300-Math.hypot(x,y))/130,0,1);
    const nextX=clamp(x/72,-1,1)*weight, nextY=clamp(y/65,-1,1)*weight;
    if (nextX===tx && nextY===ty) return;
    tx=nextX;ty=nextY;wake();
  }
  function release() {
    if (!drag) return;
    const {id,moved}=drag;
    drag=null;
    suppressClick=moved;
    pullX=pullY=0;
    button.removeAttribute('data-held');
    if (button.hasPointerCapture(id)) button.releasePointerCapture(id);
    if (moved) act('rebound',1090);
    wake();
  }
  function resetMotion() {
    flight.cancel(true);
    release();
    acting.stop();
    clearTimeout(idleTimer);
    cancelAnimationFrame(frame);
    clearTimeout(hover);clearTimeout(blinkTimer);clearTimeout(grinTimer);
    wizard.removeAttribute('data-smile');
    frame=last=beat=gx=gy=tx=ty=dx=dy=vx=vy=0;
    face.style.translate=spirit.style.transform='';
  }
  button.addEventListener('pointerdown',e=>{
    flight.cancel(true);
    suppressClick=false;
    if (!e.isPrimary || e.button!==0 || !canMove()) return;
    acting.stop();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    button.setPointerCapture(e.pointerId);
    clearTimeout(hover);
    button.toggleAttribute('data-held',true);
    pullY=4;
    wake();
  });
  button.addEventListener('pointermove', e=>{
    if (!drag || e.pointerId!==drag.id) return;
    const x=e.clientX-drag.x,y=e.clientY-drag.y;
    if (!drag.moved && Math.hypot(x,y)<6) return;
    if (!drag.moved) dismiss(true);
    drag.moved=true;
    pullX=Math.tanh(x/43)*24;
    pullY=clamp(Math.tanh(y/46)*23,-origin.top+2,23);
    wake();
  });
  for (const event of ['pointerup','pointercancel','lostpointercapture']) button.addEventListener(event,release);
  button.addEventListener('click', e=>{
    if (suppressClick && e.detail) { suppressClick=false;return; }
    if (wizard.inert) return;
    toggle(!isOpen(),!e.detail);
    act(isOpen()?'magic':'sweet',1060);
  });
  button.addEventListener('pointerenter',e=>{
    if (flight.active || !compact.matches || e.pointerType==='touch') return;
    greet();
    clearTimeout(hover);
    hover=setTimeout(()=>{ if (!message && !drag) speak(chapter==='home'?'hello':chapter,true); },420);
  });
  button.addEventListener('pointerleave',()=>{clearTimeout(hover);timeOut()});
  document.documentElement.addEventListener('pointerleave',()=>{tx=ty=0;wake()});
  window.addEventListener('pointerup',e=>{if(e.pointerType==='touch'){tx=ty=0;wake()}});
  window.addEventListener('blur',()=>{release();tx=ty=0;wake()});
  function motionChanged() {
    window.removeEventListener('pointermove',track);
    resetMotion();
    refreshTide();
    if (canMove()) {
      window.addEventListener('pointermove',track,{passive:true});
      nextBlink();nextAct();wake();
    }
  }
  function layoutChanged() {
    dismiss(true);
    deck.reset();
    dismissAnimation(panel);
    wizard.removeAttribute('data-open');
    button.setAttribute('aria-expanded','false');
    button.setAttribute('aria-label','vv，展开音乐控制');
    panel.inert=true;
    panel.removeAttribute('style');
    syncPanel();dock();schedule();
  }
  new MutationObserver(motionChanged).observe(wizard,{attributes:true,attributeFilter:['inert']});
  new MutationObserver(wake).observe(document.body,{attributes:true,attributeFilter:['class']});
  motion.addEventListener('change',motionChanged);
  compact.addEventListener('change',layoutChanged);
  document.addEventListener('visibilitychange',()=>{motionChanged();schedule()});
  layoutChanged();
  motionChanged();
})();
