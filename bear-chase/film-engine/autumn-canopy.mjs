import * as T from 'three'
import {rng} from './rapids.mjs'

const V=(...a)=>new T.Vector3(...a)
const palette=[0xa41e12,0xdc370c,0xee5b0b,0xf19c13,0xffbe23,0xe8790a,0x912016]
function cluster(random){
  const board=document.createElement('canvas')
  board.width=board.height=256
  const c=board.getContext('2d')
  for(let i=0;i<138;i++){
    const a=random()*6.283,r=Math.sqrt(random())*105
    c.save()
    c.translate(128+r*Math.sin(a),128+r*Math.cos(a))
    c.rotate(a+random()*2)
    const k=7+random()*13
    c.scale(k,k*(.45+random()*.7))
    c.beginPath()
    for(let j=0;j<14;j++){
      const phi=6.283*j/14,l=j%2?.47:.85+random()*.25
      c.lineTo(l*Math.cos(phi),l*Math.sin(phi))
    }
    c.closePath()
    const v=Math.round(135+120*random())
    c.fillStyle='rgb('+v+','+Math.floor(v*(.64+.36*random()))+','+Math.round(.71*v)+')'
    c.fill()
    c.restore()
  }
  const tex=new T.CanvasTexture(board)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}

export function canopy(set,models,land,shot){
  const random=rng(shot.forest.seed+1204)
  const {sin,cos}=Math
  const obj=new T.Object3D()
  function instances(geo,mat,n,cast=true){
    const group=new T.InstancedMesh(geo,mat,n)
    group.count=0
    group.receiveShadow=true;group.castShadow=cast
    set.add(group)
    return (p,q,w,h,d,color)=>{
      if(group.count>=n)throw Error('Canopy budget exceeded')
      obj.position.copy(p);obj.quaternion.copy(q);obj.scale.set(w,h,d);obj.updateMatrix()
      group.setMatrixAt(group.count,obj.matrix)
      group.setColorAt(group.count++,color)
    }
  }
  const bark=models.get('rapids-pine-a').scene.getObjectByName('Trunk').material
  const wood=instances(new T.CylinderGeometry(.59,1,1,9),new T.MeshStandardMaterial({map:bark.map,normalMap:bark.normalMap}),9000)
  const leaves=instances(new T.PlaneGeometry(),new T.MeshStandardMaterial({map:cluster(random),side:T.DoubleSide,alphaTest:.42,roughness:.95,emissive:0x301101,emissiveIntensity:.6}),16000)
  const up=V(0,1,0)
  function limb(a,b,r,col){
    const delta=b.clone().sub(a)
    const len=delta.length()
    wood(a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(up,delta.normalize()),r,len,r,col)
  }
  function maple(x,z,h,r,hue,landmark=false){
    const base=V(x,land.height(x,z)-.08,z)
    const trunk=new T.Color(landmark?0xb39879:0x9e8069)
    const dk=new T.Color(hue)
    const fork=base.clone().add(V(.08,h*.62,.07))
    limb(base,fork,r,trunk)
    for(let i=0;i<9;i++){
      const a=i*2.4
      const p=base.clone().add(V(r*1.69*cos(a),.11,r*1.69*sin(a)))
      limb(p,base.clone().add(V(.43*r*cos(a),r*1.72,.43*r*sin(a))),r*.24,trunk)
    }
    const count=landmark?17:13
    for(let k=0;k<count;k++){
      const a=k*2.4+h,t=k/count
      const l=h*(.19+.14*random())*(1-.58*t)
      const p=base.clone().lerp(fork,(landmark?.69:.39)+.29*t)
      const end=base.clone().add(V(l*cos(a),h*((landmark?.76:.54)+t*(landmark?.3:.48)),l*sin(a)))
      const mid=p.clone().lerp(end,.61).add(V(.14,-.18,.04))
      limb(p,mid,r*.23,trunk);limb(mid,end,r*.112,trunk)
      for(let j=0;j<5;j++){
        const b=a+(random()-.5)*2.9
        const twig=end.clone().add(V(cos(b)*h*.074,(random()-.41)*h*.17,sin(b)*h*.075))
        limb(mid,twig,.021,trunk)
        const color=dk.clone().offsetHSL(random()*.045-.014,0,random()*.15-.08)
        for(let q=0;q<2;q++){
          const size=h*(.119+.103*random())
          const quat=new T.Quaternion().setFromEuler(new T.Euler(-.5-random()*1.7,b,random()*5,'YXZ'))
          leaves(twig,quat,size,size*.83,1,color)
        }
      }
    }
  }
  for(const o of land.objects)if(o.kind==='pine'&&o.r>.4)maple(o.x,o.z,o.h,o.r,0xff9b09,true)
  // Clumps share borders with the trail and leave the action plane open.
  for(const [x,z,h,c] of [[-5.3,-5.1,5.7,0],[2.9,-7.1,6.6,4],[-1,-9,6.9,2],[5.8,-4.6,5.6,1],[-6.8,1,6.4,3],[7.96,1.65,5.4,2],[-3.73,8.75,4.85,1],[7.84,9.93,5.55,4],[1,12.1,5,2],[-.59,9.85,4.32,3],[7.55,5.7,4.95,0]]){
    if(land.clearance(x,z)>.12)maple(x,z,h,.13,palette[c])
  }
  for(let i=0;i<36;i++){
    const x=random()*19-11,z=-6-random()*14
    if(land.clearance(x,z)>.4)maple(x,z,4+random()*5,.132,palette[i%palette.length])
  }
  const grass=models.get('fescue').scene
  grass.updateMatrixWorld(true)
  grass.traverse(o=>{
    if(!o.isMesh)return
    const geo=o.geometry.clone().applyMatrix4(o.matrixWorld)
    geo.computeBoundingBox()
    const center=geo.boundingBox.getCenter(V())
    geo.translate(-center.x,-geo.boundingBox.min.y,-center.z)
    const place=instances(geo,new T.MeshStandardMaterial({side:T.DoubleSide,map:o.material.map,alphaTest:.28,roughness:1}),195,false)
    for(let i=0;i<165;i++){
      const x=random()*15-7,z=random()*20-10
      const a=land.bearing,u=x*sin(a)+z*cos(a)
      if(Math.abs(x*cos(a)-z*sin(a)+.43*sin(u*.54))<1.15||land.clearance(x,z)<.22)continue
      const size=.15+random()**2*.68
      place(V(x,land.height(x,z)-.041,z),new T.Quaternion().setFromAxisAngle(up,random()*6),size,size,size,new T.Color().setHSL(.078+random()*.13,.63,.29+.34*random()))
    }
  })
}

