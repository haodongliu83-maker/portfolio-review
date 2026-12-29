// Four 600 × 960 faces per edition. The display and reader choose their
// own scale without changing these line breaks or the relative image sizes.
function manualPlates() {
  const wrap=(cls,s)=>'<span class="mp-'+cls+'">'+s+'</span>';
  const art=(src,alt)=>'<img draggable="false" decoding="async" alt="'+alt+'" src="assets/manuals/'+src+(src.includes('.')?'':'.webp')+'">';
  const fig=(src,alt)=>wrap('fig',art(src,alt));
  const intro=s=>wrap('intro',s);
  const para=(name,body)=>wrap('para','<b>'+name+'</b>'+body);
  const note=(name,body)=>wrap('note','<strong>'+name+'</strong> '+body);
  const label=s=>wrap('caption',s);
  const cols=(...items)=>wrap('cols',items.join(''));
  const rows=(...data)=>wrap('table',data.map(([code,name,info])=>'<span><i>'+code+'</i><b>'+name+'</b>'+(info?'<span>'+info+'</span>':'')+'</span>').join(''));
  const sequence=(...data)=>wrap('seq',data.map(([n,name,body])=>'<span><i>'+n+'</i>'+para(name,body)+'</span>').join(''));
  const steps=(files,names)=>wrap('steps',names.map((n,i)=>'<span>'+art(files+'-'+(i+1),n)+'<b>'+n+'</b></span>').join(''));
  const vector=(w,h,content)=>'<svg viewBox="0 0 '+w+' '+h+'" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+content+'</svg>';
  const icon=(picture,name,body)=>wrap('icon',vector(76,72,picture)+para(name,body));
  const top=(brand,line)=>wrap('mast','<b>'+brand+'</b><span>'+line+'</span>');
  const title=s=>'<strong class="mp-name">'+s+'</strong>';
  const deck=s=>wrap('deck',s);
  const cover=(src,name)=>wrap('photo',art(src,name));

  // A continuous sweep from pale gloss to the two blue inks of the footer.
  // Keep this beneath the product, with no filters or extra bitmap textures.
  const s716Field=wrap('field',vector(600,960,
    '<g stroke="none">'+
    '<path fill="#fff" opacity=".42" d="M0 553C252 444 490 472 600 218V960H0Z"/>'+
    '<path fill="#7edcff" d="M0 848C187 718 436 816 600 604V960H0Z"/>'+
    '<path fill="#009ee9" d="M0 848C180 766 404 831 600 659V960H0Z"/>'+
    '<path fill="#005ab4" d="M0 848C162 798 354 876 600 715V960H0Z"/>'+
    '<path fill="#004694" d="M0 848C217 871 383 876 600 768V960H0Z"/>'+
    '</g><path stroke="white" opacity=".78" stroke-width="2" d="M0 519C250 412 431 477 600 205M0 832C171 677 444 794 600 575"/>'));

  const coffeeCup=(size,name,copy)=>wrap('cup',vector(128,84,
    '<path stroke-width="1.3" d="M10 74q58 8 108 0M16 74h96M54 24c-7-9 6-10 0-20m11 20c-7-9 6-10 0-20"/>'+
    (size===1?'<path fill="#e4cbb5" d="M34 42h52v7c0 14-10 22-17 22H51c-9 0-17-10-17-22Z"/><path d="M86 45h5c14 0 8 16-8 16M34 47h52"/>':
      '<path fill="#dfbc99" d="M25 31h70l-6 28q-2 12-15 12H46q-13 0-15-12Z"/><path d="M95 36h6c19-1 8 23-11 23M26 39h66"/>'))+para(name,copy));

  const socket=(kind,ports)=>wrap('circuit',vector(320,76,
    '<rect x="6" y="5" width="77" height="49" rx="2"/><path d="M7 47h75M44 54v10M25 64h39M228 55V10h81v45M220 55h96l-6 7h-84Z"/>'+
    '<path stroke-width="2.5" d="M83 31h17m102 0h26M100 26v10m102-10v10M110 31h82m-6-6 6 6-6 6"/>'+
    (kind==='hdmi'?'<path d="M20 54v18h138m-9-5 9 5-9 5" stroke-dasharray="4 3"/>':''))+label(ports));
  const modes=(dual,name,body)=>wrap('mode',vector(300,96,
    '<path stroke="#b2cfff" d="M8 76V15h116v61M1 76h130l-6 7H8zM150 6h144v77H150zM201 91h42m-21-8v8"/>'+
    '<path fill="#5172dc" stroke="none" d="M13 20h106v51H13zM155 11h134v67H155z"/>'+
    '<path stroke="#abd8ff" stroke-width="2" d="M13 62q29-51 66-10t40 3M155 61q32-64 73-16t61 0"/>'+
    '<g stroke="none" fill="#fff" font-family="Arial" font-size="26" font-weight="bold" text-anchor="middle"><text x="66" y="55">1</text><text x="222" y="55">'+(dual?2:1)+'</text></g>')+para(name,body));

  const catalog=[
    {
      model:'S716', name:'飞利浦便携剃须刀', short:'便携剃须刀', lang:'zh-CN', language:'中文', topic:'日常护理',
      summary:'剃须步骤与刀头清洗',
      text:'从保护盖的两种用法到刀头清洗，用连续图解呈现完整的护理步骤。',
      color:'#0056a6',tint:'#e5f3fc',tabs:['产品一览','剃须步骤','日常清洁'],
      front:s716Field+top('PHILIPS','个人护理')+title('便携式剃须刀')+deck('S716')+
        cover('S716-front','飞利浦 S716 便携式剃须刀')+wrap('signature','<b>使用说明书</b><span>简体中文</span>'),
      pages:[
        ['产品一览','认识剃须刀',
          intro('打开包装后，请先对照下图认识剃须刀及随附配件。图中分别展示了保护盖取下和扣合时的机身。')+
          fig('parts-set','保护盖、主机、收纳套、充电线及清洁刷')+
          rows(['01','主机与保护盖','双圆刀头位于机身顶部'],['02','收纳套','用于外出携带和存放'],['03','USB 充电线','连接机身下方的充电接口'],['04','清洁刷','用于清理残留的须屑'])+
          note('使用之前','请先阅读本说明书并妥善保管。随附配件以实际包装为准。')],
        ['使用方法','开始剃须',
          intro('剃须前请先拔下充电线。取下保护盖后，可以将它扣在机身底部，握持时手指自然贴住机身两侧。')+
          steps('shave',['取下保护盖','扣在机身底部','向上推动开关','轻轻画圈剃须'])+
          para('剃须时','让两个刀头同时贴合皮肤，轻轻画小圈。剃到下巴时，顺着脸部轮廓调整握持角度，保持刀头贴合。')+
          note('剃须后','向下滑动开关，关闭剃须刀。取下机身底部的保护盖，再按右页图示清洁刀头。')],
        ['日常护理','清洁与保养',
          intro('每次使用后，先清理刀头表面的须屑，再打开刀头部件冲洗内部。下图以蓝色标出需要操作的部位。')+
          steps('clean',['关机并拔线','冲洗刀头表面','打开刀头部件','冲洗刀头内部','轻甩残留水珠','装回刀头部件'])+
          para('晾干与收纳','清洗后轻轻甩去多余水分，将刀头部件放在通风处自然晾干。装回时对准机身顶部，轻按至贴合，再盖好保护盖。')+
          note('注意','请勿用毛巾或纸巾擦拭剃须刀头，以免损伤刀网。')]
      ]
    },
    {
      model:'XB2022', name:'飞利浦无尘袋吸尘器',short:'无尘袋吸尘器',lang:'en',language:'英文',topic:'组装指南',
      summary:'吸头安装与地面选择',
      text:'沿软管追踪三处连接点，再对照地毯与硬地面的吸头设置。',
      color:'#0748ae',tint:'#e8f3fe',tabs:['部件组装','地面选择','收纳整理'],
      front:top('PHILIPS','EN')+deck('2000 Series')+title('Bagless<br>vacuum cleaner')+
        cover('vacuum-hero','Bagless vacuum cleaner with floor nozzle')+wrap('signature','<b>XB2022</b><span>User manual<br>Assembly &amp; care</span>'),
      pages:[
        ['Getting started','Assembly',
          intro('Start at the cleaner and work outwards to the floor nozzle. The blue areas show where the parts fit together.')+
          fig('vacuum-assembly','Hose, handle, tube and nozzle connections')+
          sequence(['1','Hose','Push the hose connector into the inlet on the front of the cleaner.'],['2','Handle and tube','Insert the handle into the tube with a slight twisting motion.'],['3','Nozzle','Fit the floor nozzle to the lower end of the tube. Check each joint before use.'])],
        ['Using the appliance','Floor settings',
          intro('The rocker switch on the floor nozzle moves a strip of bristles in and out. Check its position when moving from one surface to another.')+
          fig('vacuum-floor','Carpet and hard floor positions of the rocker switch')+
          label('A  /  Carpet &nbsp; &nbsp; &nbsp; B  /  Hard floors')+
          para('A   Rugs and carpets','Press the switch to retract the brush strip into the nozzle. The smooth underside of the nozzle can now glide over the pile.')+
          para('B   Tile and wood','Press the opposite side of the switch to extend the brush strip. Check that the bristles rest on the floor before you start a pass.')+
          note('Airflow','If the nozzle is difficult to move, open the slide on the handle slightly to reduce suction.')],
        ['Storage and care','After cleaning',
          icon('<circle cx="38" cy="38" r="26"/><path d="M38 17v19m-10-9a15 15 0 1 0 20 0"/>','Switch off','Press the power button on the cleaner and remove the plug from the wall socket. Hold the plug while the cord rewinds.')+
          icon('<path d="M18 18h38l-3 42H21Zm0 8h36m-33 5h32M28 12h16m-17 28h17m-17 6h17m-17 6h17M57 27q16 0 10 12l-12 8"/>','Empty the container','Lift the dust container out of the cleaner. Hold it over a bin, release the lid and empty the contents. Close the lid before refitting the container.')+
          icon('<path d="M9 54h33l10 8H5zM22 54v-8l9-6V14h6v29l-9 5v6M54 56V22q10-3 12 9v27H55M39 38h12m-6-5 6 5-6 5"/>','Park the tube','Slide the ridge on the nozzle into the parking slot. Keep the tube upright and leave the hose in a loose curve so it does not kink.')+
          note('Before the next use','Check that the dust container is seated correctly and the inlet is clear.')]
      ]
    },
    {
      model:'EP1221',name:'飞利浦全自动咖啡机',short:'全自动咖啡机',lang:'ru',language:'俄文',topic:'部件索引',
      summary:'饮品选择与部件清洗',
      text:'用机身编号串联冲煮与清洗步骤，两种杯型对应两种咖啡。',
      color:'#773c25',tint:'#f2e6d8',tabs:['机身结构','饮品选择','清洗分类'],
      front:top('PHILIPS','EP1221')+title('Автоматическая<br>кофемашина')+deck('Серия 1200')+
        cover('coffee-hero','Засыпка зёрен в кофемашину')+wrap('signature','<b>Руководство пользователя</b><span>RU</span>'),
      pages:[
        ['Схема A','Устройство машины',
          fig('coffee-parts','Обозначения деталей кофемашины')+
          label('Рис. A   /   Вид спереди и сбоку')+
          rows(['A1','Панель управления'],['A5','Регулируемый носик подачи кофе'],['A7','Контейнер для кофейных зёрен'],['A8','Варочная группа'],['A11','Резервуар для воды'],['A18','Классический капучинатор'])+
          intro('Чтобы найти деталь на схеме, сопоставьте её номер с обозначением в списке. Резервуар для воды показан на виде сбоку.')],
        ['Приготовление','Выбор напитка',
          intro('Налейте свежую воду в резервуар и засыпьте кофейные зёрна в контейнер. Поставьте чашку под носик подачи кофе и отрегулируйте его высоту.')+
          cols(coffeeCup(1,'Эспрессо','Поставьте небольшую чашку под носик. На панели выберите Espresso.'),coffeeCup(2,'Кофе','Для большей порции возьмите высокую чашку и выберите Coffee.'))+
          para('Настройка порции','Перед началом приготовления выберите крепость кофе и объём напитка. Индикаторы на панели показывают выбранные настройки.')+
          note('Подача кофе','Нажмите кнопку запуска. Дождитесь окончания подачи и только затем уберите чашку.')],
        ['Уход','Очистка деталей',
          intro('Перед очисткой найдите обозначение детали на схеме A. Рисунок ниже разделяет детали по способу мытья.')+
          fig('coffee-care','Принадлежности для посудомоечной машины и ручной мойки')+
          para('В посудомоечной машине','Снимите поддон для капель и его решётку. Контейнер для кофейной гущи и съёмные части капучинатора показаны в левой группе.')+
          para('Только вручную','Варочную группу, крышку контейнера для зёрен, резервуар для воды и переднюю панель контейнера для гущи мойте отдельно от остальных деталей.')+
          note('Сборка','Дайте вымытым деталям высохнуть. Сверьте их положение со схемой и установите на место.')]
      ]
    },
    {
      model:'NA555',name:'飞利浦双仓空气炸锅',short:'双仓空气炸锅',lang:'ko',language:'韩文',topic:'面板操作',
      summary:'双仓设置与同步烹饪',
      text:'将双仓按键与零件图一一对应，用时间轴说明两道菜如何同时出锅。',
      color:'#ba481e',tint:'#f7e8d9',tabs:['双仓结构','控制面板','同步烹饪'],
      front:top('PHILIPS','NA555')+title('듀얼 바스켓<br>에어프라이어')+deck('사용 설명서')+
        cover('air-hero','듀얼 바스켓 에어프라이어')+wrap('signature','<b>NA555</b><span>한국어</span>'),
      pages:[
        ['제품 정보','주요 부품',
          fig('air-parts','본체, 물탱크, 두 개의 팬과 액세서리')+
          cols(rows(['01','물탱크 뚜껑'],['02','MAX 수위 표시선'],['03','물탱크'],['04','제어판'],['05','큰 팬용 바스켓'],['06','큰 팬']),rows(['07','작은 팬'],['08','작은 팬용 바닥판'],['09','코드 홀더'],['10','전원 코드'],['11','공기 배출구']))+
          note('액세서리','그림의 12번 및 13번 액세서리는 모델에 따라 다릅니다. 제품의 모델 번호를 확인하세요.')],
        ['버튼 안내','제어판',
          intro('조리할 팬을 먼저 선택하세요. 제어판의 왼쪽은 작은 팬, 오른쪽은 큰 팬의 온도와 시간을 표시합니다.')+
          fig('air-panel','제어판 버튼과 표시등')+
          rows(['a','전원','제품을 켜거나 끕니다.'],['b','시간 맞추기','두 팬의 조리 완료 시간을 맞춥니다.'],['c','뒤로','이전 단계로 돌아갑니다.'],['d','시작 / 일시 정지','조리를 시작하거나 잠시 멈춥니다.'])+
          cols(para('작은 팬  /  e','g 버튼으로 온도를, h 버튼으로 시간을 조절합니다.'),para('큰 팬  /  i','o 버튼으로 온도를, p 버튼으로 시간을 조절합니다.'))],
        ['두 가지 요리','완료 시간 맞추기',
          intro('조리 시간이 서로 다른 두 가지 요리를 함께 준비할 때는 시간 맞추기 기능을 사용하세요. 두 팬의 설정을 각각 유지하면서 같은 시각에 조리를 마칠 수 있습니다.')+
          wrap('timeline','<span>작은 팬<i></i></span><span>큰 팬<i></i></span><b>동시 완료</b>')+
          sequence(['1','각 팬 설정하기','작은 팬과 큰 팬을 차례로 선택한 다음 재료에 맞게 온도와 시간을 설정하세요.'],['2','시간 맞추기 선택하기','두 팬의 설정을 확인한 후 시간 맞추기 버튼을 누르세요.'],['3','조리 시작하기','시작 버튼을 누르세요. 조리 시간이 긴 팬이 먼저 작동하고 다른 팬은 나중에 시작합니다.'])+
          note('흔들기 알림','작은 팬은 f 버튼, 큰 팬은 j 버튼으로 알림을 설정할 수 있습니다.')]
      ]
    },
    {
      model:'G40M-A',name:'工业内窥镜',short:'工业内窥镜',lang:'ru',language:'俄文',topic:'操作流程',
      summary:'探头操作与规格参数',
      text:'沿线缆从机身读到探头，实物、结构图和尺寸标注互相对应。',
      color:'#975100',tint:'#fff2d1',tabs:['部件标注','检查步骤','参数速览'],
      front:top('G40M-A','RU')+title('Промышленный<br>эндоскоп')+
        cover('scope.jpg','Промышленный эндоскоп G40M-A')+
        wrap('signature','<b>Руководство пользователя</b><span>Экран IPS &nbsp; / &nbsp; 4,3″</span>'),
      pages:[
        ['Обзор прибора','Устройство',
          intro('На рисунке показаны основной блок и гибкий зонд. Номера у выносных линий соответствуют описаниям в таблице.')+
          fig('scope-fig1.svg','Схема эндоскопа и камеры')+
          rows(['01','Экран','Отображает изображение с камеры.'],['02','Кнопки','Управляют настройками прибора.'],['03','Кабель','Соединяет камеру с основным блоком.'],['04','Камера','Подсветка освещает участок перед объективом.'])],
        ['Работа с зондом','Осмотр участка',
          wrap('sectional',vector(340,125,'<path d="M2 26h223q57 0 57 57v41M2 100h180q24 0 24 24" stroke-width="5"/><path d="M0 64h119" stroke-width="12"/><path d="M115 52h51v24h-51zM125 52v24m7-24v24m24-24v24"/><path d="M168 53l62-22q36 8 44 59l-106-15Z" stroke="#b67510" fill="#ffd469" fill-opacity=".55"/><path d="M251 5v46m-6-7 6 7 6-7M307 57v55m-6-7 6 7 6-7" stroke-dasharray="3 3"/>'))+
          sequence(['01','Подготовка','Расположите экран так, чтобы видеть его во время осмотра. Расправьте кабель и протрите объектив мягкой салфеткой.'],['02','Подсветка','Включите прибор и направьте камеру на участок осмотра. Начните с небольшой яркости и постепенно увеличивайте её.'],['03','Фокусировка','Медленно перемещайте зонд вперёд и назад. Если поверхность отражает свет, измените угол наклона камеры.'])+
          note('После осмотра','Извлеките зонд, выключите прибор и протрите кабель перед хранением.')],
        ['Справочные данные','Характеристики',
          wrap('dimension',vector(330,94,'<path d="M24 37h99v32H24ZM4 41h20v24H4m31-28v32m8-32v32m63-32v32M6 53h136m13-16h24m-24 32h24m-12-32v32m-4-26 4-6 4 6m-8 20 4 6 4-6M235 53h80m-40-40v80"/><circle cx="275" cy="53" r="31"/><circle cx="275" cy="53" r="19"/><circle cx="275" cy="53" r="9"/><path d="M123 37h42m-42 32h42" stroke-dasharray="2 3"/>')+'<b>Ø 8,5 <small>мм</small></b>')+
          label('Головка зонда   /   Вид сбоку и спереди')+
          rows(['01','Тип экрана','IPS'],['02','Диагональ экрана','4,3″'],['03','Разрешение видео','1080p'],['04','Диаметр зонда','8,5 мм'],['05','Длина кабеля','5 м'])+
          para('Выбор точки доступа','Сравните диаметр головки с шириной отверстия. При выборе места для основного блока учитывайте длину кабеля и изгибы на пути зонда.')]
      ]
    },
    {
      model:'4K',edition:'UPERFECT',name:'便携式 4K 显示器',short:'便携显示器',lang:'en',language:'英文',topic:'连接指南',
      summary:'线缆连接与双屏设置',
      text:'区分两种线缆的供电与信号路径，对照双屏示意切换扩展和镜像。',
      color:'#284dce',tint:'#e7eeff',tabs:['接口图解','设备连接','双屏模式'],
      front:top('UPERFECT','EN')+title('4K')+deck('Portable Monitor')+
        cover('display','UPERFECT portable display')+wrap('signature','<b>Connection guide</b><span>3840 × 2160</span>'),
      pages:[
        ['Connections','Identify your cable',
          intro('Check your computer’s ports first. A USB-C socket may support charging and data only.')+
          fig('monitor-plugs-neutral.svg','USB-C and HDMI connector profiles')+
          para('USB-C  /  Video and power','Use a full-featured cable and a port that supports video. If the laptop cannot supply enough power, connect the monitor to a separate power source.')+
          para('HDMI  /  Video only','Connect HDMI for video. Use a separate cable for power and match each plug to the socket on its device.')+
          note('Before connecting','Open the stand on a level surface. Leave room beside the display for the plugs and cables.')],
        ['Setup','Connect a device',
          socket('usb','01   /   USB-C to USB-C')+
          intro('Connect the video-capable USB-C port on your laptop to the monitor. Select the USB-C input if the picture does not appear automatically.')+
          socket('hdmi','02   /   HDMI with separate power')+
          intro('Connect the laptop and monitor with the HDMI cable. Plug in power separately, then select HDMI as the input on the monitor.')+
          note('No signal?','Check the input first. If you are using USB-C, confirm that both the port and the cable support video.')],
        ['Display settings','Choose a mode',
          intro('Open the display settings on your computer. Select the external monitor, then choose how the two screens should work together.')+
          modes(true,'Extend','Use the second display as additional desktop space. Arrange the screens in settings to match their positions on your desk.')+
          modes(false,'Mirror','Show the same image on both displays. Choose this mode when sharing a presentation with someone across the table.')]
      ]
    },
    {
      model:'F2400',name:'户外储能电源',short:'户外储能电源',lang:'fr',language:'法文',topic:'接口索引',
      summary:'接口识别与充电方式',
      text:'从正面控制区翻到两侧接口，通过编号查找三种充电方式。',
      color:'#bb4115',tint:'#ffecde',tabs:['正面接口','侧面接口','充电方式'],
      front:top('FOSSiBOT','FR')+title('F2400')+deck('Station d’énergie portable')+
        cover('power-hero','Station FOSSiBOT F2400')+wrap('signature','<b>Guide d’utilisation</b><span>Alimentation et recharge</span>'),
      pages:[
        ['Présentation','Face avant',
          intro('La face avant regroupe les commandes de la station et les sorties USB et CC. L’écran central permet de suivre la charge de la batterie et la puissance utilisée.')+
          fig('power-front','Repères 1 à 6 en face avant')+
          rows(['01','Interrupteur principal'],['02','Commande de l’éclairage'],['03','Commande des sorties USB'],['04','Commande des sorties CC'],['05','Écran LCD'],['06','Réglage de la puissance d’entrée'])+
          note('Lecture du schéma','Les repères rouges relient chaque numéro à sa commande sur la station.')],
        ['Connectique','Vues latérales',
          fig('power-sides','Connecteurs et grilles de ventilation sur les deux côtés')+
          label('Fig. 02   /   Entrées et sorties latérales')+
          rows(['07','Grilles de ventilation'],['08','Commande des sorties CA'],['09','Entrée XT90'],['10','Entrée secteur'],['11','Protection contre les surcharges'])+
          para('Identifier les prises','Sur le dessin de gauche, les entrées de recharge se trouvent sous la grille. Sur celui de droite, la commande CA est placée à côté des prises de sortie.')+
          note('Abréviations','CA désigne le courant alternatif. CC désigne le courant continu.')],
        ['Alimentation','Modes de recharge',
          intro('Repérez le connecteur de la station sur la page précédente. Le câble à utiliser dépend de la source d’énergie disponible.')+
          icon('<path d="M20 21h36v10q0 14-14 16v13h-8V47Q20 45 20 31zM27 10v11m22-11v11M20 28h36M38 60v10"/><path d="m41 29-6 7h6l-4 6"/>','Sur secteur','Le câble secteur se raccorde à l’entrée CA, repère 10. La molette située en façade correspond au réglage de la puissance d’entrée.')+
          icon('<path d="M9 34h58v18H9zm5 0 9-16h30l9 16M16 52v6h8v-6m29 0v6h8v-6M17 41h10m22 0h10m-29 5h16"/>','En voiture','Le câble de recharge pour véhicule relie la prise du véhicule à l’entrée XT90 de la station, repère 09.')+
          icon('<path d="M16 24h47l7 31H8zm16 0-4 31m18-31 4 31M13 39h53M39 55v8m-12 0h24M22 16a8 8 0 0 1 16 0M30 3V0M15 15h-5m35 0h5M19 6l-4-4m26 4 4-4"/>','Panneaux solaires','Le câble adaptateur MC4 vers XT90 permet de relier les panneaux à l’entrée latérale. Consultez la notice du panneau pour vérifier sa compatibilité.')]
      ]
    },
    {
      model:'TERRA',name:'智能割草机',short:'智能割草机',lang:'de',language:'德文',topic:'作业指南',
      summary:'草坪检查与作业准备',
      text:'从机身透视图切换到庭院俯视图，标出开机前需要检查的区域。',
      color:'#225937',tint:'#e3eddd',tabs:['机身与车轮','草坪检查','作业准备'],
      front:top('PSYRON','DE')+title('Terra')+deck('Mähroboter')+
        cover('terra','PSYRON Terra auf dem Rasen')+wrap('signature','<b>Bedienungsanleitung</b><span>Vor dem ersten Mähen</span>'),
      pages:[
        ['Geräteübersicht','Der Mähroboter',
          intro('Machen Sie sich vor dem ersten Einsatz mit der Vorderseite und den seitlichen Rädern des Mähroboters vertraut.')+
          fig('terra-de-body.svg','Gehäuse, Frontgitter und Laufräder')+
          sequence(['01','Gehäuse','Die obere Abdeckung schützt die Bauteile im Inneren des Geräts.'],['02','Frontgitter','Das Gitter liegt an der Vorderseite. Es hilft Ihnen, das Gerät in der Zeichnung richtig auszurichten.'],['03','Laufräder','Die Räder bewegen das Gerät über den Rasen. Achten Sie bei der Vorbereitung der Fläche auch auf schmale Durchgänge.'])],
        ['Gartenplan','Rasen prüfen',
          fig('terra-de-lawn.svg','Steine und Äste auf der Rasenfläche')+
          label('Abb. 02    /    Beispiel einer Rasenfläche')+
          intro('Gehen Sie die gesamte Fläche vor dem Mähen ab. Beginnen Sie am Rand und prüfen Sie anschließend die Mitte der Rasenfläche.')+
          cols(para('A   Steine','Entfernen Sie lose Steine. Prüfen Sie besonders die Übergänge zwischen Rasen und Kieswegen.'),para('B   Äste','Sammeln Sie Zweige und kleine Äste auf. Sehen Sie auch unter Bäumen und entlang der Hecken nach.'))+
          note('Nach einem Sturm','Kontrollieren Sie den Rasen erneut. Im hohen Gras sind kleine Hindernisse leicht zu übersehen.')],
        ['Vorbereitung','Vor dem Mähen',
          wrap('lawn',vector(320,130,'<path d="M4 4h312v122H4zM12 12h296v106H12z" stroke-width="1" fill="#deead7"/><path d="M40 99V34H88v65h48V34h48v65h48V34h48v65" stroke-dasharray="4 4" stroke-width="2.2"/><path d="m274 92 6 8 6-8"/><rect x="29" y="85" width="22" height="26" rx="6" fill="#fff"/><path d="M33 91h14m-14 14h14"/>'))+
          label('Abb. 03   /   Kontrollgang durch den Garten')+
          para('Arbeitsbereich freiräumen','Folgen Sie beim Kontrollgang den Bahnen in der Zeichnung. Räumen Sie Gartenschläuche, Werkzeug und Spielzeug von der Rasenfläche. Achten Sie auch auf Gegenstände am Rand der Beete.')+
          para('Umgebung kontrollieren','Prüfen Sie vor dem Start, ob sich Menschen oder Tiere im Arbeitsbereich aufhalten. Kontrollieren Sie dabei auch die Bereiche hinter Sträuchern und Gartenmöbeln.')+
          note('Zum Schluss','Beginnen Sie erst mit dem Mähen, wenn die gesamte Fläche frei ist.')]
      ]
    }
  ];
  const languages={'zh-CN':'CN',en:'EN',ko:'KR',fr:'FR',de:'DE',ru:'RU'};
  function panel(item,part) {
    let content=item.front;
    if (part) {
      const [section,heading,body]=item.pages[part-1];
      content=wrap('head','<b>'+item.model+'</b><span>'+section+'</span>')+
        wrap('body','<strong class="mp-title">'+heading+'</strong>'+body)+
        wrap('folio','<span>'+languages[item.lang]+'　/　'+item.model+'</span><b>0'+part+'</b>');
    }
    return '<span class="mp-art" data-part="'+part+'">'+content+'</span>';
  }
  return {catalog,panel};
}
