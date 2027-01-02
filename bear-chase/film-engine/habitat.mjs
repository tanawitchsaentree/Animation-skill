import * as T from 'three'
import {rng} from './rapids.mjs'
import {bank} from './creek.mjs'
import {depthAt} from './snowpack.mjs'
import {gridHeight} from './forest-depth.mjs'

// No camera, target or route may affect the physical set. Both consumers
// rebuild the same indexed triangles and instance transforms from the seed.
export function habitat(f){
 if(!Number.isInteger(f.seed)||!['track','junction'].includes(f.landscape)||f.seat)
   throw Error('Shared terrain requires a seeded track or junction without a legacy seat')
 const winter=f.season==='winter',depth=winter?(f.snowDepth??.19):0
 const rand=rng(f.seed),range=(a,b)=>a+(b-a)*rand(),smooth=T.MathUtils.smoothstep
 const grade=f.grade??0
 if(!Number.isFinite(grade)||Math.abs(grade)>.25)throw Error('Invalid trail grade')
 const bearing=f.bearing??0
 if(!Number.isFinite(bearing)||bearing&&f.landscape!=='track')throw Error('Invalid track bearing')
 const cos=Math.cos(bearing),sin=Math.sin(bearing)
 const along=(x,z)=>x*sin+z*cos
 const trail=f.landscape==='track'?(x,z)=>Math.abs(x*cos-z*sin+.43*Math.sin(along(x,z)*.54)):
   (x,z)=>Math.abs(Math.abs(x)-Math.max(0,-z)*.85)
 const trailPoint=u=>{
   if(f.landscape==='junction')return [Math.max(0,-u)*.85,u]
   const lateral=-.43*Math.sin(u*.54)
   return [u*sin+lateral*cos,u*cos-lateral*sin]
 }
 const water=(x,z)=>f.creek?bank(x,z):Infinity
 const geometry=new T.PlaneGeometry(65,70,370,390).rotateX(-Math.PI/2).translate(0,0,-17)
 const p=geometry.attributes.position
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),a=trail(x,z)
   const rise=smooth(a,.78,5)*(.39+.14*Math.sin(x*2+z)+.09*Math.cos(z*3)+Math.abs(x)*.078)+Math.max(0,-z-6)*.09
   const drift=winter?depthAt(x,z,depth)+.135*smooth(a,.38,1.45):0
   const y=rise+drift+.009*(rand()-.5)+grade*T.MathUtils.clamp(along(x,z),-6,6)
   p.setY(i,f.creek?T.MathUtils.lerp(-.59,y,smooth(water(x,z),-.27,.46)):y)
 }
 const height=gridHeight(geometry),objects=[],solids=[]
 function add(kind,x,z,r,h,yaw){
   if(!['pine','rock'].includes(kind)||![x,z,r,h,yaw].every(Number.isFinite)||r<=0||h<=0)throw Error('Invalid habitat object')
   const o={kind,x,z,r,h,y:height(x,z),yaw}
   objects.push(o)
   if(kind==='pine'||h>.12)solids.push({...o,r:kind==='pine'?r:r*1.19})
 }
 for(let i=0;i<420;i++){
   const x=range(-18,18),z=range(-39,17)
   if(water(x,z)<.75||trail(x,z)<1.6||Math.hypot(x,z)<3.75||(z>0&&Math.abs(x)<4.5))continue
   const h=range(4,11)
   const r=h*range(.016,.027),yaw=rand()*6
   if(f.canopy&&Math.abs(x)<7.6&&z>-4.8&&z<h+3.5)continue
   add('pine',x,z,r,h,yaw)
 }
 for(let i=0;i<2450;i++){
   const x=range(-11,11),z=range(-21,17)
   if(water(x,z)<.7)continue
   const r=trail(x,z)<1.18?range(.01,.041):.033+rand()**21*.51
   const size=f.canopy&&Math.abs(z)<2.1?Math.min(.065,r):r
   add('rock',x,z,size,size*range(.65,1.1),rand()*6)
 }
 if(f.foreground){
   const {azimuth:a,center:c}=f.foreground
   for(const [u,d,h] of [[-3.79,10.25,5.2],[3.96,10.9,5.58],[-2.52,12.6,4.5]])
    add('pine',c+Math.cos(a)*u+Math.sin(a)*d,Math.cos(a)*d-Math.sin(a)*u,.136,h,.1)
 }
 for(const o of f.objects??[])add(o.kind,o.x,o.z,o.r,o.h,o.yaw??0)
 for(const o of f.footprints??[])solids.push({...o,y:height(o.x,o.z)})
 const bins=new Map(),key=(x,z)=>Math.floor(x)*1024+Math.floor(z)
 for(const o of solids){
   const margin=o.r+1.5
   for(let i=Math.floor(o.x-margin);i<=o.x+margin;i++)for(let j=Math.floor(o.z-margin);j<=o.z+margin;j++){
    const k=key(i,j)
    if(!bins.has(k))bins.set(k,[])
    bins.get(k).push(o)
   }
 }
 function clearance(x,z){
   let gap=Math.min(32.5-Math.abs(x),35-Math.abs(z+17),water(x,z)-.42)
   for(const o of bins.get(key(x,z))??[])gap=Math.min(gap,Math.hypot(x-o.x,z-o.z)-o.r)
   return gap
 }
 function visible(a,b){
   const n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.07)
   for(let i=1;i<n;i++){
    const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t
    if(height(x,z)>y)return false
    for(const o of bins.get(key(x,z))??[])if(o.y+o.h>y&&Math.hypot(x-o.x,z-o.z)<o.r)return false
   }
   return true
 }
 function walkable(){
   const ix=geometry.index.array,out=[]
   for(let i=0;i<ix.length;i+=3){
    const a=ix[i],c=ix[i+1],b=ix[i+2]
    const x=(p.getX(a)+p.getX(b)+p.getX(c))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(c))/3
    if(clearance(x,z)>.16)out.push(a,c,b)
   }
   return new Uint32Array(out)
 }
 return {height,geometry,objects,solids,visible,clearance,walkable,water,depth,bearing,trailPoint}
}
