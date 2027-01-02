import {fileURLToPath,pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {chromium} from '../../bear-chase/node_modules/playwright/index.mjs'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const browser=await chromium.launch({executablePath:process.env.FILM_CHROMIUM,args:['--autoplay-policy=no-user-gesture-required','--single-process','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']})
try{
 const page=await browser.newPage()
 fs.writeFileSync('out/player.html','<!doctype html><body><video muted></video>')
 await page.goto(pathToFileURL(process.cwd()+'/out/player.html').href)
 const report={}
 for(const path of process.argv.slice(2)){
   const result=await page.evaluate(async ([path,src,sound])=>{
     const player=document.querySelector('video')
     const shots=document.createElement('canvas'),g=shots.getContext('2d')
     const full=path.includes('Moose-Fall')
     const w=full?128:196,h=full?228:126
     const cols=full?10:6,rows=full?6:10
     shots.width=cols*w;shots.height=rows*h
     player.muted=!sound
     player.src=src
     player.playbackRate=1
     const start=performance.now()
     let next=0
     const end=new Promise((resolve,reject)=>{
       player.onended=resolve
       player.onerror=()=>reject(Error(player.error.message))
       setTimeout(()=>reject(Error('playback timeout')),full?85000:25000)
     })
     const observe=(now,meta)=>{
       if(meta.mediaTime>=next*(full?.92:1/6)){
         g.drawImage(player,0,full?0:393,720,full?1280:463,(next%cols)*w,Math.floor(next/cols)*h,w,h)
         next++
       }
       if(!player.ended)player.requestVideoFrameCallback(observe)
     }
     player.requestVideoFrameCallback(observe)
     await player.play()
     await end
     const {totalVideoFrames,droppedVideoFrames}=player.getVideoPlaybackQuality()
     return {duration:player.duration,elapsed:(performance.now()-start)/1000,totalVideoFrames,droppedVideoFrames,displayedSamples:next,jpg:shots.toDataURL('image/jpeg',.94).split(',')[1]}
   },[path,'data:video/mp4;base64,'+fs.readFileSync('out/'+path).toString('base64'),process.env.PLAY_SOUND==='1'])
   const {jpg,...stats}=result
   fs.writeFileSync('out/'+path.replace('.mp4',process.env.PLAY_SOUND==='1'?'-sound.jpg':'-play.jpg').replace('../',''),Buffer.from(jpg,'base64'))
   console.log(path,stats)
   report[path]=stats
 }
 fs.writeFileSync('out/'+(process.argv[2].startsWith('../')?(process.env.PLAY_SOUND==='1'?'sound':'film'):process.argv.slice(2).map(x=>x[0]).join(''))+'-playback.json',JSON.stringify(report,null,2))
}finally{await browser.close()}
