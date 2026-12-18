// Invisible positioning guides for the stargazer lily. Nothing here is ever rendered:
// every surface below only tells sentences where to stand.
import * as THREE from 'three'
import { v3, COMP, rng32, Picker, lerpColor, layLine, pushWord, pack } from './typographyPlacement'

const DEG = Math.PI / 180
const GOLDEN = 137.50776 * DEG
const clamp = THREE.MathUtils.clamp
const smooth = THREE.MathUtils.smoothstep

const PAL = {
  petal: [[0, '#3f0619'], [0.2, '#7c0f38'], [0.42, '#bf1f5c'], [0.64, '#e4517f'], [0.84, '#f594b1'], [1, '#fcd6df']],
  innerPetal: [[0, '#4a0626'], [0.4, '#9a1050'], [0.75, '#d43c78'], [1, '#f287ac']],
  edge: [[0, '#f6a9bf'], [0.55, '#fbc9d3'], [1, '#f1cf9f']],
  centre: [[0, '#fbedc8'], [0.5, '#ecc58a'], [1, '#c9607f']],
  stem: [[0, '#0d3524'], [0.5, '#1d6a45'], [1, '#4f9d6e']],
  leaf: [[0, '#13492f'], [0.45, '#2f8f5c'], [1, '#a8d8b0']],
  sepal: [[0, '#164a31'], [1, '#86c196']],
}

/** Stem guide: a gently S-curved cubic from the mirror floor up to the receptacle. */
export const STEM = {
  P0: v3(0, 0, 0),
  P1: v3(0.75, 2.2, -0.4),
  P2: v3(-0.6, 4.25, 0.4),
  P3: v3(0.05, 6.0, 0.12),
}

export function buildFlower(entries, { seed = 11, density = 1 } = {}) {
  const rnd = rng32(seed)
  const ctx = { rnd, picker: new Picker(entries, rnd), out: [] }
  const sp = (x) => x / Math.sqrt(density) // line spacing scales with density

  const stemCurve = new THREE.CubicBezierCurve3(STEM.P0, STEM.P1, STEM.P2, STEM.P3)
  const headBase = STEM.P3.clone()
  const axis = v3(-0.19, 0.82, -0.54).normalize()
  const headQ = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), axis)
  const headM = new THREE.Matrix4().compose(headBase, headQ, v3(1, 1, 1))
  const toWorld = (p) => p.applyMatrix4(headM)
  const sway = (P) => clamp(P.y / headBase.y, 0, 1.3)

  /* ------------------------------------------------ stem ---- */
  // parallel-transported frames along the *parametric* t, matching bez(t) in the shader
  const SEG = 300
  const frames = { normals: [], binormals: [] }
  {
    let Nn = v3(1, 0, 0)
    for (let i = 0; i <= SEG; i++) {
      const T = stemCurve.getTangent(i / SEG).normalize()
      Nn = Nn.clone().addScaledVector(T, -Nn.dot(T)).normalize()
      frames.normals.push(Nn)
      frames.binormals.push(T.clone().cross(Nn).normalize())
    }
  }
  const stemR = (t) => 0.075 + 0.045 * Math.pow(1 - t, 1.4) + 0.06 * Math.pow(1 - smooth(t, 0, 0.05), 2)
  const stemS = (rScale) => (t, ang) => {
    const tt = clamp(t, 0, 1)
    const C = stemCurve.getPoint(tt)
    const i = Math.round(tt * SEG)
    const r = stemR(tt) * rScale
    return C.addScaledVector(frames.normals[i], Math.cos(ang) * r).addScaledVector(frames.binormals[i], Math.sin(ang) * r)
  }
  for (const L of [{ n: 9, r: 1, tw: 1.7, c: 1 }, { n: 7, r: 0.7, tw: -1.25, c: 0.6 }]) {
    const S = stemS(L.r)
    for (let s = 0; s < L.n; s++) {
      const a0 = (s / L.n) * Math.PI * 2 + rnd() * 0.25
      layLine(ctx, {
        S, line: (t) => [t, a0 + L.tw * Math.PI * 2 * t],
        next: (t) => [t, a0 + (Math.PI * 2) / L.n + L.tw * Math.PI * 2 * t],
        t0: 0.004, t1: 0.995, fill: 1.25, maxH: 0.14,
        decorate: (w) => {
          const c = lerpColor(PAL.stem, w.tc + (rnd() - 0.5) * 0.18).multiplyScalar(L.c * (1 - 0.45 * smooth(w.tc, 0.85, 1)))
          Object.assign(w, { comp: COMP.STEM, color: c, delay: w.tc, hinge: w.pose[1].P.clone(), sway: sway(w.pose[1].P) })
        },
      })
    }
  }

  /* ------------------------------------------------ leaves ---- */
  const leaves = [
    { t: 0.24, az: 205, L: 2.3, W: 0.32, elev: [80, 26], droop: [4, 46], fold: [1.2, 0.34], twist: 0.35 },
    { t: 0.43, az: 28, L: 2.0, W: 0.28, elev: [82, 30], droop: [4, 42], fold: [1.2, 0.3], twist: -0.4 },
    { t: 0.62, az: 118, L: 1.45, W: 0.22, elev: [84, 36], droop: [4, 36], fold: [1.2, 0.34], twist: 0.3 },
  ]
  leaves.forEach((lf, li) => {
    const base = stemCurve.getPoint(lf.t)
    const D = v3(Math.cos(lf.az * DEG), 0, Math.sin(lf.az * DEG))
    base.addScaledVector(D, stemR(lf.t) * 0.8)
    const up = v3(0, 1, 0), Lt = D.clone().cross(up).normalize()
    const N = 72
    const mid = [0, 1].map((pose) => {
      const arr = []
      let x = 0, y = 0
      for (let i = 0; i <= N; i++) {
        const e = (lf.elev[pose] - lf.droop[pose] * Math.pow(i / N, 1.4)) * DEG
        arr.push([x, y, e])
        x += (Math.cos(e) * lf.L) / N
        y += (Math.sin(e) * lf.L) / N
      }
      return arr
    })
    const shape = (u) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.62))), 0.85)
    const S = (u, v, pose) => {
      const f = clamp(u, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i
      const A = mid[pose][i], B = mid[pose][i + 1]
      const x = A[0] + (B[0] - A[0]) * k, y = A[1] + (B[1] - A[1]) * k, e = A[2] + (B[2] - A[2]) * k
      const nUp = D.clone().multiplyScalar(-Math.sin(e)).addScaledVector(up, Math.cos(e))
      const tw = lf.twist * u
      const lat = Lt.clone().multiplyScalar(Math.cos(tw)).addScaledVector(nUp, Math.sin(tw))
      const nn = Lt.clone().multiplyScalar(-Math.sin(tw)).addScaledVector(nUp, Math.cos(tw))
      const w = lf.W * shape(u) * (pose === 0 ? 0.4 : 1)
      return base.clone().addScaledVector(D, x).addScaledVector(up, y).addScaledVector(lat, v * w)
        .addScaledVector(nn, lf.fold[pose] * Math.abs(v) * w * 0.8 + 0.04 * lf.W * Math.sin(u * 11 + v * 3) * v * v)
    }
    const hinge = S(0, 0, 1)
    const deco = (kind) => (w) => {
      const [u, v] = w.ab
      const tone = kind === 'rib' ? 0.92 : kind === 'edge' ? 0.85 : 0.38 + 0.5 * Math.abs(v)
      const c = lerpColor(PAL.leaf, tone + (rnd() - 0.5) * 0.1)
      if (kind === 'rib') c.multiplyScalar(1.1)
      Object.assign(w, {
        comp: COMP.LEAF, color: c, hinge, sway: sway(hinge),
        delay: clamp(li * 0.14 + u * 0.5 + Math.abs(v) * 0.16 + rnd() * 0.08, 0, 1), open: li * 0.2,
      })
    }
    layLine(ctx, { S, line: (t) => [t, 0], t0: 0.02, t1: 0.97, hScale: (t) => 0.035 + 0.045 * Math.sin(Math.PI * Math.min(1, t * 1.2)), decorate: deco('rib') })
    const veins = Math.round(30 * Math.sqrt(density)), kk = 0.38, du = 0.98 / veins
    for (const side of [-1, 1]) {
      for (let j = 0; j < veins; j++) {
        const u0 = j * du + 0.02
        layLine(ctx, {
          S, line: (t) => [u0 + kk * t, side * t], next: (t) => [u0 + du + kk * t, side * t],
          t0: 0.07, t1: Math.min(0.93, (0.995 - u0) / kk), fill: 1.6, minH: 0.014, maxH: 0.12, decorate: deco('vein'),
        })
      }
      // the leaf's contour, drawn by one continuous chain of sentences
      layLine(ctx, { S, line: (t) => [t, side * 0.985], t0: 0.03, t1: 0.985, hScale: () => 0.045, gap: 0.12, decorate: deco('edge') })
    }
  })

  // Two alternating whorls. Each row of text runs across the petal.
  const pi = Math.PI, { sin, cos } = Math
  const radial = (a,r,y,x) => toWorld(v3(r*cos(a)-x*sin(a),y,r*sin(a)+x*cos(a)))
  const paint = (w,color,delay,open) => Object.assign(w,{
    comp: COMP.PETAL, color, delay, open, hinge: headBase, sway: 1
  })
  for(let i=0;i<6;i++){
    const inner=i%2, a=i*pi/3+0.27, open=0.015+i*0.026+inner*0.245
    const S=(u,v,pose)=>{
      const t=clamp(u,0,1), arc=sin(pi*t), width=Math.pow(arc,0.81)*(0.8+0.19*inner)
      if(!pose) {
        // Wrap both whorls around the same narrow, pointed bud.
        const radius=0.065*(1-t)+(0.52-0.045*inner)*arc**0.77
        return radial(a+0.14*t+v*0.59,radius,2.65*u,0)
      }
      const r=0.05+3.12*u-0.4*sin(pi*u)-0.35*u**9
      const y=(1.28+inner*0.32)*sin(2.25*u)-1.08*u**6
        +width*(0.31*v*v+0.14*v*sin(6*u+i)+0.105*v**4*sin(28*u+i) + 0.042*v**6*sin(53*u-i)
          +0.065*Math.exp(-95*v*v)+0.013*cos(29*v+sin(9*u))*arc)
      return radial(a,r,y,width*v)
    }
    // Measure arc length so the rolling tips receive as much text as the throat.
    const rows=Math.round(192/sp(1))
    const distances=[0]
    for(let k=1;k<=400;k++) distances.push(distances[k-1]+S(k/400,0,1).distanceTo(S((k-1)/400,0,1)))
    const step=distances[400]/rows
    let k=1
    for(let j=1;j<rows;j++){
      while(distances[k]<step*j) k++
      const u=(k-1+(step*j-distances[k-1])/(distances[k]-distances[k-1]))/400
      const du=step*0.002/S(u+0.001,0,1).distanceTo(S(u-0.001,0,1))
      layLine(ctx,{S,line:v=>[u,v],t0:-1,t1:1,hScale:()=>step*1.61,gap:-0.135,
        decorate(w){
          w.petal=[u,w.ta,w.tb,du*1.61]
          w.aux=i+1
          const c=lerpColor([[0,'#b8df55'],[0.15,'#ffe486'],[0.3,'#ff315d'],[0.46,'#ea0354'],[0.72,'#ff408c'],[1,'#ffd3e7']],u)
          paint(w,c.multiplyScalar(1.12+rnd()*0.24),0.04+inner*0.22+u*0.21+rnd()*0.09,open+0.115*(1-u))
        }})
    }
    for(const side of [-1,-0.967,-0.931,0.931,0.967,1]) layLine(ctx,{S,line:t=>[t,side],t0:0.035,t1:1,hScale:()=>0.038,gap:-0.12,
      decorate:w=>paint(w,new THREE.Color('#fff1de'),0.12+inner*0.22+w.tc*0.17,open+0.115*(1-w.tc))})
  }

  // Six swept filaments with transverse pollen sacs and a taller central style.
  for(let i=0;i<=6;i++){
    const style=i===6, a=i*pi/3+0.68, height=style?2.22:1.72+0.16*(i%2)
    const spread=style?0.08:0.74
    const S=(t,b,pose)=>radial(a,(pose?spread:0.15)*t*t+0.038*cos(b),height*t,0.038*sin(b))
    for(let k=0;k<7;k++)layLine(ctx,{S,line:t=>[t,k*2*pi/7],t0:0,t1:1,hScale:()=>0.045,
      decorate:w=>paint(w,new THREE.Color(style?'#d6f47a':'#fff1ac'),0.53+w.tc*0.17,0.39)})
    const cap=(t,b,pose)=>{
      const r=(style?0.1:0.081)*sin(pi*t)
      return radial(a,(pose?spread:0.15)+r*cos(b),height+r*sin(b)+0.09*(t-0.5),(style?0.2:0.48)*(t-0.5))
    }
    for(let k=0;k<20;k++)layLine(ctx,{S:cap,line:t=>[t,k*pi/10],t0:0,t1:1,hScale:()=>0.035,
      decorate:w=>paint(w,new THREE.Color(style?'#e4fa76':k%3?'#ff8c19':'#ffcb48'),0.72+rnd()*0.06,0.39)})
  }

  const attributes = pack(ctx.out, rnd)
  const langs = new Set(ctx.out.map((w) => w.ph.lang))
  return { attributes, count: ctx.out.length, languages: langs.size, headBase }
}
