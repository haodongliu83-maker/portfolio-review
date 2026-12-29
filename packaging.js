// Mobile packaging gallery. The PDF coordinates below are millimetres.
whenChapterNear(document.getElementById('packaging'), () => {
  const root = document.getElementById('packaging');
  const reader = document.getElementById('packaging-reader');
  const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
  const $ = (s) => root.querySelector(s) || reader.querySelector(s);
  const all = (s) => [...root.querySelectorAll(s), ...reader.querySelectorAll(s)];
  // prettier-ignore
  const diagrams = [
  [{"origin":[578.4709,373.7549],"CUT":[[[2.8,-232.5],[1.6,-155.775],[0.8,0],[0,0],[-32,14.175],[-32,390.825],[0,405],[0.8,405],[1.6,560.775],[2.8,637.5],[517.2,637.5],[518.4,560.775],[519.2,405],[520,405],[520.8,405],[521.6,560.775],[522.8,637.5],[982.2,637.5],[983.4,560.775],[984.2,405],[985,405],[985.8,405],[986.6,560.775],[987.8,637.5],[1502.2,637.5],[1503.4,560.775],[1504.2,405],[1505,405],[1505.8,405],[1506.6,560.775],[1507.8,637.5],[1967.2,637.5],[1968.4,560.775],[1969.2,405],[1970,405],[1970,0],[1969.2,0],[1968.4,-155.775],[1967.2,-232.5],[1507.8,-232.5],[1506.6,-155.775],[1505.8,0],[1505,0],[1504.2,0],[1503.4,-155.775],[1502.2,-232.5],[987.8,-232.5],[986.6,-155.775],[985.8,0],[985,0],[984.2,0],[983.4,-155.775],[982.2,-232.5],[522.8,-232.5],[521.6,-155.775],[520.8,0],[520,0],[519.2,0],[518.4,-155.775],[517.2,-232.5],[2.8,-232.5]]],"CREASE":[[[0.8,0],[519.2,0]],[[0.8,405],[519.2,405]],[[520,0],[520,405]],[[520.8,0],[984.2,0]],[[520.8,405],[984.2,405]],[[985,0],[985,405]],[[985.8,0],[1504.2,0]],[[985.8,405],[1504.2,405]],[[1505,0],[1505,405]],[[1505.8,0],[1969.2,0]],[[1505.8,405],[1969.2,405]],[[0,0],[0,405]]],"box":[-32,-232.5,2002,870]}],
  [{"origin":[401.7231,340.845],"CUT":[[[0,-75],[0,0],[-75,0],[-78,0],[-151,0],[-151,34.8],[-155,35.8],[-155,50.475],[-151,51.475],[-151,104.4],[-155,105.4],[-155,120.075],[-151,121.075],[-151,145],[-78,145],[-75,145],[0,145],[0,147],[-45,152],[-47.25,197.5],[0,218],[0,220],[280,220],[280,218],[327.25,197.5],[325,152],[280,147],[280,145],[355,145],[358,145],[431,145],[431,121.075],[435,120.075],[435,105.4],[431,104.4],[431,51.475],[435,50.475],[435,35.8],[431,34.8],[431,0],[358,0],[355,0],[280,0],[280,-75],[280,-78],[331,-87],[331,-208],[320.8,-216],[280,-218],[280,-220],[279.2,-262.21],[267.4,-283],[12.6,-283],[0.8,-262.21],[0,-220],[0,-218],[-40.8,-216],[-51,-208],[-51,-87],[0,-78],[0,-75]],[[2,34.2],[2,52.075]],[[2,103.8],[2,121.675]],[[278,34.2],[278,52.075]],[[278,103.8],[278,121.675]]],"CREASE":[[[0,0],[280,0]],[[0,-75],[280,-75]],[[0,-220],[280,-220]],[[0,145],[280,145]],[[0,147],[0,218]],[[0,-218],[0,-78]],[[0,0],[0,145]],[[-75,0],[-75,145]],[[-78,0],[-78,145]],[[280,147],[280,218]],[[280,-218],[280,-78]],[[280,0],[280,145]],[[355,0],[355,145]],[[358,0],[358,145]]],"box":[-155,-283,590,503]}],
  [{"origin":[713.7555,804.9103],"CUT":[[[0,0],[-125,0],[-125,432],[0,432],[0,433],[-75,438],[-75,551],[0,556],[0,557],[517,557],[517,556],[592,551],[592,438],[517,433],[517,432],[642,432],[642,0],[517,0],[517,-1],[592,-6],[592,-119],[517,-124],[517,-125],[0,-125],[0,-124],[-75,-119],[-75,-6],[0,-1],[0,0]]],"CREASE":[[[0,0],[517,0]],[[0,-124],[0,-1]],[[517,-124],[517,-1]],[[0,432],[517,432]],[[0,433],[0,556]],[[517,433],[517,556]],[[0,0],[0,432]],[[517,0],[517,432]]],"box":[-125,-125,767,682]},{"origin":[1840.666,534.725],"CUT":[[[0,0],[-395,0],[-395,425],[0,425],[0,426],[-93.5,431],[-93.5,814],[0,819],[0,820],[510,820],[510,819],[603.5,814],[603.5,431],[510,426],[510,425],[905,425],[905,0],[510,0],[510,-1],[603.5,-6],[603.5,-389],[510,-394],[510,-395],[0,-395],[0,-394],[-93.5,-389],[-93.5,-6],[0,-1],[0,0]]],"CREASE":[[[0,0],[510,0]],[[0,-394],[0,-1]],[[510,-394],[510,-1]],[[0,425],[510,425]],[[0,426],[0,819]],[[510,426],[510,819]],[[0,0],[0,425]],[[510,0],[510,425]]],"box":[-395,-395,1300,1215]}],
  // Match the S716 sleeve opening to the drawer's thumb recess.
  [{"origin":[234.8309,296.1364],"CUT":[[[0,0],[168,0],[238,0],[406,0],[476,0],[476,118],[406,118],[238,118],[168,118],[95.48,118],[95.46194,117.35631],[95.40782,116.71465],[95.3178,116.07703],[95.19217,115.44546],[95.03133,114.82193],[94.83578,114.2084],[94.60614,113.60679],[94.34312,113.01901],[94.04756,112.44691],[93.72039,111.89227],[93.36264,111.35685],[92.97543,110.84234],[92.55997,110.35034],[92.11759,109.88241],[91.64966,109.44003],[91.15766,109.02457],[90.64315,108.63736],[90.10773,108.27961],[89.55309,107.95244],[88.98099,107.65688],[88.39321,107.39386],[87.7916,107.16422],[87.17807,106.96867],[86.55454,106.80783],[85.92297,106.6822],[85.28535,106.59218],[84.64369,106.53806],[84,106.52],[83.35631,106.53806],[82.71465,106.59218],[82.07703,106.6822],[81.44546,106.80783],[80.82193,106.96867],[80.2084,107.16422],[79.60679,107.39386],[79.01901,107.65688],[78.44691,107.95244],[77.89227,108.27961],[77.35685,108.63736],[76.84234,109.02457],[76.35034,109.44003],[75.88241,109.88241],[75.44003,110.35034],[75.02457,110.84234],[74.63736,111.35685],[74.27961,111.89227],[73.95244,112.44691],[73.65688,113.01901],[73.39386,113.60679],[73.16422,114.2084],[72.96867,114.82193],[72.80783,115.44546],[72.6822,116.07703],[72.59218,116.71465],[72.53806,117.35631],[72.52,118],[0,118],[-15,115],[-15,3],[0,0]]],"CREASE":[[[168,0],[168,118]],[[238,0],[238,118]],[[406,0],[406,118]],[[0,0],[0,118]]],"box":[-15,0,491,118]},{"origin":[795.1829,173.8122],"CUT":[[[0,0],[-66,0],[-66,116],[0,116],[0,117],[-25.52,122],[-25.52,176],[0,181],[0,182],[164,182],[164,181],[189.52,176],[189.52,122],[164,117],[164,116],[230,116],[230,0],[164,0],[164,-1],[189.52,-6],[189.52,-60],[164,-65],[164,-66],[93.48,-66],[93.46194,-65.35631],[93.40782,-64.71465],[93.3178,-64.07703],[93.19217,-63.44546],[93.03133,-62.82193],[92.83578,-62.2084],[92.60614,-61.60679],[92.34312,-61.01901],[92.04756,-60.44691],[91.72039,-59.89227],[91.36264,-59.35685],[90.97543,-58.84234],[90.55997,-58.35034],[90.11759,-57.88241],[89.64966,-57.44003],[89.15766,-57.02457],[88.64315,-56.63736],[88.10773,-56.27961],[87.55309,-55.95244],[86.98099,-55.65688],[86.39321,-55.39386],[85.7916,-55.16422],[85.17807,-54.96867],[84.55454,-54.80783],[83.92297,-54.6822],[83.28535,-54.59218],[82.64369,-54.53806],[82,-54.52],[81.35631,-54.53806],[80.71465,-54.59218],[80.07703,-54.6822],[79.44546,-54.80783],[78.82193,-54.96867],[78.2084,-55.16422],[77.60679,-55.39386],[77.01901,-55.65688],[76.44691,-55.95244],[75.89227,-56.27961],[75.35685,-56.63736],[74.84234,-57.02457],[74.35034,-57.44003],[73.88241,-57.88241],[73.44003,-58.35034],[73.02457,-58.84234],[72.63736,-59.35685],[72.27961,-59.89227],[71.95244,-60.44691],[71.65688,-61.01901],[71.39386,-61.60679],[71.16422,-62.2084],[70.96867,-62.82193],[70.80783,-63.44546],[70.6822,-64.07703],[70.59218,-64.71465],[70.53806,-65.35631],[70.52,-66],[0,-66],[0,-65],[-25.52,-60],[-25.52,-6],[0,-1],[0,0]]],"CREASE":[[[0,0],[164,0]],[[0,-65],[0,-1]],[[164,-65],[164,-1]],[[0,116],[164,116]],[[0,117],[0,181]],[[164,117],[164,181]],[[0,0],[0,116]],[[164,0],[164,116]]],"box":[-66,-66,296,248]}],
  [{"origin":[166.9658,37.08754],"CUT":[[[-48.84879,45.59565],[-42,46.39565],[-42,47.232],[0,47.232],[0,48],[0,48.672],[-14.1504,49.472],[-21.12,52.896],[-21.12,85.104],[-14.1504,88.528],[0,89.328],[0,90],[0,138],[0,138.672],[-14.1504,139.472],[-21.12,142.896],[-21.12,175.104],[-14.1504,178.528],[0,179.328],[0,180],[196,180],[196,179.328],[210.1504,178.528],[217.12,175.104],[217.12,142.896],[210.1504,139.472],[196,138.672],[196,138],[196,137.232],[238,137.232],[238,136.3956],[244.8488,135.5956],[248.2221,133.3956],[248.2221,94.60435],[244.8488,92.40435],[238,91.60435],[238,90.768],[196,90.768],[196,90],[196,89.328],[210.1504,88.528],[217.12,85.104],[217.12,52.896],[210.1504,49.472],[196,48.672],[196,48],[196,0],[189.14,-12.18],[6.86,-12.18],[0,0],[0,0.768],[-42,0.768],[-42,1.604352],[-48.84879,2.404352],[-52.22208,4.604352],[-52.22208,43.39565],[-48.84879,45.59565]],[[-42,1.604352],[-39.7,1.604352]],[[-42,46.39565],[-39.7,46.39565]],[[238,91.60435],[235.7,91.60435]],[[238,136.3956],[235.7,136.3956]]],"CREASE":[[[0,0.768],[0,47.232]],[[-42,1.604352],[-42,46.39565]],[[0,48],[196,48]],[[0,48.672],[0,89.328]],[[196,48.672],[196,89.328]],[[0,90],[196,90]],[[196,90.768],[196,137.232]],[[238,91.60435],[238,136.3956]],[[0,138],[196,138]],[[0,138.672],[0,179.328]],[[196,138.672],[196,179.328]],[[0,0],[196,0]]],"box":[-52.22208,-12.18,300.44418,192.18]}],
  // Mitred turn-ins clear the four square cover corners at full closure.
  [{"origin":[395.3271,426.7252],"CUT":[[[0,0],[17,-17],[782,-17],[799,0],[816,17],[816,252],[799,269],[782,286],[17,286],[0,269],[-17,252],[-17,17],[0,0]]],"CREASE":[[[0,0],[0,269]],[[343,0],[343,269]],[[350,0],[350,269]],[[449,0],[449,269]],[[456,0],[456,269]],[[799,0],[799,269]],[[0,0],[799,0]],[[0,269],[799,269]]],"box":[-17,-17,833,303]},{"origin":[1336.331,267.9468],"CUT":[[[0,0],[-92,0],[-92,262],[0,262],[0,263],[-55.2,268],[-55.2,348],[0,353],[0,354],[336,354],[336,353],[391.2,348],[391.2,268],[336,263],[336,262],[428,262],[428,0],[336,0],[336,-1],[391.2,-6],[391.2,-86],[336,-91],[336,-92],[0,-92],[0,-91],[-55.2,-86],[-55.2,-6],[0,-1],[0,0]]],"CREASE":[[[0,0],[336,0]],[[0,-91],[0,-1]],[[336,-91],[336,-1]],[[0,262],[336,262]],[[0,263],[0,353]],[[336,263],[336,353]],[[0,0],[0,262]],[[336,0],[336,262]]],"box":[-92,-92,520,446]}]
]
  const add = (parent, cl, tag = 'div') => {
    const n = document.createElement(tag);
    n.className = cl;
    parent.appendChild(n);
    return n;
  };
  const data = [
    {
      id: 4,
      name: '便携剃须刀',
      brand: 'PHILIPS',
      code: 'S716',
      type: '滑套抽屉盒',
      size: [168, 118, 70],
      angle: [-52, -19],
      finish: '深色卡纸 · 烫银与局部 UV',
      tint: '#a038637c',
    },
    {
      id: 6,
      name: 'AI 刷护礼盒',
      brand: 'usmile',
      code: 'AI-CARE',
      type: '书型翻盖礼盒',
      size: [346.5, 269, 106],
      angle: [-49, -19],
      finish: '珠光裱纸 · 镭射银箔',
      tint: '#7378e488',
    },
    {
      id: 5,
      name: '雪涧橙花牙膏',
      brand: 'usmile',
      code: 'NEROLI',
      type: '两端反向插舌盒',
      size: [196, 48, 42],
      angle: [-23, -19],
      finish: '象牙白卡 · 烫金与压凸',
      tint: '#ae6e396e',
    },
    {
      id: 2,
      name: '工业内窥镜',
      brand: 'G40M-A',
      code: 'G40M-A',
      type: '双侧墙翻盖锁扣盒',
      size: [280, 145, 75],
      angle: [-53, -15],
      finish: '雾银烫印 · 镜头局部 UV',
      tint: '#34689688',
    },
    {
      id: 1,
      name: '双仓空气炸锅',
      brand: 'PHILIPS',
      code: 'NA555',
      type: '对口开槽箱',
      size: [520, 465, 405],
      angle: [-18, -23],
      finish: '裱印瓦楞 · 哑膜与亮油',
      tint: '#34878f8c',
    },
    {
      id: 3,
      name: '户外储能电源',
      brand: 'FOSSiBOT',
      code: 'F2400',
      type: '双片天地套合箱',
      size: [517, 432, 400],
      angle: [-24, -26],
      finish: '裱印瓦楞 · 金属专色',
      tint: '#368e726e',
    },
  ];
  const stage = $('#pkg-stage'),
    rotor = $('#pkg-rotor'),
    dialog = reader,
    desk = $('#pkg-desk');
  let sheet = $('#pkg-sheet');
  let index = 0,
    pitch,
    yaw,
    moved = false,
    gesture = null,
    cycle = 0;
  // WebViews sometimes swallow a tap after a swipe. Act at touch-up,
  // then consume only the matching compatibility click. Opening the
  // proof can retarget it to the sheet that has just appeared underneath.
  let handled=-Infinity;
  for (const panel of [root,reader]) {
    panel.addEventListener('pointerdown',()=>{handled=-Infinity},true);
    panel.addEventListener('click',e=>{
      if ((e.detail || e.pointerType==='touch') && performance.now()-handled<650) {
        handled=-Infinity;
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },true);
  }
  function onTap(button,act){
    let start;
    button.onpointerdown=e=>{
      start=e.isPrimary && e.pointerType==='touch' ? [e.clientX,e.clientY] : null;
    };
    button.onpointercancel=()=>{start=null};
    button.onpointerup=e=>{
      if(start && e.isPrimary && Math.hypot(e.clientX-start[0],e.clientY-start[1])<9){
        handled=performance.now();
        act();
      }
      start=null;
    };
    button.onclick=act;
  }
  function makeChoices() {
    if ($('#pkg-works').childElementCount) return;
    data.forEach((w, i) => {
      const b = add($('#pkg-works'), 'choice', 'button');
      const thumb = add(b, 'thumb');
      thumb.setAttribute('aria-hidden', 'true');
      b.setAttribute('aria-label', w.name+' · '+w.code);
      const label=add(b,'','b');
      label.textContent=w.name;
      add(label,'','small').textContent=w.code;
      onTap(b, () => { if (mounted) choose(i); else mount(i); });
    });
  }
  // 3 × 2 lossless export of the six original 292 × 216 mini renders.
  // Decode once while reading the book. Keep the live press as an offline
  // fallback and retain the canvases used in the dimension viewer.
  let buildingThumbs=false, proofSheet;
  async function loadProofs() {
    try {
      const img=await pressPhoto('phone-cartons-v1.webp');
      if (img.naturalWidth===876 && img.naturalHeight===432) return img;
    } catch { /* Use the same meshes and inks locally. */ }
  }
  async function thumbs() {
    if (buildingThumbs) return;
    buildingThumbs=true;
    try {
      await drawThumbnails();
    } finally {buildingThumbs=false}
  }
  async function drawThumbnails() {
    const slots = all('.thumb');
    if (slots.every(el=>el.childElementCount)) return;
    const sheet=handheldView.matches && await (proofSheet ||= loadProofs());
    for (const [i,el] of slots.entries()) {
      if (el.childElementCount) continue;
      if (sheet) {
        // Populate pairs behind the book, never delay a visible strip.
        if (!onScreen && i%2===0) await new Promise(requestAnimationFrame);
        const stamp=document.createElement('canvas');
        stamp.width=292;
        stamp.height=216;
        stamp.getContext('2d').drawImage(sheet,(i%3)*292,Math.floor(i/3)*216,292,216,0,0,292,216);
        el.append(stamp);
        if (i===wanted) showProof(i);
        const target=proofStrip?.children[i]?.querySelector('canvas');
        if (target) copyThumb(stamp,target);
        continue;
      }
      const w=data[i], id=w.id-1;
      if (handheldView.matches) {
        if (!onScreen && !dialog.open) return;
        while (onScreen && (movingOnPhone(performance.now()) || pending || gesture || rafId || resetId || coast)) await new Promise(requestAnimationFrame);
        if (!onScreen && !dialog.open) return;
      }
      const mini=await makeSurface(el,w);
      const atlas=await packagePress(w,diagrams[id],regions[id],472,true);
      mini.upload(atlas);
      makeRig(w,mini,true)(0);
      if (i===wanted) showProof(i);
      const target=proofStrip?.children[i]?.querySelector('canvas');
      if (target) copyThumb(el.querySelector('canvas'),target);
      await new Promise(requestAnimationFrame);
    }
    proofSheet=null;
  }
  let surface, surfaceReady, pending = false, wanted = 0, turnId = 0, resetId = 0;
  let deferredSelection = false;
  const product = $('#pkg-product');
  const retry = add(product, 'retry', 'button');
  // Paint the chosen proof while the ink, foil and folding rig are built.
  // Once a live carton exists keep it on stage during later changes.
  let openingProof, firstPose;
  function showProof(i) {
    if (rig || !handheldView.matches) return;
    // Export of the real phone rig in its entrance pose, before the first
    // 16-degree turn. A late S716 must never cover a new selection.
    if (!i && !firstPose) {
      const path='phone-s716-pose-v1.webp';
      firstPose=document.getElementById('folio-load')?.stills?.get(path) || new Image();
      firstPose.addEventListener('load',()=>{if (!wanted) showProof(0)},{once:true});
      if (!firstPose.src) firstPose.src=path;
    }
    const src=!i && firstPose.complete && firstPose.naturalWidth
      ? firstPose : $('#pkg-works').children[i]?.querySelector('canvas');
    if (openingProof) openingProof.hidden=!src;
    if (!src) return;
    if (!openingProof) {
      openingProof=add(stage,'carton-proof','canvas');
      openingProof.setAttribute('aria-hidden','true');
    }
    openingProof.width=src.naturalWidth||src.width;
    openingProof.height=src.naturalHeight||src.height;
    openingProof.getContext('2d').drawImage(src,0,0);
  }
  retry.type = 'button';
  retry.textContent = '包装加载失败，点击重试';
  retry.hidden = true;
  retry.onclick = () => choose(wanted, true);
  function ready() {
    const value = pending || rafId || resetId || !rig ? 'wait' : 'yes';
    if (root.dataset.ready!==value) root.dataset.ready=value;
  }
  function turn() {
    if (rig) rig(progress);
  }
  function stopReset() {
    cancelAnimationFrame(resetId);
    resetId = 0;
    ready();
  }
  const shortAngle = a => ((a % 360 + 540) % 360) - 180;
  function reset() {
    if (!rig || progress || endpoint || pending || gesture) return;
    stopReset();
    stopCoast();
    const fromQ=orbit;
    const [p, y] = data[index].angle;
    const dp = pitch - p, dy = shortAngle(yaw - y), start = performance.now();
    function settle(now) {
      const t = reducedMotion.matches || (handheldView.matches && !onScreen) ? 1 : flow(now - start, 0, 480);
      orbit=portion(fromQ,1-t);
      pitch = p + dp * (1 - t);
      yaw = y + dy * (1 - t);
      turn();
      resetId = t < 1 ? requestAnimationFrame(settle) : 0;
      ready();
    }
    settle(start);
  }
  let changeEffects = [];
  function paintWork(i, atlas, prepared) {
    const work = data[i];
    const switching = rig && i !== index;
    endTurn();
    stopReset();
    cancelAnimationFrame(rafId);
    rafId = foldSpeed = 0;
    index = i;
    progress = endpoint;
    returnPose = null;
    orbit=originQ;
    [pitch, yaw] = work.angle;
    product.classList.remove('working');
    labelMode();
    surface.upload(atlas);
    rig = prepared || makeRig(work);
    turn();
    root.dataset.current = work.code;
    if (openingProof) {
      const proof=openingProof;
      openingProof=null;
      setTimeout(()=>proof.remove(),290);
    }
    if (!handheldView.matches || labelled!==i) showCartonLabels(i);
    changeEffects.forEach(effect => effect.cancel());
    if (switching && handheldView.matches && onScreen && !dialog.open && !reducedMotion.matches) {
      changeEffects = [rotor, $('.caption'), $('.carton-index')].map(part => part.animate([
        { opacity: .48, transform: 'translateY(7px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 240, easing: 'cubic-bezier(.2,.74,.3,1)' }));
    }
    warmNeighbours(i);
  }
  let labelled;
  function showCartonLabels(i) {
    labelled=i;
    const work = data[i];
    $('.pool').style.color = work.tint;
    all('.choice').forEach((b, j) => b.setAttribute('aria-current', String(i === j)));
    const rail = $('#pkg-works');
    rail.style.setProperty('--selection',i);
    // The initial selection is already flush left. Don't force a layout
    // of the six choices before their first paint.
    if ((mounted || i) && rail.scrollWidth > rail.clientWidth) {
      const tab = rail.children[i];
      rail.scrollTo({left:tab.offsetLeft - (rail.clientWidth - tab.offsetWidth)/2, behavior:reducedMotion.matches ? 'instant' : 'smooth'});
    }
    $('#pkg-num').textContent = String(i + 1).padStart(2, '0');
    $('#pkg-structure').textContent = work.type;
    $('#pkg-brand').textContent = work.code;
    $('#pkg-name').textContent =
      (work.brand === 'PHILIPS' ? '飞利浦' : work.brand === 'usmile' ? '笑容加' : '') + work.name;
  }
  // Park the first carton in its opening pose while the adjacent chapter
  // is at rest. Its entrance follows the actual crossing, in either direction.
  let preparedEntrance=false;
  function enterCarton() {
    if (!preparedEntrance || !visible) return;
    preparedEntrance=false;
    if (!gesture && !progress && !endpoint && !pending) reset();
  }
  async function choose(i, force = false) {
    preparedEntrance=false;
    i = wrap(i);
    if (!force && wanted === i && (pending || (i === index && rig))) return;
    endTurn();
    wanted = i;
    const token = ++cycle;
    // While reading a proof there is no need to fetch a second print,
    // compile its folding rig or upload textures beneath the dialog.
    if (dialog.open && handheldView.matches) {
      deferredSelection = true;
      showSheet(i);
      return;
    }
    retry.hidden = true;
    if (!rig && handheldView.matches) {
      if (labelled!==i) showCartonLabels(i);
      showProof(i);
    }
    pending = !rig || index !== i;
    ready();
    if (dialog.open) showSheet(i);
    if (!pending) {
      warmNeighbours(i);
      return;
    }
    let atlas, prepared;
    try {
      [atlas] = await Promise.all([preparePrint(i), ensureSurface()]);
      if (!rig && handheldView.matches) {
        // Only an empty surface can be staged. Keep the previous carton
        // completely intact on subsequent changes, even on a rapid reversal.
        for (let step=0; step<3; step++) {
          await quietFrame();
          if (token !== cycle) return;
          if (!step) prepared=makeRig(data[i]);
          else if (!surface.prime(atlas,step-1)) break;
        }
        await quietFrame();
      } else if (movingOnPhone(performance.now())) await quietFrame();
    } catch {
      if (token !== cycle) return;
      pending = false;
      retry.hidden = false;
      ready();
      return;
    }
    if (token !== cycle) return;
    // Commit the picture, label, dimensions and plan together. The previous
    // frame stays visible for the entire download, including slow connections.
    const reveal = !rig && handheldView.matches && !dialog.open && !reducedMotion.matches;
    const earlyUnfold=reveal && endpoint && visible;
    if (earlyUnfold) endpoint=0;
    paintWork(i, atlas, prepared);
    pending = false;
    if (earlyUnfold) unfold();
    else if (reveal && !progress && !gesture) {
      yaw -= 16;
      if (visible) {
        rotor.animate([{opacity:0},{opacity:1}],{duration:220,easing:'ease-out'});
        reset();
      } else {
        preparedEntrance=true;
        turn();
      }
    }
    ready();
  }
  const message = $('#pkg-message');
  const zoomButton = $('#pkg-zoom');
  let request = 0, pan = null, didPan = false, sheetSwipe, lastSwipe = -Infinity;
  function setSheetWidth(width) {
    const fit = Math.min(desk.clientWidth, desk.clientHeight * sheet.width / sheet.height);
    const big = width > fit * 1.01;
    desk.classList.toggle('zoom',big);
    sheet.style.width = big ? Math.min(width, Math.max(2400,fit*4))+'px' : '';
    zoomButton.textContent = big ? '适合屏幕' : '放大查看';
    zoomButton.setAttribute('aria-pressed', String(big));
    return big;
  }
  bindArtPinch(desk, origin=>{
    sheetSwipe = null;
    endPan();
    didPan=true;
    // Proof sheets are canvases, with a width but no image.naturalWidth.
    const art=sheet, frame=desk.getBoundingClientRect(), initial=art.getBoundingClientRect();
    if (art.hidden || !initial.width || !initial.height) return;
    const x=(origin.x-initial.left)/initial.width, y=(origin.y-initial.top)/initial.height;
    return (factor,now)=>{
      if (sheet!==art) return;
      setSheetWidth(initial.width*factor);
      desk.scrollTo(x*art.clientWidth-now.x+frame.left,y*art.clientHeight-now.y+frame.top);
    };
  });
  function zoom(ev) {
    if (sheet.hidden || !sheet.width) return;
    const start = sheet.getBoundingClientRect(),
      rx = ev ? (ev.clientX - start.left) / start.width : 0.5,
      ry = ev ? (ev.clientY - start.top) / start.height : 0.5;
    const width = handheldView.matches ? start.width * 2.4 : Math.max(2400,desk.clientWidth * 1.9);
    const big = setSheetWidth(desk.classList.contains('zoom') ? 0 : width);
    desk.scrollTo(
      big ? rx * sheet.clientWidth - desk.clientWidth / 2 : 0,
      big ? ry * sheet.clientHeight - desk.clientHeight / 2 : 0
    );
  }
  function endPan() {
    if (pan && sheet.hasPointerCapture(pan.id)) sheet.releasePointerCapture(pan.id);
    pan = null;
    desk.classList.remove('panning');
  }
  desk.onpointerdown = (e) => {
    if (handheldView.matches && e.pointerType === 'touch' && e.isPrimary &&
        !sheet.hidden && !desk.classList.contains('zoom')) {
      sheetSwipe = {x:e.clientX,y:e.clientY,id:e.pointerId};
    } else sheetSwipe = null;
    if (e.target !== sheet) return;
    if (!e.isPrimary || e.button !== 0) return;
    didPan = false;
    if (!desk.classList.contains('zoom')) return;
    sheet.setPointerCapture(e.pointerId);
    pan = { id: e.pointerId, x: e.clientX, y: e.clientY, left: desk.scrollLeft, top: desk.scrollTop };
  };
  desk.onpointermove = (e) => {
    if (pan?.id !== e.pointerId) return;
    const dx = pan.x - e.clientX, dy = pan.y - e.clientY;
    if (!didPan && Math.hypot(dx, dy) < 4) return;
    didPan = true;
    desk.classList.add('panning');
    desk.scrollTo(pan.left + dx, pan.top + dy);
  };
  desk.onlostpointercapture = endPan;
  desk.onpointerup = (e) => {
    endPan();
    if (sheetSwipe?.id !== e.pointerId) return;
    const dx=e.clientX-sheetSwipe.x, dy=e.clientY-sheetSwipe.y;
    sheetSwipe=null;
    if (Math.hypot(dx,dy)>9) {
      didPan=true;
      lastSwipe=performance.now();
    }
    if (Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)*1.35) choose(wanted-Math.sign(dx));
  };
  desk.onpointercancel = () => { sheetSwipe=null; endPan(); };
  // Use the same six rendered thumbnails in the proof reader.
  let proofStrip;
  function copyThumb(source,thumb) {
    if (!source) return;
    thumb.width=source.width;thumb.height=source.height;
    thumb.getContext('2d').drawImage(source,0,0);
  }
  function syncProofStrip(i) {
    if (!handheldView.matches) return;
    if (!proofStrip) {
      proofStrip = document.createElement('div');
      proofStrip.className = 'proof-strip';
      for (const [n,choice] of [...$('#pkg-works').children].entries()) {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label',choice.getAttribute('aria-label'));
        const thumb = document.createElement('canvas');
        const source=choice.querySelector('canvas');
        copyThumb(source,thumb);
        button.append(thumb);
        onTap(button, () => { if (n !== wanted) choose(n); });
        proofStrip.append(button);
      }
      desk.after(proofStrip);
    }
    [...proofStrip.children].forEach((b,n) => b.setAttribute('aria-pressed',String(n===i)));
  }
  // A loupe view uses precisely the printed faces from the folding rig,
  // with the actual tooling paths on a separate overlay (never baked into print).
  function makeProof(w,atlas) {
    const canvas=document.createElement('canvas');
    canvas.width=3000; canvas.height=1700;
    const c=canvas.getContext('2d'), navy='#14223b', red='#d73e52', blue='#0867a3';
    const region=regions[w.id-1];
    const parts=diagrams[w.id-1];
    const s=Math.min(2670/region.width,1180/region.height);
    const l=1470-region.width*s/2, t=854-region.height*s/2;
    const text=(str,x,y,px,color=navy,bold=500,align='left')=>{
      c.font=bold+' '+px+'px Arial, "Microsoft YaHei", sans-serif';
      c.fillStyle=color; c.textAlign=align; c.fillText(str,x,y);
    };
    function line(x,y,a,b,color=navy,weight=2) {
      c.strokeStyle=color; c.lineWidth=weight; c.beginPath(); c.moveTo(x,y);c.lineTo(a,b);c.stroke();
    }
    c.fillStyle='#f6f6f3';c.fillRect(0,0,3000,1700);
    text(w.name+'   /   '+w.code,88,120,61,navy,700);
    text(w.type+'     '+w.size.join(' × ')+' mm',2912,118,45,navy,600,'right');
    line(88,172,2912,172); line(88,1540,2912,1540);
    for(let y=216;y<1528;y+=40) for(let x=92;x<2920;x+=40) {
      c.fillStyle='#18264120';c.fillRect(x,y,2,2);
    }
    c.drawImage(atlas,l,t,region.width*s,region.height*s);
    function dimension(x,y,len,value,angle) {
      c.save();c.translate(x,y);c.rotate(angle);
      line(0,-12,0,13);line(len,-12,len,13);line(0,0,len,0);
      const n=String(+value.toFixed(2)), width=n.length*20+31;
      c.fillStyle='#f6f6f3';c.fillRect((len-width)/2,-19,width,40);
      text(n,len/2,11,32,navy,600,'center');c.restore();
    }
    parts.forEach(({origin:[x,y],box:[a,b,width,height],CUT,CREASE},i)=>{
      const dx=l+(x-region.left)*s, dy=t+(y-region.top)*s;
      for(const [set,color,dashes] of [[CUT,red,[]],[CREASE,blue,[12,7]]]) {
        c.beginPath();
        for(const path of set) path.forEach(([u,v],j)=>{
          if (!j) c.moveTo(dx+u*s,dy+v*s); else c.lineTo(dx+u*s,dy+v*s);
        });
        c.setLineDash(dashes);
        c.strokeStyle='#fff8';c.lineWidth=4;c.stroke();
        c.strokeStyle=color;c.lineWidth=2;c.stroke();c.setLineDash([]);
      }
      const top=dy+b*s, left=dx+a*s;
      dimension(left,i?top+height*s+37:top-37,width*s,width,0);
      dimension(left+width*s+39,top+height*s,height*s,height,-Math.PI/2);
    });
    line(92,1620,198,1620,red,4);text('裁切线',225,1631,34);
    c.setLineDash([14,8]);line(410,1620,516,1620,blue,4);c.setLineDash([]);
    text('压痕线',543,1631,34);
    text(w.finish,1500,1631,38,navy,600,'center');
    text('包装设计样稿     /     尺寸单位  mm',2912,1631,34,navy,500,'right');
    canvas.setAttribute('aria-label',w.name+'包装印刷展开图');
    canvas.setAttribute('role','img');
    return canvas;
  }
  async function showSheet(i) {
    endTurn();
    const ticket = ++request;
    const w = data[i];
    const first = !dialog.open || sheet.hidden;
    if (first) {
      sheet.hidden = true;
      message.hidden = false;
      message.querySelector('span').textContent = '正在载入刀版…';
      message.querySelector('button').hidden = true;
      zoomButton.disabled = true;
      if (!dialog.open) dialog.showModal();
    }
    function caption() {
      syncProofStrip(i);
      $('#pkg-sheetName').textContent = w.name + ' · ' + w.code;
      $('#pkg-sheetNum').textContent = String(i + 1).padStart(2, '0') + ' / 06';
      const spec=$('#pkg-sheetType');
      spec.textContent = w.type + '　' + w.size.join(' × ') + ' mm';
      add(spec, '', 'small').textContent = w.finish;
    }
    if (first) caption();
    warmNeighbours(i);
    let image;
    try {
      const atlas=await preparePrint(i);
      if (ticket!==request || !dialog.open) return;
      image=makeProof(w,atlas);
    } catch {
      if (ticket !== request || !dialog.open) return;
    }
    if (ticket !== request || !dialog.open) return;
    endPan();
    didPan = false;
    caption();
    desk.classList.remove('zoom');
    desk.scrollTo(0, 0);
    zoomButton.setAttribute('aria-pressed', 'false');
    zoomButton.textContent = '放大查看';
    zoomButton.disabled = !image;
    message.hidden = !!image;
    if (!image) {
      sheet.hidden = true;
      message.querySelector('span').textContent = '刀版加载失败';
      message.querySelector('button').hidden = false;
      return;
    }
    image.id = 'pkg-sheet';
    image.style.removeProperty('width');
    image.draggable = false;
    image.alt = w.name + '包装印刷展开图';
    sheet.replaceWith(image);
    sheet = image;
  }
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    ++request;
    sheetSwipe=null;
    // Release the high-resolution print only after closing. A tap must still zoom it.
    if (sheet.tagName==='CANVAS') {
      sheet.hidden=true;
      sheet.width=sheet.height=1;
    }

    endPan();
    if (deferredSelection) {
      deferredSelection=false;
      if (wanted !== index || pending || !rig) choose(wanted,true);
    }
  });
  message.querySelector('button').onclick = () => showSheet(wanted);
  onTap($('#pkg-view'), () => { mount(); showSheet(wanted); });
  onTap(zoomButton, () => { if (!zoomButton.disabled) zoom(); });
  desk.onclick = (e) => {
    if (e.target === sheet && !didPan && performance.now()-lastSwipe>100) zoom(e);
  };
  onTap($('#pkg-back'), () => dialog.close());
  for (const b of all('.prev,.next')) onTap(b, () => {
    const next = wanted + (b.classList.contains('prev') ? -1 : 1);
    if (mounted) choose(next);
    else mount(next);
  });
  onTap($('#pkg-toggle'), unfold);
  stage.onclick = () => {
    if (progress===1 && endpoint && !pending) showSheet(index);
  };
  stage.onkeydown = e => {
    if (e.key==='Enter' || e.key===' ') {
      e.preventDefault();
      if (endpoint) stage.click(); else reset();
    }
  };
  // Screen-space trackball. Unit quaternions preserve roll and stay well-defined
  // through both poles. Only the user's offset is eased out when unfolding.
  const originQ = [0,0,0,1];
  let orbit = originQ, coast = 0;
  function rotateBy(dx,dy,dr) {
    const a = Math.hypot(dx,dy,dr);
    if (!a) return;
    const s = Math.sin(a/2)/a;
    const i=-dy*s, j=dx*s, k=dr*s, l=Math.cos(a/2);
    const [x,y,z,w] = orbit;
    const q = [l*x+i*w+j*z-k*y, l*y+j*w+k*x-i*z, l*z+k*w+i*y-j*x, l*w-i*x-j*y-k*z];
    const len = Math.hypot(...q);
    orbit = q.map(v=>v/len);
  }
  function portion(q,t) {
    if (t===1) return q;
    const [x,y,z,w]=q, r=Math.hypot(x,y,z);
    if (r<1e-7 || !t) return originQ;
    const a=Math.atan2(r,Math.abs(w))*t;
    const s=(w<0?-1:1)*Math.sin(a)/r;
    return [x*s,y*s,z*s,Math.cos(a)];
  }
  function orientation(t) {
    const [x,y,z,w]=portion(orbit,t);
    return new DOMMatrix([
      1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y),0,
      2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x),0,
      2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y),0, 0,0,0,1
    ]);
  }
  function stopCoast() {
    cancelAnimationFrame(coast);
    coast=0;
  }
  stage.onpointerdown = e => {
    if (!e.isPrimary || e.button!==0 || gesture || progress || endpoint || rafId) return;
    if (!mounted && e.pointerType==='touch' && !visible) return;
    mount();
    if (!rig || pending) return;
    stopCoast();
    stopReset();
    stage.setPointerCapture(e.pointerId);
    stage.classList.add('drag');
    const b=stage.getBoundingClientRect();
    gesture = {id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,v:[0,0,0],
      cx:b.x+b.width/2,cy:b.y+b.height/2,r:Math.min(b.width,b.height)/2};
    moved=false;
  };
  stage.onpointermove = e => {
    const g=gesture;
    if (!g || e.pointerId!==g.id) return;
    const x=e.clientX-g.x, y=e.clientY-g.y;
    if (!moved && Math.hypot(x,y)<(e.pointerType==='touch'?7:3)) return;
    // A vertical first move belongs to the book. After a horizontal start
    // the user can orbit through both axes without wobbling on page turns.
    if (!moved && e.pointerType==='touch' && Math.abs(y)>=1.16*Math.abs(x)) {
      endTurn(e);
      return;
    }
    moved=true;
    // Roll is confined to drags along the rim. Centre drags follow the two
    // screen axes exactly, even with the carton upside down.
    const nx=(g.x-g.cx)/g.r, ny=(g.y-g.cy)/g.r;
    const rim=.4*flow(Math.hypot(nx,ny),.58,1.08);
    const delta=[x*1.54/g.r,y*1.54/g.r,(nx*y-ny*x)*rim/g.r];
    rotateBy(...delta);
    const dt=Math.max(e.timeStamp-g.t,4);
    const follow=1-Math.exp(-dt/32);
    g.v=g.v.map((v,i)=>v+(delta[i]/dt-v)*follow);
    g.x=e.clientX; g.y=e.clientY; g.t=e.timeStamp;
    if (!turnId) turnId=requestAnimationFrame(()=>{turnId=0;turn();});
  };
  function endTurn(e) {
    if (e && (!gesture || gesture.id!==e.pointerId)) return;
    stopCoast();
    if (turnId) { cancelAnimationFrame(turnId); turnId=0; turn(); }
    const g=gesture;
    gesture=null;
    if (g && stage.hasPointerCapture(g.id)) stage.releasePointerCapture(g.id);
    stage.classList.remove('drag');
    if (!g || e?.type!=='pointerup' || !moved || e.timeStamp-g.t>58 || reducedMotion.matches) return;
    const speed=Math.hypot(...g.v);
    if (speed<.0006) return;
    // The same easing distance on a 60 or 120 Hz panel, even after a missed frame.
    const cap=Math.min(1,.0045/speed)*Math.exp(-Math.max(0,e.timeStamp-g.t-12)/42);
    const decay=148;
    const start=performance.now();
    let last=1;
    function glide(now) {
      const weight=Math.exp(-Math.max(now-start,0)/decay);
      rotateBy(...g.v.map(v=>v*cap*decay*(last-weight)));
      last=weight;
      turn();
      coast=weight>.009 ? requestAnimationFrame(glide) : 0;
    }
    coast=requestAnimationFrame(glide);
  }
  stage.onpointerup = stage.onlostpointercapture = stage.onpointercancel = endTurn;
  window.addEventListener('blur', () => { endTurn(); endPan(); });
  let lastTap;
  stage.addEventListener('pointerup',e=>{
    if (e.pointerType!=='touch' || moved || progress || endpoint || pending) {lastTap=null;return}
    const {timeStamp:t,clientX:x,clientY:y}=e;
    if (lastTap && t-lastTap.t<330 && Math.hypot(x-lastTap.x,y-lastTap.y)<22) {
      reset();lastTap=null;
    } else lastTap={t,x,y};
  });
  stage.ondblclick = (e) => {
    if (e.sourceCapabilities?.firesTouchEvents) return;
    if (mounted && !progress && !endpoint) reset();
  };


  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  function flow(t, a = 0, b = 1) {
    const x = clamp01((t - a) / (b - a));
    return x * x * (3 - 2 * x);
  }
  const shadow=product.querySelector('.shadow');
  let stageWidth, stageHeight, foldSpeed=0;
  let rig,
    returnPose = null,
    progress = 0,
    endpoint = 0,
    rafId = 0;
  // Only allocate pixels for the printed pieces, not the surrounding proof
  // sheet. Keep a little transparent padding so edge samples never wrap.
  const regions = diagrams.map((parts,id) => {
    // Nest paired blanks as they appear in the unfolded view. Leave a
    // gutter for the dimension lines and isolate mipmaps between parts.
    if (parts.length===2) {
      const [A,B]=parts.map(d=>d.box);
      const across=id===2;
      const gap=Math.max(A[2],B[2])*.06;
      parts[0].origin=[-A[0],-A[1]];
      parts[1].origin=[(across?A[2]+gap:(A[2]-B[2])/2)-B[0],
        (across?(A[3]-B[3])/2:A[3]+gap)-B[1]];
    }
    const coords = parts.map(({ origin: [x, y], box: [a, b, w, h] }) =>
      [x + a, y + b, x + a + w, y + b + h]);
    const left = Math.min(...coords.map(p => p[0])) - 1;
    const top = Math.min(...coords.map(p => p[1])) - 1;
    return { left, top, width: Math.max(...coords.map(p => p[2])) - left + 1,
      height: Math.max(...coords.map(p => p[3])) - top + 1 };
  });
  const prints = new Map();
  // Rasterise the two large print plates away from the swipe and the first
  // orbit. A one-shot worker drops its canvases after transferring the bitmaps.
  let threadedPrint=handheldView.matches && window.Worker && window.OffscreenCanvas &&
    OffscreenCanvas.prototype.transferToImageBitmap && window.createImageBitmap;
  async function pressPhoto(path) {
    const panel=document.getElementById('folio-load');
    const saved=panel && (panel.stills ||= new Map());
    const img=saved?.get(path) || new Image();
    img.decoding='async';
    img.fetchPriority='high';
    if (!img.src) {
      saved?.set(path,img);
      img.src=path;
    }
    try {
      if (img.decode) await img.decode();
      else if (!img.complete) await new Promise((resolve,reject)=>{
        img.addEventListener('load',resolve,{once:true});
        img.addEventListener('error',reject,{once:true});
      });
      if (!img.naturalWidth) throw Error('Empty print');
      return img;
    } catch (error) {
      if (saved?.get(path)===img) saved.delete(path);
      throw error;
    }
  }
  async function printAtlas(work,parts,region,limit) {
    // Share the book's print across both chapters. Only time the actual
    // press work, not the cellular download. Keep the source for fallback.
    const path=handheldView.matches && cartonPhoto(work.id);
    const source=path ? await pressPhoto(path) : undefined;
    if (threadedPrint && handheldView.matches) {
      let worker, timer, photo;
      try {
        photo=source && await createImageBitmap(source);
        worker=new Worker('packaging-press.js?v=4ab90955532f');
        const planes=await new Promise((resolve,reject)=>{
          worker.onmessage=e=>resolve(e.data);
          worker.onerror=e=>{e.preventDefault();reject()};
          worker.onmessageerror=reject;
          timer=setTimeout(reject,3500);
          worker.postMessage([work,parts,region,limit,false,photo],photo?[photo]:[]);
        });
        if (planes) {
          const [ink,finish]=planes;
          ink.finish=finish;
          return ink;
        }
      } catch {
        threadedPrint=false;
      } finally {
        clearTimeout(timer);
        photo?.close();
        worker?.terminate();
      }
    }
    return packagePress(work,parts,region,limit,false,source);
  }
  function preparePrint(i) {
    const w=data[i], id=w.id-1;
    if (prints.has(i)) return prints.get(i);
    const ready=printAtlas(w,diagrams[id],regions[id],handheldView.matches?1440:3328).catch(error => {
      if (prints.get(i) === ready) prints.delete(i);
      throw error;
    });
    prints.set(i, ready);
    return ready;
  }
  const wrap = i => (i + data.length) % data.length;
  let warmTimer;
  function warmNeighbours(i) {
    const near = [wrap(i + 1), wrap(i - 1)];
    for (const key of prints.keys()) {
      if (key !== i && !near.includes(key)) prints.delete(key);
    }
    clearTimeout(warmTimer);
    // Keep previously visited neighbours, but never decode two extra full-size
    // proofs just because a phone has stopped on one carton.
    if (handheldView.matches) return;
    function warm() {
      if (index !== i || pending || !visible || !near.length) return;
      if (!gesture && !rafId && !coast && !resetId && !dialog.open) preparePrint(near.shift()).catch(() => {});
      if (near.length) warmTimer = setTimeout(warm, 360);
    }
    warmTimer = setTimeout(warm, 260);
  }

  // One depth buffer for every flap. Independent preserve-3d layers used to
  // drop panels, especially when the two cartons passed through edge-on poses.
  async function makeSurface(slot,model) {
    let canvas, gpu, atlas, paper, fallback;
    function makeCanvas() {
      canvas = document.createElement('canvas');
      (slot||rotor).replaceChildren(canvas);
    }
    function useCanvas2D() {
      makeCanvas();
      gpu = null;
      fallback = canvas.getContext('2d');
      if (atlas) textureForSurface(atlas);
    }
    function textureForSurface(image) {
      atlas = image;
      if (gpu) {
        gpu.upload(image);
        return;
      }
      paper = document.createElement('canvas');
      paper.width = image.width;
      paper.height = image.height;
      const ctx = paper.getContext('2d');
      ctx.drawImage(image, 0, 0);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = (model || data[index]).id === 4 ? '#4d2e3d' : '#d9d3c9';
      ctx.fillRect(0, 0, paper.width, paper.height);
    }
    async function setup(gl) {
      const parallel = gl.getExtension('KHR_parallel_shader_compile');
      const program = gl.createProgram();
      function compile(type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
      }
      compile(gl.VERTEX_SHADER, `#version 300 es
        layout(location=0) in vec3 point;
        layout(location=1) in vec2 uv;
        layout(location=2) in float light;
        layout(location=3) in vec3 normal;
        out vec3 norm;
        out vec2 xy;
        out vec2 tex;
        out float shade;
        void main() {
          gl_Position = vec4(point, 1.0 + point.z * .145);
          int j=gl_VertexID % 6;
          xy=vec2((j==1 || j==2 || j==4)?1.:0.,(j==2 || j>=4)?1.:0.);
          norm=normal;
          tex = uv;
          shade = light;
        }`);
      compile(gl.FRAGMENT_SHADER, `#version 300 es
        precision highp float;
        uniform sampler2D artwork;
        uniform sampler2D finishes;
        uniform vec3 backing;
        uniform float formed;
        in vec2 tex;
        in float shade;
        in vec3 norm;
        in vec2 xy;
        out vec4 color;
        float strip(float v,float width) {
          return exp(-v*v/(width*width));
        }
        void main() {
          vec4 ink = texture(artwork, tex);
          if (ink.a < .42) discard;
          vec3 stock = gl_FrontFacing ? ink.rgb / max(.78,ink.a) : backing;
          vec3 n=gl_FrontFacing ? norm : -norm;
          vec3 gloss=gl_FrontFacing ? texture(finishes,tex).rgb : vec3(0);
          // Two long soft boxes across the table. Move the highlight with
          // the surface normal so the silver darkens and flashes as it turns.
          float u=dot(n,vec3(1.24,-.69,.22))+dot(xy,vec2(.62,.29));
          float v=dot(n,vec3(-.41,.96,.34))+dot(xy,vec2(.22,-.51));
          float soft=strip(u-.22,.27)+.68*strip(v+.53,.23);
          float spec=strip(u-.23,.072)+.72*strip(v+.49,.051);
          vec3 tint=mix(vec3(.75,.89,1.),vec3(1.,.88,.72),smoothstep(-.38,.52,u));
          vec3 col=stock*shade;
          col+=formed*((.013+.044*gloss.g)*soft*tint + gloss.r*(
             stock*(.245*soft-.18)+tint*(spec*.31+soft*.054)));
          vec2 slope=vec2(dFdx(gloss.b),dFdy(gloss.b));
          col+=formed*.26*dot(slope,vec2(-.52,.81));
          float edge=min(min(xy.x,xy.y),min(1.-xy.x,1.-xy.y));
          vec2 dist=min(xy,1.-xy)/max(fwidth(xy),vec2(.00001));
          float lip=1.-smoothstep(.0,1.35,min(dist.x,dist.y));
          float crease=1.-smoothstep(.0,.012,edge);
          col=col*(1.-formed*.076*crease)+formed*lip*.119;
          float grain=fract(52.982*fract(dot(floor(tex*vec2(textureSize(artwork,0))),vec2(.06711,.00584))));
          col+=(grain-.5)*.019;
          color=vec4(col,1.);
        }`);
      gl.linkProgram(program);
      // A synchronous link-status check can stall the first visible frame.
      while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
        await new Promise(requestAnimationFrame);
      }
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.enable(gl.DEPTH_TEST);
      gl.frontFace(gl.CW); // PDF coordinates run downwards.
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      for (const [loc, size, offset] of [[0, 3, 0], [1, 2, 12], [2, 1, 20], [3, 3, 24]]) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 36, offset);
      }
      const formed=gl.getUniformLocation(program,'formed');
      gl.uniform1i(gl.getUniformLocation(program,'finishes'),1);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
      for (let i=0; i<2; i++) {
        gl.activeTexture(gl.TEXTURE0+i);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT,
          Math.min(4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      }
      let vertices = new Float32Array(0);
      const order = [0, 1, 2, 0, 2, 3];
      // Avoid uploading either plate twice. A superseding selection can
      // replace each independently before the first draw call.
      const textures=[];
      function plane(i,bitmap) {
        if (textures[i]===bitmap) return;
        gl.activeTexture(gl.TEXTURE0+i);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bitmap);
        gl.generateMipmap(gl.TEXTURE_2D);
        textures[i]=bitmap;
      }
      return {
        plane,
        upload(image) {
          const liner = [null,[.78,.64,.47],[.66,.54,.43],[.69,.57,.42],
            [.23,.085,.14],[.99,.95,.86],[.66,.74,.92]];
          gl.uniform3fv(gl.getUniformLocation(program, 'backing'), liner[data[index].id]);
          plane(0,image);
          plane(1,image.finish);
        },
        draw(faces, width, height) {
          gl.uniform1f(formed,1-flow(progress,.36,.98));
          if (vertices.length < faces.length * 54) vertices = new Float32Array(faces.length * 54);
          let n = 0;
          const z = 1 / Math.max(width, height);
          for (const face of faces) {
            for (const j of order) {
              const v = face.points[j];
              vertices[n++] = v.x * 2 / width;
              vertices[n++] = v.y * -2 / height;
              vertices[n++] = -v.z * z;
              vertices[n++] = v.u;
              vertices[n++] = v.v;
              vertices[n++] = face.light;
              vertices[n++] = face.parent.m.m31;
              vertices[n++] = face.parent.m.m32;
              vertices[n++] = face.parent.m.m33;
            }
          }
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW, 0, n);
          gl.drawArrays(gl.TRIANGLES, 0, n / 9);
        },
      };
    }
    if (!slot) makeCanvas();
    try {
      const gl = !slot && canvas.getContext('webgl2', { antialias: true, depth: true, alpha: true });
      if (gl && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= (handheldView.matches ? 1440 : 3328)) gpu = await setup(gl);
    } catch { /* The same fold graph also runs without a GPU. */ }
    if (!gpu) useCanvas2D();
    else canvas.addEventListener('webglcontextlost', () => {
      useCanvas2D();
      turn();
    }, { once: true });

    // Orthographic projection preserves the artwork when GPU acceleration is disabled.
    // With no depth buffer, the center of a small tab can be closer than
    // the lid covering it. Compare the planes only where projections overlap.
    function orderedFaces(faces) {
      const sorted = [], seen = new Set();
      const sheets = faces.filter(f => Math.abs(f.parent.m.m33) > 0.0001);
      function inFront(a, b) {
        const { m31: nx, m32: ny, m33: nz } = a.parent.m;
        const [p] = a.points;
        // Signed distance of the opposite quad from this plane.
        let min = Infinity, max = -Infinity;
        for (const q of b.points) {
          const d = ((q.x - p.x) * nx + (q.y - p.y) * ny + (q.z - p.z) * nz) * Math.sign(nz);
          min = Math.min(min, d);
          max = Math.max(max, d);
        }
        return max <= 0.001 && min < -0.001 ? 1 : min >= -0.001 && max > 0.001 ? -1 : 0;
      }
      function separate(a, b) {
        const sign = Math.sign(a.parent.m.m33);
        return a.points.some((p, i, points) => {
          const q = points[(i + 1) % 4];
          return b.points.every(r => sign * ((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)) <= 0.01);
        });
      }
      function visit(a) {
        if (seen.has(a)) return;
        seen.add(a);
        for (const b of sheets) {
          if (seen.has(b) || separate(a, b) || separate(b, a)) continue;
          if ((inFront(a, b) || -inFront(b, a) || a.depth - b.depth) > 0) visit(b);
        }
        sorted.push(a);
      }
      sheets.sort((a, b) => a.depth - b.depth).forEach(visit);
      return sorted;
    }
    function drawPaper(faces, width, height) {
      const ctx = fallback, dx = canvas.width / width, dy = canvas.height / height;
      ctx.resetTransform();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const face of orderedFaces(faces)) {
        const [a, b, , c] = face.points;
        const w = (b.u - a.u) * atlas.width, h = (c.v - a.v) * atlas.height;
        const front = (b.x - a.x) * (c.y - a.y) > (c.x - a.x) * (b.y - a.y);
        ctx.setTransform(dx * (b.x - a.x) / w, dy * (b.y - a.y) / w,
          dx * (c.x - a.x) / h, dy * (c.y - a.y) / h,
          dx * (a.x + width / 2), dy * (a.y + height / 2));
        ctx.drawImage(front ? atlas : paper, a.u * atlas.width, a.v * atlas.height, w, h, 0, 0, w, h);
      }
    }
    return {
      prime(image,i) {
        if (!gpu) return false;
        gpu.plane(i,i ? image.finish : image);
        return true;
      },
      upload: textureForSurface,
      draw(faces, width, height) {
        const dpr = slot ? 2 : Math.min(Math.max(1.5,devicePixelRatio), 2, 2560 / Math.max(width, height));
        const w = Math.round(width * dpr), h = Math.round(height * dpr);
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        if (gpu) gpu.draw(faces, width, height);
        else drawPaper(faces, width, height);
      },
    };
  }
  function makeRig(w, renderer=surface, mini=false) {
    const parts = diagrams[w.id - 1], roots = [], hinges = [], faces = [];
    const region = regions[w.id - 1];
    const raw = w.size;
    let flatWidth, flatHeight;
    const horizontal = w.id === 3;
    const gap = raw[0] * 0.13;
    flatWidth = horizontal ? parts[0].box[2] + parts[1].box[2] + gap : Math.max(...parts.map((d) => d.box[2]));
    flatHeight = horizontal
      ? Math.max(...parts.map((d) => d.box[3]))
      : parts.reduce((s, d) => s + d.box[3], 0) + gap * (parts.length - 1);
    let stock;
    function component(k, cx, cy, spin, elevation, depth = 0) {
      stock = parts[k];
      const [x, y, dx, dy] = stock.box;
      const tx = horizontal ? (k ? flatWidth / 2 - dx / 2 : -flatWidth / 2 + dx / 2) : 0;
      const ty = horizontal || parts.length === 1 ? 0 : k ? flatHeight / 2 - dy / 2 : -flatHeight / 2 + dy / 2;
      const part = { k, cx, cy, spin, elevation, depth, tx: tx + cx - x - dx / 2, ty: ty + cy - y - dy / 2 };
      roots.push(part);
      return part;
    }
    function face(parent, x, y, a, b, dim = false) {
      const [l, t] = stock.origin;
      const trim = w.id === 4 ? 0.18 : 0.39;
      const points = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => ({
        left: x + i * a, top: y + j * b,
        u: (l + x - region.left + trim + i * (a - 2 * trim)) / region.width,
        v: (t + y - region.top + trim + j * (b - 2 * trim)) / region.height,
      }));
      faces.push({ parent, points, dim });
    }
    function bend(parent, axis, at, deg, start = 0.2, end = 0.92) {
      const hinge = { parent, axis, at, deg, start, end, m:{} };
      hinges.push(hinge);
      return hinge;
    }
    const bx = (g, x, r, ...args) => bend(g, 'Y', x, r, ...args),
      by = (g, y, r, ...args) => bend(g, 'X', y, r, ...args);
    function tray(k, a, b, h, lid = false, top = 0) {
      const g = component(k, a / 2, b / 2, lid ? 90 : -90, top);
      face(g, 0, 0, a, b);
      const delay = w.id === 3 ? 0.15 : w.id === 6 ? 0.12 : 0;
      // The long walls clear the corner tabs before the ends open.
      for (const right of [false, true]) {
        const side = bx(g, right ? a : 0, right ? 90 : -90, 0.36 + delay, 0.83 + delay);
        face(side, right ? a : -h, 0, h, b, true);
      }
      for (const end of [false, true]) {
        const band = by(g, end ? b : 0, end ? -90 : 90, 0.42 + delay, 0.95);
        face(band, 0, end ? b : -h, a, h, true);
        const len = Math.min(h * 0.6, b * 0.22);
        for (const right of [false, true]) {
          const tab = bx(band, right ? a : 0, right ? 92 : -92, 0.57 + delay, 0.99);
          face(tab, right ? a : -len, end ? b + 1 : 1 - h, len, h - 2, true);
        }
      }
    }
    if (w.id === 4) {
      const g = component(0, 84, 59, 90, -35);
      face(g, 0, 0, 168, 118);
      const r = bx(g, 168, 90, 0.31, 0.85);
      face(r, 168, 0, 70, 118, true);
      const b = bx(r, 238, 90, 0.35, 0.91);
      face(b, 238, 0, 168, 118);
      face(bx(b, 406, 90, 0.37, 0.96), 406, 0, 70, 118, true);
      face(bx(g, 0, -96, 0.3, 0.8), -15, 0, 15, 118, true);
      tray(1, 164, 116, 66, false, 33);
    } else if (w.id === 3) {
      tray(0, 517, 432, 125, true, -202.5);
      tray(1, 510, 425, 395, false, 197.5);
    } else if (w.id === 6) {
      const g = component(0, 452.5, 134.5, 90, -53);
      face(g, 452.5, 0, 346.5, 269);
      const spine = bx(g, 452.5, -90, 0, 0.38);
      face(spine, 346.5, 0, 106, 269, true);
      const back = bx(spine, 346.5, -90, 0.44, 0.84);
      face(back, 0, 0, 346.5, 269);
      for (const [p, x, n] of [
        [g, 452.5, 346.5],
        [spine, 346.5, 106],
        [back, 0, 346.5],
      ]) {
        face(by(p, 0, 175, 0.44, 0.92), x, -17, n, 17, true);
        face(by(p, 269, -175, 0.44, 0.92), x, 269, n, 17, true);
      }
      face(bx(g, 799, 175, 0.48, 0.96), 799, 0, 17, 269, true);
      face(bx(back, 0, -175, 0.48, 0.96), -17, 0, 17, 269, true);
      tray(1, 336, 262, 92, false, 46);
    } else if (w.id === 1) {
      // Anchor the second panel. The two ends unwrap to opposite sides
      // instead of swinging the whole 2 m strip around the front edge.
      const side = component(0, 752.5, 202.5, 0, 0);
      const front = bx(side, 520, -90, 0.28, 0.95);
      const back = bx(side, 985, 90, 0.28, 0.95);
      const tail = bx(back, 1505, 90, 0.21, 0.82);
      face(bx(front, 0, -96, 0.38, 0.8), -32, 0, 32, 405);
      let x = 0;
      for (const g of [front, side, back, tail]) {
        const inner = g === side || g === tail;
        const a = inner ? 465 : 520;
        face(g, x, 0, a, 405, inner);
        for (const lower of [false, true]) {
          const edge = by(g, lower ? 405 : 0, (lower ? -1 : 1) * (inner ? 91 : 90),
            inner ? 0.17 : 0, inner ? 0.76 : 0.55);
          face(edge, x, lower ? 405 : -232.5, a, 232.5);
        }
        x += a;
      }
    } else if (w.id === 5) {
      let g = component(0, 98, 24, 0, 0, 21),
        y = 0;
      face(by(g, 0, 96, 0.2, 0.65), 0, -12.18, 196, 12.18);
      for (const b of [48, 42, 48, 42]) {
        if (y) g = by(g, y, -90, 0.24, 0.91);
        face(g, 0, y, 196, b);
        for (const right of [true, false]) {
          if (b === 48 && right !== (y === 90)) continue;
          const r = right ? 1 : -1,
            deep = b === 48 ? 42 : 21.12;
          const flap = bx(g, right ? 196 : 0, r * (b === 48 ? 90 : 93), b === 48 ? 0.08 : 0.21, 0.68);
          face(flap, right ? 196 : -deep, y, deep, b, true);
          if (b === 48) face(bx(flap, right ? 238 : -42, 99 * r, 0.14, 0.65), right ? 238 : -52.222, y, 10.222, b);
        }
        y += b;
      }
    } else {
      const g = component(0, 140, -147.5, 90, -37.5);
      face(g, 0, -220, 280, 145);
      // A small overfold tucks the locking tongue beneath the outer wall.
      face(by(g, -220, 92, 0.15, 0.62), 0, -283, 280, 63, true);
      const spine = by(g, -75, -90, 0.08, 0.69);
      face(spine, 0, -75, 280, 75, true);
      const base = by(spine, 0, -90, 0.18, 0.76);
      face(base, 0, 0, 280, 145);
      const lip = by(base, 145, -90, 0.34, 0.92);
      face(lip, 0, 145, 280, 75);
      for (const right of [true, false]) {
        const x = right ? 280 : 0,
          r = right ? 1 : -1;
        // Tuck the lid tabs inside the side walls so the two prints never share a plane.
        face(bx(g, x, 96 * r, 0.12, 0.5), right ? 280 : -51, -220, 51, 145, true);
        const wall = bx(base, x, r * 90, 0.36, 0.87);
        face(wall, right ? 280 : -75, 0, 75, 145, true);
        const roll = bx(wall, x + r * 75, r * 90, 0.4, 0.9);
        face(roll, right ? 355 : -78, 0, 3, 145);
        face(bx(roll, x + r * 78, r * 90, 0.5, 0.94), right ? 358 : -155, 0, 77, 145);
        face(bx(lip, x, r * 95, 0.3, 0.86), right ? 280 : -48, 145, 48, 75, true);
      }
    }
    // All poses (including a reversal mid-fold) are functions of the same clock.
    function pose(step, p, y, interactive=false) {
      const power = w.id === 3;
      const look = 1 - flow(step, 0.09, 0.84);
      const view = interactive ? orientation(1-flow(step,0,.28)) : new DOMMatrix();
      view.rotateSelf(p * look, 0, 0).rotateSelf(0, y * look, 0);
      const spin = flow(step, 0.12, 0.84);
      const travel = flow(step, 0.1, 0.95);
      const split = flow(step, 0, 0.25) * (1 - flow(step, 0.34, 0.8));
      for (const part of roots) {
        const { k, cx, cy, tx, ty, depth, elevation } = part;
        let a = tx * travel, b = elevation * (1 - spin) + ty * travel, z = depth * (1 - spin);
        let rx = part.spin * (1 - spin), ry = 0;
        if (power) {
          // The lid is 125 mm deep. Lift it entirely off the base before
          // sliding the two pieces apart, then turn their print sides up.
          const lift = flow(step, 0, 0.20);
          const clear = flow(step, 0.16, 0.51);
          a = tx * clear;
          b = (elevation + lift * (k ? 47 : -136)) * (1 - flow(step, 0.38, 0.77));
          rx = part.spin * (1 - flow(step, 0.38, 0.86));
        } else if (w.id === 1) {
          a += 260 * (1 - travel);
          ry = 90 * (1 - flow(step, 0.15, 0.91));
        } else if (w.id === 4) {
          z += split * (k ? 74 : -62);
          b += split * flow(step, 0.22, 0.41) * (k ? 29 : -19);
        } else if (w.id === 6) {
          // Open the book around its spine with the back still underneath
          // the tray. Pull the board clear before laying both pieces flat.
          const lift = flow(step, 0, 0.38);
          const slide = flow(step, 0.16, 0.48);
          const lay = flow(step, 0.43, 0.89);
          const offset = k ? 86 * slide : -173.25 - 289 * slide;
          a = offset * (1 - lay) + tx * lay;
          b = elevation * (1 - lay) + ty * lay;
          rx = part.spin * (1 - lay);
          if (!k) ry = -90 * lift * (1 - lay);
        }
        part.m = view.translate(a, b, z).rotateSelf(rx, 0, 0).rotateSelf(0, ry, 0).translateSelf(-cx, -cy);
      }
      // Multiply by T(axis) R T(-axis) in place. Each hinge keeps its
      // own three basis vectors and position for the life of the model.
      for (const h of hinges) {
        const p=h.parent.m, m=h.m;
        const a=h.deg*(Math.PI/180)*(1-flow(step,h.start,h.end));
        const c=Math.cos(a), s=Math.sin(a);
        if (h.axis==='X') {
          m.m11=p.m11; m.m12=p.m12; m.m13=p.m13;
          m.m21=c*p.m21+s*p.m31; m.m22=c*p.m22+s*p.m32; m.m23=c*p.m23+s*p.m33;
          m.m31=c*p.m31-s*p.m21; m.m32=c*p.m32-s*p.m22; m.m33=c*p.m33-s*p.m23;
          m.m41=p.m41+h.at*(p.m21-m.m21);
          m.m42=p.m42+h.at*(p.m22-m.m22);
          m.m43=p.m43+h.at*(p.m23-m.m23);
        } else {
          m.m21=p.m21; m.m22=p.m22; m.m23=p.m23;
          m.m11=c*p.m11-s*p.m31; m.m12=c*p.m12-s*p.m32; m.m13=c*p.m13-s*p.m33;
          m.m31=c*p.m31+s*p.m11; m.m32=c*p.m32+s*p.m12; m.m33=c*p.m33+s*p.m13;
          m.m41=p.m41+h.at*(p.m11-m.m11);
          m.m42=p.m42+h.at*(p.m12-m.m12);
          m.m43=p.m43+h.at*(p.m13-m.m13);
        }
      }
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const f of faces) {
        const m = f.parent.m;
        f.depth = 0;
        const light = Math.min(1.04, 0.725 - 0.08 * m.m31 - 0.17 * m.m32 + 0.22 * m.m33);
        f.light = 1 + (light - 1 - (f.dim ? 0.04 : 0)) * (1 - travel);
        for (const v of f.points) {
          v.x = v.left * m.m11 + v.top * m.m21 + m.m41;
          v.y = v.left * m.m12 + v.top * m.m22 + m.m42;
          v.z = v.left * m.m13 + v.top * m.m23 + m.m43;
          f.depth += v.z;
          x0 = Math.min(x0, v.x);
          x1 = Math.max(x1, v.x);
          y0 = Math.min(y0, v.y);
          y1 = Math.max(y1, v.y);
        }
      }
      return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
    }
    // Smooth the camera path once per model. Neither drag events nor animation
    // frames should have to measure the DOM or rebuild a box.
    const count = mini ? 1 : 40;
    const path = Array.from({ length: count + 1 }, (_, i) => pose(i / count, ...w.angle));
    const camera = path.map((_, i) => {
      const frame = { x: 0, y: 0, w: 0, h: 0 };
      for (let j = -3; j <= 3; j++) {
        const sample = path[Math.min(count, Math.max(0, i + j))];
        for (const key of ['x', 'y', 'w', 'h']) frame[key] += sample[key] * (4 - Math.abs(j)) / 16;
      }
      return frame;
    });
    return step => {
      const width = mini?146:stageWidth, height = mini?108:stageHeight;
      if (!width || !height) return;
      const f = step * count, i = Math.min(count - 1, Math.floor(f));
      const at = key => camera[i][key] + (camera[i + 1][key] - camera[i][key]) * (f - i);
      const recovery = 1 - flow(step, 0, 0.27);
      const p = pitch + (returnPose ? returnPose[0] * recovery : 0);
      const y = yaw + (returnPose ? returnPose[1] * recovery : 0);
      const bounds = mini ? pose(0,...w.angle) : pose(step,p,y,true);
      const x = at('x') * (1 - recovery) + bounds.x * recovery;
      const cy = at('y') * (1 - recovery) + bounds.y * recovery;
      // Fit the projected corners, including the nearer flaps. Respect the
      // paper fallback's orthographic bounds as well as the GPU depth range.
      const iw=2/(width*.974), ih=2/(height*.968), iz=1/Math.max(width,height);
      let safe=0;
      for (const face of faces) {
        for (const v of face.points) {
          const near=Math.max(0,v.z*iz);
          safe=Math.max(safe,near*1.16,
            Math.max(Math.abs(v.x-x)*iw,Math.abs(v.y-cy)*ih)+near*.145);
        }
      }
      const ideal=mini ? 0 : Math.max(at('w')/(width*.967),at('h')/(height*.95));
      // Ease through a change of limiting edge rather than kicking the camera.
      const band=.05*safe, overlap=Math.max(0,band-Math.abs(ideal-safe));
      const unit=1/(Math.max(ideal,safe)+overlap*overlap/(4*band));
      if (!mini) {
        const drop=(bounds.y-cy+bounds.h/2)*unit;
        const spread=Math.min(1,bounds.w*unit/width);
        shadow.style.transform='translate3d(0,calc(-50% + '+(drop-10).toFixed(2)+'px),0) scaleX('+spread.toFixed(3)+')';
        shadow.style.opacity=(.88*(1-flow(step,.06,.56))).toFixed(3);
      }
      for (const face of faces) {
        for (const v of face.points) {
          v.x = (v.x - x) * unit;
          v.y = (v.y - cy) * unit;
          v.z *= unit;
        }
      }
      renderer.draw(faces, width, height);
    };
  }
  function labelMode() {
    root.dataset.mode = endpoint ? 'flat' : 'box';
    $('#pkg-toggle span').textContent = endpoint ? '折回成盒' : '展开包装';
    const toggle = $('#pkg-toggle');
    if (toggle.getAttribute('aria-pressed') !== String(!!endpoint))
      toggle.setAttribute('aria-pressed', String(!!endpoint));
    $('#pkg-toggle use').setAttribute('href', endpoint ? '#pkg-mark' : '#pkg-net');
    $('#pkg-product').classList.toggle('flat', !!endpoint);
    stage.setAttribute('aria-label', endpoint ? '展开包装。点击查看刀版和尺寸' :
      '立体包装。拖动旋转，双击回正，左右方向键切换包装');
    stage.setAttribute('role',endpoint?'button':'group');
  }
  function unfold() {
    mount();
    endTurn();
    stopReset();
    const goal = 1 - endpoint;
    if (!rig) {
      endpoint = goal;
      labelMode();
      return;
    }
    if (!progress && goal && !returnPose) {
      const [p, y] = data[index].angle;
      returnPose = [pitch - p, shortAngle(yaw - y)];
      pitch = p;
      yaw = y;
    }
    endpoint = goal;
    labelMode();
    cancelAnimationFrame(rafId);
    // A reversal brakes the current motion before the hinges turn back.
    // Bound the braking distance by the travel left on that side.
    const t=performance.now(), from=progress, v=foldSpeed;
    const brake=v ? Math.min(120,1.8*(v>0 ? 1-from : from)/Math.abs(v)) : 0;
    const start=from+v*brake*.5;
    const distance=goal-start, ramp=.18;
    const duration=distance ? Math.max(210,Math.abs(distance)*1580) : 0;
    product.classList.add('working');
    root.dataset.ready = 'wait';
    function tick(now) {
      const elapsed=Math.max(0,now-t);
      const done=elapsed>=brake+duration || reducedMotion.matches || !onScreen || dialog.open;
      if (done) {
        progress=goal;
        foldSpeed=0;
      } else if (elapsed<brake) {
        const u=elapsed/brake;
        progress=from+v*elapsed*(1-u*.5);
        foldSpeed=v*(1-u);
      } else {
        // Mostly constant speed between the two eased ends. The individual
        // panels already have their own staggered acceleration profiles.
        const u=(elapsed-brake)/duration;
        const a=u<ramp ? u*u/(2*ramp) : u>1-ramp ?
          1-ramp-(1-u)*(1-u)/(2*ramp) : u-ramp/2;
        progress=clamp01(start+distance*a/(1-ramp));
        foldSpeed=distance*Math.min(1,u/ramp,(1-u)/ramp)/(duration*(1-ramp));
      }
      rig(progress);
      if (!done) rafId = requestAnimationFrame(tick);
      else {
        if (goal === 0 && returnPose) {
          pitch += returnPose[0];
          yaw += returnPose[1];
          returnPose = null;
        }
        $('#pkg-product').classList.remove('working');
        rafId = 0;
        ready();
      }
    }
    tick(t);
  }

  // Only the visible gallery owns the arrow keys. Home/End remain page navigation.
  window.addEventListener('keydown', (e) => {
    if (!mounted || e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented) return;
    if (
      !dialog.open &&
      (!visible ||
        document.querySelector('dialog[open]') ||
        location.hash === '#portfolio-end' ||
        e.target.closest('input,textarea,[role=slider],[contenteditable=true],.music-wizard'))
    )
      return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      choose(wanted + (e.key === 'ArrowRight' ? 1 : -1));
    } else if (e.key === 'Escape' && !dialog.open) {
      if (endpoint) unfold();
      else reset();
    }
  });

  // Defer print decoding and graphics allocation until the chapter is near.
  let pendingResize=0, prepare, mounted = false, onScreen = !handheldView.matches,
    visible = false;
  const requestedBox = new URLSearchParams(location.search).get('box');
  const firstBox = Math.max(0, data.findIndex(work => work.code === requestedBox));
  async function quietFrame() {
    // Continuous flicks may not leave a single fully idle interval until
    // after the credits. Spread the first live rig and each original atlas
    // plane over separate display ticks, preferring frames with headroom.
    const since=performance.now();
    for (;;) {
      const frame=await new Promise(requestAnimationFrame);
      const now=performance.now();
      if (!movingOnPhone(now)) return;
      if (!rig && now-since>=24 &&
          (now-frame<phoneRefresh.period()*.45 || now-since>=68)) return;
    }
  }
  function ensureSurface() {
    if (!surfaceReady) {
      surfaceReady=quietFrame().then(()=>makeSurface()).then(renderer=>{surface=renderer},err=>{
        surfaceReady=null;
        throw err;
      });
    }
    return surfaceReady;
  }
  function mount(first = firstBox) {
    if (mounted) return;
    mounted = true;
    prepare?.disconnect();
    makeChoices();
    thumbs();
    // The stage has no border or padding. Consume the observed box after
    // grid layout instead of forcing synchronous layout after makeChoices.
    new ResizeObserver(([{contentRect}]) => {
      const w=Math.round(contentRect.width), h=Math.round(contentRect.height);
      if (!w || !h || (w===stageWidth && h===stageHeight)) return;
      stageWidth=w;
      stageHeight=h;
      if (!rig) return;
      endTurn();
      clearTimeout(pendingResize);
      pendingResize=0;
      if (!onScreen && handheldView.matches) {
        // Ignore intermediate toolbar sizes while another chapter is on
        // screen. An immediate swipe back still paints at the new size.
        pendingResize=setTimeout(()=>{pendingResize=0;turn()},180);
      } else turn();
    }).observe(stage);
    choose(first, true);
  }
  if (handheldView.matches) {
    // Prepare from either neighbour. Keep the actual entrance bound to
    // the visible crossing and never override an explicit selection.
    proofSheet=loadProofs();
    if (threadedPrint) preparePrint(firstBox).catch(()=>{});
    quietFrame().then(()=>{
      if (mounted) return;
      makeChoices();
      showCartonLabels(firstBox);
      mount();
    });
  } else {
    prepare = new IntersectionObserver((entries) => {
      if (entries[entries.length-1].isIntersecting && !root.hidden) mount();
    }, { rootMargin: '320px 0px' });
    prepare.observe(root);
  }
  new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length-1];
      const height = Math.min(entry.boundingClientRect.height, entry.rootBounds?.height || innerHeight);
      onScreen = entry.intersectionRect.height > 0;
      if (onScreen && pendingResize) {
        clearTimeout(pendingResize);
        pendingResize=0;
        turn();
      }
      visible = height > 0 && entry.intersectionRect.height >= height * 0.48;
      if (visible && handheldView.matches) {
        enterCarton();
        thumbs();
      }
      if (!visible) endTurn();
      else if (rig && !pending) warmNeighbours(index);
    },
    { threshold: [0, 0.001, 0.15, 0.25, 0.4, 0.48] }
  ).observe(root);
}, .72);
