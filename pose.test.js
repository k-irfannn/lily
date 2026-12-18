import test from 'node:test'
import assert from 'node:assert/strict'
import {facePosition, offset} from './src/pose.js'

const center = facePosition({originX:240,originY:160,width:160,height:160},640,480)
test('centering holds the current view',()=>{
  assert.deepEqual(center,{x:0.5,y:0.5,size:0.25})
  assert.deepEqual(offset(center,center),[0,0,0])
})
test('moving right, up and closer raises the camera and reduces distance',()=>{
  const [az,el,zoom] = offset(center,{x:0.4,y:0.4,size:0.3})
  assert.ok(az>0 && el>0 && zoom<0)
})
test('large movements stay bounded',()=>{
  assert.deepEqual(offset(center,{x:1,y:1,size:0.05}),[-78,-52,0.52])
})
test('a small head movement gives an obvious change in perspective',()=>{
  const [az,el,zoom] = offset(center,{x:0.45,y:0.45,size:0.275})
  assert.ok(Math.abs(az-18)<1e-6)
  assert.ok(Math.abs(el-12)<1e-6)
  assert.ok(Math.exp(zoom)<0.89)
})
