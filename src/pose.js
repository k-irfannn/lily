const limit = (value, range) => Math.max(-range, Math.min(range, value))
export function facePosition(box, width, height) {
  return {
    x: (box.originX + box.width / 2) / width,
    y: (box.originY + box.height / 2) / height,
    size: box.width / width
  }
}
export function offset(center, current) {
  // A front camera's raw image is reversed relative to the viewer.
  return [
    limit((center.x - current.x) * 360, 78),
    limit((center.y - current.y) * 240, 52),
    limit(Math.log(center.size / current.size) * 1.35, 0.52)
  ]
}

// Use palm landmarks only for steering, so a pinch doesn't shift the pivot.
export function handPosition(points, width, height) {
  const palm = [0, 5, 9, 13, 17].map(i => points[i])
  const mean = key => palm.reduce((sum,p) => sum+p[key],0)/palm.length
  const distance = (a,b) => Math.hypot((points[a].x-points[b].x)*width,
    (points[a].y-points[b].y)*height)
  const scale = Math.max(distance(5,17),distance(0,9),1)
  return {x:mean('x'), y:mean('y'), gap:limit(distance(4,8)/scale,1.7)}
}

export function handOffset(center, point) {
  return [
    limit((center.x-point.x)*270,95),
    limit((center.y-point.y)*165,55),
    limit((point.gap-center.gap)*0.59,0.52)
  ]
}
