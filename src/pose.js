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
