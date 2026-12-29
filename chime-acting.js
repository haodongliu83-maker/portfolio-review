// A score is a sequence of acting beats. Only the chosen score is compiled.
// In each pose: lean, lift (%), squash (%), left/right mitten, eyes, look X/Y,
// mouth opening, cheek colour. The hat, pendant and wisp follow on separate beats.
const chimePoses = {
  still:   [  0, 0, 0,'rest','rest','open',0,0,0,0],
  lookL:   [ -9,-1,-1,'out','in','open',-1,-.3,0,0],
  lookR:   [ 10, 1, 1,'in','out','open',1,0,0,0],
  above:   [ -4,-2,-4,'low','low','wide',.4,-1,.45,0],
  below:   [  3, 4, 5,'out','chin','open',0,1,.2,0],
  listen:  [-12, 1, 1,'ear','in','open',-.6,.2,.3,.3],
  listenR: [ 11, 1, 2,'in','ear','open',.9,-.2,.1,.3],
  tune:    [  5,-2,-2,'ear','ear','shut',0,0,0,.6],
  hum:     [ -6, 0, 2,'ear','ear','soft',0,0,.55,.4],
  hush:    [  4, 2, 3,'chin','in','soft',0,0,0,.6],
  snooze:  [-10, 5, 6,'in','chin','shut',0,.4,.2,.4],
  yawn:    [  6,-2,-6,'up','chin','shut',0,0,1,.45],
  rub:     [ -4, 2, 4,'eye','low','soft',0,0,.4,.35],
  peek:    [  7, 1, 2,'eye','out','left',.5,.2,.2,.5],
  hide:    [ -3, 3, 5,'eye','eye','shut',0,0,0,.55],
  shy:     [ -9, 3, 4,'cheek','cheek','soft',0,.75,0,1],
  beam:    [  7,-1, 1,'cheek','cheek','wide',0,0,.95,1],
  giggle:  [  5, 4, 7,'chin','cheek','shut',0,0,.7,1],
  heart:   [ -5,-2,-3,'meet','meet','wide',0,.4,.5,.85],
  taDa:    [  3,-4,-4,'up','up','wide',0,0,.95,.55],
  reach:   [ -9,-3,-4,'up','out','open',-.9,-.6,.6,.35],
  offer:   [  9,-3,-3,'out','up','wide',.8,-.5,.5,.55],
  salute:  [  9, 1, 1,'low','brim','right',0,0,.35,.6],
  tip:     [ -8, 4, 5,'brim','low','shut',0,.6,0,.4],
  wink:    [ -8,-1, 0,'cheek','out','left',0,0,.3,.75],
  winkR:   [  6,-2,-2,'out','cheek','right',0,0,.45,.65],
  wave:    [ -6,-1,-2,'hello','low','open',0,-.2,.45,.35],
  waveIn:  [  6, 0, 1,'helloIn','in','left',0,0,.7,.55],
  waveR:   [  8,-2,-2,'out','hello','open',.3,0,.6,.4],
  waveBoth:[ -4,-2,-1,'hello','hello','right',0,0,.75,.6],
  hug:     [  7, 3, 6,'cross','cross','shut',0,0,0,1],
  round:   [  0,-2,-5,'out','out','wide',0,0,1,.1],
  curl:    [  2, 5,10,'in','in','shut',0,.3,0,.45],
  spring:  [ -3,-5,-9,'low','low','wide',0,-.5,.8,.25],
  land:    [ -4, 4, 7,'out','out','soft',0,.6,.3,.4],
  bow:     [  4, 6, 8,'meet','meet','shut',0,.7,0,.65],
  nod:     [ -1, 3, 5,'low','in','soft',0,.4,0,.25],
  flap:    [  1, 1, 3,'wing','wing','soft',0,.4,0,.45],
  soar:    [ -8,-3,-4,'out','wing','open',-.6,0,.35,.2],
  surf:    [ 12,-3,-3,'wing','out','open',.7,0,.3,.2],
  sweepL:  [-14, 2, 4,'low','up','open',-1,.3,.15,.3],
  sweepR:  [ 14, 2, 4,'up','low','open',1,.3,.15,.3],
  bopL:    [ -8, 3, 5,'ear','low','shut',0,0,.6,.5],
  bopR:    [  9, 2, 4,'low','ear','shut',0,0,.3,.55],
  clap:    [ -1, 2, 3,'meet','meet','soft',0,.6,.3,.55],
  juggleL: [ -7, 2, 1,'chin','out','open',-.9,.75,.4,.15],
  juggleR: [  5, 2, 3,'out','chin','open',.9,.75,.3,.2],
  castL:   [  8,-2,-2,'cast','in','right',-1,-.4,.3,.4],
  castR:   [ -8,-1,-2,'in','cast','left',1,-.4,.3,.4],
  pat:     [  3, 3, 3,'brim','brim','soft',0,-.6,.2,.65],
  proud:   [ -5,-3,-4,'in','in','soft',0,-.6,0,.5],
  fizz:    [ -1, 0, 0,'wing','low','wide',0,.7,.75,.5]
};

// Hand coordinates are local to the left glove; the far glove mirrors its reach.
const chimeGloves = {
  rest:[0,0,0,1],low:[2,11,-5,.96],in:[33,-4,12,.96],out:[-24,-14,-21,1.04],
  ear:[-6,-57,12,1],chin:[51,-27,18,.96],eye:[57,-67,14,1.06],cheek:[26,-32,11,1.04],
  up:[-15,-89,-19,1.1],brim:[9,-94,18,1],meet:[66,-12,25,1],cross:[85,1,30,1],
  hello:[-15,-67,-33,1.15],helloIn:[-5,-72,8,1.12],wing:[-32,-42,-52,.96],cast:[-44,-50,-12,1.18]
};

// Each line is a deliberately timed routine, not a random permutation.
// A dot lingers on an accent; + is a quick passing pose.
const chimeScores = {
  curious: [
    'lookL. listen below+ lookR', 'below juggleL above. round nod', 'listenR. lookL listen. hush',
    'above lookR+ above below. proud', 'hush. peek. lookR nod', 'juggleL juggleR. below round+ shy',
    'lookR listenR nod+ nod lookL', 'below. above+ below. wink', 'listen tune+ listenR. beam',
    'lookL above. offer+ lookR. below'
  ],
  dreamy: [
    'hush snooze. rub. above', 'nod snooze. yawn. nod+ shy', 'below. nod snooze. round+ pat',
    'rub peek. shy hush', 'nod+ snooze. nod+ snooze. spring+ land', 'tune. hum. hush snooze',
    'yawn. flap+ lookR rub', 'hush bow. above+ wink', 'listen. snooze. rub+ peek',
    'below nod. hide. beam+ proud'
  ],
  magic: [
    'below clap. castL. lookL wink', 'juggleL above juggleR. castR', 'clap+ curl taDa. flap land',
    'lookR castR above. juggleL', 'hush. heart. offer proud', 'juggleR+ juggleL+ juggleR above. pat',
    'tip pat. round. salute', 'lookL. reach sweepR+ castR. nod', 'below. curl fizz+ clap. above',
    'shy clap+ round. castL castR'
  ],
  playful: [
    'shy hide. peek. wink', 'lookL+ lookR+ pat. giggle', 'flap soar surf. land nod', 'proud. bow+ proud winkR',
    'peek. hide+ peek giggle. shy', 'juggleL. reach clap+ beam', 'above round+ pat tip. proud',
    'listenR hush+ giggle. hug', 'soar. lookL below+ spring. flap', 'below. clap nod+ clap taDa.'
  ],
  hello: [
    'curl+ wave waveIn wave. wink', 'round waveBoth. waveIn shy', 'lookL wave. waveIn+ wave waveIn',
    'nod+ salute. tip winkR', 'listen reach waveIn. waveR', 'round. clap+ taDa. proud',
    'peek wave. wink beam', 'tip. salute. waveBoth', 'below+ spring land+ waveR. winkR',
    'listenR waveBoth clap+ waveBoth. nod'
  ],
  sweet: [
    'shy. beam. hug', 'lookR peek heart. wink', 'shy+ hide. giggle. beam', 'round. shy clap+ heart. offer',
    'winkR. giggle wink. hug', 'tip shy. proud. salute', 'hide. peek hide+ waveBoth.',
    'listen. heart. nod winkR', 'hush. shy hug. taDa', 'above. shy+ heart wave. bow'
  ],
  rebound: [
    'land+ spring flap+ bow proud', 'curl spring. land+ round. nod', 'fizz+ pat. tip salute',
    'round+ sweepL surf+ land wink', 'land+ sweepR soar+ pat. proud', 'curl+ taDa flap+ beam hug',
    'pat round+ hide. peek giggle', 'land+ flap+ spring. land+ nod', 'below+ fizz. lookL lookR+ winkR',
    'curl+ spring soar. sweepR+ land'
  ],
  jump: [
    'below curl+ spring taDa. land+ proud', 'nod curl+ spring. flap land', 'shy+ taDa. clap+ taDa. bow',
    'flap+ soar. flap+ surf. nod', 'above curl+ reach. flap land+ wink', 'wave. curl+ waveR. proud',
    'pat+ spring. sweepR+ sweepL land', 'hush. spring+ round flap+ giggle', 'listenR curl+ offer. surf bow',
    'curl+ taDa soar. flap+ shy'
  ],
  dance: [
    'tune bopL+ hum bopR+ tune.', 'listen bopL clap+ bopR clap+ proud', 'sweepL. sweepR. clap+ nod',
    'hum. bopR tune+ bopL. wink', 'surf+ sweepL clap+ surf. giggle', 'bopR+ bopL+ bopR+ taDa. bow',
    'listenR sweepR. tune hum. shy', 'clap+ reach clap+ offer waveBoth.', 'listenR. bopR. hum+ bopL nod',
    'lookL soar. sweepL+ surf. sweepR+ winkR'
  ],
  conduct: [
    'above. sweepR clap+ sweepL. bow', 'reach castL+ reach. nod offer.', 'hush. offer sweepL+ clap. proud',
    'juggleL+ juggleR+ above. taDa. bow', 'tune. sweepL. bopR+ castR', 'waveR. flap+ sweepR. hum',
    'sweepR+ sweepL+ reach. clap+ clap nod', 'below. reach. sweepR+ below. offer', 'wave. hum+ waveBoth. tune',
    'lookR. offer+ sweepL. sweepR+ clap proud'
  ],
  lens: [
    'round+ wave waveIn. wave wink', 'reach waveIn+ wave. salute', 'above+ waveBoth. clap+ taDa. nod',
    'lookL+ peek. beam. waveR', 'flap+ heart. waveBoth winkR.', 'tip salute. wave. waveIn',
    'sweepL+ taDa. wink. reach', 'flap+ round. hide+ peek. wave', 'offer. beam+ waveIn wave. winkR',
    'juggleL+ wave. waveIn+ taDa. bow'
  ],
  flyby: [
    'soar. surf+ waveR. wink', 'sweepR+ waveBoth. winkR. surf', 'flap. clap+ beam. soar',
    'above+ salute. sweepL+ wave. proud', 'round+ offer. clap+ castL. wink', 'surf+ pat. giggle waveBoth.',
    'soar+ peek. reach. clap+ offer', 'sweepL+ wave. waveIn+ taDa. surf', 'reach. winkR. flap+ soar',
    'tune+ hum waveBoth. beam soar'
  ]
};

// Shuffle without replacement. At the seam of two bags, avoid a repeat.
function chimeChoice(items) {
  let bag=[],last;
  return ()=>{
    if (!bag.length) {
      bag=items.slice();
      for (let i=bag.length-1;i>0;i--) {
        const j=Math.floor(Math.random()*(i+1));
        [bag[i],bag[j]]=[bag[j],bag[i]];
      }
      const end=bag.length-1;
      if (end>0 && bag[end]===last) [bag[0],bag[end]]=[bag[end],bag[0]];
    }
    return last=bag.pop();
  };
}

function planChimeScore(score) {
  const poses=score.split(' ').map(mark=>({
    pose:chimePoses[mark.replace(/[+.]/g,'')],
    time:mark.endsWith('.') ? 1.6 : mark.endsWith('+') ? .71 : 1
  }));
  const total=poses.reduce((n,p)=>n+p.time,1.48);
  let time=0;
  const beats=[{p:0,pose:chimePoses.still}];
  for(const key of poses) {
    // Travel into the accent, then give it some screen time.
    time+=Math.min(1,key.time);
    beats.push({p:time/total,pose:key.pose});
    if(key.time>1) {
      time+=key.time-1;
      beats.push({p:time/total,pose:key.pose});
    }
  }
  beats.push({p:1,pose:chimePoses.still});
  return beats;
}

function createChimeActing(button) {
  const part=s=>button.querySelector('.chime-'+s);
  const actor=part('actor'),face=part('face'),cap=part('cap'),bell=part('bell'),tail=part('tail');
  const mouth=face.querySelector('b'),eyes=[...face.querySelectorAll('i')];
  const lids=[...face.querySelectorAll('em')];
  const cheeks=part('blush'),hands=[part('wave'),part('rest')];
  const pick=Object.fromEntries(Object.entries(chimeScores).map(([k,v])=>[k,chimeChoice(v)]));
  const lounge=chimeChoice(['curious','magic','playful','dreamy','jump']);
  const music=chimeChoice(['dance','conduct','dance','magic','conduct','jump']);
  const welcome=chimeChoice(['hello','sweet','hello','playful']);
  const closeup=chimeChoice(['flyby','lens','lens','flyby']);
  const bags={lounge,music,welcome,closeup};
  let show=null;
  function stop() {
    if (!show) return;
    const previous=show;
    show=null;
    previous.animations.forEach(a=>a.cancel());
    previous.motes.forEach(el=>el.remove());
    delete button.dataset.acting;
  }
  function perform(name,duration,delay=0) {
    const family=bags[name]?.() || name;
    const score=pick[family]();
    const beats=planChimeScore(score);
    stop();
    const air=name==='closeup';
    const amount=air ? .88 : name==='lounge' ? .76 : 1;
    const take=show={animations:[],motes:[]};
    button.dataset.acting=family;
    const run=(el,frames,ms=duration,wait=delay)=>{
      const a=el.animate(frames,{duration:ms,delay:wait});
      take.animations.push(a);
      return a;
    };
    // Normalized per-part offsets: gaze leads, the two gloves do not hit
    // their marks on the same frame, and the pendant settles last.
    function track(node,draw,lag=0) {
      return run(node,beats.map(({p,pose},i)=>({
        offset:p+lag*4*p*(1-p),
        easing:i===beats.length-2?'cubic-bezier(.19,.68,.26,1)':'cubic-bezier(.35,0,.35,1)',
        ...draw(...pose)
      })));
    }
    const main=track(actor,(lean,y,squash)=>{
      const stretch=1-squash*.01*amount;
      return {transform:'translateY('+y*amount+'%) rotate('+lean*amount+'deg) scale('+
        (1/Math.sqrt(stretch))+','+stretch+')'};
    });
    main.onfinish=()=>{if (show===take) stop();};
    track(cap,(a,y,s)=>({transform:'rotate('+(-a*.17-s*.16)+'deg) scaleY('+(1+s*.004)+')'}),.032);
    track(bell,(a,y,s)=>({transform:'rotate('+(a*1.8+y*1.75)+'deg)'}),.078);
    track(tail,(a,y,s)=>({transform:'rotate('+(-a*1.46+s*.8)+'deg) scaleY('+(1-s*.015)+')'}),.058);
    track(face,(a,y,s,l,r,e,x,v)=>({transform:'translate('+x*10+'%,'+v*16+'%)'}),-.04);
    track(cheeks,(a,y,s,l,r,e,x,v,m,c)=>({opacity:c}),.02);
    track(mouth,(a,y,s,l,r,e,x,v,m)=>({
      transform:'scale('+(1-m*.16)+','+(1+m*1.21)+') translateY('+(-m*18)+'%)',
      backgroundColor:'rgba(223,113,193,'+m+')'
    }));
    eyes.forEach((eye,index)=>{
      const lag=index ? -.019 : -.029;
      const shut=e=>e==='shut' || e===(index?'right':'left');
      track(eye,(a,y,s,l,r,e)=>{
        const height=shut(e) ? .08 : e==='soft' ? .66 : e==='wide' ? 1.085 : 1;
        return {opacity:shut(e)?0:1,transform:'scale('+(e==='wide'?1.08:1)+','+height+')'};
      },lag);
      track(lids[index],(a,y,s,l,r,e)=>({opacity:shut(e)?1:0,
        transform:'scaleY('+(family==='dreamy'?-1:1)+')'}),lag);
    });
    hands.forEach((hand,index)=>track(hand,(a,y,s,l,r)=>{
      const [x,v,angle,k]=chimeGloves[index?r:l],sign=index?-1:1;
      return {transform:'translate('+x*sign+'%,'+v+'%) rotate('+angle*sign+'deg) scale('+k+')'};
    },index?.03:.008));
    // Tiny, local accents follow the action. No permanent particle loop.
    const kind=family==='sweet' || score.includes('heart')?'heart':
      family==='dance'||family==='conduct'?'note':'star';
    if (!['curious','dreamy'].includes(family)) {
      const count=air?5:family==='magic'?4:2;
      const dir=score.includes('castL')?-1:1;
      for(let i=0;i<count;i++) {
        const side=i%2?-dir:dir;
        const mote=document.createElement('span');
        mote.className='chime-mote';
        mote.dataset.kind=i%3===2?'star':kind;
        const y=42+(i*13)%27;
        mote.style.cssText='left:'+(42+side*32)+'%;top:'+y+'%';
        actor.append(mote);
        take.motes.push(mote);
        const tr=(x,y,r,k)=>'translate('+side*x+'%,'+y+'%) rotate('+r*side+'deg) scale('+k+')';
        run(mote,[{opacity:0,transform:tr(0,0,-34,.05)},
          {offset:.31,opacity:1,transform:tr(74,-45,-8,i<2 ? .96 : .63)},
          {offset:.63,opacity:.82,transform:tr(95,-118,14,.65)},
          {opacity:0,transform:tr(78+i*8,-202,33,.08)}],duration*.41,delay+duration*(.24+.30*i/count));
      }
    }
  }
  return {perform,stop,get active(){return !!show;}};
}
