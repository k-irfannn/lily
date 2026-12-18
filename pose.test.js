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
  assert.deepEqual(offset(center,{x:1,y:1,size:0.05}),[-38,-24,0.32])
})
