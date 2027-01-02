// Sparse local height field in metres. A tile covers 1.28 m. Untouched snow
// costs no storage. The buffer holds deformation relative to the virgin pack.
export const N=64, CELL=.02
const tileKey=(x,z)=>x*65536+z
export function depthAt(x,z,depth){
  return depth*(1+.12*Math.sin(2.1*x+.87*z)+.08*Math.cos(2.6*z-x))
}

export class Snowpack{
  constructor(depth){
    this.depth=depth
    this.tiles=new Map()
    this.dirty=new Set()
  }
  delta(i,j){
    const tile=this.tiles.get(tileKey(i>>6,j>>6))
    return tile?tile.data[(j&63)*N+(i&63)]:0
  }
  write(i,j,v){
    const x=i>>6,z=j>>6,key=tileKey(x,z)
    let tile=this.tiles.get(key)
    if(!tile){
      tile={x,z,data:new Float32Array(N*N)}
      this.tiles.set(key,tile)
    }
    tile.data[(j&63)*N+(i&63)]=v
    this.dirty.add(tile)
    if((i&63)<2||(i&63)>61||(j&63)<2||(j&63)>61){
      for(let a=x-1;a<=x+1;a++)for(let b=z-1;b<=z+1;b++){
        const adjacent=this.tiles.get(tileKey(a,b))
        if(adjacent)this.dirty.add(adjacent)
      }
    }
  }
  loose(x,z){
    const base=depthAt(x,z,this.depth)
    return Math.max(0,base+this.delta(Math.round(x/CELL),Math.round(z/CELL))*1.35)
  }
  // An oriented sole sinks to the pressure limit. Deposit part of the
  // displaced powder along the sidewalls and toe, compact the remainder.
  press({x,z,yaw,pressure,drag=false,paw=false}){
    if(!(pressure>0))return 0
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const i0=Math.round(x/CELL),j0=Math.round(z/CELL)
    let moved=0,total=0
    const rim=[]
    for(let j=j0-13;j<=j0+13;j++)for(let i=i0-13;i<=i0+13;i++){
      const dx=i*CELL-x,dz=j*CELL-z
      const u=c*dx-s*dz,v=s*dx+c*dz
      const grain=.006*Math.sin(i*3.17+j*.7)*Math.cos(j*1.57)
      // Normalize pad and four toes to the same rim kernel as a boot.
      const d=paw?Math.min(
        Math.hypot(u*1.75,(v+.018)*2.1),
        Math.hypot((Math.abs(u)-.017)*4.1,(v-.039)*3.35),
        Math.hypot((Math.abs(u)-.045)*4.6,(v-.014)*3.8)
      )+grain:Math.hypot(u*(drag?1.2:1-.92*v),Math.max(0,Math.abs(v)-(drag?.032:.084)))+grain
      if(d>.157)continue
      const old=this.delta(i,j)
      if(d<.084){
        const edge=Math.min(1,(.084-d)/.045)
        const tread=paw?1:.95+.05*Math.cos(142*v)
        const next=-depthAt(i*CELL,j*CELL,this.depth)*.74*pressure*edge*tread
        if(next<old-1e-6){this.write(i,j,next);moved+=old-next}
      }else if(old>=0){
        const weight=(1-Math.abs(d-.1205)/.0365)*(1+3*v)*(1+grain*56)
        total+=weight;rim.push(i,j,weight)
      }
    }
    if(moved>0&&total>0)for(let k=0;k<rim.length;k+=3){
      const i=rim[k],j=rim[k+1]
      this.write(i,j,Math.min(.078,this.delta(i,j)+.29*moved*rim[k+2]/total))
    }
    return moved*CELL*CELL
  }
}

export function travel(pack,x,z,yaw){
  // Sample across the boot lane so a previously compressed trail is easier.
  let depth=0
  const c=Math.cos(yaw),s=Math.sin(yaw)
  for(const u of [-.1,0,.1])depth+=pack.loose(x+c*u+.19*s,z-s*u+.19*c)/3
  const effort=Math.min(1,depth/.34)
  return {depth,speed:1-.58*effort,stride:1-.35*effort,lift:Math.min(.25,depth*.93)}
}
