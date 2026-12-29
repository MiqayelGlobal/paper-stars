const {test}=require('node:test')
const {strict:assert}=require('node:assert')
const {evaluate,examples}=require('./editor.js')
test('every version of 500 orders matches an independent integer display oracle',()=>{
 let total=0
 for(let i=0;i<5;i++)for(let x=0;x<10;x++)for(let y=0;y<10;y++){
   const cost=(id,d)=>Math.floor((245600000+id+d+5)/10)
   const answers=[]
   for(let mask=0;mask<4;mask++){
     const matches=[0,1,2,3,4].filter(j=>(!(mask&1)||cost(j,x)===cost(i,x))&&(!(mask&2)||cost(j,y)===cost(i,y)))
     answers.push(matches)
   }
   const count=m=>(m&1)+((m>>1)&1)
   const most=Math.max(...answers.map((r,m)=>r.length>=3?count(m):0))
   for(let mask=0;mask<4;mask++){
     const result=evaluate(i,x,y,mask)
     assert.deepEqual(result.left,answers[mask])
     assert.equal(result.best,most)
     assert.equal(result.accepted,answers[mask].length>=3&&count(mask)===most)
     assert.equal(result.totals[0],(mask&1)?'24.'+String(cost(i,x)-24000000)+' STAR':'Hidden')
     assert.equal(result.totals[1],(mask&2)?'24.'+String(cost(i,y)-24000000)+' STAR':'Hidden')
     total++
   }
 }
 assert.equal(total,2000)
})
test('all four scenarios have an answer, including two equivalent choices',()=>{
 assert.deepEqual(examples.map(e=>[0,1,2,3].filter(m=>evaluate(...e,m).accepted)),[[1,2],[2],[0],[3]])
 for(const m of [-1,4,1.5,null,NaN,'1'])assert.throws(()=>evaluate(1,2,3,m))
})
