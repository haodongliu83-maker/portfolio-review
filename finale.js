(() => {
  const end = document.querySelector('#portfolio-end');
  const wizard = document.querySelector('.music-wizard');
  const main = document.querySelector('#portfolio-main');
  const stage = end.querySelector('.ep-world');
  const film = stage.querySelector('.ep-valley');
  const vow = stage.querySelector('.ep-vow');
  const flare = stage.querySelector('.ep-flare');
  const credits = end.querySelector('.ep-credits');
  const cut = end.querySelector('.ep-cut');
  const desktop = matchMedia('(min-width:701px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const loop = 14.82;
  let time = 0, stamp = 0, id = 0, leaving = 0, here = false;
  let loading, flight, world, smooth, failed = false, skipped = false;

  function asset(file) {
    const image = new Image();
    image.src = 'assets/finale/' + file;
    return image.decode().then(() => image);
  }
  async function setup() {
    const [fx, sky, portrait, shade, gpt, gemini, claude, badges, valley, weave, optics, eclipse] = await Promise.all([
      import('./finale-flight.js?v=prismfilm1'), asset('sanctum.webp'), asset('vow.webp'), asset('shade.webp'),
      asset('gpt.svg'), asset('gemini.svg'), asset('claude.svg'), asset('tools.webp'),
      import('./finale-world.js?v=prismfilm1'), asset('../overview-inflow-weave.webp').catch(()=>null),
      asset('../crystal-optics.webp').catch(()=>null),
      asset('eclipse.webp').catch(()=>null)
    ]);
    smooth = fx.smooth;
    vow.style.backgroundImage = 'url("' + portrait.src + '")';
    flight = fx.familiar(wizard, {gpt,gemini,claude});
    if (!film.getContext('webgl2', {alpha:true, antialias:navigator.hardwareConcurrency>4})) throw Error('WebGL2 unavailable');
    world = valley.createWorld(film,sky,badges,weave,optics || sky,eclipse || sky);
    film.addEventListener('webglcontextlost', unavailable);
  }
  function prepare() {
    if (!desktop.matches || loading) return;
    end.dataset.near = '';
    stage.hidden = false;
    loading = setup().catch(unavailable);
  }
  function unavailable() {
    failed = true;
    cancelAnimationFrame(id); id=0;
    flight?.clear();
    film.style.opacity = 0;
    flare.style.opacity = 0;
    vow.style.backgroundImage = 'url("assets/finale/vow.webp")';
    vow.style.opacity = 1;
    if (here) phase('loop');
  }
  function phase(name) {
    if (name === end.dataset.phase) return;
    end.dataset.phase=name;
    const done=name==='loop';
    credits.hidden=!done;
    cut.hidden=failed || reduced.matches;
    cut.querySelector('span').textContent=done?'重新播放':'跳过动画';
    cut.querySelector('path').setAttribute('d',done?'M4 10a8 8 0 1 1 1.3 7 M4 4v6h6':'m5 5 10 7-10 7zM19 5v14');
  }
  function paint(dt) {
    const t = time;
    const {companion,origin,reveal}=world.draw(t,dt);
    film.style.opacity=reveal;
    const insert=smooth(t,9.07,9.31)*(1-smooth(t,10.35,10.53));
    vow.style.opacity=insert;
    if (insert>0) {
      // The jewel lights first. The eyes catch its light just before the strike.
      vow.style.setProperty('--gem',Math.exp(-(((t-9.63)/.23)**2)));
      vow.style.setProperty('--eyes',smooth(t,9.65,10.17)*(1-.48*smooth(t,10.23,10.53)));
    }
    const impact = Math.exp(-(((t-11.15)/.159)**2));
    const charge = Math.exp(-(((t-2.9)/.174)**2));
    flare.style.opacity=Math.max(charge,impact);
    if (impact>.001) flare.style.setProperty('--origin',origin.x+'px '+origin.y+'px');
    else flare.style.removeProperty('--origin');
    flight.paint(t,companion);
    phase(t>=loop?'loop':t<3.47?'charge':t<5.12?'return':t<9.16?'walk':t<11.15?'vow':'rise');
  }
  function frame(now) {
    id=0;
    if (!here || failed || document.hidden || document.querySelector('dialog[open]')) return;
    const delta=stamp ? (now-stamp)*.001 : 0;
    if (!stamp || delta>=.0125 || reduced.matches) {
      stamp=now;
      time+=Math.min(delta,.085);
      try { paint(delta); } catch (err) {
        console.error('Finale rendering failed',err);
        unavailable();return;
      }
    }
    if (!reduced.matches) id=requestAnimationFrame(frame);
  }
  function start() {
    if (!here || !world || failed) return;
    cancelAnimationFrame(id);
    stamp=0;
    world.resize();
    flight.enter();
    if (skipped || reduced.matches) time=loop+.2;
    frame(performance.now());
  }
  function enter() {
    here=true;
    time=0;
    skipped=false;
    cancelAnimationFrame(leaving);
    leaving=0;
    wizard.inert=true;
    wizard.dispatchEvent(new Event('stage-enter'));
    prepare();
    phase('loading');
    loading.then(()=>{
      if (!here) return;
      if (failed) phase('loop');
      else start();
    });
  }
  function restore() {
    leaving=0;
    flight?.clear();
    wizard.inert=false;
    if (!here && desktop.matches) {
      credits.hidden=cut.hidden=true;
      delete end.dataset.phase;
      if (!failed) film.style.opacity=vow.style.opacity=flare.style.opacity=0;
    }
  }
  function leave() {
    here=false;
    cancelAnimationFrame(id); id=0;
    if (!desktop.matches || failed || !world || !flight || document.hidden || reduced.matches) {
      restore();return;
    }
    const back=flight.back(),start=performance.now();
    function tick(now) {
      if(here)return;
      const p=Math.min(1,(now-start)/850);
      back(p);
      if(p<1) leaving=requestAnimationFrame(tick);
      else restore();
    }
    leaving=requestAnimationFrame(tick);
  }

  function check() {
    const rect=end.getBoundingClientRect();
    const visible=desktop.matches && !main.hidden && rect.height>0;
    // Release the full-screen music backdrop only when the finale fully covers it.
    main.toggleAttribute('data-finale-cover',visible && rect.top<=1 && rect.bottom>=innerHeight-1);
    if (visible && rect.top<innerHeight*1.3) prepare();
    if (!here && visible && rect.top<=innerHeight*.12) enter();
    else if(here && (!visible || rect.top>innerHeight*.19)) leave();
    if(!visible && leaving) {cancelAnimationFrame(leaving);restore()}
  }
  function resume() {
    if (here && !failed && world && !id && !document.hidden) {
      stamp=0;
      frame(performance.now());
    }
  }
  function resize(){
    if(!desktop.matches) {
      main.removeAttribute('data-finale-cover');
      stage.hidden=credits.hidden=cut.hidden=true;
      if (here) leave();
      if (leaving) {cancelAnimationFrame(leaving);restore()}
      delete end.dataset.phase;
      return;
    }
    if (loading) stage.hidden=false;
    check();
    if(here && !failed && world) {
      flight.resize();world.resize();
      if (reduced.matches) resume();
    }
  }
  cut.onclick=()=>{
    if(!here)return;
    skipped=time<loop;
    time=skipped?loop+.15:0;
    if(world && !failed)start();
  };
  let toast;
  for (const button of credits.querySelectorAll('button[data-copy]')) {
    button.addEventListener('click',async()=>{
      const notice=credits.querySelector('.ep-notice');
      clearTimeout(toast);
      try {
        await navigator.clipboard.writeText(button.dataset.copy);
        notice.textContent=button.firstChild.textContent+'已复制';
      } catch {
        const range=document.createRange();
        range.selectNodeContents(button.lastChild);
        const selection=window.getSelection();selection.removeAllRanges();selection.addRange(range);
        notice.textContent='已选中，按 Ctrl + C 复制';
      }
      toast=setTimeout(()=>{notice.textContent=''},1800);
    });
  }
  window.addEventListener('scroll',check,{passive:true});
  window.addEventListener('resize',resize,{passive:true});
  window.addEventListener('pageshow',()=>{check();resume()});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) {
      cancelAnimationFrame(id);id=0;
      if(leaving){cancelAnimationFrame(leaving);restore()}
    } else {check();resume()}
  });
  document.addEventListener('close',resume,true);
  new MutationObserver(check).observe(main,{attributes:true,attributeFilter:['hidden']});
  new IntersectionObserver(check,{threshold:[0,.78,.9,1]}).observe(end);
  desktop.addEventListener('change',resize);
  reduced.addEventListener('change',()=>{
    if (here && world && !failed) {
      time=loop+.2;cut.hidden=reduced.matches;start();
    }
  });
  check();
})();
