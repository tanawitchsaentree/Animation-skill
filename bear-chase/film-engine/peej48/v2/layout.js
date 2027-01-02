const plan=$('plan'),g=plan.getContext('2d')
$('map').onclick=()=>{plan.hidden=!plan.hidden;$('map').textContent=plan.hidden?'ผังกล้อง 45°':'กลับไปดูภาพ';if(!plan.hidden)layout(index)}
function layout(i){
 const river=i===3||i===4,path=i===1||i===2
 const {position:[cx,cy,cz],target:[tx,ty,tz],width}=data.camera
 const angle=Math.atan2(cy-ty,Math.hypot(cx-tx,cz-tz)),scale=360/width
 const project=([x,z,h=0])=>[180+x*scale,320+scale*(z*Math.sin(angle)-h*Math.cos(angle))]
 function poly(fill,pts){g.beginPath();pts.forEach(p=>g.lineTo(...project(p)));g.closePath();g.fillStyle=fill;g.fill()}
 function disc(x,z,r,col,h=0){g.beginPath();g.ellipse(...project([x,z,h]),r*scale,r*scale*Math.sin(angle),0,0,7);g.fillStyle=col;g.fill()}
 g.fillStyle=river?'#656857':'#586541';g.fillRect(0,0,360,640)
 const line=z=>river?1+Math.sin(z*.37):path?Math.sin(z*.33)*2:0
 function strip(fn,w,c,y=0,from=-22,to=22){
 const points=Array.from({length:101},(_,j)=>from+j*(to-from)/100)
 poly(c,[...points.map(z=>[fn(z)-w,z,y]),...points.reverse().map(z=>[fn(z)+w,z,y])])
 }
 if(river){
 strip(line,4.6,'#a4b9ab');strip(line,4,'#297878')
 for(let j=0;j<15;j++)strip(z=>line(z)+Math.sin(j*44)*3.5+.14*Math.sin(z*2+j),.036,'#88d9cb',0,j*2-15,j*2-11)
 for(let j=0;j<40;j++){let z=j*.86-17;disc(line(z)+3.9*(j%2?1:-1),z,.64,'#35413d');disc(line(z)+3.9*(j%2?1:-1),z,.51,'#929380',.22)}
 if(i===4){strip(line,4.3,'#d1eeea',0,-1,1);strip(line,4.1,'#70b3b8',0,1,5)}
 }else if(path)strip(line,1.1,'#caa775')
 else{for(const k of [-1,1])strip(z=>k*Math.min(0,z)*.72,1.28,'#caa775');disc(3,1,1.12,'#394132');disc(3,1,.94,'#8b9166',.32)}
 for(let j=0;j<110;j++){
 const z=j*.34-18,x=Math.sin(j*73.7)*8.3
 if(river?Math.abs(x-line(z))<5.8:path?Math.abs(x-line(z))<2.35:Math.abs(x)<Math.max(3,-z*.72+2))continue
 const h=2+Math.sin(j)*.7
 disc(x,z,1.2,'#36482c')
 for(let k=0;k<4;k++)disc(x,z,1-k*.19,['#193e30','#23553c','#356c49','#668647'][k],h*.44+k*.52)
 }
 const [x,z]=[[0,2],[0,0],[line(-10),-10],[-5,4],[-4.6,-3],[0,2],[0,2],[0,2]][i]
 disc(x,z,.49,'#2a261d')
 poly('#ff492a',[[x-.29,z,.1],[x+.29,z,.1],[x+.34,z,1.58],[x-.34,z,1.58]])
 disc(x,z,.24,'#211d17',1.74)
 g.fillStyle='#112822';g.fillRect(0,0,360,46);g.fillStyle='#fff1cd';g.font='bold 16px system-ui';g.fillText('ผังระยะ • '+(angle*180/Math.PI).toFixed(1)+'°  /  '+(river?'แก่งน้ำ':path?'ทางแคบ':'ทางแยก'),14,29)
}
