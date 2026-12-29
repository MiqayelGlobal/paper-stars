const test = require('node:test')
const assert = require('node:assert/strict')
const {jobs,step,start,review} = require('./clues.js')
function free(){
  let s=start()
  for(const bit of [2,4])s=step(step(step(step(s,'guess',2),'toggle',1),'toggle',bit),'next')
  return step(s,'explore')
}
function mask(s,m){
  for(const bit of [1,2,4])if((s.mask^m)&bit)s=step(s,'toggle',bit)
  return s
}
test('Separate anonymous notes can identify one order together',()=>{
  const first=free()
  const second=step(first,'pin')
  assert.equal(second.mask,0)
  assert.deepEqual(review(second).first,['A','B'])
  const together=step(second,'toggle',2)
  assert.deepEqual(review(together).current,['A','C'])
  assert.deepEqual(review(together).matches,['A'])
  assert.equal(review(together).combinedOnly,true)
  const unpinned=step(together,'unpin')
  assert.deepEqual(review(unpinned).matches,['A','C'])
  assert.deepEqual(step(unpinned,'next').guesses,[2,2])
  assert.throws(()=>step(together,'pin'))
  assert.throws(()=>step(together,'order',1))
  assert.throws(()=>step(first,'unpin'))
  assert.throws(()=>step(mask(first,0),'pin'))
  assert.throws(()=>step(start(),'pin'))
  assert.deepEqual(step(together,'restart'),start())
})
test('Every two-note combination agrees with independent printed order groups',()=>{
  const signatures=['000','011','102','120','212','321']
  const ids='ABCDEF'
  const list=(i,m)=>[...ids].filter((id,j)=>[0,1,2].every(k=>!(m&(1<<k))||signatures[i][k]===signatures[j][k]))
  let n=0,isolated=0
  for(const [i] of jobs.entries())for(let a=1;a<8;a++)for(let b=0;b<8;b++){
    const state=mask(step(mask(step(free(),'order',i),a),'pin'),b)
    const first=list(i,a),current=list(i,b),matches=first.filter(v=>current.includes(v))
    const actual=review(state)
    assert.deepEqual(actual.first,first)
    assert.deepEqual(actual.current,current)
    assert.deepEqual(actual.matches,matches)
    const risk=matches.length===1&&first.length>1&&current.length>1
    assert.equal(actual.combinedOnly,risk)
    n++
    if(risk)isolated++
  }
  assert.equal(n,336)
  assert.equal(isolated,28)
})
