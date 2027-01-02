// Exercise file:// and optional bundles in an offline Chromium. Stills only.
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
import path from 'node:path'
const [, ,file,output,...requested]=process.argv
const browser=await chromium.launch({executablePath:process.env.FILM_CHROMIUM,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist',...(process.env.FILM_SINGLE_PROCESS==='1'?['--single-process']:[])]})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1360,height:980}})
 const timeout=Number(process.env.FILM_BROWSER_TIMEOUT??180000)
 page.setDefaultTimeout(timeout)
 const errors=[],requests=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,200))})
 page.on('request',r=>{if(r.url().includes('/Forest-Assets/'))requests.push(r.url().split('/').at(-1).split('-')[0])})
 if(output)await fs.mkdir(output,{recursive:true})
 async function ready(){
   await page.waitForFunction(()=>document.querySelector('#message.alert')||!document.querySelector('#play').disabled,null,{timeout})
   const message=await page.locator('#message').innerText()
   assert.equal(await page.locator('#message.alert').count(),0,message)
   assert.deepEqual(errors,[])
   const text=await page.inputValue('#source')
   assert.ok(text.length<20000&&!text.includes('"bytes"'))
   return JSON.parse(text)
 }
 await page.goto(pathToFileURL(file).href,{timeout})
 await ready()
 assert.deepEqual(requests,[])
 console.log('Idle loaded without extra models')
 const trials={rex:['เดินไปเรื่อย ทีเร็กซ์ไล่','trex'],moose:['เดิน มูสไล่','moose'],pcx:['เดิน PCX','pcx'],turn:['วิ่งกลับตัว'],back:['วิ่งถอยหลัง'],look:['วิ่งมองหลัง']}
 for(const key of requested.length?requested:Object.keys(trials)){
   const [brief,asset]=trials[key]
   requests.length=0
   await page.fill('#brief',brief)
   await page.click('#compose')
   const scene=await ready()
   assert.deepEqual(requests,asset?[asset]:[])
   if(asset)assert.ok([...scene.cast,...scene.props].some(o=>o.template===asset||o.asset===asset))
   else assert.ok(scene.cast[0].autonomy.variant)
   if(asset&&asset!=='pcx')assert.match(await page.locator('#events').textContent(),/escaping|seeking-cover/)
   if(key==='turn'){
     await page.fill('#time','0.8')
     await page.click('#draw')
     await ready()
   }
   if(output)await page.locator('#screen canvas').screenshot({path:path.join(output,key+'.png')})
   console.log(key,'ready',JSON.stringify(scene).length,'characters',requests.join(' '))
 }
}finally{await browser.close()}

