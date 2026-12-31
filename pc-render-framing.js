// Convex-hull vertices of the AM220 GLB in tenths of a millimetre.
// The hull approximates the original mesh to 0.1 mm, including the clamp and both plates.
const outline = new Int16Array([
  -2616, 4172, -3743,  -2613, 4955, -3728,  -2612, 4179, -3783,  -2612, 4954, -3781,  -2608, 4145, -3648,
  -2601, 5564, -3728,  -2601, 4955, -3830,  -2598, 4187, -3838,  -2598, 5631, -3675,  -2597, 5492, -3790,
  -2590, 5660, -3777,  -2587, 5473, -3835,  -2584, 5717, -3713,  -2576, 4193, -3883,  -2576, 4951, -3883,
  -2571, 5582, -3871,  -2570, 5700, -3763,  -2569, 5433, -3880,  -2551, 4194, -3918,  -2549, 5638, -3849,
  -2548, 4955, -3920,  -2543, 5410, -3923,  -2540, 5810, -3629,  -2536, 5549, -3928,  -2523, 4952, -3947,
  -2522, 5800, -3682,  -2521, 4197, -3949,  -2508, 5403, -3959,  -2503, 5855, -3606,  -2488, 5521, -3976,
  -2487, 5583, -3933,  -2478, 4189, -3980,  -2467, 5002, -3989,  -2466, 5402, -3989,  -2465, 5994, -3228,
  -2464, 5884, -3595,  -2454, 6006, -3236,  -2424, 4194, -4007,  -2421, 5002, -4010,  -2420, 5400, -4010,
  -2419, 6027, -3249,  -2417, 5536, -4000,  -2414, 4588, 1301,  -2413, 4546, 1303,  -2410, 5899, -3615,
  -2407, 4526, 1307,  -2403, 5699, -3856,  -2397, 4520, 1307,  -2396, 5511, -4018,  -2383, 4191, -4019,
  -2371, 5402, -4022,  -2358, 6053, -3268,  -2351, 5865, -3688,  -2349, 6592, 1233,  -2346, 4646, 1355,
  -2345, 4185, -4025,  -2343, 6733, 1229,  -2340, 6057, -3287,  -2336, 6061, -3276,  -2335, 6756, 1231,
  -2327, 5596, -3979,  -2316, 4954, -4027,  -2302, 5537, -4021,  -2297, 4190, -4026,  -2285, 6639, 1287,
  -2270, 5410, -4015,  -2261, 4166, -4016,  -2255, 4954, -4021,  -2254, 4204, -4020,  -2218, 5641, -3959,
  -2216, 5582, -3991,  -2210, 5910, -3670,  -2206, 4954, -4005,  -2202, 4181, -4003,  -2201, 5860, -3739,
  -2151, 5700, -3905,  -2143, 5663, -3927,  -2136, 2318, -2409,  -2135, 2324, -2353,  -2132, 5884, -3707,
  -2128, 5820, -3790,  -2110, 5717, -3874,  -2022, 6051, -3395,  -1523, 180, -1596,  -1503, 175, -1551,
  -1490, 176, -2482,  -1481, 151, -2484,  -1466, 177, -1491,  -1454, 124, -2483,  -1452, 182, -1475,
  -1407, 110, -2482,  -1365, 107, -2480,  -1315, 64, -1758,  -1264, 66, -1631,  -1243, 25, -1840,
  -1188, 10, -1952,  -1098, 27, -1592,  -1093, 0, -1935,  -1093, 51, -1552,  -1090, 10, -2124,
  -1089, 9, -1685,  -1015, 1, -2098,  -952, 0, -1678,  -949, 10, -1590,  -943, 17, -2231,
  -936, 182, -2618,  -915, 174, -2617,  -897, 66, -2375,  -868, 174, -2623,  -824, 18, -1570,
  -811, 179, -2621,  -778, 0, -1724,  -768, 1, -2144,  -728, 30, -2264,  -719, 4, -1639,
  -678, 6, -2139,  -639, 42, -1562,  -616, 29, -1594,  -603, 1, -1950,  -590, 11, -2051,
  -537, 17, -1797,  -485, 27, -1849,  -436, 66, -1685,  -373, 108, -2484,  -320, 111, -2483,
  -289, 119, -2481,  -286, 120, -2417,  -277, 182, -1476,  -262, 135, -2484,  -261, 173, -1501,
  -251, 161, -2488,  -245, 161, -2482,  -218, 174, -1581,  -207, 182, -1600,  382, 2323, -2457,
  570, 8492, 2979,  571, 6399, 3089,  579, 8500, 2981,  591, 8499, 2959,  597, 6384, 3102,
  612, 8376, 3042,  629, 8396, 3050,  661, 8378, 3067,  719, 8498, 3051,  1890, 7984, 1603,
  2164, 7740, 1116,  2180, 4018, -1741,  2194, 7710, 1079,  2214, 3942, -1710,  2217, 7400, 642,
  2222, 7518, 814,  2230, 5527, -1718,  2242, 4174, -1715,  2247, 4041, -1706,  2253, 6007, -1288,
  2257, 4955, -1704,  2268, 5553, -1688,  2283, 3936, -1649,  2284, 3964, -1283,  2285, 6004, -1274,
  2287, 5601, -1659,  2289, 7983, 1602,  2290, 4954, -1679,  2299, 3968, -1646,  2302, 5462, -1650,
  2309, 5688, -1577,  2310, 4017, -1282,  2315, 4009, -1648,  2316, 4954, -1651,  2323, 5646, -1598,
  2325, 5472, -1610,  2326, 4058, -1649,  2326, 4190, -1652,  2338, 5704, -1534,  2339, 4954, -1617,
  2345, 7982, 1610,  2349, 5553, -1554,  2353, 5984, -1251,  2355, 7319, 654,  2362, 4952, -1567,
  2364, 4206, -1559,  2366, 5621, -1488,  2366, 5966, -1264,  2369, 7976, 1613,  2369, 7892, 1487,
  2371, 7809, 1370,  2373, 4191, -1521,  2375, 6045, -1143,  2375, 4955, -1513,  2376, 4189, -1424,
  2379, 4194, -1480,  2382, 5956, -1258,  2383, 7886, 1498,  2384, 7586, 1071,  2385, 7966, 1619,
  2390, 5955, -1243,  2391, 7885, 1515,  2393, 5940, -1247,  2393, 6094, -1034,  2394, 7951, 1626,
  2397, 5948, -1218,  2398, 5921, -1232,  2398, 5794, -1285,  2398, 5747, -1286,  2440, 6356, 4008,
  2453, 6363, 4015,  2468, 6381, 4022,  2472, 6393, 4024,  2498, 8374, 3970,  2517, 8353, 3980,
  2537, 8479, 3914,  2540, 8480, 3943,  2549, 6263, 4024,  2557, 6305, 4027,  2561, 6432, 4024,
  2561, 6263, 3997,  2562, 6375, 4021,  2567, 6281, 4000,  2570, 6324, 4001,  2572, 6387, 4000,
  2586, 8479, 3952,  2594, 8477, 3971,  2600, 8463, 3976,  2601, 8477, 3946,  2602, 8381, 3979,
  2604, 8411, 3978,  2612, 8469, 3948,  2616, 8410, 3954,
]);

const standOutline = Float32Array.from(outline, value => value / 10000);

// A stand seen at the opening 26° field of view occupies 60.88% of the
// buffer height. Size the *silhouette*, not the transparent canvas. The
// hull fits a 0.94:1 gate at every orbit. Rotation never reallocates it.
export function standRaster(width,height,dpr,smallGPU) {
  const aspect = .94;
  const opening = Math.min((width-2)/.702, (height-2)/.6088);
  const budget = smallGPU ? 1800000 : 3950000;
  const density = Math.max(dpr,smallGPU ? 1.16 : 1.46);
  const h = Math.max(1, Math.round(Math.min(opening*density,Math.sqrt(budget/aspect))/dpr));
  return {width:Math.round(h*aspect), height:h};
}

let studio;
export function prepareStand(model,frame) {
  // Share a small generated light probe between both meshes and all visits.
  // It needs neither a network fetch nor a change to the shared phone model.
  try {
    studio ||= standStudio();
    model.setAttribute('environment-image',studio);
    model.setAttribute('exposure','.86');
    model.setAttribute('tone-mapping','neutral');
    model.addEventListener('load',()=>polishStand(model),{once:true});
  } catch { /* Keep the neutral studio if object URLs are unavailable. */ }
  const smallGPU = navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4;
  function resize() {
    const w = frame.clientWidth, h = frame.clientHeight;
    if (w<3 || h<3) return;
    const dpr = window.devicePixelRatio || 1;
    const size = standRaster(w,h,dpr,smallGPU);
    model.style.inset = '0 auto auto 0';
    model.style.width = size.width+'px';
    model.style.height = size.height+'px';
    // model-viewer measures the drag in fractions of the internal height.
    model.orbitSensitivity = size.height / (h * (dpr >= 1.4 ? 1 : 1.2));
  }
  resize();
  const watch = new ResizeObserver(resize);
  watch.observe(frame);
  window.addEventListener('resize',resize);
  return () => {
    watch.disconnect();
    window.removeEventListener('resize',resize);
  };
}

function standStudio() {
  // Linear radiance around the orbit. Broad overhead softbox, narrow vertical
  // strips for machined edges and a cool kick along the far side of the plate.
  const width=128, height=64;
  const header='#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y '+height+' +X '+width+'\n';
  const data=new Uint8Array(width*height*4);
  const bell=x=>Math.exp(-x*x);
  let at=0;
  for(let j=0;j<height;j++){
    const a=((j+.5)/height-.5)*Math.PI;
    for(let i=0;i<width;i++){
      const phi=((i+.5)/width-.5)*2*Math.PI;
      const x=Math.cos(a)*Math.cos(phi),y=-Math.sin(a),z=Math.cos(a)*Math.sin(phi);
      const panel=7*bell((y-.94)/.118)*bell((x+.22)/.6);
      const rim=13*bell((x-.92)/.12)*bell((z-.28)/.115)*bell((y-.18)/.62);
      const key=8*bell((z-.8)/.28)*bell((x+.44)/.26)*bell((y-.26)/.62);
      const back=17*bell((z+.86)/.18)*bell((y-.35)/.115);
      const bar=5*bell((x+.9)/.2)*bell((z+.22)/.085)*bell(y/.67);
      const fill=4.4*bell((z-.76)/.13)*bell((y+.10)/.148) +
                 2.7*bell((x-.92)/.14)*bell((y+.13)/.19);
      const neutral=.16+.18*(y+1)+panel+key+bar+fill+1.15*bell((y+.57)/.16);
      const r=neutral+.67*rim+.95*back, g=neutral+.84*rim+back, b=neutral+rim+back*1.1;
      const e=Math.ceil(Math.log2(b)), scale=255/2**e;
      data[at++]=r*scale;data[at++]=g*scale;data[at++]=b*scale;data[at++]=128+e;
    }
  }
  return URL.createObjectURL(new Blob([header,data],{type:'application/octet-stream'}))+'#arm.hdr';
}

function polishStand(model) {
  for (const material of model.model.materials) {
    const pbr = material.pbrMetallicRoughness;
    switch (material.name) {
      case 'Satin black powder coat':
        pbr.setMetallicFactor(.57);
        pbr.setRoughnessFactor(.229);
        break;
      case 'Graphite gas spring housing':
        pbr.setMetallicFactor(.69);
        pbr.setRoughnessFactor(.23);
        break;
      case 'Machined steel':
        pbr.setBaseColorFactor([.26,.28,.31,1]);
        pbr.setRoughnessFactor(.21);
        break;
      case 'Gunmetal fasteners':
        pbr.setMetallicFactor(.85);
        pbr.setRoughnessFactor(.2);
        pbr.setBaseColorFactor([.21,.23,.26,1]);
        break;
    }
  }
}


// Other products use their own GLB bounds, including transforms and accessories.
function boxCorners(model) {
  const center = model.getBoundingBoxCenter(), size = model.getDimensions();
  const corners = [];
  for (const dx of [-.5, .5]) {
    for (const dy of [-.5, .5]) {
      for (const dz of [-.5, .5]) {
        corners.push(center.x + dx * size.x, center.y + dy * size.y, center.z + dz * size.z);
      }
    }
  }
  return corners;
}

// Project the hull in CSS pixels relative to the optical centre. The viewer's
// orbit is spherical, measured clockwise from +Z, with polar angle from +Y.
function projectedBounds(vertices, theta, phi, radius, target, focal) {
  const sx = Math.sin(theta), cx = Math.cos(theta);
  const sy = Math.sin(phi), cy = Math.cos(phi);
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  for (let i = 0; i < vertices.length; i += 3) {
    const x = vertices[i] - target.x;
    const y = vertices[i + 1] - target.y;
    const z = vertices[i + 2] - target.z;
    const radial = sx * x + cx * z;
    const stretch = focal / (radius - sy * radial - cy * y);
    const u = (cx * x - sx * z) * stretch;
    const v = (cy * radial - sy * y) * stretch;
    left = Math.min(left, u);
    right = Math.max(right, u);
    top = Math.min(top, v);
    bottom = Math.max(bottom, v);
  }
  return {width:right - left, height:bottom - top, x:(left + right) / 2, y:(top + bottom) / 2};
}

export function fitRenderModel(model, frame, isStand = true) {
  let openingOrbit, vertices;
  let project, scheduled=0, previousYaw;
  function fit() {
    if (!model.loaded) return;
    const width = frame.clientWidth, height = frame.clientHeight;
    if (width < 3 || height < 3) return;
    const {theta, phi, radius} = model.getCameraOrbit();
    openingOrbit ??= {theta, phi};
    const target = model.getCameraTarget();
    const focal = model.clientHeight / (2 * Math.tan(model.getFieldOfView() * Math.PI / 360));
    vertices ??= isStand ? standOutline : boxCorners(model);
    const opening = projectedBounds(vertices, openingOrbit.theta, openingOrbit.phi, radius, target, focal);
    const x = (width - model.clientWidth) / 2 - model.offsetLeft;
    const y = (height - model.clientHeight) / 2 - model.offsetTop;
    // Only phones use auto-rotate. The viewer changes the model's yaw, not
    // the camera orbit, so an automatic turn emits no camera-change event.
    // Cache layout and camera measurements until an actual change.
    project = yaw => {
      previousYaw = yaw;
      const bounds = projectedBounds(vertices, theta - yaw, phi, radius, target, focal);
      // Keep the opening shot's magnification while rotating. Pull back only
      // where a more widely spread silhouette would otherwise leave the frame.
      const scale = (isStand ? 1 : .96) * Math.min(
        (width - 2) / Math.max(opening.width, bounds.width),
        (height - 2) / Math.max(opening.height, bounds.height)
      );
      const dx = x - bounds.x * scale, dy = y - bounds.y * scale;
      model.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
    };
    project(model.turntableRotation || 0);
  }
  function followTurntable() {
    const yaw = model.turntableRotation || 0;
    if (project && yaw !== previousYaw) project(yaw);
    scheduled = requestAnimationFrame(followTurntable);
  }
  function syncTurntable() {
    cancelAnimationFrame(scheduled);
    if (model.hasAttribute('auto-rotate')) followTurntable();
  }
  model.style.transformOrigin = 'center center';
  const observer = new ResizeObserver(fit);
  observer.observe(frame);
  observer.observe(model);
  const rotation = new MutationObserver(syncTurntable);
  rotation.observe(model, {attributes:true, attributeFilter:['auto-rotate']});
  model.addEventListener('load', fit);
  model.addEventListener('camera-change', fit);
  fit();
  syncTurntable();
  return () => {
    rotation.disconnect();
    cancelAnimationFrame(scheduled);
    observer.disconnect();
    model.removeEventListener('load', fit);
    model.removeEventListener('camera-change', fit);
  };
}

// Keep the interactive preview under the pointer until the detail model is ready
// and the user's orbit gesture, including its easing, has settled.
export function upgradeRenderPreview(preview, src, frame, isStand, replace, failed) {
  const controller = new AbortController();
  const {signal} = controller;
  const detail = frame.querySelector('template').content.firstElementChild.cloneNode(true);
  detail.inert = true;
  // The preview already occupies the frame. Swap directly on the settled orbit.
  detail.style.transition = 'none';
  detail.style.opacity = '0';
  detail.style.pointerEvents = 'none';
  detail.setAttribute('alt', preview.alt);
  detail.setAttribute('camera-orbit', preview.getAttribute('camera-orbit'));
  detail.setAttribute('exposure',preview.getAttribute('exposure'));
  let pressed = false;
  let ready = false;
  let timer;
  const stopRaster = isStand ? prepareStand(detail,frame) : null;
  let stopFit;
  function cleanup() {
    stopFit?.();
    stopRaster?.();
  }

  function cancel() {
    controller.abort();
    clearTimeout(timer);
    cleanup();
    detail.remove();
  }
  function queueSwap() {
    clearTimeout(timer);
    if (!ready || pressed || signal.aborted) return;
    timer = setTimeout(async () => {
      const orbit = preview.getCameraOrbit();
      detail.cameraOrbit = `${orbit.theta}rad ${orbit.phi}rad ${orbit.radius}m`;
      await detail.updateComplete;
      if (pressed || signal.aborted) return;
      detail.jumpCameraToGoal();
      const focused = document.activeElement === preview;
      controller.abort();
      detail.inert = false;
      detail.style.removeProperty('opacity');
      detail.style.removeProperty('pointer-events');
      replace(detail, cleanup);
      if (focused) detail.focus({preventScroll:true});
    }, 120);
  }
  preview.addEventListener('pointerdown', () => {
    pressed = true;
    clearTimeout(timer);
  }, {signal});
  function release() {
    pressed = false;
    queueSwap();
  }
  for (const type of ['pointerup', 'pointercancel', 'blur']) {
    window.addEventListener(type, release, {signal, capture:true});
  }
  preview.addEventListener('camera-change', queueSwap, {signal});
  detail.addEventListener('load', () => {
    stopFit = fitRenderModel(detail, frame, isStand);
    ready = true;
    queueSwap();
  }, {signal, once:true});
  detail.addEventListener('error', () => {
    cancel();
    failed?.();
  }, {signal, once:true});
  detail.setAttribute('src', src);
  frame.append(detail);
  detail.shadowRoot?.querySelector('.userInput')?.part.add('orbit-surface');
  return () => { if (!signal.aborted) cancel(); };
}
