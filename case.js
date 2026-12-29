'use strict'

// Destination tags come from Receiver['type'] in @anomaorg/anoma-app-sdk 2.0.1.
// Only a planning exercise. No actual addresses, transaction parameters or keys.
;(function(){
  const routes = {
    AnomaAddress: {operation:'Transfer', publicAddress:false, label:'Pay Address'},
    EvmAddress: {operation:'Burn', publicAddress:true, label:'Wallet address'}
  }
  const jobs=[
    {title:'Night market', rows:[
      {name:'Ada',role:'Art',kind:'AnomaAddress'},
      {name:'Ivo',role:'Type',kind:'EvmAddress'},
      {name:'Nia',role:'Paper',kind:'EvmAddress'}
    ], target:1, replacement:true,
    brief:'Ivo wants the destination kept off the public chain and has also confirmed a Pay Address. Nia approved a public wallet. Keep the print run moving where possible.',
    done:'Ivo’s confirmed Pay Address keeps this leg inside the pool. Nia’s approved withdrawal still exposes its destination address.'},
    {title:'Gallery opening', rows:[
      {name:'Sam',role:'Print',kind:'EvmAddress'},
      {name:'Bea',role:'Photo',kind:'AnomaAddress'},
      {name:'Rin',role:'Art',kind:'AnomaAddress'}
    ], target:0, replacement:false,
    brief:'Sam wants a private destination. The listed wallet is the only address Sam has confirmed. Keep the other two jobs moving.',
    done:'Sam’s payout is on hold until Sam confirms a Pay Address. The two remaining destinations stay inside the pool. Contract activity is still public.'}
  ]

  function projectRows(rows,pick){
    if(!Array.isArray(rows)||rows.length!==3||!Number.isInteger(pick)||pick<0||pick>7)throw Error('Invalid prediction')
    return rows.map((r,i)=>{
      if(!Object.hasOwn(routes,r.kind))throw Error('Unknown destination')
      const route=routes[r.kind]
      const selected=Boolean(pick & (1<<i))
      return {...r,...route,selected,correct:route.publicAddress===selected}
    })
  }
  function recommended({kind,privateOnly,replacement}){
    if(!Object.hasOwn(routes,kind)||typeof privateOnly!=='boolean'||typeof replacement!=='boolean')throw Error('Incomplete brief')
    if(!routes[kind].publicAddress||!privateOnly)return 'keep'
    return replacement?'replace':'pause'
  }
  const start=()=>({phase:'predict',index:0,pick:null,log:[],hint:''})
  const remedy=job=>recommended({...job.rows[job.target],privateOnly:true,replacement:job.replacement})
  function step(p,action,i){
    const job=jobs[p.index]
    if(action==='restart')return start()
    if(p.phase==='predict'){
      if(action==='pick'&&Number.isInteger(i)&&i>=0&&i<3)
        return {...p,pick:((p.pick??0)^(1<<i))||null}
      if(action==='none')return {...p,pick:p.pick===0?null:0}
      if(action==='reveal'&&p.pick!==null){
        const correct=projectRows(job.rows,p.pick).filter(r=>r.correct).length
        const result={pick:p.pick,correct,firstAction:null}
        return {...p,phase:'repair',log:p.log.concat(result)}
      }
    }
    if(p.phase==='repair'&&['replace','keep','pause'].includes(action)){
      const solution=remedy(job)
      const item=p.log[p.index]
      const firstAction=item.firstAction??action
      const log=p.log.slice(0,p.index).concat({...item,firstAction,actionCorrect:firstAction===solution})
      if(action===solution)return {...p,phase:'fixed',hint:'',log}
      const name=job.rows[job.target].name
      const hint=action==='keep'?'A wallet withdrawal would expose the very address '+name+' wants to keep off the public chain.':
        action==='pause'?name+' has already confirmed another route that fulfills the brief.':
        name+' has yet to confirm a Pay Address. A wallet address cannot stand in for one.'
      return {...p,hint,log}
    }
    if(p.phase==='fixed'&&action==='next'){
      if(p.index===jobs.length-1)return {...p,phase:'summary'}
      return {...start(),index:p.index+1,log:p.log}
    }
    throw Error('Invalid lesson step')
  }

  // Score the proposed routes first. Updating a plan never changes the original grade.
  function report(p){
    const job=jobs[p.index]
    const rows=projectRows(job.rows,p.pick??0)
    const original=rows.filter(r=>r.publicAddress).length
    if(p.phase==='fixed'||p.phase==='summary'){
      const target=rows[job.target]
      const action=remedy(job)
      if(action==='replace')Object.assign(target,routes.AnomaAddress,{kind:'AnomaAddress'})
      if(action==='pause')Object.assign(target,{operation:'Held',publicAddress:false,kind:null,label:'On hold'})
    }
    return {rows,original,visible:rows.filter(r=>r.publicAddress).length,held:rows.filter(r=>r.operation==='Held').length}
  }

  function mount(doc){
    const root=doc.getElementById('desk')
    const find=selector=>root.querySelector(selector)
    const el=id=>find('#desk-'+id)
    const label=(id,text)=>{el(id).textContent=text}
    const actions=[...root.querySelectorAll('[data-desk]')]
    const tiles=actions.filter(b=>b.dataset.desk==='pick')
    const action=name=>find('[data-desk="'+name+'"]')
    const plan=el('plan')
    const branches=root.querySelectorAll('[data-path]')
    let current=start()
    const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
    function focus(id){
      const title=el(id)
      title.focus({preventScroll:true})
      const frame=plan.getBoundingClientRect()
      if(frame.top<0||frame.bottom>innerHeight)
        plan.scrollIntoView({block:'start',behavior:reduced()?'instant':'smooth'})
    }
    function paint(){
      const {phase,index,pick,log,hint}=current
      const job=jobs[index],r=report(current)
      const guessing=phase==='predict',fixed=phase==='fixed',done=phase==='summary'
      plan.dataset.phase=phase
      el('main').hidden=done
      el('results').hidden=!done
      if(!log.length)for(const k of jobs.keys()){
        label('score'+k,'')
        label('miss'+k,'')
        label('action'+k,'')
      }
      label('step',done?'First tries':'Job '+(index+1)+' of 2')
      if(done)el('title').removeAttribute('aria-describedby')
      else el('title').setAttribute('aria-describedby','desk-ask')
      label('title',done?'How did you do?':job.title)
      if(done){
        for(const [k,t] of log.entries()){
          label('score'+k,t.correct+' / 3')
          label('action'+k,t.actionCorrect?'Plan right on the first try':'Plan corrected after a hint')
          const errors=projectRows(jobs[k].rows,t.pick).filter(row=>!row.correct)
          label('miss'+k,errors.length?errors.map(row=>row.name+(row.publicAddress?' had a public exit.':' stayed inside the pool.')).join(' '):'All three predictions matched.')
        }
        return
      }
      label('ask',guessing?'Mark every destination address visible on the public chain.':
        fixed?'Revised plan · '+r.visible+' public '+(r.visible===1?'address':'addresses')+' · '+r.held+' held':
        log[index].correct+' of 3 predictions right · '+r.original+' public '+(r.original===1?'address':'addresses'))
      tiles.forEach((tile,i)=>{
        const row=r.rows[i]
        const selected=Boolean(pick&(1<<i))
        const value=row.operation==='Held'?'Paused':row.publicAddress?'Public exit':'Inside pool'
        tile.dataset.result=guessing?'':row.operation==='Held'?'held':row.publicAddress?'exit':'pool'
        branches[i].dataset.path=guessing?(selected?'picked':''):tile.dataset.result
        tile.disabled=!guessing
        if(guessing)tile.setAttribute('aria-pressed',String(selected))
        else tile.removeAttribute('aria-pressed')
        tile.querySelector('b').textContent=row.name
        tile.querySelector('.job-role').textContent=row.role
        tile.querySelector('.job-route').textContent=guessing?(index===0?row.label:row.kind):row.operation
        tile.querySelector('.job-mark').textContent=guessing?(selected?'Marked':'Mark'):value
        tile.querySelector('.job-hit').textContent=!guessing&&!fixed?(row.correct?'Right':'Missed'):''
      })
      action('none').setAttribute('aria-pressed',String(pick===0))
      action('reveal').disabled=pick===null
      el('guess').hidden=!guessing
      el('fix').hidden=phase!=='repair'
      el('fixed').hidden=!fixed
      label('brief',job.brief)
      el('decide').setAttribute('aria-label','Choose a plan for '+job.rows[job.target].name)
      label('hint',hint)
      label('outcome',job.done)
      action('next').textContent=index===0?'Try a different job →':'See my first tries →'
    }
    for(const button of actions)button.addEventListener('click',()=>{
      const before=current.phase
      current=step(current,button.dataset.desk,tiles.indexOf(button))
      paint()
      if(before!==current.phase){
        if(plan.animate&&!reduced()){
          plan.getAnimations().forEach(a=>a.cancel())
          plan.animate([{opacity:.78,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:195,easing:'ease-out'})
        }
        focus('title')
      }
    })
    paint()
    root.hidden=false
    doc.getElementById('desk-link').hidden=false
    doc.getElementById('desk-jump').hidden=false
  }
  if(typeof module!=='undefined')module.exports={routes,jobs,projectRows,recommended,start,step,report}
  else mount(document)
})()
