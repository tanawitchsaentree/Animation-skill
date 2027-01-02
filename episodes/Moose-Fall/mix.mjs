import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const ff='../../bear-chase/node_modules/.bin/ffmpeg'

const rate=44100,n=55*rate
const fx=[new Float32Array(n),new Float32Array(n)]
const {PI,sin,exp,cos,sqrt}=Math
let seed=317
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function noise(start,len,amp,pan,low,high,shape,travel=0){
 let lo=0,hi=0
 const first=Math.round(start*rate)
 for(let j=0;j<len*rate;j++){
   let u=j/(len*rate),i=first+j
   hi+=(rnd()*2-1-hi)*high
   lo+=(hi-lo)*low
   if(i<0||i>=n)continue
   const env=shape?Math.min(1,u*65)*exp(-u*shape):sin(PI*u)**2
   const value=(hi-lo)*amp*env
   const bal=Math.max(-.85,Math.min(.85,pan+travel*(u-.5)))
   fx[0][i]+=value*sqrt(.5-bal*.47)
   fx[1][i]+=value*sqrt(.5+bal*.47)
 }
}
function note(t,d,hz,amp,pan=0,slide=0,attack=.011,decay=4){
 const first=Math.round(t*rate)
 let phase=0
 for(let j=0;j<d*rate&&first+j<n;j++){
   const u=j/(d*rate),dt=j/rate
   phase+=2*PI*(hz+slide*Math.exp(-u*9))/rate
   const vol=amp*Math.min(1,dt/attack)*Math.exp(-decay*u)*(1-u*u)
   const s=vol*(sin(phase)+.34*sin(phase*2.005)+.12*sin(phase*3.01))
   for(let k=0;k<2;k++)if(first+j>=0)fx[k][first+j]+=s*sqrt(.5+(k-.5)*pan)
 }
}
function step(t,pan,mass,force=1){
 const g=force*(.9+.2*rnd())
 noise(t,.255,(mass?.15:.065)*g,pan,.013,.095,8)
 noise(t+.014,.27,.035*g,pan,.161,.79,6)
 for(let k=0;k<18;k++)noise(t+.015+.13*rnd()**2,.006+.022*rnd(),.023*g,pan,.16,.81,5)
 if(mass){
   note(t,.22,62+9*rnd(),.101*g,pan,76,.004,7)
   note(t+.014,.11,132,.032*g,pan,31)
 }
}
let offset=0
for(const key of 'ABCDEFG'){
 const shot=JSON.parse(fs.readFileSync(key+'.json'))
 const steps=JSON.parse(fs.readFileSync('out/'+key+'/steps.json'))
 for(const who of ['bull','hiker']){
  const animal=who==='bull'
  let last=-1
  const frames=steps[who]
  for(const [i,[x,z,speed,action,phase]] of frames.entries()){
   if(speed<.5)continue
   const interval=animal?(action==='run'?.3:.5):(action==='run'?.365:.51)
   const beat=Math.floor(phase/interval)
   if(beat===last)continue
   last=beat
   const time=offset+i/30,pan=x*.112
   step(time,pan,animal,animal?Math.min(1.02,.45+speed*.085):.78)
   if(animal&&action==='run')step(time+.078,pan,true,.48)
  }
 }
 if(shot.acting.stamp)step(offset+shot.acting.stamp-shot.edit.in/30,-.11,true,1.46)
 offset+=(shot.edit.out-shot.edit.in)/30
}
// Layer leaves, low wind, distant bird calls and sparse plucked notes.
for(let i=0;i<29;i++){
 const t=-1.8+i*2
 noise(t,4.6,.057+.028*rnd(),sin(i)*.54,.002,.028,0,.52)
 noise(t+.2,3.65,.009,.41*cos(i),.044,.174,0,-.47)
}
for(const t of [7.62,10.94,14.93,17.54,20.42,28.73,31.38,38.36,46.68,49.31,51.37]){
 for(let k=0;k<2;k++)note(t+.18*k,.185,2130+620*rnd(),.005,-.53+.54*k,-630,.047,2.1)
}
for(const t of [1.77,7.38,19.03,28.4,33.85,40.92,49.04,52.56]){
 noise(t-.19,.55,.056,.1,.012,.095,0,1.34)
}
for(const t of [1.4,5.24,21.52,27.36,36.36,41.49,52.74]){
 noise(t-.05,.72,.129,-.06,.008,.077,4)
 noise(t,.36,.033,-.08,.082,.34,5)
}
step(41.53,.04,true,1.14)
noise(41.97,.63,.19,.1,.008,.134,5)
noise(42.13,.79,.066,.17,.22,.76,4)
note(42,.4,47,.134,.09,63)
for(const [t,f] of [[.05,147],[.36,220],[.71,293],[1.46,73],[2.73,392],[2.92,294],[4.91,147],[5.25,98],[7.8,220],[8.18,330],[8.7,392],[10.2,440],[11.59,196],[12.03,147],[13.62,330],[14.02,247],[15.29,196],[17.32,165],[17.58,220],[18,294],[19.43,147],[20.13,220],[21.47,131],[22.17,165],[23.71,110],[24.57,147],[25.34,196],[26.1,220],[26.79,247],[27.37,73],[29,220],[30.32,294],[31.84,330],[33.54,147],[34.22,110],[34.51,165],[34.83,220],[35.13,294],[35.42,330],[36.37,73],[37.6,392],[37.79,294],[39.8,110],[40.26,98],[41.06,73],[43.5,146],[46.18,196],[47.8,220],[49.46,294],[49.72,330],[50.24,392],[51.34,220],[52.74,147],[53.23,220],[53.76,294],[54.32,147]]){
 note(t,.74,f,f<160?.049:.03,.12,3,.005,4.6)
 note(t+.06,1.2,2*f,.006,-.31,1,.011,4)
 noise(t,.062,.012,0,.032,.32,6)
}
// Short woodwind-like answers when the two look around the trunk.
for(const t of [2.78,37.78,54.13]){
 note(t,.19,588,.067,-.12,-260,.022,2.24)
 note(t+.128,.25,817,.049,.08,-228,.024,2.81)
}
const pcm=Buffer.alloc(n*4)
for(let i=0;i<n;i++){
 const edge=Math.max(0,Math.min(1,i/(rate*.048),(n-i)/(rate*.46)))
 for(let k=0;k<2;k++)pcm.writeInt16LE(Math.round(31500*Math.tanh(fx[k][i])*edge),4*i+2*k)
}
fs.writeFileSync('out/foley.raw',pcm)
execFileSync(ff,['-y','-loglevel','error','-i','Mek.mp3','-f','s16le','-ar','44100','-ac','2','-i','out/foley.raw','-filter_complex','[0:a]pan=stereo|c0=c0|c1=c0,apad,atrim=duration=55,volume=2.1[vo];[1:a]volume=3.85[bed];[vo][bed]amix=inputs=2:duration=first,aresample=44100,alimiter=limit=0.94:level=0:attack=3:release=75,atrim=duration=55','-c:a','pcm_s16le','out/mix.wav'])
