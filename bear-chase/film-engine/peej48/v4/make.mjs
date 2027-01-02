import fs from 'node:fs'
for(const id of 'ABCD'){
 const dir='BC'.includes(id)?'v3':'film'
 const shot=JSON.parse(fs.readFileSync('peej48/'+dir+'/'+id+'.json'))
 shot.cast[0].grip=true
 const azimuth=(id==='C'?14:17)*Math.PI/180
 shot.camera.position=[shot.camera.target[0]+34*Math.sin(azimuth),34.75,34*Math.cos(azimuth)]
 shot.forest.foreground={azimuth,center:shot.camera.target[0]}
 shot.review.mustSee.push('Oblique wide lens with soft front boughs, sunlit midground and distant canopy')
 shot.forest.wind={speed:2.35,bursts:4.2,start:[0,239,557,784]['ABCD'.indexOf(id)]/30}
 shot.review.mustSee.push('Relaxed wrists, curved fingers and wind-driven foliage')
 if(id==='D')Object.assign(shot.review,{poseStills:[3,16,20],proofAt:5.35})
 const cue={A:['question',3.16,1.04,'Head',[27,-27],.18],B:['alert',1.64,.79,'Head',[-30,-22],-.51],D:['signal',19.52,1.05,'RightHand',[9,-3],-.41]}[id]
 if(cue){
   const [kind,at,duration,bone,offset,tilt]=cue
   shot.marksFX=[{actor:'hiker',kind,at,duration,bone,offset,tilt}]
   shot.review.poseStills.push(at+.34)
   shot.review.mustSee.push(kind+' accent visible without covering the actor')
 }
 if(id==='A')shot.review.proofAt=2.53
 fs.writeFileSync('peej48/v4/'+id+'.json',JSON.stringify(shot,null,2))
}
