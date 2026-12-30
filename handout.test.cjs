'use strict'
const {test} = require('node:test')
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {check, issue} = require('./handout.js')
const {evaluate} = require('./editor.js')

test('separate workshops can expose a plan even when each sheet passes alone', () => {
  assert.deepEqual(check(2,1,0).after,[0,1,2])
  assert.deepEqual(check(2,2,0).after,[2,3,4])
  assert.deepEqual(check(2,2,1).after,[2])
  assert.throws(()=>issue(2,2,1), /three/)
  assert.throws(()=>issue(2,1,2), /three/)
  assert.throws(()=>issue(2,3,0), /three/)
  assert.equal(issue(2,1,1), issue(2,1,0))
})
test('every permitted sheet is byte-identical for all plausible plans and has no hidden content', () => {
  let exported = 0
  for(let plan=0; plan<5; plan++) for(let mask=1; mask<=3; mask++) for(let past=0; past<=3; past++){
    const r = check(plan,mask,past)
    assert.deepEqual(r.alone,evaluate(plan,2,3,mask).left)
    assert.deepEqual(r.after,evaluate(plan,2,3,mask|past).left)
    if(r.after.length<3) {
      assert.throws(()=>issue(plan,mask,past), /three/)
      continue
    }
    exported++
    const file = issue(plan,mask,past)
    for (const id of r.alone) assert.equal(issue(id,mask,0),file)
    assert.match(file,/^<svg /)
    assert.doesNotMatch(file,/script|href|metadata|display:|opacity|hidden|<!--|<foreignObject|<image|<style|id=/i)
    const amount = evaluate(plan,2,3,mask).totals.find(t=>t!=='Hidden')
    assert.ok(file.includes(amount))
    if(mask!==3) assert.ok(!file.includes(mask===1?'0.0000003':'0.0000002'))
  }
  assert.equal(exported,12)
})
test('invalid selectors never reach an SVG, and the print desk stays offline', () => {
  for(const value of [5,-1,1.5,'2',null,undefined,{},'<script>']) {
    assert.throws(()=>issue(value,1,0))
    assert.throws(()=>issue(2,value,0))
    assert.throws(()=>issue(2,1,value))
  }
  assert.throws(()=>issue(2,0,0))
  assert.doesNotMatch(readFileSync('handout.js','utf8'),/\b(fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|innerHTML|sendBeacon)\b/)
})

const {recognize,merge} = require('./handout.js')

test('earlier editions survive a local file round trip, and history only grows',async()=>{
  for(const edition of [1,2]){
    const f=new Blob([issue(2,edition,0)])
    assert.equal(await recognize(f),edition)
    assert.equal(merge(0,edition),edition)
    assert.equal(merge(edition,edition),edition)
    assert.equal(merge(3-edition,edition),3)
    assert.equal(merge(3,edition),3)
    for(const draft of [1,2,3]) assert.throws(()=>issue(2,draft,3))
  }
  for(const bad of [0,3,'1',NaN,null,1.4]) assert.throws(()=>merge(1,bad))
})
test('altered bytes, extra data, invalid selections and oversize files fail closed',async()=>{
  const body=issue(2,1,0)
  const edited=[body+'\n','\uFEFF'+body,body.replace('Amber','Aaaar'),body.replace('>24.560000 STAR','>24.560001 STAR'),
    '<svg onload="alert(1)"/>',body.replace('</svg>','<script>xyz</script></svg>'),'']
  for(const bad of edited) await assert.rejects(recognize(new Blob([bad])))
  let read=false
  await assert.rejects(recognize({size:2**31,arrayBuffer(){ read=true }}))
  assert.equal(read,false)
  await assert.rejects(recognize(null))
})
