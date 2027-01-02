import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const out=[`[Script Info]
ScriptType: v4.00+
PlayResX: 720
PlayResY: 1280
ScaledBorderAndShadow: yes
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Ink,Arial,40,&H0019DBFF,&H00FFFFFF,&H44162420,&H70182225,0,0,0,0,100,100,0,0,1,2,1,7,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text`]
const time=t=>'0:00:'+t.toFixed(2).padStart(5,'0')
function mark(a,b,x,y,angle,shape,scale=100){
 const at=String.raw`{\an7\pos(${x},${y})\org(${x},${y})\frz${angle}\fad(60,110)\fscx${scale*.58}\fscy${scale*.58}\t(0,130,\fscx${scale*1.1}\fscy${scale*1.1})\t(130,230,\fscx${scale}\fscy${scale})\p1}`
 out.push('Dialogue: 0,'+time(a)+','+time(b)+',Ink,,0,0,0,,'+at+shape)
}
function arrow(t,end,x,y,angle=0,scale=100){
 const a=angle*Math.PI/180
 mark(t,end,Math.round(x-(43*Math.cos(a)+58*Math.sin(a))*scale/100),Math.round(y-(58*Math.cos(a)-43*Math.sin(a))*scale/100),angle,'m 0 2 b 26 3 42 20 44 47 l 53 33 57 36 43 60 21 43 24 39 38 50 b 37 26 22 10 0 7',scale)
}
function dash(t,end,from,mid,to,n){
 for(let k=0;k<n;k++){
   const u=k/(n-1),v=1-u
   const [x,y]=from.map((a,i)=>Math.round(v*v*a+2*v*u*mid[i]+u*u*to[i]))
   const angle=Math.atan2(v*(mid[1]-from[1])+u*(to[1]-mid[1]),v*(mid[0]-from[0])+u*(to[0]-mid[0]))
   mark(t+u*.66,end,x,y,-angle*180/Math.PI,'m 2 0 l 10 0 b 13 0 13 4 10 4 l 2 4 b 0 4 0 0 2 0')
 }
}
dash(17.53,19.07,[339,682],[95,715],[95,491],15)
mark(18.18,19.07,78,468,0,'m 0 20 l 16 0 34 18 31 22 17 9 4 24')
arrow(24.26,25.98,306,565,-83,94)
arrow(26.1,27.18,277,564,8,85)
arrow(27.34,28.54,289,659,144,86)
arrow(30.48,31.92,548,610,15,100)
arrow(32,33.76,347,487,11,98)
arrow(37.66,40.25,272,548,-82,97)
arrow(43.57,45.52,378,750,39,88)
arrow(49.46,51.03,488,568,-73,100)
fs.writeFileSync('out/ink.ass',out.join('\n')+'\n')

