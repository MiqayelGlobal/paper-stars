'use strict'
;(function(){
  const sdk=typeof module==='object'?require('./sdk-display.js'):window.paperDisplay
  // Same fictitious amounts as rows A and B. Keep all seven decimal places.
  const prices=[245600001n,245600004n]
  const raw=value=>String(value/10000000n)+'.'+String(value%10000000n).padStart(7,'0')
  const show=amount=>sdk.formatTokenAmount(amount,{symbol:'star'})
  function inspect(tip){
    if(!Number.isInteger(tip)||tip<0||tip>9)throw Error('Choose one digit')
    const original=prices.map(value=>show(raw(value)))
    const exact=prices.map(value=>raw(value+BigInt(tip)))
    const display=exact.map(show)
    return {original,exact,display,exposed:display[0]!==display[1]}
  }
  function mount(doc){
    const root=doc.getElementById('subtotal')
    const el=name=>doc.getElementById('sub-'+name)
    const attempts=new Map()
    const buttons=Array.from({length:10},(_,digit)=>{
      const b=doc.createElement('button')
      b.type='button'
      b.textContent=String(digit)
      b.onclick=()=>paint(digit,true)
      el('keys').append(b)
      return b
    })
    function paint(tip,animate){
      const proof=inspect(tip)
      attempts.set(tip,proof.exposed)
      root.dataset.separate=String(proof.exposed)
      el('digit').textContent=String(tip)
      el('base').textContent=proof.original[0]
      el('a').textContent=proof.display[0]
      el('b').textContent=proof.display[1]
      el('answer').textContent=proof.exposed?'One order per total':'Both orders still fit'
      const found=[...attempts].filter(([,different])=>different).map(([k])=>k).sort()
      el('count').textContent=attempts.size+' of 10 tried · '+(found.length?'Distinct totals for '+found.join(', '):'No differences found yet')
      el('why').textContent=attempts.size===10?'Keep the total off the post if the studio can link it back to one person. Even equal totals can leave other clues.':
        proof.exposed?'With the tip known, one posted total now picks out A or B. Try the next digit.':
        'The same display can hide two different prices. Try another tip.'
      el('math').textContent=['A','B'].map((name,i)=>name+'   '+raw(prices[i])+' + '+raw(BigInt(tip))+' = '+proof.exact[i]).join('\n')
      buttons.forEach((b,i)=>{
        b.setAttribute('aria-pressed',String(i===tip))
        b.dataset.checked=String(attempts.has(i))
        b.setAttribute('aria-label','Tip digit '+i+(attempts.has(i)?attempts.get(i)?', different totals':', same total':', untried'))
      })
      if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        for(const node of [el('digit'),el('a'),el('b')]){
          node.getAnimations().forEach(a=>a.cancel())
          node.animate([{opacity:.58,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:175,easing:'ease-out'})
        }
      }
    }
    const reset=doc.createElement('button')
    reset.id='sub-reset'
    reset.type='button'
    reset.textContent='Reset ↺'
    root.querySelector('.sub-top').append(reset)
    reset.onclick=()=>{attempts.clear();el('details').open=false;paint(0,true)}
    paint(0,false)
    root.hidden=false
    el('link').hidden=false
  }
  if(typeof module==='object')module.exports={inspect}
  else mount(document)
})()
