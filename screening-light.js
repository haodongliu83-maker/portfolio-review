// Keep the listbox's own transform free for dragging and infinite scrolling.
function mountScreeningLights(room,screen,entries,reduced) {
  const compact=handheldView;
  const spill=document.createElement('span');
  spill.className='projection-light';
  spill.setAttribute('aria-hidden','true');
  for(let i=0;i<3;i++) spill.append(document.createElement('i'));

  const span=name=>{
    const node=document.createElement('span');
    node.className=name;
    return node;
  };
  const cards=entries.map((entry,index)=>{
    const leaf=span('film-leaf'),front=span('film-face'),back=span('film-back');
    back.setAttribute('aria-hidden','true');
    back.textContent=String(index+1).padStart(2,'0');
    const canvas=document.createElement('canvas');
    canvas.className='film-light';
    canvas.setAttribute('aria-hidden','true');
    front.append(canvas,...entry.childNodes);
    leaf.append(front,back);
    entry.replaceChildren(leaf);
    return {entry,leaf,canvas,index};
  });

  let raf=0,last=0,time=0,lit=false;
  const visible=new Set();
  const rows=new Map(cards.map(c=>[c.entry,c]));
  let size;
  // Every row has the same inner area. Allocate a bitmap only when its card
  // is first seen, and keep later resizes out of the draw loop's layout path.
  const cardSize=new ResizeObserver(records=>{
    size=records[0].contentRect;
    paint();
  });
  function prepare(card,w,h) {
    const {canvas}=card;
    const ctx=canvas.getContext('2d');
    if (!ctx) return;
    const scale=Math.min(1.5,devicePixelRatio||1);
    canvas.width=Math.round(w*scale);
    canvas.height=Math.round(h*scale);
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    const ramp=ctx.createLinearGradient(0,0,w,0);
    const stops=['#837bff00','#60acff','#67fbff','#8f98ff','#ec95ff','#93ebff'];
    for (const [j,p] of [.20,.36,.48,.66,.84,1].entries()) ramp.addColorStop(p,stops[j]);
    const points=Math.ceil(w/3)+1;
    const sheen=ctx.createLinearGradient(0,0,w,0);
    sheen.addColorStop(.23,'#fff0');
    sheen.addColorStop(.46,'white');
    sheen.addColorStop(.78,'#ffffffa0');
    sheen.addColorStop(1,'#fff0');
    Object.assign(card,{w,h,ctx,ramp,sheen,a:new Float32Array(points),b:new Float32Array(points)});
  }
  function paint() {
    if (!lit || !size?.width || !size.height) return;
    for (const card of visible) {
      if (card.w!==size.width || card.h!==size.height) prepare(card,size.width,size.height);
      if (card.ctx) paintFilmLight(card,time);
    }
  }
  // Only take the extra display ticks when both the measured draw and
  // preceding work fit comfortably in this frame. Every pass uses all strands.
  let drawCost=0;
  function tick(now) {
    const period=phoneRefresh.period();
    const start=performance.now();
    const fast=period<=11.2 && drawCost<period*.23 && start-now<period*.5;
    if (now-last>=phoneRefresh.interval(40,fast?1:2) && (fast || !movingOnPhone(now))) {
      time+=Math.min(65,now-last)/1000;
      last=now;
      paint();
      drawCost+=.2*(performance.now()-start-drawCost);
    }
    raf=requestAnimationFrame(tick);
  }
  function update() {
    lit=compact.matches && visible.size>0 && !document.hidden &&
      !document.documentElement.hasAttribute('data-portfolio-loading') && !document.querySelector('dialog[open]');
    room.toggleAttribute('data-lit',lit);
    if (!lit || reduced.matches) {
      cancelAnimationFrame(raf);
      raf=0;
      for (const {leaf} of cards) leaf.getAnimations().forEach(a=>a.finish());
    }
    if (!lit) return;
    // Entries may arrive together (direct link), or singly in either direction.
    const fresh=Array.from(visible).filter(c=>!c.entry.hasAttribute('data-turned'));
    fresh.sort((a,b)=>a.top-b.top);
    fresh.forEach(({entry,leaf},i)=>{
      entry.setAttribute('data-turned','');
      if (!reduced.matches) leaf.animate([
        {transform:'rotateX(-180deg) scale(.975)'},
        {transform:'rotateX(-88deg) scale(.96)',offset:.45},
        {transform:'rotateX(4deg)',offset:.82},
        {transform:'rotateX(0)'}
      ],{duration:430,delay:i*49,easing:'cubic-bezier(.37,.05,.19,1)',fill:'backwards'});
    });
    // Draw the strands before a new face turns towards the reader. The
    // regular clock can still yield to the rest of a rapid chapter turn.
    if (reduced.matches || fresh.length) paint();
    if (!reduced.matches && !raf) {
      last=performance.now();
      raf=requestAnimationFrame(tick);
    }
  }
  const visibility=new IntersectionObserver(records=>{
    for (const record of records) {
      const card=rows.get(record.target);
      card.top=record.boundingClientRect.top;
      if (record.intersectionRatio>=.24) visible.add(card);
      else visible.delete(card);
    }
    update();
  },{threshold:.24});
  function fit() {
    if (compact.matches) {
      screen.prepend(spill);
      cardSize.observe(cards[0].canvas);
      for (const {entry} of cards) visibility.observe(entry);
    } else {
      cardSize.disconnect();
      visibility.disconnect();
      visible.clear();
      spill.remove();
    }
    update();
  }
  const modalWatch=new MutationObserver(update);
  for (const d of document.querySelectorAll('dialog')) modalWatch.observe(d,{attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',update);
  window.addEventListener('portfolio:enter',update);
  reduced.addEventListener('change',update);
  compact.addEventListener('change',fit);
  fit();
}

// A fan of fine, crossing strands with a luminous core and a comb of vertical
// reflections. No second video, sound analysis or large offscreen texture.
function paintFilmLight({ctx,w,h,index,ramp,sheen,a,b},time) {
  ctx.clearRect(0,0,w,h);
  const t=time*(1.05+.06*(index%3))+index*1.68;
  const amp=Math.min(35,h*.215);
  const points=a.length-1;
  const x0=w*.21, step=(w-x0)/points;
  for (let i=0;i<=points;i++) {
    const u=i/points;
    const mid=h*.734+amp*(.17*Math.cos(7*u-t)-.13*Math.sin(4*u+t*.71));
    const wave=.57*Math.sin((7.3+index%3)*u+t)+.22*Math.cos(5*u-1.33*t);
    a[i]=mid+amp*(wave+.16*Math.sin(12*u-t*.88));
    b[i]=mid+amp*(-.66*wave+.39*Math.cos(9*u-t*.92));
  }
  ctx.strokeStyle=ramp;
  ctx.globalAlpha=.49;
  ctx.lineWidth=.82;
  ctx.beginPath();
  for (let i=0;i<=points;i++) {
    const x=x0+i*step;
    const comb=Math.abs(a[i]-b[i])*.23;
    ctx.moveTo(x,Math.min(a[i],b[i])-comb);ctx.lineTo(x,Math.max(a[i],b[i])+comb);
  }
  ctx.stroke();
  for (let j=0;j<=8;j++) {
    ctx.beginPath();
    for (let i=0;i<=points;i++) ctx.lineTo(x0+i*step,a[i]+(b[i]-a[i])*j/8);
    if (!j || j===8) {
      for(const width of [17,9,4]) {
        ctx.globalAlpha=.88/width;
        ctx.lineWidth=width;
        ctx.stroke();
      }
    }
    ctx.globalAlpha = !j ? 1 : j===8 ? .84 : .36;
    ctx.lineWidth = !j ? 1.25 : j===8 ? 1 : .6;
    ctx.stroke();
    if (!j) {
      ctx.strokeStyle=sheen;
      ctx.globalAlpha=.56;
      ctx.lineWidth=.48;
      ctx.stroke();
      ctx.strokeStyle=ramp;
    }
  }
}
