import {sunlitForest} from './forest-light.mjs'
import * as T from 'three'
import {spruceSpray, texturedTerrain, stoneGeometry, rng} from './rapids.mjs'

function forest(scene,models,seed){
  const random=rng(seed), pick=(a,b)=>a+(b-a)*random(),o=new T.Object3D()
  const trail=(x,z)=>Math.abs(Math.abs(x+.26*Math.sin(z*1.1))-(z>0?z*.85:Math.max(0,-z-5)*.26))
  const hill=(x,z)=>T.MathUtils.smoothstep(trail(x,z),.74,4.6)*(.36+.19*Math.sin(x*2+z)+.12*Math.cos(z*3)+Math.abs(x)*.095)+Math.max(0,-z-6)*.12
  const g=new T.PlaneGeometry(65,70,370,390).rotateX(-Math.PI/2).translate(0,0,-17)
  const p=g.attributes.position, colors=[]
  for(let i=0;i<p.count;i++){
    let x=p.getX(i),z=p.getZ(i)
    p.setY(i,hill(x,z)-.024+random()*.024)
    colors.push(1,1,1)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals()
  const soil=texturedTerrain('soil'),compile=soil.onBeforeCompile
  soil.onBeforeCompile=s=>{
    compile(s)
    s.fragmentShader=s.fragmentShader.replace('relief=(pits-.49)',`
      float pathDist=abs(abs(p.x+.26*sin(p.z*1.1))-(p.z>0.?p.z*.85:max(0.,-p.z-5.)*.26));
      float path=1.-smoothstep(.26,.95,pathDist+(pits-.5)*.82+(grit-.5)*.24);
      vec3 dirt=mix(vec3(.13,.064,.028),vec3(.45,.28,.13),pits*.62+grit*.38);
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.94,1.26,.88),dirt,path);
      relief=(pits-.49)`)
  }
  const floor=new T.Mesh(g,soil);floor.receiveShadow=true;scene.add(floor)
  function batch(geo,mat,count){
    const m=new T.InstancedMesh(geo,mat,count);m.count=0;m.castShadow=m.receiveShadow=true;scene.add(m)
    return (x,y,z,w,h,d,yaw,tilt,roll,c)=>{
      o.position.set(x,y,z);o.rotation.set(tilt,yaw,roll,'YXZ');o.scale.set(w,h,d);o.updateMatrix()
      m.setMatrixAt(m.count,o.matrix);m.setColorAt(m.count++,new T.Color(c))
    }
  }
  const bark=models.get('rapids-pine-a').scene.getObjectByName('Trunk').material
  const trunk=batch(new T.CylinderGeometry(.24,1,1,10),new T.MeshStandardMaterial({map:bark.map,normalMap:bark.normalMap}),400)
  const twig=new T.PlaneGeometry(1,1,6,1)
  const points=twig.attributes.position
  for(let i=0;i<points.count;i++){
    const x=points.getX(i)+.48,z=points.getY(i)
    points.setXYZ(i,x,-.23*x+.11*x*x+.28*z,z)
  }
  twig.computeVertexNormals()
  const branch=batch(twig,new T.MeshStandardMaterial({map:spruceSpray(random),alphaTest:.28,side:T.DoubleSide}),29000)
  const rock=batch(stoneGeometry(2),texturedTerrain('stone'),3000)
  const leaf=batch(new T.ConeGeometry(.059,1,3).translate(0,.5,0),new T.MeshStandardMaterial({side:T.DoubleSide}),65000)
  for(let i=0;i<420;i++){
    let x=pick(-18,18),z=pick(-39,17)
    if(trail(x,z)<1.35||Math.hypot(x,z)<3.6||z>0&&Math.abs(x+z*.27)<(z<13?6.75:4.2))continue
    const y=hill(x,z),h=pick(4,12),r=h*pick(.014,.028)
    trunk(x,y+h*.47,z,r,h,r,random()*6,0,0,0xaa8b6c)
    const tint=new T.Color().setHSL(pick(.16,.33),.40,pick(.51,.91))
    for(let j=0;j<66;j++){
      const u=j/66,L=h*(1-u*.87)*pick(.15,.26)
      branch(x,y+h*(.28+.72*u),z,L,L,L*.74,j*2.4+random()*.3,pick(-.44,.54),pick(-.24,.12)+u*.2,tint)
    }
  }
  for(let i=0;i<2900;i++){
    const x=pick(-11,11),z=pick(-21,17),a=trail(x,z)
    const r=a<.85?pick(.012,.04):.05+random()**7*.79
    rock(x,hill(x,z)-r*.23,z,r,r*pick(.52,1.22),r*.89,random()*6,.23,random()*.3,0xffffff)
  }
  for(let i=0;i<6500;i++){
    const x=pick(-10,10),z=pick(-17,17)
    if(trail(x,z)<pick(.42,1.2))continue
    let h=pick(.03,.29),c=new T.Color().setHSL(pick(.125,.29),.51,pick(.14,.45))
    for(let j=0;j<8;j++)leaf(x,hill(x,z)-.04,z,h,h*pick(.72,1.5),h,j*.79,random()*.12,pick(.1,1.33),c)
  }
  for(let i=0;i<27;i++){
    const x=pick(-9,9),z=pick(-10,13)
    if(trail(x,z)>2.3)trunk(x,hill(x,z)+.12,z,.14,pick(1,3.4),.14,random()*6,1.55,0,0xa67b51)
  }
}

export function setupForest(scene,models,renderer,camera,shot,actors,sun){
  const {width:w,height:h}=shot.camera
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  renderer.domElement.replaceWith(canvas)
  const ctx=canvas.getContext('2d',{alpha:false})
  const {pivot}=actors.get('hiker'),obj=pivot.children[0]
  const set=new T.Scene()
  set.background=scene.background;set.fog=new T.FogExp2(new T.Color(0xe5dac0),.0075)
  for(const child of scene.children)if(child.isLight)set.add(child.clone())
  const key=set.children.find(c=>c.isDirectionalLight)
  Object.assign(key.shadow.camera,{left:-22,right:22,top:22,bottom:-22})
  key.shadow.radius=5.5
  key.shadow.camera.updateProjectionMatrix()
  forest(set,models,shot.forest.seed)
  scene.background=null;scene.fog=null
  sun.shadow.mapSize.set(512,512)
  Object.assign(sun.shadow.camera,{left:-5,right:5,top:5,bottom:-5})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.002
  sun.position.set(...shot.lighting.direction).multiplyScalar(12)
  sun.shadow.radius=3.2
  scene.add(new T.DirectionalLight(0xffefd3,2.4))
  const ground=new T.Mesh(new T.PlaneGeometry(28,28).rotateX(-Math.PI/2),new T.ShadowMaterial({opacity:.56}))
  ground.receiveShadow=true;scene.add(ground)
  const phone=models.get('trail-phone').scene, whistle=models.get('trail-whistle').scene
  scene.add(phone,whistle)
  const cache=new Map()
  const bone=n=>obj.getObjectByName(n)
  const smooth=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
  const pos=o=>o.getWorldPosition(new T.Vector3())
  function aim(a,b,d){
    const joint=bone(a)
    const q=new T.Quaternion().setFromUnitVectors(pos(bone(b)).sub(pos(joint)).normalize(),new T.Vector3(...d).normalize())
    const parent=joint.parent.getWorldQuaternion(new T.Quaternion())
    joint.quaternion.premultiply(parent.clone().invert().multiply(q).multiply(parent))
  }
  const project=v=>{v.project(camera);return [(1+v.x)*w/2,(1-v.y)*h/2]}
  return t=>{
    const view=shot.camera
    camera.clearViewOffset()
    camera.position.fromArray(view.position);camera.lookAt(...view.target);camera.updateMatrixWorld()
    if(!cache.has(view)){
      renderer.shadowMap.type=T.PCFShadowMap
      renderer.setSize(w,h,false)
      sunlitForest(renderer,set,camera,key,shot.lighting.scatter??0)
      const bg=document.createElement('canvas');bg.width=w;bg.height=h
      const b=bg.getContext('2d')
      b.drawImage(renderer.domElement,0,0)
      const grad=b.createLinearGradient(0,0,0,h)
      grad.addColorStop(0,'#ffedc259');grad.addColorStop(.36,'#ffedc200')
      grad.addColorStop(.58,'#04182500');grad.addColorStop(1,'#0923314a')
      b.fillStyle=grad;b.fillRect(0,0,w,h)
      // Diffuse bright highlights gently into the adjacent shade.
      const glow=document.createElement('canvas');glow.width=w;glow.height=h
      const bloom=glow.getContext('2d')
      bloom.filter='brightness(80%) contrast(220%) blur(12px)'
      bloom.drawImage(bg,0,0)
      b.save();b.globalCompositeOperation='screen';b.globalAlpha=.21
      b.drawImage(glow,0,0);b.restore()
      // Tilted focus band. Keep the fork and entire approach sharp.
      const soft=document.createElement('canvas');soft.width=w;soft.height=h
      const sc=soft.getContext('2d')
      sc.filter='blur(4.4px)';sc.drawImage(bg,-3,-3,w+6,h+6);sc.filter='none'
      sc.globalCompositeOperation='destination-in'
      const mask=sc.createLinearGradient(0,0,0,h)
      for(const [v,a] of [[0,1],[.21,.79],[.385,0],[.58,0],[.79,.79],[1,1]])mask.addColorStop(v,'rgba(0,0,0,'+a+')')
      sc.fillStyle=mask;sc.fillRect(0,0,w,h);b.drawImage(soft,0,0)
      cache.set(view,bg)
    }
    ctx.drawImage(cache.get(view),0,0)

    const window=(a,b)=>smooth(t,a,a+.66)*(1-smooth(t,b-.65,b))
    const check=window(12.15,22.9),call=window(25,32.15),blow=window(34.7,37.8)
    // Turn through pelvis and spine with the feet anchored to the capture.
    const scan=.69*window(4.05,6.74)-.68*window(7,10.55)
    const yaw=scan+.46*check-.23*call+.32*blow
    const hips=bone('Hips')
    function reach(from,mid,end,target,pole){
      const a=pos(bone(from)),b=pos(bone(mid)),c=pos(bone(end))
      const axis=target.clone().sub(a),l1=b.distanceTo(a),l2=c.distanceTo(b)
      const d=T.MathUtils.clamp(axis.length(),Math.abs(l1-l2)+.001,l1+l2-.0001)
      const along=(d*d+l1*l1-l2*l2)/(2*d)
      axis.normalize()
      pole.addScaledVector(axis,-pole.dot(axis)).normalize()
        .multiplyScalar(Math.sqrt(Math.max(0,l1*l1-along*along))).addScaledVector(axis,along)
      aim(from,mid,pole.toArray())
      aim(mid,end,target.clone().sub(pos(bone(mid))).toArray())
    }
    if(Math.abs(yaw)>.0001){
      const feet=['Left','Right'].map(side=>[side,pos(bone(side+'Foot')),bone(side+'Foot').getWorldQuaternion(new T.Quaternion())])
      hips.position.x+=yaw*6
      hips.position.y-=Math.abs(yaw)*2.6
      hips.rotateY(yaw*.32)
      for(const [side,target,orientation] of feet){
        reach(side+'UpLeg',side+'Leg',side+'Foot',target,new T.Vector3(.35*yaw+(side==='Left'?.16:-.16),0,1))
        const ankle=bone(side+'Foot')
        ankle.quaternion.copy(ankle.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(orientation))
      }
      bone('Spine01').rotateY(yaw*.52)
      bone('neck').rotateY(yaw*.34)
      bone('Head').rotateY(scan*.42)
    }
    const raised=call+blow
    bone('Head').rotateX(.37*check)
    bone('Spine').rotateX(.12*check)
    if(raised>.001||check>.001){
      const head=pos(bone('Head'))
      const target=pos(bone('RightHand')).lerp(head.clone().add(new T.Vector3(-.115,.024,.012)),call)
        .lerp(head.clone().add(new T.Vector3(-.02,-.06,.18)),blow)
        .lerp(head.clone().add(new T.Vector3(.08,-.265,.36)),check)
      reach('RightArm','RightForeArm','RightHand',target,new T.Vector3(-.67,-1,.45))
      if(check>.001){
        const tap=pos(bone('LeftHand')).lerp(target.clone().add(new T.Vector3(.092,.055,-.06)),check)
        reach('LeftArm','LeftForeArm','LeftHand',tap,new T.Vector3(.9,-1,.15))
      }
    }
    phone.visible=check+call>.16;whistle.visible=blow>.16
    const hand=pos(bone('RightHand'))
    phone.position.copy(hand).add(new T.Vector3(.03,.065,.03))
    phone.rotation.set(-.58*check,1.45*call+.5*check,0)
    whistle.position.copy(hand).add(new T.Vector3(.02,.05,-.038))
    phone.position.lerp(pos(bone('Head')).add(new T.Vector3(-.103,.067,0)),call)
    const [sx,sy]=project(pivot.position.clone())
    const ox=Math.floor(sx-160),oy=Math.floor(sy-290)
    camera.setViewOffset(w,h,ox,oy,390,390)
    if(renderer.domElement.width!==390)renderer.setSize(390,390,false)
    renderer.render(scene,camera)
    ctx.drawImage(renderer.domElement,ox,oy)
    for(let j=0;j<96;j++){
      const a=(Math.sin(j*367.23)*.5+.5)*w+21*Math.sin(t*.55+j)
      const b=(j*163.37+t*(4+j%8))%h
      ctx.fillStyle='rgba(255,233,170,'+(.19+.18*Math.sin(t+j))+')'
      ctx.beginPath();ctx.arc(a,b,.6+j%3*.53,0,7);ctx.fill()
    }
    const line=shot.lines.find(([a,b])=>t>=a&&t<b)
    if(line&&!location.hash.includes("stills")){
      const lines=line[2].split('\n')
      ctx.save();ctx.textAlign='center';ctx.textBaseline='middle'
      ctx.font='bold 46px Thonburi, sans-serif'
      const base=h*.735
      const fade=ctx.createLinearGradient(0,base-152,0,base+152)
      fade.addColorStop(0,'#07100b00');fade.addColorStop(.5,'#07100bc4');fade.addColorStop(1,'#07100b00')
      ctx.fillStyle=fade;ctx.fillRect(0,base-152,w,304)
      ctx.shadowColor='#100c05';ctx.shadowBlur=7;ctx.shadowOffsetY=3
      lines.forEach((s,i)=>{
        ctx.fillStyle=i===lines.length-1&&lines.length>1||t>=38||line[0]===4?'#ffdb77':'#fffdf3'
        ctx.fillText(s,w/2,base+(i-(lines.length-1)/2)*65,w*.89)
      })
      ctx.restore()
    }
  }
}
