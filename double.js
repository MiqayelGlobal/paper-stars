'use strict'
;(function(){
  const sdk=typeof module==='object'?require('./sdk-display.js'):window.paperDisplay
  // Five invented fixed-price subscriptions, spaced one ten-millionth apart.
  function intersect(hidden,x,y){
    if([hidden,x,y].some(v=>!Number.isInteger(v)||v<0||v>9)||hidden>=5)throw Error('Choose a plan and two digits')
    const ids=[0,1,2,3,4]
    const format=(i,t)=>sdk.formatTokenAmount('24.'+String(5600000+i+t),{symbol:'star'})
    const totals=[format(hidden,x),format(hidden,y)]
    const one=ids.filter(i=>format(i,x)===totals[0])
    const two=ids.filter(i=>format(i,y)===totals[1])
    return {totals,one,two,both:one.filter(i=>two.includes(i))}
  }
  if(typeof module==='object'){module.exports={intersect};return}
  const el=k=>document.getElementById('pair-'+k)
  for(const key of ['reset','hide']){
    const button=document.createElement('button')
    button.id='pair-'+key
    button.type='button'
    if(key==='reset')button.textContent='Reset ↺'
    el(key+'-slot').append(button)
  }
  const catalog=['Amber','Blue','Coral','Dusk','Elm']
  let x=2,y=2,shared=true
  const slots=['first','second']
  slots.forEach((s,i)=>{
    for(const [label,dir] of [['−',-1],['+',1]]){
      const b=document.createElement('button')
      b.type='button'
      b.textContent=label
      b.setAttribute('aria-label',(dir===1?'Increase ':'Decrease ')+s+' tip digit')
      b.onclick=()=>{if(i)y=(y+10+dir)%10;else x=(x+10+dir)%10;paint(true)}
      el(s).append(b)
    }
  })
  const cards=catalog.map((name,i)=>{
    const item=document.createElement('li')
    const title=document.createElement('b'),amount=document.createElement('span')
    title.textContent=name
    amount.textContent='24.560000'+i
    item.append(title,amount,document.createElement('i'),document.createElement('i'))
    el('list').append(item)
    return item
  })
  function paint(animate){
    const state=intersect(2,x,y)
    const keep=shared?state.both:state.one
    slots.forEach((s,i)=>{
      el(s+'-digit').textContent='0.000000'+(i?y:x)
      el(s+'-total').textContent=i&&!shared?'Hidden':state.totals[i]
    })
    cards.forEach((item,i)=>{
      item.dataset.match=String(keep.includes(i))
      item.querySelectorAll('i').forEach((tag,j)=>{
        tag.textContent=(!shared&&j)?'·':(j?state.two:state.one).includes(i)?'✓':'–'
      })
    })
    el('count').textContent=keep.length===1?'Only Coral fits':keep.length+' plans still fit'
    el('explain').textContent=!shared?'The second total is private. The first still matches '+keep.map(i=>catalog[i]).join(', ')+'.':
      'First fits '+state.one.length+'. Second fits '+state.two.length+'. Both fit '+keep.length+'.'
    el('hide').textContent=shared?'Hide second total':'Share second total'
    if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const out=el('count')
      out.getAnimations().forEach(a=>a.cancel())
      out.animate([{transform:'translateY(4px)',opacity:.45},{transform:'none',opacity:1}],{duration:160,easing:'ease-out'})
    }
  }
  el('hide').onclick=()=>{shared=!shared;paint(true)}
  el('reset').onclick=()=>{x=y=2;shared=true;paint(true)}
  paint(false)
  el('lab').hidden=false
})()
