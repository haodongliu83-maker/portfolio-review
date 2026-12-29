// A small local light field behind the text, on the same 4px pitch as the nav.
// Only the light turns. The dialogue, tail and button hit areas stay still.
function playChimeTide(surface,{ambient=false}={}) {
  const w=surface.clientWidth,h=surface.clientHeight;
  if (!w || !h) return;
  const canvas=document.createElement('canvas');
  // Oversample the fine dots so they don't twinkle as they turn on a 1x panel.
  const scale=2;
  canvas.width=Math.round(w*scale);
  canvas.height=Math.round(h*scale);
  const ctx=canvas.getContext('2d');
  if (!ctx) return;
  canvas.className='chime-tide';
  canvas.setAttribute('aria-hidden','true');
  surface.prepend(canvas);
  surface.setAttribute('data-tide','');

  // Flight captions intentionally pass clicks through to the work below.
  // Sample the pointer once per frame, without hit testing the caption itself.
  let dirty=false,inside=false,clientX,clientY,px=0,py=0;
  function point(e) {
    if (e.pointerType==='touch' && !ambient) return;
    clientX=e.clientX;
    clientY=e.clientY;
    dirty=true;
  }
  function leave() { dirty=inside=false; }
  surface.addEventListener('pointerdown',point,{passive:true});
  window.addEventListener('pointerup',leave);
  window.addEventListener('pointermove',point,{passive:true});
  window.addEventListener('blur',leave);
  document.documentElement.addEventListener('pointerleave',leave);

  function halo(x,y,rx,ry,color) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(rx,ry);
    const light=ctx.createRadialGradient(0,0,0,0,0,1);
    light.addColorStop(0,color);
    light.addColorStop(1,'transparent');
    ctx.fillStyle=light;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  // Leave room for the real audio waveform below the softer, wider light.
  const midline = ambient ? .35 : .57;
  let frame,last=performance.now(),t=0,x=w*.64,y=h*(ambient ? .35 : .58),angle=0,energy=0;
  const radius=Math.min(ambient?120:78,w*.34),depth=Math.min(44,h*.54);
  const span=ambient?120:76;
  function draw(now) {
    if (ambient && now>last && now-last<(inside?15:32)) {
      frame=requestAnimationFrame(draw);
      return;
    }
    const dt=Math.max(0,Math.min(.064,(now-last)*.001));
    last=now;
    if (dirty) {
      dirty=false;
      const b=surface.getBoundingClientRect();
      px=(clientX-b.left)/b.width;
      py=(clientY-b.top)/b.height;
      inside=px>=0 && px<=1 && py>=0 && py<=1;
    }
    const follow=1-Math.exp(-dt*(inside?15:5));
    energy+=((inside?1:0)-energy)*follow;
    t+=dt*(ambient ? .45+energy*.28 : 1+energy*.63);
    x+=((inside ? .06+.88*px : .5+.265*Math.sin(t*1.72+.52))*w-x)*follow;
    y+=((inside ? .08+.84*py : midline+.15*Math.sin(t*2.4))*h-y)*follow;
    // Keep the last heading when crossing the centre and turn via the short arc.
    const central=Math.hypot(px-.5,py-.5)<.085;
    const target=inside ? (central ? angle : Math.atan2(py-.5,px-.5)) : .095*Math.sin(t*1.9);
    const turn=target-angle;
    const step=Math.atan2(Math.sin(turn),Math.cos(turn))*follow;
    angle+=Math.max(-dt*8,Math.min(dt*8,step));

    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.globalAlpha=.78+.22*energy;
    halo(-14,8,radius*1.42,depth*1.6,'#427df8c0');
    halo(31,7*Math.sin(3*t),radius,depth*1.26,'#a465ffa0');
    halo(9*Math.sin(4*t),depth*.62,radius*.72,depth*.82,'#79e0ffae');

    // A travelling crest lifts the dot rows. Vary both size and luminance
    // without scaling the whole texture or changing the pitch at its edges.
    ctx.fillStyle='#d5efff';
    for (let u=-span;u<=span;u+=4) {
      const wave=Math.sin(u*.057-t*4.4),bend=wave*depth*(.18+.1*energy);
      const falloff=1-(u/radius)**2;
      if (falloff<=0) continue;
      for (let v=-56;v<=56;v+=4) {
        const mid=(v-bend)/depth;
        const weight=falloff-mid*mid;
        if (weight<=0) continue;
        const crest=.5+.5*Math.cos(u*.053+v*.084-4.9*t);
        ctx.globalAlpha=weight*(.37+.16*energy+.26*crest);
        ctx.beginPath();
        ctx.arc(u,v+bend*.38,.68+.17*weight+.12*crest,0,Math.PI*2);
        ctx.fill();
      }
    }
    frame=requestAnimationFrame(draw);
  }
  draw(last);
  return ()=>{
    cancelAnimationFrame(frame);
    surface.removeEventListener('pointerdown',point);
    window.removeEventListener('pointerup',leave);
    window.removeEventListener('pointermove',point);
    window.removeEventListener('blur',leave);
    document.documentElement.removeEventListener('pointerleave',leave);
    canvas.remove();
    surface.removeAttribute('data-tide');
  };
}
