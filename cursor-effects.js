(() => {
  let singleton;
  window.createCrystalCursorEffects = () => {
    if (singleton) return singleton;
    const canvas = document.createElement('canvas');
    canvas.id = 'cursor-effects';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.setAttribute('inert', '');
    const ctx = canvas.getContext('2d', { alpha: true });
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const bursts = [], motes = [];
    const driftShapes = [4,2,1,3,4,2,0,3];
    const moteLimit = 320;
    const segmentLimit = 160;
    let host = document.body, frame = 0, lastBox = null;
    let lastInput = null, untilNext = 5, emission = 0;
    let metrics = null, atlas = null;

    // A single offscreen atlas keeps all facet shading and soft halos out of the render loop.
    const palette = [
      ['#ffe7a2','#ffbc51','#bf762d','#fff9df'],
      ['#a7faff','#69bfff','#3a62cc','#e2faff'],
      ['#edbbff','#b68aff','#7848d8','#fff0ff']
    ];
    const tile = 64;
    function makeAtlas() {
      const sheet = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(tile*5, tile*3) : document.createElement('canvas');
      sheet.width = tile*5; sheet.height = tile*3;
      const c = sheet.getContext('2d');
      function shape(points, color) {
        c.beginPath(); c.moveTo(...points[0]);
        for (const point of points.slice(1)) c.lineTo(...point);
        c.closePath(); c.fillStyle = color; c.fill();
      }
      for (let p=0; p<3; p++) {
        const [light,mid,deep,white] = palette[p];
        for (let kind=0; kind<5; kind++) {
          c.save(); c.translate(tile*kind+32,tile*p+32);
          const halo = c.createRadialGradient(0,0,0,0,0,26);
          halo.addColorStop(0,mid+'a0'); halo.addColorStop(.27,mid+'52'); halo.addColorStop(1,mid+'00');
          c.fillStyle = halo; c.fillRect(-27,-27,54,54);
          if (kind < 2 || kind===4) {
            const pts = kind === 4 ? [[-1,-24],[10,-5],[9,9],[1,20],[-9,6],[-6,-9]]
                      : kind === 0 ? [[-1,-23],[9,-4],[6,10],[0,20],[-8,7],[-7,-8]]
                                   : [[3,-19],[12,-3],[5,11],[-5,17],[-12,3],[-9,-9]];
            const junction = [-2,1];
            const colors = [light+'ea',mid+'ce',deep+'e8',mid+'cc',light+'bd',white+'fc'];
            for (let i=0;i<pts.length;i++) shape([pts[i],pts[(i+1)%pts.length],junction],colors[i]);
            c.lineWidth=1.25; c.strokeStyle=white; c.beginPath();
            c.moveTo(...pts[0]); c.lineTo(...junction); c.lineTo(...pts[2]); c.stroke();
            if (kind===4) {
              // Only the broad principal drops pick up an adjacent spectral reflection.
              shape([[-6,-9],[-2,1],[-7,1]],palette[(p+1)%3][0]+'dc');
              c.lineWidth=1.4;c.strokeStyle=light+'cf';c.beginPath();
              c.moveTo(...pts[1]);c.lineTo(...pts[2]);c.lineTo(...pts[3]);c.stroke();
            }
          } else if (kind === 2) {
            shape([[0,-20],[2,-3],[13,0],[2,2],[0,19],[-2,2],[-13,0],[-2,-2]],white);
            c.fillStyle='#ffffff'; c.beginPath(); c.arc(0,0,1.7,0,Math.PI*2); c.fill();
          } else {
            c.fillStyle=light; c.beginPath(); c.ellipse(0,0,4,6,0,0,Math.PI*2); c.fill();
          }
          c.restore();
        }
      }
      return sheet;
    }

    function measure() {
      const rect=canvas.getBoundingClientRect();
      const w=Math.max(1,Math.round(rect.width || innerWidth)), h=Math.max(1,Math.round(rect.height || innerHeight));
      const scale=Math.min(devicePixelRatio || 1,2.5,Math.sqrt(10000000/(w*h)));
      const bw=Math.max(1,Math.round(w*scale)), bh=Math.max(1,Math.round(h*scale));
      if (canvas.width!==bw || canvas.height!==bh) {
        canvas.width=bw; canvas.height=bh;
        lastBox=null;
      }
      metrics={x:rect.left,y:rect.top,w,h,dx:bw/w,dy:bh/h,dpr:devicePixelRatio};
      ctx.setTransform(metrics.dx,0,0,metrics.dy,-metrics.x*metrics.dx,-metrics.y*metrics.dy);
    }
    const invalidate = () => { metrics=null; };
    window.addEventListener('resize', invalidate);
    window.visualViewport?.addEventListener('resize', invalidate);
    function clear() {
      if (frame) cancelAnimationFrame(frame);
      frame=0; bursts.length=0; motes.length=0; endDrift();
      if (ctx && lastBox) ctx.clearRect(lastBox.l,lastBox.t,lastBox.r-lastBox.l,lastBox.b-lastBox.t);
      lastBox=null;
    }
    reduced.addEventListener('change', clear);
    document.addEventListener('visibilitychange', () => { if (document.hidden) clear(); });
    function setHost(el) {
      const next=el || document.body;
      if (next===host) return;
      clear(); host=next; metrics=null;
      if (canvas.isConnected) host.append(canvas);
    }
    function start() {
      if (!ctx || reduced.matches || document.hidden) return false;
      if (canvas.parentNode!==host) { host.append(canvas); invalidate(); }
      if (!atlas) atlas=makeAtlas();
      if (!frame) frame=requestAnimationFrame(draw);
      return true;
    }
    const rnd = (lo,hi) => lo+(hi-lo)*Math.random();
    function burst(x,y) {
      if (!Number.isFinite(x+y) || !start()) return;
      const bits=[];
      for (let i=0; i<72; i++) {
        const primary=i<8, kind=primary ? 4 : i<35 ? i%2 : i<52 ? 2 : 3;
        const angle=primary ? -2.82+.352*i+rnd(-.055,.055)
          : i%7===0 ? rnd(-Math.PI*.19,Math.PI*1.19) : -Math.PI*.5+((i*23%72)/72-.5)*2.95+rnd(-.24,.24);
        const speed=primary ? rnd(247,279) : kind<2 ? rnd(115,285) : rnd(67,294);
        bits.push({kind,p:i%3,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,
          gravity:rnd(280,480),drag:primary ? rnd(1.3,1.6) : rnd(.95,1.8),rot:rnd(-3.14,3.14),spin:rnd(-5,5),
          delay:primary ? 0 : rnd(0,.095), life:primary ? rnd(.90,1.00) : rnd(.62,1.00),
          size:primary ? rnd(24,29) : kind<2 ? rnd(8.5,17) : kind===2 ? rnd(6.5,14) : rnd(5,10)});
      }
      if (bursts.length===4) bursts.shift();
      bursts.push({x,y,time:performance.now(),bits});
    }
    function endDrift() { lastInput=null; untilNext=5; }
    function drift(x,y,time=performance.now()) {
      if (!Number.isFinite(x+y) || !ctx || reduced.matches || document.hidden) { endDrift(); return; }
      const last=lastInput;
      const now=Math.max(last?.time ?? 0,time);
      lastInput={x,y,time:now};
      if (!last) return;
      const dx=x-last.x, dy=y-last.y, distance=Math.hypot(dx,dy);
      if (distance<.01) return;
      const ux=dx/distance, uy=dy/distance;
      // An idle mouse sends no events. The next sweep is fresh even if the anchor is old.
      const since=Math.max(last.time,now-64);
      const minSpacing=distance/segmentLimit;
      let at=untilNext;
      while (at<=distance) {
        const t=at/distance, n=emission++, kind=driftShapes[n%driftShapes.length], principal=kind===4;
        const scatter=rnd(-8,8), side=rnd(-28,28), lag=rnd(6,12);
        const reverse=rnd(5,21);
        motes.push({
          x:last.x+dx*t-ux*lag-uy*scatter, y:last.y+dy*t-uy*lag+ux*scatter,
          vx:-ux*reverse-uy*side, vy:-uy*reverse+ux*side-rnd(14,25),
          time:since+(now-since)*t, p:n%3, kind, rot:rnd(-2,2), spin:rnd(-3.4,3.4),
          size:principal ? rnd(16,22) : kind===3 ? rnd(8,13) : rnd(8.5,14.5),
          life:principal ? rnd(.43,.57) : rnd(.30,.48)
        });
        at+=Math.max(minSpacing,principal ? rnd(16,24) : rnd(10,18));
      }
      untilNext=at-distance;
      if (motes.length>moteLimit) {
        // Thin the older part evenly so a fast turn keeps both arms of the trail.
        const older=Math.ceil(motes.length*2/3);
        let kept=0;
        for (let i=0;i<motes.length;i++) {
          if (i<older && i%2===0) continue;
          motes[kept++]=motes[i];
        }
        motes.length=kept;
      }
      if (motes.length && !frame) start();
    }
    function sprite(x,y,size,rotation,p,kind,opacity) {
      ctx.globalAlpha=Math.min(1,opacity);
      ctx.save(); ctx.translate(x,y); ctx.rotate(rotation);
      ctx.drawImage(atlas,kind*tile,p*tile,tile,tile,-size/2,-size/2,size,size);
      ctx.restore();
    }
    function inside(box,x,y,radius) {
      box.l=Math.min(box.l,x-radius); box.r=Math.max(box.r,x+radius);
      box.t=Math.min(box.t,y-radius); box.b=Math.max(box.b,y+radius);
    }
    function draw(now) {
      frame=0;
      if (!metrics || metrics.dpr!==devicePixelRatio) measure();
      if (lastBox) ctx.clearRect(lastBox.l,lastBox.t,lastBox.r-lastBox.l,lastBox.b-lastBox.t);
      const box={l:Infinity,r:-Infinity,t:Infinity,b:-Infinity};
      let alive=0;
      for (const q of motes) {
        const t=Math.max(0,(now-q.time)/1000);
        if (t>=q.life) continue;
        motes[alive++]=q;
        const age=t/q.life, x=q.x+q.vx*t, y=q.y+q.vy*t+74*t*t;
        const size=q.size*(1-.37*age), opacity=Math.min(1,(1-age)*1.85);
        sprite(x,y,size,q.rot+q.spin*t,q.p,q.kind,opacity);inside(box,x,y,size);
      }
      motes.length=alive;
      for (let i=bursts.length-1;i>=0;i--) {
        const b=bursts[i], age=Math.max(0,(now-b.time)/1000);
        if (age>1.1) { bursts.splice(i,1); continue; }
        if (age<.2) {
          const radius=27*(1-age/.2);
          sprite(b.x,b.y,radius,0,0,2,1-age/.2);inside(box,b.x,b.y,radius);
        }
        for (const q of b.bits) {
          const t=age-q.delay;
          if (t<0 || t>=q.life) continue;
          const progress=t/q.life, travel=-Math.expm1(-q.drag*t)/q.drag;
          const fall=Math.max(0,t-.31);
          const x=b.x+q.vx*travel,y=b.y+q.vy*travel+.5*q.gravity*t*t+155*fall*fall;
          const size=q.size*(1-(q.kind===4 ? .31 : .5)*progress);
          const opacity=Math.min(1,t*60+.24, Math.pow(1-progress,.72)*1.7);
          sprite(x,y,size,q.rot+q.spin*t,q.p,q.kind,opacity);inside(box,x,y,size);
        }
      }
      ctx.globalAlpha=1;
      lastBox=box.l<Infinity ? {l:Math.floor(box.l-2),t:Math.floor(box.t-2),r:Math.ceil(box.r+2),b:Math.ceil(box.b+2)} : null;
      if (bursts.length || motes.length) frame=requestAnimationFrame(draw);
    }
    singleton={ burst, drift, endDrift, clear, setHost };
    return singleton;
  };
})();
