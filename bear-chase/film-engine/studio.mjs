import {propHash,verifyProp,decodeProp} from './project-props.mjs'
import {direct,gestures} from './director.mjs'
import {seasonFor} from './seasons.mjs'
import {simulate} from './simulator.mjs'
import {start} from './viewer.mjs'
import {planReview} from './framing.mjs'
const {source:original,library,soles,credits}=window.kit
const $=id=>document.getElementById(id)
let book,view,last='',sim,busy=false
const labels={walk:'เดิน',look:'หันมอง',point:'ชี้',nod:'พยักหน้า',wave:'โบกมือ',read:'ดูมือถือ',call:'โทรศัพท์',whistle:'เป่านกหวีด',play:'เล่นท่า'}
const clipLabels={stand:'ยืน',scan:'มองรอบตัว'}
function status(msg,error=false){
  $('message').textContent=msg;$('message').className=error?'alert':''
}
function changed(){
  $('png').disabled=true
  $('source').value=JSON.stringify(book,null,2)
  status('เปลี่ยนบทแล้ว กดตรวจภาพนิ่งเพื่อดูผล')
}
function el(parent,tag,text,cls){
  const n=document.createElement(tag);n.textContent=text??'';n.className=cls??'';parent.append(n);return n
}
function field(row,title,value,fn,options){
  const n=el(row,options?'select':'input')
  n.title=title;n.setAttribute('aria-label',title)
  if(options)for(const [k,v] of Object.entries(options))el(n,'option',v).value=k
  else {n.type=typeof value==='number'?'number':title==='สีเสื้อ'?'color':'text';if(n.type==='number')n.step='.1'}
  n.value=value
  n.onchange=()=>{fn(n.type==='number'?n.valueAsNumber:n.value);changed();edit()}
}
const list=xs=>Object.fromEntries(xs.map(x=>[x,x]))
function button(row,text,fn){
  el(row,'button',text,text==='×'?'remove':'').onclick=()=>{fn();changed();edit()}
}
function fresh(prefix,ids){let i=1;while(ids.includes(prefix+i))i++;return prefix+i}
function coords(row,p){
  for(const [i,k] of [[0,'X'],[2,'Z']])field(row,k,p[i],v=>p[i]=v)
}
function edit(){
  $('title').value=book.title??'ทางแยก'
  $('set').value=book.forest?.season??'stage'
  $('depthLabel').hidden=book.forest?.season!=='winter'
  $('depth').value=Math.round((book.forest?.snowDepth??.19)*100)
  $('duration').value=book.duration
  $('scrub').max=$('time').max=book.duration-.1
  for(const id of ['cast','marks','beats','props'])$(id).replaceChildren()
  const ids=book.cast.map(r=>r.id),marks=Object.keys(book.marks)
  for(const role of book.cast){
    const row=el($('cast'),'div')
    field(row,'ชื่อบท',role.id,v=>{
      if(!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(v)||ids.includes(v)||marks.includes(v)){alert('ใช้ชื่อภาษาอังกฤษที่ไม่ซ้ำ');return}
      for(const o of [...book.cast,...book.beats,...book.props])for(const k of ['clone','actor','near','target','owner'])if(o[k]===role.id)o[k]=v
      role.id=v
    })
    field(row,'สีเสื้อ',role.coat??'#d15432',v=>role.coat=v)
    coords(row,role.position)
    field(row,'ท่าเริ่ม',role.initial??'stand',v=>role.initial=v,clipLabels)
    button(row,'โคลน',()=>{
      const [x,y,z]=role.position
      book.cast.push({clone:role.id,id:fresh('actor',ids),coat:'#46dfdd',position:[x-1.35,y,z+.45]})
    })
    if(ids.length>1)button(row,'×',()=>{
      if(book.cast.some(r=>r.clone===role.id)){alert('ยังมีนักแสดงที่ใช้คนนี้เป็นต้นแบบ');return}
      book.cast=book.cast.filter(r=>r!==role)
      book.beats=book.beats.filter(b=>b.actor!==role.id)
      book.props=book.props.filter(p=>p.owner!==role.id)
    })
  }
  for(const [id,p] of Object.entries(book.marks)){
    const row=el($('marks'),'div');el(row,'span',id,'id');coords(row,p)
    button(row,'×',()=>delete book.marks[id])
  }
  $('addMark').onclick=()=>{book.marks[fresh('mark',marks)]=[0,0,0];changed();edit()}
  for(const prop of book.props.filter(p=>p.asset.startsWith('local_'))){
    const row=el($('props'),'div')
    el(row,'span',prop.id,'id')
    coords(row,prop.position)
    field(row,'ขนาด',prop.scale??1,v=>prop.scale=v)
    field(row,'องศา',Math.round((prop.yaw??0)*180/Math.PI),v=>prop.yaw=v*Math.PI/180)
    button(row,'โคลน',()=>{
      const copy=structuredClone(prop)
      copy.id=fresh('prop',book.props.map(p=>p.id));copy.position[0]+=1;book.props.push(copy)
    })
    button(row,'×',()=>{
      book.props=book.props.filter(p=>p!==prop)
      if(!book.props.some(p=>p.asset===prop.asset))delete book.localProps[prop.asset]
    })
  }
  const earlier={time:'ตามเวลา'}
  for(const b of book.beats){
    const row=el($('beats'),'div')
    el(row,'span',b.id,'id')
    field(row,'ผู้แสดง',b.actor,v=>b.actor=v,list(ids))
    field(row,'การกระทำ',b.action,v=>{
      b.action=v;delete b.target;delete b.clip
      if(v==='play')b.clip='scan'
      if(v==='walk'||v==='point')b.target=marks[0]
      if(v==='look')b.target=ids.find(x=>x!==b.actor)??marks[0]
    },labels)
    if(b.action==='play')field(row,'คลิป',b.clip,v=>b.clip=v,clipLabels)
    else if(!['read','call','whistle'].includes(b.action))
      field(row,'เป้าหมาย',b.target??'',v=>b.target=v||undefined,{'':'เลือกเป้า',...list(b.action==='walk'?marks:marks.concat(ids.filter(id=>id!==b.actor)))})
    const starts={...earlier}
    for(const name of ids)if(name!==b.actor)starts['near:'+name]='ใกล้ '+name
    field(row,'เริ่มเมื่อ',b.near?'near:'+b.near:b.after??'time',v=>{
      delete b.at;delete b.after;delete b.near;delete b.range;delete b.delay
      if(v==='time')b.at=0
      else if(v.startsWith('near:')){b.near=v.slice(5);b.range=3}
      else b.after=v
    },starts)
    if(b.near){field(row,'ระยะ (เมตร)',b.range,v=>b.range=v);el(row,'small','ม.')}
    const start=b.after||b.near?'delay':'at',length=b.action==='walk'?'speed':'duration'
    field(row,start,b[start]??0,v=>b[start]=v)
    field(row,length,b[length]??(length==='speed'?1.38:2),v=>b[length]=v)
    el(row,'small',length==='speed'?'ม./วิ':'วิ')
    button(row,'×',()=>book.beats.splice(book.beats.indexOf(b),1))
    earlier[b.id]='หลัง '+b.id
  }
  $('source').value=JSON.stringify(book,null,2)
}
function load(data){
  const candidate=structuredClone(data)
  if(!Array.isArray(candidate.cast)||!candidate.cast.length||!Array.isArray(candidate.beats)||!candidate.marks||!Array.isArray(candidate.props))throw Error('Expected a studio cast, props, marks and beats')
  book=candidate;edit()
  $('time').value=$('scrub').value=Math.max(0,Math.min(book.duration-.1,book.review?.stillAt??0))
  changed()
}
$('model').onchange=async()=>{
  try{
    const file=$('model').files[0]
    if(!file||file.size>32*1024*1024)throw Error('GLB สูงสุด 32 MiB')
    const raw=new Uint8Array(await file.arrayBuffer())
    verifyProp(raw)
    const sha256=await propHash(raw),asset='local_'+sha256.slice(0,16)
    const reader=new FileReader()
    const bytes=await new Promise((resolve,reject)=>{
      reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(file)
    })
    book.localProps??={}
    book.localProps[asset]={sha256,bytes}
    book.props.push({id:fresh('prop',book.props.map(p=>p.id)),asset,position:[0,0,1.5]})
    changed();edit()
  }catch(e){status(e.message,true)}
  $('model').value=''
}
$('credits').textContent=credits
$('title').onchange=()=>{book.title=$('title').value;changed()}
$('depth').onchange=()=>{book.forest.snowDepth=+$('depth').value/100;changed()}
$('duration').onchange=()=>{book.duration=+$('duration').value;changed();edit()}
$('set').onchange=()=>{
  const value=$('set').value
  if(value==='stage')delete book.forest
  else book.forest={...original.forest,...book.forest,season:value}
  book.stage[0].visible=value==='stage'
  book.props=book.props.filter(p=>p.id!=='pine')
  if(book.forest)book.props.push(structuredClone(original.props.find(p=>p.id==='pine')))
  changed();edit()
}
$('add').onclick=()=>{
  const prev=book.beats.at(-1)
  book.beats.push({id:fresh('cue',book.beats.map(b=>b.id)),actor:book.cast[0].id,action:'wave',duration:2,...(prev?{after:prev.id}:{at:0})})
  changed();edit()
}
$('empty').onclick=()=>{
  if(!confirm('เริ่มเรื่องใหม่ด้วยนักแสดงหนึ่งคน?'))return
  const bare=structuredClone(original)
  bare.title='เรื่องใหม่';bare.cast.length=1;bare.cast[0].position=[0,.018,0];bare.cast[0].yaw=0
  bare.props=[];bare.beats=[];bare.marks={};delete bare.forest
  bare.stage[0].visible=true;bare.review.mustSee=['Standing performer and staging marks']
  load(bare)
}
$('reset').onclick=()=>{if(confirm('คืนบทเริ่มต้นและทิ้งการแก้ไขที่ยังไม่บันทึก?'))load(original)}
$('apply').onclick=()=>{try{load(JSON.parse($('source').value))}catch(e){status(e.message,true)}}
$('upload').onchange=async()=>{try{load(JSON.parse(await $('upload').files[0].text()))}catch(e){status(e.message,true)}}
function download(name,blob){
  const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)
}
function script(){
  const source=structuredClone(book)
  for(const b of source.beats){
    const asset={read:'trail-phone',call:'trail-phone',whistle:'trail-whistle'}[b.action]
    if(asset&&!source.props.some(p=>p.asset===asset&&p.owner===b.actor))
      source.props.push({id:b.actor+'_'+b.action,asset,owner:b.actor,position:[0,0,0]})
  }
  source.review.stillAt=Math.min(source.duration-.1,Math.max(0,+$('time').value))
  source.review.proofAt=Math.max(0,Math.min(source.review.proofAt,source.duration-2))
  source.review.poseStills=source.review.poseStills?.filter(t=>t<source.duration)??[]
  return source
}
$('save').onclick=()=>download('scene.json',new Blob([JSON.stringify(script(),null,2)],{type:'application/json'}))
$('png').onclick=()=>$('screen').querySelector('canvas').toBlob(b=>download('still-'+$('time').value+'.png',b))
async function draw(){
  if(busy)return
  busy=true;$('draw').disabled=$('png').disabled=true
  try{
    const source=script(),key=JSON.stringify(book)
    if(last!==key){
      status('กำลังคำนวณเส้นทาง ท่าทาง และแสง…')
      const shot=direct(source)
      if(!Number.isFinite(shot.duration)||shot.duration<3||shot.duration>120||shot.actors.length>16||shot.camera.width!==720||shot.camera.height!==1280)throw Error('ใช้ 3–120 วินาที สูงสุด 16 คน ขนาด 720×1280')
      seasonFor(shot)
      for(const actor of shot.actors){
        const rig=library[actor.asset]
        if(!rig)throw Error('Missing rig '+actor.asset)
        for(const a of [actor.initial,...shot.cues.filter(c=>c.actor===actor.id&&c.clip).map(c=>c.clip)])
          if(!rig.clips[a])throw Error('Missing motion '+a)
        actor.strides=Object.fromEntries(Object.entries(rig.clips).filter(([,c])=>c.metres).map(([n,c])=>[n,{metres:c.metres*(actor.scale??1),seconds:c.duration}]))
      }
      const bound={...library}
      for(const [id,asset] of Object.entries(shot.localProps??{})){
        await decodeProp(id,asset)
        bound[id]={bytes:asset.bytes,clips:{}}
      }
      for(const p of shot.props)if(!bound[p.asset])throw Error('Missing prop '+p.asset)
      const result=await simulate(shot,soles)
      planReview(shot,result)
      view?.dispose();last=''
      view=await start({shot,library:bound,sim:result},$('screen'),true)
      sim=result;last=key
      $('events').textContent=sim.events.filter(e=>e.type==='finished').map(e=>e.time.toFixed(2)+' s   '+e.actor+'  ·  '+e.beat).join('\n')
    }
    const t=+$('time').value
    if(t<0||t>=source.duration)throw Error('เวลาอยู่นอกช่วงของบท')
    view.draw(Math.floor(t*sim.fps))
    $('png').disabled=false
    status(source.cast.length+' คน  ·  '+source.beats.length+' คิว  ·  '+t+' วินาที')
  }catch(e){status(e.message,true);console.error(e)}
  finally{busy=false;$('draw').disabled=false}
}
$('scrub').oninput=()=>{$('time').value=$('scrub').value;$('png').disabled=true}
$('time').oninput=()=>{$('scrub').value=$('time').value;$('png').disabled=true}
$('draw').onclick=draw
load(original)
draw()
