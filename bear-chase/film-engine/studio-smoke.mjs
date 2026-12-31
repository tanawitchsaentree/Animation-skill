import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
const args=['--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
if(process.env.FILM_SINGLE_PROCESS==='1')args.push('--single-process')
const browser=await chromium.launch({executablePath:process.env.FILM_CHROMIUM,args})
try{
  const page=await browser.newPage({offline:true,viewport:{width:1440,height:970}})
  await page.context().setOffline(true)
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,320))})
  page.on('pageerror',e=>console.error(e.message))
  const out='out/studio'
  await fs.mkdir(out,{recursive:true})
  const done=async name=>{
    await page.waitForFunction(()=>document.querySelector('#message.alert')||!document.querySelector('#png').disabled,null,{timeout:90000})
    console.log(name,await page.locator('#message').innerText())
    assert.equal(await page.locator('#message.alert').count(),0)
    const [download]=await Promise.all([page.waitForEvent('download'),page.click('#png')])
    await download.saveAs(out+'/'+name+'.png')
  }
  await page.goto(pathToFileURL(process.argv[2]).href,{timeout:90000})
  await done('forest')
  await page.screenshot({path:out+'/editor.png'})
  await page.selectOption('#set','stage')
  await page.click('#draw')
  await done('stage')
  await page.locator('#cast button').first().click()
  await page.setInputFiles('#model','assets/trail-phone.glb')
  await page.waitForSelector('#props>div')
  await page.locator('#props button').first().click()
  assert.equal(await page.locator('#props>div').count(),2)
  await page.click('#add')
  await page.locator('#beats>div').last().locator('select').first().selectOption('actor1')
  await page.fill('#time','12.2')
  await page.click('#draw')
  await done('trio')
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#save')])
  await download.saveAs(out+'/trio.json')
  await page.setInputFiles('#upload',out+'/trio.json')
  await page.waitForFunction(()=>document.querySelector('#png').disabled)
  await page.click('#draw')
  await done('reopened')
  assert.deepEqual(await fs.readFile(out+'/reopened.png'),await fs.readFile(out+'/trio.png'))
  await page.selectOption('#set','winter')
  await page.fill('#time','3.2')
  await page.click('#draw')
  await done('snow')
}finally{await browser.close()}
