// Three short stereo gusts. The second moves from right to left.
import fs from 'node:fs'
const rate=44100,buffer=Buffer.alloc(Math.ceil(rate*48.51)*4)
let seed=3871
const noise=()=>((seed=seed*16807%2147483647)/2147483647)*2-1
for(const [index,frame] of [239,557,784].entries()){
 const crackles=Array.from({length:29},()=>[noise()*.39,.006+Math.abs(noise())*.021])
 let low=0,slow=0,prev=0
 for(let i=-rate;i<rate;i++){
  const t=i/rate,r=noise(),pan=(index===1?-1:1)*Math.tanh(t*4)*.74
  low+=(r-low)*(.11+.05*Math.cos(t*7));slow+=(low-slow)*.022
  const brush=crackles.reduce((v,[a,d])=>v+.0022*Math.exp(-(((t-a)/d)**2)),0)
  const wind=(low-slow)*.061*Math.exp(-13*t*t)+(r-prev)*brush
  prev=r
  const j=(frame*1470+i)*4
  buffer.writeInt16LE(wind*24000*Math.sqrt(1-pan),j)
  buffer.writeInt16LE(wind*24000*Math.sqrt(1+pan),j+2)
 }
}
// Low, filtered stereo gust layer following the same pulse as the ferns.
let low=0,slow=0
for(let j=0;j<buffer.length;j+=4){
 const t=j/(4*rate),pulse=.5+.5*Math.sin(2.14*t+.84*Math.sin(1.53*t))
 const fade=Math.min(1,t*3,(48.51-t)*2)
 low+=(noise()-low)*.067;slow+=(low-slow)*.017
 const wind=(low-slow)*fade*(280+1600*pulse**3)
 for(const offset of [0,2])buffer.writeInt16LE(buffer.readInt16LE(j+offset)+wind*(1+(offset-1)*.29*Math.sin(t*1.8)),j+offset)
}
fs.writeFileSync(new URL('out/gusts.raw',import.meta.url),buffer)
