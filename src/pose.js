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
    limit((current.x - center.x) * 576, 120),
    limit((current.y - center.y) * 384, 68),
    limit(Math.log(center.size / current.size) * 1.8, 0.65)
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
    limit((point.x-center.x)*432,135),
    limit((point.y-center.y)*264,68),
    limit((point.gap-center.gap)*0.8,0.65)
  ]
}

// Both normalized gaps must agree for a short hold. Ignore mixed gestures.
export function bloomGesture(state, hands, now) {
  const next = hands.length !== 2 ? null
    : hands.every(p => p.gap < (state.pending === 'bud' ? 0.43 : 0.34)) ? 'bud'
    : hands.every(p => p.gap > (state.pending === 'bloom' ? 0.75 : 0.86)) ? 'bloom' : null
  if (state.pending !== next) {
    state.pending = next
    state.since = now
  }
  return next && now - state.since >= 150 ? next : null
}

export function frameGate() {
  let busy = false, last = -1
  return {
    take(time) {
      if (busy || time === last) return false
      busy = true
      last = time
      return true
    },
    done() { busy = false }
  }
}

export function followRate(value, target, axis) {
  const distance = Math.abs(target-value) * (axis === 2 ? 55 : 1)
  return 7 + 27 * Math.min(1, distance/8)
}

// Suppress stationary landmark jitter. Lead only consistent, recent movement.
export function steer(state, target, now, latency) {
  const dt = now - state.time
  const previous = state.position
  state.time = now
  if (!previous || dt > 200 || dt <= 0) {
    target = target.map((v,i) => limit(v,[135,68,0.65][i]))
    state.position = target
    state.delta = [0,0,0]
    return target
  }
  const result = []
  const next = target.map((value,i) => {
    const threshold = i === 2 ? 0.023 : 0.7
    const diff = value - previous[i]
    const delta = Math.abs(diff) < threshold ? 0 : diff
    const consistent = delta * state.delta[i] > 0
    const lead = consistent && i !== 2
      ? limit(Math.sign(delta)*Math.min(Math.abs(delta),Math.abs(state.delta[i])) *
          Math.min(0.75, Math.max(0,latency)/dt), 8) : 0
    state.delta[i] = delta
    const position = delta ? value : previous[i]
    result.push(limit(position+lead, [135,68,0.65][i]))
    return position
  })
  state.position = next
  return result
}
