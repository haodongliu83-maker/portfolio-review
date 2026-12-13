// Local +Z is forward. The floor and the end of the planted staff are at Y = 0.
export function createMage(T) {
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
  const { sin, cos, PI, sqrt, max, min } = Math
  const tau = PI * 2
  const mix = (a, b, t) => a + (b - a) * t
  const sides = [-1, 1]
  function joint(name, parent) {
    const node = new T.Group()
    node.name = name
    parent?.add(node)
    return node
  }
  const group = joint('Crimson mage')
  const coat = joint('Doublet', group)
  const head = joint('Visor', coat)
  const rod = joint('Crozier', group)
  const tip = joint('Ferrule', rod)
  const velvet = new T.MeshStandardMaterial({
    vertexColors: true, roughness: .74, metalness: .07, side: T.DoubleSide
  })
  const metal = new T.MeshStandardMaterial({
    vertexColors: true, roughness: .32, metalness: .56, side: T.DoubleSide
  })
  const light = new T.MeshBasicMaterial({vertexColors: true, toneMapped: false, side: T.DoubleSide})
  const ink = 0x171020, steel = 0x3b314f, edge = 0x877590, leather = 0x26172f
  const plum = 0x441575, deep = 0x240e41, wine = 0x970e2d
  const gold = 0xf3b75f, bronze = 0x975126, pearl = 0xffdea0, ivory = 0xe8dced
  const ruby = 0xd40b43, garnet = 0x72082b

  // Pack the rigid decorations into one indexed mesh per joint and finish.
  const batches = new Map()
  const tint = new T.Color()
  function add(parent, material, color, geometry) {
    if (!batches.has(parent)) batches.set(parent, new Map())
    const parts = batches.get(parent)
    if (!parts.has(material)) parts.set(material, {p: [], n: [], c: [], i: []})
    const {p, n, c, i} = parts.get(material)
    const base = p.length / 3
    const {position, normal} = geometry.attributes
    p.push(...position.array)
    n.push(...normal.array)
    tint.set(color)
    for (let k = 0; k < position.count; k++) c.push(tint.r, tint.g, tint.b)
    if (geometry.index) {
      for (const index of geometry.index.array) i.push(base + index)
    } else {
      for (let k = 0; k < position.count; k++) i.push(base + k)
    }
    geometry.dispose()
  }
  function geometry(p, i) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.setIndex(i)
    g.computeVertexNormals()
    return g
  }
  function piece(parent, m, c, g, x, y, z, rx = 0, ry = 0, rz = 0) {
    g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
    add(parent, m, c, g)
  }
  function oval(parent, m, c, x, y, z, a, b, d, ...angles) {
    const g = new T.SphereGeometry(1, 14, 10).scale(a, b, d)
    piece(parent, m, c, g, x, y, z, ...angles)
  }
  function stone(parent, m, c, x, y, z, a, b, d, ...angles) {
    const g = new T.OctahedronGeometry().scale(a, b, d)
    piece(parent, m, c, g, x, y, z, ...angles)
  }
  function box(parent, m, c, x, y, z, a, b, d, ...angles) {
    piece(parent, m, c, new T.BoxGeometry(a, b, d), x, y, z, ...angles)
  }
  // Cross sections are [height, half-width, half-depth, z, x]. The optional
  // shaping function cuts the neckline, open front, folds and hem into the mesh.
  function shell(parent, m, c, rings, shape, segments = 24, arc = 0) {
    const p = [], i = []
    const stride = segments + (arc ? 1 : 0)
    rings.forEach(([y, w, d = w, z = 0, x = 0], row) => {
      for (let j = 0; j < stride; j++) {
        const u = j / segments
        const a = arc + (tau - arc * 2) * u
        const v = V(x + w * sin(a), y, z + d * cos(a))
        if (shape) shape(v, a, row, u)
        p.push(v.x, v.y, v.z)
        if (row && j < segments) {
          const a0 = (row - 1) * stride + j
          const a1 = (row - 1) * stride + (j + 1) % stride
          i.push(a0, a1, a0 + stride, a1, a1 + stride, a0 + stride)
        }
      }
    })
    add(parent, m, c, geometry(p, i))
  }
  // A tapered sweep, used for filigree, claws and ringed horns.
  function sweep(parent, m, c, path, radius = .005, steps = 8) {
    const p = [], i = []
    const points = path.map(([x, y, z]) => V(x, y, z))
    let b = V(0, 0, 1)
    points.forEach((pt, row) => {
      const dir = points[min(row + 1, points.length - 1)].clone()
        .sub(points[max(row - 1, 0)]).normalize()
      const r = path[row][3] ?? radius
      if (Math.abs(dir.dot(b)) > .985) b = V(1, 0, 0)
      const a = V().crossVectors(dir, b).normalize()
      b = V().crossVectors(a, dir).normalize()
      for (let j = 0; j < steps; j++) {
        const t = j / steps * tau
        const q = pt.clone().addScaledVector(a, r * sin(t)).addScaledVector(b, r * cos(t))
        p.push(q.x, q.y, q.z)
        if (row) {
          const lo = (row - 1) * steps, cur = lo + j, next = lo + (j + 1) % steps
          i.push(cur, next, cur + steps, next, next + steps, cur + steps)
        }
      }
    })
    add(parent, m, c, geometry(p, i))
  }
  // Convex raised metalwork with a sharp central ridge.
  function plate(parent, m, c, outline, apex) {
    const g = new T.BufferGeometry()
    const p = []
    outline.forEach((v, i) => p.push(...v, ...outline[(i + 1) % outline.length], ...apex))
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    g.computeVertexNormals()
    add(parent, m, c, g)
  }

  // Waistcoat, skirt lining, lapels and upturned collar.
  shell(coat, velvet, wine, [[-.105,.12,.09],[-.055,.174,.119],[.058,.166,.116],[.105,.12,.09]])
  const shirt = [[.041,.168,.124],[.115,.153,.117],[.22,.149,.116],[.34,.171,.124],
    [.449,.203,.136],[.544,.209,.12],[.593,.138,.09],[.601,.07,.067]]
  shell(coat, velvet, ivory, shirt, (v,a,j) => {
    v.y -= (j === 0 ? .046 : j > 5 ? .073 : 0) * Math.min(1, Math.abs(sin(a)) * 2)
  })
  shell(coat, velvet, plum, shirt.map(([y,w,d]) => [y,w+.014,d+.01]), (v,a,j) => {
    v.y -= (j > 5 ? .056 : 0) * Math.abs(sin(a))
    v.z += .004 * cos(a * 14 + j * .38)
  }, 40, .51)
  shell(coat, velvet, 0xa76a55, [[.518,.066,.066],[.658,.07,.07],[.71,.078,.075]])
  shell(coat, velvet, deep, [[.511,.161,.112],[.571,.148,.128],[.658,.194,.163]], (v,a,j) => {
    v.y += .047 * j * .5 * (1 - cos(a))
    v.z -= .052
  }, 24, .84)
  const collarRim = Array.from({length:25}, (_,i) => {
    const a = .84 + (tau - 1.68) * i / 24
    return [.194 * sin(a), .658 + .047 * (1 - cos(a)), .163 * cos(a) - .052]
  })
  sweep(coat, metal, gold, collarRim, .005)
  for (const side of sides) {
    const s = side
    sweep(coat, metal, gold, [[s*.093,.552,.038,.003],[s*.11,.578,.033,.006],
      [s*.144,.674,.057,.005]])
    const lapel = shirt.map(([y,w,d],i) =>
      [s * (w+.014) * sin(.51), y - (i>5 ? .028 : 0), (d+.018) * cos(.51)])
    sweep(coat, metal, gold, lapel, .007)
    sweep(coat, metal, bronze, lapel.map(([x,y,z]) => [x+s*.017,y,z-.009]), .006)
    for (let j = 2; j < 6; j++) {
      const [x,y,z] = lapel[j]
      stone(coat, metal, gold, x + s*.011, y-.025, z-.002, .013,.024,.009, 0,0,-.39*s)
      stone(coat, metal, pearl, x, y-.025, z+.005, .006,.008,.005)
      sweep(coat,metal,gold,[[x+s*.005,y-.054,z+.003,.004],[x+s*.026,y-.038,z-.008,.004],
        [x+s*.031,y-.016,z-.012,.005],[x+s*.026,y-.008,z-.009,.002],
        [x+s*.019,y-.011,z-.007,.001]],.004,6)
    }
    plate(coat, velvet, 0xfff7ff, [[0,.521,.116],[s*.076,.616,.058],[s*.104,.56,.098],[s*.047,.465,.144]], [s*.056,.546,.135])
    // The two overlapping shoulder capes retain a sculpted silhouette from behind.
    for (let layer = 0; layer < 2; layer++) {
      const r = layer ? .136 : .175
      const h = layer ? .574 : .5
      const fabric = (v,a,j) => {
        v.y -= .095 * s * sin(a) * (1 - .19*j)
        v.z += .019*cos(4*a) * (1-j/4)
        v.x += s * (.229 - j*.011)
      }
      shell(coat, velvet, layer ? plum : deep, [[h-.039,r,.169],[h,r*.94,.157],
        [h+.046,r*.74,.129],[h+.068,r*.49,.084],[h+.08,.002,.002]], fabric)
      shell(coat, metal, layer ? 0x9c50ca : 0x67358a, [[h-.04,r+.002,.171],[h-.032,r+.001,.171]],
        (v,a) => fabric(v,a,0))
    }
    stone(coat, metal, bronze, s*.195,.542,.149,.036,.044,.019,0,s*.21,-s*.12)
    stone(coat, metal, gold, s*.195,.542,.155,.027,.034,.02)
    stone(coat, metal, ruby, s*.195,.542,.167,.017,.024,.014)
    // Chain links between the garnet clasps and the neckline.
    for (let j=0;j<=9;j++) {
      const u=j/9
      piece(coat,metal,gold,new T.TorusGeometry(.008,.0025,4,7),
        s*(.084+.111*u),.532+.01*u-.034*sin(u*PI),.137+.012*u+.012*sin(u*PI),0,(j%2)*1.18,0)
    }
  }
  for (let j=0; j<6; j++) {
    const y=.122+j*.073, z=.12 + .02 * (y-.12)/.37
    stone(coat,metal,gold,0,y,z,.012,.014,.011)
  }
  for (const [y,w,d] of [[.016,.184,.139],[.247,.174,.146]]) {
    shell(coat, metal, leather, [[y-.024,w,d],[y+.024,w,d]], (v,a) => {
      if (y<.1) v.y -= .024*sin(a)
    })
    box(coat,metal,gold,0,y,d,.073,.057,.014)
    box(coat,metal,ink,0,y,d+.009,.059,.043,.009)
    stone(coat,metal,bronze,0,y,d+.017,.021,.02,.009)
  }

  // Exposed chin and nose below the swept V of the visor.
  head.position.set(0,.654,.009)
  shell(head, velvet, 0xad7159, [[-.03,.03,.044,.047],[-.01,.061,.063,.04],
    [.029,.09,.085,.027],[.086,.111,.105,.014],[.151,.102,.086],[.219,.058,.044]])
  shell(head, velvet, 0x553440, [[-.031,.032,.043,.046],[-.02,.051,.056,.043],[-.009,.064,.065,.041]])
  sweep(head, velvet, 0x542629, [[-.039,.017,.106,.001],[0,.014,.116,.004],[.039,.017,.106,.001]])
  stone(head,velvet,0xc48668,0,.043,.115,.018,.026,.014)
  shell(head, metal, ink, [[.017,.098,.094],[.071,.132,.127],[.157,.137,.139],
    [.244,.129,.124],[.305,.08,.09],[.339,.008,.013]], (v,a,j) => {
    if (j<2 && cos(a)>0) v.y += (.069-.024*j)*cos(a)
  }, 32)
  for (const s of sides) {
    const sym = arr => arr.map(([x,...rest]) => [x*s,...rest])
    // Winged temples, sword-like brow, eyelids and glowing inner lenses.
    for (let j=0; j<3; j++) {
      const h=.035 + .046*j
      plate(head,metal,j===1?steel:ink,sym([[.099,h,.049],[.17,h+.057,.024],
        [.185+j*.02,h+.117,-.049],[.106,h+.088,-.086]]),[s*.15,h+.067,.062])
    }
    oval(head,metal,0x0c0717,s*.063,.101,.099,.074,.066,.044,0,s*.35,s*.24)
    const eye = (c,w,h,z) => oval(head,light,c,s*.061,.103,z,w,h,.012,0,s*.35,s*.34)
    eye(0x9320ff,.04,.024,.137)
    eye(0xe472ff,.031,.015,.142)
    eye(0xffecff,.009,.013,.147)
    const rim = sym([[.012,.106,.156],[.036,.067,.148],[.072,.05,.121],
      [.116,.079,.091],[.141,.141,.058]])
    sweep(head,metal,steel,rim,.011)
    sweep(head,metal,edge,rim.map(([x,y,z])=>[x,y-.004,z+.01]),.0027)
    plate(head,metal,ink,sym([[.012,.08,.148],[.056,.01,.109],[.118,.047,.07],
      [.135,.112,.068],[.069,.054,.131]]),[s*.063,.039,.132])
    plate(head,metal,steel,sym([[0,.095,.161],[.137,.15,.079],
      [.142,.233,.051],[.043,.295,.108],[0,.272,.137]]),[s*.061,.177,.149])
    sweep(head,metal,edge,sym([[0,.105,.164,.008],[.07,.14,.143,.008],[.141,.166,.085,.002]]))
    sweep(head,metal,ink,sym([[.012,.227,.151,.008],[.038,.311,.09,.013],[.047,.327,.028,.01],[.062,.29,-.075,.003]]))
    // A spiralling purple horn with dark articulated bands and a glint at its edge.
    const horn = sym([[.103,.204,-.006,.046],[.148,.234,-.01,.048],
      [.173,.283,-.019,.04],[.176,.348,-.022,.032],[.164,.414,-.016,.022],
      [.138,.462,.005,.012],[.108,.5,.028,.0004]])
    sweep(head,metal,0x74219b,horn,.04,12)
    for (let j=1;j<=4;j++) {
      const [x,y,z,r] = horn[j], a = horn[j-1], b = horn[j+1]
      const band = f => [x+f*(b[0]-a[0]),y+f*(b[1]-a[1]),z+f*(b[2]-a[2]),r*1.07]
      sweep(head,metal,ink,[band(-.043),band(.043)],.01,12)
    }
    sweep(head,metal,0xce65fb,horn.map(([x,y,z,r]) => [x-s*.26*r,y,z+.951*r,.114*r]))
    sweep(head,metal,gold,sym([[0,.153,.172,.012],[.048,.205,.156,.011],[.1,.277,.087,.001]]))
  }
  stone(head,metal,steel,0,.101,.153,.018,.061,.023)
  stone(head,metal,ink,0,.26,.123,.056,.118,.037,-.4)
  stone(head,metal,gold,0,.256,.163,.031,.054,.014,-.34)
  stone(head,metal,bronze,0,.256,.169,.022,.041,.013,-.34)
  stone(head,light,0xff9a30,0,.256,.175,.013,.025,.01,-.34)

  // Black lacquer, brass ferrules and a crown of garnet teeth.
  shell(rod,metal,steel,[[0,.001],[.097,.025],[.17,.016],[.398,.018],
    [.462,.029],[.54,.016],[1.341,.016],[1.399,.031],[1.543,.029],[1.664,.02]],null,12)
  for (const s of sides) {
    sweep(rod,metal,garnet,[[s*.011,.14,.011],[s*.011,1.411,.011]],.005)
  }
  for (const y of [.102,.152,.307,.351,.599,.635,.826,1.192,1.239,1.284,1.333,1.373,1.563]) {
    const r = y>1.26 ? .032 : .024
    shell(rod,metal,gold,[[y-.017,r*.66],[y-.003,r],[y+.004,r*1.06],[y+.011,r*.71]],null,12)
  }
  function rubySetting(y,r) {
    stone(rod,metal,ink,0,y,0,r*1.29,r*1.94,r*.69)
    for (const s of sides) {
      for (const d of sides) {
        stone(rod,metal,steel,s*.773*r,y+d*.731*r,0,.318*r,.882*r,.323*r,0,0,-d*s*.55)
      }
      piece(rod,metal,gold,new T.TorusGeometry(r*.84,r*.105,6,18),0,y,s*.41*r)
      piece(rod,metal,ruby,new T.DodecahedronGeometry(r*.79),0,y,s*r*.44)
      oval(rod,light,0xe4154e,0,y,s*r*1.02,r*.48,r*.48,r*.208)
      oval(rod,light,0xffb28f,-.13*r,y+.125*r,s*r*1.2,r*.193,r*.193,r*.11)
    }
  }
  rubySetting(.472,.061)
  rubySetting(1.478,.067)
  const hook = [
    [0,1.527,0,.025],[-.018,1.606,0,.048],[-.079,1.683,0,.034],
    [-.151,1.744,0,.043],[-.174,1.832,0,.06],[-.151,1.93,0,.042],
    [-.128,2.029,0,.049],[-.08,2.075,0,.059],[.007,2.104,0,.058],
    [.09,2.075,0,.046],[.144,2.012,0,.043],[.159,1.947,0,.035],
    [.133,1.889,0,.019],[.084,1.849,0,.0005]
  ]
  sweep(rod,metal,garnet,hook,.03,7)
  sweep(rod,metal,ruby,hook.map(([x,y,z,r])=>[x,y,z+r*.78,r*.33]),.01,5)
  for (const [i,x,y] of [[1,.102,1.684],[2,-.177,1.605],[3,-.017,1.736],[4,-.272,1.942],
      [4,-.196,1.697],[5,-.024,1.893],[6,-.174,2.145],[7,-.027,1.949],
      [8,.011,2.187],[8,.046,1.972],[9,.172,2.136],[10,.092,1.916],[11,.229,2.042]]) {
    const [a,b,,r] = hook[i]
    const tooth = [[a,b,0,r*.8],[mix(a,x,.48),mix(b,y,.32),.001,r*.54],[x,y,.003,.0002]]
    sweep(rod,metal,ruby,tooth,.02,5)
    stone(rod,metal,0xfb2e60,a,b,.027,r*.84,r*.93,r*.66,0,0,.37*i)
  }
  for (let i=1; i<hook.length-1; i++) {
    const [x,y,,r]=hook[i], [nx,ny,,nr]=hook[i+1]
    const axis=Math.atan2(ny-y,nx-x)
    const p=[x,y,r*1.27], q=[nx,ny,nr*1.27]
    const width=(r+nr)*.38
    for (const s of sides) {
      const shoulder=[(x+nx)/2-s*width*sin(axis),(y+ny)/2+s*width*cos(axis),width*.61]
      plate(rod,metal,(s+i)%2?0xaf0d48:0xe52263,[p,q,shoulder],
        [(x+nx)/2-s*width*.49*sin(axis),(y+ny)/2+s*width*.49*cos(axis),width*1.63])
      sweep(rod,metal,0xff6383,[p,shoulder,q],.00165,5)
    }
  }
  stone(rod,metal,ruby,-.172,1.836,.015,.061,.073,.059,0,0,.01)
  stone(rod,light,0xff355e,-.172,1.836,.064,.032,.041,.019)
  stone(rod,light,0xffc89a,-.177,1.849,.079,.009,.015,.006)

  // Each limb uses two independently aimed sections and a planted end joint.
  const limbs = sides.map(s => {
    const leg = joint('Breeches',group), shin = joint('Gaiter',group), foot = joint('Boot',group)
    const arm = joint('Sleeve',group), fore = joint('Gauntlet',group), hand = joint('Grip',group)
    const crease = (v,a,j) => {
      const k = .003 * sin(a*5 + j*1.6)
      v.x += k * sin(a)
      v.z += k * cos(a)
      v.y += .006 * cos(a*2+j)
    }
    shell(leg,velvet,wine,[[-.448,.073,.074],[-.418,.081,.081],[-.389,.077,.079],
      [-.37,.082,.081],[-.294,.084,.086],[-.211,.09,.09],[-.158,.097,.096],
      [-.087,.102,.106],[-.042,.101,.105],[.009,.086,.087],[.048,.041,.045]],crease)
    oval(leg,velvet,0x900f2e,0,-.44,0,.078,.088,.08)
    sweep(leg,velvet,0x590e26,[[s*.096,-.038,0],[s*.096,-.139,0],
      [s*.086,-.25,0],[s*.079,-.373,0],[s*.068,-.429,0]],.004)
    if (s>0) {
      for (const y of [-.231,-.169]) {
        const w=.114 + y*.078
        shell(leg,metal,leather,[[y-.016,w,w],[y+.016,w,w]],(v,a)=>{v.y+=.019*sin(a)})
        box(leg,metal,edge,.029,y+.005,w-.005,.047,.036,.013,0,.3)
        box(leg,metal,ink,.029,y+.005,w+.001,.034,.023,.009,0,.3)
      }
    }
    shell(shin,velvet,wine,[[-.404,.044,.049],[-.36,.054,.055],[-.321,.051,.054],
      [-.299,.059,.061],[-.278,.056,.056],[-.248,.066,.075,-.005],[-.162,.073,.082,-.013],
      [-.098,.071,.08,-.011],[-.054,.068,.067],[-.024,.074,.07],[.005,.069,.069]],crease)
    shell(shin,metal,leather,[[-.454,.07,.071],[-.407,.078,.074],[-.36,.066,.065],
      [-.334,.069,.072],[-.29,.069,.069],[-.26,.065,.068],[-.245,.067,.068]])
    shell(shin,metal,steel,[[-.283,.071,.074],[-.251,.072,.074]],(v,a)=>{v.y+=.013*s*sin(a)})
    box(shin,metal,edge,s*.032,-.265,.067,.048,.04,.016,0,s*.42,.19*s)
    box(shin,metal,ink,s*.032,-.264,.076,.029,.026,.01,0,s*.42,.19*s)
    stone(shin,metal,steel,0,-.375,.065,.063,.079,.022)
    stone(shin,metal,edge,0,-.369,.082,.014,.043,.007)
    // A flattened sole with heel, raised vamp and articulated toe cap.
    shell(foot,metal,ink,[[-.095,.001,.001,.052],[-.095,.078,.145,.055],
      [-.073,.08,.147,.055],[-.066,.077,.143,.055]])
    shell(foot,metal,leather,[[-.071,.077,.144,.055],[-.043,.079,.143,.055],
      [-.018,.077,.132,.049],[.003,.071,.115,.035],[.03,.066,.088,.013],
      [.069,.063,.063,0],[.079,.015,.016,0]])
    for (let j=0;j<3;j++) {
      const z=.073+.034*j, y=.034-j*.021
      sweep(foot,metal,steel,[[-.067,y-.064,z-.019],[-.051,y-.014,z-.003],[0,y,z],
        [.051,y-.014,z-.003],[.067,y-.064,z-.019]],.007)
    }

    shell(arm,velvet,plum,[[-.324,.069,.071],[-.302,.079,.078],[-.277,.071,.072],
      [-.244,.077,.074],[-.213,.071,.074],[-.144,.083,.084],[-.079,.09,.088],
      [.002,.084,.082],[.059,.058,.058],[.074,.012,.012]],crease)
    oval(arm,velvet,deep,0,-.317,0,.075,.074,.074)
    shell(fore,velvet,plum,[[-.302,.069,.067],[-.272,.071,.065],[-.222,.063,.061],
      [-.178,.075,.067],[-.147,.071,.072],[-.094,.074,.079],[-.068,.081,.078],
      [-.036,.072,.074],[.009,.064,.065]],crease)
    shell(fore,metal,deep,[[-.29,.073,.072],[-.261,.077,.072],[-.159,.086,.083]],(v,a,j)=>{
      v.y+=.028*cos(a)*j*.5
    })
    shell(fore,metal,gold,[[-.287,.074,.074],[-.275,.077,.074]])
    shell(fore,metal,bronze,[[-.168,.087,.084],[-.157,.087,.084]],(v,a)=>{v.y+=.028*cos(a)})
    shell(fore,velvet,ivory,[[-.318,.062,.062],[-.281,.058,.061]])
    oval(hand,metal,leather,s*.025,0,-.017,.046,.067,.052)
    for (let j=0;j<4;j++) {
      const y=.036-.024*j
      sweep(hand,metal,0x443043,[[s*.056,y,-.008,.019],[s*.036,y,.03,.017],
        [s*.007,y,.038,.015],[-s*.023,y,.031,.014],[-s*.036,y,.005,.01]],.015)
      oval(hand,metal,0x6a4052,s*.028,y,.034,.014,.012,.013)
    }
    sweep(hand,metal,leather,[[s*.039,.031,-.034,.022],[-s*.029,.047,-.019,.022],
      [-s*.04,.028,.012,.017],[-s*.034,.008,.021,.013]])
    return {s,leg,shin,foot,arm,fore,hand,hip:V(),shoulder:V()}
  })
  for (const [node, parts] of batches) {
    for (const [material, {p,n,c,i}] of parts) {
      const g = new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(p,3))
      g.setAttribute('color',new T.Float32BufferAttribute(c,3))
      g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
      g.setIndex(i)
      const mesh = new T.Mesh(g,material)
      mesh.castShadow = material !== light
      node.add(mesh)
    }
  }
  batches.clear()

  // Small depth-tested halos around the lenses and red stones. Vertex
  // falloff keeps them independent of textures and screen-space bloom.
  function halos(parent,color,spots) {
    const p=[], c=[], indices=[]
    const segments=20
    for (const [x,y,z,w,h,yaw] of spots) {
      const start=p.length/3
      for (let j=0;j<=5;j++) {
        const r=j/5
        tint.set(color).multiplyScalar((1-r)**2)
        for (let k=0;k<segments;k++) {
          const t=tau*k/segments, dx=w*r*cos(t)
          p.push(x+dx*cos(yaw),y+h*r*sin(t),z-dx*sin(yaw))
          c.push(tint.r,tint.g,tint.b)
          if (j) {
            const low=start+(j-1)*segments
            const a=low+k,b=low+(k+1)%segments
            indices.push(a,b,a+segments,b,b+segments,a+segments)
          }
        }
      }
    }
    const g=geometry(p,indices)
    g.setAttribute('color',new T.Float32BufferAttribute(c,3))
    const m=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
      side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false})
    m.forceSinglePass=true
    const glow=new T.Mesh(g,m)
    parent.add(glow)
    return m
  }
  const eyes = halos(head,0xc23aff,sides.map(s=>[s*.061,.103,.158,.077,.062,s*.35]))
  const gems = halos(rod,0xff1b4b,[[0,.472,.085,.106,.106,0],
    [0,1.478,.094,.113,.113,0],[-.172,1.836,.088,.069,.084,0]])

  // Two open cloth sheets. The first ring follows the body, the last ring
  // trails the gait. Denser columns on both sides form the woven borders.
  function fabric(cape) {
    const cols = 44, rows = 22, stride = cols+1
    const colors = [], indices = [], samples = []
    for (let j=0;j<=rows;j++) {
      const t = j===rows ? 1 : .987*j/(rows-1)
      for (let i=0;i<=cols;i++) {
        const u = i===0 ? 0 : i===cols ? 1 : .004+.992*(i-1)/(cols-2)
        const k = j*stride+i
        const rim = i===0 || i===cols || j===rows
        const fold = sin(u*tau*7+.49*t) + .27 * cos(u*tau*14-2.2*t)
        const shade = .75+.2*fold+.115*sin(11*u+.45*t)
        tint.set(rim ? (cape ? 0x975bc9 : gold) : (cape ? 0x431769 : plum))
          .multiplyScalar(rim ? 1.25 : shade)
        colors.push(tint.r,tint.g,tint.b)
        samples.push({u,t,fold})
        if (j && i) indices.push(k-stride-1,k-stride,k-1,k-stride,k,k-1)
      }
    }
    const g = new T.BufferGeometry()
    const a = new T.BufferAttribute(new Float32Array(samples.length*3),3)
    a.setUsage(T.DynamicDrawUsage)
    g.setAttribute('position',a)
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setIndex(indices)
    const sheet = new T.Mesh(g,velvet)
    sheet.name = cape ? 'Wind cape' : 'Coattails'
    sheet.frustumCulled = false
    sheet.castShadow = true
    group.add(sheet)
    const point = V()
    return (time,walk,kneel,stridePhase) => {
      for (let i=0;i<samples.length;i++) {
        const {u,t,fold} = samples[i]
        const forward = max(0,(u<.5 ? 1 : -1)*sin(stridePhase)*walk)
        const opening = .38*forward + .84*kneel + .055
        const a0 = cape ? 1.11 + .43*t : .5+.39*t+opening*min(t*5,1)
        const angle = a0 + (tau-2*a0)*u
        const wind = sin(2.43*time-5*t+u*6.7)
        const billow = sin(3.94*time-6.1*t+u*10.1)
        const trail = sin(stridePhase-3.4*t)*walk
        const ease = t*t*(3-2*t)
        const foldSize = (cape ? .016 : .004) + t*.041
        const waist = cape ? 0 : sin(PI*min(1,t*2.53))**.66
        const rx = (cape ? .241+.47*t : .186+.31*t+.052*waist) + foldSize*fold
        const rz = (cape ? .105+.32*t : .146+.174*t+.026*waist) + foldSize*fold
        // The same right-to-left crosswind that carries the familiar's tail.
        // Pin the collar and let the weighted hem lag behind the leading fold.
        const gust = (.48+.15*sin(1.38*time-4.8*t)+.075*billow)*ease
        const drift = gust*(cape ? .58+.42*u : .24)
        const x = rx*sin(angle) + ease*(wind*.068 + .031*trail) - drift
        const z = rz*cos(angle) - (cape ? .049 + .36*t : .015*t)
          - t*t*(walk*(cape ? .29 : .16)+.31*kneel) + ease*(.063*billow+.029*trail)
          + waist*.041*forward
        const y = cape ? .585 : .054
        point.set(x,y,z).applyQuaternion(coat.quaternion).add(coat.position)
        const floorY = .092 + .051*sin(5*u*PI+.7) + .024*fold
          + (cape ? .132 + .045*billow + .063*cos(6*PI*u) : 0) + .067*walk
        // Let the train pool behind the back knee without piercing the ground.
        const drop = t * (1-.18*kneel*(1-t))
        const height = mix(point.y,floorY,drop) + drift*(cape ? .33+.19*sin(5*t-time*2.2+u*3.) : .07)
        a.setXYZ(i,point.x,max(.018,height),mix(point.z,z+coat.position.z,t))
      }
      a.needsUpdate = true
      g.computeVertexNormals()
    }
  }
  const cape = fabric(true)
  const skirt = fabric(false)

  // Two-bone inverse kinematics with the bend direction fixed in character
  // space. Neither foot needs a simulated floor or frame-to-frame state.
  const down = V(0,-1,0), along = V(), bend = V(), mid = V(), aim = V()
  function poseBone(bone,start,end,length) {
    aim.subVectors(end,start)
    bone.position.copy(start)
    bone.scale.y = aim.length()/length
    bone.quaternion.setFromUnitVectors(down,aim.normalize())
  }
  function solve(upper,lower,root,end,l1,l2,px,py,pz) {
    along.subVectors(end,root)
    const d = max(.0001,along.length())
    along.multiplyScalar(1/d)
    const a = (d*d+l1*l1-l2*l2)/(2*d)
    const b = sqrt(max(0,l1*l1-a*a))
    bend.set(px,py,pz)
    bend.addScaledVector(along,-bend.dot(along)).normalize()
    mid.copy(root).addScaledVector(along,a).addScaledVector(bend,b)
    poseBone(upper,root,mid,l1)
    poseBone(lower,mid,end,l2)
  }

  function update(time,walk=0,lift=0,kneel=0) {
    const phase = time * PI * 1.65
    const gait = walk*(1-kneel)
    const twist = sin(phase)*gait
    const weight = cos(phase)*gait
    const breath = sin(time*2.13)*.006
    const push = lift*(1-kneel)
    eyes.opacity = .56+lift*.19+.086*sin(time*3)
    gems.opacity = .38+.33*lift+.076*sin(time*4.3)
    const bounce = .016*cos(phase*2)*gait
    // Set the leading boot down before the thrust. The bent back leg then
    // carries the body down while both hands stay locked to the crozier.
    const advance = max(0,min(1,(lift-.33)/.67))
    const stride = advance*advance*(3-2*advance)
    const plant = stride*(1-kneel)
    const height = mix(.947+bounce,.513,kneel)-.034*plant
    const hipZ = -.057*kneel+.04*plant
    const hipX = .025*weight
    coat.position.set(hipX,height+breath,hipZ)
    coat.rotation.set(.024+.038*gait-.072*push+.224*kneel+breath,
      -.153*twist,.027*weight)
    // Square the visor to the lens as the shoulders settle over the planted knee.
    head.rotation.set(.018+breath*1.7+.034*walk*cos(2*phase-.21)-.106*push-.207*kneel,
      .118*twist+.019*sin(time*1.32)*(1-lift),-.024*weight)

    // The ferrule is the local origin, so the final strike remains at a
    // single world-space point throughout the breathing loop.
    rod.rotation.set(mix(.074+.055*twist,.011,lift)-.011*kneel,
      .071*(1-lift),mix(.161+.018*weight,.051,lift)-.051*kneel)
    rod.position.set(mix(-.247,-.14,lift),
      mix(.092+bounce+.028*twist,.506,lift)*(1-kneel),
      mix(.143+.099*twist,.423,lift)+.057*kneel)
    for (const {s,leg,shin,foot,arm,fore,hand,hip,shoulder} of limbs) {
      const right = s===-1
      hip.set(hipX+s*.101,height,hipZ+s*.027*twist)
      const swing = max(0,cos(phase)*s)*gait
      // Keep the planted part of the stride close to linear in world space.
      const step = s*Math.asin(.985*sin(phase))/Math.asin(.985)*gait
      const stepUp = (right ? 0 : sin(PI*stride))*(1-kneel)
      const pitch = mix(-.25*swing*step+.084*swing,right ? 1.148 : 0,kneel)-.142*stepUp
      const ankleY = .095*cos(pitch)+(pitch>0 ? .2 : -.09)*sin(pitch)
      foot.position.set(mix(s*.134,s*(right ? .14 : .173),kneel),
        ankleY+.071*swing*swing+.065*stepUp+.036*sin(PI*kneel)*(right?1:0),
        mix(.224*step+(right ? -.029 : .029+.315*stride),right ? -.378 : .344,kneel))
      foot.rotation.set(pitch,s*mix(.119,right ? .03 : .18,kneel),0,'YXZ')
      solve(leg,shin,hip,foot.position,.439,.443,s*(.077-(right ? .047 : 0)*kneel),0,1)

      shoulder.set(s*.236,.526,0).applyQuaternion(coat.quaternion).add(coat.position)
      hand.position.set(0,right ? 1.076 : .93,0).applyQuaternion(rod.quaternion).add(rod.position)
      hand.quaternion.copy(rod.quaternion)
      if (!right) {
        // The second hand first clears the lapel, then closes on the shaft.
        const reach = min(1,lift*1.19)
        const arc = sin(PI*reach)
        hand.position.set(mix(.342+.01*weight,hand.position.x,reach)+arc*.051,
          mix(.957+bounce+.029*twist,hand.position.y,reach)+arc*.16,
          mix(.142-.154*twist,hand.position.z,reach)+arc*.189)
        hand.rotateX((1-reach)*.52)
        hand.rotateY((1-reach)*.63)
      }
      solve(arm,fore,shoulder,hand.position,.319,.352,
        s*(.39+lift*.36),-.8,-.768+.38*lift)
    }
    cape(time,gait,kneel,phase)
    skirt(time,gait,kneel,phase)
  }
  update(0)
  return {group,update,tip}
}
