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
    limit((center.x - current.x) * 145, 38),
    limit((center.y - current.y) * 110, 24),
    limit(Math.log(center.size / current.size) * 0.72, 0.32)
  ]
}
