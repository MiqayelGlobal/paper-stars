'use strict'
;(function(){
 const sdk=typeof module==='object'?require('./sdk-display.js'):window.paperDisplay
 const examples=[[2,2,3],[3,2,1],[4,1,2],[1,1,4]]
 const names=['Amber','Blue','Coral','Dusk','Elm']
 function evaluate(plan,x,y,mask){
  if(!Number.isInteger(plan)||plan<0||plan>=5||![x,y].every(t=>Number.isInteger(t)&&t>=0&&t<=9)||!Number.isInteger(mask)||mask<0||mask>3)throw RangeError('Invalid receipt')
  const rows=names.map((_,id)=>[x,y].map(t=>sdk.formatTokenAmount('24.'+String(5600000+id+t),{symbol:'star'})))
  const valid=rows.map(row=>row.reduce((m,sum,i)=>sum===rows[plan][i]?m|(1<<i):m,0))
  const leftFor=m=>valid.flatMap((bits,id)=>(bits&m)===m?[id]:[])
  const count=m=>(m&1)+(m>>1)
  const best=Math.max(...[0,1,2,3].map(m=>leftFor(m).length>=3?count(m):0))
  const left=leftFor(mask)
  return {left,best,valid,totals:rows[plan].map((sum,i)=>mask&(1<<i)?sum:'Hidden'),accepted:left.length>=3&&count(mask)===best}
 }
 if(typeof module==='object'){module.exports={examples,evaluate};return}
 const $=id=>document.getElementById('ed-'+id)
 function button(slot,id,label,click){
  const b=document.createElement('button')
  b.type='button'
  b.id='ed-'+id
  b.textContent=label
  b.onclick=click
  $(slot).append(b)
  return b
 }
 let n=0,mask=3,first=[],passed=false
 const toggles=['first','second'].map((key,i)=>button('pick',key,'',()=>{
  mask^=1<<i
  paint()
 }))
 const check=button('actions','check','Check my draft',()=>{
  const draft=evaluate(...examples[n],mask)
  if(first[n]===undefined)first.push(draft.accepted)
  passed=draft.accepted
  $('result').textContent=passed?'Ready. You kept as many totals as the rule allows.':draft.left.length<3?'Too specific. Keep fewer totals or switch which one you show.':'Too much hidden. Another total can still fit the rule.'
  $('tally').textContent=first.filter(Boolean).length+' / '+first.length+' first tries correct'
  check.hidden=passed
  next.hidden=!passed
  if(passed){
   toggles.forEach(b=>b.disabled=true)
   next.textContent=n===3?'Play again':'Next draft →'
   next.focus({preventScroll:true})
  }
 })
 const next=button('actions','next','Next draft →',()=>{
  n++
  if(n===examples.length){n=0;first=[]}
  mask=3
  paint()
  toggles[0].focus({preventScroll:true})
 })
 button('restart','reset','Reset ↺',()=>{n=0;mask=3;first=[];paint()})
 const items=names.map(name=>{
  const li=document.createElement('li')
  const text=document.createElement('span')
  text.textContent=name
  li.append(text,document.createElement('b'),document.createElement('b'))
  $('plans').append(li)
  return li
 })
 function paint(){
  const [id,x,y]=examples[n]
  const r=evaluate(id,x,y,mask)
  passed=false
  $('num').textContent='Draft '+(n+1)+' of 4'
  toggles.forEach((b,i)=>{
   const keep=!!(mask&(1<<i))
   b.disabled=false
   b.setAttribute('aria-pressed',String(keep))
   b.setAttribute('aria-label','Show total '+(i+1))
   b.textContent=(keep?'✓ ':'+ ')+(i?'Second':'First')+' total'
   $('sum'+i).textContent=r.totals[i]
   $('hint'+i).textContent='Tip 0.000000'+(i?y:x)
  })
  items.forEach((li,j)=>{
   li.dataset.keep=String(r.left.includes(j))
   const columns=[]
   for(let i=0;i<2;i++){
    const hit=!!(r.valid[j]&(1<<i))
    li.children[i+1].textContent=!(mask&(1<<i))?'·':hit?'✓':'×'
    columns.push('total '+(i+1)+' '+(!(mask&(1<<i))?'hidden':hit?'matches':'differs'))
   }
   li.setAttribute('aria-label',names[j]+', '+columns.join(', '))
  })
  $('count').textContent=r.left.length===1?'Only '+names[r.left[0]]+' fits':r.left.length+' plans still fit'
  $('result').textContent='Which totals would you include?'
  $('tally').textContent=first.length?first.filter(Boolean).length+' / '+first.length+' first tries correct':'No drafts checked yet'
  check.hidden=false
  next.hidden=true
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   $('count').getAnimations().forEach(a=>a.cancel())
   $('count').animate([{transform:'translateY(3px)',opacity:.6},{opacity:1,transform:'none'}],{duration:170,easing:'ease-out'})
  }
 }
 paint()
 $('lab').hidden=false
})()
