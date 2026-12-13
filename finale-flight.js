// The navigation doll and its charged form share one screen-space flight path.
const tau = Math.PI * 2;
export const smooth = (t, a, b) => {
  const x = Math.max(0, Math.min(1, (t-a)/(b-a)));
  return x*x*(3-2*x);
};
export const mix = (a,b,u) => a+(b-a)*u;

export function familiar(wizard, images) {
  const host = document.createElement('div');
  host.className = 'ep-flight';
  host.setAttribute('aria-hidden','true');
  host.innerHTML = '<canvas></canvas><div class="ep-familiar"><div class="ep-shade"></div></div>';
  const canvas = host.firstChild, ctx = canvas.getContext('2d');
  const spirit = host.lastChild, shade = spirit.firstChild;
  const doll = wizard.querySelector('.wizard-portrait').cloneNode(true);
  spirit.append(doll);
  shade.style.backgroundImage = 'url("assets/finale/shade.webp")';
  const palette = ['#76ffe0','#8eb4ff','#ffae79'];
  const marks = [images.gpt,images.gemini,images.claude];
  let w, h, unit, origin, last, trail = [], lastDraw = 0;
  function dock() {
    const r = wizard.querySelector('.wizard-portrait').getBoundingClientRect();
    return {x:r.left+r.width/2,y:r.top+r.height/2,size:r.width,angle:0,dark:0};
  }
  function resize() {
    w = innerWidth; h = innerHeight; unit = Math.min(w/1.43,h);
    const ratio = Math.min(1.3,devicePixelRatio,1850/w);
    canvas.width = Math.round(w*ratio); canvas.height = Math.round(h*ratio);
    ctx.scale(ratio,ratio);
    origin = dock();
  }
  function halo(x,y,r,color,opacity) {
    if (r<=0 || opacity<=0) return;
    ctx.globalAlpha = Math.min(1,opacity);
    const g = ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(.22,color+'85');g.addColorStop(1,color+'00');
    ctx.fillStyle = g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function charge(t, x, y) {
    const power = smooth(t,1.24,1.94)*(1-smooth(t,2.91,3.46));
    const flare = Math.exp(-(((t-2.91)/.19)**2));
    halo(x,y,unit*.33,'#7b42fa',power*.5);
    for (let i=0;i<3;i++) {
      const on = smooth(t,.68+i*.16,1.44+i*.16)*(1-smooth(t,2.88,3.43));
      if (on===0) continue;
      const a = -Math.PI*.5 + i*tau/3 + .34*(t-2.12)+.75*smooth(t,2.47,3.45);
      const radius = (0.32+.08*(1-on)-.20*smooth(t,2.7,3.43))*unit;
      const px=x+Math.cos(a)*radius*1.27,py=y+Math.sin(a)*radius*.85;
      const col=palette[i], size=unit*(.097+.012*Math.sin(t*4+i))*(.65+.35*on);
      // Recombine glowing filaments along the direction of the incoming charge.
      if (power>0) {
        for(let strand=0;strand<4;strand++){
          ctx.beginPath();
          for(let j=0;j<=52;j++){
            const f=j/52, k=Math.sin(f*Math.PI);
            const noise=Math.sin(15*f+strand*2+t*4)*.018+Math.sin(f*43-t*10+i)*.006+
              Math.sin(f*118+t*15+strand*11)*.003;
            const offset=k*unit*(noise+Math.cos(4*f+t*3+strand*6.1)*.039);
            const sx=mix(px,x,f)-Math.sin(a)*offset,sy=mix(py,y,f)+Math.cos(a)*offset;
            ctx.lineTo(sx,sy);
          }
          ctx.lineWidth=strand===0?unit*.013:unit*.00165;
          ctx.strokeStyle=strand===1?'#f1f8ff':col;
          ctx.globalAlpha=power*(strand===0?.12:strand===1?.94:.46);
          ctx.stroke();
        }
        for(let k=0;k<13;k++){
          const f=(t*1.53+k*.307)%1, off=.04*unit*Math.sin(4*f+t*3+k*.25)*Math.sin(f*Math.PI);
          halo(mix(px,x,f)-Math.sin(a)*off,mix(py,y,f)+Math.cos(a)*off,unit*.008,col,power);
        }
      }
      halo(px,py,size*1.32,col,on*.38);
      ctx.globalAlpha=on*.65;
      ctx.strokeStyle=col;
      ctx.lineWidth=.9;
      for (let j=0;j<3;j++) {
        const b=t*.59+j*tau/3;
        ctx.beginPath();ctx.arc(px,py,size*.77,b,b+1.8);ctx.stroke();
        ctx.beginPath();ctx.arc(px+Math.cos(b)*size*.77,py+Math.sin(b)*size*.77,2,0,tau);ctx.fillStyle=col;ctx.fill();
      }
      ctx.globalAlpha=on;
      if(marks[i].naturalWidth)ctx.drawImage(marks[i],px-size/2,py-size/2,size,size);
    }
    for(let i=0;i<108;i++){
      const f=(t*.53+i*.618)%1;
      const a=i*2.4+f*1.72;
      const r=unit*(.12+.29*(1-f)**2);
      const b=unit*(i%6===0?.003:.0014);
      ctx.globalAlpha=Math.sin(f*Math.PI)*power;
      ctx.fillStyle=palette[i%3];ctx.fillRect(x+Math.cos(a)*r,y+Math.sin(a)*r*.76,b,b);
    }
    halo(x,y,unit*.5,'#fbbaff',flare);
  }
  function slipstream(now,fade) {
    if (trail.length<3) return;
    const head=trail[trail.length-1],tail=trail[0];
    const power=smooth(Math.hypot(head.x-tail.x,head.y-tail.y),unit*.02,unit*.24)
      *(1-smooth(now-head.time,0,360))*fade;
    if (power<.001) return;
    // The filaments follow the actual flight path in both directions.
    // They fall behind on a tight turn, then collect at the new heading.
    ctx.lineJoin=ctx.lineCap='round';
    const colors=['#7143ef','#6976ff','#b279ff','#8cbfff','#dcbcff','#ffb4aa'];
    for(let j=0;j<colors.length;j++){
      const ribbon=ctx.createLinearGradient(tail.x,tail.y,head.x,head.y);
      ribbon.addColorStop(0,colors[j]+'00');
      ribbon.addColorStop(.68,colors[j]);
      ribbon.addColorStop(1,'#ded2ff');
      ctx.strokeStyle=ribbon;
      ctx.lineWidth=unit*[.052,.023,.01,.0035,.0016,.001][j];
      ctx.globalAlpha=power*[.055,.14,.21,.43,.65,.42][j];
      ctx.beginPath();
      let px=tail.x,py=tail.y;
      for(const p of trail){
        const u=(now-p.time)/480,a=now*.006-8*u+.62*j;
        const bend=unit*u*(1-u)*(.089*Math.sin(a)+.027*Math.sin(a*2.72+j));
        const x=p.x+bend*.68,y=p.y+bend;
        ctx.quadraticCurveTo(px,py,(x+px)*.5,(y+py)*.5);
        px=x;py=y;
      }
      ctx.lineTo(px,py);ctx.stroke();
    }
  }
  function draw(point, t, fade=1, boost=false) {
    last=point;
    const {x,y,size,angle,dark}=point;
    const now=performance.now();
    const show = size>0 && fade>.001;
    spirit.style.opacity=show?fade:0;
    spirit.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+angle+'rad) scale('+size/200+')';
    shade.style.opacity=dark;doll.style.opacity=1-dark;
    if (!boost && t>5.95 && !trail.length) {canvas.hidden=true;return}
    canvas.hidden=false;
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation='lighter';
    if((boost || t<5.2) && now-lastDraw>14) {
      trail.push({x,y,time:now});lastDraw=now;
    }
    trail=trail.filter(p=>now-p.time<480);
    slipstream(now,fade);
    for (const p of trail){
      const life=1-(now-p.time)/480;
      halo(p.x,p.y,unit*(1-.7*life)*.06,'#9755ff',life*.095*fade);
      const angle=p.time*.03;
      halo(p.x+Math.cos(angle)*18,p.y+Math.sin(angle)*15,3,Math.sin(angle)>.4?'#ffdd98':'#a4cfff',life*.88*fade);
    }
    if(!boost && t<3.5)charge(t,x,y);
    if(boost)halo(x,y,size*1.32,'#be97ff',Math.sin(dark*Math.PI)*.92);
    ctx.globalAlpha=1;
  }
  function paint(t,target){
    const fly=smooth(t,0,1.27), land=smooth(t,3.48,5.1);
    const x=mix(origin.x,w*.5,fly)+Math.sin(fly*Math.PI)*unit*.097;
    const y=mix(origin.y,h*.525,fly)+Math.sin(fly*tau)*unit*.046+Math.sin(t*3)*fly*unit*.012;
    const s=mix(origin.size,unit*.204,fly)*(1-.19*smooth(t,2.3,2.88)+.45*smooth(t,2.84,3.17));
    const dst=target || {x:w*.64,y:h*.48,size:unit*.15};
    const point={
      x:mix(x,dst.x,land)+Math.sin(land*Math.PI)*unit*.2,
      y:mix(y,dst.y,land)-Math.sin(land*Math.PI)*unit*.12,
      size:mix(s,dst.size,land),dark:smooth(t,2.78,3.04),
      angle:.28*Math.sin(fly*tau)+.28*Math.sin(land*tau)+.055*Math.sin(t*2.4)
    };
    draw(point,t,1-smooth(t,9.03,9.23)+smooth(t,11.57,12.25));
  }
  function back() {
    const from = {...(last || dock())};
    // During the staff close-up the familiar is off camera. Re-enter from the edge.
    from.x=Math.max(0,Math.min(w,from.x));
    from.y=Math.max(0,Math.min(h,from.y));
    const end = dock();
    return f=>{
      const u=smooth(f,0,1), spark=Math.sin(u*Math.PI);
      draw({
        x:mix(from.x,end.x,u)+spark*unit*.142,y:mix(from.y,end.y,u)-spark*unit*.074,
        size:mix(from.size,end.size,u)+spark*unit*.077,
        angle:mix(from.angle,0,u)-.42*Math.sin(u*tau),
        dark:from.dark*(1-smooth(f,.25,.68))
      },0,1,true);
    };
  }
  return {
    enter(){document.body.append(host);resize();last=origin;trail=[];},
    resize,paint,back,
    clear(){host.remove();trail=[];last=null}
  };
}
