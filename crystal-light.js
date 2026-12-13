// A grazing studio light. Optical highlights travel across the existing cut;
// the pointer never enters a crystal's position or transform calculation.
function createCrystalLight(canvas, plates, cluster) {
  const fragments = createSplinterLight(cluster);
  const foreground = document.querySelectorAll('.greet-word,.greeting .overline,.greeting .manifesto,.portfolio-nav,#header-sound,#header-sound-tip,.signature--desktop,.hero-bottom');
  let ctx, lamp, target, touched = 0, strength = 0, painted = false;
  let cssWidth = 0, cssHeight = 0, pixelRatio = 1;

  function aim(x, y, now) {
    if (!lamp || strength < .015) lamp = {x, y};
    target = {x, y};
    touched = now;
  }

  function clear() {
    if (ctx && painted) ctx.clearRect(0, 0, cssWidth, cssHeight);
    lamp = target = null;
    strength = 0;
    painted = false;
  }

  function reflection(x, y, width, thickness, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width, thickness);
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, 'rgba('+color+','+alpha+')');
    light.addColorStop(.4, 'rgba('+color+','+alpha*.66+')');
    light.addColorStop(1, 'rgba('+color+',0)');
    ctx.fillStyle = light;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  function lightPlate({surface, outline}, offset) {
    // The artwork SVG shares the actual animated crystal's coordinate system.
    const matrix = surface.getScreenCTM();
    if (!matrix) return;
    const points = outline.map(([x,y]) => ({
      x:matrix.a*x + matrix.c*y + matrix.e - offset.left,
      y:matrix.b*x + matrix.d*y + matrix.f - offset.top,
    }));
    const x = lamp.x-offset.left, y = lamp.y-offset.top;
    const reach = Math.min(220, Math.max(125, cssWidth*.145));
    const clip = new Path2D();
    points.forEach((p,i) => i ? clip.lineTo(p.x,p.y) : clip.moveTo(p.x,p.y));
    clip.closePath();
    let signedArea = 0;
    for (let i=0; i<points.length; i++) {
      const a=points[i], b=points[(i+1)%points.length];
      signedArea += a.x*b.y-b.x*a.y;
    }
    ctx.save();
    ctx.clip(clip);
    for (let i=0; i<points.length; i++) {
      const a=points[i], b=points[(i+1)%points.length];
      const dx=b.x-a.x, dy=b.y-a.y, length=Math.hypot(dx,dy);
      if (length<12) continue;
      const along = Math.max(0, Math.min(length, ((x-a.x)*dx+(y-a.y)*dy)/length));
      const distance = Math.hypot(a.x+dx*along/length-x, a.y+dy*along/length-y);
      if (distance>=reach) continue;
      const close = 1-distance/reach;
      const power = strength*close*close*(3-2*close);
      const span = Math.min(length*.8, 50+cssWidth*.055);
      const warm = dy*dx < 0;
      const rim = warm ? '255,225,178' : '187,240,255';
      const echo = warm ? '116,160,255' : '227,165,245';
      ctx.save();
      ctx.translate(a.x,a.y);
      ctx.rotate(Math.atan2(dy,dx));
      ctx.scale(1,signedArea>=0 ? 1 : -1);
      ctx.beginPath();
      ctx.rect(0,-1,length,34);
      ctx.clip();
      // A broad return from inside the bevel sits just behind the hard glint.
      reflection(along-12, 7, span, 16, echo, power*.49);
      reflection(along+7, 4, span*.85, 6, rim, power*.79);
      reflection(along, 1.4, span, 2.1, '255,250,235', power*.98);
      reflection(along+11, 10+4*(1-close), span*.64, 2.8, echo, power*.65);
      ctx.restore();
    }
    ctx.restore();
  }

  // A glint runs along the *real* bevel, smoothly rounding each corner.
  // Hits change its colour and length rather than jumping to a new location.
  function scoreLight({surface, outline}, index, offset, time, energy) {
    const matrix=surface.getScreenCTM();
    if (!matrix) return;
    const edges=outline.map(([x,y],i)=>{
      const [x2,y2]=outline[(i+1)%outline.length];
      const x0=matrix.a*x+matrix.c*y+matrix.e-offset.left;
      const y0=matrix.b*x+matrix.d*y+matrix.f-offset.top;
      const dx=matrix.a*(x2-x)+matrix.c*(y2-y),dy=matrix.b*(x2-x)+matrix.d*(y2-y);
      return {x:x0,y:y0,len:Math.hypot(dx,dy),angle:Math.atan2(dy,dx)};
    });
    const perimeter=edges.reduce((sum,e)=>sum+e.len,0);
    if (perimeter<1)return;
    const phase=(time*(.061+index*.008)+.286*index)%1;
    // The bell motif travels left, through the lower pair, then right.
    const note=[energy.left,energy.right,energy.pearl,energy.pearl*.65][index];
    const span=Math.min(112,perimeter*.064)*(1+.38*energy.voice+.28*note);
    const level=[energy.bass,energy.high,energy.mid,energy.bass][index];
    const power=Math.min(1,(.11 + .44*level + .32*energy.attack)*Math.min(1,(energy.bass+energy.mid+energy.high)*2)+.7*note);
    const tint=['126,203,255','231,172,255','114,230,255','253,184,165'][index];
    function trace(position, length, light, color, sparkle) {
      if(light<.012)return;
      let distance=(position-Math.floor(position))*perimeter;
      for(const e of edges) {
        const d=distance < -length ? distance+perimeter : distance>perimeter-length ? distance-perimeter : distance;
        distance-=e.len;
        if(e.len<1||d < -length || d > e.len+length)continue;
        ctx.save();
        ctx.translate(e.x,e.y);
        ctx.rotate(e.angle);
        ctx.beginPath();ctx.rect(0,-34,e.len,68);ctx.clip();
        reflection(d,0,length,26,color,.29*light);
        reflection(d,0,length*(.56+.38*level),5,color,.62*light);
        reflection(d,0,length*.59,1.9,'244,253,255',light);
        if(d>=0&&d<=e.len){
          reflection(d,0,3,16,'244,253,255',sparkle);
          if(note>.015)reflection(d,0,span*1.24,30,tint,.66*note);
        }
        ctx.restore();
      }
    }
    trace(index%2?phase:1-phase,span,power,tint,Math.min(1,energy.attack*.44+note));
    if(energy.chorus<.01)return;
    const orbit=Math.atan2(energy.travel,energy.relay)/(Math.PI*2);
    const position=orbit+.218*index;
    const side=index===0||index===2?1:-1;
    const pass=energy.chorus*(.66+.32*side*energy.relay)*(.66+.34*energy.voice);
    trace(position,span*1.48,pass,'133,220,255',pass*(.42+.58*energy.attack));
    trace(.48-position,span*.93,.75*energy.finale,'255,191,127',energy.finale*.59);
  }
  function draw(now, dt,energy) {
    const scored=energy && (energy.bass+energy.mid+energy.high+energy.chorus>.015);
    if(!lamp && !scored){ if(painted)clear(); return; }
    const level = target ? .72+.28*Math.exp(-(now-touched)/650) : 0;
    strength += (level-strength)*(1-Math.exp(-dt*(target ? 8 : 3.8)));
    if(!target&&strength<.012&&lamp){clear();if(!scored)return;}
    if (target) {
      const follow = 1-Math.exp(-dt*10);
      lamp.x += (target.x-lamp.x)*follow;
      lamp.y += (target.y-lamp.y)*follow;
    }
    if (!ctx) ctx=canvas.getContext('2d');
    if (!ctx) return;
    const offset = canvas.getBoundingClientRect();
    if (!offset.width || !offset.height) { clear(); return; }
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    if (cssWidth!==offset.width || cssHeight!==offset.height || pixelRatio!==ratio) {
      cssWidth=offset.width; cssHeight=offset.height; pixelRatio=ratio;
      canvas.width=Math.round(cssWidth*ratio); canvas.height=Math.round(cssHeight*ratio);
      ctx.setTransform(canvas.width/cssWidth,0,0,canvas.height/cssHeight,0,0);
    }
    ctx.clearRect(0,0,cssWidth,cssHeight);
    ctx.globalCompositeOperation='screen';
    if(scored)plates.forEach((plate,index)=>scoreLight(plate,index,offset,energy.time,energy));
    if(lamp){
      plates.forEach(plate => lightPlate(plate,offset));
      fragments.draw(ctx,lamp.x,lamp.y,strength,offset.left,offset.top);
    }
    // Let the reflected light fall off before it reaches the lettering.
    ctx.save();
    ctx.globalCompositeOperation='destination-out';
    ctx.fillStyle='#000';
    ctx.shadowColor='#000';
    ctx.shadowBlur=scored ? 0 : 9*pixelRatio;
    for (const label of foreground) {
      const box=label.getBoundingClientRect();
      if (!box.width || (!scored && (lamp.x<box.left-350 || lamp.x>box.right+350 ||
          lamp.y<box.top-350 || lamp.y>box.bottom+350))) continue;
      ctx.fillRect(box.left-offset.left-2,box.top-offset.top-2,box.width+4,box.height+4);
    }
    ctx.restore();
    painted=true;
  }
  return {aim, draw, leave() { target=null; }, clear};
}
