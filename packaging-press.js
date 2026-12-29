// Draw the colour plate and the finishing plate from one set of print coordinates.
// Red = hot foil, green = clear varnish, blue = raised impression. No extra GL context.
function cartonPhoto(id,miniature=false) {
  const photo = {2:'scope', 4:'S716-front', 1:'air-hero', 3:'power-hero'}[id];
  return photo && 'assets/manuals/' + (miniature ? 'small-' : '') + photo + (id===2 && !miniature ? '.jpg' : '.webp');
}
async function packagePress(work, parts, region, limit, miniature = false, image) {
  const {id, code} = work;
  const path=cartonPhoto(id,miniature);
  const offscreen=typeof document==='undefined';
  if (path && !image) {
    if (offscreen) {
      const response=await fetch(path);
      if (!response.ok) throw Error('Missing carton artwork');
      image=await createImageBitmap(await response.blob());
    } else {
      image=new Image();
      image.src=path;
      try { await image.decode(); } catch { /* Use the mark in place of unavailable photography. */ }
    }
  }
  const W = region.width, H = region.height;
  const density = Math.min(limit / Math.max(W,H), Math.sqrt(5100000 / (W*H)));
  function plate() {
    const canvas = offscreen ? new OffscreenCanvas(1,1) : document.createElement('canvas');
    canvas.width = Math.ceil(W*density);
    canvas.height = Math.ceil(H*density);
    const c = canvas.getContext('2d',offscreen ? {willReadFrequently:true} : undefined);
    c.scale(canvas.width/W,canvas.height/H);
    c.translate(-region.left,-region.top);
    return c;
  }
  const ink = plate(), finish = miniature ? null : plate();
  const contexts = finish ? [ink,finish] : [ink];
  const tau = Math.PI*2, pearl = '#f5f3ed', clear = '#00ff66', foil = '#ff00ae', stamp = '#ac00ff';
  const sans = 'Arial, "Microsoft YaHei", sans-serif', serif = 'Georgia, "Times New Roman", serif';
  const heavy = '"Arial Black", Arial, "Microsoft YaHei", sans-serif';
  function local(x,y,angle,scale,draw) {
    for (const c of contexts) { c.save(); c.translate(x,y); c.rotate(angle); c.scale(scale,scale); }
    draw();
    for (const c of contexts) c.restore();
  }
  function stops(g,palette) {
    palette.forEach((color,i)=>g.addColorStop(i/(palette.length-1),color));
    return g;
  }
  const linear = (x,y,u,v,...p)=>stops(ink.createLinearGradient(x,y,u,v),p);
  const radial = (x,y,r,...p)=>stops(ink.createRadialGradient(x,y,0,x,y,r),p);
  const silver = (x=0,y=0,w=960,h=240)=>linear(x,y,x+w,y+h,'#a3afc8','#fcffff','#b0bfd7','#eff8ff','#929bb8','#ffffff');
  const gold = ()=>linear(0,0,960,230,'#9e5b2d','#e3a457','#ffedbb','#ab6128','#ffcf74','#b17432');
  // Erase the previous finish where a new layer of opaque ink overprints it.
  function draw(color,mask,paint) {
    ink.fillStyle=ink.strokeStyle=color;
    paint(ink);
    if (finish && mask!==false) {
      finish.fillStyle=finish.strokeStyle=mask || '#000';
      paint(finish);
    }
  }
  const rect = (x,y,w,h,col,m)=>draw(col,m,c=>c.fillRect(x,y,w,h));
  function rounded(x,y,w,h,r) {
    const p=new Path2D();
    if (typeof p.roundRect==='function') p.roundRect(x,y,w,h,r);
    else {
      // Older embedded engines have Path2D but no roundRect. Use the
      // same four circular corners in the worker and on the main canvas.
      r=Math.min(r,w/2,h/2);
      p.moveTo(x+r,y);
      p.arcTo(x+w,y,x+w,y+h,r);
      p.arcTo(x+w,y+h,x,y+h,r);
      p.arcTo(x,y+h,x,y,r);
      p.arcTo(x,y,x+w,y,r);
      p.closePath();
    }
    return p;
  }
  function shape(d,col,lw=0,m) {
    const p=typeof d==='string'?new Path2D(d):d;
    draw(col,m,c=>{if (lw) { c.lineWidth=lw;c.stroke(p); } else c.fill(p);});
  }
  function oval(x,y,r,col,lw=0,m,h=r) {
    const p=new Path2D();
    p.ellipse(x,y,r,h,0,0,tau);
    shape(p,col,lw,m);
  }
  function label(t,x,y,size,col,max=950,wt=600,family=sans,spacing=0,m,align='left') {
    draw(col,m,c=>{
      c.font=wt+' '+size+'px '+family;
      c.letterSpacing=spacing+'px';
      c.textAlign=align;
      c.fillText(t,x,y,max);
    });
  }
  const brand = (x,y,size,col,m)=>label(work.brand,x,y,size,col,size*4.65,900,heavy,-size*.045,m);
  const micro = (t,x,y,col,max=400,size=18,m)=>label(t,x,y,size,col,max,600,sans,size*.16,m);
  const model = (x,y,max,size,color,m)=>label(code,x,y,size,color,max,900,heavy,-size*.045,m);
  const picture = (x,y,w,angle=0)=>local(x,y,angle,1,()=>{
    if (!image?.width) {
      label(code,0,60,130,id===4?pearl:'#223043',w*.5,900,heavy,0,foil,'center');
      return;
    }
    const h=w*image.height/image.width;
    ink.globalCompositeOperation=id===4?'source-over':'multiply';
    ink.drawImage(image,-w/2,-h/2,w,h);
    if (finish) {
      finish.globalCompositeOperation='destination-out';
      finish.drawImage(image,-w/2,-h/2,w,h);
    }
  });
  function panel(x,y,w,h,deg,fn) {
    const across=Math.abs(deg)===90;
    const width=across?h:w, height=(across?w:h)*1000/width;
    local(x+w/2,y+h/2,deg*Math.PI/180,width/1000,()=>{
      for (const c of contexts) {
        c.translate(-500,-height/2);
        c.beginPath(); c.rect(-.45,-.45,1001,height+.9); c.clip();
      }
      fn(height);
    });
  }
  const stock = [null,'#142948','#0f1d2a','#102e32','#141321','#f8efdd','#1d3b82'][id];
  const fill = (h,color=stock)=>rect(-2,-2,1004,h+4,color);
  function lines(text,x,y,size,color,max,leading=size*1.48) {
    text.forEach((line,i)=>label(line,x,y+i*leading,size,color,max,500));
  }
  function band(top,bottom,accent,mark=pearl) {
    return h=>{
      fill(h,linear(0,0,980,h,top,bottom));
      rect(0,h-17,1000,5,accent,foil);
      brand(54,h*.52+16,51,mark,stamp);
      micro(work.name,54,h*.52+60,mark,420,25);
      model(645,h*.52+36,297,79,accent,foil);
    };
  }
  function imprint(h,bg,fg,accent,title,copy,contents) {
    fill(h,bg);
    const s=Math.min(1,h/600);
    micro(work.brand+'   /   '+code,54,h*.13,fg,530,Math.max(19,s*25));
    rect(54,h*.19,892,2,accent,foil);
    label(title,52,h*.36,63*s,fg,872,700);
    lines(copy,55,h*.465,26*s,fg,654,43*s);
    // Reverse-panel line drawings use one ink and stay inside the text safe area.
    local(853,h*.456,0,s,()=>{
      const stroke=p=>shape(p,fg,3);
      function outline(x,y,w,h,r) {
        shape(rounded(x,y,w,h,r),fg,3);
      }
      if (id===4) {
        outline(-52,-75,104,150,24);stroke('M-52 -31H52 M-52 42H52');
        outline(-5,-15,10,37,5);
        oval(0,-109,15,accent,2,foil);
        stroke('M0 -102V-116 M-7 -109H7');
      } else if (id===6) {
        outline(-42,-18,48,110,15);oval(-18,14,13,fg,3);
        stroke('M-23 -19V-59Q-24 -73 -37 -76L-54 -79 M-14 -19V-59Q-14 -81 -36 -84L-53 -86');
        outline(22,-24,25,116,11);outline(28,-93,12,69,5);oval(34,3,7,fg,2);
        for(let i=0;i<6;i++)stroke('M41 '+(-87+i*4)+'h12');
      } else if (id===1) {
        outline(-95,-53,187,121,21);stroke('M-95 -16H92 M18 -16V68');
        outline(-46,5,16,78,5);outline(45,5,16,78,5);
        for(const x of [-28,0,28])stroke('M'+x+' -65q14 -8 0 -18t0 -19');
      } else if (id===3) {
        outline(-92,-66,184,132,12);outline(-31,-44,62,27,4);
        for(const x of [-53,0,53])oval(x,19,18,fg,3);
        stroke('M-68 -66V-80H-34V-66 M34 -66V-80H68V-66');
      }
    });
    rect(54,h*.72,892,1.6,accent,foil);
    micro('IN THE BOX',54,h*.815,accent,340,18*s,foil);
    label(contents,54,h*.895,25*s,fg,574,500);
    // Internal carton reference, deliberately no certification or retail barcode.
    rect(674,h*.775,270,h*.15,fg);
    label(code,809,h*.851+15*s,43*s,bg,230,900,heavy,1,null,'center');
  }
  function tray(w,d,h,front,side,base,rear=side) {
    panel(0,-h,w,h,0,front);
    panel(w,0,h,d,90,side);
    panel(-h,0,h,d,-90,side);
    panel(0,d,w,h,180,rear);
    panel(0,0,w,d,180,base);
  }

  // S716. The half seal registers with the sleeve's thumb cut. Concentric
  // hairlines turn into two rotary cutters on the short side of the drawer.
  function shaver(k) {
    const wine='#96143c', ruby='#e83b61', navy='#141421';
    function cutters(x,y,r) {
      for (const X of [x-r*1.07,x+r*1.07]) {
        for (const a of [1,.92,.61,.52,.22]) oval(X,y,r*a,silver(X-r,y,2*r,r),3,foil);
        local(X,y,0,r/100,()=>{
          const teeth=new Path2D();
          for(let j=0;j<52;j++) {
            const a=j*tau/52;
            teeth.moveTo(Math.cos(a)*68,Math.sin(a)*68);
            teeth.lineTo(Math.cos(a+.095)*86,Math.sin(a+.095)*86);
          }
          shape(teeth,pearl,2.5,stamp);
        });
      }
    }
    if (k) {
      tray(164,116,66,h=>{
        fill(h,linear(0,0,980,h,'#340d27','#9f1038','#c12448','#560828'));
        oval(500,-3,92,silver(400,0,180,62),4,foil);
        oval(500,-3,104,'#f5928b',1.5,foil);
        for(let j=0;j<18;j++) oval(500,0,140+j*15,'#f277922e',1.5,false);
        brand(377,235,57,silver(350,150,270,50),foil);
        micro('P O R T A B L E    S H A V E R',360,282,pearl,281,15);
        rect(0,h-14,1000,3,'#e78896',foil);
      },band('#400e22',wine,silver()),h=>{
        fill(h,navy);cutters(500,h/2,165);
        micro('TWIN ROTARY',400,h-82,pearl,220,21);
      });
      return;
    }
    panel(0,0,168,118,0,h=>{
      fill(h,linear(80,0,780,750,'#090d1a','#1b1724','#250c1b'));
      oval(725,420,526,radial(725,420,526,'#fa486e','#a21140','#400f2b','#2b0d2200'),0,false);
      local(758,358,-.51,.88,()=>{
        for (let i=0;i<54;i++) {
          const r=141+i*6.2;
          oval(32*Math.cos(i*.068),-38+i*1.05,r,linear(-r,-r,r,r,'#740d30','#ff7098','#fcedd4','#d8164b','#540c25'),i%7===0?3.4:1.38,i%3?clear:foil,r*.76);
        }
      });
      rect(0,0,515,h,linear(80,0,509,0,'#100e1c','#120f1fe8','#120f1f00'),false);
      oval(500,h,82,silver(418,h,164,10),3,foil);
      rect(0,0,1000,6,silver(),foil);
      rect(0,h-6,1000,6,silver(),foil);
      brand(56,101,60,pearl,foil);
      micro('PERSONAL CARE',60,142,'#bfc2d4',363,16);
      model(46,348,407,159,silver(50,160,366,260),foil);
      label('便携剃须刀',61,416,43,pearl,384,500,sans,6);
      rect(62,493,73,6,ruby,foil);
      micro('TWIN ROTARY',62,586,pearl,302,21,stamp);
      micro('双刀头  /  便携系列',62,628,'#e5ccd7',333,23);
      oval(685,591,254,radial(685,591,255,'#050313e6','#00000000'),0,false,75);
      ink.save();ink.shadowBlur=miniature?2:20;ink.shadowOffsetY=miniature?2:13;ink.shadowColor='#0e010fbc';
      picture(715,339,818,.18);ink.restore();
    });
    const edge=h=>{
      fill(h,navy);rect(0,0,1000,10,silver(),foil);
      rect(0,h-11,1000,11,silver(),foil);
      cutters(500,h*.45,128);
      micro('S 7 1 6    /    D U A L    B L A D E',235,h*.82,pearl,530,24,foil);
    };
    panel(168,0,70,118,-90,edge);
    panel(406,0,70,118,90,edge);
    panel(238,0,168,118,180,h=>imprint(h,navy,pearl,'#f08fa7','双刀头便携剃须刀',
      ['圆润机身，轻装随行。保护盖扣在刀头上，便于收纳。','使用前请取下保护盖，充电和清洁方法请参阅说明书。'],'剃须刀  /  保护盖  /  充电线  /  清洁刷'));
  }

  // A pleated pearl cover over a cobalt inner case. The fluting on the edges
  // echoes the folded ribbon on the lid, without running text through a fold.
  function smile(k) {
    const blue='#152e68', navy='#091947', lilac='#c2b1f6';
    function ribbon(x,y,a,s=1) {
      local(x,y,a,s,()=>{
        const profiles=[];
        for(let j=0;j<=80;j++) {
          const t=j/80;
          const p=new Path2D();
          p.moveTo(-1150,-600+t*350);
          p.bezierCurveTo(120,-650+t*7, -470+t*560, 230-t*440,30+t*147,230);
          p.bezierCurveTo(207+t*70,396-t*57,455-t*45,4+t*550,410+t*145,-573);
          profiles.push(p);
        }
        const silk=linear(-334,-215,423,81,'#8f8ad1','#e2fcff','#559fde','#b495ee','#ebeaff','#89e8ff','#fffdea','#8897d8','#5057a1');
        profiles.forEach((p,i)=>shape(p,silk,10,i%5===0?foil:clear));
        profiles.forEach((p,i)=>shape(p,i%4===0?'#ffffffc9':'#34399755',i%4===0?2.5:1.25,i%4===0?foil:false));
      });
    }
    function spark(x,y,s) {
      local(x,y,.12,s,()=>{
        shape('M0 -75Q6 -7 62 0Q6 7 0 75Q-6 7 -62 0Q-6 -7 0 -75Z',silver(-42,-40,65,72),0,foil);
      });
    }
    const side=h=>{
      fill(h,linear(0,0,950,h,navy,'#294384',blue));
      for(let i=0;i<58;i++) shape('M'+(500+11*i)+' -10q-192 '+h*.38+' 0 '+(h+20),'#799ceb',1.7,i%4?clear:foil);
      brand(68,h*.5+27,82,silver(),foil);
      rect(0,h-10,1000,5,silver(),foil);
    };
    if (k) {
      tray(336,262,92,h=>{
        fill(h,linear(0,0,990,190,blue,'#294990',navy));
        for(let j=0;j<46;j++) {
          const p=new Path2D();
          p.moveTo(-15,114+j*4);p.bezierCurveTo(385,87+j*8,542,444-j*6,1020,52+j*3);
          shape(p,linear(0,0,1000,0,lilac,'#699fff','#7bb6ea',lilac),1.5,j%6?clear:foil);
        }
        rect(0,h-14,1000,5,silver(),foil);
        rect(0,-2,1000,49,linear(0,0,0,47,'#020a274d','#020a2700'),false);
        micro('O R A L    C A R E     /     G I F T    S E T',55,68,pearl,483,19,foil);
        spark(894,62,.42);
      },side,h=>{fill(h,navy);ribbon(452,415,.14,.67);},side);
      return;
    }
    panel(452.5,0,346.5,269,0,h=>{
      fill(h,linear(25,0,920,h,'#f9f8ff','#d7effe','#f5f4ff','#d0ccf9'));
      ribbon(747,421,-.24,.97);
      rect(-1,-1,494,h+2,linear(0,15,490,0,'#eef7fe','#eaf1ff','#eef2ff00'),false);
      for(const t of [[580,157,.73],[499,255,.37],[884,405,.49],[833,503,.25]]) spark(...t);
      brand(66,116,76,blue,stamp);
      label('AI',44,409,275,linear(57,114,298,420,blue,'#4262a1',navy),339,900,heavy,-18,foil);
      label('刷护礼盒',68,483,54,blue,322,600,sans,8);
      micro('ORAL CARE',71,633,blue,375,27);
      micro('GIFT COLLECTION',72,676,blue,374,18);
      rect(0,h-11,1000,11,silver(),foil);
    });
    panel(346.5,0,106,269,90,side);
    panel(0,0,346.5,269,180,h=>imprint(h,'#ecf1ff',blue,'#5165a9','刷冲双护 · 口腔护理礼盒',
      ['从日常刷牙到齿间清洁，用两种方式护理口腔。','独立分区收纳刷头与喷嘴，便于取用和更换。','不同配件的安装与清洁方法请见盒内使用说明。'],'电动牙刷  /  冲牙器  /  刷头  /  喷嘴'));
  }

  // Orange blossom engraving. Draw the individual ribs, petals and stamens at
  // print resolution so the flowers stay sharp on the narrow return panels.
  function neroli() {
    const green='#124939', ivory='#fbf5e7';
    function leaf(x,y,a,s) {
      local(x,y,a,s,()=>{
        shape('M0 0Q8 -56 140 -10Q59 41 0 0Z',linear(0,-26,5,16,'#1d5940','#245d3a','#719244'),0,clear);
        shape('M0 0Q52 -12 140 -10','#eada90',1.2,foil);
        for(let j=1;j<=13;j++){
          const t=j/14, u=114*t, v=-11*t;
          const b=new Path2D();
          b.moveTo(u,v);b.quadraticCurveTo(u+5,v-10,u+12,v-18*Math.sin(Math.PI*t));
          b.moveTo(u,v);b.lineTo(u+24,v+14*Math.sin(Math.PI*t));
          shape(b,'#e8eaad',.66,false);
        }
      });
    }
    function flower(x,y,a,s) {
      local(x,y,a,s,()=>{
        for(let j=0;j<5;j++) local(0,0,tau*j/5,1,()=>{
          const p='M-4 0C-32 -21 -25 -62 -6 -65C19 -76 26 -55 18 -32Q11 -8 -4 0';
          shape(p,linear(0,0,0,-60,'#f7b348','#fff5bc','#fffef9','#fff'),0,stamp);
          shape(p,'#a47137',1.1,foil);
          for(let i=-3;i<=3;i++) shape('M0 -5 Q'+i*6+' -31 '+i*4+' -52','#e6ba77',.7,false);
        });
        oval(0,0,8,'#ae7011',0,foil);
        for(let j=0;j<16;j++) local(0,0,j*.393,1,()=>{
          rect(-.5,0,1,15+j%4,'#d79625',foil);oval(0,15+j%4,1.85,'#be6a1b',0,foil);
        });
      });
    }
    function orange(x,y,r) {
      oval(x,y,r,radial(x-r*.36,y-r*.46,r*1.54,'#ffe48a','#ffad24','#e65c0b','#aa3614'),0,clear);
      oval(x,y,r,'#b76022',1.7,foil);
      for(let j=0;j<310;j++) {
        const a=j*2.4,d=r*Math.sqrt(j/333);
        oval(x+Math.cos(a)*d,y+Math.sin(a)*d,r*.009,j%4?'#ae411866':'#fff6afbc',0,false);
      }
      shape('M'+(x-12)+' '+(y-r+4)+'l10 22 15 -22 -11 9Z',green);
    }
    const branch=(x,y,a,s)=>local(x,y,a,s,()=>{
      for(const item of [[-14,4,-.72,1.65],[23,-26,-.1,1.21],[-44,2,3.52,1.23],[-96,-5,2.62,1.03],[-9,47,2,1.35],[14,48,.52,1.38],[24,38,.14,1.42],[-28,0,4.11,1.11]]) leaf(...item);
      orange(-22,-9,77);
      flower(48,43,-.3,.94);flower(93,-30,.58,.64);flower(-109,-57,-.52,.6);
    });
    panel(0,0,196,48,0,h=>{
      fill(h,ivory);
      rect(0,0,1000,5,gold(),foil);
      rect(0,h-6,1000,6,gold(),foil);
      branch(821,102,-.05,1.06);
      brand(37,57,43,green,stamp);
      label('NÉROLI',31,156,98,green,438,400,serif,2,stamp);
      label('雪 涧 橙 花',40,208,24,green,262,600,sans,3);
      rect(241,185,1.4,25,'#b36c29',foil);
      micro('牙 膏',262,208,green,100,22);
      micro('ORANGE BLOSSOM',388,209,'#945021',194,14,foil);
    });
    panel(0,138,196,42,0,h=>{
      fill(h,green);
      branch(96,98,.24,.91);branch(909,114,-.38,.98);
      label('usmile',500,120,73,gold(),422,900,heavy,-3,foil,'center');
      label('O R A N G E   B L O S S O M',500,164,15,ivory,390,600,sans,2,null,'center');
    });
    panel(0,48,196,42,0,h=>{
      fill(h,ivory);micro('NÉROLI    /    雪涧橙花',46,72,green,390,25,stamp);
      rect(46,95,897,2,'#bb813d',foil);
      lines(['橙花与清新柑橘香气交融，柔和花香，清爽余韵。','请放置于阴凉、干燥处，使用后旋紧管盖。'],46,138,22,green,700);
      flower(837,54,0,.62);leaf(857,54,-.3,.78);
    });
    panel(0,90,196,48,180,h=>{
      fill(h,ivory);brand(46,66,42,green);
      micro('ORAL CARE    /    TOOTHPASTE',333,64,green,594,22);
      rect(43,88,904,2,green);
      lines(['使用方法    取适量牙膏于牙刷上，刷牙后用清水漱口。','贮存方法    避免高温及阳光直射。','生产批号和限期使用日期见管尾。'],46,131,22,green,783);
      flower(875,166,0,.83);
    });
    const end=h=>{fill(h,green);flower(501,h*.44,.24,5.1);label('NÉROLI',500,h*.86,95,'#eac682',772,400,serif,15,foil,'center');};
    panel(-42,0,42,48,0,end);panel(196,90,42,48,180,end);
  }

  // G40M-A · Russian edition. The lid and spine share a foil trim.
  // Everything is registered to the existing 280 × 145 × 75 mm structure.
  function scope() {
    const night='#0b141e', paper='#f4f5f5', frost='#ccdae2', ash='#a2b4c2', amber='#efb464';
    const steel=(x,y,w,h)=>linear(x,y,x+w,y+h,'#abc0d1','#f4faff','#d3e1eb','#fff','#9eb1c7');
    const brass=(x,y,w,h)=>linear(x,y,x+w,y+h,'#bf813f','#ffe0a1','#c78b49','#ffdb99','#b37739');
    function blackPaper(h) {
      fill(h,linear(0,0,924,h,'#172731','#0b151f','#08111b','#152737'));
    }
    function trim(y) {
      rect(-1,y,1002,3.6,brass(0,y,1000,0),foil);
    }
    function rule(x,y,width,color) {
      rect(x,y,width,1.6,color);
    }
    // The barrel is seen obliquely. Rings perpendicular to its axis project
    // to ellipses. One cross-section controls the rims, glass and LED pitch.
    function probe() {
      const r=165, squash=.724;
      const gunmetal=stops(ink.createLinearGradient(0,-r,0,r),[
        '#070c13','#648398','#233545','#0d1d2d','#1b3047',
        '#50687a','#99b9ce','#c7dae4','#6c889f','#283c51',
        '#172638','#0d1722','#0b121b','#070c13','#03070b',
        '#070a10','#08131f','#121b24','#233545','#09101a','#88aabc'
      ]);
      const polished=stops(ink.createLinearGradient(0,-r,0,r),[
        '#101524','#bed6e9','#3e5063','#112130','#7b9aaa','#fcfeff',
        '#516574','#283441','#0c151e','#617487','#080f14','#b5cbd4'
      ]);
      // The small rear section sits behind the turned shoulder.
      function cylinder(x,end,radius,c,m) {
        const wall=new Path2D();
        wall.moveTo(x,-radius);
        wall.lineTo(end,-radius);
        wall.ellipse(end,0,radius*squash,radius,0,-Math.PI/2,Math.PI/2);
        wall.lineTo(x,radius);
        wall.ellipse(x,0,radius*squash,radius,0,Math.PI/2,Math.PI*1.5);
        shape(wall,c,0,m);
      }
      function lip(x,radius,paint,width,m) {
        const p=new Path2D();
        p.ellipse(x,0,radius*squash,radius,0,-Math.PI/2,Math.PI/2);
        shape(p,paint,width,m);
      }
      cylinder(250,650,148,gunmetal,clear);
      cylinder(0,268,r,gunmetal,clear);
      lip(267,r,polished,5,foil);
      lip(255,r,'#08121b',5);
      lip(248,r,polished,1.8,stamp);
      for (let i=0;i<12;i++) {
        lip(194+i*4.2,r,'#0a111adc',2.6);
        lip(195+i*4.2,r,'#ccdfeb45',1,false);
      }
      lip(185,r,polished,2.2,foil);
      lip(174,r,'#080c11',2.2);
      lip(168,r,brass(152,-130,70,252),4.6,foil);
      lip(25,r,'#070c14',4.5);
      lip(18,r,polished,3,foil);
      lip(10,r,'#09111a',2.2);
      // Concentric machined bevels, a dark annular PCB and eight light wells.
      for (const c of contexts) c.scale(squash,1);
      const steelRing=linear(-135,-99,138,88,'#effcff','#506175','#172432','#7991a7','#f4ffff','#56677a','#0b1826','#bdd5e4');
      oval(0,0,r,steelRing,0,foil);
      oval(0,0,161,'#0a121e');
      oval(0,0,157,linear(-10,-152,50,145,'#14232e','#030710','#7d90a1','#172b39'),0,stamp);
      oval(0,0,151,steelRing,0,foil);
      oval(0,0,147,'#070d14');
      oval(0,0,141,radial(0,0,142,'#030910','#07101c','#172b42','#0c1c34','#02090e'),0,clear);
      for (const radius of [136,131,127,96,92]) oval(0,0,radius,'#849fbc5c',1,false);
      for(let i=0;i<8;i++) local(0,0,tau*(i+.5)/8,1,()=>{
        oval(0,-112,24,'#020914');
        oval(0,-112,21.4,steelRing,0,foil);
        oval(0,-112,19.3,radial(0,-112,20,'#ffffff','#ffffff','#beeaff','#5386c2'),0,clear);
        rect(-10,-122,20,20,'#fff',clear);
        oval(0,-112,52,radial(0,-112,52,'#ffffffb8','#94e0ff63','#509cff31','#3066b900'),0,false);
        oval(0,-112,67,radial(0,-112,67,'#ffffffd6','#90d8ff2d','#438efe00'),0,false,2.8);
      });
      // Curved multilayer reflections, with varnish confined to optical glass.
      oval(0,0,87,'#030813');
      oval(0,0,83,steelRing,3.4,foil);
      oval(0,0,76,'#142733');
      oval(0,0,70,radial(16,20,95,'#051628','#060a1c','#073959','#4980af','#0b1625','#07091a'),0,clear);
      for(const [radius,color] of [[65,'#50718d'],[61,'#081d34'],[53,'#23527a'],[45,'#776fc0']])
        oval(0,0,radius,color,1.4,clear);
      oval(0,0,43,radial(-10,-13,63,'#02040d','#061323','#061d45','#1d9cb5','#8bd7fa','#05152b'),0,clear);
      oval(-4,-4,24,radial(-3,0,30,'#07061d','#061325','#203472'),0,clear);
      shape('M-59 -25Q-24 -83 34 -52Q17 -27 -33 -6Z',
        linear(-34,-61,1,-7,'#deffffeb','#86cbf489','#529ef500'),0,clear);
      oval(-28,-35,11,'#d3fcffbd',0,clear,7);
      oval(21,27,18,'#59aeff54',0,clear,7);
      oval(-16,-17,5,'#c0eaffc2',0,clear);
      oval(44,22,9,'#635fe660',0,clear,4);
      // A single interrupted reflection catches the edge of the coated glass.
      shape('M-54 33 Q-35 71 13 62',linear(-54,33,13,62,'#53b3fc28','#90deff','#4798f725'),2.3,clear);
      oval(-16,-17,2.4,'#f9ffff',0,clear);
    }
    function lid(h) {
      blackPaper(h);
      rect(0,0,1000,h,radial(749,253,510,'#5a819a','#23435e','#0c1b2b','#0a121b00'),false);
      local(750,281,-.6,1,()=>{
        // Registration marks on an elliptical focusing scale.
        local(0,0,0,1,()=>{
          for (const c of contexts) c.scale(.724,1);
          for (const radius of [192,210,247,302,379]) oval(0,0,radius,'#8dbbdf42',1.25,false);
          for(let i=0;i<80;i++) {
            const a=tau*i/80;
            if (Math.cos(a)>.22) continue;
            local(0,0,a,1,()=>rect(195,-.85,i%5===0?17:5,1.7,i%5===0?amber:'#7892a5',stamp));
          }
        });
        probe();
      });
      rect(-2,-2,561,h+4,linear(338,0,559,0,'#101c26','#101c2600'));
      rect(51,51,6,44,amber,foil);
      label(code,73,94,56,brass(72,26,237,92),333,800,sans,-1.4,foil);
      label('ПРОМЫШЛЕННЫЙ',51,210,34,frost,456,600,sans,3.6);
      label('ЭНДОСКОП',46,299,89,steel(50,216,466,96),463,900,heavy,-2.8,stamp);
      rule(52,362,441,'#687e92');
      for(const [x,value,name] of [[52,'4,3″','ЭКРАН IPS'],[203,'1080p','ВИДЕО'],[372,'8,5 мм','ДИАМЕТР ЗОНДА']]) {
        label(value,x,421,36,paper,146,700);
        micro(name,x,458,ash,154,15);
      }
      trim(h-8);
    }
    // The long exposed face carries the technical profile and cable length.
    function profile(h) {
      blackPaper(h);
      trim(6);
      const edge=steel(419,65,478,111);
      const trace=d=>shape(d,edge,2.5,stamp);
      label('Гибкий зонд',51,127,47,paper,341,700,sans,-1);
      label('Кабель длиной 5 м',53,177,27,frost,333,500);
      local(426,134,0,1,()=>{
        trace('M0 -36L8 -42H246L255 -36V36L246 42H8L0 36Z');
        trace('M255 -28H295L304 -23H351V23H304L295 28H255 M351 -13H580 M351 13H580');
        trace('M8 -42V42 M18 -42V42 M25 -42V42 M178 -42V42 M298 -25V25');
        for(let i=0;i<11;i++) rect(189+i*4.7,-41,1.45,82,'#8496a7',stamp);
        rect(161,-42,5,84,amber,foil);
        for(let j=0;j<8;j++) rect(311+j*4.7,-22,1,44,'#869db4');
        shape('M29 42v21h97L150 86h71 M161 -42v-19h92l23 -21h46',amber,1.6,foil);
        oval(29,42,4,amber,0,foil);oval(161,-42,4,amber,0,foil);
        label('Камера',230,92,21,frost,131,500);
        label('Корпус',332,-76,21,frost,132,500);
      });
    }
    function specs(h) {
      fill(h,linear(0,0,918,528,'#eff3f4','#d3dce1','#fbfcfc'));
      const dark='#142738';
      // Run the cable into the trim instead of ending it inside the unprinted field.
      picture(220,218,440);
      label('Промышленный эндоскоп',429,87,39,dark,510,700,sans,-1);
      const rows=[['Экран','IPS, 4,3″'],['Разрешение видео','1080p'],['Диаметр зонда','8,5 мм'],['Длина кабеля','5 м'],['Подсветка','8 светодиодов']];
      rows.forEach(([title,value],i)=>{
        const y=125+i*56;
        rule(430,y,514,'#9eacb6');
        label(title,430,y+38,24,dark,308,500);
        label(value,944,y+38,24,dark,194,700,sans,0,null,'right');
      });
      rect(0,h-74,1000,74,night);
      label(code,54,h-25,32,amber,234,700,sans,1,foil);
      label('Перед использованием ознакомьтесь с инструкцией.',944,h-27,21,paper,659,500,sans,0,null,'right');
    }
    panel(0,-220,280,145,0,lid);
    panel(0,-75,280,75,0,profile);
    panel(0,0,280,145,180,specs);
    panel(0,145,280,75,180,h=>{
      blackPaper(h);
      label('Промышленный эндоскоп',52,115,47,paper,637,700,sans,-1.2);
      label('Для осмотра труднодоступных мест',53,175,29,frost,641,500);
      model(714,162,231,60,brass(706,76,223,105),foil);
      trim(h-10);
    });
    panel(280,0,75,145,90,h=>{
      blackPaper(h);
      label(code,500,267,155,steel(217,142,555,202),723,900,heavy,-5,foil,'center');
      label('ПРОМЫШЛЕННЫЙ ЭНДОСКОП',500,351,34,frost,731,600,sans,4,stamp,'center');
      trim(h-13);
    });
    panel(-75,0,75,145,-90,h=>{
      blackPaper(h);
      local(241,h*.54,-2.25,1.03,probe);
      label('Подсветка',510,241,61,paper,425,700,sans,-1.7);
      label('8 светодиодов',511,308,37,amber,422,600,sans,0,foil);
      trim(h-13);
    });
    panel(0,-283,280,63,180,h=>{
      fill(h,brass(0,0,1000,h));
      label('ОТКРЫТЬ',500,133,29,night,650,700,sans,6,null,'center');
      shape('M481 77L500 58L519 77',night,3.2);
    });
  }

  function fryer() {
    const blue='#0e4393', rust='#b53f18', white='#fffaf1';
    function heat(x,y,a,s) {
      local(x,y,a,s,()=>{
        for(let i=0;i<37;i++) {
          const p=new Path2D();
          p.moveTo(-710,-110+i*6);p.bezierCurveTo(-41,-622+i*3,231,404-i*11,611,-250+i*9);
          shape(p,linear(-622,0,591,0,'#b93819','#e26521','#fbc766','#cd4e1d','#e79636'),i%4?2.3:4.5,i%4?clear:stamp);
        }
      });
    }
    // Match the wave exactly across the front/right score (both panels are 405 mm high).
    function wrapHeat(h,side) {
      for(let i=0;i<34;i++) {
        const f=i/33,p=new Path2D();
        const seam=h*(.494+.123*f);
        if (side) {
          p.moveTo(-2,seam);
          p.bezierCurveTo(386,435-131*f,523,821-199*f,1002,509+104*f);
        } else {
          p.moveTo(-2,589+161*f);
          p.bezierCurveTo(366,203+232*f,536,673-85*f,1002,seam);
        }
        const color=side?linear(0,0,946,0,'#df752d','#ffdc81','#f5823e','#b74c1c'):
          linear(0,0,1000,0,'#9e2e17','#f6a83e','#fed386','#df752d');
        shape(p,color,i%6?2.35:4.65,i%6?clear:stamp);
      }
    }
    function logo() {
      rect(56,-1,249,105,blue);label('PHILIPS',76,72,51,'#fff',212,900,heavy,-2,clear);
    }
    function face(h) {
      fill(h,white);wrapHeat(h,false);logo();

      // The studio plate is printed on an uncoated white field.
      // Keep the heat lines out of the appliance silhouette.
      rect(344,267,647,426,linear(344,0,991,0,'#fffaf100',white,white,white,white,'#fffaf100'),false);
      picture(671,477,614);
      label('Airfryer',46,237,118,'#162943',460,800,sans,-6,clear);
      label('双仓空气炸锅',56,317,48,'#162943',454,600,sans,4);
      micro('NA555',56,403,rust,234,31,stamp);
      micro('DUAL BASKET',116,h-62,blue,200,20);
      rect(0,h-20,1000,20,blue);
    }
    panel(0,0,520,405,0,face);
    const side=h=>{
      fill(h,linear(0,0,1000,h,'#1c56aa','#092966','#092460'));
      wrapHeat(h,true);
      brand(61,127,69,'#fff',clear);
      label('Dual Basket',55,307,98,pearl,834,700,sans,-5,clear);
      label('双仓料理',63,398,52,pearl,604,500,sans,6);
      for(const [x,w] of [[670,167],[842,94]]) {
        const basket=rounded(x,344,w,102,18);
        shape(basket,'#ffffff',4,clear);
        rect(x+w/2-10,418,20,46,'#ffb45c',stamp);
      }
      model(61,h-60,420,75,'#ffcc89',stamp);
    };
    panel(520,0,465,405,0,side);panel(1505,0,465,405,0,side);
    panel(985,0,520,405,0,h=>imprint(h,white,blue,rust,'双仓空气炸锅',
      ['两个独立炸篮，主菜与配菜可分区烹饪。','首次使用前请取出机身和炸篮中的包装及防护材料。','详细操作、清洁及保养方法请参阅随附的使用说明书。'],'空气炸锅主机  /  炸篮组件  /  说明书'));
    panel(0,-232.5,520,232.5,0,h=>{
      fill(h,blue);brand(56,284,92,pearl,clear);
      micro('NA555',788,275,pearl,155,32);
      rect(0,h-22,1000,22,'#f58b39');
    });
    panel(985,-232.5,520,232.5,180,h=>{fill(h,blue);heat(474,405,.1,1.18);});
    for(const x of [0,985]) panel(x,405,520,232.5,0,h=>{
      fill(h,'#cdac84');
      micro('PHILIPS   /   NA555',55,103,'#523e2b',470,24);
      rect(55,126,889,1.8,'#523e2b');
    });
    for(const x of [520,1505]) panel(x,-232.5,465,232.5,0,h=>{
      fill(h,white);micro('PHILIPS    /    NA555',120,293,blue,769,57);
    });
  }
  // A continuous alpine silhouette runs around the lower carton, at the same
  // physical elevation on each wall. The cap overlaps the top 120 millimetres.
  function power(k) {
    const dark='#092a30', copper='#f9ac59', pale='#fff5de';
    function mountains(h,side=false) {
      fill(h,linear(0,h*.28,0,h,dark,'#13636c','#e4bd73','#0d3740'));
      rect(-2,h*.289,1004,59,linear(0,h*.289,0,h*.289+59,'#06202799','#06202700'),false);
      oval(748,h*.53,158,linear(0,h*.32,0,h*.72,'#ffe1a2','#ff9933','#a5401c'),0,stamp);
      const ridges=['#43847b','#216b66','#124b4d','#0d3538','#072729'];
      for(let j=0;j<5;j++) {
        const p=new Path2D();
        for(let i=0;i<=200;i++) {
          const t=i/200;
          const y=h*(.68+j*.059-(.192-j*.032)*Math.sin(t*Math.PI)*
            (.65+.29*Math.sin(9*t+j*4)+.11*Math.sin(28*t+j)+.09*Math.sin(56*t)+.04*Math.sin(321*t)));
          p.lineTo(i*5,y);
          if(j===3||j===4) {
            const n=(1+Math.sin(i*17))*11+j*4;
            shape('M'+(i*5-6)+' '+(y+7)+'l6 -'+n+' 6 '+n+'Z',ridges[j]);
          }
        }
        if(j<3)shape(p,'#fce4ac',2.3,foil);
        p.lineTo(1001,h+2);p.lineTo(-1,h+2);shape(p,ridges[j]);
      }
      if(side) {
        micro('PORTABLE POWER STATION',51,h-57,pale,868,32,foil);
        model(39,h*.518,516,158,pale,stamp);
      }
    }
    if(k) {
      tray(510,425,395,h=>{
        mountains(h,true);
        label('户外储能电源',55,h*.608,37,'#fffbed',540,600,sans,7);
      },h=>{
        fill(h,pale);picture(500,h*.608,531);
        micro('FOSSiBOT    /    F2400',115,h*.933,dark,740,32);
      },h=>{fill(h,dark);brand(214,h*.54,131,pale);},h=>{
        fill(h,dark);local(0,h*.32,0,1,()=>imprint(.68*h,dark,pale,copper,'F2400  户外储能电源',
          ['收纳前请检查机身及充电线，按说明书要求存放。','取出机器时请使用两侧提手，保留内衬以方便再次运输。'],'储能电源主机  /  随附线缆  /  说明书'));
      });
      return;
    }
    panel(0,0,517,432,0,h=>{
      fill(h,dark);
      local(724,389,-.44,1,()=>{
        for(let i=0;i<55;i++) {
          const p=new Path2D();
          for(let j=0;j<=140;j++) {
            const t=tau*j/140, r=(43+13*i)*(1+.14*Math.cos(4*t+i*.02)+.08*Math.cos(7*t)+.055*Math.cos(11*t));
            p.lineTo(Math.cos(t)*r, Math.sin(t)*r*.86);
          }
          shape(p,i%6?'#407273':copper,i%6?2:3,i%6?clear:foil);
        }
        shape('M20 -142L-54 14H-3L-24 130L65 -26H13Z',gold(),0,foil);
      });
      model(51,401,449,139,pale,stamp);micro('PORTABLE POWER',57,467,copper,444,27);
    });
    function rim(h) {
      fill(h,dark);brand(46,h*.63,84,pearl,foil);
      for(let j=0;j<6;j++)shape('M'+(671+j*44)+' '+(.67*h)+'l31 -'+(.34*h)+'h32l-31 '+(.34*h)+'Z',copper,0,stamp);
      rect(0,h-13,1000,13,copper,foil);
    }
    panel(0,432,517,125,0,rim);panel(0,-125,517,125,180,rim);
    panel(-125,0,125,432,90,rim);panel(517,0,125,432,-90,rim);
  }
  const paint=[null,fryer,scope,power,shaver,neroli,smile][id];
  parts.forEach(({origin,box,CUT},k)=>local(...origin,0,1,()=>{
    const silhouette=new Path2D();
    for(const [x,y] of CUT[0]) silhouette.lineTo(x,y);
    silhouette.closePath();
    for(const c of contexts)c.clip(silhouette);
    rect(...box,stock);
    paint(k);
  }));
  if (offscreen) {
    image?.close();
    return [ink.canvas.transferToImageBitmap(),finish.canvas.transferToImageBitmap()];
  }
  ink.canvas.finish=finish?.canvas;
  return ink.canvas;
}

// The worker uses the same dielines, typography, foil and varnish as the
// main-thread fallback. Send both plates together, without a pixel copy.
if (typeof document==='undefined') self.onmessage=async ({data})=>{
  try {
    const planes=await packagePress(...data);
    self.postMessage(planes,planes);
  } catch {
    self.postMessage(null);
  }
};
