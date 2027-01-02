import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({executablePath:process.env.FILM_CHROMIUM,args:['--single-process','--disable-background-networking']})
try{
const p=await b.newPage({offline:true,viewport:{width:1190,height:810}})
p.on('pageerror',e=>console.log(e.message.slice(0,180)))
await p.goto(pathToFileURL(resolve('../../../Peej-Forest-Wildlife-v3.html')).href)
await p.locator('main div').nth(2).locator('button').first().click()
await p.waitForFunction(()=>v.currentTime>19.3&&v.videoWidth===720,null,{timeout:6000})
await p.screenshot({path:'/tmp/p49check.png'})
await p.locator('main div').nth(2).locator('button').last().click()
await p.waitForFunction(()=>v.currentTime>19.6,null,{timeout:6000})
await p.waitForFunction(()=>v.currentTime<18,null,{timeout:3000})
await p.getByText('ช้า ½×').click()
console.log(await p.evaluate(()=>[v.duration,v.playbackRate,v.currentTime]))
}finally{await b.close()}
