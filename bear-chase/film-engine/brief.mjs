import {templates} from './director.mjs'
import {habitat} from './habitat.mjs'
export function buildScene(brief,template){
 if(!brief||Array.isArray(brief)||typeof brief!=='object')throw Error('Expected a direction object')
 if(brief.events&&!Array.isArray(brief.events))throw Error('Events must be a list')
 // A destination or an explicit walk is a travel request. Empty direction
 // means a living idle, including when events or weather are supplied.
 const action=brief.action??(brief.to||brief.gesture||brief.continuous||brief.uphill||brief.wipe?'walk':'idle')
 if(!['idle','walk','roam','flee','hide','backRun','lookRun','runTurn'].includes(action))throw Error('Unknown action '+action)
 const walking=['walk','roam'].includes(action)
 const variant=['backRun','lookRun','runTurn'].includes(action)?action:undefined
 const goal=({backRun:'flee',lookRun:'flee',runTurn:'rest',idle:'rest',walk:'travel',roam:'travel',flee:'flee',hide:'hide'})[action]
 const adaptive=!brief.gesture&&!brief.to&&brief.continuous!==false
 const pursuit=brief.animals?.some(a=>a.mode==='pursue'||a.hazard>0)
 const horizon=brief.duration??(action==='runTurn'?3.5:pursuit||goal==='flee'||variant?3:8)
 const continuous=brief.continuous??(walking&&!brief.to&&!brief.gesture)
 if(!walking&&(brief.wipe||brief.uphill||continuous))throw Error('Moving direction requires a walk')
 const shot=structuredClone(template)
 delete shot.edit
 shot.cast.length=1
 const {
   season='summer',seed=459,landscape='track',creek=false,objects=[],from=[0,2.6],to=[0,-1.25],
   pace=1.44,gesture=null,duration=horizon,animals=[],title='Forest encounter'
 }=brief
 const at=p=>[p[0],.018,p[1]]
 shot.responsive=true;shot.title=title;shot.duration=duration
 Object.assign(shot.forest,{season,landscape,seed,creek,objects})
 delete shot.marksFX
 const lead=shot.cast[0]
 delete lead.autonomy
 delete lead.trail
 delete lead.load
 delete lead.mass
 if(!adaptive&&(variant||['hide','flee'].includes(action)||brief.ground||brief.load!=null||brief.friction!=null||brief.mass!=null||pursuit))
   throw Error('Use a free goal without an end mark or gesture for adaptive motion')
 if(!Number.isFinite(pace)||pace<=0||!Number.isFinite(duration)||duration<2||duration>120)throw Error('Invalid pace or duration')
 delete shot.forest.ground
 delete shot.forest.friction
 if(brief.ground!==undefined)shot.forest.ground=structuredClone(brief.ground)
 if(brief.friction!==undefined)shot.forest.friction=brief.friction
 if(adaptive){
   lead.autonomy={goal,pace,...(variant?{variant}:{})}
   if(brief.load!==undefined)lead.load=brief.load
   if(brief.mass!==undefined)lead.mass=brief.mass
 }
 delete lead.intent
 delete lead.layers
 delete lead.stimuli
 lead.attention=true
 if(brief.events?.length)lead.stimuli=structuredClone(brief.events)
 if(brief.grade!==undefined)shot.forest.grade=brief.grade
 if(brief.uphill){
   shot.forest.bearing=Math.atan2(to[0]-from[0],to[1]-from[1])
   shot.forest.grade=Math.abs(brief.grade??.12)
 }
 if(walking&&(brief.wipe||brief.exertion))lead.intent={wipe:!!brief.wipe,exertion:brief.exertion??0}
 if(continuous){
   if(gesture)throw Error('A finishing gesture needs a visible end to the walk')
   shot.edit={follow:lead.id}
 }
 if(gesture==='look'&&!animals.length)throw Error('ระบุตัวที่ต้องการให้มอง')
 const follow=continuous&&!brief.from&&!brief.to
 const land=follow||animals.some(a=>a.auto)?habitat(shot.forest):null
 lead.position=at(from);lead.yaw=Math.atan2(to[0]-from[0],to[1]-from[1])
 shot.marks={destination:at(to)}
 shot.beats=walking?[{actor:lead.id,id:'travel',at:0,action:'walk',speed:pace,target:'destination'}]:[]
 if(follow)planTrail(shot,land,duration)
 if(adaptive){
   if(goal==='flee'&&!brief.from){
     const terrain=land??habitat(shot.forest)
     const start=Math.min(4.6,duration*pace),a=terrain.trailPoint(start),b=terrain.trailPoint(start-1)
     lead.position=at(a)
     lead.yaw=Math.atan2(b[0]-a[0],b[1]-a[1])
     if(variant==='backRun')lead.yaw+=Math.PI
     if(!pursuit){
       // Leave handles for acceleration. Select the cut from measured
       // speed, after simulation, keeping a continuous running stride.
       shot.duration=duration+1.5
       shot.edit={follow:lead.id,frames:Math.round(duration*30)}
     }
   }
   if(walking){
     if(!follow)walkingEdit(shot,pace,duration)
     shot.beats[0].continuous=true
   }
 }
 if(brief.pcx)addScooter(shot,brief.pcx)
 addAnimals(shot,animals,land)
 if(gesture)shot.beats.push({actor:lead.id,id:'signal',action:gesture,...(walking?{after:'travel'}:{at:0}),duration:1.8,...(animals.length?{target:shot.cast[1].id}:{})})
 const stillAt=Math.min(brief.stillAt??(variant||pursuit?duration*.46:2.5),duration-.2)
 shot.review={type:'environment',stillAt,proofAt:brief.proofAt??Math.max(0,Math.min(duration-2,Math.hypot(from[0]-to[0],from[1]-to[1])/pace-.1)),
   poseStills:[.2,stillAt,duration-.3],mustSee:['Red camper, pack and grip at V4 scale','Check foot contact, changes in pace and clear sight lines',...animals.map((a,i)=>shot.cast[i+1].id+' responds by '+(a.mode??'approach')+(a.retreatOn?' and retreats on '+a.retreatOn:''))],
   exclusions:['No spinning in place or paths through obstacles']}
 if(continuous){
   shot.review.stillAt=brief.stillAt??(follow?duration/2:1)
   shot.review.proofAt=brief.proofAt??(follow?Math.max(0,duration/2-1):0)
   shot.review.poseStills=[.1,shot.review.stillAt]
   shot.review.mustSee.push('Already moving on entry, supporting foot and direction continuous through exit')
 }
 if(action==='idle'){
   shot.review.mustSee[1]='Relaxed posture with weight on the feet and unforced breathing'
   shot.review.proofAt=brief.proofAt??0
 }
 if(lead.autonomy&&goal!=='rest'){
   shot.review.mustSee[1]='Check path choice, balance, contact, and any change of gait in response to surroundings'
   shot.review.proofAt=brief.proofAt??Math.max(0,duration/2-1)
   if(goal==='hide')shot.review.mustSee.push('Verify actual occlusion from the source before calling a location sheltered')
 }
 if(variant){
   shot.review.mustSee.push('Check '+variant+' direction, root and contacts on the original camper rig')
   shot.review.proofAt=brief.proofAt??Math.max(0,duration/2-1)
 }
 if(brief.pcx)shot.review.mustSee.push('Check parked PCX against ground and obstacle clearance')
 if(brief.wipe)shot.review.mustSee.push('Forearm wipes the forehead during an uninterrupted stride')
 return shot
}
function addScooter(shot,spec){
 const {position=[1.52,.4],yaw=0}=spec===true?{}:spec
 if(!Array.isArray(position)||position.length!==2||![...position,yaw].every(Number.isFinite))
   throw Error('PCX needs a ground position [x,z] and yaw in radians')
 const [x,z]=position
 const y=habitat(shot.forest).height(x,z)
 shot.props=shot.props.filter(p=>p.id!=='parkedPcx')
 shot.props.push({asset:'pcx',id:'parkedPcx',position:[x,y+.005,z],yaw,grounded:true})
}

function addAnimals(shot,animals,land){
 const lead=shot.cast[0],at=p=>[p[0],.018,p[1]]
 for(const spec of animals){
  let i=1
  while(shot.cast.some(a=>a.id==='animal'+i))i++
  const {id='animal'+i,template='wolf',auto,start:requested,mode='approach',retreatOn,...options}=spec
  let start=requested
  const rig=templates[template]
  if(!rig)throw Error('Unknown animal '+template)
  if(auto&&!start&&mode==='pursue'){
    const behind=(lead.height??templates[lead.template].height)*1.7+(rig.reach??0)
    start=[lead.position[0]-Math.sin(lead.yaw)*behind,lead.position[2]-Math.cos(lead.yaw)*behind]
    if(rig.reach&&lead.trail){
      const along=start[0]*Math.sin(land.bearing)+start[1]*Math.cos(land.bearing)
      start=land.trailPoint(along)
    }
  }
  if(auto&&!start){
    const front=(lead.height??templates[lead.template].height)*2.35
    start=[lead.position[0]+Math.sin(lead.yaw)*front,lead.position[2]+Math.cos(lead.yaw)*front]
  }
  if(auto&&start){
    function open(x,z){
      return land.clearance(x,z)>Math.max(.66,rig.radius+.12)&&shot.cast.every(a=>Math.hypot(x-a.position[0],z-a.position[2])>1.15)
    }
    if(!open(...start)){
      let found
      for(let step=1;step<=12&&!found;step++)for(let n=0;n<16;n++){
        const x=start[0]+.15*step*Math.cos(n*Math.PI/8),z=start[1]+.15*step*Math.sin(n*Math.PI/8)
        if(open(x,z)){found=[x,z];break}
      }
      start=found
    }
  }
  if(!start)throw Error('Supply the animal start, not a timed route')
  const yaw=Math.atan2(lead.position[0]-start[0],lead.position[2]-start[1])
  const {hazard,noise,...reaction}=options
  if(rig.reach&&auto)reaction.range??=Math.max(7,rig.height*3.5)
  shot.cast.push({template,id,position:at(start),yaw,hazard,noise,react:{mode,target:lead.id,retreatOn,...reaction}})
 }
}

// Adding a stimulus preserves the current world, performer, ongoing goal,
// props and edit. The offline director re-solves the whole take.
export function directInput(brief,book,template){
 const environmental=Object.keys(brief).every(k=>['title','animals','gesture','events','ground','friction','pcx'].includes(k))
 const lead=book.cast[0],animals=brief.animals??[]
 const physics=brief.ground!=null||brief.friction!=null
 if(!environmental||brief.gesture||!(brief.events?.length||animals.length||physics||brief.pcx)||
    (!lead.autonomy&&(animals.length||physics)))return buildScene(brief,template)
 const next=structuredClone(book),role=next.cast[0]
 if(brief.events?.length){
   role.attention=true
   role.stimuli=[...(role.stimuli??[]),...structuredClone(brief.events)]
 }
 for(const k of ['ground','friction'])if(brief[k]!=null)next.forest[k]=structuredClone(brief[k])
 if(brief.pcx)addScooter(next,brief.pcx)
 if(animals.length){
   const n=next.cast.length
   addAnimals(next,animals,habitat(next.forest))
   for(const a of next.cast.slice(n))next.review.mustSee.push(a.id+' responds by '+a.react.mode)
 }
 return next
}

export function parseBrief(text){
 if(text.trim().startsWith('{')){
   const brief=JSON.parse(text)
   const allowed=new Set('action season duration landscape creek objects from to pace gesture animals title seed uphill grade load mass friction ground pcx wipe exertion events continuous stillAt proofAt'.split(' '))
   for(const key of Object.keys(brief))if(!allowed.has(key))throw Error('Unknown direction field '+key)
   return brief
 }
 const words=text.trim().replaceAll('เดินขึ้นเนิน','เดิน ขึ้นเนิน').replaceAll('แล้วเดินต่อ','เดินต่อ').split(/[\s,]+/),brief={animals:[],gesture:null,title:text||'พักตามธรรมชาติ'}
 for(const word of words){
  if(!word)continue
  if(['เดินไปเรื่อย','เดินไปเรื่อยๆ','เดินเรื่อยๆ','roam'].includes(word))brief.action='roam'
  else if(['วิ่งถอยหลัง','backRun'].includes(word))brief.action='backRun'
  else if(['วิ่งมองหลัง','วิ่งหันมองหลัง','lookRun'].includes(word))brief.action='lookRun'
  else if(['วิ่งกลับตัว','วิ่งแล้วกลับตัว','runTurn'].includes(word))brief.action='runTurn'
  else if(['ไดโนเสาร์ไล่','ทีเร็กซ์ไล่','trex'].includes(word))brief.animals.push({template:'trex',mode:'pursue',auto:true})
  else if(['มูส','กวางมูส','moose','มูสไล่'].includes(word))brief.animals.push({template:'moose',mode:word==='มูสไล่'?'pursue':'watch',auto:true})
  else if(['PCX','pcx','จอดรถ','พีซีเอ็กซ์'].includes(word))brief.pcx=true
  else if(['วิ่งหนี','หนี','flee'].includes(word))brief.action='flee'
  else if(['หาที่หลบ','หลบ','hide'].includes(word))brief.action='hide'
  else if(['เดิน','เดินตามทาง','เดินตาทาง','ตามทาง','เดินผ่าน','เดินต่อ','walk'].includes(word))brief.action='walk'
  else if(['พัก','ยืน','idle','ยืนพัก'].includes(word))brief.action='idle'
  else if(word==='ขึ้นเนิน'){brief.uphill=true;brief.action='walk'}
  else if(word==='เหนื่อยหน่อย'||word==='เหนื่อย')brief.exertion=word==='เหนื่อย'?.85:.5
  else if(word==='เช็ดหน้า'||word==='เช็ดเหงื่อ')brief.wipe=true
  else if(['เสียงซ้าย','เสียงขวา'].includes(word)){
    brief.events??=[]
    brief.events.push({kind:'sound',side:word==='เสียงซ้าย'?'left':'right'})
  }
  else if(word==='ทางแยก')brief.landscape='junction'
  else if(word==='ลำธาร')brief.creek=true
  else if(word==='หิมะ')brief.season='winter'
  else if(word==='ใบไม้ร่วง')brief.season='autumn'
  else if(word==='โบกมือ')brief.gesture='wave'
  else if(word==='มอง')brief.gesture='look'
  else if(word==='ถอย'){
   if(!brief.animals.length||!brief.gesture)throw Error('ระบุสัตว์และสัญญาณก่อนถอย')
   for(const a of brief.animals)a.retreatOn=brief.gesture
  }else if(word==='หมาป่าไล่'){
   brief.animals.push({auto:true,mode:'pursue'})
  }else if(['หมาป่าเข้าใกล้','หมาป่าตาม','หมาป่าหนี','หมาป่าเฝ้า'].includes(word)){
   const start=[[-2.24,-1.5],[2.2,-1.7],[-2.9,1.35],[2.85,1.45]][brief.animals.length]
   if(!start)throw Error('Specify more animals in a JSON brief with explicit start positions')
   brief.animals.push({start,auto:true,mode:({'หมาป่าเข้าใกล้':'approach','หมาป่าตาม':'follow','หมาป่าหนี':'flee','หมาป่าเฝ้า':'watch'})[word]})
  }else throw Error('Unknown direction '+word)
 }
 return brief
}

export function planTrail(shot,land,duration){
   const lead=shot.cast[0],pace=shot.beats[0].speed,at=p=>[p[0],.018,p[1]]
   land??=habitat(shot.forest)
   // Size the path to the requested screen time. Leave acceleration and
   // braking outside the edit and walk along this habitat's centreline.
   if(!(Number.isFinite(pace)&&pace>0&&duration>=2&&duration<=120))throw Error('Invalid travel pace or duration')
   const extra=pace/3.2+pace/2.5
   const length=pace*(duration+extra)
   const sign=shot.forest.grade>0?1:-1
   const count=Math.max(2,Math.ceil(length/2))
   const route=Array.from({length:count+1},(_,i)=>land.trailPoint(sign*length*(i/count-.5)))
   const [start,next]=route
   lead.position=at(start)
   lead.yaw=Math.atan2(next[0]-start[0],next[1]-start[1])
   lead.trail=route.slice(1,-1).map(at)
   shot.marks.destination=at(route.at(-1))
   shot.edit.frames=Math.round(duration*30)
   shot.duration=Math.ceil(duration*1.5+extra*2)
   if(lead.autonomy)walkingEdit(shot,pace,duration)
}

function walkingEdit(shot,pace,duration){
 const id=shot.cast[0].id,margin=Math.round(30*pace/2.6)
 shot.duration=duration+margin/30
 shot.edit={in:margin,out:margin+Math.round(duration*30),frames:Math.round(duration*30),movingIn:[id],movingOut:[id]}
}
