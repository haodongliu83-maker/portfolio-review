whenChapterNear(document.getElementById('manuals'), () => {
  'use strict';
  const stage = document.querySelector('#manuals');
  const reader = document.querySelector('#manual-reader');
  if (!stage || !reader) return;

  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  const pick = (s, root = stage) => root.querySelector(s);
  const get = s => pick(s, reader);
  const serial = n => String(n).padStart(2, '0');
  const imageURL = file => 'assets/manuals/' + (file.includes('.') ? file : file + '.webp');
  const photo = (file, alt) => '<img alt="' + alt + '" draggable="false" decoding="async" src="' + imageURL(file) + '">';
  const figure = (file, alt, height) => '<span class="mp-figure" style="height:calc(' + height + ' * var(--unit))">' + photo(file, alt) + '</span>';
  const key = pairs => '<span class="mp-key">' + pairs.map(([n, label]) =>
    '<span><em>' + n + '</em><span>' + label + '</span></span>').join('') + '</span>';
  const lines = (...rows) => '<span class="mp-lines">' + rows.map(([title,text]) =>
    '<span><b>' + title + '</b>' + text + '</span>').join('') + '</span>';
  const note = text => '<span class="mp-note">' + text + '</span>';
  const steps = (files, captions) => '<span class="mp-cells">' + files.map((f,i) =>
    '<span>' + photo(f, captions[i]) + '<span>' + captions[i] + '</span></span>').join('') + '</span>';
  const diagram = (paths, height = 41) => '<svg class="mp-drawing" style="height:calc(' + height +
    ' * var(--unit))" viewBox="0 0 320 150" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" fill="none" aria-hidden="true">' + paths + '</svg>';
  const rule = '<path d="M141 76h38m-9-9 9 9-9 9"/>';
  const plug = diagram('<rect x="17" y="10" width="81" height="42" rx="9"/><path d="M38 52v31l12 10v30h15V93l12-10V52M32 10V1m51 9V1M47 123h21M18 22h80M151 76h42m-10-10 10 10-10 10"/><rect x="226" y="12" width="80" height="124" rx="11"/><rect x="239" y="25" width="54" height="39" rx="3"/><path d="M244 123h44m-55-36h64m-54 9h14v11h-14zm27 0h16v11h-16z"/>');
  const drinks = diagram('<g fill="currentColor" opacity=".09"><path d="M16 73h76v13a30 30 0 0 1-30 30H46a30 30 0 0 1-30-30zM203 46h88v36a34 34 0 0 1-34 34h-20a34 34 0 0 1-34-34z"/></g><path d="M16 73h76v13a30 30 0 0 1-30 30H46a30 30 0 0 1-30-30zM92 78h9a10 10 0 0 1 0 20h-11M7 123h97m90 0h108M203 46h88v36a34 34 0 0 1-34 34h-20a34 34 0 0 1-34-34zM291 54h7a15 15 0 0 1 0 30h-7M46 56q-9-12 0-22m16 22q-9-12 0-22M237 31q-9-12 0-22m16 22q-9-12 0-22M158 35v86" />');
  const displays = diagram('<rect x="8" y="33" width="112" height="72" rx="4"/><path d="M8 94h112M64 105v13m-21 0h42M200 106V31h110v75m-119 0h128l-9 9H200zM120 82h15v13h49V82h16"/><path stroke-width="4" d="M129 82h8m46 0h8"/>');
  const probe = diagram('<rect x="7" y="24" width="109" height="80" rx="9"/><rect x="17" y="34" width="89" height="52" rx="3"/><path d="M44 105v36h36v-36M52 95h19M61 24Q61-8 102 9c42 19 5 115 41 115s-4-97 28-97-3 97 28 97 2-86 30-86h18"/><path d="M247 30h27v16h-27zM265 31v14M281 38h25m-25-5 23-13m-23 23 23 13"/>');
  const timer = diagram('<circle cx="65" cy="75" r="46"/><circle cx="255" cy="75" r="46"/><path d="M65 40v35l-21 14m211-49v35l20-17M65 13v9m190-9v9M55 12h20m170 0h20"/>'+rule);
  const field = diagram('<rect x="19" y="12" width="282" height="126" rx="6"/><path stroke-dasharray="7 5" d="M42 111V37h49v74h48V37h49v74h47V37h41"/><path d="M263 27l13 10-13 10"/><rect x="30" y="94" width="24" height="32" rx="6" fill="white"/><path d="M36 103h12m-12 6h12"/>');

  // The artwork is a set of editorial re-layouts of the eight portfolio
  // subjects. Only illustrations are bitmaps. All captions remain live type.
  const catalog = [
    {
      model:'S716', brand:'PHILIPS', name:'飞利浦便携剃须刀', short:'便携剃须刀', lang:'zh-CN', language:'中文', topic:'日常护理',
      text:'从保护盖到双圆刀头，用分步图解\n串起开机、剃须和清洁的全过程。',
      color:'#006aa6', tint:'#e3f5fd', hero:'S716-front', title:'便携式剃须刀', subtitle:'使用说明书',
      tabs:['产品结构','剃须步骤','日常清洁'],
      pages:[
        ['产品一览',figure('parts-set','主机、保护盖、收纳套、充电线及清洁刷',60)+
          key([['01','主机与保护盖'],['02','收纳套'],['03','USB 充电线'],['04','清洁刷']])+note('配件以实际包装为准。')],
        ['开始剃须',steps(['shave-1','shave-2','shave-3','shave-4'],['取下保护盖','扣在机身底部','向上推动开关','轻轻画圈剃须'])+note('使用前拔下充电线。剃须后向下滑动开关，关闭剃须刀。')],
        ['清洁与保养',steps(['clean-1','clean-2','clean-3','clean-4','clean-5','clean-6'],['关机并拔线','冲洗刀头表面','打开刀头部件','冲洗刀头内部','轻甩残留水珠','装回刀头部件'])+note('请勿用毛巾或纸巾擦拭剃须刀头。')]
      ]
    },
    {
      model:'XB2022', brand:'PHILIPS', name:'飞利浦无尘袋吸尘器', short:'无尘袋吸尘器', lang:'en', language:'英文', topic:'组装指南',
      text:'用蓝色标出连接点和操作方向，\n对照地毯与硬地板的吸头设置。',
      color:'#085a99', tint:'#e4f1fc',hero:'vacuum-hero',title:'Bagless<br>vacuum cleaner',subtitle:'User guide',
      tabs:['部件组装','地面选择','收纳整理'],
      pages:[
        ['Assembly',figure('vacuum-assembly','Assembly diagram',77)+key([['01','Connect the hose to the body.'],['02','Fit the tube to the handle.'],['03','Attach the floor nozzle.']])],
        ['Floor settings',figure('vacuum-floor','Nozzle and airflow settings',46)+lines(['Carpet','Press the rocker switch to retract the brush strip.'],['Hard floors','Extend the brush strip for tile or wood.'])+note('The top row shows the carpet setting.')],
        ['After cleaning',figure('vacuum-hero','Vacuum with hose and nozzle',54)+lines(['Power off','Switch off the vacuum and unplug it.'],['Dust container','Empty the container and fit it back in place.'],['Storage','Park the nozzle with the tube attached.'])]
      ]
    },
    {
      model:'EP1221', brand:'PHILIPS', name:'飞利浦全自动咖啡机', short:'全自动咖啡机', lang:'ru', language:'俄文', topic:'部件索引',
      text:'按机身编号查找水箱和出水口，\n再对照操作面板与清洗分类。',
      color:'#664537', tint:'#f7ede6',hero:'coffee-hero', title:'Автоматическая<br>кофемашина', subtitle:'Руководство пользователя',
      tabs:['机身结构','饮品选择','清洗分类'],
      pages:[
        ['Устройство',figure('coffee-parts','Обзор кофемашины',70)+key([['A1','Панель управления'],['A5','Носик подачи кофе'],['A11','Резервуар для воды'],['A18','Классический капучинатор']])],
        ['Напитки',drinks+lines(['Эспрессо','Для небольшой чашки выберите Espresso.'],['Кофе','Для большой чашки выберите Coffee.'])+note('Выберите объём напитка и нажмите кнопку запуска.')],
        ['Очистка',figure('coffee-care','Уход за деталями',37)+lines(['Слева','Детали, которые можно мыть в посудомоечной машине.'],['Справа','Эти детали мойте вручную.'])+note('Комплектация зависит от модели кофемашины.')]
      ]
    },
    {
      model:'NA555', brand:'PHILIPS',name:'飞利浦双仓空气炸锅',short:'双仓空气炸锅',lang:'ko',language:'韩文',topic:'面板操作',
      text:'按大小分区标明双仓配件，\n对照控制面板找到常用按键与同步功能。',
      color:'#215371',tint:'#e6f2f5',hero:'air-hero',title:'듀얼 바스켓<br>에어프라이어',subtitle:'사용 설명서',
      tabs:['双仓结构','控制面板','同步烹饪'],
      pages:[
        ['제품 구성',figure('air-parts','제품 주요 부품',74)+key([['04','제어판'],['05','큰 팬용 바스켓'],['07','작은 팬'],['08','작은 팬용 바닥판']])],
        ['제어판',figure('air-panel','제어판 버튼',42)+key([['a','전원 버튼'],['b','시간 기능'],['c','뒤로 버튼'],['d','시작 / 일시 정지'],['e / i','작은 팬 / 큰 팬 선택']])+note('팬을 선택한 후 온도와 시간을 설정하세요.')],
        ['시간 맞추기',timer+lines(['시간 기능','조리 시간이 다른 두 요리를 동시에 완성할 수 있습니다.'],['흔들기 알림','조리 중에 재료를 섞을 때 알림이 울립니다.'])+note('구성품은 모델에 따라 다를 수 있습니다.')]
      ]
    },
    {
      model:'G40M-A',brand:'G40M',name:'工业内窥镜',short:'工业内窥镜',lang:'ru',language:'俄文',topic:'操作流程',
      text:'从屏幕、按键到探头，用四个编号定位部件，再沿着线缆看操作顺序。',
      color:'#18515a',tint:'#e2f1ee',hero:'scope.jpg',title:'Промышленный<br>эндоскоп',subtitle:'Руководство пользователя',
      tabs:['部件标注','检查步骤','参数速览'],
      pages:[
        ['Устройство',figure('scope-fig1.svg','Устройство эндоскопа',59)+key([['01','Экран'],['02','Кнопки управления'],['03','Кабель зонда'],['04','Камера с подсветкой']])],
        ['Осмотр',probe+lines(['Перед осмотром','Проверьте кабель и протрите объектив.'],['Изображение','Включите прибор и настройте яркость подсветки.'],['После осмотра','Выключите прибор и протрите зонд.'])],
        ['Параметры',figure('scope.jpg','Эндоскоп G40M-A',63)+key([['4,3″','Экран IPS'],['1080p','Разрешение видео'],['8,5 мм','Диаметр зонда'],['5 м','Длина кабеля']])]
      ]
    },
    {
      model:'4K',brand:'UPERFECT',name:'便携式 4K 显示器',short:'便携显示器',lang:'en',language:'英文',topic:'连接指南',
      text:'把连接方式拆成三折，依次辨认线缆、连接设备、选择扩展或镜像。',
      color:'#18499a',tint:'#e8effc',hero:'display',title:'Portable<br>4K Monitor',subtitle:'Connection guide',
      tabs:['接口图解','设备连接','双屏模式'],
      pages:[
        ['Cable types',figure('monitor-plugs-neutral.svg','USB-C and HDMI connectors',49)+lines(['USB-C','Use a port and cable that support video output.'],['HDMI','Connect the video cable to the display and the source device.'])+note('With HDMI, connect power separately.')],
        ['Connection',displays+lines(['01  Position','Open the stand and place the screen on a level surface.'],['02  Connect','Plug in the video cable and connect power if needed.'],['03  Select input','Choose the input that matches the cable.'])],
        ['Display modes',figure('monitor-modes-neutral.svg','Extend and mirror examples',43)+lines(['Extend','Move a window onto the second screen for more workspace.'],['Mirror','Show the same content on both displays.'])+note('Choose a mode in your computer’s display settings.')]
      ]
    },
    {
      model:'F2400',brand:'FOSSiBOT',name:'户外储能电源',short:'户外储能电源',lang:'fr',language:'法文',topic:'接口索引',
      text:'先看正面输出，再看两侧接口。\n图中的编号与下方的功能名称逐项对应。',
      color:'#a54220',tint:'#fdf0e6',hero:'power-hero',title:'Station d’énergie<br>portable',subtitle:'Guide d’utilisation',
      tabs:['正面接口','侧面接口','充电方式'],
      pages:[
        ['Face avant',figure('power-front','Commandes de la face avant',53)+key([['01','Alimentation principale'],['02','Éclairage'],['03','Commande USB'],['04','Sortie CC'],['05','Écran LCD'],['06','Réglage de la puissance']])],
        ['Vues latérales',figure('power-sides','Connecteurs latéraux',55)+key([['07','Grilles de ventilation'],['08','Commande CA'],['09','Entrée XT90'],['10','Entrée secteur'],['11','Protection contre les surcharges']])],
        ['Recharge',plug+lines(['Sur secteur','Utilisez le câble d’alimentation secteur.'],['En voiture','Le câble de charge se raccorde à la prise du véhicule.'],['Énergie solaire','Le câble MC4 vers XT90 relie les panneaux à la station.'])]
      ]
    },
    {
      model:'TERRA',brand:'PSYRON',name:'智能割草机',short:'智能割草机',lang:'de',language:'德文',topic:'作业指南',
      text:'从机身结构切到草坪俯视图，\n用两个视角说明部件位置和场地准备。',
      color:'#34593a',tint:'#e8f2e2',hero:'terra',title:'TERRA<br>Mähroboter',subtitle:'Bedienungsanleitung',
      tabs:['机身结构','草坪检查','作业准备'],
      pages:[
        ['Geräteaufbau',figure('terra-de-body.svg','Bauteile des Mähroboters',54)+lines(['01  Gehäuse','Schützt die Bauteile im Inneren.'],['02  Frontgitter','An der Vorderseite des Geräts.'],['03  Laufräder','Tragen das Gerät auf dem Rasen.'])],
        ['Rasen prüfen',figure('terra-de-lawn.svg','Steine und Äste auf der Rasenfläche',61)+key([['A','Steine entfernen'],['B','Äste aufsammeln']])+note('Entfernen Sie vor dem Mähen alle losen Gegenstände vom Rasen.')],
        ['Vor dem Mähen',field+lines(['Arbeitsbereich','Prüfen Sie die gesamte Rasenfläche und halten Sie die Fahrwege frei.'],['Umgebung','Achten Sie darauf, dass sich keine Personen oder Tiere im Mähbereich aufhalten.'])]
      ]
    }
  ];

  const desk = pick('.manual-desk');
  const stack = pick('.manual-fold');
  const edition = pick('.manual-edition');
  const list = pick('.manual-list');
  const under = pick('.manual-shadow');
  const viewport = get('.manual-viewport');
  const strip = get('.manual-sheet');
  const chapters = get('.manual-chapters');
  const fit = get('[data-zoom="fit"]');
  const abbreviations = {'zh-CN':'CN',en:'EN',ko:'KR',fr:'FR',de:'DE',ru:'RU'};
  let current = 0;
  // Viewing history belongs to this document only. A refresh starts a new visit.
  const seen = new Set();
  let visible = false;
  let mounted = false;
  let motion = 0;
  let replay = 0;
  let held = null;
  let swipe = false;
  let focusFold = -1;
  let viewScale = 1, dx = 0, dy = 0, drag = null;
  let width = 0, height = 0;
  const clamp = (n, lo=0, hi=1) => Math.min(hi, Math.max(lo,n));
  const smooth = n => n * n * (3 - 2 * n);
  const locationLabel = item => item.language + ' · 编排样稿';
  function design(root, item) {
    root.style.setProperty('--press',item.color);
    root.style.setProperty('--wash',item.tint);
    root.dataset.model = item.model;
    root.lang = item.lang;
  }
  function panel(item, number, preview = false) {
    const hero = preview && handheldView.matches ? 'small-' + item.hero.replace(/\.jpg$/, '') : item.hero;
    const inside = number ? item.pages[number-1] : null;
    const label = abbreviations[item.lang];
    const head = '<span class="mp-head"><b>' + (number ? item.model : item.brand) +
      '</b><span>' + (number ? label + ' ｜ ' + serial(number) : label) + '</span></span>';
    const content = number ?
      '<strong class="mp-title">' + inside[0] + '</strong>' + inside[1] :
      '<strong class="mp-product">' + item.title + '</strong><span class="mp-hero">' +
      photo(hero,item.name) + '</span><span class="mp-bottom"><b>' +
      (['4K','TERRA'].includes(item.model) ? item.model === '4K' ? '3840 × 2160' : 'PSYRON' : item.model) +
      '</b><span>' + item.subtitle + '</span></span>';
    return '<span class="mp-art" data-part="' + number + '">' + head + content + '</span>';
  }
  function buildIndex() {
    for (const [i,item] of catalog.entries()) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label',item.name);
      btn.innerHTML = '<span class="manual-mini" aria-hidden="true"></span><span><b>' + item.short +
        '</b><small>' + item.language + ' · ' + item.topic + '</small></span>';
      const mini = btn.firstElementChild;
      design(mini, item);
      mini.innerHTML = panel(item,0,true);
      btn.onclick = () => show(i);
      list.append(btn);
    }
  }
  function print() {
    const item = catalog[current];
    design(stack, item);
    edition.children[0].textContent = serial(current+1);
    edition.children[2].textContent = serial(catalog.length);
    edition.children[4].textContent = locationLabel(item);
    pick('#manual-name').textContent = item.name;
    pick('#manual-summary').textContent = item.text;
    Array.from(list.children).forEach((b,i) => b.setAttribute('aria-pressed',i===current));
    if (list.scrollWidth > list.clientWidth) {
      const tab = list.children[current];
      const left = tab.offsetLeft - (tab.offsetParent === list ? 0 : list.offsetLeft);
      list.scrollTo({left:left - (list.clientWidth - tab.offsetWidth)/2, behavior:reduce.matches ? 'instant' : 'smooth'});
    }
    // The right edge of each part is the pivot for the next. All four parts
    // share one transform hierarchy, including the front cover.
    let sheet = '';
    for (let k=3; k>=0; k--) {
      sheet = '<span class="manual-joint"><span class="manual-side">' + panel(item,k,true) +
        '</span><span class="manual-back"></span>' + sheet + '</span>';
    }
    stack.innerHTML = sheet;
    if (unitObserver) watchPaperUnits(stage);
  }
  // Older embedded engines lack container units. Measure the actual faces
  // only on those engines, including the tiny covers in the selection rail.
  const unitObserver = handheldView.matches && !CSS.supports('width:1cqw') ?
    new ResizeObserver(entries => {
      for (const {target,contentRect} of entries) {
        const unit = Math.min(contentRect.width*.01,contentRect.height*.0059);
        if (unit) target.firstElementChild?.style.setProperty('--unit',unit+'px');
      }
    }) : null;
  function watchPaperUnits(scope) {
    unitObserver.disconnect();
    for (const face of scope.querySelectorAll('.manual-side,.manual-mini,.manual-flat')) unitObserver.observe(face);
  }
  function pose(open, entrance, direction) {
    const a = 178 * (1-open);
    const yaw = -Math.min(29, (180-a)*.53, a*.5);
    const start = 1-open;
    const lift = 1-entrance;
    // Keep the paper centred while the two pairs of folds rotate. The
    // outermost vertex changes sides as the reverse folds pass 90 degrees.
    const front = Math.cos(yaw*Math.PI/180), reverse = Math.cos((yaw+a)*Math.PI/180);
    const span = 2*front+reverse+Math.max(0,reverse);
    const x = (4-span)/2-(1-front)*.5+direction*start*.65;
    stack.style.transform = 'translate3d('+(x*100)+'%,'+ (lift*5)+'%,0) rotateZ('+
      (-2.78*start)+'deg) rotateX('+(2.6*start+lift*9)+'deg) rotateY('+yaw+'deg) scale('+(1-lift*.095)+')';
    stack.style.setProperty('--bend',a+'deg');
    stack.style.setProperty('--crease',String(.15 + .75*Math.sin(a*Math.PI/180)));
    stack.style.opacity = clamp(entrance*2);
    under.style.transform = 'translateX('+(x*25)+'%) scaleX(' + (span/4) + ')';
    under.style.opacity = .68*entrance;
  }
  function settle() {
    cancelAnimationFrame(motion);
    seen.add(current);
    pose(1,1,0);
    stage.dataset.paper = 'open';
  }
  function unfold(direction=0) {
    cancelAnimationFrame(motion);
    const animate = !seen.has(current) && (handheldView.matches || !reduce.matches) && visible && !reader.open;
    stage.toggleAttribute('data-reveal',animate);
    if (!animate) { settle();return; }
    // Count the first opening even if another selection interrupts it.
    seen.add(current);
    stage.dataset.paper = direction ? 'changing' : 'opening';
    const gentle = handheldView.matches && reduce.matches;
    const duration = gentle ? 600 : 1000;
    let start;
    pose(gentle ? .68 : 0,0,direction);
    function draw(now) {
      start ??= now;
      const progress = clamp((now-start)/duration);
      pose(gentle ? .68+.32*smooth(progress) : smooth(progress),1-Math.pow(1-clamp(progress/.22),3),direction);
      if (progress<1) motion=requestAnimationFrame(draw);
      else settle();
    }
    motion=requestAnimationFrame(draw);
  }
  let changeEffects = [];
  function show(next, direction=next>current ? 1 : -1) {
    const target=(next+catalog.length)%catalog.length;
    if (target===current) return;
    replay++;
    current=target;
    const revisit=seen.has(current);
    print();
    unfold(direction);
    changeEffects.forEach(effect=>effect.cancel());
    if (handheldView.matches && visible && !reader.open && !reduce.matches) {
      // The first visit already has a full paper animation. On return the
      // open sheet follows the new caption without folding a second time.
      const pieces = [pick('.manual-copy')];
      if (revisit) pieces.push(desk);
      changeEffects = pieces.map(piece=>piece.animate([
        {opacity:.42,transform:'translateX(' + direction * 10 + 'px)'},
        {opacity:1,transform:'translateX(0)'}
      ],{duration:240,easing:'cubic-bezier(.2,.74,.3,1)'}));
    }
    if (reader.open) showReader();
  }
  function mount() {
    if (mounted) return;
    mounted=true;
    buildIndex();
    print();
    pose(0,0,0);
  }
  // Only instantiate the print artwork as the visitor approaches this screen.
  if (handheldView.matches) mount();
  else {
    const near = new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)) {
        mount();
        near.disconnect();
      }
    },{rootMargin:'85% 0px'});
    near.observe(stage);
  }
  const viewing = new IntersectionObserver(entries=>{
    for(const e of entries) {
      // On short windows the 400px spread is taller than the viewport.
      const height = Math.min(e.boundingClientRect.height, innerHeight);
      const fraction = height > 0 ? e.intersectionRect.height / height : 0;
      if(fraction>=.58 && !visible) {
        visible=true;
        mount();
        if (seen.has(current)) continue;
        const generation=++replay;
        const firstArt=pick('.mp-hero img',stack);
        const ready=firstArt.decode?.().catch(()=>{}) || Promise.resolve();
        const artReady = Promise.race([ready,new Promise(resolve=>setTimeout(resolve,680))]);
        Promise.all([artReady,document.getElementById('folio-load')?.entered]).then(()=>{
          if(generation===replay && visible && !reader.open) unfold();
        });
      } else if(fraction<.09 && visible) {
        visible=false;
        replay++;
        stage.removeAttribute('data-reveal');
        // Leave the selected sheet in place, fully flat, even on a fast scroll.
        if (stage.dataset.paper && stage.dataset.paper!=='open') settle();
      }
    }
  },{threshold:[0,.09,.15,.24,.36,.48,.58]});
  viewing.observe(stage);
  reduce.addEventListener('change',()=>{if(visible && reduce.matches)settle();});
  document.querySelectorAll('#manuals [data-step], #manual-reader [data-step]').forEach(button=>{
    const dir=Number(button.dataset.step);
    button.addEventListener('click',()=>show(current+dir,dir));
  });

  desk.onpointerdown=e=>{
    if(e.button!==0 || !e.isPrimary)return;
    held={x:e.clientX,y:e.clientY};
    swipe=false;
    desk.setPointerCapture(e.pointerId);
  };
  desk.onpointermove=e=>{
    if (held && Math.abs(e.clientX-held.x)>7) swipe=true;
  };
  desk.onpointerup=e=>{
    if(!held || !e.isPrimary)return;
    const x=e.clientX-held.x,y=e.clientY-held.y;
    held=null;
    if(Math.abs(x)>38 && Math.abs(x)>Math.abs(y)){
      swipe=true;
      show(current+(x<0?1:-1));
    }
  };
  desk.onpointercancel=()=>{held=null;swipe=false;};
  desk.onclick=e=>{if(!swipe||!e.detail)open();swipe=false;};
  pick('.manual-read').onclick = open;
  // A trackpad flick can keep sending deltas long past the first fold.
  // Keep vertical gestures available to the full-page scroll handler.
  let lastFlick = 0, travel = 0, flipped = false;
  stage.addEventListener('wheel',e=>{
    if (!visible || reader.open || e.ctrlKey || e.metaKey || e.defaultPrevented ||
        Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    const now = performance.now();
    if (now-lastFlick > 165 || e.deltaX*travel < 0) {
      flipped=false;
      travel=0;
    }
    lastFlick=now;
    travel+=e.deltaX*(e.deltaMode===1 ? 16 : e.deltaMode===2 ? innerWidth : 1);
    if (!flipped && Math.abs(travel) >= 38) {
      flipped=true;
      show(current+Math.sign(travel));
    }
  },{passive:false});
  function open(){
    if(reader.open || !mounted)return;
    replay++;
    settle();
    reader.showModal();
    showReader();
  }
  get('.manual-close').onclick=()=>reader.close();
  reader.addEventListener('close',()=>{
    strip.replaceChildren();
    drag=null;
    if (unitObserver) watchPaperUnits(stage);
  });
  function showReader(){
    const item=catalog[current];
    get('#manual-reader-title').textContent=item.name;
    get('.manual-reader-head small').textContent=serial(current+1)+' / '+serial(catalog.length)+'　'+locationLabel(item);
    design(strip,item);
    // One unbroken sheet in the reader too. Chapter links move the viewport,
    // never extract a single page or hide the neighbouring material.
    strip.innerHTML=[0,1,2,3].map(n=>'<div class="manual-flat">'+panel(item,n)+'</div>').join('');
    if (unitObserver) watchPaperUnits(strip);
    chapters.replaceChildren();
    ['整张','封面',...item.tabs].forEach((title,i)=>{
      const b=document.createElement('button');
      b.type='button';
      b.textContent=title;
      b.onclick=()=>seek(i-1);
      chapters.appendChild(b);
    });
    focusFold=handheldView.matches && innerWidth<=innerHeight ? 0 : -1;
    if (handheldView.matches) width=0;
    resize();
  }
  const printDensity = () => handheldView.matches ? 3 : 1;
  function resize(){
    if(!reader.open)return;
    const oldWidth=width;
    width=Math.min(viewport.clientWidth*.943,viewport.clientHeight*2.28);
    if (!width) return;
    height=width/2.36;
    // Typeset at reading size so the phone does not round the four-up
    // proof's very small glyphs before applying its chapter zoom.
    const density = printDensity();
    strip.style.width=width*density+'px';
    strip.style.height=height*density+'px';
    // Mobile chrome changes the visible area during a gesture. Keep the
    // inspected point in view instead of snapping back to the whole sheet.
    if (handheldView.matches && oldWidth && viewScale>1 && focusFold<0) {
      dx*=width/oldWidth;
      dy*=width/oldWidth;
      position(false);
      return;
    }
    seek(focusFold,false);
  }
  window.addEventListener('resize',resize);
  if (handheldView.matches) new ResizeObserver(() => {
    if (reader.open && !drag) resize();
  }).observe(viewport);
  function labelFold(){
    if (handheldView.matches) {
      Array.from(strip.children).forEach((panel,i) => {
        panel.toggleAttribute('data-neighbour',focusFold>=0 && i!==focusFold);
      });
    }
    Array.from(chapters.children).forEach((b,i)=>b.setAttribute('aria-pressed',i-1===focusFold && (i>0||viewScale===1)));
    const active=chapters.querySelector('[aria-pressed="true"]');
    if (active && chapters.scrollWidth>chapters.clientWidth)
      chapters.scrollLeft += active.getBoundingClientRect().left-chapters.getBoundingClientRect().left-(chapters.clientWidth-active.offsetWidth)/2;
  }
  function seek(n, animate=true){
    focusFold=n;
    // A portrait reader needs the complete page from masthead to folio.
    // The other panels remain on the same strip during a horizontal swipe.
    if (n>=0 && handheldView.matches && innerWidth<=innerHeight) {
      viewScale=Math.min(3.86,viewport.clientWidth*3.68/width,viewport.clientHeight*.985/height);
    } else {
      viewScale=n<0?1:Math.min(3.8,Math.max(1.8,viewport.clientWidth*(innerWidth<=700 ? 3.55 : 2.26)/width));
    }
    dx=n<0?0:(1.5-n)*width*.25*viewScale;
    dy=n<0?0:Math.max(0,(viewScale*height-viewport.clientHeight)*.5);
    position(animate);
    labelFold();
  }
  function position(animate=true){
    const edge=handheldView.matches && focusFold>=0 ? width*.375*viewScale : 0;
    const maxX=Math.max(edge,(width*viewScale-viewport.clientWidth)*.5+12);
    const maxY=Math.max(0,(height*viewScale-viewport.clientHeight)*.5+10);
    dx=clamp(dx,-maxX,maxX);
    dy=clamp(dy,-maxY,maxY);
    strip.style.transition=animate&&!reduce.matches?'transform .32s cubic-bezier(.2,.76,.22,1)':'none';
    const scale = viewScale/printDensity();
    strip.style.transform='translate(-50%,-50%) translate('+dx+'px,'+dy+'px) scale('+scale+')';
    fit.textContent=Math.round(viewScale*100)+'%';
  }
  function zoom(target,event){
    const box=viewport.getBoundingClientRect();
    const x=event?event.clientX-box.left-box.width/2:0;
    const y=event?event.clientY-box.top-box.height/2:0;
    const next=clamp(target,1,4.8);
    dx=x-(x-dx)*next/viewScale;
    dy=y-(y-dy)*next/viewScale;
    viewScale=next;
    focusFold=-1;
    position(event?.type!=='wheel');
    labelFold();
  }
  fit.onclick=()=>seek(-1);
  bindArtPinch(viewport,origin=>{
    drag=null;
    const rect=viewport.getBoundingClientRect(), cx=rect.left+rect.width/2,cy=rect.top+rect.height/2;
    const scale=viewScale, x=(origin.x-cx-dx)/scale, y=(origin.y-cy-dy)/scale;
    return (factor,now)=>{
      viewScale=clamp(scale*factor,1,4.8);
      dx=now.x-cx-x*viewScale;
      dy=now.y-cy-y*viewScale;
      focusFold=-1;
      position(false);
      labelFold();
    };
  });
  get('[data-zoom="out"]').onclick=()=>zoom(viewScale/1.28);
  get('[data-zoom="in"]').onclick=()=>zoom(viewScale*1.28);
  viewport.addEventListener('wheel',e=>{
    if(e.ctrlKey)return;
    e.preventDefault();
    zoom(viewScale*Math.exp(-.0019*e.deltaY),e);
  },{passive:false});
  viewport.onpointerdown=e=>{
    if(e.button!==0 || !e.isPrimary)return;
    drag={x:e.clientX,y:e.clientY,dx,dy,touch:e.pointerType==='touch'};
    viewport.setPointerCapture(e.pointerId);
  };
  viewport.onpointermove=e=>{
    if(!drag || viewScale===1 || !e.isPrimary)return;
    dx=drag.dx+e.clientX-drag.x;
    dy=drag.dy+e.clientY-drag.y;
    position(false);
  };
  viewport.onpointerup=e=>{
    if(!drag || !e.isPrimary)return;
    const x=e.clientX-drag.x,y=e.clientY-drag.y,touch=drag.touch;
    drag=null;
    if(Math.hypot(x,y)<6) zoom(viewScale===1?2:1,e);
    else if(viewScale===1 && Math.abs(x)>46 && Math.abs(x)>Math.abs(y))show(current+(x<0?1:-1));
    else if(touch && focusFold>=0 && Math.abs(x)>Math.abs(y) && Math.abs(x)>34)
      seek(clamp(focusFold-Math.sign(x),0,3));
    else if(touch && focusFold>=0 && Math.abs(x)>Math.abs(y))seek(focusFold);
    else if(Math.abs(x)>24){focusFold=-1;labelFold();}
  };
  viewport.onpointercancel=()=>{drag=null;};
  window.addEventListener('keydown',e=>{
    if(e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey)return;
    if(!reader.open && (!visible || document.querySelector('dialog[open]') ||
        e.target.closest('input,textarea,[role="slider"],[contenteditable=true],.music-wizard')))return;
    if(e.key==='ArrowRight'||e.key==='ArrowLeft') {
      e.preventDefault();
      show(current+(e.key==='ArrowRight'?1:-1));
    }
    if(reader.open && ['+','=','-','0'].includes(e.key)){
      e.preventDefault();
      zoom(e.key==='0'?1:e.key==='-'?viewScale/1.28:viewScale*1.28);
    }
  });
});
