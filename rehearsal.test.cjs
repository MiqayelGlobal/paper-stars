'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {dispatch,review,helpers}=require('./rehearsal.js')
test('the proposal dispatches mixed receivers in input order, without any held row',()=>{
  assert.deepEqual(dispatch(['EvmAddress','AnomaAddress','EvmAddress']),['Burn','Transfer','Burn'])
  assert.deepEqual(dispatch([]),[])
  assert.throws(()=>dispatch(['Unsupported']),/Unknown receiver type/)
  assert.throws(()=>dispatch(['AnomaAddress',null]),/Unknown receiver type/)
})
test('all 27 rehearsal plans agree with the payout desk and the fictional brief',()=>{
  const {routes}=require('./case.js')
  const kinds=['AnomaAddress','EvmAddress',null]
  const names=helpers.map(x=>x.name)
  assert.deepEqual(names,['Lia','Tao','Bo'])
  let complete=0,noExits=0,eligible=0
  for(const a of kinds)for(const b of kinds)for(const c of kinds){
    const plan=Object.freeze([a,b,c])
    const result=review(plan)
    // Independently derive the authorized routes from each fictional confirmation.
    const expected=plan.map((k,i)=>k===null?'Held':i===2&&k===kinds[0]?'Unconfirmed':routes[k].operation)
    assert.deepEqual(result.rows,expected)
    assert.deepEqual(result.calls,expected.filter(x=>x==='Transfer'||x==='Burn'))
    assert.equal(result.exits,plan.filter(k=>k==='EvmAddress').length)
    assert.equal(result.inside,[a,b].filter(k=>k==='AnomaAddress').length)
    const success=a===kinds[0]&&b===kinds[0]&&c===null
    assert.equal(result.done,success)
    if(result.done)complete++
    if(!result.exits)noExits++
    if(!result.exits&&c!==kinds[0])eligible++
    assert(result.message.length>20)
  }
  assert.deepEqual([complete,noExits,eligible],[1,8,4])
})
test('the empty draft and a fabricated Pay Address are never accepted',()=>{
  assert.equal(review([null,null,null]).done,false)
  assert.deepEqual(review(Array(3).fill('AnomaAddress')).rows,['Transfer','Transfer','Unconfirmed'])
  for(const bad of [null,[],[null,null,null,null],new Array(3),['constructor',null,null],[1,null,null]])assert.throws(()=>review(bad))
})
test('the rehearsal takes no personal inputs, connections or account identifiers',()=>{
  const code=fs.readFileSync(__dirname+'/rehearsal.js','utf8')
  assert.doesNotMatch(code,/\b(?:fetch|XMLHttpRequest|WebSocket|ethereum|localStorage|sessionStorage|eval|innerHTML|sendBeacon|import|require)\b/)
  assert.doesNotMatch(code,/0x[0-9a-fA-F]{40}/)
})
