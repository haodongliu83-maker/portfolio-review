// One queue for the first visible artwork of each phone chapter. Native
// consumers keep their URLs and own all playback, retries and GPU resources.
(() => {
  const panel=document.getElementById('folio-load');
  const link=document.getElementById('phone-profile');
  if (!handheldView.matches || !panel?.onDemand || !link ||
      (location.hash && location.hash!=='#home') || navigator.connection?.saveData) return;
  const connection=navigator.connection;
  const economical=()=>connection?.saveData || /2g/.test(connection?.effectiveType||'');
  const held=panel.stills ||= new Map();
  const jobs=[
    [2,'assets/2d/portal-ring-domestic.webp'],
    [2,'assets/2d/portal-ring-crossborder.webp'],
    [6,'phone-cartons-v1.webp'],
    [5,'assets/manuals/S716-front.webp'],
    [7,'assets/finale/arrival-v2.webp'],
    ...[1,2,3,4].map(i=>[3,'assets/render/view-0'+i+'-thumb.webp?v=arm-studio1']),
    [7,'sivan-wechat-v1.png'],[7,'sivan-qq-v1.png']
  ];
  const watch=new AbortController();
  const {signal}=watch;
  let film=false, portals=false, studio=false, screening=false, queued=0, loading=0, timer=0;
  function schedule() {
    if (queued || !jobs.length || document.hidden || signal.aborted) return;
    queued=requestAnimationFrame(pump);
  }
  function pump() {
    queued=0;
    if (!handheldView.matches || document.hidden || navigator.onLine===false || economical() || phoneDialogOpen()) return;
    const chapter=Math.round(scrollY/Math.max(1,innerHeight));
    // Fast connections can fill the three-second opening. On slow ones
    // protect four original film heads, then the two gates on a fast flick.
    const spare=panel.preparing && performance.now()<1800 && link.facets?.naturalWidth && link.art?.naturalWidth;
    if (chapter<1 && !film && !spare) return;
    if (chapter>0 && chapter<=2 && !portals) return;
    // A late notification from the previous chapter must not starve
    // the current one. Scrolling on always bypasses its readiness gate.
    if (chapter===3 && !studio) return;
    if (chapter===4 && !screening) return;
    const parallel=spare || (film && performance.now()<3000) ? 2 : 1;
    while (loading<parallel && jobs.length) {
      // Favour the next chapter during continuous reading, retaining the
      // natural order while at the cover. Never fetch a movie or GLB here.
      let i=chapter>0 ? jobs.findIndex(([at])=>at===chapter+1) : 0;
      if (i<0) i=jobs.findIndex(([at])=>at>chapter);
      if (i<0) return;
      if (chapter===2 && !studio && jobs[i][0]>3) return;
      const [at,path]=jobs.splice(i,1)[0];
      if ((at===2 && portals) || held.has(path)) continue;
      const image=new Image();
      image.decoding='async';
      image.fetchPriority='low';
      held.set(path,image);
      loading++;
      image.onload=image.onerror=()=>{
        image.onload=image.onerror=null;
        if (!image.naturalWidth) held.delete(path);
        loading--;
        schedule();
      };
      image.src=path;
    }
    if (!jobs.length) {clearTimeout(timer);watch.abort()}
  }
  window.addEventListener('portfolio:film',()=>{film=true;schedule()},{once:true,signal});
  window.addEventListener('portfolio:portals-ready',()=>{portals=true;schedule()},{once:true,signal});
  window.addEventListener('portfolio:studio-ready',()=>{studio=true;schedule()},{once:true,signal});
  window.addEventListener('portfolio:screening-ready',()=>{screening=true;schedule()},{once:true,signal});
  window.addEventListener('portfolio:prepare',schedule,{once:true,signal});
  panel.warmPrints?.();
  if (panel.warmPrints) {
    document.addEventListener('visibilitychange',panel.warmPrints,{signal});
    window.addEventListener('online',panel.warmPrints,{signal});
  }
  link.facets?.addEventListener('load',schedule,{once:true,signal});
  window.addEventListener('online',schedule,{signal});
  window.addEventListener('pageshow',schedule,{signal});
  document.addEventListener('visibilitychange',schedule,{signal});
  window.addEventListener('scroll',()=>{
    clearTimeout(timer);
    timer=setTimeout(schedule,180);
  },{passive:true,signal});
})();
