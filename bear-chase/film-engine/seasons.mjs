// Seasonal light overrides for a temperate conifer trail. Summer uses the authored sun.
export const seasons={
  summer:{},
  spring:{keyColor:'#ffefcc',keyIntensity:7.1,fillSky:'#dbf3ff',fillIntensity:2.38,scatter:.0039},
  autumn:{direction:[-1.12,1,.14],keyColor:'#ffcf8c',keyIntensity:8,fillSky:'#c6dafa',fillIntensity:1.95,scatter:.0046},
  winter:{direction:[-.92,1,.09],keyColor:'#fff0d6',keyIntensity:3.65,fillSky:'#aacafa',fillGround:'#e2edff',fillIntensity:1.32,scatter:.002}
}
export function seasonFor(shot,override){
  if(!shot.forest){
    if(override)throw Error('Season overrides require a forest scene')
    return
  }
  const name=override??shot.forest.season??'summer'
  if(!Object.hasOwn(seasons,name))throw Error('Choose spring, summer, autumn or winter')
  if(name==='winter'&&!(Number.isFinite(shot.forest.snowDepth??.19)&&(shot.forest.snowDepth??.19)>0&&(shot.forest.snowDepth??.19)<=.35))throw Error('snowDepth must be in (0, 0.35] metres')
  shot.forest.season=name
  Object.assign(shot.lighting,seasons[name])
  if(override)shot.review.poseStills=shot.review.poseStills?.filter(t=>t===5||name==="winter"&&t<5)??[]
}
