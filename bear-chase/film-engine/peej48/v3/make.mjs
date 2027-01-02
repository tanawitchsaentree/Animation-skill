import fs from 'node:fs'
for(const id of ['B','C']){
 const s=JSON.parse(fs.readFileSync('peej48/film/'+id+'.json'))
 const bank=id==='C'
 s.review={type:'environment',stillAt:bank?4.4:1.97,proofAt:bank?.75:1,poseStills:bank?[.3,1.65,3.8,5.1,6.8]:[.6,1.5,2.34,3.1,7],mustSee:bank?['Seated camper on stone with knees bent and feet on land','Three staggered robin flight paths above the current','Water depth and rock spray at the ledge']:['One rabbit bounding across single path ahead of walker','Boot support and backpack visible against forest'],exclusions:['No water crossing or extra people']}
 if(bank){
  s.lighting.scatter=.00086;s.lighting.fillIntensity=1.29;s.lighting.keyIntensity=6.45;s.forest.haze=.0034
  s.cast[0].position=[.58,.018,.45];s.cast[0].yaw=1.29
  s.cast[0].seat={at:.85,seconds:1.48,height:.46,back:.405}
  s.forest.seat=[.078,.46,.305]
  s.marks.pool=[4,-.4,1.35]
  s.beats=[{id:'watch',actor:'hiker',at:0,action:'look',target:'pool',duration:7.5}]
  for(const [i,start] of [1.42,1.93,2.39].entries()){
   const x=[-.6,.68,.05][i]
   s.cast.push({id:'robin'+i,template:'robin',position:[3+i,3,-9],offset:.27*i,flight:{at:start,seconds:4.4,points:[[5+x,3,-17],[4+x,2.4,-8],[3+x,1.75,-1],[4.6+x,2.2,5],[3+x,3.5,10],[1+x,4.7,19],[0,6,25]]}})
  }
 }else{
  s.cast.push({id:'rabbit',template:'rabbit',position:[-3.1,.015,-1.77],yaw:1.4,bounds:{at:.86,period:.425,hops:6,finish:[3.25,.015,-1.05]}})
 }
 fs.writeFileSync('peej48/v3/'+id+'.json',JSON.stringify(s,null,2))
}
