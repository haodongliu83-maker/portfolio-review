// Folding study for the desktop portfolio. The PDF coordinates below are millimetres.
whenChapterNear(document.getElementById('packaging'), () => {
  const root = document.getElementById('packaging');
  const reader = document.getElementById('packaging-reader');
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
    desk = $('#pkg-desk');
  let sheet = $('#pkg-sheet');
  let index = 0,
    pitch,
    yaw,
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
      backgroundImage: 'url(' + art[work.id - 1][2] + ')',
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
  function thumbnailScale(work, width, height) {
    const [w, d, h] = work.size,
      [rx, ry] = work.angle,
      p = (Math.abs(rx) * Math.PI) / 180,
      a = (Math.abs(ry) * Math.PI) / 180;
    const fw = w * Math.abs(Math.cos(a)) + d * Math.abs(Math.sin(a)),
      fh = h * Math.cos(p) + Math.sin(p) * (w * Math.abs(Math.sin(a)) + d * Math.abs(Math.cos(a)));
    return Math.min(0.91 * width / fw, 0.88 * height / fh);
  }
  const previewFor = work => pathsFor('box') + work.id + '.webp';
  function makeChoices() {
    if ($('#pkg-works').childElementCount) return;
    data.forEach((w, i) => {
      const b = add($('#pkg-works'), 'choice', 'button');
      const thumb = add(b, 'thumb');
      thumb.setAttribute('aria-hidden', 'true');
      const label = add(b, '', 'b');
      label.textContent = w.name;
      add(label, '', 'small').textContent = w.code;
      b.onclick = () => { if (mounted) choose(i); else mount(i); };
    });
  }
  function thumbs() {
    const slots = all('.thumb');
    if (handheldView.matches) {
      slots.forEach((el, i) => {
        if (el.firstElementChild?.tagName === 'IMG') return;
        const image = new Image();
        image.alt = '';
        image.decoding = 'async';
        if (i !== index) image.fetchPriority = 'low';
        image.src = previewFor(data[i]);
        el.replaceChildren(image);
      });
      return;
    }
    const bounds = slots.map(el => [el.clientWidth, el.clientHeight]);
    slots.forEach((el, i) => {
      el.replaceChildren();
      const model = add(el, 'mini');
      model.style.transform = rotation(...data[i].angle);
      thumbnail(model, data[i], thumbnailScale(data[i], ...bounds[i]));
    });
  }
  let surface, surfaceReady, pending = false, wanted = 0, turnId = 0, resetId = 0;
  let deferredSelection = false;
  const product = $('#pkg-product');
  const retry = add(product, 'retry', 'button');
  retry.type = 'button';
  retry.textContent = '包装加载失败，点击重试';
  retry.hidden = true;
  retry.onclick = () => choose(wanted, true);
  function ready() {
    root.dataset.ready = pending || rafId || resetId || !rig ? 'wait' : 'yes';
  }
  function turn() {
    if (rig) rig(progress);
  }
  function stopReset() {
    cancelAnimationFrame(resetId);
    resetId = 0;
    ready();
  }
  const shortAngle = a => ((a % 360 + 540) % 360) - 180;
  function reset() {
    if (!rig || progress || endpoint || pending || gesture) return;
    stopReset();
    const [p, y] = data[index].angle;
    const dp = pitch - p, dy = shortAngle(yaw - y), start = performance.now();
    function settle(now) {
      const t = reducedMotion.matches || (handheldView.matches && !onScreen) ? 1 : flow(now - start, 0, 420);
      pitch = p + dp * (1 - t);
      yaw = y + dy * (1 - t);
      turn();
      resetId = t < 1 ? requestAnimationFrame(settle) : 0;
      ready();
    }
    settle(start);
  }
  let changeEffects = [];
  function paintWork(i, atlas) {
    const work = data[i];
    const switching = rig && i !== index;
    endTurn();
    stopReset();
    cancelAnimationFrame(rafId);
    rafId = 0;
    index = i;
    progress = endpoint;
    returnPose = null;
    [pitch, yaw] = work.angle;
    product.classList.remove('working');
    labelMode();
    surface.upload(atlas);
    rig = makeRig(work);
    turn();
    stage.style.removeProperty('background');
    root.dataset.current = work.code;
    showCartonLabels(i);
    changeEffects.forEach(effect => effect.cancel());
    if (switching && handheldView.matches && onScreen && !dialog.open && !reducedMotion.matches) {
      changeEffects = [rotor, $('.caption'), $('.blueprint')].map(part => part.animate([
        { opacity: .48, transform: 'translateY(7px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 240, easing: 'cubic-bezier(.2,.74,.3,1)' }));
    }
    warmNeighbours(i);
  }
  function showCartonLabels(i) {
    const work = data[i];
    drawPlan(work);
    $('.pool').style.color = work.tint;
    all('.choice').forEach((b, j) => b.setAttribute('aria-current', String(i === j)));
    const rail = $('#pkg-works');
    if (rail.scrollWidth > rail.clientWidth) {
      const tab = rail.children[i];
      rail.scrollTo({left:tab.offsetLeft - (rail.clientWidth - tab.offsetWidth)/2, behavior:reducedMotion.matches ? 'instant' : 'smooth'});
    }
    $('#pkg-num').textContent = String(i + 1).padStart(2, '0');
    $('#pkg-structure').textContent = work.type;
    $('#pkg-brand').textContent = work.code;
    $('#pkg-name').textContent =
      (work.brand === 'PHILIPS' ? '飞利浦' : work.brand === 'usmile' ? '笑容加' : '') + work.name;
    $('#pkg-dims').textContent = work.size.join(' × ') + ' mm';
  }
  async function choose(i, force = false) {
    i = wrap(i);
    if (!force && wanted === i && (pending || (i === index && rig))) return;
    wanted = i;
    const token = ++cycle;
    // While reading a proof there is no need to fetch a second print,
    // compile its folding rig or upload textures beneath the dialog.
    if (dialog.open && handheldView.matches) {
      deferredSelection = true;
      showSheet(i);
      return;
    }
    retry.hidden = true;
    pending = !rig || index !== i;
    ready();
    if (dialog.open) showSheet(i);
    if (!pending) {
      warmNeighbours(i);
      return;
    }
    let atlas;
    try {
      [atlas] = await Promise.all([preparePrint(i), surfaceReady]);
      // If a second swipe has started, don't upload the texture mid-scroll.
      while (token === cycle && movingOnPhone(performance.now())) {
        await new Promise(requestAnimationFrame);
      }
    } catch {
      if (token !== cycle) return;
      pending = false;
      retry.hidden = false;
      ready();
      return;
    }
    if (token !== cycle) return;
    // Commit the picture, label, dimensions and plan together. The previous
    // frame stays visible for the entire download, including slow connections.
    const reveal = !rig && handheldView.matches && visible && !dialog.open && !reducedMotion.matches;
    paintWork(i, atlas);
    pending = false;
    if (reveal && !progress && !gesture) {
      yaw -= 16;
      reset();
    }
    ready();
  }
  const message = $('#pkg-message');
  const zoomButton = $('#pkg-zoom');
  let request = 0, pan = null, didPan = false, sheetSwipe, lastSwipe = -Infinity;
  function setSheetWidth(width) {
    const fit = Math.min(desk.clientWidth, desk.clientHeight * sheet.naturalWidth / sheet.naturalHeight);
    const big = width > fit * 1.01;
    desk.classList.toggle('zoom',big);
    sheet.style.width = big ? Math.min(width, Math.max(2400,fit*4))+'px' : '';
    zoomButton.textContent = big ? '适合屏幕' : '放大查看';
    zoomButton.setAttribute('aria-pressed', String(big));
    return big;
  }
  bindArtPinch(desk, origin=>{
    sheetSwipe = null;
    endPan();
    didPan=true;
    return pinchScrollableArt(desk,()=>sheet,setSheetWidth)(origin);
  });
  function zoom(ev) {
    if (sheet.hidden || !sheet.naturalWidth) return;
    const start = sheet.getBoundingClientRect(),
      rx = ev ? (ev.clientX - start.left) / start.width : 0.5,
      ry = ev ? (ev.clientY - start.top) / start.height : 0.5;
    const width = handheldView.matches ? start.width * 2.4 : Math.max(2400,desk.clientWidth * 1.9);
    const big = setSheetWidth(desk.classList.contains('zoom') ? 0 : width);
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
  desk.onpointerdown = (e) => {
    if (handheldView.matches && e.pointerType === 'touch' && e.isPrimary &&
        !sheet.hidden && !desk.classList.contains('zoom')) {
      sheetSwipe = {x:e.clientX,y:e.clientY,id:e.pointerId};
    } else sheetSwipe = null;
    if (e.target !== sheet) return;
    if (!e.isPrimary || e.button !== 0) return;
    didPan = false;
    if (!desk.classList.contains('zoom')) return;
    sheet.setPointerCapture(e.pointerId);
    pan = { id: e.pointerId, x: e.clientX, y: e.clientY, left: desk.scrollLeft, top: desk.scrollTop };
  };
  desk.onpointermove = (e) => {
    if (pan?.id !== e.pointerId) return;
    const dx = pan.x - e.clientX, dy = pan.y - e.clientY;
    if (!didPan && Math.hypot(dx, dy) < 4) return;
    didPan = true;
    desk.classList.add('panning');
    desk.scrollTo(pan.left + dx, pan.top + dy);
  };
  desk.onlostpointercapture = endPan;
  desk.onpointerup = (e) => {
    endPan();
    if (sheetSwipe?.id !== e.pointerId) return;
    const dx=e.clientX-sheetSwipe.x, dy=e.clientY-sheetSwipe.y;
    sheetSwipe=null;
    if (Math.hypot(dx,dy)>9) {
      didPan=true;
      lastSwipe=performance.now();
    }
    if (Math.abs(dx)>42 && Math.abs(dx)>Math.abs(dy)*1.35) choose(wanted-Math.sign(dx));
  };
  desk.onpointercancel = () => { sheetSwipe=null; endPan(); };
  // The rotation gallery has already fetched these six cutouts. Reuse
  // them to jump directly between print proofs without loading extra PDFs.
  let proofStrip;
  function syncProofStrip(i) {
    if (!handheldView.matches) return;
    if (!proofStrip) {
      proofStrip = document.createElement('div');
      proofStrip.className = 'proof-strip';
      for (const [n,choice] of [...$('#pkg-works').children].entries()) {
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label',choice.querySelector('b').textContent);
        const thumb = new Image();
        thumb.alt = '';
        thumb.decoding = 'async';
        thumb.src = previewFor(data[n]);
        button.append(thumb);
        button.onclick = () => { if (n !== wanted) choose(n); };
        proofStrip.append(button);
      }
      desk.after(proofStrip);
    }
    [...proofStrip.children].forEach((b,n) => b.setAttribute('aria-pressed',String(n===i)));
  }
  async function showSheet(i) {
    const ticket = ++request;
    const w = data[i];
    const first = !dialog.open || sheet.hidden;
    if (first) {
      sheet.hidden = true;
      message.hidden = false;
      message.querySelector('span').textContent = '正在载入刀版…';
      message.querySelector('button').hidden = true;
      zoomButton.disabled = true;
      if (!dialog.open) dialog.showModal();
    }
    function caption() {
      syncProofStrip(i);
      $('#pkg-sheetName').textContent = w.name + ' · ' + w.code;
      $('#pkg-sheetNum').textContent = String(i + 1).padStart(2, '0') + ' / 06';
      $('#pkg-sheetType').textContent = w.type + '　' + w.size.join(' × ') + ' mm';
    }
    if (first) caption();
    let image;
    try {
      image = await decode(art[w.id - 1][1]);
    } catch {
      if (ticket !== request || !dialog.open) return;
    }
    if (ticket !== request || !dialog.open) return;
    endPan();
    didPan = false;
    caption();
    desk.classList.remove('zoom');
    desk.scrollTo(0, 0);
    zoomButton.setAttribute('aria-pressed', 'false');
    zoomButton.textContent = '放大查看';
    zoomButton.disabled = !image;
    message.hidden = !!image;
    if (!image) {
      sheet.hidden = true;
      message.querySelector('span').textContent = '刀版加载失败';
      message.querySelector('button').hidden = false;
      return;
    }
    image.id = 'pkg-sheet';
    image.style.removeProperty('width');
    image.draggable = false;
    image.alt = w.name + '包装印刷展开图';
    sheet.replaceWith(image);
    sheet = image;
  }
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    ++request;
    sheetSwipe=null;
    endPan();
    if (deferredSelection) {
      deferredSelection=false;
      if (wanted !== index || pending || !rig) choose(wanted,true);
    }
  });
  message.querySelector('button').onclick = () => showSheet(wanted);
  $('#pkg-view').onclick = () => { mount(); showSheet(wanted); };
  zoomButton.onclick = () => zoom();
  desk.onclick = (e) => {
    if (e.target === sheet && !didPan && performance.now()-lastSwipe>100) zoom(e);
  };
  $('#pkg-back').onclick = () => dialog.close();
  for (const b of all('.prev,.next')) b.onclick = () => {
    const next = wanted + (b.classList.contains('prev') ? -1 : 1);
    if (mounted) choose(next);
    else mount(next);
  };
  $('#pkg-toggle').onclick = unfold;
  stage.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || gesture || progress || endpoint) return;
    if (!mounted && e.pointerType === 'touch') return;
    mount();
    if (!rig || pending) return;
    stage.setPointerCapture(e.pointerId);
    stopReset();
    stage.classList.add('drag');
    gesture = { x: e.clientX, y: e.clientY, pitch, yaw, id: e.pointerId };
    moved = false;
  };
  stage.onpointermove = (e) => {
    if (!gesture || e.pointerId !== gesture.id) return;
    const dx = e.clientX - gesture.x,
      dy = e.clientY - gesture.y;
    if (!moved && e.pointerType === 'touch' && (Math.abs(dx) < 6 || Math.abs(dy) > Math.abs(dx))) return;
    if (!moved && Math.hypot(dx, dy) < 3) return;
    moved = true;
    yaw = gesture.yaw + (dx * 320) / stage.clientWidth;
    pitch = Math.min(82, Math.max(-87, gesture.pitch - (dy * 168) / stage.clientHeight));
    if (!turnId) turnId = requestAnimationFrame(() => {
      turnId = 0;
      turn();
    });
  };
  function endTurn() {
    if (turnId) {
      cancelAnimationFrame(turnId);
      turnId = 0;
      turn();
    }
    if (gesture && stage.hasPointerCapture(gesture.id)) stage.releasePointerCapture(gesture.id);
    gesture = null;
    stage.classList.remove('drag');
  }
  stage.onpointerup = endTurn;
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
  // Only allocate pixels for the printed pieces, not the surrounding proof
  // sheet. Keep a little transparent padding so edge samples never wrap.
  const regions = diagrams.map(parts => {
    const coords = parts.map(({ origin: [x, y], box: [a, b, w, h] }) =>
      [x + a, y + b, x + a + w, y + b + h]);
    const left = Math.min(...coords.map(p => p[0])) - 1;
    const top = Math.min(...coords.map(p => p[1])) - 1;
    return { left, top, width: Math.max(...coords.map(p => p[2])) - left + 1,
      height: Math.max(...coords.map(p => p[3])) - top + 1 };
  });
  const prints = new Map();
  function decode(src) {
    const image = new Image();
    image.decoding = 'async';
    image.src = src;
    return image.decode().then(() => image);
  }
  function preparePrint(i) {
    const id = data[i].id - 1;
    if (prints.has(i)) return prints.get(i);
    const ready = decode(art[id][0]).catch(() => decode(art[id][2])).then(image => {
      const atlas = document.createElement('canvas');
      const [w, h] = sizes[id];
      const { left, top, width, height } = regions[id];
      const density = Math.min(image.naturalWidth / w, (handheldView.matches ? 1440 : 2688) / width, (handheldView.matches ? 960 : 1536) / height);
      atlas.width = Math.round(width * density);
      atlas.height = Math.round(height * density);
      // This canvas is only a staging buffer. Avoid uploading the whole
      // high-resolution print to the phone GPU before trimming it.
      const ctx = atlas.getContext('2d', {willReadFrequently: handheldView.matches});
      ctx.scale(atlas.width / width, atlas.height / height);
      ctx.translate(-left, -top);
      ctx.beginPath();
      for (const part of diagrams[id]) {
        const [x, y] = part.origin;
        part.CUT[0].forEach(([a, b], j) => {
          if (!j) ctx.moveTo(a + x, b + y);
          else ctx.lineTo(a + x, b + y);
        });
        ctx.closePath();
      }
      ctx.clip();
      ctx.drawImage(image, 0, 0, w, h);
      return atlas;
    }).catch(error => {
      if (prints.get(i) === ready) prints.delete(i);
      throw error;
    });
    prints.set(i, ready);
    return ready;
  }
  const wrap = i => (i + data.length) % data.length;
  let warmTimer;
  function warmNeighbours(i) {
    const near = [wrap(i + 1), wrap(i - 1)];
    for (const key of prints.keys()) {
      if (key !== i && !near.includes(key)) prints.delete(key);
    }
    clearTimeout(warmTimer);
    // Keep previously visited neighbours, but never decode two extra full-size
    // proofs just because a phone has stopped on one carton.
    if (handheldView.matches) return;
    function warm() {
      if (index !== i || pending || !visible || !near.length) return;
      if (!gesture && !rafId) preparePrint(near.shift()).catch(() => {});
      if (near.length) warmTimer = setTimeout(warm, 360);
    }
    warmTimer = setTimeout(warm, 260);
  }

  // One depth buffer for every flap. Independent preserve-3d layers used to
  // drop panels, especially when the two cartons passed through edge-on poses.
  async function makeSurface() {
    let canvas, gpu, atlas, paper, fallback;
    function makeCanvas() {
      canvas = document.createElement('canvas');
      rotor.replaceChildren(canvas);
    }
    function useCanvas2D() {
      makeCanvas();
      gpu = null;
      fallback = canvas.getContext('2d');
      if (atlas) textureForSurface(atlas);
    }
    function textureForSurface(image) {
      atlas = image;
      if (gpu) {
        gpu.upload(image);
        return;
      }
      paper = document.createElement('canvas');
      paper.width = image.width;
      paper.height = image.height;
      const ctx = paper.getContext('2d');
      ctx.drawImage(image, 0, 0);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = data[index].id === 4 ? '#4d2e3d' : '#d9d3c9';
      ctx.fillRect(0, 0, paper.width, paper.height);
    }
    async function setup(gl) {
      const parallel = handheldView.matches && gl.getExtension('KHR_parallel_shader_compile');
      const program = gl.createProgram();
      function compile(type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
      }
      compile(gl.VERTEX_SHADER, `#version 300 es
        layout(location=0) in vec3 point;
        layout(location=1) in vec2 uv;
        layout(location=2) in float light;
        out vec2 tex;
        out float shade;
        void main() {
          gl_Position = vec4(point, 1.0 + point.z * .145);
          tex = uv;
          shade = light;
        }`);
      compile(gl.FRAGMENT_SHADER, `#version 300 es
        precision highp float;
        uniform sampler2D artwork;
        uniform vec3 backing;
        in vec2 tex;
        in float shade;
        out vec4 color;
        void main() {
          vec4 ink = texture(artwork, tex);
          if (ink.a < .42) discard;
          vec3 stock = gl_FrontFacing ? ink.rgb / ink.a : backing;
          color = vec4(stock * shade, 1.);
        }`);
      gl.linkProgram(program);
      // A synchronous link-status check can stall the first visible frame.
      while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
        await new Promise(requestAnimationFrame);
      }
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.enable(gl.DEPTH_TEST);
      gl.frontFace(gl.CW); // PDF coordinates run downwards.
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      for (const [loc, size, offset] of [[0, 3, 0], [1, 2, 12], [2, 1, 20]]) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 24, offset);
      }
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(4, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      let vertices = new Float32Array(0);
      const order = [0, 1, 2, 0, 2, 3];
      return {
        upload(image) {
          const dark = data[index].id === 4;
          gl.uniform3fv(gl.getUniformLocation(program, 'backing'), dark ? [0.3, 0.18, 0.24] : [0.85, 0.83, 0.79]);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
          gl.generateMipmap(gl.TEXTURE_2D);
        },
        draw(faces, width, height) {
          if (vertices.length < faces.length * 36) vertices = new Float32Array(faces.length * 36);
          let n = 0;
          const z = 1 / Math.max(width, height);
          for (const face of faces) {
            for (const j of order) {
              const v = face.points[j];
              vertices[n++] = v.x * 2 / width;
              vertices[n++] = v.y * -2 / height;
              vertices[n++] = -v.z * z;
              vertices[n++] = v.u;
              vertices[n++] = v.v;
              vertices[n++] = face.light;
            }
          }
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
          gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW, 0, n);
          gl.drawArrays(gl.TRIANGLES, 0, n / 6);
        },
      };
    }
    makeCanvas();
    try {
      const gl = canvas.getContext('webgl2', { antialias: true, depth: true, alpha: true });
      if (gl && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= (handheldView.matches ? 1440 : 2688)) gpu = await setup(gl);
    } catch { /* The same fold graph also runs without a GPU. */ }
    if (!gpu) useCanvas2D();
    else canvas.addEventListener('webglcontextlost', () => {
      useCanvas2D();
      turn();
    }, { once: true });

    // Orthographic projection preserves the artwork when GPU acceleration is disabled.
    // With no depth buffer, the center of a small tab can be closer than
    // the lid covering it. Compare the planes only where projections overlap.
    function orderedFaces(faces) {
      const sorted = [], seen = new Set();
      const sheets = faces.filter(f => Math.abs(f.parent.m.m33) > 0.0001);
      function inFront(a, b) {
        const { m31: nx, m32: ny, m33: nz } = a.parent.m;
        const [p] = a.points;
        // Signed distance of the opposite quad from this plane.
        let min = Infinity, max = -Infinity;
        for (const q of b.points) {
          const d = ((q.x - p.x) * nx + (q.y - p.y) * ny + (q.z - p.z) * nz) * Math.sign(nz);
          min = Math.min(min, d);
          max = Math.max(max, d);
        }
        return max <= 0.001 && min < -0.001 ? 1 : min >= -0.001 && max > 0.001 ? -1 : 0;
      }
      function separate(a, b) {
        const sign = Math.sign(a.parent.m.m33);
        return a.points.some((p, i, points) => {
          const q = points[(i + 1) % 4];
          return b.points.every(r => sign * ((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x)) <= 0.01);
        });
      }
      function visit(a) {
        if (seen.has(a)) return;
        seen.add(a);
        for (const b of sheets) {
          if (seen.has(b) || separate(a, b) || separate(b, a)) continue;
          if ((inFront(a, b) || -inFront(b, a) || a.depth - b.depth) > 0) visit(b);
        }
        sorted.push(a);
      }
      sheets.sort((a, b) => a.depth - b.depth).forEach(visit);
      return sorted;
    }
    function drawPaper(faces, width, height) {
      const ctx = fallback, dx = canvas.width / width, dy = canvas.height / height;
      ctx.resetTransform();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const face of orderedFaces(faces)) {
        const [a, b, , c] = face.points;
        const w = (b.u - a.u) * atlas.width, h = (c.v - a.v) * atlas.height;
        const front = (b.x - a.x) * (c.y - a.y) > (c.x - a.x) * (b.y - a.y);
        ctx.setTransform(dx * (b.x - a.x) / w, dy * (b.y - a.y) / w,
          dx * (c.x - a.x) / h, dy * (c.y - a.y) / h,
          dx * (a.x + width / 2), dy * (a.y + height / 2));
        ctx.drawImage(front ? atlas : paper, a.u * atlas.width, a.v * atlas.height, w, h, 0, 0, w, h);
      }
    }
    return {
      upload: textureForSurface,
      draw(faces, width, height) {
        const dpr = Math.min(devicePixelRatio, 2, 2560 / Math.max(width, height));
        const w = Math.round(width * dpr), h = Math.round(height * dpr);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        if (gpu) gpu.draw(faces, width, height);
        else drawPaper(faces, width, height);
      },
    };
  }
  function makeRig(w) {
    const parts = diagrams[w.id - 1], roots = [], hinges = [], faces = [];
    const region = regions[w.id - 1];
    const raw = w.size;
    let flatWidth, flatHeight;
    const horizontal = w.id === 3;
    const gap = raw[0] * 0.13;
    flatWidth = horizontal ? parts[0].box[2] + parts[1].box[2] + gap : Math.max(...parts.map((d) => d.box[2]));
    flatHeight = horizontal
      ? Math.max(...parts.map((d) => d.box[3]))
      : parts.reduce((s, d) => s + d.box[3], 0) + gap * (parts.length - 1);
    let stock;
    function component(k, cx, cy, spin, elevation, depth = 0) {
      stock = parts[k];
      const [x, y, dx, dy] = stock.box;
      const tx = horizontal ? (k ? flatWidth / 2 - dx / 2 : -flatWidth / 2 + dx / 2) : 0;
      const ty = horizontal || parts.length === 1 ? 0 : k ? flatHeight / 2 - dy / 2 : -flatHeight / 2 + dy / 2;
      const part = { k, cx, cy, spin, elevation, depth, tx: tx + cx - x - dx / 2, ty: ty + cy - y - dy / 2 };
      roots.push(part);
      return part;
    }
    function face(parent, x, y, a, b, dim = false) {
      const [l, t] = stock.origin;
      const trim = w.id === 4 ? 0.18 : 0.39;
      const points = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([i, j]) => ({
        left: x + i * a, top: y + j * b,
        u: (l + x - region.left + trim + i * (a - 2 * trim)) / region.width,
        v: (t + y - region.top + trim + j * (b - 2 * trim)) / region.height,
      }));
      faces.push({ parent, points, dim });
    }
    function bend(parent, axis, at, deg, start = 0.2, end = 0.92) {
      const hinge = { parent, axis, at, deg, start, end };
      hinges.push(hinge);
      return hinge;
    }
    const bx = (g, x, r, ...args) => bend(g, 'Y', x, r, ...args),
      by = (g, y, r, ...args) => bend(g, 'X', y, r, ...args);
    function tray(k, a, b, h, lid = false, top = 0) {
      const g = component(k, a / 2, b / 2, lid ? 90 : -90, top);
      face(g, 0, 0, a, b);
      const delay = w.id === 3 ? 0.15 : w.id === 6 ? 0.12 : 0;
      // The long walls clear the corner tabs before the ends open.
      for (const right of [false, true]) {
        const side = bx(g, right ? a : 0, right ? 90 : -90, 0.36 + delay, 0.83 + delay);
        face(side, right ? a : -h, 0, h, b, true);
      }
      for (const end of [false, true]) {
        const band = by(g, end ? b : 0, end ? -90 : 90, 0.42 + delay, 0.95);
        face(band, 0, end ? b : -h, a, h, true);
        const len = Math.min(h * 0.6, b * 0.22);
        for (const right of [false, true]) {
          const tab = bx(band, right ? a : 0, right ? 92 : -92, 0.57 + delay, 0.99);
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
      const g = component(0, 452.5, 134.5, 90, -53);
      face(g, 452.5, 0, 346.5, 269);
      const spine = bx(g, 452.5, -90, 0, 0.38);
      face(spine, 346.5, 0, 106, 269, true);
      const back = bx(spine, 346.5, -90, 0.44, 0.84);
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
      for (const [p, x] of [[back, -17], [g, 799]]) {
        const side = bx(p, x < 0 ? 0 : 799, x < 0 ? -175 : 175, 0.48, 0.96);
        face(by(side, 0, 175, 0.44, 0.92), x, -17, 17, 17, true);
        face(by(side, 269, -175, 0.44, 0.92), x, 269, 17, 17, true);
      }
      tray(1, 336, 262, 92, false, 46);
    } else if (w.id === 1) {
      // Anchor the second panel. The two ends unwrap to opposite sides
      // instead of swinging the whole 2 m strip around the front edge.
      const side = component(0, 752.5, 202.5, 0, 0);
      const front = bx(side, 520, -90, 0.28, 0.95);
      const back = bx(side, 985, 90, 0.28, 0.95);
      const tail = bx(back, 1505, 90, 0.21, 0.82);
      face(bx(front, 0, -96, 0.38, 0.8), -32, 0, 32, 405);
      let x = 0;
      for (const g of [front, side, back, tail]) {
        const inner = g === side || g === tail;
        const a = inner ? 465 : 520;
        face(g, x, 0, a, 405, inner);
        for (const lower of [false, true]) {
          const edge = by(g, lower ? 405 : 0, (lower ? -1 : 1) * (inner ? 91 : 90),
            inner ? 0.17 : 0, inner ? 0.76 : 0.55);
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
    // All poses (including a reversal mid-fold) are functions of the same clock.
    function pose(step, p, y) {
      const power = w.id === 3;
      const look = 1 - flow(step, 0.09, 0.84);
      const view = new DOMMatrix().rotateSelf(p * look, 0, 0).rotateSelf(0, y * look, 0);
      const spin = flow(step, 0.12, 0.84);
      const travel = flow(step, 0.1, 0.95);
      const split = flow(step, 0, 0.25) * (1 - flow(step, 0.34, 0.8));
      for (const part of roots) {
        const { k, cx, cy, tx, ty, depth, elevation } = part;
        let a = tx * travel, b = elevation * (1 - spin) + ty * travel, z = depth * (1 - spin);
        let rx = part.spin * (1 - spin), ry = 0;
        if (power) {
          // The lid is 125 mm deep. Lift it entirely off the base before
          // sliding the two pieces apart, then turn their print sides up.
          const lift = flow(step, 0, 0.20);
          const clear = flow(step, 0.16, 0.51);
          a = tx * clear;
          b = (elevation + lift * (k ? 47 : -136)) * (1 - flow(step, 0.38, 0.77));
          rx = part.spin * (1 - flow(step, 0.38, 0.86));
        } else if (w.id === 1) {
          a += 260 * (1 - travel);
          ry = 90 * (1 - flow(step, 0.15, 0.91));
        } else if (w.id === 4) {
          z += split * (k ? 74 : -62);
          b += split * flow(step, 0.22, 0.41) * (k ? 29 : -19);
        } else if (w.id === 6) {
          // Open the book around its spine with the back still underneath
          // the tray. Pull the board clear before laying both pieces flat.
          const lift = flow(step, 0, 0.38);
          const slide = flow(step, 0.16, 0.48);
          const lay = flow(step, 0.43, 0.89);
          const offset = k ? 86 * slide : -173.25 - 289 * slide;
          a = offset * (1 - lay) + tx * lay;
          b = elevation * (1 - lay) + ty * lay;
          rx = part.spin * (1 - lay);
          if (!k) ry = -90 * lift * (1 - lay);
        }
        part.m = view.translate(a, b, z).rotateSelf(rx, 0, 0).rotateSelf(0, ry, 0).translateSelf(-cx, -cy);
      }
      for (const h of hinges) {
        const angle = h.deg * (1 - flow(step, h.start, h.end));
        h.m = h.axis === 'X'
          ? h.parent.m.translate(0, h.at).rotateSelf(angle, 0, 0).translateSelf(0, -h.at)
          : h.parent.m.translate(h.at, 0).rotateSelf(0, angle, 0).translateSelf(-h.at, 0);
      }
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const f of faces) {
        const m = f.parent.m;
        f.depth = 0;
        const light = Math.min(1.04, 0.77 - 0.09 * m.m31 - 0.19 * m.m32 + 0.20 * m.m33);
        f.light = 1 + (light - 1 - (f.dim ? 0.04 : 0)) * (1 - travel);
        for (const v of f.points) {
          v.x = v.left * m.m11 + v.top * m.m21 + m.m41;
          v.y = v.left * m.m12 + v.top * m.m22 + m.m42;
          v.z = v.left * m.m13 + v.top * m.m23 + m.m43;
          f.depth += v.z;
          x0 = Math.min(x0, v.x);
          x1 = Math.max(x1, v.x);
          y0 = Math.min(y0, v.y);
          y1 = Math.max(y1, v.y);
        }
      }
      return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
    }
    // Smooth the camera path once per model. Neither drag events nor animation
    // frames should have to measure the DOM or rebuild a box.
    const count = 40;
    const path = Array.from({ length: count + 1 }, (_, i) => pose(i / count, ...w.angle));
    const camera = path.map((_, i) => {
      const frame = { x: 0, y: 0, w: 0, h: 0 };
      for (let j = -3; j <= 3; j++) {
        const sample = path[Math.min(count, Math.max(0, i + j))];
        for (const key of ['x', 'y', 'w', 'h']) frame[key] += sample[key] * (4 - Math.abs(j)) / 16;
      }
      return frame;
    });
    return step => {
      const width = stage.clientWidth, height = stage.clientHeight;
      if (!width || !height) return;
      const f = step * count, i = Math.min(count - 1, Math.floor(f));
      const at = key => camera[i][key] + (camera[i + 1][key] - camera[i][key]) * (f - i);
      const recovery = 1 - flow(step, 0, 0.27);
      const p = pitch + (returnPose ? returnPose[0] * recovery : 0);
      const y = yaw + (returnPose ? returnPose[1] * recovery : 0);
      const bounds = pose(step, p, y);
      const flat = flow(step, 0.76, 1);
      const x = at('x') * (1 - recovery) + bounds.x * recovery;
      const cy = at('y') * (1 - recovery) + bounds.y * recovery;
      const phone = handheldView.matches;
      const unit = Math.min(
        width * (phone ? .96 : 0.89 + 0.06 * flat) / at('w'), height * (phone ? .94 : 0.84 + 0.06 * flat) / at('h'),
        width * (phone ? .97 : .94) / (bounds.w + 2 * Math.abs(bounds.x - x)),
        height * (phone ? .96 : .91) / (bounds.h + 2 * Math.abs(bounds.y - cy))
      );
      for (const face of faces) {
        for (const v of face.points) {
          v.x = (v.x - x) * unit;
          v.y = (v.y - cy) * unit;
          v.z *= unit;
        }
      }
      surface.draw(faces, width, height);
    };
  }
  function labelMode() {
    root.dataset.mode = endpoint ? 'flat' : 'box';
    $('#pkg-toggle span').textContent = endpoint ? '折回成盒' : '展开包装';
    const toggle = $('#pkg-toggle');
    if (toggle.getAttribute('aria-pressed') !== String(!!endpoint))
      toggle.setAttribute('aria-pressed', String(!!endpoint));
    $('#pkg-toggle use').setAttribute('href', endpoint ? '#pkg-mark' : '#pkg-net');
    $('#pkg-product').classList.toggle('flat', !!endpoint);
    stage.tabIndex = endpoint ? -1 : 0;
  }
  function unfold() {
    mount();
    endTurn();
    stopReset();
    const goal = 1 - endpoint;
    if (!rig) {
      endpoint = goal;
      labelMode();
      return;
    }
    if (!progress && goal && !returnPose) {
      const [p, y] = data[index].angle;
      returnPose = [pitch - p, shortAngle(yaw - y)];
      pitch = p;
      yaw = y;
    }
    endpoint = goal;
    labelMode();
    cancelAnimationFrame(rafId);
    const t = performance.now(),
      from = progress,
      duration = Math.abs(endpoint - from) * (reducedMotion.matches ? (handheldView.matches ? 650 : 0) : 1480);
    $('#pkg-product').classList.add('working');
    root.dataset.ready = 'wait';
    function tick(now) {
      // Finish the fold on exit so the next chapter owns the frame budget.
      const f = duration && (!handheldView.matches || onScreen) ? clamp01((now - t) / duration) : 1;
      progress = f === 1 ? goal : from + (goal - from) * f;
      rig(progress);
      if (f < 1) rafId = requestAnimationFrame(tick);
      else {
        if (goal === 0 && returnPose) {
          pitch += returnPose[0];
          yaw += returnPose[1];
          returnPose = null;
        }
        $('#pkg-product').classList.remove('working');
        rafId = 0;
        ready();
      }
    }
    tick(t);
  }

  // Only the visible gallery owns the arrow keys. Home/End remain page navigation.
  window.addEventListener('keydown', (e) => {
    if (!mounted || e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented) return;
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
      choose(wanted + (e.key === 'ArrowRight' ? 1 : -1));
    } else if (e.key === 'Escape' && !dialog.open) {
      if (endpoint) unfold();
      else reset();
    }
  });

  // Defer print decoding and graphics allocation until the chapter is near.
  let prepare, mounted = false, onScreen = true,
    visible = false;
  function mount(first = 0) {
    if (mounted) return;
    mounted = true;
    prepare?.disconnect();
    makeChoices();
    thumbs();
    surfaceReady = makeSurface().then(renderer => { surface = renderer; });
    choose(first, true);
    let width = stage.clientWidth, height = stage.clientHeight;
    new ResizeObserver(() => {
      if (!stage.clientWidth || !stage.clientHeight) return;
      if (width === stage.clientWidth && height === stage.clientHeight) return;
      endTurn();
      width = stage.clientWidth;
      height = stage.clientHeight;
      thumbs();
      turn();
    }).observe(stage);
  }
  if (handheldView.matches) {
    // Stills from the same folded meshes keep fast swipes free of blank frames.
    makeChoices();
    thumbs();
    showCartonLabels(0);
    stage.style.background = 'url("' + previewFor(data[0]) + '") center / contain no-repeat';
    whenSectionSettles(root,mount,340);
  } else {
    prepare = new IntersectionObserver((entries) => {
      if (entries[entries.length-1].isIntersecting && !root.hidden) mount();
    }, { rootMargin: '320px 0px' });
    prepare.observe(root);
  }
  new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length-1];
      const height = Math.min(entry.boundingClientRect.height, innerHeight);
      onScreen = entry.intersectionRect.height > 0;
      visible = height > 0 && entry.intersectionRect.height >= height * 0.48;
      if (!visible) endTurn();
      else if (rig && !pending) warmNeighbours(index);
    },
    { threshold: [0, 0.001, 0.15, 0.25, 0.4, 0.48] }
  ).observe(root);
});
