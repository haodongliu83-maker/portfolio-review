// Each landing is relative to the live artwork. The dock never changes its
// hit area. Only the illustration, its gaze and its gloved hands travel.
function createChimeFlight(button,acting,afterTrip) {
  const route = button.querySelector('.chime-route');
  const hand = button.querySelector('.chime-point');
  const face = button.querySelector('.chime-face');
  const resting = button.querySelector('.chime-rest');
  const waving = button.querySelector('.chime-wave');
  const clamp = (x, a, b) => Math.max(a,Math.min(b,x));
  const mix = (a, b, p) => a+(b-a)*p;
  const smooth = p => p*p*(3-2*p);
  const hump = p => Math.sin(Math.PI*p)**2;
  const rect = selector => document.querySelector(selector)?.getBoundingClientRect();
  let group = null;

  function landing(key, width, height, size) {
    let side = Math.min(size*1.52, width*.196, height*.19, 225);
    const to = (r, u, v, dx, dy) => {
      if (!r?.width || !r.height) return;
      const x = r.left+r.width*u, y = r.top+r.height*v;
      if (y<0 || y>height || x<0 || x>width) return;
      return {x:x+dx*side, y:y+dy*side, aims:[[x,y]]};
    };
    let pose;
    switch (key) {
      case 'commerce': {
        const titles = [...document.querySelectorAll('.commerce-portals .portal-title')].map(el=>el.getBoundingClientRect());
        if (titles.length!==2 || !titles.every(r=>r.width)) return;
        const [l,r] = titles;
        const stacked=Math.abs(l.top-r.top)>side;
        pose = {x:stacked?width*.78:(l.right+r.left)/2, y:stacked?(l.bottom+r.top)/2:l.top-side*.39,
          aims:titles.map(t=>[t.left+t.width/2,t.top+t.height/2])};
        break;
      }
      case 'render': {
        const stage=rect('.render-turntable');
        const gallery=rect('.render-gallery');
        pose = to(stage,.73,.23,.92,-.66);
        if (pose && gallery?.width) {
          const subtitle=rect('#render-name');
          pose.x=stage.right-side*.47;
          pose.y=Math.max(subtitle.bottom+side*.52,stage.top+side*.4);
        }
        break;
      }
      case 'ai-video':
        pose = to(rect('.screening-next'),.5,.5,-.4,-.93);
        break;
      case 'manuals': {
        // Make room for the line above the caption, clear of the reading
        // key and both arrows. Keep pointing at the actual touch target.
        const key=rect('#manuals .manual-read');
        if(!key?.width)return;
        side=Math.min(side,Math.max(39,(width-key.right-9)*.83),key.height*1.25);
        pose=to(key,.78,.5,.69,0);
        const copy=rect('#manuals .manual-spread');
        if (pose && copy?.width) {
          const narrow=height<=650 && height>width;
          pose.y=copy.top-side*(narrow ? .43 : .64);
          pose.x=Math.min(width-side*.78,copy.right-side*.71);
        }
        break;
      }
      case 'packaging': {
        const action=rect('#pkg-toggle');
        if(!action?.width)return;
        side=Math.min(side,action.height*1.06,action.left*.80);
        pose=to(action,.28,.5,-.67,0);
        const hint=rect('#packaging .carton-hint');
        const label=rect('#packaging .caption');
        if (pose && label?.width) {
          const across=height<=500 && width>height;
          const above=across ? rect('#packaging .scene').top : hint?.height ? Math.min(hint.top,label.top) : label.top;
          pose.y=above-side*(height<=650 && !across ? .46 : .65);
          pose.x=Math.max(46+side*.54,action.left+side*.06);
        }
        break;
      }
      case 'gallery': {
        const deck=rect('.domestic-page:not([hidden]) .deck-stage');
        if (deck?.width) {
          // The work page translates horizontally on its way in. Use the
          // stable offset from the page, even before that slide finishes.
          const page=rect('.domestic-page:not([hidden])');
          side=Math.min(side,Math.max(size*1.2,(deck.left-page.left)*.8));
          const arrow=rect('.domestic-page:not([hidden]) .deck-stage .deck-next');
          const target=arrow?.width && arrow.bottom<height ? arrow : deck;
          const y=target===deck ? Math.min(height-side*.7,deck.bottom-side*.6) : target.top-side*.62;
          pose={x:Math.min(width*.84,deck.right-page.left-side*.47),y,
            aims:[[target.right-page.left-16,Math.min(height-10,target===deck?y+side*.57:target.top+target.height*.5)]]};
        }
        break;
      }
    }
    if (!pose) return;
    if (width>height && height<=500 && (key==='manuals' || key==='packaging')) {
      const paper=key==='manuals';
      const heading=rect(paper?'#manuals .print-title':'#packaging .carton-title');
      const row=rect(paper?'#manuals .manual-spread':'#packaging .scene');
      // Landscape uses the right-hand column. Keep the hat off its page
      // count, with the line between heading and controls.
      const gap=row.top-heading.bottom;
      side=clamp(gap*.84,32,49);
      pose.x=paper ? row.right-side*.94 : row.left+side*.88;
      pose.y=(heading.bottom+row.top)/2;
    }
    pose.x = clamp(pose.x,side*.55,width-side*.55);
    const top=side*.57+10;
    pose.y = clamp(pose.y,top,height-side*.56);
    pose.size=side;
    return pose;
  }

  function finish() {
    if (!group) return;
    const previous=group;
    group=null;
    previous.animations.forEach(animation=>animation.cancel());
    cancelAnimationFrame(previous.frame);
    acting.stop();
    previous.observer?.disconnect();
    previous.stopTide?.();
    previous.dust?.remove();
    button.removeAttribute('data-flying');
    afterTrip();
  }

  // Offsets in screen space: lens crossing, approach arc, peel, return arc,
  // bank, and the time spent gliding past the camera. Keep the first reveal
  // central and roomy, then alternate the approach on subsequent trips.
  const routes=[
    [.00, .00,  .05, -.05,  .085,  12, .49],
    [-.055,.025, .115,.075, -.051, 17, .46],
    [.055,-.014,-.078,-.095, .069,-13, .53],
    [-.025,.045, -.05, .126, -.1, -14, .48],
    [.035,.022, .102,-.103, -.095,  16, .51],
    [-.064,-.01, .07, -.082, .061,  -9, .53],
    [.026,-.033,-.09, .088, .111, -17, .46],
    [-.027,.013, .014, .13, -.064, 15, .52]
  ];
  const chooseRoute=chimeChoice(routes.slice(1));
  let firstTrip=true;
  const cubic=(a,b,c,d,t)=>mix(mix(mix(a,b,t),mix(b,c,t),t),mix(mix(b,c,t),mix(c,d,t),t),t);

  // When leaving a chapter, bank back from the actual on-screen position.
  // A new destination may interrupt this return without queuing another flight.
  function cancel(immediate=false) {
    if (!group) return;
    if (immediate) {finish();return;}
    if (group.returning) return;
    const current=getComputedStyle(route).transform;
    if(current==='none') {finish();return;}
    const matrix=new DOMMatrixReadOnly(current);
    const scale=Math.hypot(matrix.a,matrix.b);
    const tilt=Math.atan2(matrix.b,matrix.a)*180/Math.PI;
    const x=matrix.e,y=matrix.f;
    finish();
    const distance=Math.hypot(x,y);
    if (distance<3) return;
    const keys=[];
    for(let i=0;i<=24;i++) {
      const t=i/24,s=1-(1-t)**2.3,k=hump(t);
      const arc=Math.min(42,distance*.11)*k;
      keys.push({transform:transform(x*(1-s)+Math.sign(x)*arc,y*(1-s)+arc*.23,
        tilt*(1-s)-Math.sign(x)*k*8,mix(scale,1,s))});
    }
    const motion=route.animate(keys,{duration:Math.min(385,210+distance*.32)});
    button.dataset.flying='return';
    group={animations:[motion],returning:true};
    motion.onfinish=()=>{if(group?.animations[0]===motion) finish();};
  }
  const transform=(x,y,angle,scale)=>'translate3d('+x+'px,'+y+'px,0) rotate('+angle+'deg) scale('+scale+')';

  function fly(key, done, onCaption) {
    const w=document.documentElement.clientWidth, h=innerHeight;
    const r=button.getBoundingClientRect();
    if (!r.width || h<310) return false;
    const end=landing(key,w,h,r.width);
    if (!end) return false;
    finish();
    const start={x:r.left+r.width/2,y:r.top+r.height/2};
    const dx=end.x-start.x, dy=end.y-start.y;
    const length=Math.hypot(dx,dy);
    const turn=dx>0 ? 1 : -1;
    const zoom=end.size/r.width;
    const close=Math.min(r.width*4.4,h*.43,w*.302,466)/r.width;
    const [xBias,yBias,arc,peel,home,bank,peak]=firstTrip?routes[0]:chooseRoute();
    firstTrip=false;
    const out=clamp(820+length*.2,850,1020);
    const hold=end.aims.length===2 ? 1650 : 1340;
    const back=out*.68, total=out+hold+back;
    const list=[];
    const dust=document.createElement('span');
    dust.className='chime-comets';
    dust.setAttribute('aria-hidden','true');
    button.insertBefore(dust,route);
    button.dataset.flying=key;
    const trip=group={animations:list,dust};
    function animate(node,frames,duration=total,delay=0) {
      const a=node.animate(frames,{duration,delay,easing:'linear',fill:'both'});
      list.push(a);
      return a;
    }
    const lensX=w*(.515+xBias),lensY=h*(.456+yBias);
    const span=Math.min(w,h*1.82,1750);
    // Use the same tangent on either side of the lens. The hands and eyes
    // have a brief moment on camera, but travel never stops at the close-up.
    function poseAt(ms) {
      let x,y,tilt,scale;
      if (ms<out) {
        const t=ms/out,s=smooth(t),k=hump(t);
        const glide=Math.sin(Math.PI*t);
        const pass=turn*span*.046;
        const cam=smooth(peak);
        if(s<cam){
          const q=s/cam;
          x=cubic(start.x,start.x+arc*span,lensX-pass*cam,lensX,q);
          y=cubic(start.y,start.y+h*.24,lensY-h*.112*cam,lensY,q);
        } else {
          const q=(s-cam)/(1-cam);
          x=cubic(lensX,lensX+pass*(1-cam),end.x+peel*span,end.x,q);
          y=cubic(lensY,lensY+h*.112*(1-cam),end.y+h*.085,end.y,q);
        }
        const f=t<peak?t/peak:(1-t)/(1-peak);
        const lens=smooth(f);
        scale=mix(t<peak?1:zoom,close,lens*(1.58-.58*lens));
        tilt=bank*Math.sin(2*Math.PI*t)*glide+turn*(3*k+4*Math.sin(3*Math.PI*t)*k);
      } else if(ms<=out+hold) {
        const t=(ms-out)/hold, beat=end.aims.length*t;
        const pulse=hump(beat),lift=hump(t);
        const sign=Math.sign(end.aims[Math.min(Math.floor(beat),end.aims.length-1)][0]-end.x);
        x=end.x+sign*pulse*end.size*.044;
        y=end.y-end.size*(pulse*.039+.016*lift);
        scale=zoom*(1+.032*pulse);
        tilt=sign*(4*pulse+1.4*Math.sin(4*Math.PI*beat)*pulse);
      } else {
        const t=(ms-out-hold)/back, s=smooth(t), rise=hump(t);
        x=cubic(end.x,end.x+home*span*1.52,start.x-home*span*.61,start.x,s);
        y=cubic(end.y,end.y+Math.min(49,h*.059),start.y+h*.052,start.y,s);
        scale=mix(zoom,1,s)-.16*rise;
        tilt=(-turn*7+Math.sign(home)*10*Math.sin(2*Math.PI*t))*rise;
      }
      const margin=scale*r.width*.49;
      x=clamp(x,margin+2,w-margin-2);
      y=clamp(y,margin+2,h-margin-2);
      return {x:x-start.x,y:y-start.y,scale,tilt};
    }
    const frames=[];
    for(let i=0;i<=180;i++){
      const p=i/180,{x,y,scale,tilt}=poseAt(total*p);
      frames.push({offset:p,transform:transform(x,y,tilt,scale)});
    }
    const journey=animate(route,frames);
    journey.onfinish=()=>{
      if (group!==trip) return;
      finish();
      done();
    };
    acting.perform('closeup',out*.76,out*.10);
    // The actor is independent of the flight path. Compress before launch,
    // stretch through the dive, spring once on the landing and once at home.
    const keys=(items,make)=>items.map(([ms,...args])=>({offset:ms/total,
      easing:'cubic-bezier(.32,0,.23,1)',...make(...args)}));
    const lift=out+hold;
    animate(button.querySelector('.chime-actor'),keys([
      [0,1],[out*.084,.85],[out*.23,1.115],[out*peak,.98],[out*.68,1.02],
      [out*.92,1.064],[out,.912],[out+115,1.043],[out+273,1],
      [lift-98,1],[lift,.883],[lift+back*.19,1.115],[lift+back*.54,1],
      [lift+back*.81,.93],[lift+back*.91,1.04],[total,1]
    ],v=>({scale:(1/Math.sqrt(v))+' '+v})));
    for (const [name,amount,lag] of [['cap',-3,.015],['bell',27,.054],['tail',-22,.031]]) {
      const bend=amount*Math.sign(bank);
      animate(button.querySelector('.chime-'+name),keys([
        [0,0],[out*(.22+lag),bend],[out*(.5+lag),-bend*.54],[out*(.75+lag),bend*.81],
        [out,bend*-.35],[out+180,0],[lift-95,0],[lift+back*(.22+lag),-bend],
        [lift+back*(.63+lag),bend*.78],[lift+back*.89,-bend*.42],[total,0]
      ],v=>({rotate:v+'deg'})));
    }
    const points=[], looks=[], syllables=[],palms=[[],[]];
    end.aims.forEach(([tx,ty],i)=>{
      const angle=Math.atan2(ty-end.y-end.size*.11,tx-end.x);
      const sign=Math.cos(angle)<0 ? -1 : 1;
      const segment=hold/end.aims.length;
      const startAt=out-46+segment*i;
      // Fold the idle mitten away and extend the index finger on the
      // corresponding side. The offset is local to the floating wrist.
      for (const [p,reach,alpha,spark] of [
        [0,0,0,0],[.12,.62,.93,0],[.25,1.08,1,0],[.34,.94,1,1],
        [.48,1,1,.32],[.61,1.12,1,1],[.74,.98,1,.15],[.85,.83,.94,0],[1,0,0,0]
      ]) {
        const offset=(startAt+p*segment)/total;
        const angleNow=angle+sign*(1-reach)*.42;
        points.push({offset,opacity:alpha,'--spark':String(spark),transform:
          'translateY(-50%) rotate('+angleNow+'rad) translateX('+(45+reach*29)+'%) scale('+
          (.42+reach*.58)+','+sign*(.59+.41*reach)+')'});
        looks.push({offset:offset-.061*segment/total,translate:(Math.cos(angle)*11*reach)+'% '+(Math.sin(angle)*17*reach)+'%'});
        palms.forEach((keys,j)=>keys.push({offset,opacity:j===(sign<0?0:1) ? 1-alpha : 1}));
      }
      // Two little phrases, with a rest before the finger changes sides.
      for(const [p,open] of [[0,0],[.12,.72],[.24,.08],[.36,1],[.49,.1],[.66,.62],[.79,.04],[1,0]]) {
        syllables.push({offset:(startAt+p*segment)/total,scale:(1-.18*open)+' '+(1+1.08*open)});
      }
    });
    animate(face.querySelector('b'),syllables);
    animate(hand,points);
    animate(face,looks);
    animate(waving,palms[0]);
    animate(resting,palms[1]);

    // One short line belongs to the pointing pose. No second pop-up at
    // the dock. The full set of actions is still accessible on hover.
    const speech=document.createElement('span');
    speech.className='chime-aside';
    const words={
      commerce:key==='commerce' && Math.abs(end.aims[0][1]-end.aims[1][1])>end.size ? ['上面逛国内，','下面看海外。'] : ['左边逛国内，','右边看海外。'],
      render:['按住模型，转一圈！'],
      'ai-video':['点这里，换一部。'],
      manuals:['点这里看内页。'],
      packaging:[document.getElementById('pkg-toggle')?.getAttribute('aria-pressed')==='true'
        ? '点「折回成盒」还原。' : '点「展开包装」试试。'],
      gallery:['左右拖一拖，还有副图。']
    };
    const line=words[key];
    for (const [i,text] of line.entries()) {
      const word=document.createElement('span');
      word.textContent=text;
      speech.append(word);
      if (line.length>1) {
        const light={color:'#e2f7ff',textShadow:'0 0 10px #83caff99'},dim={color:'#bdc7e2'};
        animate(word,i ? [dim,{...dim,offset:.45},{...light,offset:.55},light]
          : [light,{...light,offset:.45},{...dim,offset:.55},dim],hold,out);
      }
    }
    dust.append(speech);
    // The approach lasts at least 850 ms. Use its first normal layout
    // pass for the caption's measured box instead of forcing a reflow here.
    function placeSpeech(bw,bh) {
      let cx=end.x,cy=end.y-end.size*.64-bh/2;
      let side='top';
      const space=end.size*.59+bw/2;
      if (key==='packaging') {cx=end.x+space;cy=end.y;side='right'}
      else if (key==='manuals' || end.x-space-bw*.5>17) {cx=end.x-space;cy=end.y;side='left'}
      else if (end.x+space+bw*.5<w-12) {cx=end.x+space;cy=end.y;side='right'}
      const x=clamp(cx,bw*.5+41,w-bw*.5-12),y=clamp(cy,bh*.5+12,h-bh*.5-12);
      speech.dataset.side=side;
      speech.style.left=(x-r.left-bw/2)+'px';
      speech.style.top=(y-r.top-bh/2)+'px';
      speech.style.setProperty('--tip',clamp(end.x-x+bw/2,24,bw-24)+'px');
    }
    if (window.ResizeObserver) {
      trip.observer=new ResizeObserver(([entry])=>{
        if(group!==trip) return;
        const box=entry.borderBoxSize?.[0];
        placeSpeech(box?.inlineSize || speech.offsetWidth,box?.blockSize || speech.offsetHeight);
      });
      trip.observer.observe(speech);
    } else placeSpeech(speech.offsetWidth,speech.offsetHeight);
    animate(speech,[
      {opacity:0,transform:'translateY(7px) scale(.83)'},
      {opacity:1,transform:'translateY(-1px) scale(1.038)',offset:.105},
      {opacity:1,transform:'none',offset:.17},
      {opacity:1,transform:'none',offset:.905},
      {opacity:0,transform:'translateY(4px) scale(.93)'}
    ],hold+28,out-64);

    // Sample the actual tail in local pixels, including banking and zoom.
    // The silk and the little pin sparks use the journey clock, so even a
    // dropped frame cannot separate the wake from the character.
    function wake(startTime,duration,linger) {
      const samples=[];
      const step=1000/120;
      for(let t=0;t<=duration;t+=step) {
        const {x,y,scale,tilt}=poseAt(startTime+t);
        const angle=tilt*Math.PI/180;
        const drop=r.height*scale*.385;
        samples.push({x:x-Math.sin(angle)*drop,y:y+Math.cos(angle)*drop,k:scale});
      }
      const left=Math.floor(Math.min(...samples.map(p=>p.x))-32);
      const top=Math.floor(Math.min(...samples.map(p=>p.y))-32);
      const width=Math.ceil(Math.max(...samples.map(p=>p.x))-left+32);
      const height=Math.ceil(Math.max(...samples.map(p=>p.y))-top+32);
      const sheet=document.createElement('canvas');
      sheet.style.cssText='position:absolute;pointer-events:none;left:'+(left+r.width/2)+
        'px;top:'+(top+r.height/2)+'px;width:'+width+'px;height:'+height+'px';
      const dpr=Math.min(devicePixelRatio,1.4,Math.sqrt(720000/(width*height)));
      sheet.width=Math.round(width*dpr);sheet.height=Math.round(height*dpr);
      const ctx=sheet.getContext('2d');
      if(!ctx) return;
      ctx.scale(dpr,dpr);ctx.translate(-left,-top);
      ctx.globalCompositeOperation='lighter';
      let previousBounds;
      const draw=()=>{
        if(group!==trip) return;
        const t=journey.currentTime-startTime;
        if(t>=duration+linger || t<0) {sheet.remove();return;}
        const from=Math.max(0,Math.ceil((t-linger)/step));
        const to=Math.min(samples.length-1,Math.floor(t/step));
        // Only erase the previous ribbon, particularly on wide monitors.
        if (previousBounds) ctx.clearRect(...previousBounds);
        if(to-from>1) {
          let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
          for(let i=from;i<=to;i++) {
            const p=samples[i];
            x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);
            y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);
          }
          previousBounds=[x0-40,y0-40,x1-x0+80,y1-y0+80];
          for(const [size,offset,color] of [[7,0,'#7253ed30'],[2.5,0,'#67d8ff85'],
            [1.15,-1,'#efacffb0'],[.74,1,'#fff2c9b8']]) {
            ctx.beginPath();
            for(const side of [1,-1]) {
              for(let i=side>0?from:to;side>0?i<=to:i>=from;i+=side) {
                const a=samples[Math.max(i-1,0)],b=samples[Math.min(i+1,samples.length-1)];
                const p=samples[i],vx=b.x-a.x,vy=b.y-a.y;
                const age=(t-step*i)/linger;
                const f=(1-age)*Math.min(1,i/7,(samples.length-1-i)/8);
                const spread=offset*(8+6*Math.sin(i*.15+offset+age*3.5))*Math.sin(age*Math.PI);
                const amount=(size*side*f*p.k*.6+spread)/Math.max(1,Math.hypot(vx,vy));
                ctx.lineTo(p.x-vy*amount,p.y+vx*amount);
              }
            }
            ctx.fillStyle=color;ctx.fill();
          }
          for(let i=from;i<=to;i++) {
            if(i%5) continue;
            const p=samples[i],age=(t-step*i)/linger;
            const s=Math.sin(age*Math.PI)*(1+i%3)*p.k*.75;
            const x=p.x+Math.sin(i*4.67)*age*27,y=p.y+Math.cos(i*.87)*age*23;
            ctx.fillStyle=i%3===0?'#ffdfbc':'#cdeaff';
            ctx.beginPath();
            ctx.moveTo(x-s,y);ctx.lineTo(x-s*.19,y-s*.25);ctx.lineTo(x,y-s*1.5);
            ctx.lineTo(x+s*.19,y-s*.25);ctx.lineTo(x+s,y);ctx.lineTo(x,y+s*1.2);ctx.fill();
          }
        }
        trip.frame=requestAnimationFrame(draw);
      };
      dust.prepend(sheet);
      draw();
    }
    wake(0,out,360);
    // Draw the speech light only during the visible pause at the artwork.
    const arrival=animate(dust,[{transform:'none'},{transform:'none'}],out-64);
    arrival.onfinish=()=>{if(group===trip && speech.isConnected) trip.stopTide=playChimeTide(speech);};
    // Count only a fully readable caption, never a cancelled approach.
    const spoken=animate(dust,[{transform:'none'},{transform:'none'}],out+175);
    spoken.onfinish=()=>{
      if (group===trip && speech.isConnected && !document.hidden) onCaption?.();
    };
    // The return stroke starts on the same timeline as the trip.
    const cue=animate(dust,[{transform:'none'},{transform:'none'}],lift);
    cue.onfinish=()=>{
      if (group!==trip) return;
      trip.stopTide?.();
      trip.stopTide=null;
      wake(lift,back,285);
    };
    return true;
  }
  return {fly,cancel,get active(){return !!group;}};
}
