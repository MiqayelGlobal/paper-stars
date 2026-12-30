'use strict'
;(() => {
  const sdk = typeof module === 'object' ? require('./sdk-display.js') : window.paperDisplay
  const plans = ['Amber','Blue','Coral','Dusk','Elm']
  const prices = plans.map((_,i) => '24.' + (5600000+i))
  const rows = plans.map((_,i) => [2,3].map(t =>
    sdk.formatTokenAmount('24.' + (5600000+i+t),{symbol:'star'})))

  function check(plan,draft,past) {
    if(!Number.isInteger(plan) || plan<0 || plan>=plans.length ||
      ![1,2,3].includes(draft) || ![0,1,2,3].includes(past)) throw new RangeError('Invalid sheet')
    const matches = mask => rows.flatMap((row,id) =>
      row.every((v,j) => !(mask & (1<<j)) || v===rows[plan][j]) ? [id] : [])
    const alone = matches(draft)
    const after = matches(draft | past)
    return {alone,after,allowed:after.length>=3}
  }

  // Build a new static worksheet solely from public prices and the released column.
  // With these prices no two-column handout meets the threshold.
  function issue(plan,draft,past) {
    if(!check(plan,draft,past).allowed || draft===3)
      throw new Error('Fewer than three plans still fit')
    const line = (x,y,size,content) =>
      '<text x="'+x+'" y="'+y+'" font-size="'+size+'">'+content+'</text>'
    const j = draft-1
    return [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 820" width="640" height="820">',
      '<rect width="640" height="820" fill="#f7f5eb"/>',
      '<g fill="#1d2441" font-family="Arial, sans-serif">',
      '<path fill="#9d391d" d="M60 36l6 15 15 6-15 6-6 15-6-15-15-6 15-6Z"/>',
      line(98,65,20,'PAPER STARS   /   CLASSROOM EDITION'),
      '<g font-family="Georgia, serif">'+line(42,144,47,'Which plans still fit?')+'</g>',
      line(42,194,21,'A fictional AnomaPay receipt includes a tip.'),
      line(42,226,21,'Add the tip. Round to six decimals, rounding 5 up.'),
      '<rect x="42" y="257" width="556" height="114" rx="15" fill="#eeeada"/>',
      line(65,297,20,'RECEIPT '+(j?'B':'A')+'     /     TIP 0.000000'+(j+2)+' STAR'),
      '<g font-family="monospace">'+line(65,346,36,rows[plan][j])+'</g>',
      line(42,420,21,'Circle every price that could produce the total.'),
      ...plans.map((p,i)=>line(48,469+43*i,23,p)+line(260,469+43*i,23,prices[i]+' STAR')),
      '<path stroke="#9d391d" d="M42 684H598"/>',
      line(42,730,21,'What could a second receipt reveal?'),
      line(42,778,17,'Invented amounts. A classroom exercise about disclosure.'),
      '</g></svg>'
    ].join('\n')
  }
  const customer=2
  async function recognize(file) {
    // Compare raw bytes only. Never render, parse, or reuse a supplied file.
    if(!file || !Number.isInteger(file.size) || file.size<1 || file.size>4096)
      throw new Error('Unsupported sheet')
    const bytes=new Uint8Array(await file.arrayBuffer())
    for(const edition of [1,2]) {
      const original=new TextEncoder().encode(issue(customer,edition,0))
      if(bytes.length===original.length && bytes.every((v,i)=>v===original[i])) return edition
    }
    throw new Error('Unrecognized worksheet')
  }
  function merge(history,edition) {
    if(![0,1,2,3].includes(history) || ![1,2].includes(edition)) throw new RangeError('Invalid edition')
    return history | edition
  }
  if(typeof module==='object') {module.exports={check,issue,recognize,merge};return}
  const el = name => document.getElementById('print-'+name)
  let draft=3, past=0, busy=false, warning=false
  const buttons = ['A only','B only','Both'].map((label,i)=>{
    const b=document.createElement('button')
    b.type='button'
    b.textContent=label
    b.onclick=()=>{draft=i+1;paint()}
    el('pick').append(b)
    return b
  })
  const save=document.createElement('button')
  save.type='button'
  save.className='solid'
  save.textContent='Save class sheet · SVG'
  el('actions').append(save)
  const names = ids => ids.map(i=>plans[i]).join(' · ')
  function add(parent,tag,id,label='') {
    const node=document.createElement(tag)
    node.id='print-'+id
    node.textContent=label
    if(tag==='button') node.type='button'
    parent.append(node)
    return node
  }
  const earlier=add(el('title').parentElement,'div','earlier')
  const info=add(earlier,'div','info','After a reload, choose or drop each earlier SVG here, one at a time. Only unchanged Paper Stars sheets match. The files stay on this device. A match cannot tell you who saw the sheet.')
  info.className='caption'
  const pick=add(earlier,'button','load','Check an earlier sheet')
  pick.setAttribute('aria-describedby',info.id)
  const input=add(earlier,'input','file')
  input.type='file'
  input.accept='.svg'
  input.hidden=true
  pick.onclick=()=>input.click()
  const feedback=add(earlier,'div','feedback')
  feedback.setAttribute('role','status')
  const clear=add(earlier,'button','clear','Dismiss unknown file')
  clear.hidden=true
  clear.onclick=()=>{
    warning=false
    clear.hidden=true
    feedback.textContent='File ignored. Earlier editions still count.'
    paint()
    pick.focus({preventScroll:true})
  }
  const quiz=add(earlier,'div','question')
  quiz.hidden=true
  const prompt=add(quiz,'div','prompt')
  const result=add(quiz,'div','answer')
  result.setAttribute('role','status')
  let first
  for(const [i,label] of ['Yes','No'].entries()) {
    const choice=add(quiz,'button','answer-'+i,label)
    choice.onclick=()=>{
      first??=label
      for(const button of quiz.querySelectorAll('button')) {
        button.setAttribute('aria-pressed',String(button===choice))
      }
      const record='First answer · '+first+'. '+(first!==label?'Now · '+label+'. ':'')
      result.textContent=record+(i===1
        ? 'Correct. The same students can combine both totals even in separate folders.'
        : 'Try again. The folder changed. Did the audience change?')
    }
  }
  const receive=async files=>{
    if(busy || warning || past===3) return
    busy=true
    feedback.textContent='Checking this sheet…'
    paint()
    try {
      if(files.length!==1) throw new Error('One sheet at a time')
      const edition=await recognize(files[0])
      past=merge(past,edition)
      const letter=edition===1?'A':'B'
      feedback.textContent=past===3?'Both editions are present. No further downloads in this session.':
        'Edition '+letter+' matches. You can reuse it.'
      if(past!==3) {
        draft=edition
        quiz.hidden=false
        prompt.textContent='A class already has '+letter+'. Can you give the same students '+(edition===1?'B':'A')+' in another folder and still keep three plans possible?'
      } else quiz.hidden=true
    } catch {
      warning=true
      feedback.textContent='Unrecognized file. Downloads paused. Only dismiss if this file has no bearing on the class. Try one unchanged worksheet at a time.'
      clear.hidden=false
    } finally {
      busy=false
      input.value=''
      paint()
    }
  }
  input.onchange=()=>receive(input.files)
  earlier.ondragover=e=>{
    e.preventDefault()
    if(!pick.disabled) earlier.dataset.over='yes'
  }
  earlier.ondragleave=()=>{earlier.dataset.over='no'}
  earlier.ondrop=e=>{
    e.preventDefault()
    earlier.dataset.over='no'
    receive(e.dataTransfer.files)
  }
  const paint = () => {
    const state=check(customer,draft,past)
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===draft)))
    el('history').textContent=['First edition','Previous sheet · A','Previous sheet · B','Previous sheets · A + B'][past]
    el('a').textContent=draft&1?rows[customer][0]:'Omitted'
    el('b').textContent=draft&2?rows[customer][1]:'Omitted'
    el('count').textContent=state.alone.length+' on this sheet → '+state.after.length+' in all'
    el('plans').textContent=names(state.after)
    const allowed=state.allowed && !busy && !warning
    pick.disabled=busy || warning || past===3
    el('state').dataset.safe=String(allowed)
    el('note').textContent=busy?'Checking this sheet…':warning?'Resolve the unknown file before saving.':
      past===3?'Blocked. The two existing sheets together identify Coral. No new sheet can undo that.':
      state.allowed ?
      (past ? 'Same edition. Try the other receipt to see why the next download matters.' :
        'Three plans still fit. Save this sheet, then switch receipts.') :
      (past ? 'Blocked. Someone with both editions could identify Coral. Reuse the first edition.' :
        'Blocked. Each total fits three plans. Put them together and only Coral fits. Pick just one.')
    save.disabled=!allowed
    save.textContent=allowed?'Save class sheet · SVG':'Download blocked'
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      el('state').getAnimations().forEach(a=>a.cancel())
      el('state').animate([{opacity:.65,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:175})
    }
  }
  save.onclick=()=>{
    if(busy || warning || !check(customer,draft,past).allowed) return
    const svg=issue(customer,draft,past)
    const a=document.createElement('a')
    a.download='paper-stars-class.svg'
    a.href=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}))
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    past=merge(past,draft)
    paint()
  }
  paint()
  document.getElementById('handout').hidden=false
  el('jump').hidden=false
})()
