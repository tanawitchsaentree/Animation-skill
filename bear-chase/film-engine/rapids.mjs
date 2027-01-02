import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'

// In scene coordinates the river runs toward positive Z. The collision stage is authored separately.
const centerAt = z => .45 * Math.sin(z * .16) + 1.24 * Math.sin(z * .057) -
  5.3 * T.MathUtils.smoothstep(-z, 5, 22) - 12.4 * T.MathUtils.smoothstep(-z, 21, 48)
const widthAt = z => 3.55 + .26 * Math.sin(z * .29)
const dropAt = x => .75 + .38 * Math.sin(x * .82) + .20 * Math.cos(x * 2.1)
const levelAt = (x, z) => .075 - .67 / (1 + Math.exp(-(z - dropAt(x)) * 4.5)) - z * .009
const bankWidth=24
const bankHeight = (x, z, u, side) => levelAt(x, z) - .24 + (1 - Math.exp(-u * 13)) *
  (.88+u*3.64+.33*Math.sin(z*.44+side)+.15*Math.sin(x*1.21+z*.61)+
    .14*Math.sin(x*2.7+z*.89)*Math.cos(z*1.8-x*.21)+
    T.MathUtils.smoothstep(-z,17,42)*u*5.1)

function rng(seed) {
  let n = seed >>> 0
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return n / 4294967296
  }
}

export const noise = /* glsl */ `
  float sq(float x) { return x*x; }
  float hash(vec2 p) {
    return fract(sin(dot(p,vec2(127.1,311.7))) * 43758.5453);
  }
  float n2(vec2 p) {
    vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
  }
  float fbm(vec2 p) {
    return n2(p)*.56+n2(p*2.04+7.3)*.29+n2(p*4.19+3.1)*.15;
  }
`

function water(scene, config, time, optics) {
  const geometry = new T.PlaneGeometry(1, 1, 118, 420)
  const points = geometry.attributes.position
  for (let i = 0; i < points.count; i++) {
    const z = points.getY(i) * 99 - 25
    const x = centerAt(z) + points.getX(i) * 2 * (widthAt(z) + .18)
    points.setXYZ(i, x, levelAt(x, z), z)
  }
  const indices = geometry.index.array
  for (let i = 0; i < indices.length; i += 3) [indices[i+1],indices[i+2]] = [indices[i+2],indices[i+1]]
  geometry.computeVertexNormals()

  const rocks = config.rocks.map(([x, , z, radius]) => new T.Vector3(x, z, radius))
  const material = new T.MeshStandardMaterial({color: 0xffffff, roughness: .16, metalness: 0})
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      clock: time, speed: {value: config.speed}, rocks: {value: rocks}, ...optics
    })
    shader.vertexShader = `
      uniform float clock, speed;
      varying vec3 riverPoint;
      float fall(float x) { return .75+.38*sin(x*.82)+.20*cos(x*2.1); }
      float swell(vec2 p) {
        float t=clock*speed;
        float offset=(p.y-fall(p.x)-.75)*.76;
        float ledge=exp(-offset*offset);
        float crossWave=sin(p.x*2.75+p.y*.88)*sin(p.y*.48-p.x*1.69+.7);
        float standing=exp(-((p.y-2.18)*(p.y-2.18)*.78+p.x*p.x*.29));
        return sin(p.y*6.4-p.x*2.6-t*4.0+2.4*crossWave)*(.008+.041*ledge+.062*standing)
          + sin(p.y*10.3+p.x*6.1-t*6.1+1.47*cos(p.y*1.4-p.x*3.2))*(.008+.021*ledge)
          + sin(p.y*3.5+p.x*1.5-t*2.0+1.66*sin(p.x*1.2+p.y*.70))*(.012+.006*crossWave)
          + sin(p.y*17.0-p.x*8.0-t*11.0)*(.004+.013*ledge);
      }
    ` + shader.vertexShader
      .replace('#include <beginnormal_vertex>', `
        vec3 objectNormal = normal;
        vec2 p = position.xz;
        objectNormal.x -= (swell(p+vec2(.016,0))-swell(p-vec2(.016,0)))/.032;
        objectNormal.z -= (swell(p+vec2(0,.016))-swell(p-vec2(0,.016)))/.032;
      `)
      .replace('#include <begin_vertex>', `
        vec3 transformed = position;
        transformed.y += swell(position.xz);
        riverPoint = transformed;
      `)
    shader.fragmentShader = `
      uniform float clock, speed;
      uniform vec3 rocks[${rocks.length}];
      uniform sampler2D riverReflection, riverRefraction, riverDepth;
      uniform mat4 reflectionMatrix;
      uniform vec2 filmSize;
      uniform vec2 cameraPlanes;
      varying vec3 riverPoint;
      ${noise}
    ` + shader.fragmentShader
      .replace('#include <color_fragment>', `
        vec2 p=riverPoint.xz;
        float flow=clock*speed;
        float center=.45*sin(p.y*.16)+1.24*sin(p.y*.057)-5.3*smoothstep(5.0,22.0,-p.y)
          -12.4*smoothstep(21.0,48.0,-p.y);
        float edge=abs(p.x-center)/(3.55+.26*sin(p.y*.29));
        float fall=.75+.38*sin(p.x*.82)+.20*cos(p.x*2.1);
        vec2 q=vec2(p.x+(fbm(vec2(p.y*.9-flow*.45,p.x*.7))-.5)*.41,p.y-flow);
        float ledge=exp(-sq((p.y-fall-.28)*1.52));
        float wakes=0.0;
        for(int i=0;i<${rocks.length};i++){
          vec2 d=p-rocks[i].xy;
          float r=rocks[i].z;
          float fan=max(d.y,0.0);
          float rim=exp(-abs(length(d/vec2(1.0,1.17))-r)*9.0);
          float trail=exp(-abs(abs(d.x)-r*.58-fan*.20)*3.1-fan*.38)*step(0.0,d.y);
          wakes=max(wakes,max(rim*.72,trail*.82));
        }
        float wideCurrent=fbm(vec2(q.x*2.4,q.y*.68));
        float riffle=sin(p.y*12.0+p.x*3.9+wideCurrent*4.5-flow*7.6);
        float flowBands=fbm(vec2(q.x*7.0,q.y*1.7)+wideCurrent*2.2);
        float needle=fbm(vec2(q.x*19.0,q.y*5.6)+flowBands*2.7);
        float ripples=n2(q*vec2(22.0,12.0))+n2(q*vec2(47.0,23.0))*.4;
        float shore=smoothstep(.80,1.01,edge)*.31;
        float tongues=exp(-sq((p.x-.95+sin(p.y*.92)*.56)*1.09))*.75+
          exp(-sq((p.x+1.48+sin(p.y*1.4)*.45)*1.24))*.54;
        float downstream=exp(-sq((p.y-2.85)*.27))*(.22+tongues*.63+flowBands*.28);
        float disturbance=clamp(ledge*.96+wakes+shore+downstream,0.0,1.35);
        vec2 eddyPoint=p-vec2(-.67,2.35);
        float eddy=exp(-sq(length(eddyPoint*vec2(.85,.55))-1.03)*3.9);
        vec2 foamFlow=q+vec2(sin(eddyPoint.y*.86+clock*1.9),cos(eddyPoint.x*1.74-clock*1.7))*eddy*.57;
        float roll=sin(foamFlow.y*6.3+wideCurrent*8.5+p.x*2.05)*.5+.5;
        float raft=fbm(vec2(foamFlow.x*8.8,foamFlow.y*4.1)+wideCurrent*3.6);
        float foamRibbons=smoothstep(.57,.80,raft+disturbance*.29+roll*.20);
        float foamCells=smoothstep(.16,.41,abs(needle-.59)+ripples*.14);
        float foam=foamRibbons*mix(.52,1.0,foamCells)*smoothstep(.23,.91,disturbance);
        float whiteLedge=ledge*smoothstep(.37,.67,flowBands+roll*.36)*.82;
        float bubbleFlecks=smoothstep(.73,.93,n2(q*vec2(32.0,21.0)))*smoothstep(.42,.93,disturbance)*.36;
        float plunge=exp(-sq((p.x+.62+(p.y-2.3)*.19)*.80)-sq((p.y-2.37)*.61));
        float boiling=smoothstep(.36,.88,plunge*(.54+raft*.93+roll*.23));
        float churnedCells=exp(-abs(sin(6.0*length(eddyPoint*vec2(.75,.47))+needle*3.5-clock*2.9))*3.1)
          *plunge*.44;
        float opacity=clamp(max(max(foam*.69,whiteLedge*.85),boiling)+churnedCells+bubbleFlecks,0.0,1.0);
        diffuseColor.rgb=mix(vec3(.007,.037,.030),mix(vec3(.23,.36,.36),vec3(.86,.93,.86),foamCells),opacity);
      `)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.11,.62,opacity);')
      .replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        vec3 gradX=dFdx(-vViewPosition), gradY=dFdy(-vViewPosition);
        vec3 surfX=cross(gradY,normal), surfY=cross(normal,gradX);
        float determinant=dot(gradX,surfX);
        float micro=sin(q.y*34.0+q.x*13.0+flowBands*6.0)*.0016+needle*.0071+riffle*.0038;
        normal=normalize(abs(determinant)*normal-sign(determinant)*(dFdx(micro)*surfX+dFdy(micro)*surfY));
      `)
      .replace('#include <opaque_fragment>', `
        vec3 worldNormal=normalize(transpose(mat3(viewMatrix))*normal);
        vec3 ray=normalize(cameraPosition-riverPoint);
        float fresnel=.025+.975*pow(1.0-clamp(dot(ray,worldNormal),0.0,1.0),4.1);
        vec4 reflected=reflectionMatrix*vec4(p.x,.075,p.y,1.0);
        vec2 reflectUV=reflected.xy/reflected.w+worldNormal.xz*vec2(.065,.042);
        vec3 reflection=texture2D(riverReflection,clamp(reflectUV,.003,.997)).rgb;
        vec2 screenUV=gl_FragCoord.xy/filmSize;
        float screenBedDepth=texture2D(riverDepth,screenUV).r;
        float floorZ=cameraPlanes.x*cameraPlanes.y/
          (cameraPlanes.y-screenBedDepth*(cameraPlanes.y-cameraPlanes.x));
        float depth=clamp(floorZ-vViewPosition.z,.04,1.9);
        vec2 bentUV=clamp(screenUV+worldNormal.xz*.018*smoothstep(.05,.56,depth),.004,.996);
        float bentDepth=texture2D(riverDepth,bentUV).r;
        if(bentDepth<screenBedDepth-.00018)bentUV=screenUV;
        vec3 riverbed=texture2D(riverRefraction,bentUV).rgb;
        vec3 transmission=exp(-vec3(2.18,.96,.65)*depth);
        vec3 volume=mix(vec3(.008,.038,.034),vec3(.017,.076,.066),wideCurrent)
          +vec3(.026,.046,.039)*ledge;
        float caustic=pow(max(0.0,sin(q.x*12.9+sin(q.y*10.3)*1.8)*sin(q.y*15.1+sin(q.x*12.4))),4.0);
        vec3 body=riverbed*transmission*(.72+caustic*.32)+volume*(1.0-transmission);
        vec3 sheen=mix(body,reflection,(.082+fresnel*.77)*(1.0-ledge*.57));
        vec3 foamLighting=totalDiffuse*.75+mix(vec3(.093,.165,.182),vec3(.52,.63,.65),max(foamCells,boiling*.87));
        outgoingLight=mix(sheen+totalSpecular,foamLighting+totalSpecular*.19,opacity);
        #include <opaque_fragment>
      `)
  }
  material.customProgramCacheKey = () => 'rapids-' + rocks.length
  const mesh = new T.Mesh(geometry, material)
  mesh.receiveShadow = true
  scene.add(mesh)
  return mesh
}

function ground(scene, random) {
  const palette = [0x594d40, 0x313a21, 0x665440, 0x51682f].map(c => new T.Color(c))
  for (const side of [-1, 1]) {
    const g = new T.PlaneGeometry(1, 1, 57, 208)
    const p = g.attributes.position, colors = []
    for (let i = 0; i < p.count; i++) {
      const z = p.getY(i) * 106 - 25
      const u = p.getX(i) + .5
      const x = centerAt(z) + side * (widthAt(z) - .49 + u * bankWidth)
      const y = bankHeight(x, z, u, side) + random() * .16
      p.setXYZ(i, x, y, z)
      const mix = .56 + .20 * Math.sin(z * .71 + x * 1.63) + .24 * Math.sin(z * 1.91 - x * .13)
      const c = palette[u < .08 ? 0 : 1].clone().lerp(palette[2 + (mix > .64 ? 1 : 0)], random() * .56)
      c.multiplyScalar(.66 + random() * .46)
      colors.push(c.r, c.g, c.b)
    }
    if (side === 1) {
      const ix = g.index.array
      for (let i = 0; i < ix.length; i += 3) [ix[i+1],ix[i+2]] = [ix[i+2],ix[i+1]]
    }
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.computeVertexNormals()
    const bank = new T.Mesh(g, texturedTerrain('soil'))
    bank.receiveShadow = true
    scene.add(bank)
  }
}

function texturedTerrain(type) {
  const stone = type === 'stone'
  const material = new T.MeshStandardMaterial({vertexColors: true, roughness: .82})
  material.customProgramCacheKey = () => 'rapids-terrain-' + type
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 terrainPoint;\n' + shader.vertexShader
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec4 p=vec4(position,1.0);
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      terrainPoint=(modelMatrix*p).xyz;
    `)
    shader.fragmentShader = 'varying vec3 terrainPoint;\n' + noise + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        vec3 p=terrainPoint;
        vec2 rockUV=vec2(p.x*.87+p.z*.60,p.y*1.26+p.x*.27-p.z*.39);
        vec2 patchUV=p.xz*2.2+p.y*vec2(2.6,-1.9);
        float displace=fbm(rockUV*5.5);
        float layer=rockUV.y*(4.3+displace*.41)+fbm(rockUV*2.8)*1.43+n2(rockUV*20.0)*.13;
        float fracture=(1.0-smoothstep(.018,.13,abs(fract(layer)-.49)))
          *smoothstep(.29,.75,fbm(rockUV*5.7+patchUV*.28));
        float seam=rockUV.x*3.5-rockUV.y*.8+fbm(rockUV*3.09)*1.21;
        fracture=max(fracture,(1.0-smoothstep(.018,.10,abs(fract(seam)-.40)))
          *smoothstep(.37,.71,fbm(rockUV*5.1-8.7)));
        float grit=n2(patchUV*34.0);
        float pits=fbm(patchUV*11.2);
        float mossField=fbm(patchUV+vec2(pits,grit*.23))* .78+pits*.22;
        float moss=smoothstep(.46,.67,mossField);
        float shelf=.75+.38*sin(p.x*.82)+.20*cos(p.x*2.1);
        float surface=.075-.67/(1.0+exp(clamp(-(p.z-shelf)*4.5,-40.0,40.0)))-p.z*.009;
        float damp=1.0-smoothstep(.05,.58,p.y-surface+(pits-.44)*.25);
        float lichen=smoothstep(.53,.79,fbm(patchUV*3.2+pits*.9))*smoothstep(.12,.44,p.y-surface);
        float relief;
        ${stone ? `
          float bedrock=fbm(rockUV*2.6+vec2(pits*.17,displace*.47));
          vec3 mineral=mix(vec3(.058,.061,.053),vec3(.34,.310,.248),smoothstep(.30,.74,bedrock));
          mineral=mix(mineral,mix(vec3(.27,.29,.211),vec3(.40,.29,.107),grit),lichen*.82);
          vec3 growth=mix(vec3(.039,.076,.016),vec3(.184,.204,.041),grit*.48+pits*.30);
          float mineralVein=smoothstep(.90,.99,fract(layer))*smoothstep(.50,.77,displace)*.42;
          mineral+=mineralVein*vec3(.14,.125,.09);
          diffuseColor.rgb=mix(mineral*(1.0-.59*fracture),growth,moss*.83);
          diffuseColor.rgb*=mix(1.0,.57,damp);
          relief=(pits-.54)*.016-fracture*.013+grit*.0017+moss*pits*.011;
        ` : `
          float forestFloor=fbm(p.xz*.83+fbm(p.xz*4.3)*1.2);
          float needles=n2(p.xz*vec2(19.0,48.0)+p.x*7.3);
          float rockChips=smoothstep(.58,.81,grit)*smoothstep(.41,.72,n2(p.xz*7.7));
          vec3 soil=mix(vec3(.053,.026,.012),vec3(.156,.093,.047),pits);
          vec3 humus=mix(vec3(.026,.051,.016),vec3(.105,.138,.045),.5*pits+.5*grit);
          float leaf=smoothstep(.59,.78,needles)*smoothstep(.36,.65,pits);
          diffuseColor.rgb=mix(soil,humus,smoothstep(.40,.67,forestFloor));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.195,.133,.068),leaf*.66);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.235,.229,.193),rockChips*.59)*mix(1.0,.55,damp);
          relief=(pits-.49)*.015+leaf*.004+rockChips*.011;
        `}
      `)
      .replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        roughnessFactor=mix(${stone ? '.73' : '.95'},${stone ? '.24' : '.61'},damp)*(1.0-moss*.11);
      `)
      .replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        vec3 gradX=dFdx(-vViewPosition), gradY=dFdy(-vViewPosition);
        vec3 surfX=cross(gradY,normal), surfY=cross(normal,gradX);
        float det=dot(gradX,surfX);
        normal=normalize(abs(det)*normal-sign(det)*(dFdx(relief)*surfX+dFdy(relief)*surfY));
      `)
  }
  return material
}

function stoneGeometry(detail) {
  const g = new T.IcosahedronGeometry(1, detail)
  const p = g.attributes.position
  const colors = []
  const dark = new T.Color(0x3e4141), light = new T.Color(0x83806d), moss = new T.Color(0x696c36)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const grain = Math.sin(x * 13 + z * 7) * Math.cos(y * 12 - z * 9)
    const shelf = 1 + .12 * Math.cos(x * 9 - y * 3 + z * 6) + .053 * grain
    p.setXYZ(i, x * shelf + .14 * y, Math.min(.72, y) * shelf + .11 * z, z * shelf)
    const c = dark.clone().lerp(light, .43 + .32 * grain + .16 * y)
    c.lerp(moss, (.44 + .24 * grain) * Math.max(0, y + Math.sin(x * 3 + z * 3) * .64))
    colors.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.deleteAttribute('normal')
  g.deleteAttribute('uv')
  const joined = mergeVertices(g)
  joined.computeVertexNormals()
  return joined
}

function setDressing(scene, config, random) {
  const stone = texturedTerrain('stone')
  const object = new T.Object3D()
  for (const [x, y, z, sx, sy, sz] of config.rocks) {
    const boulder = new T.Mesh(stoneGeometry(11), stone)
    boulder.position.set(x, y, z)
    boulder.rotation.y = random() * 6.28
    boulder.scale.set(sx, sy, sz)
    boulder.castShadow = boulder.receiveShadow = true
    scene.add(boulder)
  }
  const rubble = new T.InstancedMesh(stoneGeometry(2), stone, 940)
  for (let i = 0; i < rubble.count; i++) {
    const z = random() * 46 - 31
    const side = random() < .5 ? -1 : 1
    const scree=i>=580
    const d = scree?1.0+random()**1.25*7.3:random() ** 3 * 2.2 - .3
    const x = centerAt(z) + side * (widthAt(z) + d)
    const size = (.07 + random() ** 3 * (scree?.71:.37)) * (d < 0 ? 1.6 : 1)
    const y=scree?bankHeight(x,z,(d+.49)/bankWidth,side):levelAt(x,z)+.04+Math.max(0,d)*.26
    object.position.set(x,y,z)
    object.rotation.set(random() * .39, random() * 6.28, random() * .28)
    object.scale.set(size * 1.39, size * .54, size)
    object.updateMatrix()
    rubble.setMatrixAt(i, object.matrix)
    rubble.setColorAt(i, new T.Color().setScalar(.54 + random() * .69))
  }
  rubble.castShadow = rubble.receiveShadow = true
  scene.add(rubble)

  addRiverbed(scene, random, stone)
}

function addRiverbed(scene, random, stone) {
  const bed = new T.PlaneGeometry(1, 1, 26, 118)
  const p=bed.attributes.position
  const sand = new T.Color(0x68593f)
  const colors=[]
  for(let i=0;i<p.count;i++){
    const z=p.getY(i)*99-25
    const u=p.getX(i)*2
    const x=centerAt(z)+u*(widthAt(z)+.3)
    const depth=.13+.67*(1-Math.abs(u)**1.7)
    p.setXYZ(i,x,levelAt(x,z)-depth+.07*random(),z)
    colors.push(sand.r,sand.g,sand.b)
  }
  const ix=bed.index.array
  for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]]
  bed.computeVertexNormals()
  bed.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const bottom=new T.Mesh(bed,texturedTerrain('soil'))
  bottom.receiveShadow=true
  scene.add(bottom)

  const gravel=new T.InstancedMesh(stoneGeometry(2),stone,1870), part=new T.Object3D()
  for(let i=0;i<gravel.count;i++){
    const z=i<1110?random()*38-27:random()*15-4, side=random()<.5?-1:1, u=random()*.97
    const x=centerAt(z)+side*u*widthAt(z)
    const depth=.13+.67*(1-u**1.7)
    const size=.077+random()**2*.29
    part.position.set(x,levelAt(x,z)-depth+.06,z)
    part.rotation.set(random()*.4,random()*Math.PI*2,random()*.25)
    part.scale.set(size*1.4,size*.68,size)
    part.updateMatrix()
    gravel.setMatrixAt(i,part.matrix)
  }
  gravel.receiveShadow=true
  scene.add(gravel)
}

function spruceSpray(random) {
  const canvas=document.createElement('canvas')
  canvas.width=384; canvas.height=192
  const ctx=canvas.getContext('2d')
  function line(x,y,dx,dy,color,width) {
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+dx,y+dy);ctx.stroke()
  }
  const needles=['#29372a','#3d5137','#496142','#637653','#78846b','#344938']
  line(9,96,361,0,'#6d5542',3.4)
  for(let i=0;i<18;i++){
    const base=27+i*18.2, width=(1-i/20)*(49+random()*38)
    for(const side of [-1,1]){
      const dx=22+random()*42
      const dy=width*side
      line(base,96,dx,dy,'#5e5540',1.9-i*.055)
      for(let j=0;j<58;j++){
        const t=random(), x=base+dx*t, y=96+dy*t
        const length=(11+random()*25)*(1-t*.63)*(1-i*.023)
        const color=needles[Math.floor(random()*needles.length)]
        line(x,y,length*(.34+random()*.74),length*(random()-.5)*1.75,color,1.3+random()*1.8)
      }
    }
  }
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  return texture
}

function vegetation(scene, config, models, random) {
  if(!config.vegetation)return
  const barkSource=models.get(config.vegetation.pines[0]).scene.getObjectByName('Trunk')
  const bark=new T.MeshStandardMaterial({
    color:0xc0b4a1, map:barkSource?.material.map, normalMap:barkSource?.material.normalMap,
    roughness:.89, normalScale:new T.Vector2(.72,.72)
  })
  const foliage=new T.MeshStandardMaterial({
    map:spruceSpray(random), alphaTest:.27, side:T.DoubleSide, roughness:.98, alphaToCoverage:true
  })
  const twig=new T.PlaneGeometry(1,1,6,1)
  const points=twig.attributes.position
  for(let i=0;i<points.count;i++){
    const x=points.getX(i)+.48, z=points.getY(i)
    points.setXYZ(i,x,-.18*x+.11*x*x+.28*z,z)
  }
  twig.computeVertexNormals()
  const trees=[]
  const grove=(side,z,d,h)=>trees.push({side,z,d,h})
  for(let i=0;i<183;i++){
    const side=i%2?1:-1, z=random()*66-57
    const d=1.15+random()**.76*17+(z>-5?1.5:0)
    const cluster=.5+.5*Math.sin(z*.36+side)
    if(random()<.25&&cluster<.65)continue
    grove(side,z,d,2.25+cluster*1.8+random()**.8*5.4)
  }
  for(let i=0;i<92;i++)grove(i%2?1:-1,-19-random()*37,1.2+random()**1.2*19,3.8+random()*4.8)
  for(const [side,z,d,h] of [[-1,-1,2.35,6.8],[-1,3,3.2,5.6],[-1,-6,1.9,5.4],[1,-4,2.8,6.7],[1,5,3.85,5.8],[1,-12,2.0,7.9]])grove(side,z,d,h)
  const whorls=12, branches=7
  const trunks=new T.InstancedMesh(new T.CylinderGeometry(.07,1,1,9,1),bark,trees.length)
  const canopy=new T.InstancedMesh(twig,foliage,trees.length*whorls*branches)
  const o=new T.Object3D()
  for(const [i,{side,z,d,h}] of trees.entries()){
    const x=centerAt(z)+side*(widthAt(z)+d)
    const y=bankHeight(x,z,(d+.49)/bankWidth,side)+.015
    const turn=random()*Math.PI*2, radius=h*(.015+random()*.010)
    o.position.set(x,y+h*.47,z)
    o.rotation.set(0,turn,0)
    o.scale.set(radius,h*.98,radius)
    o.updateMatrix()
    trunks.setMatrixAt(i,o.matrix)
    trunks.setColorAt(i,new T.Color().setScalar(.58+random()*.5))
    const shade=new T.Color().setHSL(.233+random()*.10,.12+random()*.14,.47+random()*.30)
    for(let level=0;level<whorls;level++){
      const u=level/(whorls-1)
      const length=h*(.192+random()*.064)*(1-u*.89)**.77
      for(let k=0;k<branches;k++){
        const yaw=turn+2*Math.PI*k/branches+level*.61+(random()-.5)*.45
        const growth=length*(.59+random()*.63)*(k===0?.6:1)
        o.position.set(x+(random()-.5)*radius,y+h*(.26+u*.71)+(random()-.5)*h*.043,z+(random()-.5)*radius)
        o.rotation.set((random()-.5)*1.12,yaw,(random()-.47)*.70+u*.20,'YXZ')
        o.scale.set(growth,growth,growth*(.61+random()*.29))
        o.updateMatrix()
        const j=(i*whorls+level)*branches+k
        canopy.setMatrixAt(j,o.matrix)
        canopy.setColorAt(j,shade.clone().multiplyScalar(.75+random()*.52))
      }
    }
  }
  trunks.castShadow=trunks.receiveShadow=true
  canopy.castShadow=canopy.receiveShadow=true
  scene.add(trunks,canopy)

  // Open banks with reed tufts, scoured gravel and woody debris rather than a continuous understory.
  const bladePositions=[]
  for(const [x,z,h] of [[-.19,0,.86],[.27,.16,.72],[.09,-.14,1],[-.30,-.12,.53],[.29,-.2,.65],[-.08,.23,.51]]){
    bladePositions.push(0,0,0,x,h,z,x*.30+.075,h*.57,z*.42)
  }
  const blades=new T.BufferGeometry()
  blades.setAttribute('position',new T.Float32BufferAttribute(bladePositions,3))
  blades.computeVertexNormals()
  const tufts=new T.InstancedMesh(blades,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.92}),470)
  for(let i=0;i<tufts.count;i++){
    const side=i%2?1:-1,z=random()*49-37
    const d=.22+random()**1.6*6.4,x=centerAt(z)+side*(widthAt(z)+d)
    const h=.13+random()**2*.38
    o.position.set(x,bankHeight(x,z,(d+.49)/bankWidth,side)+.05,z)
    o.rotation.set(0,random()*6.28,0);o.scale.set(h,h,h);o.updateMatrix()
    tufts.setMatrixAt(i,o.matrix)
    tufts.setColorAt(i,new T.Color().setHSL(.102+random()*.13,.26+random()*.14,.24+random()*.18))
  }
  tufts.receiveShadow=true
  scene.add(tufts)
  const logs=new T.InstancedMesh(new T.CylinderGeometry(.54,1,1,10),bark,9)
  for(let i=0;i<logs.count;i++){
    const side=i%2?1:-1,z=random()*35-23,d=1.0+random()*2.1
    const x=centerAt(z)+side*(widthAt(z)+d)
    const r=.09+random()*.18
    o.position.set(x,bankHeight(x,z,(d+.49)/bankWidth,side)+r*.48,z)
    o.rotation.set(.18+random()*.19,random()*6.28,1.52,'YXZ')
    o.scale.set(r,1.2+random()*2.5,r);o.updateMatrix();logs.setMatrixAt(i,o.matrix)
  }
  logs.castShadow=logs.receiveShadow=true
  scene.add(logs)
  return {foliage,bark}
}

function distantForest(scene, seed, {foliage,bark}) {
  const random=rng(seed)
  const card=new T.PlaneGeometry(1,1,2,1)
  const positions=card.attributes.position
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i)+.49,z=positions.getY(i)
    positions.setXYZ(i,x,-.23*x+.21*x*x+.30*z,z)
  }
  card.computeVertexNormals()
  const placements=[]
  for(const side of [-1,1]){
    for(let row=0;row<10;row++){
      for(let i=0;i<31;i++){
        const z=-18-i*1.66+(random()-.5)*1.42
        const d=.69+row*2.26+(random()-.5)*1.01
        const height=(3.1+random()**.82*5.6)*(.81+.19*Math.sin(z*.16+row))
        placements.push({side,z,d,height})
      }
    }
  }
  const tiers=9, branches=5
  const crown=new T.InstancedMesh(card,foliage,placements.length*tiers*branches)
  const trunks=new T.InstancedMesh(new T.CylinderGeometry(.08,1,1,6),bark,placements.length)
  const part=new T.Object3D()
  for(const [i,{side,z,d,height}] of placements.entries()){
    const x=centerAt(z)+side*(widthAt(z)+d)
    const y=bankHeight(x,z,(d+.49)/bankWidth,side)+.028
    const turn=random()*Math.PI*2
    const shade=new T.Color().setHSL(.23+random()*.1,.10+random()*.16,.49+random()*.3)
    part.position.set(x,y+height*.48,z)
    part.rotation.set((random()-.5)*.09,turn,(random()-.5)*.09)
    part.scale.set(height*.017,height,height*.017)
    part.updateMatrix()
    trunks.setMatrixAt(i,part.matrix)
    for(let tier=0;tier<tiers;tier++){
      const u=tier/(tiers-1)
      const radius=height*(.19+random()*.074)*(1-u*.91)**.81
      for(let branch=0;branch<branches;branch++){
        const yaw=turn+tier*.74+branch*2*Math.PI/branches+(random()-.5)*.48
        const length=radius*(.70+random()*.55)
        part.position.set(x,y+height*(.235+u*.73)+(random()-.5)*height*.046,z)
        part.rotation.set((random()-.5)*1.12,yaw,(random()-.4)*.71+.15*u,'YXZ')
        part.scale.set(length,length,length*(.73+random()*.37))
        part.updateMatrix()
        const j=(i*tiers+tier)*branches+branch
        crown.setMatrixAt(j,part.matrix)
        crown.setColorAt(j,shade.clone().multiplyScalar(.72+random()*.52))
      }
    }
  }
  scene.add(trunks,crown)
}

function whitewaterParticles(scene, random, time, pixelsPerRadian) {
  const group=new T.Group()
  // The crest and the upstream faces of submerged rocks throw distinct jets.
  const impacts=[
    [-1.52,.93,.39,.83],[-.70,.88,.65,1.27],[.42,1.37,.66,1.16],
    [1.29,.16,.42,1.06],[-1.57,1.53,.50,.71],[1.34,2.56,.57,1.36],
    [-2.10,4.74,.40,.74],[.97,6.23,.37,.59]
  ]
  function layer(kind, count) {
    const origins=[], motion=[], variation=[]
    for(let i=0;i<count;i++){
      const [x,z,spread,power]=impacts[i%impacts.length]
      const along=(random()-.5)*spread*.88, across=(random()-.5)*spread
      origins.push(x+across,levelAt(x+across,z+along),z+along)
      motion.push(random(),power,across/spread,random())
      variation.push(random(),random())
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(origins,3))
    geometry.setAttribute('motion',new T.Float32BufferAttribute(motion,4))
    geometry.setAttribute('variation',new T.Float32BufferAttribute(variation,2))
    const material=new T.ShaderMaterial({
      uniforms:{clock:time,screenFocal:{value:pixelsPerRadian}},
      vertexShader:`
        uniform float clock,screenFocal;
        attribute vec4 motion;
        attribute vec2 variation;
        varying float life, shade, rotation;
        float surface(vec2 p) {
          float shelf=.75+.38*sin(p.x*.82)+.20*cos(p.x*2.1);
          return .075-.67/(1.0+exp(clamp((shelf-p.y)*4.5,-40.0,40.0)))-p.y*.009;
        }
        void main(){
          float t=fract(clock*(.82+motion.w*.99)+motion.x);
          float burst=.77+.23*sin(clock*7.8+position.x*3.9+position.z*2.0);
          float size;
          vec3 p;
          ${kind==='foam'?`
            p=position+vec3(t*motion.z*.96,0.,t*(.65+variation.x*2.1));
            p.y=surface(p.xz)+.064+.075*sin(variation.y*5.3+t*6.28);
            size=(.029+variation.y*.128)*(.8+t*.6);
            life=smoothstep(0.0,.105,t)*(1.0-smoothstep(.69,1.0,t))*(.38+variation.x*.58);
            rotation=variation.x*3.14;
          `:kind==='mist'?`
            p=position+vec3(t*motion.z*1.06,4.0*t*(1.0-t)*motion.y*.72,t*(.6+variation.x));
            size=(.14+.49*t)*(.74+variation.y*.60);
            life=sin(t*3.1416)*.18*burst;
            rotation=0.0;
          `:`
            float height=motion.y*(.23+variation.x*.94)*burst;
            float velocity=1.2-2.4*t;
            p=position+vec3(t*(motion.z*(1.12+variation.x)+.30*sin(t*2.8)),4.0*t*(1.0-t)*height+.07,t*(.20+variation.y*.95));
            size=(.018+.064*variation.y*variation.y)*(1.06+abs(velocity));
            life=sin(t*3.1416)*(.63+variation.y*.34);
            rotation=-motion.z*velocity*1.24+.32;
          `}
          vec4 v=modelViewMatrix*vec4(p,1.0);
          gl_Position=projectionMatrix*v;
          gl_PointSize=clamp(size*screenFocal/(-v.z),1.1,${kind==='mist'?'43.0':kind==='foam'?'16.0':'11.0'});
          shade=.60+motion.w*.34;
        }
      `,
      fragmentShader:`
        varying float life, shade, rotation;
        ${noise}
        void main(){
          vec2 uv=gl_PointCoord-.5;
          vec2 q=mat2(cos(rotation),sin(rotation),-sin(rotation),cos(rotation))*uv;
          ${kind==='mist'?`
            float a=pow(max(0.0,1.0-2.0*length(q)),2.8);
            vec3 color=vec3(.67,.80,.80);
          `:kind==='foam'?`
            float taper=length(q*vec2(1.14,2.18));
            float a=(1.0-smoothstep(.24,.49,taper+fbm(q*13.0)*.10))*(.71+n2(q*44.0)*.29);
            vec3 color=mix(vec3(.50,.67,.69),vec3(.99,1.0,.95),smoothstep(.14,.59,.39-q.y));
          `:`
            float a=1.0-smoothstep(.24,.46,length(q*vec2(2.0,1.10)));
            vec3 color=mix(vec3(.55,.71,.73),vec3(1.0,.98,.91),.58+q.y*.62);
          `}
          gl_FragColor=vec4(color*shade,a*life);
          #include <colorspace_fragment>
        }
      `,
      transparent:true,depthWrite:false
    })
    const points=new T.Points(geometry,material)
    points.frustumCulled=false
    points.renderOrder={foam:3,mist:4,drops:5}[kind]
    group.add(points)
  }
  layer('foam',2350)
  layer('mist',550)
  layer('drops',1700)
  scene.add(group)
  return group
}

export function addRapids(scene, config, models, renderer, camera) {
  const random = rng(config.seed), time = {value: 0}
  const size=renderer.getSize(new T.Vector2())
  const reflection=new Reflector(new T.PlaneGeometry(1,1),{
    textureWidth:Math.round(size.x*.67),textureHeight:Math.round(size.y*.67),
    multisample:0,clipBias:.003
  })
  reflection.rotation.x=-Math.PI/2
  reflection.position.y=.075
  reflection.updateMatrixWorld(true)
  const refraction=new T.WebGLRenderTarget(Math.round(size.x*.79),Math.round(size.y*.79),{type:T.HalfFloatType})
  refraction.depthTexture=new T.DepthTexture(refraction.width,refraction.height,T.UnsignedIntType)
  const reflectionMatrix=new T.Matrix4()
  if(config.fill){
    const fill=new T.SpotLight(config.fill.color,config.fill.intensity,25,.34,.68)
    fill.position.fromArray(config.fill.position)
    fill.target.position.fromArray(config.fill.target)
    fill.castShadow=true
    fill.shadow.mapSize.set(1024,1024)
    fill.shadow.normalBias=.012
    fill.shadow.radius=3
    fill.shadow.camera.near=.6
    scene.add(fill,fill.target)
  }
  ground(scene, random)
  setDressing(scene, config, random)
  const treeMaterials=vegetation(scene,config,models,random)
  if(treeMaterials)distantForest(scene,config.seed+2467,treeMaterials)
  const surface=water(scene, config, time, {
    riverReflection:{value:reflection.getRenderTarget().texture},
    riverRefraction:{value:refraction.texture},riverDepth:{value:refraction.depthTexture},
    cameraPlanes:{value:new T.Vector2(camera.near,camera.far)},
    reflectionMatrix:{value:reflectionMatrix},filmSize:{value:size}
  })
  const particles=whitewaterParticles(scene,random,time,size.y/(2*Math.tan(T.MathUtils.degToRad(camera.fov*.5))))
  let captured=false
  return {
    seek(seconds){time.value=seconds},
    capture(){
      // The camera and set are fixed. Water motion distorts these two views every frame.
      if(captured)return
      const target=renderer.getRenderTarget()
      surface.visible=false
      particles.visible=false
      try{
        renderer.setRenderTarget(refraction)
        renderer.render(scene,camera)
        renderer.setRenderTarget(target)
        reflection.onBeforeRender(renderer,scene,camera)
        reflectionMatrix.copy(reflection.material.uniforms.textureMatrix.value)
          .multiply(reflection.matrixWorld.clone().invert())
        // Reuse the set shadows for the fixed terrain and planted pose.
        renderer.shadowMap.autoUpdate=false
        captured=true
      }finally{
        renderer.setRenderTarget(target)
        surface.visible=true
        particles.visible=true
      }
    }
  }
}

export {spruceSpray, texturedTerrain, stoneGeometry, rng}
