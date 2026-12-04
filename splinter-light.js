function createSplinterLight(cluster) {
  const probes = new WeakMap();
  const textures = new Map();

  // Keep only the polished bevels and the luminance ridges inside the cut.
  // The sprite's real alpha also gates the light on the clearer facets.
  function readRelief(image) {
    const canvas = document.createElement('canvas');
    const h = canvas.height = 140;
    const w = canvas.width = Math.max(2, Math.round(h * image.naturalWidth / image.naturalHeight));
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    if (!ctx) return null;
    ctx.drawImage(image, 0, 0, w, h);
    let pixels;
    try { pixels = ctx.getImageData(0, 0, w, h); }
    catch { return null; } // A restricted image can still display its base artwork.
    const alpha = new Float32Array(w*h), luminance = new Float32Array(w*h);
    for (let i=0; i<w*h; i++) {
      const j=i*4, color=pixels.data;
      alpha[i]=color[j+3]/255;
      luminance[i]=alpha[i]*(.24*color[j]+.54*color[j+1]+.22*color[j+2])/255;
    }
    const ridges=[];
    pixels.data.fill(0);
    for (let y=0; y<h; y++) for (let x=0; x<w; x++) {
      const i=y*w+x;
      if (alpha[i]<.055) continue;
      const l=x>0?i-1:-1, r=x+1<w?i+1:-1, t=y>0?i-w:-1, b=y+1<h?i+w:-1;
      const gx=(alpha[l]||0)-(alpha[r]||0), gy=(alpha[t]||0)-(alpha[b]||0);
      const lx=(luminance[l]||0)-(luminance[r]||0), ly=(luminance[t]||0)-(luminance[b]||0);
      const dx=gx+lx*.82, dy=gy+ly*.82, norm=Math.hypot(dx,dy);
      if (norm<.035) continue;
      ridges.push({offset:i*4, u:(x+.5)/w, v:(y+.5)/h, nx:dx/norm, ny:dy/norm,
        weight:alpha[i]*Math.min(1,norm*2.8)});
    }
    return {canvas,ctx,pixels,ridges};
  }

  function paint({matrix,width,height,u,v,range,image}, ctx, power, ox, oy) {
    const key=image.currentSrc || image.src;
    if (!textures.has(key)) textures.set(key,readRelief(image));
    const relief=textures.get(key);
    if (!relief) return;
    const {canvas,ctx:map,pixels,ridges}=relief;
    const color=pixels.data;
    for (const p of ridges) {
      const dx=(u-p.u)*width, dy=(v-p.v)*height, distance=Math.hypot(dx,dy);
      const reach=Math.max(0,1-distance/range);
      // A slight elevation models the softbox reflection falling on the bevel
      // even when the light is centered over the face in screen space.
      const facing=(dx*p.nx+dy*p.ny)/Math.max(1,distance);
      const polished=Math.max(0,facing);
      const peak=polished*polished*polished;
      const warm=peak*reach;
      const i=p.offset;
      color[i]=104+151*warm;
      color[i+1]=153+86*warm;
      color[i+2]=254-45*warm;
      color[i+3]=255*Math.min(1,power*p.weight*reach*reach*(.38+1.8*peak));
    }
    map.putImageData(pixels,0,0);
    ctx.save();
    ctx.transform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e-ox,matrix.f-oy);
    ctx.drawImage(canvas,0,0,1,1);
    ctx.restore();
  }

  return {draw(ctx,x,y,power,originX,originY) {
    if (!cluster?.isConnected || power<=.005) return;
    const pieces=cluster.children;
    // Batch the one-time writes before reading any animated screen matrices.
    for (const piece of pieces) if (!probes.has(piece)) {
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 1 1');
      svg.setAttribute('preserveAspectRatio','none');
      svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;visibility:hidden;pointer-events:none';
      piece.append(svg);
      probes.set(piece,svg);
    }
    const nearby=[];
    for (const piece of pieces) {
      const image=piece.querySelector('img');
      if (!image?.complete || !image.naturalWidth) continue;
      const m=probes.get(piece).getScreenCTM();
      if (!m) continue;
      const determinant=m.a*m.d-m.b*m.c;
      if (Math.abs(determinant)<1e-5) continue;
      const width=Math.hypot(m.a,m.b), height=Math.hypot(m.c,m.d);
      const px=x-m.e, py=y-m.f;
      const u=(m.d*px-m.c*py)/determinant, v=(m.a*py-m.b*px)/determinant;
      const distance=Math.hypot(Math.max(0,-u,u-1)*width, Math.max(0,-v,v-1)*height);
      const range=Math.min(164,90+height*.33);
      if (distance<range) nearby.push({matrix:m,width,height,u,v,distance,range,image});
    }
    nearby.sort((a,b)=>a.distance/a.range-b.distance/b.range);
    for (const piece of nearby.slice(0,3)) paint(piece,ctx,power,originX,originY);
  }};
}
