'use strict'
const test=require('node:test'),assert=require('node:assert/strict')
const {intersect}=require('./double.js')
test('Two linked totals agree with an independent rounding oracle for all 500 combinations',()=>{
  let unique=0
  for(let hidden=0;hidden<5;hidden++)for(let x=0;x<10;x++)for(let y=0;y<10;y++){
    const got=intersect(hidden,x,y)
    const group=(i,t)=>Math.floor((i+t+5)/10)
    const ids=[0,1,2,3,4]
    const oracle=t=>ids.filter(i=>group(i,t)===group(hidden,t))
    const both=oracle(x).filter(i=>oracle(y).includes(i))
    assert.deepEqual(got.one,oracle(x))
    assert.deepEqual(got.two,oracle(y))
    assert.deepEqual(got.both,both)
    assert.equal(got.totals[0],'24.56000'+group(hidden,x)+' STAR')
    if(both.length===1&&got.one.length>1&&got.two.length>1)unique++
  }
  assert.equal(unique,6)
})
test('Only bounded integer inputs allowed',()=>{
 for(const n of [-1,10,null,'1',3.1,NaN,undefined])assert.throws(()=>intersect(1,n,0))
 assert.throws(()=>intersect(5,0,0))
})
