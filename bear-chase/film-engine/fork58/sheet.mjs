import {fileURLToPath} from 'node:url'
import {chromium} from 'playwright'
import {writeFile,readFile} from 'node:fs/promises'
const output=new URL('out/',import.meta.url)
const frames=[
  ['01/pose-13','00 – 16','เดินไปเรื่อย ๆ','ยิ่งเดา ยิ่งไกลจากจุดที่จำได้'],
  ['02/pose-10','16 – 30','เดินตามลำธาร','ทางริมตลิ่งอาจจบที่โขดหินลื่น'],
  ['03/pose-26','30 – 58','หยุดตั้งหลัก','เช็กพิกัด ขอความช่วยเหลือ ส่งสัญญาณ']
]
const panels=await Promise.all(frames.map(async ([file,time,title,caption],i)=>{
  const png=await readFile(new URL(file+'.png',output))
  return `<section><img src="data:image/png;base64,${png.toString('base64')}"><aside>0${i+1}</aside><footer><small>${time} s</small><h2>${title}</h2>${caption}</footer></section>`
}))
const html=`<!DOCTYPE html><html lang="th"><meta charset="utf-8"><title>หลงป่า คุณจะเลือกทางไหน</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:30px 36px 36px;color:#f4f0e7;background:#112923;font:20px 'Sukhumvit Set',sans-serif}
header{display:flex;justify-content:space-between;align-items:center;margin-bottom:22px}h1{margin:0;font-size:42px}b,small,aside{font:600 16px system-ui;letter-spacing:2px;color:#ffca75}
main{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}section{position:relative}img{display:block;width:100%}
aside{position:absolute;top:16px;left:16px;background:#112923;padding:8px 12px}
footer{position:absolute;bottom:0;width:100%;padding:95px 22px 22px;background:linear-gradient(transparent,#0b211ee8 54%,#0b211efa)}
h2{font-size:29px;margin:2px 0}section:last-child small,section:last-child aside{color:#9af1c8}
</style><header><h1>หลงป่า คุณจะเลือกทางไหน?</h1><b>FIELD NOTES &nbsp; / &nbsp; 58 SEC</b></header><main>${panels.join('')}</main></html>`
await writeFile(new URL('Choices.html',output),html)
const browser=await chromium.launch({executablePath:process.env.FILM_CHROMIUM,args:process.env.FILM_SINGLE_PROCESS?['--single-process']:[]})
try{
 const page=await browser.newPage({offline:true,viewport:{width:1396,height:860}})
 await page.goto(new URL('Choices.html',output).href)
 await page.screenshot({path:fileURLToPath(new URL('Choices.png',output)),fullPage:true})
}finally{await browser.close()}
