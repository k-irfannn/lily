import test from 'node:test'
import assert from 'node:assert/strict'
import {facePosition, offset} from './src/pose.js'

const center = facePosition({originX:240,originY:160,width:160,height:160},640,480)
test('centering holds the current view',()=>{
  assert.deepEqual(center,{x:0.5,y:0.5,size:0.25})
  assert.deepEqual(offset(center,center),[0,0,0])
})
test('moving right, up and closer inverts the angles and reduces distance',()=>{
  const [az,el,zoom] = offset(center,{x:0.4,y:0.4,size:0.3})
  assert.ok(az<0 && el<0 && zoom<0)
})
test('large movements stay bounded',()=>{
  assert.deepEqual(offset(center,{x:1,y:1,size:0.05}),[120,68,0.65])
})
test('a small head movement gives an obvious change in perspective',()=>{
  const [az,el,zoom] = offset(center,{x:0.45,y:0.45,size:0.275})
  assert.ok(Math.abs(az+28.8)<1e-6)
  assert.ok(Math.abs(el+19.2)<1e-6)
  assert.ok(Math.exp(zoom)<0.85)
})

import {handPosition, handOffset} from './src/pose.js'
function palm(gap, x=0.5, y=0.5, scale=0.1) {
  const points = Array.from({length:21},()=>({x,y}))
  points[5].x -= scale/2
  points[17].x += scale/2
  points[8].x += gap*scale
  return handPosition(points,640,480)
}
test('pinch and spread change zoom independently of rotation',()=>{
  const base = palm(0.8)
  const close = handOffset(base,palm(0.1))
  const far = handOffset(base,palm(1.5))
  assert.deepEqual(close.slice(0,2),[0,0])
  assert.ok(close[2]<-0.55 && far[2]>0.55)
})
test('moving the palm or changing hand size preserves relative zoom',()=>{
  const [az,el,z] = handOffset(palm(0.8),palm(0.8,0.35,0.4,0.2))
  assert.ok(az<-40 && el<-16 && Math.abs(z)<1e-6)
})
test('a five percent palm shift gives 21.6 degrees horizontally and 13.2 vertically',()=>{
  const [az,el] = handOffset(palm(0.8),palm(0.8,0.45,0.45))
  assert.ok(Math.abs(az+21.6)<1e-6 && Math.abs(el+13.2)<1e-6)
})
test('hand rotation and pinch zoom stay bounded',()=>{
  assert.deepEqual(handOffset(palm(1.5),palm(0,0.1,0.1)),[-135,-68,-0.65])
})

import {bloomGesture} from './src/pose.js'
test('only matching, sustained two-hand gestures change the flower',()=>{
  const state = {}, closed = palm(0.1), open = palm(1.1)
  assert.equal(bloomGesture(state,[closed,closed],0),null)
  assert.equal(bloomGesture(state,[closed,closed],160),'bud')
  assert.equal(bloomGesture(state,[closed,open],400),null)
  assert.equal(bloomGesture(state,[open],600),null)
  assert.equal(bloomGesture(state,[open,open],800),null)
  assert.equal(bloomGesture(state,[open,open],1000),'bloom')
})

import * as pose from './src/pose.js'
test('tracking drops duplicate and in-flight frames without queueing',()=>{
  const gate = pose.frameGate()
  assert.ok(gate.take(1))
  assert.equal(gate.take(2),false)
  gate.done()
  assert.equal(gate.take(1),false)
  assert.ok(gate.take(3))
})
test('small tremors are damped while deliberate movement responds quickly',()=>{
  assert.ok(pose.followRate(0,0.3,0)<10)
  assert.ok(pose.followRate(0,24,0)>20)
  assert.ok(pose.followRate(0,0.45,2)>20)
})
test('a stable palm rejects detector noise and preserves pinch precision',()=>{
  const s={}
  pose.steer(s,[0,0,0],0,0)
  assert.deepEqual(pose.steer(s,[0.6,-0.45,0.015],50,30),[0,0,0])
  const moved=pose.steer(s,[10,0,0.35],100,30)
  assert.ok(moved[0]>=9 && moved[2]>0.32)
})
test('continuous motion gets bounded lead that stops on reversal or loss',()=>{
  const s={}
  pose.steer(s,[0,0,0],0,0)
  pose.steer(s,[10,0,0],50,40)
  const next=pose.steer(s,[20,0,0],100,40)
  assert.ok(next[0]>20 && next[0]<=28)
  assert.ok(pose.steer(s,[10,0,0],150,40)[0]<=10)
  assert.deepEqual(pose.steer(s,[0,0,0],500,40),[0,0,0])
})
test('minor threshold noise does not interrupt a two-hand pinch',()=>{
  const state={}
  bloomGesture(state,[palm(.2),palm(.25)],0)
  assert.equal(bloomGesture(state,[palm(.36),palm(.2)],155),'bud')
})
