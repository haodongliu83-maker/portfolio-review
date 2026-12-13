// Folding study for the desktop portfolio. The PDF coordinates below are millimetres.
(() => {
  const root = document.getElementById('packaging');
  const reader = document.getElementById('packaging-reader');
  const desktop = matchMedia('(min-width:701px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
  const $ = (s) => root.querySelector(s) || reader.querySelector(s);
  const all = (s) => [...root.querySelectorAll(s), ...reader.querySelectorAll(s)];
  const pathsFor = (kind) => 'assets/packaging/' + kind + '-';
  const art = Array.from({ length: 6 }, (_, i) =>
    ['print', 'sheet', 'thumb'].map((kind) => pathsFor(kind) + (i + 1) + '.jpg')
  );
  // prettier-ignore
  const sizes = [[2589.9095888888887, 1152.5098305555555], [1169.3041694444446, 618.690025], [2790.31065, 1494.449922222222], [1041.8526138888888, 463.6244361111111], [543.8090611111111, 241.99507805555555], [1793.0195138888887, 797.8937277777778]]
  // prettier-ignore
  const diagrams = [
  [{"origin":[578.4709,373.7549],"CUT":[[[2.8,-232.5],[1.6,-155.775],[0.8,0],[0,0],[-32,14.175],[-32,390.825],[0,405],[0.8,405],[1.6,560.775],[2.8,637.5],[517.2,637.5],[518.4,560.775],[519.2,405],[520,405],[520.8,405],[521.6,560.775],[522.8,637.5],[982.2,637.5],[983.4,560.775],[984.2,405],[985,405],[985.8,405],[986.6,560.775],[987.8,637.5],[1502.2,637.5],[1503.4,560.775],[1504.2,405],[1505,405],[1505.8,405],[1506.6,560.775],[1507.8,637.5],[1967.2,637.5],[1968.4,560.775],[1969.2,405],[1970,405],[1970,0],[1969.2,0],[1968.4,-155.775],[1967.2,-232.5],[1507.8,-232.5],[1506.6,-155.775],[1505.8,0],[1505,0],[1504.2,0],[1503.4,-155.775],[1502.2,-232.5],[987.8,-232.5],[986.6,-155.775],[985.8,0],[985,0],[984.2,0],[983.4,-155.775],[982.2,-232.5],[522.8,-232.5],[521.6,-155.775],[520.8,0],[520,0],[519.2,0],[518.4,-155.775],[517.2,-232.5],[2.8,-232.5]]],"CREASE":[[[0.8,0],[519.2,0]],[[0.8,405],[519.2,405]],[[520,0],[520,405]],[[520.8,0],[984.2,0]],[[520.8,405],[984.2,405]],[[985,0],[985,405]],[[985.8,0],[1504.2,0]],[[985.8,405],[1504.2,405]],[[1505,0],[1505,405]],[[1505.8,0],[1969.2,0]],[[1505.8,405],[1969.2,405]],[[0,0],[0,405]]],"box":[-32,-232.5,2002,870]}],
  [{"origin":[401.7231,340.845],"CUT":[[[0,-75],[0,0],[-75,0],[-78,0],[-151,0],[-151,34.8],[-155,35.8],[-155,50.475],[-151,51.475],[-151,104.4],[-155,105.4],[-155,120.075],[-151,121.075],[-151,145],[-78,145],[-75,145],[0,145],[0,147],[-45,152],[-47.25,197.5],[0,218],[0,220],[280,220],[280,218],[327.25,197.5],[325,152],[280,147],[280,145],[355,145],[358,145],[431,145],[431,121.075],[435,120.075],[435,105.4],[431,104.4],[431,51.475],[435,50.475],[435,35.8],[431,34.8],[431,0],[358,0],[355,0],[280,0],[280,-75],[280,-78],[331,-87],[331,-208],[320.8,-216],[280,-218],[280,-220],[279.2,-262.21],[267.4,-283],[12.6,-283],[0.8,-262.21],[0,-220],[0,-218],[-40.8,-216],[-51,-208],[-51,-87],[0,-78],[0,-75]],[[2,34.2],[2,52.075]],[[2,103.8],[2,121.675]],[[278,34.2],[278,52.075]],[[278,103.8],[278,121.675]]],"CREASE":[[[0,0],[280,0]],[[0,-75],[280,-75]],[[0,-220],[280,-220]],[[0,145],[280,145]],[[0,147],[0,218]],[[0,-218],[0,-78]],[[0,0],[0,145]],[[-75,0],[-75,145]],[[-78,0],[-78,145]],[[280,147],[280,218]],[[280,-218],[280,-78]],[[280,0],[280,145]],[[355,0],[355,145]],[[358,0],[358,145]]],"box":[-155,-283,590,503]}],
  [{"origin":[713.7555,804.9103],"CUT":[[[0,0],[-125,0],[-125,432],[0,432],[0,433],[-75,438],[-75,551],[0,556],[0,557],[517,557],[517,556],[592,551],[592,438],[517,433],[517,432],[642,432],[642,0],[517,0],[517,-1],[592,-6],[592,-119],[517,-124],[517,-125],[0,-125],[0,-124],[-75,-119],[-75,-6],[0,-1],[0,0]]],"CREASE":[[[0,0],[517,0]],[[0,-124],[0,-1]],[[517,-124],[517,-1]],[[0,432],[517,432]],[[0,433],[0,556]],[[517,433],[517,556]],[[0,0],[0,432]],[[517,0],[517,432]]],"box":[-125,-125,767,682]},{"origin":[1840.666,534.725],"CUT":[[[0,0],[-395,0],[-395,425],[0,425],[0,426],[-93.5,431],[-93.5,814],[0,819],[0,820],[510,820],[510,819],[603.5,814],[603.5,431],[510,426],[510,425],[905,425],[905,0],[510,0],[510,-1],[603.5,-6],[603.5,-389],[510,-394],[510,-395],[0,-395],[0,-394],[-93.5,-389],[-93.5,-6],[0,-1],[0,0]]],"CREASE":[[[0,0],[510,0]],[[0,-394],[0,-1]],[[510,-394],[510,-1]],[[0,425],[510,425]],[[0,426],[0,819]],[[510,426],[510,819]],[[0,0],[0,425]],[[510,0],[510,425]]],"box":[-395,-395,1300,1215]}],
  [{"origin":[234.8309,296.1364],"CUT":[[[0,118],[168,118],[238,118],[406,118],[476,118],[476,0],[406,0],[238,0],[168,0],[91,0],[90.98501,0.457822],[90.94011,0.913683],[90.8655,1.365632],[90.76148,1.811733],[90.62851,2.250076],[90.46716,2.678784],[90.27811,3.096021],[90.06218,3.5],[89.82029,3.888992],[89.55347,4.26133],[89.26288,4.615421],[88.94975,4.949747],[88.61542,5.262879],[88.26133,5.553473],[87.88899,5.820287],[87.5,6.062178],[87.09602,6.278109],[86.67878,6.467157],[86.25008,6.628511],[85.81173,6.761481],[85.36563,6.865497],[84.91368,6.940114],[84.45782,6.985012],[84,7],[83.54218,6.985012],[83.08632,6.940114],[82.63437,6.865497],[82.18827,6.761481],[81.74992,6.628511],[81.32122,6.467157],[80.90398,6.278109],[80.5,6.062178],[80.11101,5.820287],[79.73867,5.553473],[79.38458,5.262879],[79.05025,4.949747],[78.73712,4.615421],[78.44653,4.26133],[78.17971,3.888992],[77.93782,3.5],[77.72189,3.096021],[77.53284,2.678784],[77.37149,2.250076],[77.23852,1.811733],[77.1345,1.365632],[77.05989,0.913683],[77.01499,0.457822],[77,0],[0,0],[-15,3],[-15,115],[0,118]]],"CREASE":[[[168,0],[168,118]],[[238,0],[238,118]],[[406,0],[406,118]],[[0,0],[0,118]]],"box":[-15,0,491,118]},{"origin":[795.1829,173.8122],"CUT":[[[0,0],[-66,0],[-66,116],[0,116],[0,117],[-25.52,122],[-25.52,176],[0,181],[0,182],[164,182],[164,181],[189.52,176],[189.52,122],[164,117],[164,116],[230,116],[230,0],[164,0],[164,-1],[189.52,-6],[189.52,-60],[164,-65],[164,-66],[93.48,-66],[93.46194,-65.35631],[93.40782,-64.71465],[93.3178,-64.07703],[93.19217,-63.44546],[93.03133,-62.82193],[92.83578,-62.2084],[92.60614,-61.60679],[92.34312,-61.01901],[92.04756,-60.44691],[91.72039,-59.89227],[91.36264,-59.35685],[90.97543,-58.84234],[90.55997,-58.35034],[90.11759,-57.88241],[89.64966,-57.44003],[89.15766,-57.02457],[88.64315,-56.63736],[88.10773,-56.27961],[87.55309,-55.95244],[86.98099,-55.65688],[86.39321,-55.39386],[85.7916,-55.16422],[85.17807,-54.96867],[84.55454,-54.80783],[83.92297,-54.6822],[83.28535,-54.59218],[82.64369,-54.53806],[82,-54.52],[81.35631,-54.53806],[80.71465,-54.59218],[80.07703,-54.6822],[79.44546,-54.80783],[78.82193,-54.96867],[78.2084,-55.16422],[77.60679,-55.39386],[77.01901,-55.65688],[76.44691,-55.95244],[75.89227,-56.27961],[75.35685,-56.63736],[74.84234,-57.02457],[74.35034,-57.44003],[73.88241,-57.88241],[73.44003,-58.35034],[73.02457,-58.84234],[72.63736,-59.35685],[72.27961,-59.89227],[71.95244,-60.44691],[71.65688,-61.01901],[71.39386,-61.60679],[71.16422,-62.2084],[70.96867,-62.82193],[70.80783,-63.44546],[70.6822,-64.07703],[70.59218,-64.71465],[70.53806,-65.35631],[70.52,-66],[0,-66],[0,-65],[-25.52,-60],[-25.52,-6],[0,-1],[0,0]]],"CREASE":[[[0,0],[164,0]],[[0,-65],[0,-1]],[[164,-65],[164,-1]],[[0,116],[164,116]],[[0,117],[0,181]],[[164,117],[164,181]],[[0,0],[0,116]],[[164,0],[164,116]]],"box":[-66,-66,296,248]}],
  [{"origin":[166.9658,37.08754],"CUT":[[[-48.84879,45.59565],[-42,46.39565],[-42,47.232],[0,47.232],[0,48],[0,48.672],[-14.1504,49.472],[-21.12,52.896],[-21.12,85.104],[-14.1504,88.528],[0,89.328],[0,90],[0,138],[0,138.672],[-14.1504,139.472],[-21.12,142.896],[-21.12,175.104],[-14.1504,178.528],[0,179.328],[0,180],[196,180],[196,179.328],[210.1504,178.528],[217.12,175.104],[217.12,142.896],[210.1504,139.472],[196,138.672],[196,138],[196,137.232],[238,137.232],[238,136.3956],[244.8488,135.5956],[248.2221,133.3956],[248.2221,94.60435],[244.8488,92.40435],[238,91.60435],[238,90.768],[196,90.768],[196,90],[196,89.328],[210.1504,88.528],[217.12,85.104],[217.12,52.896],[210.1504,49.472],[196,48.672],[196,48],[196,0],[189.14,-12.18],[6.86,-12.18],[0,0],[0,0.768],[-42,0.768],[-42,1.604352],[-48.84879,2.404352],[-52.22208,4.604352],[-52.22208,43.39565],[-48.84879,45.59565]],[[-42,1.604352],[-39.7,1.604352]],[[-42,46.39565],[-39.7,46.39565]],[[238,91.60435],[235.7,91.60435]],[[238,136.3956],[235.7,136.3956]]],"CREASE":[[[0,0.768],[0,47.232]],[[-42,1.604352],[-42,46.39565]],[[0,48],[196,48]],[[0,48.672],[0,89.328]],[[196,48.672],[196,89.328]],[[0,90],[196,90]],[[196,90.768],[196,137.232]],[[238,91.60435],[238,136.3956]],[[0,138],[196,138]],[[0,138.672],[0,179.328]],[[196,138.672],[196,179.328]],[[0,0],[196,0]]],"box":[-52.22208,-12.18,300.44418,192.18]}],
  [{"origin":[395.3271,426.7252],"CUT":[[[799,286],[816,269],[816,0],[799,-17],[0,-17],[-17,0],[-17,269],[0,286],[799,286]]],"CREASE":[[[0,0],[0,269]],[[343,0],[343,269]],[[350,0],[350,269]],[[449,0],[449,269]],[[456,0],[456,269]],[[799,0],[799,269]],[[0,0],[799,0]],[[0,269],[799,269]]],"box":[-17,-17,833,303]},{"origin":[1336.331,267.9468],"CUT":[[[0,0],[-92,0],[-92,262],[0,262],[0,263],[-55.2,268],[-55.2,348],[0,353],[0,354],[336,354],[336,353],[391.2,348],[391.2,268],[336,263],[336,262],[428,262],[428,0],[336,0],[336,-1],[391.2,-6],[391.2,-86],[336,-91],[336,-92],[0,-92],[0,-91],[-55.2,-86],[-55.2,-6],[0,-1],[0,0]]],"CREASE":[[[0,0],[336,0]],[[0,-91],[0,-1]],[[336,-91],[336,-1]],[[0,262],[336,262]],[[0,263],[0,353]],[[336,263],[336,353]],[[0,0],[0,262]],[[336,0],[336,262]]],"box":[-92,-92,520,446]}]
]
  const px = (n) => n + 'px',
    xyz = (x, y, z) => 'translate3d(' + [x, y, z].map(px).join(',') + ')';
  const add = (parent, cl, tag = 'div') => {
    const n = document.createElement(tag);
    n.className = cl;
    parent.appendChild(n);
    return n;
  };
  const data = [
    {
      id: 4,
      name: '便携剃须刀',
      brand: 'PHILIPS',
      code: 'S716',
      type: '滑套抽屉盒',
      size: [168, 118, 70],
      angle: [-42, -29],
      tint: '#a038637c',
    },
    {
      id: 6,
      name: 'AI 刷护礼盒',
      brand: 'usmile',
      code: 'AI-CARE',
      type: '书型翻盖礼盒',
      size: [338, 264, 96],
      angle: [-42, -29],
      tint: '#7378e488',
    },
    {
      id: 5,
      name: '雪涧橙花牙膏',
      brand: 'usmile',
      code: 'NEROLI',
      type: '两端反向插舌盒',
      size: [196, 48, 42],
      angle: [-23, -23],
      tint: '#ae6e396e',
    },
    {
      id: 2,
      name: '工业内窥镜',
      brand: 'G40M-A',
      code: 'G40M-A',
      type: '双侧墙翻盖锁扣盒',
      size: [280, 145, 75],
      angle: [-43, -26],
      tint: '#a6521e75',
    },
    {
      id: 1,
      name: '双仓空气炸锅',
      brand: 'PHILIPS',
      code: 'NA555',
      type: '对口开槽箱',
      size: [520, 465, 405],
      angle: [-19, -27],
      tint: '#34878f8c',
    },
    {
      id: 3,
      name: '户外储能电源',
      brand: 'FOSSiBOT',
      code: 'F2400',
      type: '双片天地套合箱',
      size: [510, 425, 395],
      angle: [-32, -28],
      tint: '#368e726e',
    },
  ];
  const stage = $('#pkg-stage'),
    rotor = $('#pkg-rotor'),
    dialog = reader,
    desk = $('#pkg-desk'),
    sheet = $('#pkg-sheet');
  let index = 0,
    pitch,
    yaw,
    scale,
    moved = false,
    gesture = null,
    cycle = 0;
  function texture(face, work, w, h, src, frac = 1, y = 0) {
    const [x0, y0, w0, h0, r = 0, ink] = src;
    const tile = add(face, 'tex'),
      [sw, sh] = sizes[work.id - 1],
      turn = Math.abs(r) === 90;
    const trim = work.id === 4 ? 0.18 : 0.39;
    const tw = w0 - trim * 2,
      th = h0 - trim * 2;
    Object.assign(tile.style, {
      width: px(turn ? h * frac : w),
      height: px(turn ? w : h * frac),
      top: (y + frac / 2) * 100 + '%',
      transform: 'translate(-50%,-50%) rotate(' + r + 'deg)',
      backgroundImage: 'var(--ink-face,url(' + art[work.id - 1][2] + '))',
      backgroundPosition: ((x0 + trim) / (sw - tw)) * 100 + '% ' + ((y0 + trim) / (sh - th)) * 100 + '%',
      backgroundSize: (100 * sw) / tw + '% ' + (100 * sh) / th + '%',
      backgroundColor: ink || 'transparent',
    });
  }
  function thumbnail(parent, work, u) {
    function box(w, h, d, layers, offset = 0) {
      const piece = add(parent, 'piece');
      if (offset) piece.style.transform = xyz(0, u * offset, 0);
      const sides = {
        top: [w, d, 'rotateX(90deg)', h],
        bottom: [w, d, 'rotateX(-90deg)', h],
        front: [w, h, '', d],
        back: [w, h, 'rotateY(180deg)', d],
        right: [d, h, 'rotateY(90deg)', w],
        left: [d, h, 'rotateY(-90deg)', w],
      };
      for (const [name, tex] of Object.entries(layers)) {
        if (!tex || ['back', 'bottom', 'left'].includes(name)) continue;
        const [a, b, r, c] = sides[name],
          face = add(piece, 'box-face ' + name),
          fw = a * u + 0.38,
          fh = b * u + 0.38;
        Object.assign(face.style, {
          width: px(fw),
          height: px(fh),
          marginLeft: px(-fw / 2),
          marginTop: px(-fh / 2),
          transform: r + ' translateZ(' + px((c * u) / 2) + ')',
        });
        if (typeof tex === 'string') face.style.background = tex;
        else if (typeof tex === 'function') tex(face, fw, fh);
        else texture(face, work, fw, fh, tex);
      }
      return piece;
    }
    // PDF artwork origins are in mm, referenced to the crease rather than to the bleed.
    if (work.id === 4) {
      const x = 234.8309,
        y = 296.1364,
        l = 795.1829,
        t = 173.8122;
      const rim = '#58384a';
      box(168, 70, 118, {
        top: (f, w, h) => {
          texture(f, work, w, h, [x, y, 168, 118]);
          f.style.maskImage =
            'radial-gradient(circle at 50% 0, transparent ' + px(u * 6.8) + ', black ' + px(u * 7.12) + ')';
        },
        bottom: [x + 238, y, 168, 118, 180],
        right: [x + 168, y, 70, 118, 90],
        left: [x + 406, y, 70, 118, -90],
        front: rim,
        back: rim,
      });
      const drawer = box(164, 66, 116, {
        front: (f, w, h) => {
          texture(f, work, w, h, [l, t - 66, 164, 66]);
          f.style.maskImage =
            'radial-gradient(circle at 50% 0, transparent ' + px(u * 11.15) + ', black ' + px(u * 11.5) + ')';
        },
        right: [l + 164, t, 66, 116, 90],
        left: [l - 66, t, 66, 116, -90],
        bottom: '#d3c5cb',
        back: [l, t + 116, 164, 66],
        top: '#371f2d',
      });
      drawer.style.transform = xyz(0, 0, 1.25 * u);
    } else if (work.id === 1) {
      const l = 578.4709,
        t = 373.7549;
      const flap = (y) => (f, w, h) => {
        texture(f, work, w, h, [l + 985, y, 520, 232.5, 180], 0.5);
        texture(f, work, w, h, [l, y, 520, 232.5], 0.5, 0.5);
        const crease = add(f, '');
        crease.style.cssText =
          'position:absolute;left:0;top:50%;width:100%;border-top:1px solid #050f1c66;border-bottom:1px solid #fff2';
      };
      box(520, 405, 465, {
        front: [l, t, 520, 405],
        right: [l + 520, t, 465, 405],
        back: [l + 985, t, 520, 405],
        left: [l + 1505, t, 465, 405],
        top: flap(t - 232.5),
        bottom: flap(t + 405),
      });
    } else if (work.id === 2) {
      const l = 401.7231,
        t = 340.845;
      box(280, 75, 145, {
        top: [l, t - 220, 280, 145],
        front: [l + 6, t - 282, 268, 61],
        back: [l, t - 75, 280, 75],
        bottom: [l, t, 280, 145],
        right: [l - 75, t, 75, 145, 90],
        left: [l + 280, t, 75, 145, -90],
      });
    } else if (work.id === 3) {
      const l = 713.7555,
        t = 804.9103,
        x = 1840.666,
        y = 534.725;
      box(510, 395, 425, {
        front: [x, y - 395, 510, 395],
        right: [x + 510, y, 395, 425, 90],
        left: [x - 395, y, 395, 425, -90],
        back: [x, y + 425, 510, 395],
        bottom: [x, y, 510, 425],
      });
      box(
        517,
        125,
        432,
        {
          top: [l, t, 517, 432],
          front: [l, t + 432, 517, 125],
          right: [l + 517, t, 125, 432, 90],
          left: [l - 125, t, 125, 432, -90],
          back: [l, t - 125, 517, 125],
          bottom: '#17271f',
        },
        -140
      );
    } else if (work.id === 5) {
      const l = 166.9658,
        t = 37.08754;
      box(196, 48, 42, {
        front: [l, t, 196, 48],
        top: [l, t + 48, 196, 42],
        back: [l, t + 90, 196, 48],
        bottom: [l, t + 138, 196, 42],
        right: [l + 196, t + 90, 42, 48],
        left: [l - 42, t, 42, 48],
      });
    } else {
      const l = 395.3271,
        t = 426.7252,
        x = 1336.331,
        y = 267.9468;
      box(336, 92, 262, {
        front: [x, y - 92, 336, 92],
        right: [x + 336, y, 92, 262, 90],
        left: [l + 350, t, 99, 269, -90],
        back: [x, y + 262, 336, 92],
        bottom: '#c0bdda',
      });
      box(
        343,
        4,
        269,
        {
          top: [l + 456, t, 343, 269],
          right: '#adb2d7',
          left: '#949ebb',
          front: '#cacbe1',
          back: '#b9bfd7',
          bottom: '#b7b8ca',
        },
        -48
      );
      box(
        343,
        4,
        269,
        {
          top: '#cccde8',
          right: '#a3a7c7',
          left: '#959cbe',
          front: '#cacbe1',
          back: '#b9bfd7',
          bottom: [l, t, 343, 269],
        },
        48
      );
    }
  }
  function rotation(p, y) {
    return 'rotateX(' + p + 'deg) rotateY(' + y + 'deg)';
  }
  function fit(work, width, height, mini = false) {
    const [w, d, h] = work.size,
      [rx, ry] = work.angle,
      p = (Math.abs(rx) * Math.PI) / 180,
      a = (Math.abs(ry) * Math.PI) / 180;
    const long = d + (work.id === 4 && !mini ? 27 : 0);
    const fw = w * Math.abs(Math.cos(a)) + long * Math.abs(Math.sin(a)),
      fh = h * Math.cos(p) + Math.sin(p) * (w * Math.abs(Math.sin(a)) + long * Math.abs(Math.cos(a)));
    return Math.min(((mini ? 0.91 : 0.92) * width) / fw, ((mini ? 0.88 : 0.87) * height) / fh);
  }
  function makeChoices() {
    data.forEach((w, i) => {
      const b = add($('#pkg-works'), 'choice', 'button');
      const thumb = add(b, 'thumb');
      thumb.setAttribute('aria-hidden', 'true');
      const label = add(b, '', 'b');
      label.textContent = w.name;
      add(label, '', 'small').textContent = w.code;
      b.onclick = () => choose(i);
    });
  }
  function thumbs() {
    all('.thumb').forEach((el, i) => {
      el.replaceChildren();
      const model = add(el, 'mini');
      model.style.transform = rotation(...data[i].angle);
      thumbnail(model, data[i], fit(data[i], el.clientWidth, el.clientHeight, true));
    });
  }
  function turn() {
    if (rig) rig(progress);
  }
  function reset(animate = true) {
    const work = data[index];
    [pitch, yaw] = work.angle;
    rotor.style.transition =
      animate && !reducedMotion.matches ? 'transform .55s cubic-bezier(.2,.8,.25,1)' : 'none';
    turn();
  }
  function render() {
    const w = data[index];
    rotor.replaceChildren();
    scale = fit(w, stage.clientWidth, stage.clientHeight) * ({ 6: 0.9, 2: 0.94, 1: 0.94, 5: 0.96 }[w.id] || 1);
    stage.style.setProperty('--persp', px(Math.max(900, stage.clientWidth * 2.96)));
    rig = makeRig(w);
    turn();
    drawPlan(w);
  }
  function choose(i, init = false) {
    i = (i + data.length) % data.length;
    if (!init && i === index) return;
    endTurn();
    index = i;
    const work = data[i],
      num = String(i + 1).padStart(2, '0');
    const token = ++cycle;
    root.dataset.ready = 'wait';
    root.dataset.current = work.code;
    rotor.style.removeProperty('--ink-face');
    const print = new Image();
    print.src = art[work.id - 1][0];
    print
      .decode()
      .then(() => {
        if (token === cycle) rotor.style.setProperty('--ink-face', 'url(' + art[work.id - 1][0] + ')');
      })
      .catch(() => {});
    all('.choice').forEach((b, j) => b.setAttribute('aria-current', String(i === j)));
    $('#pkg-num').textContent = num;
    $('#pkg-structure').textContent = work.type;
    $('#pkg-brand').textContent = work.code;
    $('#pkg-name').textContent =
      (work.brand === 'PHILIPS' ? '飞利浦' : work.brand === 'usmile' ? '笑容加' : '') + work.name;
    $('#pkg-dims').textContent = work.size.join(' × ') + ' mm';
    cancelAnimationFrame(rafId);
    progress = endpoint;
    returnPose = null;
    rig = null;
    labelMode();
    $('#pkg-product').classList.remove('working');
    root.style.setProperty('--glow', work.tint);
    reset(false);
    render();
    if (dialog.open) showSheet();
    root.dataset.ready = 'yes';
  }
  const message = $('#pkg-message');
  const zoomButton = $('#pkg-zoom');
  let request = 0, pan = null, didPan = false;
  function zoom(ev) {
    if (sheet.hidden || !sheet.naturalWidth) return;
    const start = sheet.getBoundingClientRect(),
      rx = ev ? (ev.clientX - start.left) / start.width : 0.5,
      ry = ev ? (ev.clientY - start.top) / start.height : 0.5;
    const big = desk.classList.toggle('zoom');
    zoomButton.textContent = big ? '适合屏幕' : '放大查看';
    zoomButton.setAttribute('aria-pressed', String(big));
    desk.scrollTo(
      big ? rx * sheet.clientWidth - desk.clientWidth / 2 : 0,
      big ? ry * sheet.clientHeight - desk.clientHeight / 2 : 0
    );
  }
  function endPan() {
    if (pan && sheet.hasPointerCapture(pan.id)) sheet.releasePointerCapture(pan.id);
    pan = null;
    desk.classList.remove('panning');
  }
  sheet.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    didPan = false;
    if (!desk.classList.contains('zoom')) return;
    sheet.setPointerCapture(e.pointerId);
    pan = { id: e.pointerId, x: e.clientX, y: e.clientY, left: desk.scrollLeft, top: desk.scrollTop };
  };
  sheet.onpointermove = (e) => {
    if (pan?.id !== e.pointerId) return;
    const dx = pan.x - e.clientX, dy = pan.y - e.clientY;
    if (!didPan && Math.hypot(dx, dy) < 4) return;
    didPan = true;
    desk.classList.add('panning');
    desk.scrollTo(pan.left + dx, pan.top + dy);
  };
  sheet.onlostpointercapture = endPan;
  sheet.onpointercancel = endPan;
  async function showSheet() {
    endPan();
    const ticket = ++request;
    const w = data[index];
    $('#pkg-sheetName').textContent = w.name + ' · ' + w.code;
    $('#pkg-sheetNum').textContent = $('#pkg-num').textContent + ' / 06';
    $('#pkg-sheetType').textContent = w.type + '　' + $('#pkg-dims').textContent;
    desk.classList.remove('zoom');
    desk.scrollTo(0, 0);
    zoomButton.setAttribute('aria-pressed', 'false');
    zoomButton.textContent = '放大查看';
    zoomButton.disabled = true;
    sheet.hidden = true;
    message.hidden = false;
    message.querySelector('span').textContent = '正在载入刀版…';
    message.querySelector('button').hidden = true;
    sheet.alt = w.name + '包装印刷展开图';
    sheet.src = art[w.id - 1][1];
    if (!dialog.open) dialog.showModal();
    try {
      await sheet.decode();
      if (ticket !== request || !dialog.open) return;
      message.hidden = true;
      sheet.hidden = false;
      zoomButton.disabled = false;
    } catch {
      if (ticket !== request || !dialog.open) return;
      message.querySelector('span').textContent = '刀版加载失败';
      message.querySelector('button').hidden = false;
    }
  }
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    ++request;
    endPan();
  });
  message.querySelector('button').onclick = showSheet;
  $('#pkg-view').onclick = () => { mount(); showSheet(); };
  zoomButton.onclick = () => zoom();
  sheet.onclick = (e) => { if (!didPan) zoom(e); };
  $('#pkg-back').onclick = () => dialog.close();
  for (const b of all('.prev,.next')) b.onclick = () => {
    mount();
    choose(index + (b.classList.contains('prev') ? -1 : 1));
  };
  $('#pkg-toggle').onclick = unfold;
  stage.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || gesture || progress || endpoint) return;
    mount();
    stage.setPointerCapture(e.pointerId);
    rotor.style.transition = 'none';
    stage.classList.add('drag');
    gesture = { x: e.clientX, y: e.clientY, pitch, yaw, id: e.pointerId };
    moved = false;
  };
  stage.onpointermove = (e) => {
    if (!gesture || e.pointerId !== gesture.id) return;
    const dx = e.clientX - gesture.x,
      dy = e.clientY - gesture.y;
    if (!moved && Math.hypot(dx, dy) < 3) return;
    moved = true;
    yaw = gesture.yaw + (dx * 320) / stage.clientWidth;
    pitch = Math.min(82, Math.max(-87, gesture.pitch - (dy * 168) / stage.clientHeight));
    turn();
  };
  function endTurn() {
    if (gesture && stage.hasPointerCapture(gesture.id)) stage.releasePointerCapture(gesture.id);
    gesture = null;
    stage.classList.remove('drag');
  }
  stage.onlostpointercapture = endTurn;
  stage.onpointercancel = endTurn;
  window.addEventListener('blur', () => { endTurn(); endPan(); });
  stage.ondblclick = () => {
    if (mounted && !progress && !endpoint) reset();
  };

  // Reference lines and moving faces share the PDF coordinate system.
  const fixed = (n) => +n.toFixed(3),
    clamp01 = (x) => Math.max(0, Math.min(1, x));
  function flow(t, a = 0, b = 1) {
    const x = clamp01((t - a) / (b - a));
    return x * x * (3 - 2 * x);
  }
  function paths(lines, x, y, u) {
    return lines
      .map((p) => p.map(([a, b], i) => (i ? 'L' : 'M') + fixed((a - x) * u) + ' ' + fixed((b - y) * u)).join(''))
      .join('');
  }
  function drawPlan(work) {
    const source = diagrams[work.id - 1];
    let svg = '<svg viewBox="0 0 360 350" aria-hidden="true">';
    const fmt = (v) => +v.toFixed(2);
    function detail(d, start, height) {
      const [x, y, w, h] = d.box,
        u = Math.min(316 / w, (height - 34) / h),
        a = (360 - u * w) / 2 - 10,
        b = start + (height - h * u - 28) / 2 + 4,
        W = w * u,
        H = h * u;
      svg +=
        '<g transform="translate(' +
        a +
        ' ' +
        b +
        ')"><path class="cut" d="' +
        paths(d.CUT, x, y, u) +
        '"/><path class="fold" d="' +
        paths(d.CREASE, x, y, u) +
        '"/>';
      svg +=
        '<path class="dim" d="M0 ' +
        (H + 6) +
        'v18 M' +
        W +
        ' ' +
        (H + 6) +
        'v18 M0 ' +
        (H + 15) +
        'H' +
        (W / 2 - 25) +
        ' M' +
        (W / 2 + 25) +
        ' ' +
        (H + 15) +
        'H' +
        W +
        ' M' +
        (W + 5) +
        ' 0h17 M' +
        (W + 5) +
        ' ' +
        H +
        'h17 M' +
        (W + 14) +
        ' 0V' +
        (H / 2 - 20) +
        ' M' +
        (W + 14) +
        ' ' +
        (H / 2 + 20) +
        'V' +
        H +
        '"/>';
      svg +=
        '<text text-anchor="middle" x="' +
        W / 2 +
        '" y="' +
        (H + 20) +
        '">' +
        fmt(w) +
        '</text><text text-anchor="middle" transform="translate(' +
        (W + 19) +
        ' ' +
        H / 2 +
        ') rotate(-90)">' +
        fmt(h) +
        '</text></g>';
    }
    if (source.length === 1) detail(source[0], 0, 350);
    else {
      const a = work.id === 4 ? 112 : work.id === 6 ? 142 : 171;
      detail(source[0], 0, a);
      detail(source[1], a + 8, 342 - a);
    }
    $('.blueprint').innerHTML = svg + '</svg>';
  }
  let rig,
    returnPose = null,
    progress = 0,
    endpoint = 0,
    rafId = 0;
  function makeRig(w) {
    const parts = diagrams[w.id - 1],
      hinges = [],
      roots = [],
      liners = [];
    const raw = w.size;
    const u = Math.max(scale * 1.25, (1.26 * stage.clientWidth) / Math.max(...w.size));
    let flatWidth, flatHeight;
    const horizontal = w.id === 3;
    const gap = raw[0] * 0.13;
    flatWidth = horizontal ? parts[0].box[2] + parts[1].box[2] + gap : Math.max(...parts.map((d) => d.box[2]));
    flatHeight = horizontal
      ? Math.max(...parts.map((d) => d.box[3]))
      : parts.reduce((s, d) => s + d.box[3], 0) + gap * (parts.length - 1);
    const zoom = Math.min((stage.clientWidth * 0.95) / flatWidth, (stage.clientHeight * 0.9) / flatHeight);
    let stock, origin;
    function component(k, cx, cy, spin, elevation, depth = 0) {
      const d = parts[k];
      stock = d;
      const [x, y, dx, dy] = d.box;
      const tx = horizontal ? (k ? flatWidth / 2 - dx / 2 : -flatWidth / 2 + dx / 2) : 0;
      const ty = horizontal || parts.length === 1 ? 0 : k ? flatHeight / 2 - dy / 2 : -flatHeight / 2 + dy / 2;
      const piece = add(rotor, 'part');
      origin = add(piece, 'origin');
      origin.style.transform = xyz(-cx * u, -cy * u, 0);
      roots.push({ piece, k, spin, elevation, depth, tx: tx + cx - x - dx / 2, ty: ty + cy - y - dy / 2 });
      return origin;
    }
    function face(g, x, y, a, b, dim = false) {
      const tile = add(g, 'box-face' + (dim ? ' side' : '')),
        width = a * u,
        h = b * u;
      const mask = paths([stock.CUT[0]], x, y, u);
      Object.assign(tile.style, {
        left: px(x * u),
        top: px(y * u),
        width: px(width + 0.16),
        height: px(h + 0.16),
        clipPath: 'path("' + mask + ' Z")',
      });
      const [l, t] = stock.origin;
      texture(tile, w, width + 0.16, h + 0.16, [x + l, y + t, a, b]);
      return tile;
    }
    function bend(g, axis, at, deg, start = 0.2, end = 0.92) {
      const o = add(g, 'hinge');
      o.style.transformOrigin = axis === 'X' ? '0 ' + px(at * u) : px(at * u) + ' 0';
      hinges.push({ o, axis, deg, start, end });
      return o;
    }
    const bx = (g, x, r, ...args) => bend(g, 'Y', x, r, ...args),
      by = (g, y, r, ...args) => bend(g, 'X', y, r, ...args);
    function tray(k, a, b, h, lid = false, top = 0) {
      const g = component(k, a / 2, b / 2, lid ? 90 : -90, top);
      face(g, 0, 0, a, b);
      if (w.id === 4) {
        const inset = add(g, 'box-face');
        inset.style.cssText =
          'position:absolute;left:0;top:0;background:linear-gradient(110deg,#372430,#22131e);width:' +
          px(a * u) +
          ';height:' +
          px(b * u) +
          ';transform:translateZ(' +
          px(-64 * u) +
          ')';
        liners.push(inset);
        for (const depth of [57.7, -57.7]) {
          const ring = add(g, 'box-face');
          ring.style.cssText =
            'position:absolute;left:' +
            px(-2 * u) +
            ';top:' +
            px((58 + 32 - depth) * u) +
            ';background:#543141;width:' +
            px(168 * u) +
            ';height:' +
            px(70 * u) +
            ';transform:translateY(-50%) rotateX(90deg) translateY(' +
            px(-33 * u) +
            ')';
          ring.style.top = px((58 - depth) * u);
          liners.push(ring);
        }
      }
      for (const right of [false, true]) {
        const side = bx(g, right ? a : 0, right ? 90 : -90, 0.39, 0.89);
        face(side, right ? a : -h, 0, h, b, true);
      }
      for (const end of [false, true]) {
        const band = by(g, end ? b : 0, end ? -90 : 90, 0.44, 0.94);
        face(band, 0, end ? b : -h, a, h, true);
        const len = Math.min(h * 0.6, b * 0.22);
        for (const right of [false, true]) {
          const tab = bx(band, right ? a : 0, right ? 94 : -94, 0.48, 0.97);
          face(tab, right ? a : -len, end ? b + 1 : 1 - h, len, h - 2, true);
        }
      }
    }
    if (w.id === 4) {
      const g = component(0, 84, 59, 90, -35);
      face(g, 0, 0, 168, 118);
      const r = bx(g, 168, 90, 0.31, 0.85);
      face(r, 168, 0, 70, 118, true);
      const b = bx(r, 238, 90, 0.35, 0.91);
      face(b, 238, 0, 168, 118);
      face(bx(b, 406, 90, 0.37, 0.96), 406, 0, 70, 118, true);
      face(bx(g, 0, -96, 0.3, 0.8), -15, 0, 15, 118, true);
      tray(1, 164, 116, 66, false, 33);
    } else if (w.id === 3) {
      tray(0, 517, 432, 125, true, -202.5);
      tray(1, 510, 425, 395, false, 197.5);
    } else if (w.id === 6) {
      const g = component(0, 627.5, 134.5, 90, -52.95);
      face(g, 452.5, 0, 346.5, 269);
      const spine = bx(g, 452.5, -90, 0.19, 0.8);
      face(spine, 346.5, 0, 106, 269, true);
      const back = bx(spine, 346.5, -90, 0.26, 0.83);
      face(back, 0, 0, 346.5, 269);
      for (const [p, x, n] of [
        [g, 452.5, 346.5],
        [spine, 346.5, 106],
        [back, 0, 346.5],
      ]) {
        face(by(p, 0, 175, 0.44, 0.92), x, -17, n, 17, true);
        face(by(p, 269, -175, 0.44, 0.92), x, 269, n, 17, true);
      }
      face(bx(g, 799, 175, 0.48, 0.96), 799, 0, 17, 269, true);
      face(bx(back, 0, -175, 0.48, 0.96), -17, 0, 17, 269, true);
      for (const [p, x] of [
        [back, -17],
        [g, 799],
      ])
        for (const y of [-17, 269]) {
          const piece = face(p, x, y, 17, 17, true);
          liners.push({ corner: piece });
        }
      tray(1, 336, 262, 92, false, 46);
      for (const top of [true, false]) {
        const cartonFace = top ? g : back,
          offset = top ? 454.5 : 2.2;
        for (const [x, y, dx, dy, pivot, rotation] of [
          [offset, 269, 343, 7.2, 'top left', 'rotateX(-90deg)'],
          [offset, 0, 343, 7.2, 'top left', 'rotateX(-90deg)'],
          [offset + 343, 0, 7.2, 269, 'top left', 'rotateY(90deg)'],
          [offset, 0, 7.2, 269, 'top left', 'rotateY(90deg)'],
        ]) {
          const seam = add(cartonFace, 'box-face');
          seam.style.cssText =
            'transform-origin:' +
            pivot +
            ';transform:' +
            rotation +
            ';background:#bab9d0;left:' +
            px(x * u) +
            ';top:' +
            px(y * u) +
            ';width:' +
            px(dx * u) +
            ';height:' +
            px(dy * u);
          liners.push(seam);
        }
      }
    } else if (w.id === 1) {
      let g = component(0, 260, 202.5, 0, 0, 232.5),
        x = 0;
      face(bx(g, 0, -96, 0.38, 0.8), -32, 0, 32, 405);
      for (const a of [520, 465, 520, 465]) {
        if (x) g = bx(g, x, 90, 0.22, 0.94);
        face(g, x, 0, a, 405, a === 465);
        const start = a === 465 ? 0.19 : 0.04;
        for (const lower of [false, true]) {
          const edge = by(g, lower ? 405 : 0, (lower ? -1 : 1) * (a === 465 ? 91 : 90), start, start + 0.51);
          face(edge, x, lower ? 405 : -232.5, a, 232.5);
        }
        x += a;
      }
    } else if (w.id === 5) {
      let g = component(0, 98, 24, 0, 0, 21),
        y = 0;
      face(by(g, 0, 96, 0.2, 0.65), 0, -12.18, 196, 12.18);
      for (const b of [48, 42, 48, 42]) {
        if (y) g = by(g, y, -90, 0.24, 0.91);
        face(g, 0, y, 196, b);
        for (const right of [true, false]) {
          if (b === 48 && right !== (y === 90)) continue;
          const r = right ? 1 : -1,
            deep = b === 48 ? 42 : 21.12;
          const flap = bx(g, right ? 196 : 0, r * (b === 48 ? 90 : 93), b === 48 ? 0.08 : 0.21, 0.68);
          face(flap, right ? 196 : -deep, y, deep, b, true);
          if (b === 48) face(bx(flap, right ? 238 : -42, 99 * r, 0.14, 0.65), right ? 238 : -52.222, y, 10.222, b);
        }
        y += b;
      }
    } else {
      const g = component(0, 140, -147.5, 90, -37.5);
      face(g, 0, -220, 280, 145);
      face(by(g, -220, 90, 0.15, 0.62), 0, -283, 280, 63, true);
      const spine = by(g, -75, -90, 0.08, 0.69);
      face(spine, 0, -75, 280, 75, true);
      const base = by(spine, 0, -90, 0.18, 0.76);
      face(base, 0, 0, 280, 145);
      const lip = by(base, 145, -90, 0.34, 0.92);
      face(lip, 0, 145, 280, 75);
      for (const right of [true, false]) {
        const x = right ? 280 : 0,
          r = right ? 1 : -1;
        // Tuck the lid tabs inside the side walls so the two prints never share a plane.
        face(bx(g, x, 96 * r, 0.12, 0.5), right ? 280 : -51, -220, 51, 145, true);
        const wall = bx(base, x, r * 90, 0.36, 0.87);
        face(wall, right ? 280 : -75, 0, 75, 145, true);
        const roll = bx(wall, x + r * 75, r * 90, 0.4, 0.9);
        face(roll, right ? 355 : -78, 0, 3, 145);
        face(bx(roll, x + r * 78, r * 90, 0.5, 0.94), right ? 358 : -155, 0, 77, 145);
        face(bx(lip, x, r * 95, 0.3, 0.86), right ? 280 : -48, 145, 48, 75, true);
      }
    }
    const width = stage.clientWidth,
      height = stage.clientHeight;
    const pose = (step) => {
      const ratio = flow(step, 0.08, 0.95),
        spin = flow(step, 0.11, 0.84);
      const unit = scale + (zoom - scale) * ratio;
      const split = flow(step, 0, 0.25) * (1 - flow(step, 0.28, 0.83));
      const swell =
        (1 - (w.id === 4 ? 0.23 : w.id === 3 ? 0.24 : w.id === 6 ? 0.13 : 0.07) * split) *
        (1 - (w.id === 4 ? 0 : w.id === 5 ? 0.13 : w.id === 2 ? 0.25 : 0.13) * Math.sin(Math.PI * step) ** 2);
      const recovery = returnPose ? 1 - flow(step, 0, 0.24) : 0;
      const p = pitch + (returnPose ? returnPose[0] * recovery : 0),
        y = yaw + (returnPose ? returnPose[1] * recovery : 0);
      const bound = fit({ ...w, angle: [p, y] }, width, height);
      const size = (Math.min(unit, bound + (unit - bound) * ratio) * swell) / u;
      liners.forEach((n) => {
        if (n.corner) n.corner.style.opacity = String(flow(step, 0.89, 0.98));
        else n.style.opacity = String(1 - flow(step, 0.05, 0.24));
      });
      for (const obj of roots) {
        const { piece, k, elevation, depth, tx, ty } = obj;
        let a = 0,
          b = elevation,
          z = depth;
        if (w.id === 4) {
          z += split * (k ? 74 : -62);
          b += split * flow(step, 0.22, 0.41) * (k ? 29 : -19);
        }
        if (w.id === 3) b += split * (k ? 76 : -104);
        if (w.id === 6) b += split * (k ? 20 : -24);
        piece.style.transform =
          xyz((a * (1 - spin) + tx * ratio) * u, (b * (1 - spin) + ty * ratio) * u, z * (1 - spin) * u) +
          ' rotateX(' +
          obj.spin * (1 - spin) +
          'deg)';
      }
      for (const j of hinges)
        j.o.style.transform = 'rotate' + j.axis + '(' + j.deg * (1 - flow(step, j.start, j.end)) + 'deg)';
      rotor.style.setProperty('--shade', String(0.21 * (1 - ratio)));
      rotor.style.transform =
        rotation(p * (1 - spin), y * (1 - spin)) + ' scale3d(' + [size, size, size].join(',') + ')';
    };
    return pose;
  }
  function labelMode() {
    root.dataset.mode = endpoint ? 'flat' : 'box';
    $('#pkg-toggle span').textContent = endpoint ? '折回成盒' : '展开包装';
    $('#pkg-toggle').setAttribute('aria-pressed', String(!!endpoint));
    $('#pkg-toggle use').setAttribute('href', endpoint ? '#pkg-mark' : '#pkg-net');
    $('#pkg-product').classList.toggle('flat', !!endpoint);
    stage.tabIndex = endpoint ? -1 : 0;
  }
  function unfold() {
    mount();
    endTurn();
    const goal = 1 - endpoint;
    if (!progress && goal) {
      const [p, y] = data[index].angle;
      returnPose = [pitch - p, ((((yaw - y) % 360) + 540) % 360) - 180];
      pitch = p;
      yaw = y;
      rotor.style.transition = 'none';
    }
    endpoint = goal;
    labelMode();
    cancelAnimationFrame(rafId);
    const t = performance.now(),
      from = progress,
      duration = reducedMotion.matches ? 0 : Math.abs(endpoint - from) * 1480;
    $('#pkg-product').classList.add('working');
    root.dataset.ready = 'wait';
    function tick(now) {
      const f = duration ? clamp01((now - t) / duration) : 1;
      progress = from + (goal - from) * f;
      rig(progress);
      if (f < 1) rafId = requestAnimationFrame(tick);
      else {
        if (goal === 0 && returnPose) {
          pitch += returnPose[0];
          yaw += returnPose[1];
          returnPose = null;
        }
        $('#pkg-product').classList.remove('working');
        root.dataset.ready = 'yes';
      }
    }
    tick(t);
  }

  // Only the visible gallery owns the arrow keys. Home/End remain page navigation.
  window.addEventListener('keydown', (e) => {
    if (!mounted || !desktop.matches || e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented) return;
    if (
      !dialog.open &&
      (!visible ||
        document.querySelector('dialog[open]') ||
        location.hash === '#portfolio-end' ||
        e.target.closest('input,textarea,[role=slider],[contenteditable=true],.music-wizard'))
    )
      return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      choose(index + (e.key === 'ArrowRight' ? 1 : -1));
    } else if (e.key === 'Escape' && !dialog.open) {
      if (endpoint) unfold();
      else reset();
    }
  });

  // Keep the high-resolution print off the landing page. A small face texture
  // is displayed immediately when a new work is selected, until its print decodes.
  let mounted = false,
    visible = false;
  function mount() {
    if (mounted) return;
    mounted = true;
    prepare.disconnect();
    makeChoices();
    thumbs();
    choose(0, true);
    let width = stage.clientWidth, height = stage.clientHeight;
    new ResizeObserver(() => {
      if (!stage.clientWidth || !stage.clientHeight || !desktop.matches) return;
      if (width === stage.clientWidth && height === stage.clientHeight) return;
      endTurn();
      width = stage.clientWidth;
      height = stage.clientHeight;
      thumbs();
      render();
    }).observe(stage);
  }
  const prepare = new IntersectionObserver((entries) => {
    if (entries.at(-1).isIntersecting && desktop.matches && !root.hidden) mount();
  }, { rootMargin: '320px 0px' });
  prepare.observe(root);
  new IntersectionObserver(
    (entries) => {
      const entry = entries.at(-1);
      const height = Math.min(entry.boundingClientRect.height, innerHeight);
      visible = height > 0 && entry.intersectionRect.height >= height * 0.48;
      if (!visible) endTurn();
    },
    { threshold: [0, 0.15, 0.25, 0.4, 0.48] }
  ).observe(root);
})();
