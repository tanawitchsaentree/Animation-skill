import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {buildScene} from '../../bear-chase/film-engine/brief.mjs'
import {createHash} from 'node:crypto'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const engine='../../bear-chase/film-engine/'
const template=JSON.parse(fs.readFileSync(engine+'peej48/v4/A.json'))
const registry=JSON.parse(fs.readFileSync(engine+'library.json'))
for(const asset of Object.values(registry)){
 asset.model=engine+asset.model
 for(const c of Object.values(asset.clips??{}))for(const k of ['source','path'])if(c[k])c[k]=engine+c[k]
}
registry.fescue={model:'grass.glb',kind:'prop',sha256:createHash('sha256').update(fs.readFileSync('grass.glb')).digest('hex')}
const save=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n')
save('library.json',registry)
const xyz=([x,z])=>[x,.018,z]
const tree=(x,z,r=.53,h=7.6)=>({kind:'pine',x,z,r,h})
const stone=(x,z,r,h)=>({kind:'rock',x,z,r,h})
function stage(code,count,seed,bearing,human,deer,objects,lead,proof){
 const s=buildScene({season:'autumn',duration:(count+lead)/30,seed,objects},template)
 s.duration+=4;s.forest.canopy=true;s.title=code;s.library='library.json'
 s.props=s.props.filter(p=>['pine','rucksack'].includes(p.id))
 s.props.push({id:'grass',asset:'fescue',position:[0,-30,0]})
 Object.assign(s.forest,{bearing,haze:.005})
 delete s.forest.wind
 const h=s.cast[0]
 delete h.autonomy
 h.position=xyz(human);h.yaw=human[2];h.stimuli=[]
 s.cast.push({template:'moose',id:'bull',position:xyz(deer),yaw:deer[2]})
 s.edit={in:lead,out:lead+count}
 const beats={A:'Running pursuit into cover and a puzzled pause',B:'Hiker spots bull and gives it room',C:'Ears swivel and hoof stamps',D:'Retreat and locate tree and boulder',E:'Charge and escape behind barrier',F:'Fall onto side and shield head until departure',G:'Return to the landmark and run to cover'}
 s.review={type:'environment',stillAt:proof+.8,proofAt:proof,mustSee:[beats[code],'Autumn understorey and continuous motion','Red camper, dark moose and legible silhouettes'],exclusions:['Spins, skating, vegetation over faces']}
 s.beats=[];s.marks={};s.marksFX=[]
 s.review.poseStills={A:[.12,1.45,2.7,4.3,6.5],B:[.3,4.2,8.8],C:[.44,5.8,8.16],D:[1.1,3.34],E:[.4,1.78,3.24,5.3],F:[.21,.62,1.18,2.55,6.4],G:[1.35,3.28,4.8,5.7]}[code]
 return s
}
function go(s,actor,to,speed,at=0,clip='walk'){
 const id='move'+s.beats.length,target='end'+s.beats.length
 s.marks[target]=xyz(to)
 s.beats.push({actor,id,at,action:'walk',target,speed,clip})
}
function watch(s,at,duration){s.beats.push({actor:'hiker',id:'glance'+s.beats.length,at,action:'look',target:'bull',duration})}
function ink(s,at,kind='alert',actor='hiker',duration=.63){
 s.marksFX.push({actor,at,kind,bone:actor==='hiker'?'Head':'ElkScull_043',offset:[6,-28],duration,tilt:.12})
}
function charge(code,count,lead,start,seed,dir=1){
 const s=stage(code,count,seed,dir*1.545,[(lead?-4.35:-2.40)*dir,.05,dir*1.54],[(lead?-5.91:-5.06)*dir,-.48,dir*1.42],[tree(1.65*dir,-.54),stone(4.68*dir,-2.4,.89,1.4)],lead,start+.55)
 go(s,'hiker',[3.10*dir,-.08],3.42,start,'run')
 go(s,'bull',[-.25*dir,-.52],6.8,start+(lead?.34:.47),'run')
 watch(s,start+3.75,2.7)
 delete s.beats.at(-1).at;s.beats.at(-1).after='move0'
 ink(s,start+.85);ink(s,start+3.37,'question','bull',.86)
 s.acting={chase:true,peek:start+3.84,stamp:start+5.85}
 return s
}
const A=charge('A',228,21,0,459)
const B=stage('B',348,449,-.58,[-2.92,4.52,2.65],[4.05,-4.63,-1.4],[stone(-2,-2.9,.81,.76)],20,3.6)
go(B,'hiker',[.36,-.32],1.39)
go(B,'bull',[2.43,-4.33],1.38,2.92)
watch(B,5.68,3.2);ink(B,4.67)
B.acting={survey:8.85}
const C=stage('C',282,379,1.25,[3.66,1,-1.88],[-3.78,-1.18,1.27],[stone(-1.1,-3.15,.86,1.2)],0,7.4)
go(C,'bull',[-1.79,-.51],1.54,0)
watch(C,.3,2.7);ink(C,3.1,'question')
C.acting={warn:4.85,stamp:8.15}
ink(C,8.21);ink(C,8.06,'alert','bull',.42)
const D=stage('D',162,419,1.22,[.25,0,1.29],[-3.04,-1.16,1.27],[tree(3.39,-.51),stone(-.75,-2.99,.97,1.42)],0,.6)
go(D,'hiker',[2.54,1.17],1.15,0)
D.cast[0].backpedal=true
D.acting={scan:2.66}
const E=charge('E',210,0,.36,423,-1)
E.cast[0].yaw=-1.54
E.acting.warn=.01
const F=stage('F',246,474,1.39,[.15,.59,-1.83],[-6.6,-.77,1.34],[stone(2.8,-3.72,.78,.9)],24,.03)
go(F,'bull',[4.26,-.24],6.8,0,'run')
go(F,'bull',[8,.91],1.55,5.23)
F.acting={impact:true}
const G=charge('G',174,0,1.42,459)
G.acting.warn=.28
for(const s of [A,B,C,D,E,F,G]){
 s.acting.person='hiker';s.acting.animal='bull'
 save(s.title+'.json',s)
}

