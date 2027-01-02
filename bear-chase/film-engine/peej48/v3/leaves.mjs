import {chromium} from 'playwright'
import fs from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.FILM_CHROMIUM,args:['--single-process']})
try{
 const page=await browser.newPage()
 await page.evaluate(()=>{
 const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
 const sheets=['#747f2e','#435e27','#c9741b','#c8a139','#985223'].map((color,k)=>{
   const s=make(900,740),c=s.getContext('2d')
   c.translate(450,370)
   c.beginPath()
   for(let i=0;i<=800;i++){
     const a=i*Math.PI/400,x=430*Math.cos(a)
     const w=Math.abs(Math.sin(a)), lobes=(k===2||k===4)?1+.19*Math.sin(8*a+.2)*w+.088*Math.sin(16*a):1
     const y=(k===1?142:k===4?258:211)*Math.sin(a)*Math.pow(w,.72)*(1-.28*Math.cos(a))*lobes*(1+.043*Math.sin(66*a))
     c.lineTo(x,y+40*Math.sin(x/146))
   }
   c.closePath();c.clip()
   const g=c.createLinearGradient(75,-340,-30,340)
   ;['#c4b348',color,'#283911',color,'#293b1a'].forEach((v,i)=>g.addColorStop([0,.43,.505,.6,1][i],v))
   c.fillStyle=g;c.fillRect(-450,-370,900,740)
   for(let i=-9;i<9;i++)for(const sign of [-1,1]){
     const x=45*i
     c.strokeStyle='#e7dc854f';c.lineWidth=3;c.beginPath();c.moveTo(x,40*Math.sin(x/146));c.quadraticCurveTo(x+85,105*sign,x+137,360*sign);c.stroke()
     for(let j=0;j<24;j++){
       const y=j*15*sign
       c.strokeStyle='#dbea8632';c.lineWidth=1.4;c.beginPath();c.moveTo(x+j*6,y);c.lineTo(x+j*6+39,y+45*sign);c.stroke()
     }
   }
   c.beginPath();c.moveTo(-440,-6);c.bezierCurveTo(-75,-129,90,129,440,5);c.strokeStyle='#c7bf6c';c.lineWidth=6;c.stroke()
   for(let i=0;i<4500;i++){
     const x=420*Math.sin(i*334.3),y=300*Math.sin(i*87.03)
     c.fillStyle=i%3?'#2019001f':'#ffcf4938'
     c.fillRect(x,y,3+(i%11),1+i%4)
   }
   return s
 })
 const canvas=make(720,1280),c=canvas.getContext('2d')
 let seed=7931
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const groups=Array.from({length:3},(_,g)=>Array.from({length:94},(_,j)=>{
   const layer=j/94
   return {depth:layer,x:(rnd()-.5)*1160,y:(rnd()-.5)*1540,r:rnd()*6.28,
   speed:1.03+.49*layer,rotation:(rnd()-.5)*8.6,flutter:4.5+rnd()*7.2,
   scale:.032+.224*layer**3+.038*rnd(),tone:Math.floor(rnd()*5)}
 }))
 window.frame=([i,g])=>{
  c.clearRect(0,0,720,1280)
  const u=(i-24)/24,dir=g===1?-1:1
  for(const l of groups[g]){
    const {depth,x,y,r,speed,rotation,flutter,scale,tone}=l
    const a=flutter*u+r,tilt=Math.cos(a)
    const X=360+dir*(x+u*speed*1480+Math.sin(a*.41)*70+y*.23)
    const Y=640+y+(g===1?-1:1)*u*380+Math.sin(a*.63)*95+u*u*135
    const p=scale*(1+.16*Math.sin(a*.47))
    if(X< -p*600||X>720+p*600||Y< -p*600||Y>1280+p*600)continue
    c.save();c.translate(X,Y);c.rotate(r+rotation*u+.28*Math.cos(a*.68))
    c.scale(p,p);c.transform(1,0,Math.sin(a)*.24,tilt,0,0)
    c.globalAlpha=Math.min(1,(1-Math.abs(u))*5)*(.75+.25*depth)
    c.beginPath();c.moveTo(-407,-14);c.quadraticCurveTo(-476,-8,-560,60);c.lineWidth=9;c.strokeStyle='#715022';c.stroke()
    c.drawImage(sheets[tone],-450,-370);c.restore()
  }
  return canvas.toDataURL().split(',')[1]
 }
 })
 for(let g=0;g<3;g++){
 const dir='peej48/v3/out/wind'+g
 fs.mkdirSync(dir,{recursive:true})
 for(let i=0;i<49;i++)fs.writeFileSync(dir+'/'+i+'.png',Buffer.from(await page.evaluate(j=>window.frame(j),[i,g]),'base64'))
 }
}finally{await browser.close()}
