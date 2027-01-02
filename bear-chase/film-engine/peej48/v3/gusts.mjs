// Three short stereo gusts. The second moves from right to left.
import fs from 'node:fs'
const rate=44100,buffer=Buffer.alloc(Math.ceil(rate*27.2)*4)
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
fs.writeFileSync(new URL('out/gusts.raw',import.meta.url),buffer)
