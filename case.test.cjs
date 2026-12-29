const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
test('the mixed payout lesson is reachable and optional, with audited local assets',()=>{
  const html=read('index.html')
  for(const needle of ['id="desk"','href="#desk"','href="case.css"','src="case.js"','https://docs.anoma.net/transfers'])assert.ok(html.includes(needle),needle)
  assert.equal((html.match(/data-path=/g)||[]).length,3,'one route marker per recipient')
  assert.match(html,/connect-src 'none'/)
  assert.doesNotMatch(html,/<(?:input|form|iframe)|src="https?:/i)
  assert.doesNotMatch(read('case.js'),/\b(?:fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|eval|innerHTML|sendBeacon|clipboard|cookie)\b/)
  assert.doesNotMatch(read('case.css'),/@import|url\s*\(/i)
  assert.match(read('case.css'),/prefers-reduced-motion/)
})
const desk=()=>require('./case.js')
test('SDK destination tags have distinct meanings, unknown tags never default to shielded',()=>{
  const {routes,projectRows}=desk()
  assert.deepEqual(Object.keys(routes).sort(),['AnomaAddress','EvmAddress'])
  assert.throws(()=>projectRows([{name:'One',kind:'other'}],1))
  assert.throws(()=>projectRows([{name:'One',kind:'__proto__'}],1))
  for(const bad of [null,NaN,-1,8,1.5,'3',true])assert.throws(()=>projectRows(desk().jobs[0].rows,bad))
})
test('all 8 combinations of three recipients and all 8 predictions are scored independently',()=>{
  const {projectRows}=desk()
  for(let types=0;types<8;types++)for(let choice=0;choice<8;choice++){
    const rows=[0,1,2].map(i=>({name:String(i),kind:types&(1<<i)?'EvmAddress':'AnomaAddress'}))
    const p=projectRows(rows,choice)
    assert.equal(p.length,3)
    for(let i=0;i<3;i++){
      const visible=Boolean(types&(1<<i))
      assert.equal(p[i].publicAddress,visible)
      assert.equal(p[i].correct,visible===Boolean(choice&(1<<i)))
      assert.equal(p[i].operation,visible?'Burn':'Transfer')
    }
  }
})
test('approval and destination must both support a change',()=>{
  const {recommended}=desk()
  for(const kind of ['AnomaAddress','EvmAddress'])for(const privateOnly of [true,false])for(const replacement of [true,false]){
    const expected=kind==='EvmAddress'&&privateOnly?(replacement?'replace':'pause'):'keep'
    assert.equal(recommended({kind,privateOnly,replacement}),expected)
  }
  for(const bad of [{kind:'EvmAddress'}, {kind:'AnomaAddress',privateOnly:'true',replacement:false}, {kind:'x',privateOnly:false,replacement:true}])assert.throws(()=>recommended(bad))
})
function mark(p,mask){
  const {step}=desk()
  if(mask===0)return step(p,'none')
  for(let i=0;i<3;i++)if(mask&(1<<i))p=step(p,'pick',i)
  return p
}
test('576 two-job paths keep the first answers even after correction and never invent an address',()=>{
  const {start,step,jobs,report}=desk(),before=JSON.stringify(jobs)
  let paths=0
  for(let a=0;a<8;a++)for(let b=0;b<8;b++)for(const x of ['keep','replace','pause'])for(const y of ['keep','replace','pause']){
    let p=start()
    for(const [index,mask,action,expected,truth,remaining] of [[0,a,x,'replace',6,1],[1,b,y,'pause',1,0]]){
      p=step(mark(p,mask),'reveal')
      const locked=JSON.stringify(p)
      assert.throws(()=>step(p,'pick',0))
      assert.throws(()=>step(p,'reveal'))
      const first=step(p,action)
      assert.equal(JSON.stringify(p),locked)
      p=first
      if(action!==expected){
        assert.equal(p.phase,'repair')
        assert.throws(()=>step(p,'next'))
        p=step(p,expected)
      }
      assert.equal(p.phase,'fixed')
      const r=report(p)
      assert.equal(r.visible,remaining)
      assert.equal(r.held,index)
      assert.equal(r.rows.length,3)
      assert.deepEqual(r.rows.map(d=>d.operation),index===0?['Transfer','Transfer','Burn']:['Held','Transfer','Transfer'])
      const receipt=p.log[index]
      assert.equal(receipt.correct,[1,2,4].filter(bit=>(mask&bit)===(truth&bit)).length)
      assert.equal(receipt.pick,mask)
      assert.equal(receipt.firstAction,action)
      assert.equal(receipt.actionCorrect,expected===action)
      assert.throws(()=>step(p,expected))
      p=step(p,'next')
    }
    assert.equal(p.phase,'summary')
    assert.equal(p.log.length,2)
    assert.throws(()=>step(p,'next'))
    assert.deepEqual(step(p,'restart'),start())
    paths++
  }
  assert.equal(paths,576)
  assert.equal(JSON.stringify(jobs),before)
})
test('unanswered differs from an explicit prediction of zero, and unfinished work cannot advance',()=>{
  const {start,step}=desk()
  const p=start()
  for(const cmd of ['next','reveal','replace','pause','keep','send','constructor'])assert.throws(()=>step(p,cmd))
  for(const n of [-1,3,'0',null,2.5])assert.throws(()=>step(p,'pick',n))
  assert.equal(step(p,'none').pick,0)
  assert.equal(step(step(p,'none'),'pick',1).pick,2)
  assert.equal(step(step(p,'pick',1),'pick',1).pick,null)
  assert.equal(step(step(p,'none'),'reveal').phase,'repair')
})
