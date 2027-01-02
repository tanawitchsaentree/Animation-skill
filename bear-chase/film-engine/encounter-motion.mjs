import * as T from 'three'
import {fitPack} from './performance.mjs'
import {reach} from './footwork.mjs'
import {rng} from './rapids.mjs'

const v=(...a)=>new T.Vector3(...a)
const rot=o=>o.getWorldQuaternion(new T.Quaternion())
const point=o=>o.getWorldPosition(v())
const smooth=T.MathUtils.smoothstep
const pulse=(t,c,w)=>Math.exp(-(((t-c)/w)**2))
function bend(joint,axis,radians){
  axis.applyQuaternion(rot(joint.parent).invert())
  joint.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,radians))
}
function directBone(joint,next,target,w){
  const from=point(next).sub(point(joint)).normalize()
  const delta=new T.Quaternion().setFromUnitVectors(from,target.normalize())
  const parent=rot(joint.parent)
  joint.quaternion.slerp(parent.clone().invert().multiply(delta).multiply(parent).multiply(joint.quaternion),w)
}

// Ground the hip under gravity, roll onto the side, fold each knee and
// solve elbows against two moving targets either side of the head.
function protect(root,bag,land,hit,t){
  const bone=name=>root.getObjectByName(name)
  const hips=bone('Hips'),origin=point(hips),q=rot(root)
  const roll=smooth(t,0,.67),curl=smooth(t,.15,1.24)
  const drift=hit.speed*.17*(1-Math.exp(-t*3.9))
  const target=origin.clone().addScaledVector(hit.direction,drift)
  const y0=land.height(target.x,target.z)
  const contact=y0+.258+.014*Math.exp(-5*Math.max(0,t-.5))*Math.cos(25*(t-.5))+.004*Math.sin(t*3)
  const height=Math.max(contact,origin.y+.36*t-4.905*t*t)
  const side=hit.side
  const yaw=Math.atan2(hit.direction.x,hit.direction.z)-side*Math.PI/2
  const delta=Math.atan2(Math.sin(yaw-root.rotation.y),Math.cos(yaw-root.rotation.y))
  root.rotation.set(0,root.rotation.y+roll*delta,-side*roll*1.51,'YXZ')
  root.position.add(target.setY(height).sub(point(hips)))
  const axis=(x,y,z)=>v(x,y,z).applyQuaternion(root.quaternion)
  bend(bone('Spine02'),axis(1,0,0),.33*curl)
  bend(bone('Spine01'),axis(1,0,0),.4*curl)
  bend(bone('neck'),axis(1,0,0),.49*curl)
  for(const [j,prefix] of ['Left','Right'].entries()){
    const sign=j?-1:1
    const a=bone(prefix+'UpLeg'),b=bone(prefix+'Leg'),c=bone(prefix+'Foot')
    const fold=smooth(t,j*.1,.82+j*.16)
    directBone(a,b,axis(sign*.05,.12+.27*j,1),fold)
    directBone(b,c,axis(sign*.018,-.72,-.91+.12*j),fold)
    bend(c,axis(1,0,0),.28*fold)
    const arm=bone(prefix+'Arm'),elbow=bone(prefix+'ForeArm'),hand=bone(prefix+'Hand')
    const cover=smooth(t,.06,.78+.14*j)
    const goal=point(bone('Head')).add(axis(.145*sign,.08,.025))
    const start=[arm,elbow,hand].map(o=>o.quaternion.clone())
    reach({hip:arm,knee:elbow,ankle:hand},goal,axis(sign*.24,.04,1),rot(hand))
    ;[arm,elbow,hand].forEach((o,i)=>o.quaternion.slerp(start[i],1-cover))
  }
  let correction=0
  for(const joint of ['Head','LeftArm','RightArm','LeftLeg','RightLeg','LeftFoot','RightFoot']){
    const p=point(bone(joint))
    correction=Math.max(correction,land.height(p.x,p.z)+(joint==='Head'?.135:.075)-p.y)
  }
  root.position.y+=correction
  if(bag)fitPack(root,bag)
}

export function encounter(shot,actors,items,sim,land){
  const cue=shot.acting
  const person=actors.get(cue.person).pivot,bull=actors.get(cue.animal).pivot
  const bag=items.get(cue.person)?.get('trail-pack')
  const bones=name=>bull.getObjectByName(name)
  let hit
  if(cue.impact){
    for(const [i,f] of sim.frames.entries()){
      const m=f[cue.animal],p=f[cue.person]
      const gap=v(...p.position).sub(v(...m.position)).setY(0)
      const fwd=v(Math.sin(m.yaw),0,Math.cos(m.yaw)),lateral=v(fwd.z,0,-fwd.x)
      const across=gap.dot(lateral)
      const distance=gap.dot(fwd)
      if(m.speed>2&&distance>0&&distance<1.19&&Math.abs(across)<1.25){
        const direction=fwd.addScaledVector(lateral,across*.82).normalize()
        hit={at:i/sim.fps,direction,speed:m.speed,side:Math.sign(direction.dot(v(Math.cos(p.yaw),0,-Math.sin(p.yaw))))||1}
        break
      }
    }
    if(!hit)throw Error('No charge contact in swept antler span')
  }
  const originals=new Map()
  const remember=n=>{const b=bones(n);originals.set(b,b.quaternion.clone());return b}
  return {
    restore(){for(const [node,q] of originals)node.quaternion.copy(q);originals.clear()},
    draw(i){
      const t=i/sim.fps,f=sim.frames[i][cue.animal]
      const dir=(x,y,z)=>v(x,y,z).applyQuaternion(bull.quaternion)
      const warning=cue.warn?smooth(t,cue.warn,cue.warn+.6):0
      const charge=smooth(f.speed,1.6,5)
      const stamp=cue.stamp??-4
      const lift=smooth(t,stamp-.52,stamp-.2)*(1-smooth(t,stamp-.18,stamp))
      const nod=pulse(t,stamp+.05,.16)
      const tuck=.33*charge+.18*warning+.21*nod
      for(const name of ['ElkNeck1_038','ElkNeck2_039','ElkNeck3_040']){
        bend(remember(name),dir(1,0,0),tuck/3)
      }
      const pinned=Math.max(warning,charge)
      bend(remember('ElkREar_044'),dir(0,1,0),-.98*pinned)
      bend(remember('ElkLEar_046'),dir(0,1,0),.98*pinned)
      bend(remember('ElkRHumerus_00'),dir(1,0,0),-.98*lift)
      bend(remember('ElkRRadius_050'),dir(1,0,0),.21*lift)
      bend(remember('ElkRMetacarpus_051'),dir(1,0,0),1.54*lift)
      const drift=cue.peek?pulse(t,cue.peek+.2,.38)-.64*pulse(t,cue.peek+1.2,.37):0
      const scan=cue.scan?pulse(t,cue.scan+.42,.48)-pulse(t,cue.scan+1.51,.51):0
      const glance=cue.survey?pulse(t,cue.survey+.65,.63)-pulse(t,cue.survey+1.87,.65):0
      const lean=.28*drift+.14*glance-.21*pulse(t,stamp+.22,.23)
      const look=person.getObjectByName('Spine01')
      look.rotateZ(lean);look.rotateY(.34*(scan+glance))
      person.getObjectByName('Head').rotateY(.64*(scan+glance)-.32*drift)
      if(bag)fitPack(person,bag)
      bend(remember('ElkNeck4_041'),dir(0,1,0),.37*drift+.16*warning*Math.sin(t*5))
      if(hit){
        const age=t-hit.at
        bend(bones('ElkNeck4_041'),dir(0,1,0),-pulse(age,0,.23)*.56)
        if(age>=0)protect(person,bag,land,hit,age)
      }
    }
  }
}

export function leafWind(shot,sim,actors,land){
  const rand=rng(shot.forest.seed+538),motion=shot.acting
  const particles=[]
  const colors=['#f8ad2e','#eb6a14','#b73313','#ffce5f','#8d3913']
  const pick=()=>colors[Math.floor(rand()*colors.length)]
  const animal=motion.animal
  for(let i=0;i<95;i++)particles.push({x:rand()*18-10,z:rand()*22-11,y:rand()*11,phase:rand()*6.28,color:pick(),size:1.6+rand()*3.2})
  const debris=[]
  for(const [i,f] of sim.frames.entries()){
    const a=f[animal],t=i/sim.fps
    const stamp=Math.abs(t-(motion.stamp??-5))<.0166
    if(!stamp&&(a.speed<2.6||i%4))continue
    const [x,y,z]=a.position
    const burst=stamp?.77:-.49
    for(let k=0;k<(stamp?30:7);k++){
      const angle=rand()*6.28
      debris.push({t,x:x+Math.sin(a.yaw)*burst,z:z+Math.cos(a.yaw)*burst,y,dx:Math.cos(angle)*1.34,dz:Math.sin(angle)*1.68,v:rand()*2.85+1.2,color:pick()})
    }
  }
  return (ctx,project,t)=>{
    ctx.save()
    function draw(x,y,z,angle,size,color,opacity){
      const [a,b]=project(v(x,y,z))
      if(a<0||a>ctx.canvas.width||b<0||b>ctx.canvas.height)return
      ctx.fillStyle=color;ctx.globalAlpha=opacity
      ctx.beginPath();ctx.ellipse(a,b,size,.25+size*.56*Math.abs(Math.sin(angle*1.72)),angle,0,6.29);ctx.fill()
    }
    for(const p of particles){
      const angle=p.phase+t*2.35,h=(p.y+11-(t*.98)%11)%11
      const x=p.x+t*.52+.37*Math.sin(angle),z=p.z+.29*Math.cos(angle)
      draw(x,h+land.height(x,z),z,angle,p.size,p.color,.89*smooth(h,0,.45)*(1-smooth(h,9.7,11)))
    }
    for(const p of debris){
      const age=t-p.t,h=age*(p.v-4.905*age)
      if(age<0||h<0)continue
      draw(p.x+age*p.dx,p.y+h,p.z+age*p.dz,age*10+p.v,2.4,p.color,.88)
    }
    ctx.restore()
  }
}

