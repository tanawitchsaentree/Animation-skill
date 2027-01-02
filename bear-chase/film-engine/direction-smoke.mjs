// Offline stills only. Exercise the actual compressed application.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.FILM_CHROMIUM,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist',...(process.env.FILM_SINGLE_PROCESS==='1'?['--single-process']:[])]})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1350,height:960}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const ready=async()=>{
   await page.waitForFunction(()=>document.querySelector('#message.alert')||!document.querySelector('#play').disabled,null,{timeout:160000})
   const message=await page.locator('#message').innerText()
   console.log(message)
   assert.equal(await page.locator('#message.alert').count(),0,message)
   assert.deepEqual(errors,[])
   return JSON.parse(await page.inputValue('#source'))
 }
 const still=async name=>{
   if(process.argv[3]?.endsWith('.png'))
     await page.locator('#screen canvas').screenshot({path:process.argv[3].slice(0,-4)+'-'+name+'.png'})
 }
 const compose=async text=>{
   await page.fill('#brief',text)
   await page.click('#compose')
   return ready()
 }
 await page.goto(pathToFileURL(process.argv[2]).href,{timeout:90000})
 assert.equal((await ready()).beats.length,0)
 assert.match(await page.inputValue('#intentGuide'),/action/)
 const walk=await compose('เดินตามทาง')
 assert.equal(walk.beats.length,1)
 assert.equal(walk.beats[0].action,'walk')
 assert.equal(walk.edit.frames,240)
 await still('walk')
 await page.click('#leftCue')
 const reacted=await ready()
 assert.deepEqual(reacted.beats,walk.beats)
 assert.match(await page.locator('#events').textContent(),/sound/)
 const added=await compose('หมาป่าไล่')
 assert.deepEqual(added.cast[0],reacted.cast[0])
 assert.deepEqual(added.edit,walk.edit)
 assert.equal(added.cast[1].react.mode,'pursue')
 const idle=await compose('')
 assert.equal(idle.beats.length,0)
 assert.equal(idle.cast[0].stimuli,undefined)
 const runner=await compose('วิ่งหนี')
 assert.equal(runner.cast[0].autonomy.goal,'flee')
 await still('run')
 const hiding=await compose('หาที่หลบ')
 assert.equal(hiding.cast[0].autonomy.goal,'hide')
 await still('hide')
 assert.match(await page.locator('#events').textContent(),/cover/)
 const chased=await compose('เดินไปเรื่อย หมาป่าไล่')
 assert.equal(chased.cast[0].autonomy.goal,'travel')
 assert.equal(chased.cast[1].react.mode,'pursue')
 await still('chase')
 assert.match(await page.locator('#events').textContent(),/escaping|seeking-cover/)
 const fromAI=await compose(JSON.stringify({action:'walk',events:[{kind:'sound',side:'right'}]}))
 assert.equal(fromAI.cast[0].stimuli[0].side,'right')
 if(process.argv[3])await page.screenshot({path:process.argv[3]})
}finally{await browser.close()}
