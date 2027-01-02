// Preserve route speed and arrival cues. A slower snow walk should have
// shorter steps, not proportionally slower playback of the entire skeleton.
export function adaptSnowStride(gait,stride,pace){
  const nominal=stride.metres/stride.seconds
  const cadence=1-.12*Math.min(1,gait.depth/.34)
  const ratio=pace*gait.speed/(nominal*cadence)
  return {...gait,stride:Math.min(gait.stride,Math.max(.38,ratio))}
}
