(() => {
  'use strict';
  const panel = document.getElementById('folio-load');
  const state = panel.querySelector('.fl-state');
  const number = panel.querySelector('.fl-amount');
  const bytes = panel.querySelector('.fl-bytes');
  const bar = panel.querySelector('.fl-track');
  const fill = bar.firstElementChild;
  const retry = panel.querySelector('.fl-retry');
  // Match the hero’s native motion images, including landscape phones.
  const desktop = !matchMedia('(max-width:700px), (max-height:500px) and (pointer:coarse)').matches;
  const media = new Map();
  const pending = new Map();
  const absolute = path => new URL(path,document.baseURI).href;
  // Native range requests must not re-download a movie already held by this page.
  // If someone enters early, keep normal streaming and synchronous audio playback.
  window.portfolioMedia = path => media.get(absolute(path)) || path;

  let total = 0, received = 0, repaint;
  function draw(done = false) {
    clearTimeout(repaint);
    repaint = 0;
    const ratio = done ? 100 : Math.min(99.9, Math.floor(1000*received/total)/10);
    number.textContent = ratio + '%';
    fill.style.width = ratio + '%';
    bar.setAttribute('aria-valuenow',String(ratio));
    bytes.textContent = (received/1e6).toFixed(1) + ' / ' + (total/1e6).toFixed(1) + ' MB';
  }
  function update(item,value) {
    panel.wave?.credit(item.url,value);
    received += value - item.loaded;
    item.loaded = value;
    if (!repaint) repaint = setTimeout(draw,70);
  }
  function problem(label,again) {
    panel.classList.add('fl-error');
    panel.bindHero?.();
    panel.started = true;
    panel.release();
    panel.hidden = false;
    state.textContent = label;
    retry.hidden = false;
    retry.onclick = () => {
      panel.classList.remove('fl-error');
      retry.hidden = true;
      state.textContent = panel.backgroundLabel;
      again();
    };
  }
  // Only the heavy, immutable media needs a persistent copy beyond HTTP cache expiry.
  // Store one version per path. A changed digest invalidates just that file.
  const cacheReady = Promise.resolve().then(() => !panel.onDemand && window.isSecureContext && 'caches' in window
    ? caches.open('sivan-media-v1') : null).catch(() => null);
  async function download(item, early, retrying) {
    const {url, size, digest} = item;
    // Match the phone's CSS and Image requests so the browser shares pending
    // transfers even when the HTTP cache is cold. Count each completed image once.
    if (panel.onDemand && !desktop && !digest && url.endsWith('.webp')) {
      const atlas = url.endsWith('/phone-gems-v1.webp') ? '--mobile-gems' :
        url.endsWith('/assets/mobile/facets.webp') ? '--mobile-facets' : '';
      await new Promise((resolve,reject) => {
        const jobs = new Set();
        let backup;
        const timeout = setTimeout(() => finish(null), 18000);
        function finish(winner) {
          clearTimeout(timeout);
          clearTimeout(backup);
          for (const job of jobs) {
            job.onload = job.onerror = null;
            if (job !== winner) job.removeAttribute('src');
          }
          if (!winner) return reject(Error('Image unavailable'));
          // A slow first response can still win. Never replace the CSS request
          // with an unproven URL, or count two loads of the same atlas.
          if (atlas && winner.src !== url)
            document.documentElement.style.setProperty(atlas,'url("' + winner.src + '")');
          resolve();
        }
        function request(src) {
          const picture = new Image();
          jobs.add(picture);
          picture.fetchPriority = 'low';
          picture.onload = () => finish(picture);
          picture.onerror = () => {
            jobs.delete(picture);
            if (!jobs.size) finish(null);
          };
          picture.src = src;
        }
        request(atlas && retrying ? url + '?retry=1' : url);
        if (atlas && !retrying && !navigator.connection?.saveData)
          backup = setTimeout(() => request(url + '?retry=1'), 4500);
      });
      update(item,size);
      return;
    }
    const cache = digest && await cacheReady;
    if (cache) {
      try {
        const stored = await cache.match(url);
        if (stored?.headers.get('x-portfolio-id') === digest) {
          const blob = await stored.blob();
          if (blob.size === size) {
            media.set(url,URL.createObjectURL(blob));
            update(item,size);
            return;
          }
        }
      } catch { /* Storage is optional, including in private browsing. */ }
    }
    // Warm media is usable immediately. Only one small hero clip may
    // compete with the page itself, at the browser's lowest priority.
    if (!early) await panel.entered;
    const controller = new AbortController();
    let idle;
    function resetTimeout() {
      clearTimeout(idle);
      idle = setTimeout(() => controller.abort(),30000);
    }
    try {
      resetTimeout();
      const response = await fetch(url,{
        signal:controller.signal,
        priority:early ? 'low' : item.rank === 0 ? 'high' : item.rank === 1 ? 'auto' : 'low',
        cache:cache ? 'no-store' : 'default'
      });
      if (response.status !== 200 || /^text\/html/i.test(response.headers.get('content-type'))) throw Error('Resource unavailable');
      let count = 0;
      let body = response;
      if (response.body && typeof TransformStream === 'function') {
        const stream = response.body.pipeThrough(new TransformStream({
          transform(chunk,output) {
            resetTimeout();
            count += chunk.byteLength;
            update(item,Math.min(size,count));
            output.enqueue(chunk);
          }
        }));
        body = new Response(stream,{headers:{'Content-Type':response.headers.get('content-type') || ''}});
      }
      const blob = await body.blob();
      if (!blob.size || (blob.size !== size && !/\.(svg|js|score)(\?|$)/.test(url))) throw Error('Incomplete file');
      if (digest) {
        media.set(url,URL.createObjectURL(blob));
        if (cache) {
          const entry = new Response(blob,{headers:{'x-portfolio-id':digest}});
          cache.put(url,entry).catch(() => {});
        }
      }
      update(item,size);
    } finally {
      clearTimeout(idle);
    }
  }

  // The share meter covers only the stills, type and navigation artwork.
  // Let the existing section observers and native range requests handle
  // the original films, music, galleries and models when they are needed.
  const homeEntry = !location.hash || location.hash === '#home';
  function baseAsset(path) {
    // Let the opening's own font face populate the CSS cache. A fetch
    // cannot be coalesced in QQ while that preload is still in flight.
    if (!desktop && path==='assets/BarlowCondensed-ExtraBold.woff2') return false;
    if (path === 'phone-sivan-familiar-v1.webp') return !desktop;
    if (/^assets\/(Barlow|music-wizard|cursor-arrow|prism-nocturne)/.test(path)) return true;
    if (path === 'phone-gems-v1.webp' || path === 'assets/mobile/facets.webp') return !desktop && homeEntry;
    if (path.startsWith('assets/splinter-')) return desktop && homeEntry;
    if (/^assets\/crystal-.*\.webp$/.test(path)) return homeEntry;
    if (!homeEntry && location.hash !== '#overview') return false;
    if (/^assets\/(overview-|2d\/portal-ring-)/.test(path)) return desktop;
    if (path.startsWith('assets/profile-type-')) {
      const large = matchMedia('(min-width:1921px) and (min-height:1037px)').matches;
      return path.endsWith(large ? '-2x.png' : '-1x.png');
    }
    return false;
  }
  function priority(path) {
    const hash = location.hash;
    if (hash === '#portfolio-end' && path.includes('/finale/')) return 0;
    if (hash.startsWith('#/work/3d') && /vendor\/|render-framing|\/render\/[^/]+$/.test(path)) return 0;
    if (hash.startsWith('#/work/packaging') && path.includes('/packaging/')) return 0;
    if (hash.startsWith('#/work/manuals') && path.includes('/manuals/')) return 0;
    if (hash.startsWith('#/work/ai-video') && path.includes('/screening/')) {
      const film = Number(new URLSearchParams(location.search).get('film')) || 1;
      return document.querySelectorAll('.screening-lineup [data-src]')[film-1]?.dataset.src === path ? 0 : 1;
    }
    if (hash.startsWith('#/work/2d/') && path.includes('/2d/') &&
        hash.endsWith('crossborder') === path.includes('/crossborder/')) return 0;
    if (/^assets\/(crystal-|prism-|music-wizard|Barlow|cursor-)/.test(path)) return 1;
    if (path.endsWith('poison-girl-2k.mp4')) return 3;
    if (/overview-|profile-type|portal-ring|splinter-|sivan-|arrival-/.test(path)) return 2;
    if (/vendor\/|render-framing|\/render\/[^/]+$|\/screening\/.*webp|thumb-/.test(path)) return 3;
    if (path.includes('/2d/') || path.includes('/screening/')) return 4;
    return 5;
  }
  async function load(items) {
    panel.started = true;
    panel.hidden = false;
    const failed = [];
    // Let a slow first visit show the stills while the four crystal clips
    // continue the same transfers. Never start a second set on entry.
    for (const item of items) {
      if (item.digest && item.url.includes('/assets/crystal-')) {
        pending.set(item.url,new Promise(resolve => { item.notify = resolve; }));
      }
    }
    panel.bindHero?.(path => pending.get(absolute(path)) || window.portfolioMedia(path));
    // Credit the browser's own page requests as they complete, without
    // starting a competing fetch or counting the same bytes twice.
    const images = items.filter(item => !item.digest);
    const waiting = new Map(images.map(item => [item.url,item]));
    const collect = entries => {
      for (const r of entries) {
        const item = waiting.get(r.name);
        if (item && r.decodedBodySize === item.size && (!r.responseStatus || r.responseStatus === 200 || r.responseStatus === 304)) {
          waiting.delete(r.name);
          update(item,item.size);
        }
      }
    };
    collect(performance.getEntriesByType('resource'));
    const observer = new PerformanceObserver(list => collect(list.getEntries()));
    observer.observe({entryTypes:['resource']});
    async function worker(queue, early) {
      while (queue.length) {
        const item = queue.shift();
        if (!item.digest && !waiting.delete(item.url)) continue;
        for (let attempt=0;attempt<2;attempt++) {
          try {
            await download(item,item === early && attempt === 0,attempt > 0);
            break;
          } catch {
            update(item,0);
            if (attempt || !navigator.onLine) {
              failed.push(item);
              break;
            }
          }
        }
        if (item.notify) {
          item.notify(media.get(item.url) || item.url);
          pending.delete(item.url);
        }
      }
    }
    const films = items.filter(item => item.digest);
    films.sort((a,b)=>a.rank-b.rank || a.size-b.size);
    const first = homeEntry && films[0]?.notify ? films[0] : null;
    const slow = /(^|-)2g|3g/.test(navigator.connection?.effectiveType || '');
    const mediaJobs = [worker(films,first)];
    if (!slow) mediaJobs.push(worker(films));
    await (panel.opening ? panel.ready : panel.entered);
    collect(observer.takeRecords());
    const imageJobs = Array.from({length:slow?1:3},()=>worker(images));
    await Promise.all([...imageJobs,...mediaJobs,panel.ready]);
    observer.disconnect();
    if (panel.pageError) {
      problem('页面资源不全',()=>location.reload());
      return;
    }
    if (failed.length) {
      draw();
      problem(failed.length+' 项未加载',()=>load(failed));
      return;
    }
    draw(true);
    state.textContent = panel.opening ? '视觉 & AI 设计展示' : panel.progressLabel+'就绪';
    if (panel.opening) await panel.entered;
    setTimeout(() => {
      panel.classList.add('fl-done');
      setTimeout(() => {
        panel.release();
        panel.hidden = true;
      },330);
    },170);
  }

  async function begin() {
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),16000);
    try {
      const map = document.querySelector('link[href^="preload-map.json"]');
      const response = await fetch(map.href,{signal:controller.signal});
      if (!response.ok) throw Error('Map unavailable');
      const rows = await response.json();
      const items = rows.filter(([path,,phone]) => panel.onDemand ? (desktop || phone) && baseAsset(path) :
        (desktop ? !path.startsWith('profile-') && !/^assets\/(?:mobile\/|manuals\/small-)/.test(path) :
          !/^assets\/(?:overview-natural-cleavage|profile-type-|splinter-|screening\/.*-2k\.webp$|(?:finale\/|crystal-).*\.mp4$)/.test(path))).map(([path,size,,digest]) =>
        ({url:absolute(path),size,digest,loaded:0,rank:priority(path)}));
      items.sort((a,b)=>a.rank-b.rank);
      total = items.reduce((sum,item)=>sum+item.size,0);
      if (!total) throw Error('No resources');
      state.textContent = panel.classList.contains('fl-small') ? panel.backgroundLabel : panel.progressLabel+'加载中';
      draw();
      await load(items);
    } catch {
      problem('加载中断',()=>location.reload());
    } finally {
      clearTimeout(timeout);
    }
  }
  begin();
})();
