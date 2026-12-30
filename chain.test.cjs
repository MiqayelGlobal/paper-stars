'use strict'
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { cases, start, choose, summary, links } = require('./chain.js')
test('all three explorer records are immutable citations with unique hashes', () => {
  assert.equal(new Set(cases.map(c => c.hash)).size, 3)
  assert.deepEqual(cases.map(c => [c.block,c.log,c.usdt]), [
    [141998964,1031,'2.017838'], [142012273,984,null], [142012152,432,null]
  ])
  for (const c of cases) {
    assert.match(c.hash, /^0x[a-f0-9]{64}$/)
    assert.deepEqual(links(c), ['https://explorer.anoma.net/transactions/56_'+c.hash+'_'+c.log,
      'https://bscscan.com/tx/'+c.hash])
    assert.equal(new Set(c.choices).size,3)
    assert.ok(c.choices[c.answer])
  }
})
test('all 27 first-try paths preserve mistakes after corrections, with no skips', () => {
  for(let i=0;i<27;i++) {
    const round=start()
    let correct=0
    for (const [k,c] of cases.entries()) {
      const first=Math.floor(i/3**k)%3
      assert.equal(choose(round,k+1,first),null)
      assert.equal(choose(round,k,first),first===c.answer)
      if(first===c.answer) correct++
      else assert.equal(choose(round,k,c.answer),true)
      assert.equal(choose(round,k,(c.answer+1)%3),null)
      assert.equal(round.first[k],first)
      assert.equal(round.solved,k+1)
    }
    assert.equal(summary(round).correct,correct)
    assert.equal(summary(round).attempted,3)
    assert.equal(summary(start()).attempted,0)
  }
})
test('invalid choices leave an unattempted sheet empty',()=>{
  const state=start()
  for (const answer of [-1,3,null,undefined,NaN,1.5,'0']) assert.equal(choose(state,0,answer),null)
  assert.deepEqual(state,start())
})
test('offline by default, no telemetry, no automatic external requests',()=>{
  assert.doesNotMatch(readFileSync('chain.js','utf8'), /\b(fetch|XMLHttpRequest|WebSocket|ethereum|localStorage|sessionStorage|innerHTML|sendBeacon)\b/)
  const page=readFileSync('index.html','utf8')
  for (const key of ['href="#chain"','id="chain"','src="chain.js"','href="chain.css"']) assert.ok(page.includes(key))
})
