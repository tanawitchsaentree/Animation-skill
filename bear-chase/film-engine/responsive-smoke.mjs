import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
const args=['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
if(process.env.FILM_SINGLE_PROCESS==='1')args.push('--single-process')
const browser=await chromium.launch({executablePath:process.env.FILM_CHROMIUM,args})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1440,height:980}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,300))})
 const ready=async()=>{
  await page.waitForFunction(()=>document.querySelector('#message.alert')||!document.querySelector('#play').disabled,null,{timeout:150000})
  const message=await page.locator('#message').innerText()
  console.log(message)
  assert.equal(await page.locator('#message.alert').count(),0,message)
  assert.deepEqual(errors,[])
 }
 await page.goto(pathToFileURL(process.argv[2]).href,{timeout:90000})
 await ready()
 await fs.mkdir('out/responsive',{recursive:true})
 await page.screenshot({path:'out/responsive/studio.png'})
 assert.equal(JSON.parse(await page.inputValue('#source')).beats.length,0)
 await page.fill('#brief','เดิน หมาป่าเข้าใกล้ โบกมือ ถอย')
 await page.click('#compose')
 await ready()
 assert.match(await page.locator('#events').textContent(),/retreat/)
 await page.click('#play')
 await page.waitForFunction(()=>document.querySelector('#stop').disabled,null,{timeout:30000})
 assert.match(await page.locator('#message').innerText(),/เฟรม/)
 await page.fill('#brief','หิมะ เดิน หมาป่าตาม โบกมือ ถอย')
 await page.click('#compose')
 await ready()
 assert.equal(await page.inputValue('#set'),'winter')
 const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#save')])
 await dl.saveAs('out/responsive/scene.json')
 const shot=JSON.parse(await fs.readFile('out/responsive/scene.json'))
 assert.equal(shot.cast[1].react.mode,'follow')
 assert.equal(shot.responsive,true)
 await page.setInputFiles('#upload','out/responsive/scene.json')
 await page.waitForFunction(()=>document.querySelector('#play').disabled)
 await page.click('#draw');await ready()
 assert.deepEqual(errors,[])
}finally{await browser.close()}
