'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {join}=require('node:path')
const read=s=>readFileSync(join(__dirname,s),'utf8')
const {jobs,fields,decide,begin,pick,check,undo}=require('./studio.js')
const expected=['title,count','title,artist','ref,fee','']
test('all 512 possible choices give a truthful disposition for the four fictional briefs',()=>{
 assert.equal(jobs.length,4)
 assert.equal(fields.length,6)
 let n=0,ok=0
 for(let i=0;i<4;i++){
   for(let mask=0;mask<64;mask++){
     const selected=fields.filter((d,k)=>mask&(1<<k)).map(d=>d.key)
     for(const hold of [false,true]){
       const result=decide(i,selected,hold)
       const correct=i===3?hold:!hold&&[...selected].sort().join(',')===expected[i].split(',').sort().join(',')
       assert.equal(result.done,correct)
       if(result.done){
         assert.deepEqual(result.kept.slice().sort(),i===3?[]:selected.slice().sort())
         ok++
       }
       assert.ok(result.note)
       n++
     }
   }
 }
 assert.equal(n,512)
 assert.equal(ok,3+64)
})
test('a fee request without permission must be held, even if it is possible to assemble an answer',()=>{
 assert.equal(decide(3,['fee'],false).done,false)
 assert.equal(decide(3,[],false).done,false)
 assert.equal(decide(3,['fee'],true).kept.length,0)
 assert.equal(decide(0,['count','title','client'],false).done,false)
 assert.equal(decide(2,['ref','fee','artist'],false).done,false)
 for(const fn of [()=>decide(5,[],true),()=>decide(0,['title','title'],false),()=>decide(0,['anything'],false),()=>decide(1,null,false),()=>decide(1,[],'false')])assert.throws(fn)
})
test('no accidental disclosures on retry, undo, restart or attempted repeat',()=>{
 let p=begin()
 p=pick(p,'title')
 p=pick(p,'fee')
 const miss=check(p,false)
 assert.equal(miss.log.length,0)
 p=pick(miss,'fee')
 p=pick(p,'count')
 const snap=JSON.stringify(p)
 const next=check(p,false)
 assert.equal(JSON.stringify(p),snap)
 assert.deepEqual(next.chosen,[])
 assert.deepEqual(undo(next).chosen,p.chosen)
 assert.deepEqual(undo(begin()),begin())
 p=next
 for(const ids of [['title','artist'],['fee','ref']]){
   for(const k of ids)p=pick(p,k)
   p=check(p,false)
 }
 const done=check(pick(p,'fee'),true)
 assert.equal(done.log.length,4)
 assert.deepEqual(done.log[3].kept,[])
 assert.deepEqual(undo(done).chosen,[])
 assert.throws(()=>check(done,false))
 assert.throws(()=>pick(done,'count'))
 assert.equal(begin().log.length,0)
})
test('offline lesson uses fixed data only, exposes no wallet, tracking or transmission',()=>{
 const html=read('index.html'), s=read('studio.js')
 assert.match(html,/id="studio"/)
 assert.match(html,/href="#studio"/)
 assert.match(html,/src="studio.js"/)
 assert.match(html,/href="studio.css"/)
 assert.match(html,/connect-src 'none'/)
 assert.doesNotMatch(s,/\b(?:fetch|XMLHttpRequest|WebSocket|ethereum|localStorage|sessionStorage|eval|innerHTML|sendBeacon|clipboard|cookie)\b/)
 assert.match(read('studio.css'),/prefers-reduced-motion/)
})
