import {readFile,writeFile} from 'node:fs/promises'
const base=JSON.parse(await readFile(new URL('../ensemble.json',import.meta.url)))
const walk=(target,at,speed)=>({action:'walk',at,target,speed})
const look=(target,duration)=>({action:'look',target,duration})
const scan=duration=>({action:'play',clip:'scan',duration})
const use=(action,duration)=>({action,duration})
for(const [id,title,duration,stillAt,proofAt,poseStills,beats,goal] of [
 ['01','เดินไปเรื่อย ๆ',16,7.3,6,[2,13],[{...scan(4.7),at:0},walk('left',5,.97),scan(3),look('fork',1.8)],'Follow the left trail, stop and look back'],
 ['02','เดินตามลำธาร',14,6,4,[1.7,10],[{...look('bend',2.3),at:0},walk('bank',2.4,.79),look('water',3),look('rocks',3)],'Approach the creek on dry ground and look downstream'],
 ['03','หยุดตั้งหลักและส่งสัญญาณ',28,12,11,[4,21,26],[{...scan(2.5),at:0},use('read',5.8),use('call',8.5),look('left',2),use('whistle',4.5),use('wave',3.6)],'Read phone, call and demonstrate signalling at the same fork']
]){
 const scene={...base,title:id+' • '+title,duration,lighting:{...base.lighting,scatter:.00165,fillIntensity:1.48,keyIntensity:7.7},forest:{...base.forest,creek:true,haze:.0042},
 review:{type:'environment',stillAt,proofAt,poseStills,mustSee:['Single red hiker, visible fork and rocky creek',goal]},
 cast:[{template:'camper',id:'hiker',position:[0,.018,0],yaw:0,coat:'#ff3521'}],
 props:base.props.map(p=>p.owner?{...p,owner:'hiker'}:p),
 marks:{fork:[0,1.45,0],left:[-3.27,0,3.8],bank:[1.92,0,2.3],bend:[4,0,-2],water:[4,0,2],rocks:[4,0,6]},
 beats:beats.map((b,i)=>({id:'beat'+i,actor:'hiker',...(b.at==null?{after:'beat'+(i-1)}:{}),...b}))}
 await writeFile(new URL(id+'.json',import.meta.url),JSON.stringify(scene,null,2)+'\n')
}
