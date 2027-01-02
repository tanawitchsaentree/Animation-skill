import fs from 'node:fs'
const base=JSON.parse(fs.readFileSync('fork58/01.json'))
const scan=duration=>({action:'play',clip:'scan',duration}),look=(target,duration)=>({action:'look',target,duration}),walk=(target,speed)=>({action:'walk',target,speed})
for(const [id,set,duration,stillAt,proofAt,poseStills,goal,start,end,beats] of [
 ['A','junction',7.967,4,1,[.2,7.5],'Approach dry fork and scan both branches',[0,2.6],[0,0],[walk('goal',1.08),scan(3.1),look('left',1.8)]],
 ['B','track',10.6,4,3,[.2,8.5],'Single path between pines and a backward glance',[0,2.6],[0,-2.7],[walk('goal',1.04),scan(2.5),look('back',1.9)]],
 ['C','gorge',7.567,4.4,2.2,[.2,6.9],'Downstream cascade and hiker stopping on dry left bank',[0,-2],[0,1],[look('bend',1.3),walk('goal',1.1),look('rocks',2.05)]],
 ['D','junction',22.4,8.9,5.5,[3,16,20],'Phone to ear then signal at original fork',[0,0],[0,0],[scan(1.3),{action:'read',duration:4.9},{action:'call',duration:7.7},look('left',1),{action:'whistle',duration:3.5},{action:'wave',duration:3.5}]]
]){
 const s=structuredClone(base)
 s.props.push({id:'rucksack',asset:'trail-pack',position:[0,0,0],owner:'hiker'})
 s.title=set;s.duration=duration
 s.review={type:'environment',stillAt,proofAt,poseStills,mustSee:['One red camper with backpack at locked 45 degrees',goal],exclusions:['No animals, rescuer or crossing the river']}
 const x=id==='C'?2.25:0
 s.camera={...s.camera,position:[x,34.75,34],target:[x,.75,0],fov:23}
 s.forest={...s.forest,creek:false,landscape:set,seed:id==='B'?281:id==='C'?529:459}
 s.cast[0].position=[start[0],.018,start[1]];s.cast[0].yaw=id==='B'||id==='A'?Math.PI:0
 Object.assign(s.marks,{goal:[end[0],0,end[1]],back:[0,1.3,5],left:[-3,1.4,-3.5]})
 s.beats=beats.map((b,i)=>({actor:'hiker',id:'b'+i,...(i?{after:'b'+(i-1)}:{at:0}),...b}))
 fs.writeFileSync('peej48/film/'+id+'.json',JSON.stringify(s,null,2))
}
