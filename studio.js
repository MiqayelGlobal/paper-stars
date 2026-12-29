(function (root, factory) {
  'use strict'
  const model=factory()
  if (typeof module==='object' && module.exports) module.exports=model
  else model.mount(root.document)
})(globalThis, function(){
  'use strict'
  const fields=[
    {key:'title',name:'Poster title',value:'Night Market'},
    {key:'artist',name:'Artist',value:'Jo'},
    {key:'fee',name:'Fee',value:'24 paper stars'},
    {key:'ref',name:'Order code',value:'PS–024'},
    {key:'count',name:'Print run',value:'60 copies'},
    {key:'client',name:'Client',value:'Mira'}
  ]
  const jobs=[
    {to:'The print shop',short:'Printer',brief:'The printer needs the poster title and the number of copies. Jo approved just those two fields.', needs:['title','count'],allow:['count','title'],why:'The printer can prepare the right run without knowing anyone’s fee.'},
    {to:'The exhibition wall',short:'Gallery',brief:'Make a public label. Jo wants credit for the work and approves showing only the title and artist name.',needs:['title','artist'],allow:['artist','title'],why:'The gallery can credit Jo. The client and the order stay off the wall.'},
    {to:'The studio ledger',short:'Ledger',brief:'The studio clerk needs to reconcile a fee with its order code. Both people approved that pair for the internal ledger.',needs:['fee','ref'],allow:['ref','fee'],why:'The ledger has its two fields. This is an internal studio exercise, not a tax document.'},
    {to:'The festival blog',short:'Blog',brief:'A blogger asks how much Jo earned. Jo approved a public credit but never agreed to publish the fee.',needs:['fee'],allow:['artist','title'],why:'A request for a fee isn’t permission to disclose it. Ask Jo first.'}
  ]
  const label=key=>fields.find(item=>item.key===key).name
  const begin=()=>({log:[],chosen:[],message:''})
  function decide(index,selected,hold){
    if(!Number.isInteger(index)||!jobs[index]||!Array.isArray(selected)||typeof hold!=='boolean'||
      selected.some(k=>!fields.some(d=>d.key===k))||new Set(selected).size!==selected.length)throw Error('Invalid exercise choice')
    const job=jobs[index]
    const blocked=job.needs.some(k=>!job.allow.includes(k))
    if(hold) return {done:blocked,kept:[],note:blocked?job.why:'You can complete this request with the approved fields. Check the brief again.'}
    if(blocked)return {done:false,kept:[],note:'This request needs something Jo hasn’t approved. You can hold the envelope.'}
    const extra=selected.filter(k=>!job.allow.includes(k))
    const missing=job.needs.filter(k=>!selected.includes(k))
    if(extra.length)return {done:false,kept:[],note:'Leave out '+extra.map(label).join(', ')+'. Those details aren’t approved for this audience.'}
    if(missing.length)return {done:false,kept:[],note:'Still needed · '+missing.map(label).join(', ')+'.'}
    return {done:true,kept:[...selected],note:job.why}
  }
  function pick(current,key){
    if(!fields.some(d=>d.key===key)||!jobs[current.log.length])throw Error('No open envelope')
    const a=current.chosen
    return {...current,chosen:a.includes(key)?a.filter(k=>k!==key):a.concat(key),message:''}
  }
  function check(current,hold){
    const output=decide(current.log.length,current.chosen,hold)
    return output.done?{log:current.log.concat({kept:output.kept,hold}),chosen:[],message:output.note}:{...current,message:output.note}
  }
  function undo(current){
    const prior=current.log.at(-1)
    return prior?{log:current.log.slice(0,-1),chosen:[...prior.kept],message:''}:begin()
  }
  function mount(doc){
    const get=id=>doc.getElementById(id)
    const put=(id,value)=>{get(id).textContent=value}
    const add=(tag,box,cls,content)=>{
      const el=doc.createElement(tag)
      if(cls)el.className=cls
      if(content)el.textContent=content
      box.append(el)
      return el
    }
    const motion=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches
    let state=begin()
    const progress=jobs.map(j=>add('li',get('st-progress'),'',j.short))
    const buttons=fields.map(d=>{
      const el=add('button',get('st-pieces'),'st-chip')
      el.type='button'
      el.dataset.field=d.key
      add('span',el,'st-name',d.name)
      add('b',el,'',d.value)
      el.addEventListener('click',()=>{state=pick(state,d.key);paint(false)})
      return el
    })
    function bind(key,action,label){
      const el=add('button',get('st-'+key),'st-action',label)
      el.type='button'
      el.dataset.action=key
      el.addEventListener('click',()=>{
        const before=state.log.length
        state=action(state)
        const changed=before!==state.log.length
        paint(changed)
        if(changed){
          const head=get('st-to')
          head.focus({preventScroll:true})
          if(head.getBoundingClientRect().top<16||head.getBoundingClientRect().top>innerHeight-60)
            get('studio').scrollIntoView({behavior:motion()?'smooth':'instant',block:'start'})
        }
      })
      return el
    }
    const stepBack=bind('undo',undo,'Back')
    bind('reset',begin,'Start over')
    bind('seal',s=>check(s,false),'Check envelope')
    bind('hold',s=>check(s,true),'Hold for consent')
    bind('all',s=>({...s,chosen:s.chosen.length===fields.length?[]:fields.map(d=>d.key),message:''}),'Use full receipt')
    function paint(changed){
      const i=state.log.length, job=jobs[i]
      const labels=fields.filter(item=>state.chosen.includes(item.key))
      const finished=!job
      get('st-open').hidden=finished
      get('st-closed').hidden=!finished
      stepBack.disabled=!i
      progress.forEach((item,k)=>{
        item.classList.toggle('done',k<i)
        item.setAttribute('aria-current',k===i?'step':'false')
      })
      put('st-to',job?job.to:'Three notes. One request on hold.')
      put('st-index',job?'Envelope 0'+(i+1)+' / 04':'All four decisions')
      put('st-brief',job?job.brief:'A shielded transfer can keep payment details off a public ledger. People can still share details in a receipt or a message. Check both audiences.')
      put('st-status',state.message)
      get('st-status').classList.toggle('allow',changed)
      get('st-all').firstChild.textContent=labels.length===fields.length?'Clear all six':'Use full receipt'
      buttons.forEach((el,j)=>el.setAttribute('aria-pressed',String(state.chosen.includes(fields[j].key))))
      const preview=get('st-preview')
      preview.replaceChildren()
      if(job){
        put('st-count',labels.length+' / 6 fields')
        put('st-dest',job.short)
        if(!labels.length)add('p',preview,'st-blank','Choose only what belongs here.')
        for(const label of labels){
          const item=add('div',preview,'st-line')
          add('span',item,'',label.name)
          add('strong',item,'',label.value)
        }
      }else{
        get('st-summary').replaceChildren()
        state.log.forEach(({kept,hold},n)=>{
          const item=add('li',get('st-summary'),'')
          add('strong',item,'',jobs[n].short)
          add('span',item,'',hold?'Held · no details':fields.filter(f=>kept.includes(f.key)).map(f=>f.value).join(' · '))
        })
      }
      if(motion()){
        const target=changed?get('st-step'):preview
        target.getAnimations().forEach(a=>a.cancel())
        target.animate([{opacity:.65,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'})
      }
    }
    paint(false)
  }
  return {fields,jobs,decide,begin,pick,check,undo,mount}
})
