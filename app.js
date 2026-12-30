// Schedule expensive setup outside an active touch scroll.
const handheldView = matchMedia('(max-width:700px), (max-height:500px) and (pointer:coarse)');
// Both Tencent WebViews can advertise MQQBrowser and TBS. WeChat can
// present the accelerated cover. Match QQ itself, including its Android
// distribution tag, without changing the renderer in WeChat or on desktop.
const qqClient = !/MicroMessenger|WeChat/i.test(navigator.userAgent) &&
  (/\bQQ\/\d|\bQQTheme\/|\bV1_(?:AND|IPH)_SQ(?:_|\b)/i.test(navigator.userAgent) ||
    (/MQQBrowser/i.test(navigator.userAgent) && !!window.mqq));
const qqPhone = () => qqClient && handheldView.matches;
if (qqClient) {
  // On the AVC path the full, layered glass is needed only for the
  // entrance. Use the same atlas as the shader until its opaque frame.
  // Software-only players retain the four precomposited cuts.
  if (handheldView.matches && /Android/i.test(navigator.userAgent) && window.Worker && window.VideoDecoder &&
      window.OffscreenCanvas && window.Path2D && CSS.supports('mask-image','linear-gradient(black,transparent)'))
    document.documentElement.setAttribute('data-qq-optics','');
  const markView = () => document.documentElement.toggleAttribute('data-qq-phone',handheldView.matches);
  handheldView.addEventListener('change',markView);
  markView();
}
// Leave room for the compositor while two full-screen scenes overlap.
let pageMovingUntil = 0;
let assistedPageY = null;
window.addEventListener('scroll', () => {
  if (handheldView.matches) pageMovingUntil = performance.now() + 130;
}, {passive:true});
const movingOnPhone = now => now < pageMovingUntil && handheldView.matches;

// Sample the rail's existing display clock, not sensor frequency or device
// identity. Require sustained headroom before increasing canvas work. Two
// slower windows absorb individual stalls and allow variable-rate displays
// to return to the WebView's current budget without a polling loop.
function phoneClock() {
  let last,elapsed=0,count=0,hz=60,slower=0;
  function sample(now) {
    const delta=now-last;
    last=now;
    if (!(delta>0) || delta>150) {
      count=elapsed=slower=0;
      if (delta>150) hz=60;
      return;
    }
    elapsed+=delta;
    if (++count<24) return;
    const average=elapsed/count;
    const next=average<=7.45 ? 144 : average<=9.35 ? 120 : average<=12.1 ? 90 : average<=14.25 ? 75 : 60;
    if (next>=hz || ++slower>=2) {
      hz=next;
      slower=0;
    }
    count=elapsed=0;
  }
  const interval=(normal,ticks=1)=>hz>60 ? Math.min(normal,1000*ticks/hz-.9) : normal;
  return {sample,interval,period:()=>1000/hz};
}
const phoneRefresh=phoneClock();

// A modal covers a chapter without moving it out of its intersection box.
// Observe open directly so closing by back/escape also restores the scene.
const phoneDialogOpen = () => handheldView.matches && !!document.querySelector('dialog[open]');
function watchPhoneDialogs(sync) {
  const watcher = new MutationObserver(() => {
    if (handheldView.matches) sync();
  });
  for (const dialog of document.querySelectorAll('dialog')) {
    watcher.observe(dialog,{attributes:true,attributeFilter:['open']});
  }
  return watcher;
}

// The closing scene may be blocked by autoplay policy. Its local preview
// is only for the footer. The cover handles its four films separately.
function phoneFilm(video, sheetURL, fps, present) {
  video.defaultMuted = video.muted = video.playsInline = video.loop = true;
  for (const key of ['muted','playsinline','webkit-playsinline','x5-playsinline']) video.setAttribute(key,'');
  video.setAttribute('x5-video-player-type','h5-page');
  video.disablePictureInPicture = true;
  let active = false, raf = 0, lastTime, watchdog, shown, sheet, startTime, lastIndex;
  let blocked = false, pending = false;
  let strip, pen;
  function preview(now) {
    if (!strip) {
      strip=document.createElement('canvas');
      pen=strip.getContext('2d',{alpha:false});
    }
    if (!pen) return;
    if (!sheet) {
      sheet = new Image();
      sheet.decoding = 'async';
      sheet.src = sheetURL;
    }
    if (!sheet.complete || !sheet.naturalWidth) return;
    const w = sheet.naturalWidth / 6, h = sheet.naturalHeight / 10;
    if (strip.width !== w || strip.height !== h) { strip.width=w; strip.height=h; }
    if (startTime == null) startTime = now;
    const i = Math.floor((now-startTime)*fps/1000) % 60;
    if (i === lastIndex) return;
    lastIndex = i;
    pen.drawImage(sheet,(i%6)*w,Math.floor(i/6)*h,w,h,0,0,w,h);
    present(strip,-1-i);
  }
  // Native playback owns its own clock. Only a blocked video needs the
  // fallback sheet or a JS frame callback. Rejoin on the first real frame.
  function tick(now) {
    raf=0;
    if (!active || !blocked) return;
    if (!movingOnPhone(now)) preview(now);
    raf=requestAnimationFrame(tick);
  }
  function stalled() {
    if (!active || blocked) return;
    blocked=true;
    raf=requestAnimationFrame(tick);
  }
  function watch(){
    clearTimeout(watchdog);
    watchdog=setTimeout(stalled,1350);
  }
  function frame(){
    if(!active || video.paused || video.readyState<2 || !video.videoWidth) return;
    if (video.currentTime===lastTime && shown) return;
    lastTime=video.currentTime;
    if (!shown || blocked) {
      cancelAnimationFrame(raf);
      blocked=false;
      shown=true;
      present(video,lastTime);
      sheet=startTime=lastIndex=null;
    }
    watch();
  }
  video.addEventListener('playing',frame);
  video.addEventListener('timeupdate',frame);
  function play() {
    if(!active || !video.hasAttribute('src') || pending) return;
    if(!video.paused){frame();return}
    video.muted=true;
    pending=true;
    Promise.resolve(video.play()).then(frame,()=>{if(video.paused)stalled()})
      .finally(()=>{pending=false});
  }
  for(const type of ['pointerup','touchend','click','WeixinJSBridgeReady'])
    document.addEventListener(type,play,{passive:true,capture:true});
  for(const type of ['online','pageshow']) window.addEventListener(type,play);
  return {
    start() {
      if(!active){
        active=true;
        lastTime=null;
        shown=false;
        watch();
      }
      play();
    },
    stop() {
      if(!active) return;
      active=false;
      clearTimeout(watchdog);
      cancelAnimationFrame(raf);
      video.pause();
      sheet=startTime=lastIndex=null;
      blocked=false;
    }
  };
}

// Adjacent, snap-aligned sections can intersect at exactly zero pixels.
// Don't build their galleries until the visitor starts moving into them.
function whenChapterNear(element, run, screens = -.015) {
  if (!element) return;
  if (!handheldView.matches || !window.IntersectionObserver) { run(); return; }
  const margin = Math.round(innerHeight * screens);
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    run();
  }, {rootMargin:margin + 'px 0px'});
  observer.observe(element);
}
// Prepare the neighbouring gallery or screening layout on a quiet frame. The real edge
// observer stays armed for direct links, fast swipes and quick reversals.
function prepareGalleryChapter(element, run) {
  if (!element || !handheldView.matches || !window.IntersectionObserver)
    return whenChapterNear(element,run);
  let timer, done=false;
  function open(warm=false) {
    if (done) return;
    done=true;
    clearTimeout(timer);
    neighbours.disconnect();
    run(warm);
  }
  function prepare() {
    if (document.hidden || phoneDialogOpen()) return;
    if (movingOnPhone(performance.now())) {
      timer=setTimeout(prepare,160);
      return;
    }
    open(true);
  }
  const adjacent=new Set();
  const neighbours=new IntersectionObserver(entries=>{
    for (const entry of entries) {
      if (entry.intersectionRatio>=.65) adjacent.add(entry.target);
      else adjacent.delete(entry.target);
    }
    clearTimeout(timer);
    if (!done && adjacent.size) timer=setTimeout(prepare,300);
  },{threshold:.65});
  for (const page of [element.previousElementSibling,element.nextElementSibling])
    if (page) neighbours.observe(page);
  // A continuous flick can cross a neighbour before the quiet timer
  // fires. Assemble its still layout just ahead of the edge. Playback
  // and the first page fan still depend on their own visible area.
  whenChapterNear(element,()=>open(true),element.id==='manuals' ? .26 : .18);
}
function whenSectionSettles(element, run, delay = 160) {
  if (!handheldView.matches) { run(); return; }
  let timer;
  const dialogs = watchPhoneDialogs(schedule);
  const observer = new IntersectionObserver(([entry])=>{
    if (entry.isIntersecting) schedule();
    else clearTimeout(timer);
  }, {threshold:[0,.15,.4,.6]});
  function schedule() {
    clearTimeout(timer);
    if (document.hidden || phoneDialogOpen()) return;
    timer = setTimeout(() => {
      // A finger held between the portals and the turntable is not a
      // settled section, even when there have been no new scroll events.
      if (assistedPageY!==null || movingOnPhone(performance.now())) return schedule();
      const box = element.getBoundingClientRect();
      const visible = Math.min(innerHeight,box.bottom) - Math.max(0,box.top);
      if (!box.height || visible < Math.min(innerHeight,box.height)*.35) return;
      observer.disconnect();
      dialogs.disconnect();
      document.removeEventListener('visibilitychange',schedule);
      window.removeEventListener('scroll',schedule);
      window.removeEventListener('resize',schedule);
      run();
    },delay);
  }
  observer.observe(element);
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
}
// Confine two-finger gestures to the open artwork. A pinch owns the
// gesture until both fingers lift, so releasing one never changes slides.
function bindArtPinch(surface, start) {
  const points = new Map();
  let move, multi = false, pending = 0;
  // Both touch points can update in one frame. Apply their latest positions together.
  function applyPair() {
    pending = 0;
    if (move && points.size === 2) move(pair());
  }
  function pair() {
    const [a,b] = points.values();
    return {x:(a.clientX+b.clientX)/2, y:(a.clientY+b.clientY)/2,
      span:Math.max(8,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
  }
  surface.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    if (e.isPrimary) {
      cancelAnimationFrame(pending);
      pending=0; points.clear(); move=null; multi=false;
    }
    points.set(e.pointerId,e);
    if (points.size !== 2) return;
    multi=true;
    const origin=pair();
    const apply=start(origin);
    if (apply) move=now=>apply(now.span/origin.span,now);
  },true);
  surface.addEventListener('pointermove', e => {
    if (!points.has(e.pointerId)) return;
    points.set(e.pointerId,e);
    if (points.size===2 && move && !pending) pending=requestAnimationFrame(applyPair);
  },true);
  function release(e) {
    if (!points.has(e.pointerId)) return;
    if (pending) {
      cancelAnimationFrame(pending);
      applyPair();
    }
    points.delete(e.pointerId);
    if (points.size<2) move=null;
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) surface.addEventListener(type,release,true);
  surface.addEventListener('click',e=>{
    if (multi && e.detail && e.pointerType !== 'mouse') { e.preventDefault(); e.stopImmediatePropagation(); }
  },true);
}

// Anchor the same point on the image under the two fingertips as they move.
function pinchScrollableArt(surface, image, resize) {
  return origin => {
    const art=image(), frame=surface.getBoundingClientRect();
    if (!art?.naturalWidth || !art.clientWidth) return;
    const initial=art.getBoundingClientRect();
    const x=(origin.x-initial.left)/initial.width, y=(origin.y-initial.top)/initial.height;
    return (factor,now)=>{
      if (art!==image()) return;
      resize(initial.width*factor,frame.width);
      surface.scrollTo(x*art.clientWidth-(now.x-frame.left),y*art.clientHeight-(now.y-frame.top));
    };
  };
}

(() => {
  const work = document.querySelector('#work');
  const chapters = [...work.querySelectorAll('[data-project]')];
  const filters = [...work.querySelectorAll('[data-filter]')];
  const workTitle = work.querySelector('#work-title');
  const status = work.querySelector('#work-count');
  const empty = work.querySelector('#collection-empty');
  const portals = work.querySelector('.commerce-portals');
  const portalLinks = [...portals.querySelectorAll('.commerce-portal')];
  const portfolioMain = document.querySelector('#portfolio-main');
  const marketScenes = portalLinks.map(portal => {
    const market = portal.dataset.market;
    return {market, portal, page:document.getElementById(market + '-page'), title:document.getElementById(market + '-title')};
  }).filter(scene => portfolioMain && scene.page && scene.title);
  const domesticScene = marketScenes.find(scene => scene.market === 'domestic');
  // Keep the original src for zoom. An explicit 1x candidate covers even high
  // density phones without making every inline stack decode the print master.
  function sizeCovers(page) {
    const covers = page.querySelectorAll('img.domestic-frame');
    for (const [i, img] of covers.entries()) {
      if (handheldView.matches) {
        img.fetchPriority = i === 0 ? 'high' : (i === 1 ? 'auto' : 'low');
        if (img.dataset.cover && !img.srcset) img.srcset = img.dataset.cover;
      } else {
        img.removeAttribute('srcset');
        img.removeAttribute('fetchpriority');
      }
    }
  }
  handheldView.addEventListener('change', () => {
    for (const {page} of marketScenes) if (!page.hidden) sizeCovers(page);
  });
  for (const {page} of marketScenes) page.addEventListener('error', event => {
    const image = event.target;
    if (image.matches?.('img[data-cover][srcset]')) image.removeAttribute('srcset');
  }, true);
  const firstPortrait = document.getElementById('domestic-work-07');
  const portraitRoute = '#/work/2d/domestic/07';
  const formerDomesticCases = new Set(['diamond9','usmile-white','s5277','x5001','bhd321','usmile-floss']);
  const gallery = work.querySelector('.commerce-gallery');
  const galleryTitle = gallery.querySelector('#gallery-title');
  const galleryCount = gallery.querySelector('#gallery-count');
  const galleryCards = [...gallery.querySelectorAll('.gallery-card')];
  const galleryLinks = [...gallery.querySelectorAll('.gallery-link')];
  const navLinks = [...document.querySelectorAll('.portfolio-nav a')];
  const collections = navLinks.filter(link => link.dataset.collection);
  const defaultCollection = collections.find(link => link.dataset.collection === 'commerce');
  const renderCollection = collections.find(link => link.dataset.collection === 'render');
  const renderStage = document.getElementById('render-stage');
  const screening = document.getElementById('ai-screening');
  const manuals = document.getElementById('manuals');
  const manualCollection = collections.find(link => link.dataset.collection === 'manuals');
  const manualReader = document.getElementById('manual-reader');
  const packaging = document.getElementById('packaging');
  const packagingCollection = collections.find(link => link.dataset.collection === 'packaging');
  const packagingReader = document.getElementById('packaging-reader');
  const stageRoutes = [
    {link:defaultCollection, page:work},
    {link:renderCollection, page:renderStage},
    {link:collections.find(link => link.dataset.collection === 'ai-video'), page:screening},
    {link:manualCollection, page:manuals},
    {link:packagingCollection, page:packaging}
  ].filter(stage => stage.link && stage.page);
  const home = document.querySelector('#home');
  const overview = document.querySelector('#overview');
  const tail = document.querySelector('#portfolio-end');
  const desktop = matchMedia('(min-width: 701px)');
  const finePointer = matchMedia('(min-width: 701px) and (hover: hover) and (pointer: fine)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const viewer = document.querySelector('#viewer');
  const content = document.querySelector('#panel-content');
  const back = document.querySelector('#back');
  const close = document.querySelector('#close');
  const initialTitle = document.title;
  let returnFocus = null;
  let deckVisit = null;
  let openProject = null;
  let leaving = false;
  let previousHash = null;
  let destination = null;
  let scrollTimer;
  let portalEntry = null;
  let sceneChange = null;
  let activeScene = null;
  let returningFromMarket = false;

  // The first image, name and category come from the same chapter seen in the index.
  const cases = {
    shaver: {
      heading: '让轮廓说出握感',
      notes: [
        ['画面重点', '圆角和上下盖的接缝决定了这只剃须刀的外形。暗色机身贴近背景，一条窄亮边沿着弧面走，接缝和玫红底盖就成了辨认轮廓的线索。'],
        ['成品编排', '电商画面把产品移向右侧，左上留给「小巧随行」。底部的细引线落在最圆润的转角处，让「圆润握感」对应到一个具体位置。']
      ],
      result: ['shaver-final', '电商成品', '飞利浦 S716 剃须刀成品图，便携卖点在左上，握感标注指向底盖']
    },
    drone: {
      heading: '从云台看清整机结构',
      notes: [
        ['结构特写', '前视角靠近云台，银色镜头框和深色机身拉开明度差。镜头两侧的转轴、上方的双目部件与外壳接缝，都在同一个视角下交代清楚。'],
        ['整机视角', '换到斜前方，四支机臂展开的跨度显现出来。结合两张图，可以辨认云台在机身下方的位置及其与起落架的距离。']
      ],
      result: ['drone-cutout', '整机渲染', '斜前方视角的无人机，四支机臂展开，前置云台位于机身下方']
    },
    sonicare: {
      heading: '让语音功能有一个可见的落点',
      notes: [
        ['画面重点', '刷柄沿对角线进入画面，浅金色面板承接柔和反光。青色麦克风图标成为最醒目的冷色，旁边的圆形电源键交代了操作区域。'],
        ['成品编排', '主图在左侧留白写入「智能语音导航」，再以青色声波呼应面板上的麦克风。消费者可以在同一画面里把文字、声音提示和产品位置联系起来。']
      ],
      result: ['sonicare-final', '电商成品', '飞利浦 Sonicare 成品图，左侧语音文案和青色声波呼应刷柄的麦克风图标']
    }
  };

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function makeTitle(text) {
    const title = node('h2', text);
    title.id = 'panel-title';
    title.tabIndex = -1;
    return title;
  }

  function present(kind, title) {
    viewer.dataset.view = kind;
    if (kind !== 'gallery') {
      delete viewer.dataset.market;
      content.onkeydown = null;
    }
    back.hidden = kind !== 'project' && kind !== 'gallery';
    if (!viewer.open) viewer.showModal();
    viewer.scrollTop = 0;
    title.focus({ preventScroll: true });
  }

  function showProject(chapter) {
    const id = chapter.dataset.project;
    if (viewer.open && openProject === id) return;
    openProject = id;
    const project = cases[id];
    const name = chapter.querySelector('h3').textContent;
    const title = makeTitle(name);
    const intro = node('div', '', 'case-intro');
    const lead = chapter.querySelector('img').cloneNode(false);
    lead.loading = 'eager';
    const introCopy = node('div');
    introCopy.append(node('p', chapter.querySelector('.chapter-category').textContent, 'case-category'), title);
    intro.append(lead, introCopy);
    const analysis = node('section', '', 'case-analysis');
    const notes = node('div');
    notes.append(node('h3', project.heading));
    for (const [heading, body] of project.notes) {
      notes.append(node('h4', heading), node('p', body));
    }
    const [asset, caption, description] = project.result;
    const result = node('img');
    result.src = 'assets/' + asset + '.webp';
    result.alt = description;
    const figure = node('figure', '', 'case-figure');
    figure.append(result, node('figcaption', caption));
    analysis.append(notes, figure);
    content.replaceChildren(intro, analysis);
    document.title = name + ' · ' + initialTitle;
    present('project', title);
  }

  function showGalleryProject(link) {
    const id = link.hash.split('/').pop();
    if (viewer.open && openProject === id) return;
    openProject = id;
    const name = link.querySelector('h3').textContent;
    const total = Number(link.dataset.images);
    const slides = Array.from({length:total}, (_, index) => ({
      src:'assets/2d/' + id + '-' + (index + 1) + '.webp',
      alt:name + (total > 1 ? ' · 第 ' + (index + 1) + ' 张' : '')
    }));
    showGallery(name, link.closest('.gallery-card').dataset.market, slides);
  }

  // Keep native image clicks (including the exposed cards) until the pointer actually drags.
  function enableSlideDrag(surface, step, {ignore, prepare, tap} = {}) {
    let suppressClick = false;
    let tapFrame = 0;
    surface.addEventListener('click', event => {
      cancelAnimationFrame(tapFrame);
      if (!suppressClick || !event.detail) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      suppressClick = false;
    }, true);

    surface.addEventListener('pointerdown', down => {
      if (down.button !== 0 || !down.isPrimary) return;
      cancelAnimationFrame(tapFrame);
      suppressClick = false;
      if (ignore && down.target.closest(ignore)) return;
      if (down.ctrlKey || down.metaKey || down.altKey || down.shiftKey) return;
      const pan = surface.classList.contains('is-zoomed');
      const capture = down.target;
      const width = surface.clientWidth;
      const threshold = Math.max(32, Math.min(64, width * .12));
      const scrollX = surface.scrollLeft, scrollY = surface.scrollTop;
      const listeners = new AbortController();
      const options = {signal:listeners.signal};
      let dragging = false, prepared = 0;
      // Capture the hit sheet itself so a short click on an exposed spine keeps its target.
      if (down.isTrusted) capture.setPointerCapture(down.pointerId);

      function finish(event, cancelled) {
        if (event.pointerId != null && event.pointerId !== down.pointerId) return;
        const dx = (event.clientX ?? down.clientX) - down.clientX;
        const dy = (event.clientY ?? down.clientY) - down.clientY;
        const moved = Math.max(Math.abs(dx), Math.abs(dy)) >= 7;
        const direction = dx < 0 ? 1 : -1;
        const elapsed = Math.max(1, event.timeStamp - down.timeStamp);
        const flick = Math.abs(dx) >= 22 && Math.abs(dx) / elapsed >= .65;
        suppressClick = cancelled || dragging || moved;
        listeners.abort();
        if (capture.hasPointerCapture(down.pointerId)) capture.releasePointerCapture(down.pointerId);
        delete surface.dataset.pull;
        surface.style.removeProperty('--drag-x');
        surface.style.removeProperty('--drag-progress');
        // A busy WebView can coalesce the last move into pointerup.
        if (!cancelled && pan && (dragging || moved)) surface.scrollTo(scrollX - dx, scrollY - dy);
        // Some WebViews drop the next click after a horizontal flick. Only
        // fill in a clean, stationary tap if no native click was delivered.
        if (tap && !suppressClick && elapsed < 450 && down.pointerType === 'touch') {
          const top = window.scrollY;
          tapFrame = requestAnimationFrame(() => {
            if (viewer.open || Math.abs(top - window.scrollY) > 1 ||
                !surface.contains(document.elementFromPoint(down.clientX, down.clientY))) return;
            suppressClick = true;
            tap(down.target);
          });
        }
        if (!cancelled && !pan && (dragging || moved) && Math.abs(dx) > Math.abs(dy) &&
            (Math.abs(dx) >= threshold || flick)) step(direction);
      }

      function move(event) {
        if (event.pointerId !== down.pointerId) return;
        if (event.pointerType !== 'touch' && !(event.buttons & 1)) return finish(event, true);
        const dx = event.clientX - down.clientX, dy = event.clientY - down.clientY;
        if (!dragging) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 7) return;
          if (!pan && Math.abs(dy) > Math.abs(dx)) return finish(event, true);
          dragging = true;
        }
        if (pan) {
          surface.scrollTo(scrollX - dx, scrollY - dy);
          return;
        }
        const direction = dx < 0 ? 1 : -1;
        if (prepare && direction !== prepared && Math.abs(dx) >= threshold / 2) {
          prepared = direction;
          prepare(direction);
        }
        surface.dataset.pull = dx < 0 ? 'next' : 'prev';
        const limit = width * .46;
        const offset = limit * Math.tanh(dx * .9 / limit);
        surface.style.setProperty('--drag-x', offset + 'px');
        surface.style.setProperty('--drag-progress', String(Math.min(1, Math.abs(dx) / (threshold * 1.65))));
      }
      const cancel = event => finish(event, true);
      window.addEventListener('pointerdown', event => {
        if (event.pointerType === 'touch' && !event.isPrimary) finish({},true);
      },options);
      window.addEventListener('pointermove', move, options);
      window.addEventListener('pointerup', event => finish(event, false), options);
      window.addEventListener('pointercancel', cancel, options);
      capture.addEventListener('lostpointercapture', cancel, options);
      window.addEventListener('blur', cancel, options);
      window.addEventListener('hashchange', cancel, options);
      viewer.addEventListener('close', cancel, options);
      window.addEventListener('keydown', event => { if (event.key === 'Escape') cancel(event); }, options);
    });
  }

  function wrapSlide(index, total) {
    return ((index % total) + total) % total;
  }

  function showGallery(name, market, slides, start = 0, onSlide) {
    const total = slides.length;
    const loop = Boolean(deckVisit);
    const title = makeTitle(name);
    const category = {domestic:'国内电商作品', crossborder:'跨境电商作品', render:'产品建模 & 渲染'}[market] || '平面作品';
    const table = node('div', '', 'gallery-light-table');
    const stage = node('div', '', 'gallery-stage');
    const artwork = node('img');
    artwork.draggable = false;
    const zoom = node('button', '放大细节', 'gallery-zoom');
    zoom.type = 'button';
    zoom.setAttribute('aria-pressed', 'false');
    const position = node('span', '', 'gallery-view-position');
    position.setAttribute('role', 'status');
    const currentNumber = node('strong');
    position.append(currentNumber, node('span', ' / ' + String(total).padStart(2, '0')));
    const caption = node('div', '', 'gallery-image-caption');
    const rail = node('div', '', 'gallery-filmstrip');
    rail.setAttribute('role', 'group');
    rail.setAttribute('aria-label', '选择作品图片');
    const thumbs = total > 1 ? slides.map((slide, i) => {
      const button = node('button');
      button.type = 'button';
      button.setAttribute('aria-label', '查看第 ' + (i + 1) + ' 张：' + slide.alt);
      const img = node('img');
      img.alt = '';
      img.draggable = false;
      img.loading = 'lazy';
      img.decoding = 'async';
      if (slide.strip) {
        const frame = node('span', '', 'gallery-preview');
        frame.style.background = slide.strip;
        button.append(frame);
      } else {
        img.src = slide.thumbnail || slide.src;
        button.append(img);
      }
      button.onclick = () => display(i);
      rail.append(button);
      return button;
    }) : [];
    function arrow(label, direction) {
      const button = node('button', '', 'gallery-arrow gallery-' + direction);
      button.type = 'button';
      button.title = label;
      button.setAttribute('aria-label', label);
      button.hidden = total < 2;
      return button;
    }
    const prev = arrow('上一张', 'previous');
    const next = arrow('下一张', 'next');
    const retry = node('button', '重新载入原图', 'gallery-retry');
    retry.type = 'button';
    let current = start;
    retry.onclick = () => display(current);
    function setScale(scale) {
      const enabled = scale > 1.01;
      artwork.style.width = enabled ? Math.min(4,scale)*100+'%' : '';
      if (stage.classList.contains('is-zoomed') === enabled) return;
      stage.classList.toggle('is-zoomed', enabled);
      zoom.textContent = enabled ? '适应窗口' : '放大细节';
      zoom.setAttribute('aria-pressed', String(enabled));
    }
    function toggleZoom(enabled) {
      setScale(enabled ? 1.75 : 1);
      stage.scrollTo(enabled ? (stage.scrollWidth - stage.clientWidth) / 2 : 0,
        enabled ? (stage.scrollHeight - stage.clientHeight) / 2 : 0);
    }
    artwork.onload = () => {
      if (!artwork.complete || !artwork.naturalWidth) return;
      retry.hidden = true;
      zoom.disabled = false;
      artwork.style.visibility = '';
      stage.style.background = '';
      table.style.setProperty('--art-ratio', artwork.naturalWidth / artwork.naturalHeight);
      if (!reducedMotion.matches) artwork.animate([{opacity:.68}, {opacity:1}], {duration:180});
    };
    artwork.onerror = () => {
      if (artwork.complete && !artwork.naturalWidth) retry.hidden = false;
    };
    function display(index) {
      current = loop ? wrapSlide(index, total) : Math.max(0, Math.min(total - 1, index));
      toggleZoom(false);
      // A slow image swap can otherwise show the previous photo under a new caption.
      const slide = slides[current];
      retry.hidden = true;
      zoom.disabled = true;
      artwork.style.visibility = 'hidden';
      if (slide.ratio) table.style.setProperty('--art-ratio', slide.ratio);
      stage.style.background = slide.thumbnail
        ? 'url("' + slide.thumbnail + '") center / contain no-repeat' : slide.strip || '';
      artwork.src = slide.src;
      artwork.alt = slide.alt;
      currentNumber.textContent = String(current + 1).padStart(2, '0');
      const description = slides[current].alt;
      caption.textContent = description === name || description === name + ' · 第 ' + (current + 1) + ' 张'
        ? '' : description;
      for (const [i, button] of thumbs.entries()) {
        if (i === current) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      }
      const chosen = thumbs[current];
      if (chosen && rail.scrollWidth > rail.clientWidth) {
        rail.scrollLeft = chosen.offsetLeft - (rail.clientWidth - chosen.offsetWidth) / 2;
      }
      prev.disabled = !loop && current === 0;
      next.disabled = !loop && current === total - 1;
      onSlide?.(current);
    }
    prev.onclick = () => display(current - 1);
    next.onclick = () => display(current + 1);
    zoom.onclick = () => toggleZoom(!stage.classList.contains('is-zoomed'));
    stage.tabIndex = 0;
    stage.append(artwork);
    bindArtPinch(stage,pinchScrollableArt(stage,()=>zoom.disabled ? null : artwork,(width,base)=>setScale(width/base)));
    enableSlideDrag(stage, direction => display(current + direction));
    table.append(prev, stage, next, retry);
    const header = node('div', '', 'gallery-view-title');
    const heading = node('div', '', 'gallery-heading');
    heading.append(node('span', category, 'gallery-category'), title);
    header.append(heading, zoom);
    const foot = node('div', '', 'gallery-filmbar');
    foot.append(caption, rail, position);
    content.replaceChildren(header, table, foot);
    content.onkeydown = event => {
      if (total < 2 || stage.classList.contains('is-zoomed')) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      display(current + (event.key === 'ArrowRight' ? 1 : -1));
      if (rail.contains(document.activeElement)) thumbs[current]?.focus({preventScroll:true});
    };
    document.title = name + ' · ' + initialTitle;
    viewer.dataset.market = market;
    present('gallery', title);
    if (deckVisit) back.hidden = true;
    display(start);
    if (handheldView.matches) queueMicrotask(() => window.phoneStudio?.gallery({
      stage,rail,table,artwork,zoom,slides,loop,setScale,prev,next,getIndex:()=>current
    }));
  }

  function setupPosters(scene) {
    const posters = [...scene.page.querySelectorAll('.domestic-work--portrait > img.domestic-frame')];
    const slides = posters.map(img => ({src:img.getAttribute('src'), alt:img.alt, ratio:3/4,
      thumbnail:handheldView.matches && img.dataset.cover}));
    posters.forEach((img, index) => {
      const button = node('button', '', 'domestic-poster');
      button.type = 'button';
      button.setAttribute('aria-label', '查看大图：' + img.alt);
      button.setAttribute('aria-haspopup', 'dialog');
      img.replaceWith(button);
      button.append(img);
      button.addEventListener('click', () => {
        if (activeScene !== scene || viewer.open) return;
        returnFocus = button;
        deckVisit = {hash:location.hash, scroll:window.scrollY};
        showGallery('竖版海报', scene.market, slides, index);
      });
    });
  }

  function setupDeck(deck, scene) {
    const cover = deck.querySelector('.deck-cover');
    const stage = deck.parentElement;
    const template = stage.nextElementSibling;
    if (!cover || !template?.matches('template.deck-slides')) return;
    // Native lazy loading regards every layer of a visible stack as visible.
    // Keep the originals in the inert template until each face is requested.
    const originals = [cover, ...template.content.querySelectorAll('img[src]')];
    const strip = handheldView.matches && template.dataset.strip;
    const ratio = Number(cover.getAttribute('width')) / Number(cover.getAttribute('height'));
    const slides = originals.map((img, i) => ({
      src:img.getAttribute('src'), alt:img.alt,
      thumbnail:strip && img.dataset.cover,
      ratio:strip && Number.isFinite(ratio) && ratio,
      strip:strip && 'url("' + strip + '") ' + (100*i/(originals.length-1)) + '% center / ' + (100*originals.length) + '% 100% no-repeat'
    }));
    const sheets = slides.map((slide, i) => {
      const sheet = document.createElement('span');
      sheet.className = 'deck-sheet';
      sheet.dataset.slide = String(i);
      const img = i ? new Image() : cover;
      if (i) {
        img.fetchPriority = 'low';
        img.alt = slide.alt;
        if (!strip) {
          img.loading = 'lazy';
          img.src = slide.src;
        } else img.hidden = true;
      }
      if (strip) sheet.style.background = slide.strip;
      img.draggable = false;
      img.decoding = 'async';
      sheet.append(img);
      return sheet;
    });
    stage.append(document.getElementById('domestic-deck-controls').content.cloneNode(true));
    const prev = stage.querySelector('.deck-prev');
    const next = stage.querySelector('.deck-next');
    const position = stage.querySelector('.deck-index');
    const total = slides.length;
    deck.replaceChildren(...sheets);
    let index = 0;

    // The strip is visible until the original arrives. A hidden lazy image can
    // wait forever for layout, so defer assigning src instead of deferring load.
    function prepareFace(i) {
      const img = sheets[i].firstElementChild;
      if (!strip || img.hasAttribute('src')) return;
      img.fetchPriority = 'high';
      img.onload = () => { img.hidden = false; };
      img.onerror = () => { img.removeAttribute('src'); };
      img.src = slides[i].src;
    }

    function select(at) {
      index = wrapSlide(at, total);
      delete deck.dataset.exitLeft;
      sheets.forEach((sheet, i) => {
        const rank = (i - index + total) % total;
        const state = rank === 0 ? 'front' : rank === total - 1 && total > 2 ? 'past' : rank <= 5 ? 'back' : 'far';
        sheet.style.setProperty('--depth', Math.min(rank, 6));
        sheet.dataset.state = state;
        const img = sheet.firstElementChild;
        if (!strip || i) img.fetchPriority = rank === 0 ? (strip ? 'high' : 'auto') : 'low';
        if (rank === 0) prepareFace(i);
        sheet.toggleAttribute('data-next', rank === 1);
        sheet.toggleAttribute('data-prev', rank === total - 1);
        sheet.setAttribute('aria-hidden', String(i !== index));
      });
      deck.dataset.current = String(index + 1);
      deck.setAttribute('aria-label', '查看大图：' + slides[index].alt);
      position.textContent = String(index + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
    }

    function step(direction) {
      select(index + direction);
      deck.toggleAttribute('data-exit-left', direction > 0);
    }

    deck.dataset.count = String(total);
    select(0);
    stage.querySelector('.deck-switch').hidden = total < 2;
    prev.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    stage.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    });

    function openSheet(target) {
      if (activeScene !== scene || viewer.open) return;
      const picked = target.closest('.deck-sheet');
      const start = picked ? Number(picked.dataset.slide) : index;
      returnFocus = deck;
      deckVisit = {hash:location.hash, scroll:window.scrollY};
      showGallery(deck.dataset.title, scene.market, slides, start, select);
    }
    if (total > 1) enableSlideDrag(deck, step, {
      prepare: strip ? direction => prepareFace(wrapSlide(index + direction, total)) : null,
      tap:openSheet
    });
    deck.addEventListener('click', event => openSheet(event.target));
  }
  function mountRenderStudio() {
    const frame = renderStage.querySelector('.render-turntable');
    const template = frame.querySelector('template');
    const hint = renderStage.querySelector('.render-model-hint span');
    const title = renderStage.querySelector('#render-name');
    const grid = renderStage.querySelector('.render-grid');
    const tiles = [...grid.querySelectorAll('.render-tile')];
    const products = [
      {name:title.textContent, folder:'', preview:true, revision:'stand-arm3', poster:'turntable-poster.webp', posterRevision:'stand-arm3', orbit:'-50deg 80deg 104%',
        viewsRevision:'arm-studio1', views:tiles.map(tile => tile.getAttribute('aria-label'))},
      {name:'航拍无人机', folder:'drone/', modelFile:'phone-drone-coat1.glb', exposure:1.19, posterRevision:'optics1', environment:'studio.hdr', viewsRevision:'drone-field1',
        orbit:'27deg 70deg 100%', animation:'PropellerLoop',
        views:['晨光山谷航拍', '湖畔起飞准备', '云台与镜片镀膜特写', '暮色桥畔悬停']},
      {name:'旅行自行车', folder:'bicycle/', preview:true, revision:'touring-uv1', exposure:.98, posterRevision:'touring-uv1', viewsRevision:'touring-field1', orbit:'22deg 76deg 104%',
        views:['山口晨光下的旅行自行车', '湖畔公路骑行', '弯把、前叉与车架漆面', '三角车包的织纹与固定扣']},
      {name:'耐克运动鞋', folder:'sneaker/', modelFile:'phone-sneaker-knit1.glb', exposure:.82, posterRevision:'shoe-uv3', viewsRevision:'shoe-court1', orbit:'-68deg 73deg 105%',
        views:['蓝白网球鞋侧前视', '红土球场上脚实景', '鞋头蜂窝网面与编织鞋带', '后跟牛头标与气垫窗口']}
    ];
    // Each viewer reads this configuration when it is constructed, including
    // replacement viewers created when a visitor changes products.
    window.ModelViewerElement ??= {};
    window.ModelViewerElement.dracoDecoderLocation = new URL('vendor/draco-gltf/', document.baseURI).href;
    function canDrawModel() {
      // A WebView may expose WebGL2 yet refuse to create the context. Probe
      // the viewer's actual options once, after scrolling has settled, before
      // the custom element can initialise its renderer and XR subsystem.
      try {
        const probe = document.createElement('canvas');
        probe.width = probe.height = 1;
        const gl = probe.getContext('webgl2', {
          alpha:true, antialias:true, powerPreference:'high-performance', preserveDrawingBuffer:true
        });
        if (!gl || gl.isContextLost()) return false;
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return true;
      } catch {
        return false;
      }
    }
    // On a through-swipe leave the viewer and its decoder out of the queue.
    // On a real stop overlap the first GLB transfer with the module download.
    // Give the original URL to the viewer only after the bytes arrive AND
    // tryMount confirms the stand is still visible and the finger has lifted.
    function warmViewerFile(url,module=false) {
      const link=document.createElement('link');
      link.rel=module?'modulepreload':'preload';
      if (!link.relList.supports?.(link.rel)) return;
      if (!module) {
        link.as='fetch';
        link.crossOrigin='anonymous';
        link.fetchPriority='low';
      }
      link.href=url;
      return new Promise(resolve=>{
        const finish=()=>{
          clearTimeout(timeout);
          link.onload=link.onerror=null;
          resolve();
        };
        const timeout=setTimeout(finish,15000);
        link.onload=link.onerror=finish;
        document.head.append(link);
      });
    }
    let firstSource,firstBytes;
    const modules = new Promise(resolve=>whenSectionSettles(renderStage,resolve,handheldView.matches ? 155 : 420)).then(async()=>{
      if (handheldView.matches) {
        if (!canDrawModel()) return [];
        const viewerBytes=!document.querySelector('link[rel="modulepreload"][href*="phone-model-viewer.js"]') &&
          warmViewerFile('phone-model-viewer.js?v=a41813647759',true);
        if (firstSource && current===0 && desired===0 && !navigator.connection?.saveData)
          firstBytes=warmViewerFile(firstSource);
        // All four products use the same Draco decoder. Let the browser
        // fetch it alongside the viewer, without executing it on the drag.
        if (!navigator.connection?.saveData && window.WebAssembly) {
          for (const file of ['draco_wasm_wrapper.js','draco_decoder.wasm']) {
            const preload=document.createElement('link');
            preload.rel='preload';preload.as='fetch';preload.crossOrigin='anonymous';
            preload.fetchPriority='low';
            preload.href='vendor/draco-gltf/'+file;
            document.head.append(preload);
          }
        }
        // Never initialise two contexts and parse the viewer in the same frame.
        await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));
        // Downloading may have taken an entire chapter. Don't evaluate the
        // renderer over a movie or while the visitor is still turning back.
        if (viewerBytes) await viewerBytes;
        if (!modelVisible || document.hidden || phoneDialogOpen() || assistedPageY!==null || movingOnPhone(performance.now()))
          await new Promise(resolve=>whenSectionSettles(frame,resolve,80));
      }
      return Promise.all([
        import('./phone-model-viewer.js?v=a41813647759'),
        import('./render-framing.js?v=touch3')
      ]);
    });
    let current = 0;
    let activeModel;
    let releaseFit;
    let cancelUpgrade;
    const loadedDetails = new Set();
    let slides;
    let transitions = [];

    const detailSource = p => p.modelFile || 'assets/render/'+p.folder+'model.glb?v='+p.revision;
    const stillSource = p => 'assets/render/'+p.folder+(p.poster || 'poster.webp')+'?v='+p.posterRevision;
    const seenViews = new Set();
    let mountTimer, lastStep = -Infinity;
    let onScreen = false, inView = false, modelVisible = false;
    let desired=0, pendingTurn, turnTimer, pendingMount, retiring, earliestMount=0;
    // The grid remains visible below the model. Stop the turntable as soon as
    // its own slot leaves, while keeping the scene and its exact orbit alive.
    new IntersectionObserver(entries=>{
      modelVisible=entries[entries.length-1].intersectionRatio>=.01;
      if (modelVisible && pendingTurn) finishTurn(pendingTurn);
      syncPlayback();
      tryMount();
    },{threshold:[0,.01]}).observe(frame);
    function tryMount() {
      if (!pendingMount) return;
      clearTimeout(mountTimer);
      if (desired!==current) return;
      if (handheldView.matches && (!modelVisible || document.hidden || phoneDialogOpen())) return;
      const now=performance.now();
      const wait=handheldView.matches ? Math.max(earliestMount,pageMovingUntil)-now : 0;
      if (wait>0 || (handheldView.matches && assistedPageY!==null)) {
        mountTimer=setTimeout(tryMount,Math.max(60,Math.ceil(wait)));
        return;
      }
      const start=pendingMount;
      pendingMount=null;
      start();
    }
    new IntersectionObserver(entries=>{
      const ratio = entries[entries.length-1].intersectionRatio;
      onScreen = ratio > .02;
      inView = ratio >= .32;
      grid.toggleAttribute('data-visible',onScreen);
      revealReady();
      syncPlayback();
      planNext();
    },{threshold:[0,.02,.05,.32]}).observe(renderStage);
    function revealReady() {
      if (!inView || document.hidden) return;
      tiles.forEach((tile,i)=>{
        const card = tile.firstElementChild;
        if (!card?.hasAttribute('data-decoded') || card.hasAttribute('data-shown')) return;
        const key = card.dataset.decoded;
        card.setAttribute('data-shown','');
        if (!reducedMotion.matches && !seenViews.has(key)) {
          const side = i%2 ? 1 : -1;
          card.animate([
            {transform:'rotateY('+side*180+'deg)'},
            {transform:'rotateY('+side*91+'deg) scale(.965)',offset:.44},
            {transform:'rotateY(0deg)'}
          ], {delay:i*38,duration:445,easing:'cubic-bezier(.42,.04,.17,1)',fill:'backwards'});
        }
        seenViews.add(key);
      });
    }
    function presentTile(tile,slide,i) {
      const card = document.createElement('span');
      card.className = 'render-card';
      card.setAttribute('aria-hidden','true');
      const back = document.createElement('span');
      back.className = 'render-reverse';
      back.textContent = '0'+(i+1);
      const img = new Image();
      img.alt = '';
      img.draggable = false;
      img.decoding = 'async';
      card.append(back,img);
      tile.replaceChildren(card);
      tile.setAttribute('aria-label','查看大图：'+slide.alt);
      const key = slide.thumbnail || slide.src;
      // Claim these requests so the opening queue cannot request the
      // same four views again when the delayed portal event fires.
      if (handheldView.matches && current===0) {
        const held=document.getElementById('folio-load')?.stills;
        if (held && !held.has(key)) held.set(key,img);
      }
      const ready = () => {
        if (tile.firstElementChild!==card) return;
        card.dataset.decoded = key;
        revealReady();
      };
      img.onload = () => {
        if (tile.firstElementChild!==card) return;
        if (img.decode) img.decode().then(ready,failed);
        else ready();
      };
      function failed() {
        if (tile.firstElementChild!==card) return;
        if (img.getAttribute('src')!==slide.src) {
          img.src=slide.src;
          return;
        }
        back.textContent='点击重试';
        tile.setAttribute('aria-label','重新加载：'+slide.alt);
        back.classList.add('is-missing');
      }
      img.onerror=failed;
      img.src=key;
    }
    function syncPlayback() {
      if (!activeModel?.loaded) return;
      const running = onScreen && (!handheldView.matches || modelVisible) && !document.hidden && !document.querySelector('dialog[open]');
      activeModel.toggleAttribute('auto-rotate', running && handheldView.matches && !reducedMotion.matches);
      if (!products[current].animation) return;
      if (!running || (reducedMotion.matches && !handheldView.matches)) activeModel.pause();
      else activeModel.play();
    }
    reducedMotion.addEventListener('change', syncPlayback);
    handheldView.addEventListener('change', syncPlayback);
    function syncStudio() {
      syncPlayback();
      if (pendingTurn) finishTurn(pendingTurn);
      tryMount();
      revealReady();
      planNext();
    }
    document.addEventListener('visibilitychange', syncStudio);
    const modalWatch = new MutationObserver(syncStudio);
    for (const dialog of document.querySelectorAll('dialog')) {
      modalWatch.observe(dialog,{attributes:true,attributeFilter:['open']});
    }

    // The viewer caches decoded scenes by URL. Prepare one neighbour at a
    // time, once the current model has settled, without a second visible GPU
    // surface or autoplaying the rotor animation in the background.
    let warming, warmTimer, warmIdle, directionOfTravel=1;
    const warmable = () => desired===current && inView && activeModel?.loaded && loadedDetails.has(detailSource(products[current])) && !document.hidden &&
      (!handheldView.matches || (window.phoneStudio?.fullModel() && navigator.connection?.type==='wifi')) && !document.querySelector('dialog[open]') &&
      !navigator.connection?.saveData && !/2g/.test(navigator.connection?.effectiveType) &&
      (navigator.deviceMemory || 8)>4 && (navigator.hardwareConcurrency || 8)>4;
    function stopWarm() {
      clearTimeout(warmTimer);
      if (warmIdle) window.cancelIdleCallback?.(warmIdle);
      warming?.remove();
      warming=null;
    }
    function planNext() {
      if (!warmable()) return stopWarm();
      if (warming) return;
      clearTimeout(warmTimer);
      if (warmIdle) window.cancelIdleCallback?.(warmIdle);
      warmTimer=setTimeout(()=>{
        if (window.requestIdleCallback) warmIdle=requestIdleCallback(prepareNext,{timeout:1200});
        else prepareNext();
      },720);
    }
    function prepareNext() {
      if (!warmable() || warming) return;
      if (frame.matches(':active')) return planNext();
      const next=[directionOfTravel,-directionOfTravel].map(d=>products[wrapSlide(current+d,products.length)])
        .find(p=>!loadedDetails.has(detailSource(p)));
      if (!next) return;
      const url=detailSource(next);
      // Cache only bytes on unmetered phones. Never spin up a second GL context.
      if (handheldView.matches) {
        const link=warming=document.createElement('link');
        link.rel='prefetch';link.href=url;link.fetchPriority='low';
        document.head.append(link);
        return;
      }
      const spare=warming=document.createElement('model-viewer');
      spare.className='render-spare';
      spare.inert=true;
      spare.setAttribute('aria-hidden','true');
      spare.setAttribute('loading','eager');
      spare.setAttribute('reveal','manual');
      if (next.environment) spare.setAttribute('environment-image','assets/render/'+next.folder+next.environment);
      function done(event) {
        if (spare!==warming) return;
        stopWarm();
        if (event.type==='load') {
          loadedDetails.add(url);
          planNext();
        }
      }
      spare.addEventListener('load',done,{once:true});
      spare.addEventListener('error',done,{once:true});
      spare.setAttribute('src',url);
      renderStage.append(spare);
      warmTimer=setTimeout(stopWarm,15000);
      const still=new Image();
      still.fetchPriority='low';
      still.src=stillSource(next);
    }

    function displayProduct(index, direction = 0) {
      stopWarm();
      clearTimeout(mountTimer);
      pendingMount=null;
      const repeated = performance.now()-lastStep < 400;
      if (direction) lastStep = performance.now();
      directionOfTravel=direction || 1;
      desired = current = wrapSlide(index, products.length);
      const product = products[current];
      const base = 'assets/render/' + product.folder;
      title.textContent = product.name;
      slides = product.views.map((alt, i) => {
        const path = base + 'view-0' + (i + 1);
        if (!product.viewsRevision) return {alt, src:path + '.webp'};
        const version = '?v=' + product.viewsRevision;
        return {alt, src:path + '.webp' + version, thumbnail:path + '-thumb.webp' + version};
      });
      tiles.forEach((tile,i)=>presentTile(tile,slides[i],i));

      cancelUpgrade?.();
      cancelUpgrade = null;
      releaseFit?.();
      releaseFit = null;
      retiring?.remove();
      retiring=null;
      const outgoing=activeModel;
      const blend=direction && handheldView.matches && !reducedMotion.matches && outgoing?.loaded && modelVisible;
      if (blend) {
        // Let the decoded poster show through as the old canvas dissolves.
        // Detach before the new viewer is connected, even on a warm cache.
        outgoing.inert=true;
        outgoing.removeAttribute('auto-rotate');
        if (outgoing.hasAttribute('animation-name')) outgoing.pause();
        retiring=outgoing;
        setTimeout(()=>{
          if (retiring!==outgoing) return;
          outgoing.remove();
          retiring=null;
        },155);
      } else outgoing?.remove();
      earliestMount=performance.now()+(blend ? 165 : 0);
      const model = template.content.firstElementChild.cloneNode(true);
      activeModel = model;
      const isStand = current === 0;
      if (handheldView.matches) {
        frame.toggleAttribute('data-stand',isStand);
        if (direction) {
          frame.removeAttribute('data-stand-primer');
          frame.dispatchEvent(new Event('studio:change'));
        }
      }
      frame.classList.remove('is-interactive');
      frame.removeAttribute('role');
      frame.removeAttribute('aria-label');
      frame.style.setProperty('--render-poster', 'url("' + stillSource(product) + '")');
      if (handheldView.matches && isStand && !direction) window.phoneStudio?.standPrint(frame,stillSource(product));
      hint.textContent = '正在加载模型…';
      const detailURL = detailSource(product);
      const usePreview = product.preview && !loadedDetails.has(detailURL) && (!handheldView.matches || !window.phoneStudio?.fullModel());
      const source = usePreview ? base + 'preview.glb?v=' + product.revision : detailURL;
      if (!direction && isStand) firstSource=source;
      model.setAttribute('alt', product.name + '三维模型，可按住拖动旋转');
      model.setAttribute('camera-orbit', product.orbit);
      if (product.exposure) model.setAttribute('exposure',product.exposure);
      if (handheldView.matches) {
        model.setAttribute('shadow-intensity','0');
        model.setAttribute('rotation-per-second','12deg');
        model.setAttribute('auto-rotate-delay','900');
      }
      if (product.environment) model.setAttribute('environment-image', base + product.environment);
      if (product.animation) model.setAttribute('animation-name', product.animation);
      function showPoster() {
        if (activeModel !== model) return;
        activeModel = null;
        releaseFit?.();
        releaseFit = null;
        model.remove();
        frame.classList.remove('is-interactive');
        frame.setAttribute('role', 'img');
        frame.setAttribute('aria-label', product.name);
        hint.textContent = '当前显示模型静帧';
        if (handheldView.matches) window.dispatchEvent(new Event('portfolio:studio-ready'));
      }
      model.addEventListener('load', () => {
        if (activeModel !== model) return;
        frame.classList.add('is-interactive');
        if (handheldView.matches) window.dispatchEvent(new Event('portfolio:studio-ready'));
        hint.textContent = '按住拖动';
        hint.append(node('b', '旋转模型'));
        syncPlayback();
        if (model.getAttribute('src') === detailURL) {
          loadedDetails.add(detailURL);
          planNext();
        } else if (!handheldView.matches) {
          modules.then(([, framing]) => {
            if (activeModel !== model) return;
            cancelUpgrade = framing.upgradeRenderPreview(model, detailURL, frame, isStand, (detail, stopFit) => {
              releaseFit?.();
              activeModel = detail;
              releaseFit = stopFit;
              loadedDetails.add(detailURL);
              model.remove();
              planNext();
            });
          });
        }
      }, {once:true});
      model.addEventListener('error', () => {
        if (activeModel !== model) return;
        if (model.getAttribute('src') !== detailURL) model.setAttribute('src', detailURL);
        else showPoster();
      });
      modules.then(async ([, framing]) => {
        if (activeModel !== model) return;
        if (!framing) return showPoster();
        if (firstBytes && source===firstSource) {
          await firstBytes;
          if (activeModel !== model) return;
          firstBytes=null;
        }
        function mount() {
          if (activeModel!==model) return;
          outgoing?.remove();
          model.setAttribute('src',source);
          frame.prepend(model);
          model.shadowRoot?.querySelector('.userInput')?.part.add('orbit-surface');
          releaseFit = framing.fitRenderModel(model, frame, isStand);
        }
        // Don't decode models skipped while the visitor holds an arrow key.
        if (handheldView.matches) {
          pendingMount=mount;
          tryMount();
        } else if (repeated && !loadedDetails.has(detailURL)) mountTimer=setTimeout(mount,125);
        else mount();
      }).catch(showPoster);

      transitions.forEach(effect => effect.cancel());
      if (direction && !reducedMotion.matches) {
        if (handheldView.matches) {
          transitions = [title.animate([
            {transform:'translate3d('+direction*14+'px,0,0)',opacity:.66},
            {transform:'translate3d(0,0,0)',opacity:1}
          ],{duration:255,easing:'cubic-bezier(.17,.72,.23,1)'})];
          return;
        }
        transitions = [title, frame].map(element => element.animate([
          {transform:'translateX(' + direction * 35 + 'px)', opacity:.45},
          {transform:'translateX(0)', opacity:1}
        ], {duration:280, easing:'cubic-bezier(.2,.72,.28,1)'}));
      }
    }
    // Intent advances on every tap. Only the final resting stop replaces the
    // title, plates and scene. Reversing to the same item keeps the live orbit.
    let lastIntent=-Infinity;
    function finishTurn(turn) {
      if (turn!==pendingTurn || !modelVisible || document.hidden || phoneDialogOpen()) return;
      clearTimeout(turnTimer);
      const now=performance.now();
      const delay=Math.max(turn.ready ? turn.at : turn.deadline, pageMovingUntil)-now;
      if (delay>0) {
        turnTimer=setTimeout(()=>finishTurn(turn),Math.ceil(delay));
        return;
      }
      pendingTurn=null;
      displayProduct(desired,turn.direction);
    }
    function step(direction) {
      if (!handheldView.matches) {
        pendingTurn=null;
        return displayProduct(current+direction,direction);
      }
      clearTimeout(turnTimer);
      stopWarm();
      const now=performance.now();
      const rapid=now-lastIntent<330;
      lastIntent=now;
      desired=wrapSlide(desired+direction,products.length);
      pendingTurn=null;
      if (desired===current) {
        // Passing through the original item mid-burst is not a request to
        // instantiate an unmounted GLB for the remaining fraction of a tap.
        if (!activeModel?.isConnected) earliestMount=Math.max(earliestMount,now+160);
        tryMount();
        planNext();
        return;
      }
      const poster=new Image();
      const turn=pendingTurn={direction,poster,ready:false,at:now+(rapid?174:128),deadline:now+520};
      const ready=()=>{
        if (turn!==pendingTurn) return;
        turn.ready=true;
        finishTurn(turn);
      };
      poster.decoding='async';
      poster.onload=()=>poster.decode ? poster.decode().then(ready,ready) : ready();
      poster.onerror=ready;
      poster.src=stillSource(products[desired]);
      finishTurn(turn);
    }
    displayProduct(0);
    renderStage.querySelector('.render-prev').addEventListener('click', () => step(-1));
    renderStage.querySelector('.render-next').addEventListener('click', () => step(1));
    enableSlideDrag(renderStage, step, {ignore:'.render-turntable, .render-arrow'});
    renderStage.addEventListener('keydown', event => {
      if (event.target.closest('.render-turntable') || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    });
    tiles.forEach((tile, index) => tile.addEventListener('click', () => {
      if (pendingTurn) {
        clearTimeout(turnTimer);
        pendingTurn=null;
        desired=current;
        tryMount();
      }
      if (tile.querySelector('.is-missing')) return presentTile(tile,slides[index],index);
      deckVisit = {hash:location.hash, scroll:window.scrollY};
      showGallery(title.textContent, 'render', slides, index, at => { returnFocus = tiles[at]; });
    }));
  }

  // The control axis follows the model, even if a translated title wraps.
  const turntable = renderStage.querySelector('.render-turntable');
  const alignArrows = () => {
    if (desktop.matches || renderStage.hidden) return;
    const rect = turntable.getBoundingClientRect();
    renderStage.style.setProperty('--axis', rect.top - renderStage.getBoundingClientRect().top + rect.height / 2 + 'px');
  };
  const modelLayout = new ResizeObserver(alignArrows);
  modelLayout.observe(turntable);
  modelLayout.observe(renderStage);
  modelLayout.observe(renderStage.querySelector('.render-heading'));
  // The four small renders can be requested independently of an unfinished
  // portal. Only a visitor who settles on this chapter needs the viewer.
  let studioBuilt=false;
  function prepareStudio() {
    if (studioBuilt || renderStage.hidden) return;
    studioBuilt=true;
    mountRenderStudio();
  }
  if (handheldView.matches && !navigator.connection?.saveData && !/2g/.test(navigator.connection?.effectiveType))
    whenChapterNear(renderStage,prepareStudio,.62);
  const studioObserver = new IntersectionObserver(entries => {
    if (renderStage.hidden || !entries.some(entry => entry.intersectionRatio >= .12)) return;
    studioObserver.disconnect();
    prepareStudio();
  }, {rootMargin:handheldView.matches ? '0px 0px 24px' : '0px 0px '+Math.round(innerHeight*1.15)+'px 0px',threshold:.12});
  studioObserver.observe(renderStage);

  function setMarket(portal, isCommerce) {
    portals.hidden = !isCommerce || Boolean(portal);
    gallery.hidden = !isCommerce || !portal;
    if (gallery.hidden) {
      delete work.dataset.market;
      return;
    }
    const market = portal.dataset.market;
    if (work.dataset.market === market) return;
    work.dataset.market = gallery.dataset.market = market;
    galleryTitle.textContent = portal.querySelector('.portal-title').textContent;
    for (const card of galleryCards) card.hidden = card.dataset.market !== market;
    galleryCount.textContent = galleryCards.filter(card => !card.hidden).length + ' 件作品';
  }

  function showAbout(trigger) {
    returnFocus = trigger;
    const title = makeTitle('关于刘浩东');
    const about = node('div', '', 'about-copy');
    about.append(
      node('p', '我是刘浩东，在深圳做电商视觉设计。我的工作从产品建模、材质和灯光，延伸到国内与跨境电商的主图、详情页和动效。'),
      node('p', '在睿硕通，我负责飞利浦和 usmile 两个品牌货盘的视觉交付，也搭建了对接飞书的作图机器人。')
    );
    content.replaceChildren(title, about);
    present('about', title);
  }

  const header = document.querySelector('.portfolio-header');
  function setCurrentLink(hash) {
    header.classList.toggle('at-cover', hash === '#home');
    for (const link of navLinks) {
      if (link.hash === hash) {
        if (!link.hasAttribute('aria-current')) link.setAttribute('aria-current', 'location');
      } else link.removeAttribute('aria-current');
    }
  }

  function finishSceneChange() {
    if (!sceneChange) return;
    const {enter, page, departure, timer} = sceneChange;
    sceneChange = null;
    clearTimeout(timer);
    if (departure) portals.dispatchEvent(new Event('portal:release'));
    departure?.remove();
    if (!enter) page.hidden = true;
    page.classList.remove('domestic-enter-fallback', 'domestic-leaving');
    page.style.removeProperty('--domestic-exit-y');
    page.inert = false;
    page.removeAttribute('aria-hidden');
    delete document.documentElement.dataset.domesticTransition;
    delete document.documentElement.dataset.collectionSide;
  }

  function beginSceneChange(scene, hash, enter) {
    const {page} = scene;
    let departure = null;
    if (enter) {
      const bounds = portals.getBoundingClientRect();
      if (!portals.hidden && bounds.bottom > 0 && bounds.top < window.innerHeight) {
        departure = portals.cloneNode(true);
        departure.querySelectorAll('canvas').forEach(canvas => canvas.remove());
        departure.classList.remove('portal-awake', 'portal-live');
        departure.classList.add('domestic-departure');
        departure.setAttribute('aria-hidden', 'true');
        departure.inert = true;
        departure.style.setProperty('--domestic-origin-y', bounds.top + 'px');
        document.body.append(departure);
        portals.dispatchEvent(new CustomEvent('portal:depart', {detail:departure}));
      }
      page.classList.add('domestic-enter-fallback');
    } else {
      page.style.setProperty('--domestic-exit-y', -window.scrollY + 'px');
      page.inert = true;
      page.setAttribute('aria-hidden', 'true');
      page.classList.add('domestic-leaving');
    }
    document.documentElement.dataset.domesticTransition = enter ? 'enter' : 'leave';
    if (scene.market === 'crossborder') document.documentElement.dataset.collectionSide = 'left';
    // Also release the temporary scene if animations are suppressed by the browser.
    sceneChange = {hash, enter, page, departure, timer:setTimeout(finishSceneChange, enter ? 560 : 540)};
  }

  function showMarketContent(scene, hash, detail) {
    if (detail) {
      showGalleryProject(detail);
      return;
    }
    if (viewer.open) viewer.close();
    document.title = scene.title.textContent + ' · ' + initialTitle;
    if (hash === portraitRoute && firstPortrait) {
      firstPortrait.scrollIntoView({block:'start', behavior:'instant'});
      firstPortrait.focus({preventScroll:true});
    } else {
      window.scrollTo({top:0, behavior:'instant'});
      scene.title.focus({preventScroll:true});
    }
  }

  function syncProjectRoute() {
    cancelPortalEntry();
    returningFromMarket = false;
    let hash = location.hash || '#home';
    if (manualReader?.open && hash !== manualCollection?.hash) manualReader.close();
    if (packagingReader?.open && hash !== packagingCollection?.hash) packagingReader.close();
    if (deckVisit && deckVisit.hash !== hash) {
      deckVisit = null;
      returnFocus = null;
      if (viewer.open) viewer.close();
    }
    // Cached editions use the market gallery until their HTML is refreshed.
    if (!marketScenes.length) { renderPortfolioRoute(hash); return; }
    if (domesticScene && hash.startsWith('#/2d/') && formerDomesticCases.has(hash.slice(5))) {
      hash = domesticScene.portal.hash;
      history.replaceState(history.state, '', hash);
    } else if (hash === '#work') {
      hash = defaultCollection.hash;
      history.replaceState(history.state, '', hash);
    }
    const detail = galleryLinks.find(link => link.hash === hash);
    const detailMarket = detail && detail.closest('.gallery-card').dataset.market;
    const nextScene = marketScenes.find(scene =>
      scene.portal.hash === hash || scene.market === detailMarket ||
      (scene === domesticScene && hash === portraitRoute)) || null;
    const enter = Boolean(nextScene);
    if (sceneChange) {
      if (sceneChange.hash === hash && sceneChange.enter === enter) return;
      finishSceneChange();
    }
    if (nextScene === activeScene) {
      if (!nextScene) renderPortfolioRoute(hash);
      else if (hash !== previousHash) {
        previousHash = hash;
        showMarketContent(nextScene, hash, detail);
      }
      return;
    }

    const scene = nextScene || activeScene;
    const animate = desktop.matches && previousHash !== null && !detail && !reducedMotion.matches && !document.hidden;
    if (enter && activeScene) activeScene.page.hidden = true;
    if (animate) beginSceneChange(scene, hash, enter);
    activeScene = nextScene;
    destination = null;
    clearTimeout(scrollTimer);
    document.documentElement.toggleAttribute('data-domestic-page', enter);
    portfolioMain.hidden = enter;
    scene.page.hidden = !enter && !animate;
    scene.portal.classList.remove('portal-opening');
    if ('scrollRestoration' in history) history.scrollRestoration = enter ? 'manual' : 'auto';
    if (enter) {
      sizeCovers(scene.page);
      if (scene === domesticScene) setupPosters(scene);
      scene.page.querySelectorAll('.domestic-deck:not([data-count])').forEach(deck => setupDeck(deck, scene));
      setCurrentLink(defaultCollection.hash);
      previousHash = hash;
      if (detail) window.scrollTo({top:0, behavior:'instant'});
      showMarketContent(scene, hash, detail);
    } else {
      document.title = initialTitle;
      renderPortfolioRoute(hash);
      if (hash === defaultCollection.hash) {
        work.scrollIntoView({behavior:'instant'});
        scene.portal.focus({preventScroll:true});
      }
    }
  }

  function renderPortfolioRoute(hash) {
    const chapter = chapters.find(item => item.querySelector('a').hash === hash);
    const galleryLink = galleryLinks.find(link => link.hash === hash);
    if ((hash.startsWith('#/2d/') && !galleryLink) || chapter?.dataset.group === 'commerce') {
      history.replaceState(history.state, '', defaultCollection.hash);
      return syncProjectRoute();
    }
    const collectionRoute = collections.find(link => link.hash === hash);
    const marketRoute = portalLinks.find(link => link.hash === hash);
    const remembered = collections.find(link => link.hash === history.state?.sivanCollection) ||
      collections.find(link => link.dataset.collection === work.dataset.collection);
    const projectCollection = marketRoute || galleryLink ? defaultCollection :
      chapter && collections.find(link => link.dataset.collection === chapter.dataset.group);
    const collection = collectionRoute || projectCollection ||
      (hash === '#portfolio-end' && remembered) || defaultCollection;
    if (hash === '#portfolio-end' && !history.state?.sivanCollection) {
      history.replaceState({...history.state, sivanCollection:collection.hash}, '');
    }
    work.dataset.collection = collection.dataset.collection;
    workTitle.textContent = collection.textContent;
    const lastMarket = work.dataset.market;
    const market = marketRoute || (galleryLink && portalLinks.find(link =>
      link.dataset.market === galleryLink.closest('.gallery-card').dataset.market)) ||
      (hash === '#portfolio-end' && portalLinks.find(link => !marketScenes.some(scene => scene.portal === link) &&
        link.dataset.market === history.state?.sivanMarket));
    const sequence = !market && !galleryLink && stageRoutes.some(stage => stage.link === collection);
    work.toggleAttribute('data-render-sequence', sequence);
    for (const {page} of stageRoutes) {
      if (page !== work) page.hidden = !sequence;
    }
    applyFilter(collection.dataset.collection);
    setMarket(market, collection === defaultCollection || sequence);
    work.setAttribute('aria-labelledby', !gallery.hidden ? 'gallery-title' :
      sequence || collection === defaultCollection ? 'commerce-nav' : 'work-title');
    const isWork = collectionRoute || marketRoute || galleryLink || chapter || hash === '#work';
    setCurrentLink(isWork && collection ? collection.hash : hash);

    const surface = collectionSurface(collectionRoute);
    if ((collectionRoute || marketRoute) && hash !== previousHash &&
        (surface === screening || surface === manuals || surface === packaging ||
          (!previousHash?.startsWith('#/project/') && !previousHash?.startsWith('#/2d/')))) {
      destination = null;
      surface.scrollIntoView({ behavior: 'instant' });
      if (marketRoute) galleryTitle.focus({ preventScroll: true });
      else if (collectionRoute === defaultCollection && lastMarket)
        portalLinks.find(link => link.dataset.market === lastMarket)?.focus({ preventScroll: true });
    } else if (hash === '#portfolio-end' && hash !== previousHash) {
      destination = null;
      tail.scrollIntoView({ behavior: 'instant', block: 'end' });
    } else if (previousHash !== null && hash !== previousHash &&
        (hash === '#home' || (hash === '#overview' && overview))) {
      destination = null;
      (hash === '#home' ? home : overview).scrollIntoView({ behavior: 'instant' });
    }
    previousHash = hash;
    if (galleryLink) {
      if (!viewer.open && !history.state?.sivanProject) work.scrollIntoView({ behavior: 'instant' });
      showGalleryProject(galleryLink);
    } else if (chapter) {
      if (sequence && chapter.dataset.group === 'render' && !history.state?.sivanProject) {
        renderStage.scrollIntoView({behavior:'instant'});
      }
      showProject(chapter);
    } else if (viewer.open && openProject) {
      viewer.close();
    }
  }

  function collectionSurface(collection) {
    if (!work.hasAttribute('data-render-sequence')) return work;
    return stageRoutes.find(stage => stage.link === collection)?.page || work;
  }

  function leaveView() {
    if (!openProject) {
      viewer.close();
      return;
    }
    if (leaving) return;
    leaving = true;
    if (history.state?.sivanProject === openProject) {
      history.back();
    } else if (activeScene && viewer.dataset.view === 'gallery') {
      // A bookmarked artwork opens above its own collection, including after a refresh.
      history.replaceState(null, '', activeScene.portal.hash);
      returnFocus = activeScene.title;
      syncProjectRoute();
    } else {
      const projectGroup = chapters.find(chapter => chapter.dataset.project === openProject)?.dataset.group;
      const fallback = portalLinks.find(link => link.dataset.market === work.dataset.market) ||
        collections.find(link => link.dataset.collection === (projectGroup || work.dataset.collection));
      history.replaceState(null, '', fallback?.hash || '#work');
      returnFocus = !gallery.hidden ? galleryTitle : fallback === defaultCollection ? defaultCollection : workTitle;
      syncProjectRoute();
      collectionSurface(fallback).scrollIntoView({ behavior: 'instant' });
    }
  }

  function applyFilter(key) {
    for (const button of filters) button.setAttribute('aria-pressed', button.dataset.filter === key);
    for (const chapter of chapters) chapter.hidden = key !== 'all' && chapter.dataset.group !== key;
    const count = chapters.filter(chapter => !chapter.hidden).length;
    status.textContent = '当前显示 ' + count + ' 个项目';
    empty.hidden = count !== 0;
  }

  function cancelPortalEntry() {
    if (!portalEntry) return;
    clearTimeout(portalEntry.timer);
    portalEntry.link.classList.remove('portal-opening');
    portalEntry.link.dispatchEvent(new Event('portal:cancel'));
    portalEntry = null;
  }

  function enterMarket(link) {
    // Scrolling can reach the portals just before scrollend updates the address.
    if (location.hash !== defaultCollection.hash)
      history.replaceState(history.state, '', defaultCollection.hash);
    history.pushState({sivanMarketFromPortals:link.dataset.market}, '', link.hash);
    syncProjectRoute();
  }

  function finishPortalEntry() {
    if (!portalEntry) return;
    const { link, origin } = portalEntry;
    if (marketScenes.some(scene => scene.portal === link) && !portals.hidden && location.href === origin) {
      // The same smoke continues into the outgoing slide.
      clearTimeout(portalEntry.timer);
      portalEntry = null;
      enterMarket(link);
      return;
    }
    cancelPortalEntry();
    if (!portals.hidden && location.href === origin) location.assign(link.href);
  }

  portals.addEventListener('click', event => {
    const link = event.target.closest('a.commerce-portal');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        link.hasAttribute('download') || (link.target && link.target !== '_self') ||
        portals.hidden) return;
    if (reducedMotion.matches || document.hidden) {
      if (marketScenes.some(scene => scene.portal === link)) { event.preventDefault(); enterMarket(link); }
      return;
    }
    event.preventDefault();
    if (portalEntry) return;
    link.classList.add('portal-opening');
    link.dispatchEvent(new Event('portal:ignite'));
    const duration = desktop.matches ? 360 : 300;
    portalEntry = { link, origin: location.href, timer: setTimeout(finishPortalEntry, duration) };
  });
  for (const scene of marketScenes) {
    scene.page.addEventListener('click', event => {
      const link = event.target.closest('a[data-domestic-return]');
      if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
          event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (returningFromMarket) return;
      returningFromMarket = true;
      const fromPortals = history.state?.sivanMarketFromPortals === scene.market ||
        (scene === domesticScene && history.state?.sivanDomesticFromPortals);
      if (fromPortals && history.length > 1) history.back();
      else location.replace(link.href);
    });
    scene.page.addEventListener('animationend', event => {
      if (sceneChange?.page === scene.page && event.target === scene.page && !event.pseudoElement &&
          event.animationName === (sceneChange.enter ? 'domestic-arrive' : 'domestic-exit')) finishSceneChange();
    });
  }
  window.addEventListener('pagehide', () => { cancelPortalEntry(); finishSceneChange(); });
  function finishPortalMotion() {
    finishPortalEntry();
    finishSceneChange();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) finishPortalMotion(); });
  reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) finishPortalMotion(); });

  for (const collection of collections) {
    collection.addEventListener('click', event => {
      if (collection.hash !== location.hash || event.button !== 0 ||
          event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      collectionSurface(collection).scrollIntoView({ behavior: 'instant' });
    });
  }

  for (const filter of filters) {
    filter.addEventListener('click', () => {
      applyFilter(filter.dataset.filter);
      history.replaceState({ ...history.state, sivanFilter: filter.dataset.filter }, '');
    });
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('.chapter-link, .gallery-link');
    if (link) {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      returnFocus = link;
      const id = link.hash.split('/').pop();
      const group = link.closest('.work-chapter')?.dataset.group || work.dataset.collection;
      const collection = collections.find(item => item.dataset.collection === group);
      history.pushState({ ...history.state, sivanProject: id, sivanCollection: collection?.hash,
        sivanMarket: work.dataset.market }, '', link.hash);
      syncProjectRoute();
      return;
    }
    const trigger = event.target.closest('[data-open]');
    if (trigger?.dataset.open === 'about') {
      event.preventDefault();
      showAbout(trigger);
    } else if (trigger?.dataset.open === 'projects') {
      event.preventDefault();
      location.hash = 'work';
      work.scrollIntoView();
    }
  });

  back.addEventListener('click', leaveView);
  close.addEventListener('click', leaveView);
  // After a pinch or flick a WebView can deliver the touch pair but omit
  // the compatibility click. Handle only a short tap inside the close button.
  let closeTap;
  close.addEventListener('touchstart', e => {
    closeTap = e.touches.length === 1 ? e : null;
  }, {passive:true});
  close.addEventListener('touchcancel', () => { closeTap = null; }, {passive:true});
  close.addEventListener('touchend', e => {
    const first = closeTap;
    closeTap = null;
    if (!first || !viewer.open || e.touches.length || !e.cancelable || e.timeStamp-first.timeStamp > 450) return;
    const a = first.touches[0], b = e.changedTouches[0];
    if (a.identifier !== b.identifier || Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)>8 ||
        !close.contains(document.elementFromPoint(b.clientX,b.clientY))) return;
    e.preventDefault();
    leaveView();
  }, {passive:false});
  viewer.addEventListener('cancel', event => {
    event.preventDefault();
    leaveView();
  });
  viewer.addEventListener('click', event => {
    if (event.target !== viewer || openProject) return;
    const bounds = viewer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) leaveView();
  });
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    const previous = chapters.find(chapter => chapter.dataset.project === openProject);
    const focus = returnFocus?.isConnected ? returnFocus : previous?.querySelector('a');
    openProject = null;
    returnFocus = null;
    leaving = false;
    delete viewer.dataset.view;
    delete viewer.dataset.market;
    content.onkeydown = null;
    document.title = activeScene ? activeScene.title.textContent + ' · ' + initialTitle : initialTitle;
    if (focus?.getClientRects().length) focus.focus({ preventScroll: true });
    if (deckVisit && deckVisit.hash === location.hash && activeScene && window.scrollY !== deckVisit.scroll) {
      window.scrollTo({top:deckVisit.scroll, behavior:'instant'});
    }
    deckVisit = null;
  });
  window.addEventListener('popstate', syncProjectRoute);
  window.addEventListener('hashchange', syncProjectRoute);
  desktop.addEventListener('change', finishSceneChange);
  syncProjectRoute();

  if (overview) {
    const tolerance = 3;
    const pageTop = page => page.getBoundingClientRect().top + window.scrollY;
    const mainPages = [home, overview, work];
    const sequencePages = [home, overview, ...stageRoutes.map(stage => stage.page), tail];
    let turnTimeout;
    let assistingSwipe = false;
    function restoreSnap() {
      assistedPageY=null;
      turning=false;
      cancelAnimationFrame(dragFrame);
      dragFrame=0;
      if (!assistingSwipe) return;
      assistingSwipe = false;
      document.documentElement.style.removeProperty('scroll-snap-type');
    }

    // A full-screen reader suspends page snapping. Keep its source in view
    // when rotation or the browser toolbars change the height of each chapter.
    const player = document.getElementById('screening-player');
    const contactCard = document.getElementById('contact-card');
    window.addEventListener('resize', () => {
      if (activeScene) {
        if (viewer.open && deckVisit && returnFocus?.isConnected) {
          const rect = returnFocus.getBoundingClientRect();
          deckVisit.scroll = window.scrollY + rect.top - Math.max(0, (innerHeight - rect.height) / 2);
        }
        return;
      }
      const anchor = player?.open ? screening : manualReader?.open ? manuals :
        packagingReader?.open ? packaging :
        (contactCard?.open || (viewer.open && returnFocus?.closest("#portfolio-end"))) ? tail :
        viewer.open && viewer.dataset.market === 'render' ? renderStage : null;
      if (anchor && !anchor.hidden) window.scrollTo({top:pageTop(anchor), behavior:'instant'});
    }, {passive:true});

    // Only a full-page boundary can start a turn. Oversized pages keep their
    // entire middle available for native reading, including at browser zoom.
    function nextBoundary(direction, y = window.scrollY, margin = tolerance) {
      const pages = work.hasAttribute('data-render-sequence') ? sequencePages : mainPages;
      const lastTop = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      for (let index = 1; index < pages.length; index++) {
        const top = pageTop(pages[index]);
        const previousEnd = Math.max(pageTop(pages[index - 1]), top - window.innerHeight);
        // A short footer can only align its bottom edge with the viewport.
        const target = Math.min(top, lastTop);
        if (direction > 0 && Math.abs(y - previousEnd) <= margin) return target;
        if (direction < 0 && Math.abs(y - target) <= margin) return previousEnd;
      }
      return null;
    }

    function turnPage(target) {
      clearTimeout(turnTimeout);
      destination = target;
      const scroll = () => {
        if (destination === target)
          window.scrollTo({ top: target, behavior: reducedMotion.matches ? 'instant' : 'smooth' });
      };
      // Let touchend commit its last delta before starting the remaining distance.
      if (assistingSwipe) requestAnimationFrame(scroll);
      else scroll();
      // A compositor can cancel a smooth scroll without firing scrollend.
      turnTimeout = setTimeout(() => {
        restoreSnap();
        if (destination !== target) return;
        destination = null;
        syncVisibleSection();
      }, 1200);
    }

    // Keep the first invitation in the same continuous scene. Native anchor
    // navigation and the router would otherwise both jump directly to page 2.
    home.querySelector('.explore')?.addEventListener('click',event=>{
      if(!handheldView.matches || event.defaultPrevented || event.button!==0 ||
         event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      restoreSnap();
      turnPage(pageTop(overview));
    });

    // A return is one cut, not seven page turns. Move the real closing
    // layer by the exact scroll delta so its film stays in place while the
    // cover underneath wakes up. Never copy a canvas or create a second film.
    let returning=false, deadline, revealFrame;
    function finishReturn() {
      if (!returning) return;
      returning=false;
      clearTimeout(deadline);
      cancelAnimationFrame(revealFrame);
      book.removeAttribute('data-returning');
      tail.style.removeProperty('--ep-origin');
      cachedStops=null;
    }
    function revealHome() {
      if (!returning || revealFrame) return;
      clearTimeout(deadline);
      // Let the incoming canvas reach the compositor before exposing it.
      revealFrame=requestAnimationFrame(()=>{
        book.dataset.returning='reveal';
        deadline=setTimeout(finishReturn,920);
      });
    }
    tail.addEventListener('animationend',event=>{
      if (event.target===tail && event.animationName==='ep-depart') finishReturn();
    });
    window.addEventListener('portfolio:home-frame',revealHome);
    tail.querySelector('.ep-home')?.addEventListener('click',event=>{
      if (!handheldView.matches || event.defaultPrevented || event.button!==0 ||
          event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
          activeScene || sceneChange || window.visualViewport?.scale>1.01) return;
      event.preventDefault();
      if (returning) return;
      cancelTurn();
      const origin=window.scrollY;
      if (!origin) return;
      if (location.hash!=='#home') history.pushState(null,'','#home');
      if (!reducedMotion.matches) {
        returning=true;
        revealFrame=0;
        tail.style.setProperty('--ep-origin',-origin+'px');
        book.dataset.returning='hold';
        book.removeAttribute('data-finale-cover');
        // A stalled decoder must never trap the visitor behind the credits.
        deadline=setTimeout(()=>{
          if (scrollY<=1) window.dispatchEvent(new Event('portfolio:home-fallback'));
          revealHome();
        },380);
      }
      // Do not ask the router for a second scroll, even if its previous
      // anchor is still #home from a very fast trip down the rail.
      previousHash='#home';
      window.scrollTo({top:0,behavior:'instant'});
      if (qqClient) window.dispatchEvent(new CustomEvent('portfolio:pan',{detail:0}));
      syncProjectRoute();
      window.dispatchEvent(new Event('portfolio:home-return'));
      const heading=home.querySelector('#welcome');
      heading.tabIndex=-1;
      heading.focus({preventScroll:true});
      heading.addEventListener('blur',()=>heading.removeAttribute('tabindex'),{once:true});
    });
    window.addEventListener('popstate',finishReturn,true);
    window.addEventListener('hashchange',finishReturn,true);
    window.addEventListener('pagehide',finishReturn);
    window.addEventListener('wheel',finishReturn,{passive:true});
    window.addEventListener('keydown',finishReturn);
    reducedMotion.addEventListener('change',finishReturn);

    function syncVisibleSection() {
      if (turning) return;
      if (assistingSwipe && destination !== null && Math.abs(scrollY - destination) <= tolerance) restoreSnap();
      if (activeScene || sceneChange || marketScenes.some(scene => scene.portal.hash === location.hash) ||
          document.querySelector('dialog[open]')) return;
      // A click on a table of contents link or an intercepted turn can still
      // be animating when an earlier scrollend is delivered.
      if (destination !== null && Math.abs(window.scrollY - destination) > tolerance) return;
      destination = null;
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - tolerance;
      const halfway = window.innerHeight * .5;
      const collection = work.hasAttribute('data-render-sequence') ?
        ([...stageRoutes].reverse().find(stage => stage.page.getBoundingClientRect().top < halfway)?.link || defaultCollection) :
        collections.find(link => link.dataset.collection === work.dataset.collection);
      const market = portalLinks.find(link => link.dataset.market === work.dataset.market);
      let hash = '#home';
      if (atBottom) hash = '#portfolio-end';
      else if (work.getBoundingClientRect().top < halfway) hash = (market || collection || defaultCollection).hash;
      else if (overview.getBoundingClientRect().top < halfway) hash = '#overview';
      setCurrentLink(market && hash === market.hash ? defaultCollection.hash : hash);
      // A tap during the last part of scroll snap already owns this route.
      // Let enterMarket replace the address, or the pending click looks stale.
      if (portalEntry && hash === defaultCollection.hash) return;
      if ((location.hash || '#home') === hash) return;
      history.replaceState({ ...history.state, sivanCollection: collection?.hash, sivanMarket: market?.dataset.market }, '', hash);
      previousHash = hash;
      if ((hash === '#overview' || hash === '#home') && (collection !== defaultCollection || market)) syncProjectRoute();
    }

    // A finger can start a new gesture before the last pixel of snap settles.
    // Reflect the visible chapter promptly without rewriting history mid-swipe.
    const chapterObserver = new IntersectionObserver(entries => {
      if (!handheldView.matches || activeScene || document.querySelector('dialog[open]')) return;
      for (const entry of entries) {
        if (returning && entry.target===tail) continue;
        if (entry.intersectionRatio < .55) continue;
        const index = sequencePages.indexOf(entry.target);
        if (index >= 0 && navLinks[index]) setCurrentLink(navLinks[index].hash);
      }
    },{threshold:.55});
    sequencePages.forEach(page => chapterObserver.observe(page));
    const profile = document.querySelector('#overview');
    new IntersectionObserver(entries => {
      profile.classList.toggle('profile-visible', entries[entries.length-1].intersectionRatio > 0);
    }, {threshold:[0,.01]}).observe(profile);

    // Some embedded browsers lose the release velocity under load. Only help
    // a long, vertical swipe from a settled boundary that fell short of halfway.
    let finger, reboundFrame, settleFrame;
    // Embedded browsers can keep a fling alive after a snap. Start with
    // the nearest page, and give each touch exactly two adjacent limits.
    // Long reading surfaces retain native pan between their top and bottom.
    const inApp = qqClient || /MicroMessenger|WeChat/i.test(navigator.userAgent);
    const book = document.getElementById('portfolio-main');
    let dragFrame = 0, turning = false;
    const eligible = () => inApp && handheldView.matches && !activeScene && !sceneChange &&
      !document.hidden && !(window.visualViewport?.scale > 1.01) &&
      !document.querySelector('dialog[open]') && work.hasAttribute('data-render-sequence');
    // All eight stops share one measurement until the page boxes change.
    let cachedStops;
    // During a reversal keep the destination of the interrupted settle as
    // the reference. The finger itself always starts at the live pixel.
    function touchBounds(marks,top,h,landing) {
      let i=marks.indexOf(landing);
      const caught=i>=0 && Math.abs(landing-top)<=h+1;
      if (!caught) {
        i=0;
        for (let j=1;j<marks.length;j++) {
          if (Math.abs(marks[j]-top)<Math.abs(marks[i]-top)) i=j;
        }
      }
      const origin=marks[i];
      const before=i>0 ? Math.max(marks[i-1],origin-h) : origin;
      const after=marks[i+1] ?? origin;
      if (after-origin>h*1.035 || (!caught && Math.abs(top-origin)>h*.54)) return;
      if (i>0 && origin-marks[i-1]>h*1.035 && top<origin-4) return;
      return {before,origin,after,caught};
    }
    function stopsForTouch(start,landing) {
      if (!eligible()) return;
      const h = start.height;
      if (!cachedStops || cachedStops.height!==h || !window.ResizeObserver) {
        const last = document.documentElement.scrollHeight - h;
        cachedStops={height:h,marks:sequencePages.map(page=>
          returning && page===tail ? last : Math.max(0,Math.min(last,pageTop(page))))};
      }
      return touchBounds(cachedStops.marks,start.top,h,landing);
    }
    function releaseStop(bounds,initial,travel,clear) {
      const {before,origin,after,caught}=bounds;
      const delta=clear ? travel : initial-origin;
      // A second flick in the same direction must first reach the
      // unfinished stop. Do not queue a flight through an unseen page.
      if (caught && travel*(initial-origin)<0) return origin;
      if (!clear && Math.abs(delta)<=.51*(delta>0 ? after-origin : origin-before)) return origin;
      return delta>0 ? after : before;
    }
    function shiftPage(y) {
      assistedPageY=y;
      pageMovingUntil=performance.now()+130;
      window.scrollTo({top:y,behavior:'instant'});
      // Give the optical worker the same pose now, without waiting for the
      // next asynchronous scroll event in the embedded browser.
      if (qqClient) window.dispatchEvent(new CustomEvent('portfolio:pan',{detail:y}));
    }
    function followDrag() {
      dragFrame=0;
      if (finger?.owns) shiftPage(finger.next);
    }
    function claim(start,dy,dx) {
      if (!start.bounds || start.horizontal) return false;
      if (!start.owns) {
        if (Math.abs(dx)>=7 && Math.abs(dx)>Math.abs(dy)) start.horizontal=true;
        if (start.horizontal || Math.abs(dy)<6 || Math.abs(dy)<1.16*Math.abs(dx)) return false;
        start.owns=true;
        // A print job can finish between the first touchmove and followDrag.
        // Protect that frame as well as the scroll events which follow it.
        pageMovingUntil=performance.now()+130;
        turning=assistingSwipe=true;
        document.documentElement.style.scrollSnapType='none';
      }
      const {before,after}=start.bounds;
      start.next=Math.max(before,Math.min(after,start.top+dy));
      return true;
    }
    function trackPage(event) {
      if (!finger?.bounds || event.touches.length!==1 || event.defaultPrevented) return;
      const touch=event.touches[0], dy=finger.y-touch.clientY;
      if (!claim(finger,dy,finger.x-touch.clientX)) return;
      if (event.cancelable) event.preventDefault();
      const dt=event.timeStamp-finger.time;
      if (dt>0) {
        const speed=(dy-finger.dy)/dt;
        const weight=1-Math.exp(-dt/38);
        finger.speed+=(speed-finger.speed)*weight;
        finger.dy=dy;
        finger.time=event.timeStamp;
      }
      finger.travel=Math.max(finger.travel,Math.abs(dy));
      if (!dragFrame) dragFrame=requestAnimationFrame(followDrag);
    }
    if (inApp && book) {
      // Register on the book only. Native horizontal carousels, zoom,
      // dialogs, section links and desktop scrolling remain independent.
      book.addEventListener('touchmove',trackPage,{passive:false,capture:true});
      const mark = () => {
        cachedStops=null;
        const enabled = handheldView.matches && work.hasAttribute('data-render-sequence') &&
          !(window.visualViewport?.scale>1.01);
        // The renderer, film and book use the same assisted chapter turn.
        // Otherwise a WebView can keep flinging under the release animation
        // and skip the cinema when snap is restored. Preserve horizontal pan.
        for (const page of [home,overview,work,renderStage,screening,manuals]) page.toggleAttribute('data-phone-leaf',
          enabled && Math.abs(page.offsetHeight-innerHeight) < innerHeight*.035);
      };
      if (window.ResizeObserver) {
        const sizes=new ResizeObserver(mark);
        sequencePages.forEach(page=>sizes.observe(page));
      }
      new MutationObserver(mark).observe(work,{attributes:true,attributeFilter:['data-render-sequence']});
      window.addEventListener('resize',mark,{passive:true});
      window.visualViewport?.addEventListener('resize',mark,{passive:true});
      mark();
    }
    function settlePage(start,dy,dx,elapsed,cancelled) {
      // A resize cancels an owned gesture in cancelTurn. Reuse the measured
      // height at release instead of forcing layout while the pages fan out.
      if (!start.bounds || !eligible() ||
          (!start.owns && (cancelled || Math.abs(innerHeight-start.height)>start.height*.035 ||
            !claim(start,dy,dx)))) return false;
      cancelAnimationFrame(dragFrame);dragFrame=0;
      const {before,after}=start.bounds;
      const h=start.height;
      const travel=cancelled ? scrollY-start.top : dy;
      const flick=!cancelled && Math.abs(travel)>h*.12 && elapsed>0 && Math.abs(travel)/elapsed>.58;
      const clear=Math.abs(travel)>=h*.25 || flick;
      // A release between two frames must include the last finger position.
      const initial=Math.min(after,Math.max(before,start.top+travel));
      const target=releaseStop(start.bounds,initial,travel,clear);
      destination=target;
      const distance=Math.abs(initial-target);
      const began=performance.now();
      const duration=reducedMotion.matches || distance<1 ? 0 : 130+240*Math.sqrt(distance/h);
      const pause=Math.max(0,elapsed-(start.time-start.timeStamp)-32);
      const speed=cancelled ? 0 : start.speed*Math.sign(target-initial)*Math.exp(-pause/60);
      const slope=distance ? Math.max(0,Math.min(2.7,speed*duration/distance)) : 0;
      function settle(now) {
        if (!turning || destination!==target || !eligible()) {
          restoreSnap();
          if(destination===target)destination=null;
          return;
        }
        const t=duration ? Math.min(1,Math.max(0,(now-began)/duration)) : 1;
        // Continuous release with a soft landing and no spring overshoot.
        const y=target+(initial-target)*(1-t)**3*(1+(3-slope)*t);
        if (Math.abs(y-target)>1 && t<1) {
          shiftPage(y);
          settleFrame=requestAnimationFrame(settle);
          return;
        }
        shiftPage(target);
        restoreSnap();
        destination=null;
        // Restoring scroll-snap invalidates layout. Let this landing paint
        // before reading the chapter positions again. cancelTurn and the
        // next touch can still cancel this pending update.
        settleFrame=requestAnimationFrame(syncVisibleSection);
      }
      settleFrame=requestAnimationFrame(settle);
      return true;
    }
    // QQ WebView preserves fling inertia after a scripted smooth scroll.
    // Keep forward momentum native so a flick cannot advance a second page.
    const slowDrag = (start, event, dy) =>
      Math.abs(dy) * 1000 <= start.height * 1.15 * (event.timeStamp - start.timeStamp);
    function watchRebound(start, dir, moved) {
      // On consecutive short flicks QQ can drop the release velocity. Wait
      // for an actual reversal, never race a fling travelling to its target.
      // With QQ's software compositor the return to the original snap
      // point can be complete by the first frame after touchend.
      const qq = qqPhone();
      // Leave time for QQ's return animation to finish on a busy frame.
      // Keep the zero-distance check at 200ms, even on a slow return.
      const released = performance.now();
      const until = released + (qq ? 760 : 160);
      let peak = moved;
      function sample(now) {
        if (now > until || document.hidden || destination !== null || activeScene || sceneChange ||
            innerHeight !== start.height || document.querySelector('dialog[open]')) return;
        const offset = dir * (scrollY - start.top);
        if (offset >= start.height * .5 || (qq ? offset < -tolerance : offset <= 0)) return;
        const returned = qq && offset <= tolerance && start.travel >= start.height*.32 &&
          (peak > start.height*.08 || now > released+200);
        if (returned || (peak - offset > tolerance && peak > start.height * .16)) {
          // The next touch may land a few pixels before the previous snap ends.
          const margin = start.height * .035;
          const target = nextBoundary(dir, start.top, margin);
          if (target !== null && Math.abs(Math.abs(target - start.top) - start.height) <= margin) turnPage(target);
          return;
        }
        peak = Math.max(peak, offset);
        reboundFrame = requestAnimationFrame(sample);
      }
      reboundFrame = requestAnimationFrame(sample);
    }
    window.addEventListener('touchstart', event => {
      cancelAnimationFrame(reboundFrame);
      cancelAnimationFrame(settleFrame);
      cancelAnimationFrame(dragFrame);
      dragFrame=0;
      const landing=turning ? destination : null;
      if (turning) destination=null;
      // A new finger may catch the previous release mid-flight. Re-enabling
      // mandatory snap here teleports to a boundary before the new drag.
      const caught=turning && event.touches.length===1 && eligible();
      if (!caught) restoreSnap();
      finger = null;
      if (!handheldView.matches || activeScene || sceneChange || event.touches.length !== 1 ||
          // On touch screens the film list only uses the horizontal axis.
          event.target.closest?.('dialog, .music-wizard, [data-free-scroll]:not(.screening-lineup), input, video:not(.screening-preview), [role="slider"]') ||
          (!inApp && event.target.closest?.('model-viewer')) ||
          window.visualViewport?.scale > 1.01) {
        if(caught){restoreSnap();destination=null}
        return;
      }
      const touch = event.touches[0];
      // A second gesture now owns progress. An old turn timeout must not
      // block the section label that the snap observer is about to report.
      clearTimeout(turnTimeout);
      destination = null;
      finger = {x:touch.clientX, y:touch.clientY, top:scrollY, height:innerHeight, timeStamp:event.timeStamp, travel:0, time:event.timeStamp, dy:0, speed:0};
      if (book?.contains(event.target)) finger.bounds=stopsForTouch(finger,landing);
      if(caught && !finger.bounds)restoreSnap();
    }, {passive:true});
    // A slow release just short of halfway otherwise starts two animations:
    // the browser snaps back before the assisted turn can continue forward.
    // Yield only in this range, leaving short drags and long flings native.
    window.addEventListener('touchmove', event => {
      if (!finger || event.touches.length !== 1) return;
      const touch = event.touches[0];
      const dy = finger.y - touch.clientY;
      const height = finger.height;
      finger.travel = Math.max(finger.travel, Math.abs(dy));
      if (finger.bounds) return;
      if (Math.abs(dy) < height * .28 || Math.abs(dy) > height * .56 ||
          !slowDrag(finger, event, dy) ||
          Math.abs(dy) < Math.abs(touch.clientX - finger.x) * 2 ||
          Math.abs(scrollY - finger.top) < height * .08) {
        restoreSnap();
        return;
      }
      if (assistingSwipe) return;
      const target = nextBoundary(Math.sign(dy), finger.top);
      if (target === null || Math.abs(Math.abs(target - finger.top) - height) >= tolerance) return;
      assistingSwipe = true;
      // A proximity snap can retarget the final few pixels of the cover's
      // smooth turn. Let just one scroll finish, then restore the snap.
      const fromCover = dy>0 && Math.abs(finger.top)<=tolerance;
      document.documentElement.style.scrollSnapType = fromCover ? 'none' : 'y proximity';
    }, {passive:true});
    window.addEventListener('touchcancel', () => {
      const start = finger;
      finger = null;
      if (start?.owns && !document.hidden && !document.querySelector('dialog[open]') &&
          settlePage(start,0,0,0,true)) return;
      restoreSnap();
    }, {passive:true});
    function finishSwipe(event) {
      const start = finger;
      finger = null;
      if (!start || event.touches.length || (event.defaultPrevented && !start.owns) ||
          activeScene || sceneChange || document.querySelector('dialog[open]')) return;
      const touch = event.changedTouches[0];
      const dy = start.y - touch.clientY;
      if (settlePage(start,dy,start.x-touch.clientX,event.timeStamp-start.timeStamp,false)) return;
      if (start.bounds || start.height !== innerHeight) return;
      const distance = Math.abs(dy);
      if (distance < 2 * Math.abs(start.x - touch.clientX) || start.travel - distance > 12) return;
      const dir = Math.sign(dy);
      const moved = dir * (scrollY - start.top);
      if (qqPhone() && distance >= innerHeight*.32 && moved >= -tolerance &&
          moved < innerHeight*.5 && !assistingSwipe) {
        start.travel = distance;
        watchRebound(start,dir,moved);
        return;
      }
      if (moved < innerHeight * .08 || moved > innerHeight * .54) return;
      if (!slowDrag(start, event, dy)) {
        if (distance >= innerHeight * .32 && moved < innerHeight * .5) watchRebound(start, dir, moved);
        return;
      }
      if (distance < innerHeight * .31) return;
      const target = nextBoundary(dir, start.top);
      if (target !== null && Math.abs(Math.abs(target-start.top) - innerHeight) < tolerance) turnPage(target);
    }
    window.addEventListener('touchend', event => {
      if (finger?.owns && event.cancelable) event.preventDefault();
      finishSwipe(event);
      if (destination === null) restoreSnap();
    }, {passive:!inApp});

    // Passive scrolling updates the current entry instead of adding one
    // history step for every wheel movement. Links still create normal entries.
    if ('onscrollend' in window) {
      window.addEventListener('scrollend', syncVisibleSection);
    } else {
      window.addEventListener('scroll', () => {
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(syncVisibleSection, 160);
      }, { passive: true });
    }

    let lastWheel = 0;
    let lastDirection = 0;
    let accumulated = 0;
    let usedGesture = false;
    window.addEventListener('wheel', event => {
      if (!finePointer.matches || activeScene || sceneChange || !event.cancelable || event.defaultPrevented || event.ctrlKey ||
          event.metaKey || event.shiftKey || event.altKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
          document.querySelector('dialog[open]') ||
          event.target.closest?.('textarea, select, [contenteditable="true"], [data-free-scroll]')) return;
      const now = performance.now();
      const direction = Math.sign(event.deltaY);
      if (now - lastWheel > 165 || direction !== lastDirection) {
        usedGesture = false;
        accumulated = 0;
      }
      lastWheel = now;
      lastDirection = direction;
      if (destination !== null && Math.abs(window.scrollY - destination) <= tolerance) destination = null;
      if (usedGesture || destination !== null) {
        event.preventDefault();
        return;
      }
      const target = nextBoundary(direction);
      if (target === null) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      accumulated += Math.abs(event.deltaY) * unit;
      if (accumulated < 12) return;
      usedGesture = true;
      turnPage(target);
    }, { passive: false });

    window.addEventListener('keydown', event => {
      if (!desktop.matches || activeScene || sceneChange || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
          (event.shiftKey && event.key !== ' ') || document.querySelector('dialog[open]') ||
          event.target.closest?.('button, input, textarea, select, video, audio, [role="slider"], [contenteditable="true"], [data-free-scroll]') ||
          (event.target.closest?.('a') && !event.target.closest('.portfolio-nav'))) return;
      const up = event.key === 'ArrowUp' || event.key === 'PageUp' || (event.key === ' ' && event.shiftKey);
      const down = event.key === 'ArrowDown' || event.key === 'PageDown' || event.key === ' ';
      if (!up && !down) {
        if (event.key === 'Home' || event.key === 'End') destination = null;
        return;
      }
      if (destination !== null && Math.abs(window.scrollY - destination) <= tolerance) destination = null;
      if (destination !== null) { event.preventDefault(); return; }
      const target = nextBoundary(up ? -1 : 1);
      if (target === null) return;
      event.preventDefault();
      if (!event.repeat) turnPage(target);
    });

    // A user can cancel a smooth turn with the scrollbar, another anchor
    // or browser navigation; release the pending target immediately.
    function cancelTurn(event) {
      // A touch may land before the first new frame. The closing film is
      // already anchored to home and can travel with the finger as it fades.
      if (event?.type!=='pointerdown' || event.pointerType!=='touch') finishReturn();
      if(turning && event?.type==='pointerdown' && event.pointerType==='touch')return;
      cancelAnimationFrame(reboundFrame);
      cancelAnimationFrame(settleFrame);
      finger=null;
      restoreSnap();
      clearTimeout(turnTimeout);
      destination = null;
      usedGesture = false;
      accumulated = 0;
    }
    window.addEventListener('pointerdown', cancelTurn, { passive: true });
    window.addEventListener('popstate', cancelTurn);
    window.addEventListener('resize', cancelTurn, { passive: true });
    window.addEventListener('blur', cancelTurn);
    document.addEventListener('visibilitychange', cancelTurn);
  }

  if ('IntersectionObserver' in window) {
    const chapterObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('arrived');
          chapterObserver.unobserve(entry.target);
        }
      }
    }, { threshold: .18 });
    for (const chapter of chapters) chapterObserver.observe(chapter);
    new IntersectionObserver(([entry]) => {
      document.documentElement.classList.toggle('in-work', entry.isIntersecting);
    }).observe(work);
  }
})();
