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
  if(typeof module==='object') {module.exports={check,issue};return}
  const el = name => document.getElementById('print-'+name)
  const customer=2
  let draft=3, past=0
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
  const paint = () => {
    const state=check(customer,draft,past)
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i+1===draft)))
    el('history').textContent=past ? 'Earlier request · '+(past===1?'A':'B') : 'First edition'
    el('a').textContent=draft&1?rows[customer][0]:'Omitted'
    el('b').textContent=draft&2?rows[customer][1]:'Omitted'
    el('count').textContent=state.alone.length+' on this sheet → '+state.after.length+' in all'
    el('plans').textContent=names(state.after)
    el('state').dataset.safe=String(state.allowed)
    el('note').textContent=state.allowed ?
      (past ? 'Same edition. Try the other receipt to see why the next download matters.' :
        'Three plans still fit. Save this sheet, then switch receipts.') :
      (past ? 'Blocked. Someone with both editions could identify Coral. Reuse the first edition.' :
        'Blocked. Each total fits three plans. Put them together and only Coral fits. Pick just one.')
    save.disabled=!state.allowed
    save.textContent=state.allowed?'Save class sheet · SVG':'Download blocked'
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      el('state').getAnimations().forEach(a=>a.cancel())
      el('state').animate([{opacity:.65,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:175})
    }
  }
  save.onclick=()=>{
    const svg=issue(customer,draft,past)
    const a=document.createElement('a')
    a.download='paper-stars-class.svg'
    a.href=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}))
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    past|=draft
    paint()
  }
  paint()
  document.getElementById('handout').hidden=false
  el('jump').hidden=false
})()
