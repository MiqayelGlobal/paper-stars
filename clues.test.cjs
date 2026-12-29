'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const read=file=>require('node:fs').readFileSync(require('node:path').join(__dirname,file),'utf8')
const {formatTokenAmount,roundDecimalString}=require('./sdk-display.js')
const {jobs,rounds,matching,start,step,review}=require('./clues.js')

test('SDK display uses the pinned rounding boundary and preserves a tiny nonzero amount',()=>{
  const display=amount=>formatTokenAmount(amount,{symbol:'star'})
  assert.equal(display('24.5600001'),'24.560000 STAR')
  assert.equal(display('24.5600004'),'24.560000 STAR')
  assert.equal(display('24.5600005'),'24.560001 STAR')
  assert.equal(display('24.0000001'),'24.0000001 STAR')
  assert.equal(display('0.00000014'),'0.00000014 STAR')
  assert.equal(display('0.00000019'),'0.00000019 STAR')
  assert.equal(roundDecimalString('0.00000014',6),'0.000000')
  assert.equal(display('9.9999999'),'10.000000 STAR')
  assert.equal(formatTokenAmount('9.99',{symbol:'star'},true),'9.99')
})

test('Every clue set matches an independently specified group on the six-order proof sheet',()=>{
  // Bit zero is the price. Then release day, then poster design.
  const groups=[['ABCDEF'],['AB','CD','E','F'],['AC','BE','DF'],['A','B','C','D','E','F'],
                ['AD','BF','CE'],['A','B','C','D','E','F'],['A','B','C','D','E','F'],['A','B','C','D','E','F']]
  assert.equal(jobs.length,6)
  assert.equal(new Set(jobs.map(j=>j.raw)).size,jobs.length)
  for(const [i,order] of jobs.entries())for(const [mask,sets] of groups.entries()){
    const result=matching(i,mask)
    assert.equal(result.join(''),sets.find(group=>group.includes(order.id)))
    for(const bit of [1,2,4])assert.ok(matching(i,mask|bit).every(id=>result.includes(id)))
  }
  for(const pair of [[-1,1],[6,1],[0,-1],[0,8],[0,null],[1,1.5]])assert.throws(()=>matching(...pair))
})

test('All first guesses survive redactions and the second brief, including corrections',()=>{
  for(const a of [1,2,3])for(const b of [1,2,3]){
    let s=start()
    assert.equal(review(s).matches,null)
    for(const [i,guess] of [a,b].entries()){
      const bit=[2,4][i]
      assert.equal(s.index,i)
      assert.equal(s.mask,1)
      assert.throws(()=>step(s,'toggle',1))
      assert.throws(()=>step(s,'next'))
      s=step(s,'guess',guess)
      assert.equal(review(s).matches.length,[2,1][i])
      const raw=step(s,'compare')
      assert.equal(raw.raw,true)
      assert.deepEqual(review(raw),review(s))
      assert.equal(step(raw,'compare').raw,false)
      assert.throws(()=>step(s,'guess',guess))
      assert.throws(()=>step(s,'next'))
      assert.throws(()=>step(s,'toggle',3))
      s=step(s,'toggle',bit)
      assert.equal(review(s).matches.length,1)
      assert.equal(review(s).ready,false)
      s=step(s,'toggle',1)
      assert.equal(review(s).matches.length,2)
      assert.equal(review(s).ready,true)
      s=step(s,'toggle',bit)
      assert.equal(review(s).matches.length,6)
      assert.equal(review(s).ready,false)
      assert.throws(()=>step(s,'next'))
      s=step(step(s,'toggle',bit),'next')
    }
    assert.equal(s.phase,'done')
    assert.deepEqual(s.guesses,[a,b])
    assert.deepEqual(review(s).answers,[2,1])
    assert.equal(review(s).correct,Number(a===2)+Number(b===1))
    assert.deepEqual(step(s,'restart'),start())
  }
})

test('Each brief has just one edit that serves the request while leaving at least two matches',()=>{
  assert.equal(rounds.length,2)
  let s=start()
  for(const goal of [2,4]){
    const r=step(s,'guess',1)
    for(let mask=0;mask<8;mask++){
      const result=review({...r,mask})
      assert.equal(result.ready,mask===goal)
    }
    s=step(step(step(r,'toggle',1),'toggle',goal),'next')
  }
  for(const guess of [null,0,4,1.2])assert.throws(()=>step(start(),'guess',guess))
})

test('Local scripts, no dynamic evaluation, no inputs, no storage or connection',()=>{
  const html=read('index.html')
  for(const needle of ['id="clues"','href="#clues"','href="clues.css"','src="sdk-display.js"','src="clues.js"'])
    assert.ok(html.includes(needle),needle)
  assert.ok(html.indexOf('sdk-display.js')<html.indexOf('clues.js'))
  assert.match(html,/connect-src 'none'/)
  assert.doesNotMatch(html,/<(?:input|form|iframe)|src="https?:/i)
  for(const fn of ['sdk-display.js','clues.js'])assert.doesNotMatch(read(fn),/\b(?:fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|eval|innerHTML|sendBeacon|clipboard|cookie|ethereum)\b/)
})

test('Free play reaches all 48 combinations and preserves both scores on return',()=>{
  let s=start()
  assert.throws(()=>step(s,'explore'))
  for(const goal of [2,4])s=step(step(step(step(s,'guess',2),'toggle',1),'toggle',goal),'next')
  const before=review(s)
  s=step(s,'explore')
  assert.throws(()=>step(s,'order',6))
  for(const [i,order] of jobs.entries()){
    s=step(s,'order',i)
    assert.equal(review(s).job.id,order.id)
    for(let mask=0;mask<8;mask++){
      for(const bit of [1,2,4])if((mask^s.mask)&bit)s=step(s,'toggle',bit)
      assert.deepEqual(review(s).matches,matching(i,mask))
    }
  }
  assert.deepEqual(review(step(s,'next')),before)
})
