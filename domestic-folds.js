(() => {
  const tau = Math.PI * 2;
  const width = 352;
  const height = 216;

  // Side-to-side positions down the frame. The outer folds cross the narrow
  // margins, while the inner folds turn back on themselves at the lower lip.
  const folds = [
    {spine: [-.06, .02, .14, .025, -.07], span: .19, swing: .085, phase: .4, face: [44, 39, 99], light: [64, 105, 124]},
    {spine: [.12, .17, .30, .44, .36], span: .18, swing: .09, phase: 1.2, face: [43, 32, 94], light: [115, 102, 146]},
    {spine: [.45, .34, .44, .54, .47], span: .14, swing: .08, phase: 2.4, face: [52, 32, 95], light: [128, 102, 144]},
    {spine: [.78, .81, .71, .58, .41], span: .19, swing: -.10, phase: 4.5, face: [52, 34, 87], light: [149, 104, 106]},
    {spine: [1.10, .93, .86, 1.00, .91], span: .20, swing: -.085, phase: 5.5, face: [50, 32, 89], light: [145, 112, 90]},
    {spine: [.88, .96, 1.12, .92, .65], span: .15, swing: -.08, phase: 3.3, face: [35, 32, 77], light: [102, 96, 135]}
  ];

  // A soft shoulder and an asymmetric, rolled highlight across a polished fold.
  // Both profiles die away at the margins so separate sheets can overlap.
  const shoulder = new Float32Array(257);
  const lip = new Float32Array(257);
  for (let i = 0; i < shoulder.length; i++) {
    const x = (i - 128) / 128;
    const feather = (1 - x * x) ** 2;
    shoulder[i] = feather * Math.exp(-5 * (x + .32) ** 2);
    lip[i] = feather * (Math.exp(-(x < 0 ? 29 : 100) * x * x)
      + .13 * Math.exp(-70 * (x - .48) ** 2));
  }

  let surface, brush, backdrop, frame;
  function prepare() {
    surface = document.createElement('canvas');
    surface.width = width;
    surface.height = height;
    brush = surface.getContext('2d');
    frame = brush.createImageData(width, height);
    backdrop = new Uint8ClampedArray(frame.data.length);
    folds.forEach(fold => { fold.center = new Float32Array(height); });
    for (let y = 0; y < height; y++) {
      const v = y / (height - 1);
      const segment = Math.min(3, Math.floor(v * 4));
      const f = v * 4 - segment;
      for (const fold of folds) {
        const points = fold.spine;
        const a = points[Math.max(0, segment - 1)], b = points[segment];
        const c = points[segment + 1], d = points[Math.min(4, segment + 2)];
        fold.center[y] = b + .5 * f * (c - a + f * (2*a - 5*b + 4*c - d
          + f * (3*b - a - 3*c + d)));
      }
      for (let x = 0; x < width; x++) {
        const u = x / (width - 1);
        const violet = .5 + .5 * Math.cos(Math.PI * (1.55 * u - v * .7));
        const pos = (y * width + x) * 4;
        backdrop[pos] = 9 + 9 * violet;
        backdrop[pos + 1] = 11 + 3 * (1 - v);
        backdrop[pos + 2] = 28 + 12 * violet;
        backdrop[pos + 3] = 222;
      }
    }
  }

  function paintFold(fold, angle) {
    const phase = angle + fold.phase;
    const lightY = .48 - .56 * Math.cos(phase);
    const pulse = .35 + .65 * (.5 + .5 * Math.cos(phase - .7));
    const pixels = frame.data;
    for (let y = 0; y < height; y++) {
      const v = y / (height - 1);
      const ripple = Math.sin(phase - 4.6*v);
      const reach = 1 - .42 * Math.exp(-28 * (v - .78) ** 2);
      const center = width * (fold.center[y] + fold.swing * reach *
        (ripple + .27 * Math.sin(2*phase + 5.4*v)));
      const radius = width * fold.span * reach * (.76 + .30 * Math.cos(4*v - phase));
      const begin = Math.max(0, Math.ceil(center - radius));
      const end = Math.min(width, Math.floor(center + radius) + 1);
      const lit = pulse * (.09 + .40 * Math.exp(-9 * (v - lightY) ** 2));
      const diffuse = .22 + .16 * (.5 + .5 * ripple);
      const rFace = diffuse * fold.face[0], gFace = diffuse * fold.face[1], bFace = diffuse * fold.face[2];
      const rLip = lit * fold.light[0], gLip = lit * fold.light[1], bLip = lit * fold.light[2];
      const step = 128 / radius;
      let index = 128 + (begin - center) * step;
      let pos = (y * width + begin) * 4;
      for (let x = begin; x < end; x++, pos += 4, index += step) {
        const i = index | 0;
        const s = shoulder[i], l = lip[i];
        pixels[pos] += s*rFace + l*rLip;
        pixels[pos + 1] += s*gFace + l*gLip;
        pixels[pos + 2] += s*bFace + l*bLip;
      }
    }
  }

  window.drawDomesticFolds = (ctx, viewWidth, viewHeight, timeSeconds) => {
    if (!surface) prepare();
    frame.data.set(backdrop);
    const angle = tau * (timeSeconds % 14) / 14;
    for (const fold of folds) paintFold(fold, angle);
    brush.putImageData(frame, 0, 0);
    ctx.drawImage(surface, 0, 0, viewWidth, viewHeight);
  };
})();
