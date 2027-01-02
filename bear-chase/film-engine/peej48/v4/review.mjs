import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const dest='../../../Peej-Forest-Wildlife-v4'
const scenes=['ทางแยก','กระต่ายข้ามทาง','นั่งริมแก่ง','กลับมาตั้งหลัก']
const t=[0,239,557,784]
const cards=t.map((frame,i)=>{
 const jpg=execFileSync('../node_modules/.bin/ffmpeg',['-loglevel','error','-ss',String(frame/30+([3.5,1.96,4.4,19.86][i])),'-i',dest+'.mp4','-vf','scale=180:320','-frames:v','1','-f','image2pipe','-c:v','mjpeg','-'])
 return `<div><button onclick="seek(${i})"><img alt="" src="data:image/jpeg;base64,${jpg.toString('base64')}"><b>${scenes[i]}</b><small>${(frame/30).toFixed(2)} s</small></button>${i?'<button onclick="loopCut('+i+')">ดูรอยต่อ ↻</button>':'<button onclick="seek(0)">เล่นทั้งเรื่อง</button>'}</div>`
}).join('')
fs.writeFileSync(dest+'.html',`<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>หลงป่า • ดูฉบับตัดต่อ</title>
<style>*{box-sizing:border-box}body{margin:0;background:#101c19;color:#f4efdb;font:16px system-ui;display:flex;gap:5vw;align-items:center;justify-content:center;min-height:100svh;padding:20px}video{width:min(48vh,40vw);aspect-ratio:9/16;background:black}aside{width:min(50vw,650px)}main{display:grid;grid-template-columns:repeat(4,1fr);gap:9px}button{font:inherit;color:inherit;border:1px solid #426359;background:#1c332b;cursor:pointer;padding:8px;border-radius:7px}main button{width:100%;margin:5px 0;font-size:14px;padding:5px}img{width:100%}small,b{display:block}small,output{color:#ffc46e;letter-spacing:.07em}footer{margin-top:15px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}button:hover,button:focus{border-color:#ffc46e}h1{margin:6px 0 16px}@media(max-width:760px){body{flex-direction:column;gap:12px;padding:10px}video{width:min(31vh,80vw)}aside{width:100%}h1{font-size:21px}main button{font-size:12px}main img{height:80px;object-fit:cover}main{gap:3px}}</style>
<video controls playsinline preload="metadata" src="data:video/mp4;base64,${fs.readFileSync(dest+'.mp4').toString('base64')}"></video>
<aside><small>PEEJ　/　V4　/　45°　 •　 720 × 1280　 /　30 FPS</small><h1>หลงป่า • สามทางเลือก</h1><main>${cards}</main>
<footer><button onclick="replay(8.72,11.52)">กระต่าย ↻</button><button onclick="replay(19.16,21.65)">ท่านั่ง ↻</button><button onclick="replay(21.4,25.5)">นกและน้ำตก ↻</button></footer><footer><button onclick="replay(2.8,4.6)">ลังเล ↻</button><button onclick="replay(31.5,34.5)">รับสาย ↻</button><button onclick="replay(44.5,48.1)">โบกมือ ↻</button></footer><footer><button onclick="normal()">เล่นต่อปกติ</button><button onclick="v.playbackRate=.5">ช้า ½×</button><output></output></footer><p style="font-size:12px;color:#adc2b6">Rabbit • FourthGreen　/　Eurasian Robin • Nestaeric　/　CC BY 4.0</p></aside>
<script>const v=document.querySelector('video'),times=${JSON.stringify(t)}.map(n=>n/30);let cut=-1,until=0
function normal(){cut=-1;v.playbackRate=1;v.play()}
function seek(i){v.currentTime=times[i];normal()}
function replay(start,end){cut=start;until=end;v.currentTime=start;v.play()}
function loopCut(i){replay(times[i]-1.4,times[i]+1.4)}
function tick(){if(cut>0&&v.currentTime>=until)v.currentTime=cut;document.querySelector('output').textContent=(cut>0?'วนซ้ำ • ':'')+v.currentTime.toFixed(2)+' s';requestAnimationFrame(tick)}tick()</script></html>`)
