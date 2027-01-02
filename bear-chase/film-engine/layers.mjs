// Optional camper wardrobe and cold-weather performance. Times are in shot seconds.
// Clips supply weight transfer. Reach keys are actor-local, with a separate elbow pole.
import * as T from 'three'
import {solveArm,seatAt} from './body-ik.mjs'
import {fitPack} from './performance.mjs'
import {gust} from './wind.mjs'
const pos=o=>o.getWorldPosition(new T.Vector3())
const rot=o=>o.getWorldQuaternion(new T.Quaternion())
const s=T.MathUtils.smoothstep
const V=(...args)=>new T.Vector3(...args)
export function layers(scene,pivot,pack,c,sim,id,rig,land,weather){
 const bone=n=>pivot.getObjectByName(n)
 const chest=bone('Spine02'), neck=bone('neck'), head=bone('Head')
 const {arms,hips,local,legs,movePelvis}=rig
 pack.traverse(m=>{if(m.isMesh)m.castShadow=true})
 const collar=new T.Group()
 scene.add(collar)
 function cloth(parent,w,h,d,color){
   const obj=new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshStandardMaterial({color,roughness:.96}))
   obj.scale.set(w,h,d);obj.castShadow=true;obj.receiveShadow=true;parent.add(obj)
   return obj
 }
 // Sewn front panel narrows to the slider at the bottom of the opening.
 const panel=new T.PlaneGeometry(1,1,10,16)
 const pp=panel.attributes.position
 for(let i=0;i<pp.count;i++){
   const x=pp.getX(i)*2,u=.5-pp.getY(i)
   pp.setXYZ(i,x*(1-u*.83),-u,.012*Math.sin(x*8+u*4)-.027*x*x)
 }
 panel.computeVertexNormals()
 const lining=new T.Mesh(panel,new T.MeshStandardMaterial({side:T.DoubleSide,roughness:1}))
 collar.add(lining)
 const bands=[]
 for(let i=0;i<3;i++){
   const band=new T.Mesh(new T.TorusGeometry(.126,.034,10,36),new T.MeshStandardMaterial({color:[0xb24d14,0xd77820,0xe99937][i]}))
   band.rotation.set(1.38+.07*i,0,.1)
   band.position.set(0,-.056+.034*i,.004)
   collar.add(band);bands.push(band)
 }
 const slider=cloth(collar,.014,.027,.013,0xf8cf76)
 const seam=cloth(collar,.009,.21,.01,0x251e21)
 function knit(color){
   const group=new T.Group()
   const geo=new T.PlaneGeometry(2,2,18,20)
   const p=geo.attributes.position
   for(let j=0;j<p.count;j++){
     const x=p.getX(j),y=p.getY(j)
     p.setXYZ(j,x*(.78+.22*s(y,.2,.64)),y-.09*x*x+.027*Math.cos(7*x),.095*Math.sin(8*x-y)-.19*x*x+.043*Math.sin(7*y+x))
   }
   geo.computeVertexNormals()
   const patch=new T.Mesh(geo,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.98}))
   group.add(patch)
   for(const sign of [-1,1]){
     const sleeve=cloth(group,.206,.84,.27,color)
     sleeve.position.set(.9*sign,-.15,-.12)
     sleeve.rotation.z=.15*sign
   }
   scene.add(group)
   return group
 }
 const folded=knit(0xe89932),fabric=knit(0x255267)
 let haze=null
 if(typeof document!=='undefined'){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=64
 const g=canvas.getContext('2d'),gradient=g.createRadialGradient(32,32,0,32,32,32)
 for(const [x,a] of [[0,.98],[.47,.52],[1,0]])gradient.addColorStop(x,'rgba(249,253,255,'+a+')')
 g.fillStyle=gradient;g.fillRect(0,0,64,64)
 haze=new T.CanvasTexture(canvas)
 }
 function mist(){
   const obj=new T.Sprite(new T.SpriteMaterial({map:haze,transparent:true,depthWrite:false,toneMapped:false}))
   scene.add(obj)
   return obj
 }
 const steam=Array.from({length:13},mist)
 const wind=c.spindrift?Array.from({length:58},mist):[]
 const {fps}=sim
 const at=t=>sim.frames[T.MathUtils.clamp(Math.round(t*fps),0,sim.frames.length-1)][id]
 const leg=legs[0].length,reach=arms[1].length
 const rest=c.rest&&at(c.rest[0]),seat=rest&&seatAt(land,V(...rest.position),rest.yaw,leg*2)
 const anchor=at(c.pack?.[0]??c.change?.[0]??0)
 const offset=(...xyz)=>V(...xyz).applyAxisAngle(V(0,1,0),anchor.yaw)
 const stash=new T.Quaternion().setFromAxisAngle(V(0,1,0),anchor.yaw)
 const base=V(...anchor.position).add(offset(-reach*.48,0,reach*.66))
 const bounds=new T.Box3().setFromObject(pack)
 const bottom=pack.position.y-bounds.min.y,handle=bounds.max.y-pack.position.y
 base.y=land.height(base.x,base.z)+bottom
 const breathOrigins=new Map()
 return (state,t,feet,motion)=>{
   const pulse=([a,b],edge=.33)=>{const r=Math.min(edge,(b-a)/2);return s(t,a,a+r)*(1-s(t,b-r,b))}
   const pulses=(keys,rise)=>Math.max(0,...(keys??[]).map(k=>pulse(k,rise)))
   const shiver=pulses(c.cold,.38),wipe=pulses(c.wipe,.66),check=pulses(c.nape,.68)
   const scan=(c.scan??[]).reduce((v,k)=>v+k[2]*pulse(k,.57),0)
   const wrap=c.wrap?pulse(c.wrap,.38):0
   const changing=c.change?pulse(c.change,.38):0
   const swap=c.change?s(t,...c.change):Number(!!c.dry)
   const quiver=(Math.sin(34.2*t)+.4*Math.sin(47*t))*shiver*(.66+.32*Math.sin(5*t))
   let closed=c.zip?.[0]?.[2]??1,zipHand=0
   for(const key of c.zip??[]){
     const [a,b,from,to]=key
     if(t>=a)closed=T.MathUtils.lerp(from,to,s((t-a)/(b-a),.31,.74))
     zipHand=Math.max(zipHand,pulse(key,.27*(b-a)))
   }
   let down=0,grasp=0,seatWeight=0,lean=0
   if(c.pack){
     const [a,b,d,e]=c.pack
     const carry=(u,v)=>s((t-u)/(v-u),.2,.8)
     down=carry(a,b)*(1-carry(d,e))
     grasp=Math.max(pulse([a,b],(b-a)*.2),pulse([d,e],(e-d)*.2))
   }
   if(seat){
     const [a,b,d,e]=c.rest
     const sit=s(t,a,b),rise=s(t,d,e)
     seatWeight=sit*(1-rise)
     // Lean forward before taking weight off the seat and before sitting.
     lean=.43*Math.sin(Math.PI*sit)+.58*Math.sin(Math.PI*s(t,d-(e-d)*.15,d+(e-d)*.76))
     const target=seat.clone().add(V(0,leg*.20,0))
     const center=pos(hips).lerp(target,seatWeight)
     center.addScaledVector(local(0,0,leg*.13),Math.sin(Math.PI*rise))
     if(seatWeight>0)movePelvis(center,feet)
   }

   // Estimate the shortfall at the low grip. Keep both boots on the
   // support plane and use the available knee travel before reaching.
   const low=base.clone().add(V(0,handle,0))
   const demand=Math.max(down*grasp,changing)
   if(demand>0){
     const delta=low.clone().sub(pos(arms[1].hip))
     const excess=Math.max(0,delta.length()-reach*.85)
     const sink=Math.min(leg*.64,excess*1.18)*demand
     const shift=V(delta.x,0,delta.z).multiplyScalar(.24*demand)
     const center=pos(hips).add(shift).addScaledVector(local(0,0,-1),sink*.21)
     center.y-=sink
     movePelvis(center,feet)
     lean+=Math.min(.86,excess/leg*1.8)*demand
   }
   bone('Spine01').rotateX(lean+.12*seatWeight)
   chest.rotateX(.185*shiver+.04*quiver+.12*zipHand+.2*check+.1*changing+(c.lean??0)*s(state.speed,0,1.12))
   chest.rotateY(.22*scan-.21*grasp)
   chest.rotateZ(.038*quiver)
   head.rotateX(.28*zipHand+.23*check+.32*changing+.14*shiver-.16*wipe+.2*grasp)
   head.rotateY(.73*scan+.3*check)
   neck.rotateY(.23*scan)
   const top=pos(neck),up=top.clone().sub(pos(hips)).normalize()
   const side=pos(arms[0].hip).sub(pos(arms[1].hip)).normalize()
   const front=V().crossVectors(side,up).normalize()
   const torso=(x,y,z)=>top.clone().addScaledVector(side,x).addScaledVector(up,y).addScaledVector(front,z)
   collar.position.copy(top)
   collar.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side,front.clone().cross(side),front))
   const garment=c.change?s(swap,.25,.88):Number(!!c.dry)
   const volume=garment*(c.wrap?.72+.42*s(t,...c.wrap):.72)
   for(const [j,band] of bands.entries()){
     band.visible=volume>.01
     band.scale.set(volume*(1.23-j*.065),volume*(1.11-j*.06),volume)
   }
   const aperture=1-closed
   lining.material.color.set(0x274051).lerp(new T.Color(0xc67a2c),garment)
   lining.position.set(0,-.041,.143)
   lining.scale.set(.022+.111*aperture,.053+.372*aperture,1)
   slider.position.set(0,-.076-aperture*.376,.164)
   seam.position.set(0,slider.position.y-.186*closed,.154)
   seam.scale.y=.186*closed

   fitPack(pivot,pack,motion)
   const onBack=pack.position.clone(),arc=Math.sin(Math.PI*down)
   const desiredPack=onBack.clone().lerp(base,down).add(local(-reach*.55*arc,reach*.06*arc,reach*.07*arc))
   const packGrip=local(-.035*(1-down),handle*(.45+.55*down),0)
   const strap=desiredPack.clone().add(packGrip)
   pack.quaternion.slerp(stash,down)
   const contacts=[]
   const transfer=s(swap,.12,.88)
   const fresh=low.clone().add(local(-.045,.045,0)).lerp(torso(-.13,-.16,.2),transfer)
   const wet=torso(.16,-.19,.2).lerp(low.clone().add(local(.2,.07,-.04)),transfer)
   // Priorities are explicit. One effector owns the active grip at a time.
   for(const [k,arm] of arms.entries()){
     const sign=k?-1:1
     let target=pos(arm.ankle),weight=0,kind='free'
     const aim=(name,p,w)=>{
       if(!w)return
       const sum=w+weight*(1-w)
       target.lerp(p,w/sum)
       if(w>=weight*(1-w))kind=name
       weight=sum
     }
     aim('thigh',pos(legs[k].knee).add(local(.025*sign,.1,-.08)),seatWeight)
     aim('cold',torso(-sign*.145,-.135+.035*Math.sin(t*8+k)+.014*quiver,.12),shiver)
     aim('collar',torso(.154*sign,-.106+.052*Math.sin(6*t+k),.143),wrap)
     if(k){
       aim('wipe',pos(head).add(local(-.09,.1,.15)),wipe)
       aim('nape',torso(-.04,.1,-.13),check)
       aim('zip',pos(slider).addScaledVector(side,-.048),zipHand)
     }else{
       aim('brace',torso(.131,-.266,.194),zipHand*.87)
       aim('brace',torso(.11,-.14,.19),check*.73)
     }
     aim(k?'dry':'wet',k?fresh:wet,changing)
     if(k)aim('pack',strap,grasp)
     if(k&&check>0)target.addScaledVector(local(.12,.1,.95),reach*.42*Math.sin(check*Math.PI))
     const pole=local(sign*(.7+check),-1,-.32-.58*check)
     const error=solveArm(arm,target,pole,weight,1/fps)
     contacts.push({kind,weight,error,goal:target.toArray()})
   }
   const wrist=arms.map(a=>pos(a.ankle))
   // During transfer the handle is constrained to the solved hand. Anchor
   // the pack on terrain on release. No independent flight between poses.
   const held=s(grasp,.84,1)
   pack.position.copy(desiredPack).lerp(wrist[1].clone().sub(packGrip),held)
   const clothActive=changing>0
   fabric.visible=folded.visible=clothActive
   if(clothActive){
     folded.position.copy(wrist[1]).add(local(.11,-.09,0))
     folded.scale.set(.207,.177+.126*transfer,.174).multiplyScalar(changing)
     folded.quaternion.copy(pivot.quaternion)
     folded.rotateX(.27*(transfer-.3))
     fabric.position.copy(wrist[0]).add(local(-.1,-.09,0))
     fabric.scale.set(.155,.197,.154).multiplyScalar(changing)
   }
   const mouth=pos(head).add(local(.015,.015,.148))
   const exhale=Math.max(-100,...(c.breath??[]).filter(v=>v<=t))
   const since=t-exhale
   const drift=weather?gust(t+weather.start,weather):c.spindrift?1.44:.96
   for(const [j,o] of steam.entries()){
     const u=since-j*.024
     o.visible=u>=0&&u<1.22
     if(!o.visible)continue
     const key=exhale+'/'+j
     if(!breathOrigins.has(key))breathOrigins.set(key,{p:mouth.clone(),q:pivot.quaternion.clone()})
     const start=breathOrigins.get(key)
     o.position.copy(start.p).add(V(.035*Math.sin(j*43)+u*(.23+.042*Math.sin(j)),.20*u+.1*u*u+.047*Math.sin(j*12),.55*(1-Math.exp(-2.9*u))).applyQuaternion(start.q))
     o.position.x+=u*drift
     o.scale.setScalar(.112+u*.52)
     o.material.opacity=.117*s(u,0,.18)*(1-s(u,.26,1.22))
   }
   for(const [j,o] of wind.entries()){
     const travel=t*3.25+.61*Math.sin(t*2.8)+j*1.768
     o.position.set(travel%17-8.5,.69+.47*Math.sin(j*8.5+t*.69),4.2*Math.sin(j*99)+.5*Math.sin(t*2.5+j))
     o.scale.set(1.48+.84*Math.sin(j*13),.13+.085*Math.sin(j),1)
     o.material.opacity=(.25+.14*Math.sin(1.48*t+j*.14))*(.38+.62*shiver)
   }
   return contacts
 }
}
