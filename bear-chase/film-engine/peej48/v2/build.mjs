import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const downloads='../../../../../../', dest=downloads+'animation test/Peej-48-v2'
const voice=downloads+fs.readdirSync(downloads).find(n=>n.startsWith('ElevenLabs_2026-12-31T05_28_43_Peej'))
const pcm=execFileSync('../../../node_modules/.bin/ffmpeg',['-loglevel','error','-i',voice,'-ar','8000','-f','s16le','-'])
const wave=Array.from({length:600},(_,i)=>{
 let peak=0
 for(let j=Math.floor(i*pcm.length/1200);j<Math.floor((i+1)*pcm.length/1200);j++)peak=Math.max(peak,Math.abs(pcm.readInt16LE(2*j)))
 return Math.round(100*Math.sqrt(peak/32768))
})
const html=fs.readFileSync('board.html','utf8').replace('@audio',fs.readFileSync(voice).toString('base64')).replace('@wave',JSON.stringify(wave)).replace('@data',fs.readFileSync('story.json','utf8')).replace(/@img\((.*?)\)/g,(_,f)=>fs.readFileSync(f).toString('base64'))
fs.writeFileSync(dest+'.html',html)
const browser=await chromium.launch({executablePath:process.env.FILM_CHROMIUM,args:['--single-process']})
try{
const page=await browser.newPage({viewport:{width:1440,height:900},offline:true})
page.on('pageerror',e=>console.error(e))
await page.goto(pathToFileURL(resolve(dest+'.html')).href)
await page.screenshot({path:'/tmp/board48v2.png'})
await page.emulateMedia({media:'print'})
await page.screenshot({path:dest+'.png',fullPage:true})
await page.emulateMedia({media:'screen'})
await page.click('#play')
await page.waitForFunction(()=>document.querySelector('audio').currentTime>.2)
await page.click('#play')
for (const [i,t] of [7.95,18.57,26.14].entries()){
 await page.locator('#cuts button').nth(i).click()
 await page.waitForFunction(t=>Math.abs(a.currentTime-t)<.05,t,{timeout:4000})
 console.log(await page.evaluate(()=>{foliage(0);return ctx.getImageData(0,0,360,640).data.every((v,i)=>i%4!==3||v===255)}))
 await page.waitForFunction(()=>a.paused,null,{timeout:4000})
 console.log(await page.evaluate(()=>[a.duration,a.currentTime,index]))
}
await page.click('#map')
await page.screenshot({path:'/tmp/layout48.png'})
}finally{await browser.close()}
