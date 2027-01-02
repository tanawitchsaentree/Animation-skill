import {chromium} from 'playwright'
import fs from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.FILM_CHROMIUM,args:['--single-process']})
try{
 const page=await browser.newPage()
 await page.evaluate(()=>{
 const make=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
 const sheets=['#747f2e','#435e27','#ca8c29','#819343','#697429'].map((color,k)=>{
   const s=make(900,740),c=s.getContext('2d')
   c.translate(450,370)
   c.beginPath()
   for(let i=0;i<=800;i++){
     const a=i*Math.PI/400,x=430*Math.cos(a),y=335*Math.sin(a)*(1-.18*Math.cos(a))*(1+.017*Math.cos(94*a))
     c.lineTo(x,y+22*Math.sin(x/115))
   }
   c.closePath();c.clip()
   const g=c.createLinearGradient(75,-340,-30,340)
   ;['#c4b348',color,'#283911',color,'#293b1a'].forEach((v,i)=>g.addColorStop([0,.43,.505,.6,1][i],v))
   c.fillStyle=g;c.fillRect(-450,-370,900,740)
   for(let i=-9;i<9;i++)for(const sign of [-1,1]){
     const x=45*i
     c.strokeStyle='#e7dc854f';c.lineWidth=3;c.beginPath();c.moveTo(x,22*Math.sin(x/115));c.quadraticCurveTo(x+85,105*sign,x+137,360*sign);c.stroke()
     for(let j=0;j<24;j++){
       const y=j*15*sign
       c.strokeStyle='#dbea8632';c.lineWidth=1.4;c.beginPath();c.moveTo(x+j*6,y);c.lineTo(x+j*6+39,y+45*sign);c.stroke()
     }
   }
   c.beginPath();c.moveTo(-440,14);c.bezierCurveTo(-70,-63,90,63,440,-14);c.strokeStyle='#c7bf6c';c.lineWidth=8;c.stroke()
   return s
 })
 const canvas=make(720,1280),c=canvas.getContext('2d')
 window.frame=(i)=>{
  c.clearRect(0,0,720,1280)
  const u=(i-12)/12
  if(i>0&&i<24)for(let j=0;j<14;j++){
    const near=j===13
    c.save();c.translate(360+u*2500+(near?0:Math.cos(1.73*j)*940),640+u*600+(near?0:Math.sin(j*2.1)*690))
    c.rotate((near?-.55:j*.83)+u*.59)
    let scale=near?3.7:.25+j*.067
    c.scale(scale,scale*(near?1:.65+.35*Math.cos(i*.28+j)))
    c.drawImage(sheets[j%5],-450,-370);c.restore()
  }
  if(i===11||i===12)if(!c.getImageData(0,0,720,1280).data.every((v,j)=>j%4!==3||v===255))throw Error('uncovered cut')
  return canvas.toDataURL().split(',')[1]
 }
 })
 fs.mkdirSync('peej48/film/out/leaves',{recursive:true})
 for(let i=0;i<25;i++)fs.writeFileSync('peej48/film/out/leaves/'+i+'.png',Buffer.from(await page.evaluate(j=>window.frame(j),i),'base64'))
}finally{await browser.close()}
