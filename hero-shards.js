function mountHeroShards() {
  const stage = document.querySelector('.hero-shards');
  const plates = [...stage.querySelectorAll('.crystal-plate')];
  const videos = plates.map(plate => plate.querySelector('video'));
  // A phone turned sideways still has the same decoder and bandwidth.
  const narrow = handheldView;
  const artSize = [1672, 941];
  const ns = 'http://www.w3.org/2000/svg';
  const surfaces = [];
  // Width/height and four diagonal supports of each sprite's alpha outline.
  const cuts = {
    1:[114/400,1.57,1.59,1.53,1.50], 2:[155/388,1.39,1.87,1.58,1.06],
    3:[106/400,1.56,1.51,1.41,1.50], 4:[126/400,1.62,1.50,1.45,1.49],
    5:[165/385,1.27,1.26,1.23,1.28], 7:[150/400,1.40,1.45,1.44,1.31],
    8:[124/400,1.47,1.48,1.27,1.38],
    9:[174/400,1.79,1.72,1.19,1.34], 10:[118/400,1.60,1.48,1.56,1.75],
    11:[200/400,1.18,1.30,1.79,1.72], 12:[121/400,1.49,1.27,1.67,1.72],
    13:[131/400,1.55,1.56,1.49,1.71], 14:[171/390,1.78,1.66,1.36,1.50],
    15:[151/400,1.14,1.76,1.71,.97], 16:[163/400,1.11,1.44,1.60,1.32],
  };
  const splinters = [
    // Art, parent, preferred position on its outline, nominal length and tilt.
    [1,0,.28,.99,225,64], [2,3,.40,.09,205,68], [4,1,.84,.74,183,54],
    [3,2,.96,.73,190,-37], [5,0,.57,.82,150,42], [8,3,-.34,.69,150,92],
    [11,2,-.04,.74,122,-19], [10,1,.61,.04,121,-119], [16,0,.45,.92,108,47],
    [7,3,.68,.03,113,71], [12,2,.40,1.03,103,-48], [9,1,1.02,.78,96,33],
    [13,0,.97,.30,94,74], [14,3,.18,.86,90,110],
    [3,0,.18,1.09,74,64], [5,2,.02,.91,64,-33], [4,1,.66,.92,74,49],
    [7,3,.82,-.04,65,61], [15,2,.85,1.02,62,-46], [2,1,.38,.03,57,-126],
    [1,0,.64,.75,58,54], [4,3,.30,.16,52,77],
  ].map(([art,parent,x,y,length,angle]) => {
    const [ratio,...corners] = cuts[art];
    return {
      art,parent,x:x+(Math.random()-.5)*.06,y:y+(Math.random()-.5)*.055,
      length,ratio,corners,angle:angle+(Math.random()-.5)*16,
      dx:(Math.random()-.5)*8,dy:(Math.random()-.5)*6,
      period:10+Math.random()*7,delay:-Math.random()*16,
    };
  });

  function rotate(x,y,degrees) {
    const a = degrees * Math.PI / 180;
    return [x*Math.cos(a)-y*Math.sin(a), x*Math.sin(a)+y*Math.cos(a)];
  }
  const cross = (a,b,c) => (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
  function hull(points) {
    const sorted = points.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
    function edge(ordered) {
      const result = [];
      for (const p of ordered) {
        while (result.length >= 2 && cross(result.at(-2),result.at(-1),p)<=0) result.pop();
        result.push(p);
      }
      result.pop();
      return result;
    }
    return edge(sorted).concat(edge([...sorted].reverse()));
  }
  // All obstacles are convex. Starting at the top-left vertex puts their
  // outgoing edge directions in sorted order, once per shape.
  function orderedEdges(poly) {
    let start = 0;
    for (let i=1; i<poly.length; i++) {
      const [x,y] = poly[i], [sx,sy] = poly[start];
      if (y < sy || (y === sy && x < sx)) start = i;
    }
    return poly.map((_,i) => {
      const [x,y] = poly[(start+i)%poly.length];
      const [u,v] = poly[(start+i+1)%poly.length];
      const angle = Math.atan2(v-y,u-x);
      return {x,y,angle:angle < 0 ? angle+2*Math.PI : angle};
    });
  }
  // Minkowski sum of an obstacle and a reflected footprint. Merging edges
  // avoids sorting a cloud of every pair of vertices for every trial.
  function forbiddenRegion(a,b) {
    const points = [];
    let i=0, j=0;
    while (i<a.length || j<b.length) {
      const p=a[i] || a[0], q=b[j] || b[0];
      points.push([p.x+q.x,p.y+q.y]);
      if (j===b.length || (i<a.length && p.angle<q.angle)) i++;
      else if (i===a.length || q.angle<p.angle) j++;
      else { i++; j++; }
    }
    return {points,box:bounds(points)};
  }
  const rectangle = (l,t,r,b) => [[l,t],[r,t],[r,b],[l,b]];
  function plateSweep(plate, index) {
    const style = getComputedStyle(plate);
    const number = key => parseFloat(style.getPropertyValue(key));
    const shape = optics[index].outline, box = bounds(shape);
    const w = plate.offsetWidth, h = plate.offsetHeight, x = plate.offsetLeft, y = plate.offsetTop;
    const poses = [[0,0,0], [number('--drift-x'),number('--drift-y'),number('--turn')],
      [number('--return-x'),number('--return-y'),number('--return-turn')]];
    return hull(poses.flatMap(([dx,dy,turn]) => shape.map(([u,v]) => {
      const [rx,ry] = rotate(((u-box.left)/box.width-.52)*w, ((v-box.top)/box.height-.56)*h, turn);
      return [x + .52*w + dx + rx, y + .56*h + dy + ry];
    })));
  }
  const display = stage.querySelector('.crystal-plates');
  const cluster = document.createElement('div');
  cluster.className = 'small-crystals';
  Object.assign(cluster.style, {animationName:'crystal-float', animationDuration:'13.4s',
    animationDelay:'-3.1s', animationDirection:'alternate', animationTimingFunction:'ease-in-out',
    animationIterationCount:'infinite'});
  cluster.style.setProperty('--turn','0deg');

  let layoutStamp = '';
  function placeSplinters() {
    const phone = matchMedia('(max-width:700px)').matches;
    const useSheet = narrow.matches;
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const shortScreen = h < w && useSheet;
    const portrait = phone && !shortScreen;
    const unit = portrait ? Math.min(w/950,h/1850,.6) : Math.min(w/1440,h/(shortScreen ? 1300 : 900),1.35);
    const clearanceX = phone ? 12 : Math.max(28,Math.min(53,innerWidth*.0345));
    const clearanceY = phone ? 12 : Math.max(20,Math.min(35,innerHeight*.0365));
    const travel = phone ? .65 : Math.min(1,Math.max(.65,unit));
    const driftX = 14*travel, driftY = 8*travel;
    const fixedObstacles = plates.map(plateSweep);
    const stageBox = stage.getBoundingClientRect();
    for (const el of document.querySelectorAll('.greet-word,.greet-line .english-caption,.greeting .overline,.greeting .manifesto,.portfolio-nav,.portfolio-header,#header-sound,.signature--desktop,.hero-bottom .explore')) {
      if (!phone && el.classList.contains('portfolio-header')) continue;
      const box = el.getBoundingClientRect();
      if (!box.width) continue;
      const y = el.closest('.portfolio-header,.music-wizard') ? box.top : box.top-stageBox.top;
      fixedObstacles.push(rectangle(box.left-stageBox.left-clearanceX, y-clearanceY,
        box.right-stageBox.left+clearanceX, y+box.height+clearanceY));
    }
    const bottomBar = document.querySelector('.hero-bottom').getBoundingClientRect();
    const divider = bottomBar.height ? bottomBar.top-stageBox.top : h;
    const stamp = [w,h,useSheet,divider,JSON.stringify(fixedObstacles)].join('|');
    if (stamp===layoutStamp) return;
    layoutStamp = stamp;
    // Neighbouring fragments share this main drift. Only their independent
    // sway contributes to spacing between them, so local trails can stay dense.
    const obstacles = fixedObstacles.filter(poly => poly.length).map(poly => orderedEdges(hull(poly.flatMap(([x,y]) =>
      [[x-driftX,y-driftY],[x+driftX,y+driftY]]))));
    const step = Math.max(5,Math.min(10,h/130));
    const result = [];
    // Keep the same facets and outline anchors on every screen.
    // A few larger cuts leave breathing room around the greeting on a phone.
    for (const spec of portrait ? splinters.slice(0,14) : splinters) {
      const plate = plates[spec.parent];
      const tx = plate.offsetLeft+plate.offsetWidth*spec.x;
      const ty = plate.offsetTop+plate.offsetHeight*spec.y;
      const dx = spec.dx*travel, dy = spec.dy*travel;
      for (const [scale,local] of [[1,true],[.90,true],[1,false],[.78,true],[.77,false],[.62,false],[.5,false]]) {
        const length = spec.length*unit*scale;
        // Four diagonal supports measured from the artwork's alpha keep the
        // beveled tips in the calculation without reserving empty corners.
        const [br,bl,tl,tr] = spec.corners;
        const contour = [[1,1-tr],[1,br-1],[br-1,1],[1-bl,1],
          [-1,bl-1],[-1,1-tl],[1-tl,-1],[tr-1,-1]];
        // Extra pixels cover the rim and rotation between extreme poses.
        const hw = length*spec.ratio/2+3.5, hh = length/2+3.5;
        const footprint = hull([-1,1].flatMap(s => contour.map(([x,y]) => {
          const [rx,ry] = rotate(x*hw,y*hh,spec.angle+2*s);
          return [rx+s*dx,ry+s*dy];
        })));
        // Each convex obstacle expanded by the reflected footprint is the
        // complete region forbidden to the moving fragment's center.
        const reflected = orderedEdges(footprint.map(([u,v]) => [-u,-v]));
        const forbidden = obstacles.map(poly => forbiddenRegion(poly,reflected));
        const bb = bounds(footprint);
        let nearest, best = Infinity;
        const edgeReach = Math.min(36,length*.23);
        const minX = Math.max(-bb.left-edgeReach,local && spec.parent%2===1 ? w*.48 : -Infinity);
        const maxX = Math.min(w-bb.left-bb.width+edgeReach,local && spec.parent%2===0 ? w*.52 : Infinity);
        // Every convex obstacle blocks one interval per scan line; choosing the
        // nearest point in the remaining gaps avoids testing a full pixel grid.
        const firstY = -bb.top-edgeReach;
        const lastY = divider-2-bb.top-bb.height-clearanceY-driftY;
        if (firstY>lastY || minX>maxX) continue;
        // Start at the anchor and work outwards. Once the vertical distance
        // alone exceeds our best score, no remaining row can improve it.
        const lastRow = Math.floor((lastY-firstY)/step);
        let up = Math.min(lastRow, Math.max(-1,Math.floor((ty-firstY)/step)));
        let down = up+1;
        while (up>=0 || down<=lastRow) {
          const above = down>lastRow || (up>=0 && ty-firstY <= step*(up+down)/2);
          const y = firstY + (above ? up-- : down++)*step;
          const verticalCost = (y-ty)**2;
          if (verticalCost>best) break;
          const spans = [];
          for (const {points,box} of forbidden) {
            if (y<box.top || y>box.top+box.height || maxX<box.left || minX>box.left+box.width) continue;
            let left=Infinity, right=-Infinity;
            for (let i=0;i<points.length;i++) {
              const [ax,ay]=points[i], [bx,by]=points[(i+1)%points.length];
              if ((ay<y && by<y) || (ay>y && by>y)) continue;
              if (ay===by) {left=Math.min(left,ax,bx);right=Math.max(right,ax,bx);continue;}
              const x = ax+(y-ay)*(bx-ax)/(by-ay);
              left=Math.min(left,x); right=Math.max(right,x);
            }
            if (right>=minX && left<=maxX) spans.push([left-.5,right+.5]);
          }
          spans.sort((a,b)=>a[0]-b[0]);
          spans.push([maxX+1,Infinity]);
          let start=minX;
          for (const [left,right] of spans) {
            const end=Math.min(maxX,left);
            if (end>=start) {
              const x = Math.max(start,Math.min(end,tx));
              const score = (x-tx)**2 + verticalCost;
              if (score<best || (score===best && y<nearest[1])) {best=score;nearest=[x,y];}
            }
            start=Math.max(start,right);
            if (start>maxX) break;
          }
        }
        if (!nearest) continue;
        const [x,y] = nearest;
        result.push({spec,x,y,length,dx,dy});
        obstacles.push(orderedEdges(footprint.map(([u,v])=>[x+u,y+v])));
        break;
      }
    }
    cluster.style.left = -driftX+'px';
    cluster.style.top = -driftY+'px';
    cluster.style.animationDuration = useSheet ? '5.8s' : '13.4s';
    cluster.style.setProperty('--drift-x',2*driftX+'px');
    cluster.style.setProperty('--drift-y',2*driftY+'px');
    const elements = [];
    for (const {spec,x,y,length,dx,dy} of result) {
      const url = 'assets/splinter-' + spec.art + '.webp';
      let piece = spec.element;
      if (!piece) {
        piece = spec.element = document.createElement('span');
        piece.className = 'small-crystal';
        if (spec.art >= 9) piece.classList.add('small-crystal--clear');
        piece.dataset.origin = plates[spec.parent].classList[1];
        piece.style.setProperty('--angle',spec.angle+'deg');
        piece.style.setProperty('--float-delay',spec.delay+'s');
      }
      // One small atlas on mobile, keeping the exact outlines of the desktop cuts.
      if (piece.dataset.sheet !== String(useSheet)) {
        piece.dataset.sheet = String(useSheet);
        if (useSheet) {
          const cell = spec.art - (spec.art > 6 ? 2 : 1);
          piece.style.setProperty('--cell', (cell % 5) * 25 + '% ' + Math.floor(cell / 5) * 50 + '%');
          piece.style.removeProperty('--facet');
          const tile = document.createElement('span');
          tile.className = 'facet-tile';
          piece.replaceChildren(tile);
        } else {
          piece.style.setProperty('--facet','url("'+url+'")');
          const image = document.createElement('img');
          image.alt = ''; image.draggable = false; image.src = url;
          piece.replaceChildren(image);
        }
      }
      piece.style.left=x+'px'; piece.style.top=y+'px';
      piece.style.setProperty('--float-time',spec.period*(useSheet ? .33 : 1)+'s');
      piece.style.height=length+'px'; piece.style.width=(length*spec.ratio)+'px';
      piece.style.setProperty('--float-x',dx+'px');
      piece.style.setProperty('--float-y',dy+'px');
      elements.push(piece);
    }
    if (!cluster.isConnected) display.append(cluster);
    if (elements.length!==cluster.childElementCount || elements.some((e,i)=>e!==cluster.children[i])) cluster.replaceChildren(...elements);
  }
  // Silhouettes and video apertures traced from the approved optics artwork.
  const optics = [
    {
      outline: [[0,0],[242,0],[549,109],[616,201],[619,210],[565,233],[61,448],[0,369]],
      aperture: [[85,0],[224,0],[375,88],[451,180],[231,264],[143,165]],
      fractures: 'M61 448l28-58 32-26 17-38m-51 77 21-12 29-31m481-150-73-22-35-26m43 30-37 10-28-4',
    },
    {
      outline: [[1142,423],[1259,224],[1338,176],[1605,65],[1573,268],[1293,418]],
      aperture: [[1321,238],[1577,101],[1547,262],[1330,379],[1303,349]],
      fractures: 'M1605 65l-39 57-8 26-31 38m44-69-27 11-20 18m-382 277 51-38 29-5 32-20m-63 31 23-30',
    },
    {
      outline: [[109,489],[113,485],[406,649],[482,720],[493,746],[441,834],[188,709],[159,642]],
      aperture: [[163,526],[394,657],[470,732],[441,779],[279,724],[203,675]],
      fractures: 'M113 485l37 63 23 16 14 35m-42-61 4 31 10 22m282 243-25-41-29-21-16-26m60 72 13-36-10-19',
    },
    {
      outline: [[1060,745],[1151,597],[1386,481],[1671,418],[1671,940],[1638,940],[1387,868],[1162,778]],
      aperture: [[1161,662],[1352,564],[1492,514],[1587,535],[1504,689],[1277,772],[1093,746]],
      fractures: 'M1060 745l64-31 26-24 43-19m-63 38 35 3 21-12m485-282-60 29-38 43-42 18m71-57-31 2-25 16',
    },
  ];

  function bounds(points) {
    const x = points.map(point => point[0]);
    const y = points.map(point => point[1]);
    const left = Math.min(...x), top = Math.min(...y);
    return {left, top, width: Math.max(...x)-left, height: Math.max(...y)-top};
  }
  const percent = n => (n*100).toFixed(3)+'%';
  function polygon(points, box) {
    return 'polygon('+points.map(([x,y]) => percent((x-box.left)/box.width)+' '+percent((y-box.top)/box.height)).join(', ')+')';
  }

  function preparePlate(plate, {outline, aperture, fractures}) {
    const box = bounds(outline);
    const opening = bounds(aperture);
    const media = plate.querySelector('.crystal-window');
    plate.style.aspectRatio = box.width+' / '+box.height;
    if (!CSS.supports('aspect-ratio: 1 / 1')) {
      plate.style.height = 'calc(var(--plate-size) * '+(box.height/box.width)+')';
    }
    plate.style.setProperty('--cut',polygon(outline,box));
    plate.style.setProperty('--aperture',polygon(aperture,box));
    plate.style.setProperty('--art-size',percent(artSize[0]/box.width)+' '+percent(artSize[1]/box.height));
    plate.style.setProperty('--art-position',percent(box.left/(artSize[0]-box.width))+' '+percent(box.top/(artSize[1]-box.height)));
    media.style.setProperty('--window-left',percent((opening.left-box.left)/box.width));
    media.style.setProperty('--window-top',percent((opening.top-box.top)/box.height));
    media.style.setProperty('--window-width',percent(opening.width/box.width));
    media.style.setProperty('--window-height',percent(opening.height/box.height));

    const stone = document.createElement('span');
    stone.className = 'crystal-stone';
    const detail = svg('svg', {viewBox:`${box.left} ${box.top} ${box.width} ${box.height}`, focusable:'false'});
    detail.append(svg('path',{
      d:fractures, fill:'none', stroke:'#d6defa', 'stroke-width':.9, 'stroke-opacity':.64,
      'stroke-linecap':'round', 'stroke-linejoin':'round'
    }));
    stone.append(detail);

    const rim = document.createElement('span');
    rim.className = 'crystal-rim';
    const path = outline.map(([x,y]) => ((x-box.left)/box.width*1000).toFixed(2)+' '+((y-box.top)/box.height*1000).toFixed(2));
    const stencil = '<svg xmlns="'+ns+'" viewBox="0 0 1000 1000" preserveAspectRatio="none"><path d="M'+path.join('L')+'Z" fill="none" stroke="white" stroke-width="3.3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>';
    rim.style.setProperty('--rim-mask','url("data:image/svg+xml,'+encodeURIComponent(stencil)+'")');
    const edge = document.createElement('span');
    edge.className = 'crystal-edge-light';
    // Keep the facets registered with the source silhouette, even as it
    // rotates. Long faces catch the key light differently from their ends.
    const bevel = svg('svg',{class:'crystal-bevel',viewBox:detail.getAttribute('viewBox'),display:'none'});
    const inset = outline.map(([x,y]) => [
      x*.87+(box.left+box.width*.5)*.13,
      y*.87+(box.top+box.height*.5)*.13
    ]);
    outline.forEach(([x,y],i) => {
      const next = (i+1)%outline.length;
      const [u,v] = outline[next];
      const light = (u-x + (v-y)*.6)/Math.hypot(u-x,v-y);
      bevel.append(svg('polygon',{
        points:[outline[i],outline[next],inset[next],inset[i]].join(' '),
        fill:light>0 ? (u>x ? '#d1faff' : '#ffc4ed') : '#32266f',
        opacity:.09+.16*Math.abs(light)
      }));
    });
    bevel.append(svg('polygon',{points:inset.join(' '),stroke:'#c1eaff','stroke-opacity':.46,'stroke-width':1.4,fill:'none'}));
    edge.append(bevel,rim);
    plate.append(stone, edge);
    return {surface:detail, outline};
  }

  function makeSurface(plate, video, tile = null) {
    const media = video.parentElement;
    const canvas = document.createElement('canvas');
    const tiled = tile !== null;
    canvas.className = tiled ? 'hero-tile' : 'crystal-film';
    // Each mobile tile fills every pixel, including the extended edges.
    const ctx = canvas.getContext('2d', {alpha:!tiled});
    if(!ctx) return () => {};
    media.append(canvas);
    let lastTime = -1;
    let lastWidth = 0, lastHeight = 0;
    let geometry;
    let sizeDirty = true, ready = false;
    if (tiled) new ResizeObserver(() => { sizeDirty = true; }).observe(plate);
    function frame(source = video, image = source) {
      if (source.readyState < 2 || !source.videoWidth || !source.videoHeight) return;
      let w = lastWidth, h = lastHeight;
      if (!tiled || sizeDirty) {
        const width = plate.clientWidth;
        const fit = Math.min(devicePixelRatio,tiled ? 2 : 1.18,(tiled ? source.videoWidth/2 : 670)/Math.max(1,width));
        w = Math.max(1,Math.round(width*fit));
        h = Math.max(1,Math.round(plate.clientHeight*fit));
        sizeDirty = false;
      }
      if(lastWidth!==w || lastHeight!==h) {
        canvas.width=w;
        canvas.height=h;
        lastWidth=w;
        lastHeight=h;
        const vw=source.videoWidth/(tiled ? 2 : 1), vh=source.videoHeight/(tiled ? 2 : 1);
        const fitInside=Math.min(w/vw,h/vh);
        const iw=Math.max(1,Math.round(vw*fitInside)), ih=Math.max(1,Math.round(vh*fitInside));
        const padX=(w-iw)/2,padY=(h-ih)/2;
        const extent=padX>0?w:h;
        const pad=Math.max(padX,padY)/extent;
        const shade=padX>0?ctx.createLinearGradient(0,0,w,0):ctx.createLinearGradient(0,0,0,h);
        for(const [stop,opacity] of [[0,.56],[pad,0],[1-pad,0],[1,.56]]) {
          shade.addColorStop(stop,'rgba(8,13,34,'+opacity+')');
        }
        geometry={iw,ih,padX,padY,vw,vh,shade};
        lastTime=-1;
      }
      if (lastTime === source.currentTime) return;
      lastTime=source.currentTime;
      const {iw,ih,padX,padY,vw,vh,shade}=geometry;
      // Keep the center at its source aspect ratio. Extend only the outermost
      // pixels into the facets so a product or subtitle is never painted twice.
      const sx=tiled ? (tile%2)*vw : 0, sy=tiled ? (tile>>1)*vh : 0;
      ctx.drawImage(image,sx,sy,vw,vh,padX,padY,iw,ih);
      if(padY>0) {
        ctx.drawImage(image,sx,sy,vw,1,0,0,w,padY+.5);
        ctx.drawImage(image,sx,sy+vh-1,vw,1,0,padY+ih-.5,w,padY+.5);
      } else if(padX>0) {
        ctx.drawImage(image,sx,sy,1,vh,0,0,padX+.5,h);
        ctx.drawImage(image,sx+vw-1,sy,1,vh,padX+iw-.5,0,padX+.5,h);
      }
      ctx.fillStyle=shade;
      ctx.fillRect(0,0,w,h);
      if (ready) return;
      ready = true;
      if (tiled) {
        canvas.classList.add('ready');
        media.classList.add('has-tile');
      } else media.classList.add('is-composited');
    }
    if (!tiled) video.addEventListener('loadeddata',()=>{if(!narrow.matches)frame()});
    return frame;
  }

  function svg(name, attributes) {
    const element=document.createElementNS(ns,name);
    for(const [key,value] of Object.entries(attributes)) element.setAttribute(key,value);
    return element;
  }
  const lightSurfaces = plates.map((plate,index)=>preparePlate(plate,optics[index]));
  const light = createCrystalLight(stage.querySelector('#crystal-light'),lightSurfaces,cluster);
  placeSplinters();
  let pendingLayout = 0;
  function queueLayout() {
    if (!pendingLayout) pendingLayout = requestAnimationFrame(() => {
      pendingLayout = 0;
      placeSplinters();
    });
  }
  const layoutObserver = new ResizeObserver(queueLayout);
  layoutObserver.observe(stage);
  layoutObserver.observe(document.querySelector('.greet-composition'));
  document.fonts.ready.then(queueLayout);
  stage.classList.add('is-ready');

  let active;
  let frameId=0;
  let lastDraw=0;
  function drawFilm(now) {
    frameId=0;
    if(!active || narrow.matches) return;
    if(now-lastDraw>=33) {
      for(const surface of surfaces) surface();
      lastDraw=now;
    }
    frameId=requestAnimationFrame(drawFilm);
  }
  function syncFilm() {
    cancelAnimationFrame(frameId);
    frameId=0;
    if(narrow.matches) return;
    if(!surfaces.length) {
      plates.forEach((plate,i)=>surfaces.push(makeSurface(plate,videos[i])));
    }
    for(const surface of surfaces) surface();
    if(active) frameId=requestAnimationFrame(drawFilm);
  }
  // One hardware decoder for the four mobile facets. The poster stays visible
  // until the first frame, including on browsers that require a user gesture.
  let mosaic, tiles, tickId, lastTileTime, atlas;
  function createMosaic() {
    mosaic = document.createElement('video');
    mosaic.className = 'hero-mosaic';
    mosaic.dataset.src = 'assets/mobile/hero-glass.mp4?v=glass2';
    mosaic.setAttribute('muted','');
    mosaic.setAttribute('playsinline','');
    mosaic.setAttribute('x5-video-player-type','h5-page');
    mosaic.disablePictureInPicture = true;
    mosaic.muted = mosaic.defaultMuted = mosaic.loop = mosaic.playsInline = true;
    mosaic.setAttribute('webkit-playsinline','');
    mosaic.setAttribute('x5-playsinline','');
    stage.append(mosaic);
    // Convert the decoder frame once. The four faces and their eight edge
    // extensions can then sample one RGB surface, including on Android WebView.
    atlas = document.createElement('canvas').getContext('2d', {alpha:false});
    tiles = plates.map((plate,i)=>makeSurface(plate,videos[i],i));
    // If even the MP4 header never arrives, retry once on a fresh request.
    // Never discard buffered footage or override an autoplay refusal.
    let headerTimer, retried = false;
    function tryFreshSource() {
      if (retried || !active || !narrow.matches || document.hidden || mosaic.readyState ||
          (mosaic.paused && !mosaic.error) || !mosaic.src.startsWith('http')) return;
      retried = true;
      stopTile();
      const replacement = new URL(mosaic.src);
      replacement.searchParams.set('retry','1');
      mosaic.src = replacement.href;
      mosaic.play().catch(()=>{});
    }
    function watchHeader() {
      clearTimeout(headerTimer);
      if (!retried && !mosaic.readyState && !mosaic.paused) headerTimer = setTimeout(tryFreshSource,4500);
    }
    mosaic.addEventListener('play', watchHeader);
    mosaic.addEventListener('progress', watchHeader);
    mosaic.addEventListener('pause', () => clearTimeout(headerTimer));
    mosaic.addEventListener('loadedmetadata', () => clearTimeout(headerTimer));
    mosaic.addEventListener('error', tryFreshSource);
    mosaic.addEventListener('playing', scheduleTile);
    mosaic.addEventListener('pause', () => { if (mosaic.paused) stopTile(); });
    function retry() {
      if (active && narrow.matches && mosaic.paused && mosaic.hasAttribute('src'))
        mosaic.play().catch(()=>{});
    }
    window.addEventListener('touchend', retry, {passive:true});
    window.addEventListener('pageshow',retry);
    window.addEventListener('online',retry);
    document.addEventListener('visibilitychange',()=>{if (!document.hidden) retry()});
  }
  function stopTile() {
    if (tickId == null) return;
    if (mosaic.cancelVideoFrameCallback) mosaic.cancelVideoFrameCallback(tickId);
    else cancelAnimationFrame(tickId);
    tickId = null;
  }
  function scheduleTile() {
    if (tickId != null || !active || !narrow.matches || mosaic.paused) return;
    tickId = mosaic.requestVideoFrameCallback ? mosaic.requestVideoFrameCallback(paintTiles) :
      requestAnimationFrame(paintTiles);
  }
  function paintTiles(now, metadata) {
    tickId = null;
    if (!active || !narrow.matches || mosaic.paused) return;
    // Without requestVideoFrameCallback the display clock can run at 120 Hz
    // even though the mosaic is 24 fps. Never convert the same frame twice.
    const mediaTime = metadata?.mediaTime ?? Math.floor(mosaic.currentTime * 24);
    if (mosaic.readyState >= 2 && mosaic.videoWidth && mediaTime !== lastTileTime && !movingOnPhone(now)) {
      lastTileTime = mediaTime;
      if (atlas) {
        if (atlas.canvas.width !== mosaic.videoWidth) atlas.canvas.width = mosaic.videoWidth;
        if (atlas.canvas.height !== mosaic.videoHeight) atlas.canvas.height = mosaic.videoHeight;
        atlas.drawImage(mosaic,0,0);
      }
      for (const paint of tiles) paint(mosaic, atlas?.canvas || mosaic);
    }
    scheduleTile();
  }
  function playClip(video) {
    if (!video.hasAttribute('src')) {
      const path = video.dataset.src;
      const pending = window.portfolioHeroFilm?.(path);
      if (pending) {
        pending.then(url=>{
          if(!active || narrow.matches !== (video === mosaic) || video.hasAttribute('src')) return;
          video.src = url;
          video.play().catch(()=>{});
        });
        return;
      }
      video.src = window.portfolioMedia?.(path) || path;
    }
    video.play().catch(()=>{});
  }
  function syncClips() {
    if (active && narrow.matches && !mosaic) createMosaic();
    if (mosaic) {
      if (active && narrow.matches) playClip(mosaic);
      else { stopTile(); mosaic.pause(); }
    }
    for (const video of videos) {
      if (active && !narrow.matches) playClip(video);
      else video.pause();
    }
    syncFilm();
  }
  narrow.addEventListener('change',()=>{
    placeSplinters();
    syncClips();
  });
  window.addEventListener('resize',()=>{
    if(!active && !narrow.matches) for(const surface of surfaces) surface();
  },{passive:true});

  return {
    light,
    setActive(next) {
      if (active===next) return;
      active=next;
      stage.classList.toggle('is-held',!active);
      syncClips();
    }
  };
}
