'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {inspect}=require('./subtotal.js')
const sdk=require('./sdk-display.js')
test('all ten tips checked against exact integers and the shipped SDK renderer',()=>{
 const exposed=[]
 for(let tip=0;tip<10;tip++){
  const result=inspect(tip)
  assert.equal(result.original[0],result.original[1])
  for(const [i,raw]of [245600001,245600004].entries()){
   const exact='24.'+String(raw+tip).slice(2)
   assert.equal(result.exact[i],exact)
   assert.equal(result.display[i],sdk.formatTokenAmount(exact,{symbol:'star'}))
   const micros=Math.floor((raw+tip+5)/10)
   assert.equal(result.display[i],'24.'+String(micros).slice(2)+' STAR')
  }
  assert.equal(result.exposed,result.display[0]!==result.display[1])
  if(result.exposed)exposed.push(tip)
 }
 assert.deepEqual(exposed,[1,2,3])
})
test('invalid values fail closed',()=>{
 for(const x of [null,undefined,'2',-1,10,1.5,{},NaN])assert.throws(()=>inspect(x))
})
test('exercise uses no account, storage or network APIs',()=>{
 const source=require('node:fs').readFileSync(__dirname+'/subtotal.js','utf8')
 assert.doesNotMatch(source,/\b(?:fetch|WebSocket|XMLHttpRequest|localStorage|sessionStorage|innerHTML|eval|sendBeacon|ethereum)\b/)
})
